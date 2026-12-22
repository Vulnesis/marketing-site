// useEolSoftware: typed fetch helpers for the EOL Software pages
// (/resolve/eol-software list, /resolve/eol detail). Backed by vdb-site
// /v1/eol/software*, only EOL records correlated to the org's scanned
// software are ever returned.

import { useVdbAuthStore } from '@/stores/vdb-auth'
import type { FetchResult } from '@/composables/useScannerResults'
import type { PaginationMeta } from '@/composables/useMalware'
import { fetchWarming } from '@/lib/utils/fetch-warming'

const API_BASE = '/api/site/v1'

export type EolStatus = 'eol' | 'approaching' | 'supported'
export type EolSource = 'os' | 'container' | 'iac' | 'package-manager'
export type EolSort = 'daysToEol' | 'firstSeen' | 'lastUpgraded' | 'name' | 'repo'

export interface EolSupportedRelease {
    cycle: string
    label?: string
    isLts: boolean
    eolFrom?: string
    latestVersion?: string
    releaseDate?: string
}

export interface EolSoftwareRow {
    product: string
    productLabel: string
    productCategory: string
    cycle: string
    codename: string
    cycleLabel: string
    releaseDate: string
    isLts: boolean
    isEol: boolean
    eolFrom: string
    eoasFrom: string
    status: EolStatus
    daysToEol?: number
    repoName: string
    source: EolSource
    sources: string[]
    ecosystems: string[] | null
    correlations: string[]
    firstSeen: number
    lastSeen: number
    lastUpgraded?: number
    firstRunUuid?: string
    firstSnapshotUuid?: string
    introducedVersion: string
    currentVersion: string
    latestCycleVersion: string
    upgradeTarget: string
    supportedReleases?: EolSupportedRelease[]
}

export interface EolSoftwareListResponse {
    software: EolSoftwareRow[]
    pagination: PaginationMeta
}

export interface EolSoftwareStats {
    totalEol: number
    totalApproaching: number
    totalSupported: number
    affectedRepos: number
    products: number
    bySource: { source: string; count: number }[]
    introducedHistogram: { week: string; count: number }[]

    /** Below Pro: EOL rows left out because their data is not from endoflife.date (Pro). */
    withheld?: number
}

export interface EolVersionTimelineEntry {
    version: string
    firstSeen: number
    runUuid?: string
}

export interface EolRepoBreakdown {
    repoName: string
    source: EolSource
    ecosystems: string[] | null
    correlations: string[]
    firstSeen: number
    lastSeen: number
    firstRunUuid?: string
    firstSnapshotUuid?: string
    lastRunUuid?: string
    lastSnapshotUuid?: string
    introducedVersion: string
    currentVersion: string
    scanCount: number
    lastUpgraded?: number
    versionTimeline?: EolVersionTimelineEntry[]
}

export interface EolRelatedFinding {
    uuid: string
    findingId: string
    repoName: string
    detectionTitle: string
    packageName: string
    packageVersion: string
    scannerRunUuid?: string
    createdAt: number
}

export interface EolSoftwareDetail {
    product: {
        name: string
        label: string
        category: string
        linkIcon: string
        linkHtml: string
        linkReleasePolicy: string
        labelEoas: string
        labelEol: string
        labelEoes: string
        labelDiscontinued: string
        tags?: string[]
    }
    release: {
        cycle: string
        codename: string
        label: string
        releaseDate: string
        isLts: boolean
        ltsFrom: string
        isEoas: boolean
        eoasFrom: string
        isEol: boolean
        eolFrom: string
        isEoes: boolean
        eoesFrom: string
        isDiscontinued: boolean
        discontinuedFrom: string
        isMaintained: boolean
        latestVersion: string
        latestDate: string
        latestLink: string
        status: EolStatus
        daysToEol?: number
    }
    repos: EolRepoBreakdown[]
    supportedReleases: EolSupportedRelease[]
    upgradeTarget: string
    relatedFindings: EolRelatedFinding[]
}

export function useEolSoftware() {
    const auth = useVdbAuthStore()

    async function call<T>(path: string, init?: RequestInit & { signal?: AbortSignal }): Promise<FetchResult<T>> {
        const controller = new AbortController()
        // Bounds the whole attempt chain, not one request: the API answers "still computing" with
        // 504 + Retry-After for up to ~100 s on the first load of a large org, and fetchWarming
        // retries it. Each attempt is bounded server-side (22 s).
        const timer = setTimeout(() => controller.abort(), 180_000)
        const signal = init?.signal ? AbortSignal.any([controller.signal, init.signal]) : controller.signal
        try {
            const resp = await fetchWarming(`${API_BASE}${path}`, {
                ...init,
                signal,
                headers: { ...auth.authHeaders(), ...(init?.headers ?? {}) },
            })

            if (resp.status === 401) {
                auth.logout()

                return { error: 'Session expired' }
            }
            if (resp.status === 405) return { notImplemented: true }
            if (resp.status === 404) {
                let body: unknown = null
                try { body = await resp.json() } catch { body = null }
                if (body && typeof body === 'object' && 'error' in body) {
                    return { notFound: true, error: String((body as Record<string, unknown>).error) }
                }

                return { notImplemented: true }
            }
            const ct = resp.headers.get('content-type') ?? ''
            let body: unknown = null
            if (ct.includes('json')) {
                try { body = await resp.json() } catch { body = null }
            }
            if (!resp.ok) {
                const msg = (body && typeof body === 'object' && 'error' in body)
                    ? String((body as Record<string, unknown>).error)
                    : `HTTP ${resp.status}`

                return { error: msg }
            }

            return { data: body as T }
        } catch (e) {
            if (e instanceof DOMException && e.name === 'AbortError')
                return { error: 'Request timed out: query took too long' }

            return { error: e instanceof Error ? e.message : 'Network error' }
        } finally {
            clearTimeout(timer)
        }
    }

    function fetchEolStats(signal?: AbortSignal) {
        return call<EolSoftwareStats>('/eol/software/stats', { signal })
    }

    function fetchEolSoftware(params: {
        q?: string
        repo?: string
        source?: EolSource
        status?: EolStatus
        sort?: EolSort
        dir?: 'asc' | 'desc'
        page?: number
        perPage?: number
    }, signal?: AbortSignal) {
        const qs = new URLSearchParams()
        if (params.q) qs.set('q', params.q)
        if (params.repo) qs.set('repo', params.repo)
        if (params.source) qs.set('source', params.source)
        if (params.status) qs.set('status', params.status)
        if (params.sort) qs.set('sort', params.sort)
        if (params.dir) qs.set('dir', params.dir)
        if (params.page) qs.set('page', String(params.page))
        if (params.perPage) qs.set('perPage', String(params.perPage))
        const suffix = qs.toString() ? `?${qs.toString()}` : ''

        return call<EolSoftwareListResponse>(`/eol/software${suffix}`, { signal })
    }

    function fetchEolDetail(product: string, cycle: string) {
        const qs = new URLSearchParams({ product, cycle })

        return call<EolSoftwareDetail>(`/eol/software/detail?${qs.toString()}`)
    }

    return { fetchEolStats, fetchEolSoftware, fetchEolDetail }
}
