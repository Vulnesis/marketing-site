// useRepositories: typed fetch helpers for the /resolve/repositories list page and
// the /resolve/repository detail page.
//
// Mirrors useScannerResults' `call<T>` envelope (raw fetch + Bearer JWT) and
// degrades gracefully: a 404 with a blank body surfaces `notImplemented: true`
// so a page can render an "Endpoint pending" placeholder until the upstream
// site-api ships the endpoint.

import { useVdbAuthStore } from '@/stores/vdb-auth'
import type { FetchResult } from '@/composables/useScannerResults'
import { fetchWarming } from '@/lib/utils/fetch-warming'
import type { RepoSignal, ServerScanSeverity } from '@/shared/estate-lens'

const API_BASE = '/api/site/v1'

// ─────────────────────────────────────────────────────────────────────────
// Wire types
// ─────────────────────────────────────────────────────────────────────────

export type RepoKind = 'org' | 'dependency'
export type RepoSort = 'findings' | 'vulns' | 'lastScan' | 'name'
export type SortDir = 'asc' | 'desc'

export interface RepoRow {
    id?: number
    fullName: string
    host: string
    kind: RepoKind
    defaultBranch?: string
    language?: string
    stars?: number | null
    scorecard?: number | null
    archived: boolean
    needsEnrichment: boolean
    lastScanAt?: number | null
    scanCount: number
    findingsOpen: number
    vulnCount: number
    isMalware: boolean
    ecosystems: string[]
}

/** Lightweight repo list for the dashboard selector. */
export interface RepoNameRow {
    fullName: string
    host: string
    lastScanAt: number | null
    scanCount: number
}

export interface RepoNamesResponse {
    repos: RepoNameRow[]
}

/**
 * One typeahead suggestion.
 *
 * `repositoryId` is present only when the repository is already storable as a
 * foreign key. Zero or absent means "known from scans, not yet resolved" — still
 * selectable, and resolved on save.
 */
export interface RepoSearchRow {
    fullName: string
    hostUrl: string
    repositoryId?: number
    private: boolean
    scanCount?: number
    lastScanAt?: number
    /** Whether the organisation's scans recorded a lockfile; absent when that is not known. */
    hasLockfile?: boolean
    /** Which sources knew about it: 'stored', 'scans', or both. */
    sources: string[]
}

export interface RepoSearchResponse {
    repos: RepoSearchRow[]
}

/** A repository reference that now exists in our data. */
export interface ResolvedRepo {
    repositoryId: number
    fullName: string
    hostUrl: string
    private: boolean
    /** Which tier resolved it: stored | github | gitlab | git. */
    origin: string
    /** True when this call brought the row into existence. */
    created: boolean
}

export interface RepoResolveResponse {
    resolved: boolean
    repository?: ResolvedRepo
    /** Present when resolved is false: names the reference and why it failed. */
    error?: string
}

export interface FacetRow {
    label: string
    count: number
}

/** Facet ids served by GET /repositories/facets. See repositories_facets.go. */
export type RepoFacetId =
    | 'tools' | 'categories' | 'toolVersions'
    | 'cliVersions' | 'platforms' | 'branches' | 'authors'
    | 'ecosystems' | 'manifestTypes' | 'declaredLicenses'
    | 'reachability' | 'triageStates' | 'triageAutomation'
    | 'findingEcosystems' | 'findingSources'

export interface RepoFacetsResponse {
    facets: Partial<Record<RepoFacetId, FacetRow[]>>

    /** Facets whose query failed; the others still rendered. */
    partial: string[]
}

export interface RepoPagination { page: number; perPage: number; totalRows: number; totalPages: number }

export interface RepoListPage {
    repositories: RepoRow[]
    pagination: RepoPagination

    /** Rows each signal would keep, over the set after q, host and kind and before `signal`. Absent on an older API. */
    signalCounts?: Partial<Record<RepoSignal, number>>

    /** Size of that set. */
    facetTotal?: number

    /** True while the malware, vulns, findings and clear counts are provisional. */
    factsPending?: boolean
}

export interface RepoStats {
    totalRepos: number
    orgRepos: number
    dependencyRepos: number
    totalMalicious: number
    hosts: { host: string; count: number }[]
    scanHistogram: { week: string; count: number }[]
}

export interface RepoDetailGitHub {
    id?: number
    nodeId?: string
    name?: string
    fullName?: string
    ownerType?: string
    description?: string
    htmlUrl?: string
    defaultBranch?: string
    language?: string
    stars?: number | null
    forks?: number | null
    watchers?: number | null
    archived?: boolean
    visibility?: string
    licenseSpdxId?: string
    licenseName?: string
    pushedAt?: number | null
    enrichedAt?: number | null
    needsEnrichment?: boolean
    enrichmentError?: string
    hostUrl?: string
    topics?: string[]
}

export interface RepoDetailCounts {
    scanCount: number
    lastScanAt?: number | null
    findingsOpen: number
    vulnCount: number
    isMalware: boolean
}

export interface RepoDetail {
    fullName: string
    repository: RepoDetailGitHub | null
    counts: RepoDetailCounts

    /** Scans in each of the last 12 seven-day windows, oldest first. Absent on an older API. */
    scansPerWeek?: number[]
    scanWeeks?: number

    /** Counts each scanner ingested for the newest snapshot of every category. Not triaged open findings. */
    latestScanSeverity?: ServerScanSeverity
}

export interface RepoSnapshotRow {
    uuid: string
    createdAt: number
    scannerRunUuid: string
    category: string
    toolName: string
    toolVersion?: string
    ingestedTotal: number
    ingestedSeverityCritical: number
    ingestedSeverityHigh: number
    ingestedSeverityMedium: number
    ingestedSeverityLow: number
    ingestedSeverityInformational: number
}

export interface RepoDependencyRow {
    name: string
    version: string
    ecosystem: string
    purl: string
    isDirect: boolean
    isDev: boolean
    isTransitive: boolean
}

export interface RepoPackageManagerRow {
    ecosystem: string
    manifestFile: string
    source: string
}

// A repo malware row IS a Finding (the handler selects f.uuid FROM "Finding"),
// so `uuid` anchors suppressions and FP curation directly, unlike /resolve/malware's
// threat rows, which have no Finding and must anchor by cveId + package + repo.
export interface RepoMalwareRow {
    uuid: string
    findingId: string
    packageName: string
    packageVersion: string
    packageEcosystem: string
    detectionTitle: string
    squattedPackage: string
    createdAt: number

    // Curation state, so the FP control can render what it already is. Set when
    // this org marked it a false positive either finding-level (from the repo
    // page) or advisory-level (from /resolve/malware).
    orgFalsePositive?: boolean
}

export interface RepoFirewallLogRow {
    id: string
    ecosystem?: string | null
    modulePath: string
    version?: string | null
    endpointType?: string | null
    action: string
    reason?: string | null
    createdAt: number
}

interface Paged<T> { pagination: RepoPagination }

// ─────────────────────────────────────────────────────────────────────────
// The composable
// ─────────────────────────────────────────────────────────────────────────

export function useRepositories() {
    const auth = useVdbAuthStore()

    async function call<T>(path: string, init?: RequestInit): Promise<FetchResult<T>> {
        try {
            const resp = await fetchWarming(`${API_BASE}${path}`, {
                ...init,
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
            return { error: e instanceof Error ? e.message : 'Network error' }
        }
    }

    function fetchRepositoryStats() {
        return call<RepoStats>('/repositories/stats')
    }

    // Just the names, for the dashboard's repo selector. Deliberately NOT
    // /repositories: that endpoint runs four loader queries (GitHub enrichment,
    // finding facts, ecosystems) to build its table rows, which is far more work
    // than a dropdown needs.
    function fetchRepositoryNames() {
        return call<RepoNamesResponse>('/repositories/names')
    }

    /**
     * Typeahead over the repositories this organisation knows about.
     *
     * Unions stored repositories with scan history, so it also offers ones the
     * CLI has scanned but no forge sync has ever seen — which are usually the
     * ones an operator reaches for first.
     */
    function searchRepositories(q: string, limit = 25, signal?: AbortSignal) {
        const qs = new URLSearchParams()
        if (q) qs.set('q', q)
        qs.set('limit', String(limit))

        return call<RepoSearchResponse>(`/repositories/search?${qs}`, { signal })
    }

    /**
     * Validate one free-text reference and bind it to a real repository.
     *
     * Resolves against what we store, then the public forge, then a generic git
     * probe. A reference that resolves to nothing comes back `resolved: false`
     * with the reason — this endpoint answers a question, so a repository that
     * does not exist is a valid answer rather than an HTTP error.
     */
    function resolveRepository(ref: string, signal?: AbortSignal) {
        return call<RepoResolveResponse>('/repositories/resolve', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ ref }),
            signal,
        })
    }

    // Every repo-mode facet in one round trip. `partial` names the facets that
    // failed, the rest still render.
    function fetchRepositoryFacets(fullName: string) {
        return call<RepoFacetsResponse>(`/repositories/facets?fullName=${encodeURIComponent(fullName)}`)
    }

    function fetchRepositories(params: { q?: string; host?: string; kind?: string; signal?: RepoSignal; sort?: RepoSort; dir?: SortDir; page?: number; perPage?: number } = {}) {
        const qs = new URLSearchParams()
        if (params.q) qs.set('q', params.q)
        if (params.host) qs.set('host', params.host)
        if (params.kind) qs.set('kind', params.kind)
        if (params.signal) qs.set('signal', params.signal)
        if (params.sort) qs.set('sort', params.sort)
        if (params.dir) qs.set('dir', params.dir)
        qs.set('page', String(params.page ?? 1))
        qs.set('perPage', String(params.perPage ?? 50))

        return call<RepoListPage>(`/repositories?${qs.toString()}`)
    }

    function repoQS(fullName: string, host?: string, extra?: Record<string, string>) {
        const qs = new URLSearchParams({ fullName })
        if (host) qs.set('host', host)
        for (const [k, v] of Object.entries(extra ?? {})) qs.set(k, v)

        return qs.toString()
    }

    function fetchRepository(fullName: string, host?: string) {
        return call<RepoDetail>(`/repositories/detail?${repoQS(fullName, host)}`)
    }

    function fetchRepositoryScannerResults(fullName: string, page = 1, perPage = 25) {
        return call<{ entries: RepoSnapshotRow[] } & Paged<RepoSnapshotRow>>(`/repositories/scanner-results?${repoQS(fullName, undefined, { page: String(page), perPage: String(perPage) })}`)
    }

    // NOTE: there is deliberately no fetchRepositoryFindings here. Repo-scoped
    // findings go through useFindings().fetchFindings({ fullName }), the same
    // /v1/findings endpoint the org-wide page uses, which paginates in SQL, joins
    // Triage and applies the org's prioritization strategy. The old
    // /v1/repositories/findings did none of those and is deprecated server-side.

    function fetchRepositoryDependencies(fullName: string, page = 1, perPage = 100) {
        return call<{ dependencies: RepoDependencyRow[]; scannerRunUuid: string } & Paged<RepoDependencyRow>>(`/repositories/dependencies?${repoQS(fullName, undefined, { page: String(page), perPage: String(perPage) })}`)
    }

    function fetchRepositoryPackageManagers(fullName: string) {
        return call<{ packageManagers: RepoPackageManagerRow[] }>(`/repositories/package-managers?${repoQS(fullName)}`)
    }

    function fetchRepositoryMalware(fullName: string, page = 1, perPage = 25) {
        return call<{ entries: RepoMalwareRow[] } & Paged<RepoMalwareRow>>(`/repositories/malware?${repoQS(fullName, undefined, { page: String(page), perPage: String(perPage) })}`)
    }

    function fetchRepositoryFirewallLogs(fullName: string, page = 1, perPage = 25) {
        return call<{ logs: RepoFirewallLogRow[] } & Paged<RepoFirewallLogRow>>(`/repositories/firewall-logs?${repoQS(fullName, undefined, { page: String(page), perPage: String(perPage) })}`)
    }

    return {
        fetchRepositoryStats,
        fetchRepositoryNames,
        searchRepositories,
        resolveRepository,
        fetchRepositoryFacets,
        fetchRepositories,
        fetchRepository,
        fetchRepositoryScannerResults,
        fetchRepositoryDependencies,
        fetchRepositoryPackageManagers,
        fetchRepositoryMalware,
        fetchRepositoryFirewallLogs,
    }
}
