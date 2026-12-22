// The request helper the four control composables (repositories, budgets, trust,
// settings) share. It speaks the factory API's conventions (contract section 1):
// JSON bodies, `{error}` messages, and the extra keys a 409, 422 or 429 carries
// (`code`, `issues`, `current`, `resetAt`), which a plain FetchResult drops.
//
// Reads go through `useDashboardSource`, so they paint from the browser cache
// first; nothing here polls. A write calls `purgeFactoryCache` so every cached
// factory read is retired, because the pages are views of the same data.
import type { FetchResult } from '@/composables/useScannerResults'
import type { SourceResult } from '@/composables/useDashboardSource'
import { purgeDomains } from '@/lib/dashboard-cache/invalidate'
import type { useVdbAuthStore } from '@/stores/vdb-auth'

export const FACTORY_API = '/api/site/v1/factory'

export interface FactoryIssue {
    path: string
    code: string
    message: string
}

export interface FactoryCallResult<T> extends FetchResult<T> {
    status?: number

    /** The contract's stable switch on a 403, 409, 422 and 429. */
    code?: string
    issues?: FactoryIssue[]

    /** The server copy a 409 hands back. */
    current?: unknown

    /** A 429's reset time in ms. */
    resetAt?: number

    /** The human sentence of the signing endpoints' `{error, code, message}`; `error` there is a short code. */
    message?: string

    /** A refusal that says the person must link a GitHub account first, and where to do it. */
    needsLink?: boolean
    authorizeUrl?: string
}

type Auth = Pick<ReturnType<typeof useVdbAuthStore>, 'authHeaders' | 'logout'>

interface ErrorBody {
    error?: string
    code?: string
    issues?: FactoryIssue[]
    current?: unknown
    resetAt?: number
    message?: string
    needsLink?: boolean
    authorizeUrl?: string
}

/** Pull the message and the extra keys out of an error body, whatever it holds. */
export const readFactoryError = (status: number, body: ErrorBody | null): FactoryCallResult<never> => ({
    error: body?.error ? String(body.error) : `HTTP ${status}`,
    notFound: status === 404,
    status,
    ...(body?.code ? { code: String(body.code) } : {}),
    ...(Array.isArray(body?.issues) ? { issues: body.issues } : {}),
    ...(body && 'current' in body ? { current: body.current } : {}),
    ...(typeof body?.resetAt === 'number' ? { resetAt: body.resetAt } : {}),
    ...(typeof body?.message === 'string' && body.message ? { message: body.message } : {}),
    ...(body?.needsLink === true ? { needsLink: true } : {}),
    ...(typeof body?.authorizeUrl === 'string' && body.authorizeUrl ? { authorizeUrl: body.authorizeUrl } : {}),
})

/** The same request helper for any `/api/site/v1` route (signing keys, conflicts), not only `/factory`. */
export const siteCall = async <T>(
    base: string,
    auth: Auth,
    path: string,
    init: RequestInit = {},
): Promise<FactoryCallResult<T>> => {
    try {
        const resp = await fetch(`${base}${path}`, {
            // The API caches a GET for several seconds and the Worker for 15, and the browser only drops a cached GET for the
            // same URL as a write. A read right after a write (a reload) would show the old copy and the next save would
            // carry a stale revision. `no-cache` revalidates by ETag, which costs a 304; a caller may ask for `no-store`.
            ...((init.method ?? 'GET').toUpperCase() === 'GET' ? { cache: 'no-cache' as RequestCache } : {}),
            ...init,
            headers: { 'Content-Type': 'application/json', Accept: 'application/json', ...auth.authHeaders(), ...(init.headers ?? {}) },
        })

        if (resp.status === 401) {
            auth.logout()

            return { error: 'Session expired', status: 401 }
        }

        let body: ErrorBody | T | null = null

        if ((resp.headers.get('content-type') ?? '').includes('json')) {
            try { body = await resp.json() as ErrorBody | T } catch { body = null }
        }
        if (!resp.ok) return readFactoryError(resp.status, body as ErrorBody | null)

        return { data: body as T, status: resp.status }
    } catch (e) {
        if (e instanceof Error && e.name === 'AbortError') throw e

        return { error: e instanceof Error ? e.message : 'Network error' }
    }
}

export const factoryCall = <T>(
    auth: Auth,
    path: string,
    init: RequestInit = {},
): Promise<FactoryCallResult<T>> => siteCall<T>(FACTORY_API, auth, path, init)

/** The site API root that is not under `/factory`: signing keys and pull request conflicts. */
export const SITE_API = '/api/site/v1'

/** A read for `useDashboardSource`: the data, or the error and whether the route exists yet. */
export const asSource = <T extends object | string | number | boolean | null>(res: FactoryCallResult<T>): SourceResult<T> => {
    if (res.error) {
        return {
            error: res.error,
            notFound: res.notFound,
            notImplemented: res.status === 501 || res.notFound === true,
        }
    }

    return { data: res.data as T }
}

export const jsonBody = (body: object): RequestInit => ({ method: 'POST', body: JSON.stringify(body) })

export const putBody = (body: object): RequestInit => ({ method: 'PUT', body: JSON.stringify(body) })

/** After any factory write: every cached factory read is now suspect. */
export const purgeFactoryCache = (): void => purgeDomains('factory')

/** A message a person can read for the failures a write can meet. */
export const writeErrorMessage = (res: FactoryCallResult<object | string | number | boolean | null>): string => {
    if (res.status === 403) return res.code === 'locked' ? 'That setting is locked.' : 'Only an owner or admin can change this.'
    if (res.status === 409 && res.code === 'revision_conflict') return 'Someone changed this since you opened it. Your edits are kept; check them against the new values.'
    if (res.status === 409 && res.code === 'factory_stopped') return 'The factory is stopped. Resume it first.'
    if (res.status === 409 && res.code === 'bad_state') return res.error ?? 'That is not possible in the current state.'
    if (res.status === 422 && res.code === 'grant_missing') return 'This key has no pix_sandbox grant. Grant it in the Secrets Vault first.'
    if (res.status === 422 && res.code === 'limit_exceeds_parent') return 'That limit is above the budget it sits inside. Lower it, or raise the parent first.'
    if (res.status === 429) {
        const when = res.resetAt ? ` Try again after ${new Date(res.resetAt).toISOString().slice(11, 16)} UTC.` : ''

        return res.code === 'github_share_exhausted'
            ? `The factory share of the GitHub quota is used up.${when}`
            : `GitHub is rate limiting this installation.${when}`
    }
    if (res.status === 422 && res.issues?.length) return res.issues.map(i => i.message).join(' ')

    return res.error ?? 'The change was not saved.'
}
