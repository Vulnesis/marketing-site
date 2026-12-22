// The one place a Software Factory read or write is sent. Every factory
// composable (summary, fleet, audit, event list) goes through factoryRequest, so
// the Authorization header, the sign-out on a 401, the error text and the 404
// rule are written once.
//
// A result is {data, error, notFound}, the shape useDashboardSource caches. The
// API's own error body is `{"error": "..."}` (docs/factory.md 1.2); its message is
// what the page shows, and the status and `code` ride along for the few callers
// that switch on them (a 409 `already_decided`, a 429 `github_rate_limited`).
import type { FetchResult } from '@/composables/useScannerResults'
import { useVdbAuthStore } from '@/stores/vdb-auth'

export const FACTORY_API_BASE = '/api/site/v1/factory'

export type FactoryAuth = Pick<ReturnType<typeof useVdbAuthStore>, 'authHeaders' | 'logout'>

/** One stamp: where a block of data came from and when it was true (docs/factory.md 1.4). */
export interface FactoryStamp {
    source: string
    asOf: number
    live?: boolean
}

/** Every GET response carries these keys; `sources` overrides them per top-level field. */
export interface FactoryStamped {
    source?: string
    asOf?: number
    sources?: Record<string, FactoryStamp | undefined>
}

export type FactoryQueryValue = string | number | boolean | string[] | null | undefined

export interface FactoryResult<T> extends FetchResult<T> {
    status?: number

    /** The API's stable `code` on a 403, 409, 422 or 429. */
    code?: string
}

export interface FactoryRequestOptions {
    method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
    query?: Record<string, FactoryQueryValue>
    body?: object
    signal?: AbortSignal
    headers?: Record<string, string>

    /** Defaults to `no-cache` for a GET. `no-store` skips the browser and Worker copies outright, for a read right after a write. */
    cache?: RequestCache
}

/** A query string: empty, false and absent values are left out, a list is joined with commas. */
export const factoryQueryString = (query: Record<string, FactoryQueryValue> = {}): string => {
    const qs = new URLSearchParams()

    for (const [key, value] of Object.entries(query)) {
        if (value === undefined || value === null || value === '' || value === false) continue
        if (Array.isArray(value)) {
            if (value.length) qs.set(key, value.join(','))
            continue
        }
        qs.set(key, value === true ? '1' : String(value))
    }

    const text = qs.toString()

    return text ? `?${text}` : ''
}

interface ErrorBody {
    error?: string
    code?: string
}

/** The stamp for one top-level field: its own entry in `sources`, else the response's. Null when there is none. */
export const factoryStampFor = (resp: FactoryStamped | null | undefined, field?: string): FactoryStamp | null => {
    if (!resp) return null

    const own = field ? resp.sources?.[field] : undefined

    if (own) return own
    if (typeof resp.source === 'string' && typeof resp.asOf === 'number') return { source: resp.source, asOf: resp.asOf }

    return null
}

export const factoryRequest = async <T>(
    auth: FactoryAuth,
    path: string,
    opts: FactoryRequestOptions = {},
): Promise<FactoryResult<T>> => {
    try {
        const hasBody = opts.body !== undefined

        const method = opts.method ?? 'GET'

        const resp = await fetch(`${FACTORY_API_BASE}${path}${factoryQueryString(opts.query)}`, {
            method,

            // Revalidate every read by ETag (a 304 is cheap): the API and the Worker cache a GET for seconds, and a read right
            // after a write must not be answered from the copy from before it.
            ...(opts.cache ? { cache: opts.cache } : method === 'GET' ? { cache: 'no-cache' as RequestCache } : {}),
            headers: {
                ...auth.authHeaders(),
                Accept: 'application/json',
                ...(hasBody ? { 'Content-Type': 'application/json' } : {}),
                ...(opts.headers ?? {}),
            },
            ...(hasBody ? { body: JSON.stringify(opts.body) } : {}),
            ...(opts.signal ? { signal: opts.signal } : {}),
        })

        if (resp.status === 401) {
            auth.logout()

            return { error: 'Session expired', status: 401 }
        }
        if (!resp.ok) {
            const body = await resp.json().catch((): ErrorBody => ({})) as ErrorBody

            return {
                error: body.error || `HTTP ${resp.status}`,
                status: resp.status,
                ...(body.code ? { code: body.code } : {}),
                ...(resp.status === 404 ? { notFound: true } : {}),
            }
        }

        // 204 and 205 carry no body (a delete, an acknowledged action).
        if (resp.status === 204 || resp.status === 205) return { data: {} as T, status: resp.status }

        return { data: await resp.json() as T, status: resp.status }
    } catch (e) {
        if (e instanceof Error && e.name === 'AbortError') throw e

        return { error: e instanceof Error ? e.message : 'Network error' }
    }
}

/** The same request as a download: the response body as a Blob and the file name the server suggests. */
export const factoryDownload = async (
    auth: FactoryAuth,
    path: string,
    opts: FactoryRequestOptions = {},
): Promise<FactoryResult<{ blob: Blob; filename: string }>> => {
    try {
        const resp = await fetch(`${FACTORY_API_BASE}${path}${factoryQueryString(opts.query)}`, {
            method: opts.method ?? 'GET',
            headers: { ...auth.authHeaders(), ...(opts.headers ?? {}) },
            ...(opts.signal ? { signal: opts.signal } : {}),
        })

        if (resp.status === 401) {
            auth.logout()

            return { error: 'Session expired', status: 401 }
        }
        if (!resp.ok) {
            const body = await resp.json().catch((): ErrorBody => ({})) as ErrorBody

            return { error: body.error || `HTTP ${resp.status}`, status: resp.status, ...(resp.status === 404 ? { notFound: true } : {}) }
        }

        const named = /filename="?([^";]+)"?/.exec(resp.headers.get('content-disposition') ?? '')

        return { data: { blob: await resp.blob(), filename: named?.[1] ?? 'factory-export.jsonl' }, status: resp.status }
    } catch (e) {
        if (e instanceof Error && e.name === 'AbortError') throw e

        return { error: e instanceof Error ? e.message : 'Network error' }
    }
}

/** The signed-in principal's auth, for composables that build their requests lazily. */
export const useFactoryAuth = (): FactoryAuth => useVdbAuthStore()
