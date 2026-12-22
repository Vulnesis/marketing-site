// useFindings: typed fetch helpers for the org-wide /resolve/findings page.
//
// Mirrors useScannerResults (same /api/site/v1 base, Bearer JWT, graceful
// envelope) but every endpoint aggregates across ALL of the caller's
// ScannerRuns / uploads rather than a single scan. Backend contract:
// vdb-site/api/internal/handler/findings.go.

import { toValue, type MaybeRefOrGetter } from 'vue'
import type { FindingIntroducedVia, FetchResult, Finding, Triage } from '@/composables/useScannerResults'
import { useVdbAuthStore } from '@/stores/vdb-auth'
import { filterQueryPair } from '@/shared/findings-workbench'
import { purgeDomains } from '@/lib/dashboard-cache/invalidate'
import { SUPPRESSION_DOMAINS, TRIAGE_DOMAINS } from '@/lib/dashboard-cache/domains'

const API_BASE = '/api/site/v1'

// ─── Wire types ───────────────────────────────────────────────────────────

// Org-wide metric roll-up. `total` is the headline "open" count; the rest are
// breakdowns. `all` is every deduped finding regardless of state.
export interface FindingsMetrics {
    total: number
    reachable: number
    fixable: number    // open findings with at least one remediation channel
    unfixable: number  // open findings with no known remediation channel
    notAffected: number
    falsePositive: number
    resolved: number
    exploitable: number
    malware: number
    eol: number
    aged: number
    detectionBlind: number
    testCode: number   // open findings located in the project's test suite
    all: number

    // Risk-prioritization ownership of the open backlog.
    orgScored: number
    consumed: number
    untriaged: number
    suppressed: number
}

// 52-week weekly history of findings discovered (org-scoped).
export interface FindingsStats {
    histogram: { week: string; count: number }[]

    // Only present when the request asked for `by=severity` and the API is new
    // enough to answer it. An older API ignores `by` and returns just `histogram`,
    // which the chart then draws as one colour.
    stacked?: StackedWeek[]

    // 'latest': each finding sits in the week of its newest observation, not the
    // week it was first seen (first-seen is not stored). The legacy `histogram`
    // counts raw scan events and so differs from `stacked`.
    basis?: 'latest'

    // false means the aggregate timed out and arrays are empty: the chart must say
    // it is still computing, never draw an empty estate.
    computed?: boolean
}

export interface StackedWeek {
    week: string
    count: number
    critical: number
    high: number
    medium: number
    low: number
    unknown: number
}

/** Counts per severity band for the current filters, ignoring `sev` (GET /findings/facets). */
export interface FindingsFacets {
    total: number
    severity: { critical: number; high: number; medium: number; low: number; unknown: number }
}

/** One bucket's detail for the dashboard panel (GET /findings/metric-detail). */
export interface MetricDetail {
    metric: FindingsFilter
    total: number
    items: FindingRowEntry[]

    // 27 consecutive Monday weeks including this one, zeros included.
    trend: { week: string; count: number }[]
}

// A list row, the same camelCase Finding shape the per-scan tab uses, plus
// server-prepared signals so the row renders without recompute.
export interface FindingRowEntry extends Finding {
    severity?: string         // critical | high | medium | low | unknown
    isOpen?: boolean
    suppressed?: boolean      // covered by an active Suppression (hidden by default)
    isFixable?: boolean
    isReachable?: boolean
    isExploitable?: boolean
    isEol?: boolean

    // Server-resolved EolIdentifier ⋈ EolRelease match, present only on EOL rows.
    // Drives the /resolve/eol?product=&cycle= deep link in findingDetailPath().
    eolProduct?: string
    eolCycle?: string
    snortRuleCount?: number
    yaraRuleCount?: number

    // Niche columns: populated only on the matching category-scoped page.
    resourceType?: string       // IaC (WizResource)
    resourceRegion?: string     // IaC
    resourcePlatform?: string   // IaC
    providerId?: string         // IaC
    isOsiApproved?: boolean     // License (SBOMLicense)
    isFsfLibre?: boolean        // License
    licenseDeprecated?: boolean // License
    secretValidity?: string     // Secrets (derived/GHAS, reserved)

    // Effective scoring + prioritization provenance (server-computed).
    priorityTier?: number                    // active-strategy tier, 0 = highest
    scoreProvenance?: 'org' | 'consumed'     // org-scored (custom) vs consumed
    cvssSource?: string
    effectiveCvssScore?: number              // custom-preferred
    effectiveCwssScore?: number
    effectiveCvssVector?: string
    effectiveCwssVector?: string
    prediction?: number                      // max(epss, cess/10), 0–1
}

export interface FindingsListPage {
    entries: FindingRowEntry[]
    pagination: { page: number; perPage: number; totalRows: number; totalPages: number }
}

// Full enrichment bundle returned when a row is expanded.
export interface FindingEnrichment {
    finding: Finding
    triage?: Triage
    snapshot?: Record<string, unknown>
    scannerRun?: Record<string, unknown>
    cve: Record<string, unknown>
    aliases: Record<string, unknown>[]
    problemTypes: Record<string, unknown>[]
    references: Record<string, unknown>[]
    affected: Record<string, unknown>[]
    scores: { metrics: Record<string, unknown>[]; epss: Record<string, unknown>[]; cess: Record<string, unknown>[] }
    exploits: Record<string, Record<string, unknown>[]>
    reachability: Record<string, unknown>[]
    introducedVia: FindingIntroducedVia[]
    eol: { product: Record<string, unknown> | null; releases: Record<string, unknown>[]; matched: boolean; withheld?: boolean }
}

// ApexCharts-ready [timestampMillis, value] pair.
export type SeriesPair = [number, number]
export interface AnalysisSeries { name: string; key: string; data: SeriesPair[] }

export interface TimelineDataset { dataset: 'timeline'; series: AnalysisSeries[] }
export interface SeverityTrendDataset { dataset: 'severity-trend'; series: AnalysisSeries[] }
export interface StateDistributionDataset { dataset: 'state-distribution'; distribution: { state: string; count: number }[] }
export type AnalysisWindow = '24h' | '48h' | '7d' | '14d' | '28d' | '30d'
export interface RiskBreakdownBucket { label: string; count: number }
export interface RiskBreakdownDataset { dataset: 'risk-breakdown'; buckets: RiskBreakdownBucket[] }
export interface ExposureSourceRow { source: string; count: number }
export interface ExposureSourcesDataset { dataset: 'exposure-sources'; sources: ExposureSourceRow[] }
export interface ScoreDistributionRow { metric: string; bucket: string; count: number }
export interface ScoreDistributionDataset { dataset: 'score-distribution'; distributions: ScoreDistributionRow[] }
export interface CvssEpssPoint {
    cveId: string
    title: string
    repo: string
    packageName: string
    cvss: number
    epss: number
    epssPercentile?: number // 0–1 fraction (multiply by 100 for the percentile)
    reachable: boolean
    exploitable: boolean
    cess?: number
    cisaKevDate?: number
    exploitIntelligenceJSON?: string
    vulncheckKev?: boolean

    // Impact-vs-prediction axes (custom-preferred). `cvss` carries effective impact
    // for back-compat; `prediction` is the likelihood axis; `cwss` the CWSS impact.
    cwss?: number
    prediction?: number
    isOrgScored?: boolean
    cvssSource?: string
}

// Risk-prioritization ownership: open backlog split org-scored vs consumed.
export interface RiskOwnershipDataset {
    dataset: 'risk-ownership'
    distribution: { ownership: 'org-scored' | 'consumed'; count: number; humanReviewed: number }[]
}

export interface RiskPriorityItem {
    findingId: string
    title: string
    repo: string
    packageName: string
    impact: number
    prediction: number
    priorityTier: number
    isOrgScored: boolean
    kev: boolean
}
export interface RiskPriorityDataset { dataset: 'risk-priority'; items: RiskPriorityItem[] }

// Strategy lens: ten findings carrying the three values /resolve/risk-strategy ranks
// by, so the page can sort the SAME rows three ways and draw the movement.
// `vendorCvss` is deliberately the score the vendor published, never the org's
// custom one: an org-scored finding sinking in that column and rising under the
// strategy is the point of the diagram.
export interface StrategyLensItem {
    uuid: string
    findingId: string
    detectionTitle: string
    repoName: string
    packageName: string
    packageVersion: string
    packageEcosystem: string
    category: string
    vendorCvss: number | null
    epss: number | null
    cess: number | null
    effectiveCvss: number | null
    effectiveCwss: number | null
    isOrgScored: boolean
    isOpen: boolean
    malicious: boolean
    kev: boolean
    createdAt: number
    priorityTier: number
    bucket: string
    bucketLabel: string
}

export interface StrategyLensBucket { key: string; label: string }

export interface StrategyLensDataset {
    items: StrategyLensItem[]
    buckets: StrategyLensBucket[]
    empty: boolean
}
export interface CvssEpssScatterDataset { dataset: 'cvss-epss-scatter'; limit: number; points: CvssEpssPoint[] }
export interface TopDimensionRow { label: string; count: number }
export interface ConcentrationDataset {
    dataset: 'concentration'
    repos: TopDimensionRow[]
    packages: TopDimensionRow[]
    cwes: TopDimensionRow[]
}
export interface MttrDataset {
    dataset: 'mttr'
    perRepo: { repo: string; mttrDays: number; n: number }[]
    overTime: { ts: number; mttrDays: number; n: number }[]
}

// ─── Expanded analytics datasets (all snapshot, server-side aggregated) ────
export interface MaturityStage { label: string; count: number }
export interface ExploitMaturityDataset { dataset: 'exploit-maturity'; stages: MaturityStage[] }
export interface CompositionDataset { dataset: 'composition'; ecosystems: TopDimensionRow[]; categories: TopDimensionRow[] }
export interface FixExploitCell { fixability: string; exploitability: string; count: number }
export interface FixExploitMatrixDataset { dataset: 'fix-exploit-matrix'; cells: FixExploitCell[] }
export interface AgeSeverityCell { severity: string; age: string; count: number }
export interface AgeSeverityDataset { dataset: 'age-severity'; cells: AgeSeverityCell[] }
export interface CrowdSecGeoDataset { dataset: 'crowdsec-geo'; countries: TopDimensionRow[]; asns: TopDimensionRow[] }
export interface CrowdSecBehavioursDataset { dataset: 'crowdsec-behaviours'; behaviours: TopDimensionRow[] }
export interface SeverityCount { severity: string; count: number }
export interface EnrichedSeverityDataset { dataset: 'enriched-severity'; original: SeverityCount[]; current: SeverityCount[] }

export type FindingsFilter =
    | 'open' | 'resolved' | 'notAffected' | 'falsePositive' | 'reachable' | 'fixable'
    | 'unfixable' | 'exploitable' | 'malware' | 'eol' | 'aged' | 'detectionBlind'
    | 'suppressed' | 'testCode'

export interface ListParams {
    page?: number
    perPage?: number
    q?: string

    // Exact weakness filter (?cwe=79). Distinct from `q`, which is a substring
    // search: CWE-79 as a search also matches CWE-790 through CWE-799, so a
    // compliance report linking to "the findings behind this row" landed on a
    // bigger population than the row counted.
    cwe?: string | null
    filter?: FindingsFilter | null

    // Several buckets that must all hold (?filters=a,b). One entry is sent as the
    // legacy ?filter= so it also works against an API that predates the list.
    filters?: FindingsFilter[] | null
    sev?: string | null

    // Category slug (sca/sast/secrets/iac/license), scopes the list to one
    // dedicated category page. Omitted = every category (the aggregate page).
    category?: string | null

    // Analysis-state buckets to include (open/resolved/notAffected/suppressed).
    // Omitted or empty = every state EXCEPT suppressed (hidden by default). The
    // dedicated category pages default to ['open'].
    states?: FindingState[] | null

    // Include suppressed findings (hidden by default). Equivalent to adding
    // 'suppressed' to states; kept separate so a queue can offer a simple toggle.
    includeSuppressed?: boolean

    // Ranking lens. Omitted/'severity' = impact-severity DESC (default). 'priority'
    // = the org's active prioritization strategy tier ASC (oldest-first tie-break);
    // 'prediction' = likelihood DESC.
    sort?: 'severity' | 'priority' | 'prediction' | null

    // Repo scope, same convention as `scoped()` below: omitted or empty = org-wide.
    // The backend matches f."repoName" OR the owning ScannerRun's repo, so this
    // also catches CLI-ingested findings that carry a null repoName.
    fullName?: string

    // Per-request period, narrower than the page-level one: the findings
    // workbench's histogram filters the list to one week without re-scoping the
    // tiles and the chart. Wins over the construction-time period when set.
    from?: string
    to?: string
}

// Selectable analysis-state buckets for the state toggle.
export type FindingState = 'open' | 'resolved' | 'notAffected' | 'suppressed'

export type FindingsExportFormat = 'csv' | 'json'
export type FindingsExportScope = 'view' | 'all'

export interface FindingsExportParams {
    format: FindingsExportFormat
    scope: FindingsExportScope
    q?: string

    // Same exact weakness filter the list takes, so an export of "the findings
    // behind this row" matches the row.
    cwe?: string | null
    filter?: FindingsFilter | null
    filters?: FindingsFilter[] | null
    sev?: string | null
    category?: string | null
    states?: FindingState[] | null
    fullName?: string

    // Same per-request period as ListParams, so "export the current view" of a
    // week-filtered queue is that week's rows.
    from?: string
    to?: string
}

export interface FindingsExportFile {
    blob: Blob
    filename: string
}

// ─── Write payloads (scores sent as strings: backend parses + range-checks) ─

export interface TriagePayload {
    analysisState: string
    analysisJustification?: string
    analysisResponse?: string[]
    analysisDetail?: string
    cvssVector?: string
    cvssScore?: string
    cwssVector?: string
    cwssScore?: string
}

export interface ScorePayload {
    cvssVector?: string
    cvssScore?: string
    cwssVector?: string
    cwssScore?: string
    recastReason?: string
}

export interface BulkSuppressPayload {
    suppressionType: string
    reason?: string
    ignoreDays?: number
}

export interface BulkResult {
    success: number
    failed: number
    errors?: string[]
}

// ─────────────────────────────────────────────────────────────────────────

/**
 * Period bounds applied to every request this composable makes, as `?from=`/
 * `?to=` (epoch millis, or YYYY-MM-DD).
 *
 * A page-level scope like `fullName`, not a per-call one: when a compliance
 * report's evidence link opens the findings page for 2025-Q1, the rows, the
 * metrics strip, the histogram and the analysis datasets all have to describe
 * that quarter, or the page contradicts itself (F-253). Passing it once at
 * construction is what keeps the eight call sites inside FindingsPanel honest.
 */
export interface FindingsPeriod {
    from?: string
    to?: string

    /**
     * Scanner scope: raw ScannerRun.toolName values sent as `?tool=`, applied to
     * every request for exactly the reason the period bounds are.
     *
     * A getter or ref, not a plain array, because unlike the period this one
     * changes while the page is mounted: the user picks a tool and the same
     * composable instance has to start scoping. A value captured at construction
     * would pin every request to whatever was selected on mount.
     */
    tools?: MaybeRefOrGetter<string[] | undefined>
}

/**
 * The `?tool=` value for a scope right now, or '' when no tool is selected.
 *
 * Module-level rather than a closure inside useFindings: it is pure given the
 * scope, and the factory below is already at the complexity ceiling.
 */
function periodToolParam(period: FindingsPeriod): string {
    const tools = toValue(period.tools)

    return tools?.length ? tools.join(',') : ''
}

export interface StatsOptions {
    filter?: FindingsFilter | null
    filters?: FindingsFilter[] | null
    sev?: string
    q?: string
    cwe?: string
    states?: FindingState[] | null
}

export interface FacetParams {
    q?: string
    cwe?: string
    filter?: FindingsFilter | null
    filters?: FindingsFilter[] | null
    category?: string
    states?: FindingState[] | null
    fullName?: string
    from?: string
    to?: string
}

export function useFindings(period: FindingsPeriod = {}) {
    const auth = useVdbAuthStore()

    const toolParam = () => periodToolParam(period)

    // Merged into every request's query string. Empty when the page is unbounded
    // and unfiltered, which is the default and emits exactly the requests it
    // always did.
    function withPeriod(extra?: Record<string, string>): Record<string, string> | undefined {
        const out = { ...(extra ?? {}) }
        if (period.from) out.from = period.from
        if (period.to) out.to = period.to
        const tool = toolParam()
        if (tool) out.tool = tool

        return Object.keys(out).length ? out : undefined
    }

    // The API answers 503 + Retry-After while it is still computing an aggregate that it
    // keeps working on after the request gives up (vdb-site dashboard_warm.go). That means
    // "ask again", not "failed", so GETs retry a few times, abortably, before the page
    // shows an error.
    const WARMING_RETRIES = 3
    const WARMING_MAX_WAIT_MS = 6000

    const warmingDelayMs = (resp: Response): number => {
        const seconds = Number(resp.headers.get('retry-after'))
        const ms = Number.isFinite(seconds) && seconds > 0 ? seconds * 1000 : 3000

        return Math.min(Math.max(ms, 500), WARMING_MAX_WAIT_MS)
    }

    const sleepAbortable = (ms: number, signal?: AbortSignal | null): Promise<boolean> => new Promise(resolve => {
        if (signal?.aborted) {
            resolve(false)

            return
        }
        const timer = setTimeout(() => resolve(true), ms)
        signal?.addEventListener('abort', () => {
            clearTimeout(timer)
            resolve(false)
        }, { once: true })
    })

    async function call<T>(path: string, init?: RequestInit): Promise<FetchResult<T>> {
        const isGet = !init?.method || init.method.toUpperCase() === 'GET'
        try {
            let resp: Response
            for (let attempt = 0; ; attempt++) {
                resp = await fetch(`${API_BASE}${path}`, {
                    ...init,
                    headers: { ...auth.authHeaders(), ...(init?.headers ?? {}) },
                })
                if (resp.status !== 503 || !isGet || attempt >= WARMING_RETRIES) break
                if (!(await sleepAbortable(warmingDelayMs(resp), init?.signal))) {
                    return { error: 'Request cancelled' }
                }
            }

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

    // Every endpoint below accepts an optional repo `fullName`. Omitted (or empty)
    // means org-wide, the same convention the backend uses, where '' short-circuits
    // the repo predicate. This is what lets the dashboard's repo mode reuse the
    // whole findings surface without a parallel set of endpoints.
    function scoped(path: string, fullName?: string, extra?: Record<string, string>) {
        const qs = new URLSearchParams(withPeriod(extra))
        if (fullName) qs.set('fullName', fullName)
        const s = qs.toString()

        return s ? `${path}?${s}` : path
    }

    // A category slug scopes the whole surface to one dedicated page; merged in
    // as an extra query param alongside the optional repo `fullName`.
    function extraWithCategory(category?: string, base?: Record<string, string>): Record<string, string> | undefined {
        const extra = { ...(base ?? {}) }
        if (category) extra.category = category
        const s = Object.keys(extra)

        return s.length ? extra : undefined
    }

    // scope='lite' skips the expensive fixable/unfixable buckets (dashboard use).
    const fetchMetrics = (scope?: 'lite', fullName?: string, category?: string, signal?: AbortSignal) => {
        return call<FindingsMetrics>(scoped('/findings/metrics', fullName,
            extraWithCategory(category, scope === 'lite' ? { scope: 'lite' } : undefined)), { signal })
    }

    // `opts` is passed only by the workbench, which asks for the severity-stacked
    // weeks under the page's filters. Every other caller keeps the two-argument
    // request it always made.
    function fetchStats(fullName?: string, category?: string, signal?: AbortSignal, opts?: StatsOptions) {
        if (!opts) return call<FindingsStats>(scoped('/findings/stats', fullName, extraWithCategory(category)), { signal })

        const extra: Record<string, string> = { by: 'severity' }
        const pair = filterQueryPair(opts.filter, opts.filters)

        if (pair) extra[pair[0]] = pair[1]
        if (opts.sev) extra.sev = opts.sev
        if (opts.q) extra.q = opts.q
        if (opts.cwe) extra.cwe = opts.cwe
        if (opts.states?.length) extra.states = opts.states.join(',')

        return call<FindingsStats>(scoped('/findings/stats', fullName, extraWithCategory(category, extra)), { signal })
    }

    // The severity bands for the current filters, `sev` left out on purpose so
    // each band shows what choosing it would leave. A 404 or 405 comes back as
    // notImplemented: the lens then shows no counts instead of wrong ones.
    function fetchFacets(params: FacetParams = {}, signal?: AbortSignal) {
        const qs = new URLSearchParams()
        const pair = filterQueryPair(params.filter, params.filters)

        if (params.q) qs.set('q', params.q)
        if (params.cwe) qs.set('cwe', params.cwe)
        if (pair) qs.set(pair[0], pair[1])
        if (params.category) qs.set('category', params.category)
        if (params.states?.length) qs.set('states', params.states.join(','))
        if (params.fullName) qs.set('fullName', params.fullName)
        const from = params.from || period.from
        const to = params.to || period.to
        if (from) qs.set('from', from)
        if (to) qs.set('to', to)
        const tool = toolParam()
        if (tool) qs.set('tool', tool)
        const query = qs.toString()

        return call<FindingsFacets>(query ? `/findings/facets?${query}` : '/findings/facets', { signal })
    }

    // One bucket's top findings and 27 week trend in one cached call, so the
    // dashboard panel does not re-run the metrics.
    function fetchMetricDetail(
        metric: FindingsFilter,
        params: { fullName?: string; category?: string; limit?: number; filters?: FindingsFilter[] } = {},
        signal?: AbortSignal,
    ) {
        const extra: Record<string, string> = { metric }

        if (params.limit) extra.limit = String(params.limit)
        if (params.filters?.length) extra.filters = params.filters.join(',')

        return call<MetricDetail>(scoped('/findings/metric-detail', params.fullName, extraWithCategory(params.category, extra)), { signal })
    }

    // `signal` is a trailing parameter, never folded into `params`: page tests
    // assert the exact params object these are called with.
    function fetchFindings(params: ListParams = {}, signal?: AbortSignal) {
        const qs = new URLSearchParams()

        qs.set('page', String(params.page ?? 1))
        qs.set('perPage', String(params.perPage ?? 50))
        if (params.q) qs.set('q', params.q)
        if (params.cwe) qs.set('cwe', String(params.cwe))
        const pair = filterQueryPair(params.filter, params.filters)
        if (pair) qs.set(pair[0], pair[1])
        if (params.sev) qs.set('sev', params.sev)
        if (params.category) qs.set('category', params.category)
        if (params.states && params.states.length) qs.set('states', params.states.join(','))
        if (params.includeSuppressed) qs.set('includeSuppressed', 'true')
        if (params.sort && params.sort !== 'severity') qs.set('sort', params.sort)
        if (params.fullName) qs.set('fullName', params.fullName)
        const from = params.from || period.from
        const to = params.to || period.to
        if (from) qs.set('from', from)
        if (to) qs.set('to', to)
        const listTool = toolParam()
        if (listTool) qs.set('tool', listTool)

        return call<FindingsListPage>(`/findings?${qs.toString()}`, { signal })
    }

    async function exportFindings(params: FindingsExportParams): Promise<FetchResult<FindingsExportFile>> {
        const qs = new URLSearchParams()

        qs.set('format', params.format)
        qs.set('scope', params.scope)

        // A table rather than a run of ifs: this list only grows, and each new
        // `if` was pushing the function past the complexity ceiling.
        const exportPair = filterQueryPair(params.filter, params.filters)
        const optional: Array<[string, string | undefined]> = [
            ['q', params.q],
            ['cwe', params.cwe ? String(params.cwe) : undefined],
            exportPair ?? ['filter', undefined],
            ['sev', params.sev],
            ['category', params.category],
            ['states', params.states?.length ? params.states.join(',') : undefined],
            ['fullName', params.fullName],

            // An export taken from a period-scoped page must be that period's rows.
            ['from', params.from || period.from],
            ['to', params.to || period.to],

            // Likewise the scanner filter, but only for scope='view'. scope='all'
            // is deliberately identity-only — "all findings" means the whole
            // estate, the same way it ignores q and filter.
            //
            // Note the server still expands each selected identity to its full
            // history, so a view filtered to one tool can export occurrences
            // another tool recorded for the same CVE, package and repo. That is
            // the audit contract, not an oversight: the export answers
            // "everything we know about these findings", not "everything this
            // tool said".
            ['tool', params.scope === 'view' ? toolParam() : ''],
        ]

        for (const [key, value] of optional) {
            if (value) qs.set(key, value)
        }

        try {
            const resp = await fetch(`${API_BASE}/findings/export?${qs.toString()}`, {
                headers: {
                    ...auth.authHeaders(),
                    Accept: params.format === 'csv' ? 'text/csv' : 'application/json',
                },
            })

            if (resp.status === 401) {
                auth.logout()

                return { error: 'Session expired' }
            }
            if (!resp.ok) {
                return { error: `HTTP ${resp.status}` }
            }

            const disposition = resp.headers.get('Content-Disposition') ?? ''
            const match = /filename="([^"]+)"/.exec(disposition)
            const fallback = `vulnetix-findings-audit.${params.format}`
            const blob = await resp.blob()

            return {
                data: {
                    blob,
                    filename: match?.[1] ?? fallback,
                },
            }
        } catch (e) {
            return { error: e instanceof Error ? e.message : 'Network error' }
        }
    }

    function fetchEnrichment(findingUuid: string, signal?: AbortSignal) {
        return call<FindingEnrichment>(`/findings/${findingUuid}/enrichment`, { signal })
    }

    // ─── Write paths (triage / custom score / bulk) ───────────────────────────
    // Each mints an immutable VEX version server-side (vdb-site finding_triage.go).
    //
    // Every one of these changes analysisState, suppression, or the custom
    // scores that decide severity and priorityTier: row membership, page
    // composition and sort order, not one row's cells. So they purge whole
    // domains rather than patching cached rows, and they purge the containers
    // and cloud lists too, because both project Triage/Suppression state.
    //
    // Purging is gated on `res.data`, not `!res.error`: a bulk write answers
    // { success, failed } with no error, and those successes moved rows.

    async function updateTriage(findingUuid: string, payload: TriagePayload) {
        const res = await call<{ ok: boolean }>(`/findings/${findingUuid}/triage`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
        })

        if (res.data) purgeDomains(...TRIAGE_DOMAINS)

        return res
    }

    async function updateScore(findingUuid: string, payload: ScorePayload) {
        const res = await call<{ ok: boolean }>(`/findings/${findingUuid}/score`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
        })

        if (res.data) purgeDomains(...TRIAGE_DOMAINS)

        return res
    }

    async function bulkTriage(findingUuids: string[], payload: TriagePayload) {
        const res = await call<BulkResult>('/findings/bulk/triage', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ findingUuids, ...payload }),
        })

        if (res.data) purgeDomains(...TRIAGE_DOMAINS)

        return res
    }

    async function bulkSuppress(findingUuids: string[], payload: BulkSuppressPayload) {
        const res = await call<BulkResult>('/findings/bulk/suppress', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ findingUuids, ...payload }),
        })

        // Writes Suppression rows as well as Triage, and /containers filters on
        // `NOT suppressed`.
        if (res.data) purgeDomains(...SUPPRESSION_DOMAINS)

        return res
    }

    async function bulkScore(findingUuids: string[], payload: ScorePayload) {
        const res = await call<BulkResult>('/findings/bulk/score', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ findingUuids, ...payload }),
        })

        if (res.data) purgeDomains(...TRIAGE_DOMAINS)

        return res
    }

    // Only `timeline` and `severity-trend` honour ?window=; the rest are snapshots
    // of current exposure and ignore it (see the backend comment in findings.go).
    // All of them accept ?fullName= for repo scoping.
    const fetchAnalysis = <T extends object>(
        dataset: string,
        opts: { window?: AnalysisWindow; fullName?: string; category?: string } = {},
        signal?: AbortSignal,
    ) => {
        return call<T>(scoped(
            `/findings/analysis/${dataset}`,
            opts.fullName,
            extraWithCategory(opts.category, opts.window ? { window: opts.window } : undefined),
        ), { signal })
    }

    const fetchTimeline = (window?: AnalysisWindow, fullName?: string, category?: string, signal?: AbortSignal) =>
        fetchAnalysis<TimelineDataset>('timeline', { window, fullName, category }, signal)

    const fetchSeverityTrend = (window?: AnalysisWindow, fullName?: string, category?: string, signal?: AbortSignal) =>
        fetchAnalysis<SeverityTrendDataset>('severity-trend', { window, fullName, category }, signal)

    const fetchStateDistribution = (fullName?: string, category?: string, signal?: AbortSignal) =>
        fetchAnalysis<StateDistributionDataset>('state-distribution', { fullName, category }, signal)

    const fetchRiskBreakdown = (fullName?: string, category?: string, signal?: AbortSignal) =>
        fetchAnalysis<RiskBreakdownDataset>('risk-breakdown', { fullName, category }, signal)

    const fetchExposureSources = (fullName?: string, category?: string, signal?: AbortSignal) =>
        fetchAnalysis<ExposureSourcesDataset>('exposure-sources', { fullName, category }, signal)

    const fetchScoreDistribution = (fullName?: string, category?: string, signal?: AbortSignal) =>
        fetchAnalysis<ScoreDistributionDataset>('score-distribution', { fullName, category }, signal)

    const fetchCvssEpssScatter = (fullName?: string, category?: string, signal?: AbortSignal) =>
        fetchAnalysis<CvssEpssScatterDataset>('cvss-epss-scatter', { fullName, category }, signal)

    const fetchConcentration = (fullName?: string, category?: string, signal?: AbortSignal) =>
        fetchAnalysis<ConcentrationDataset>('concentration', { fullName, category }, signal)

    const fetchExploitMaturity = (fullName?: string, category?: string, signal?: AbortSignal) =>
        fetchAnalysis<ExploitMaturityDataset>('exploit-maturity', { fullName, category }, signal)

    const fetchComposition = (fullName?: string, category?: string, signal?: AbortSignal) =>
        fetchAnalysis<CompositionDataset>('composition', { fullName, category }, signal)

    const fetchFixExploitMatrix = (fullName?: string, category?: string, signal?: AbortSignal) =>
        fetchAnalysis<FixExploitMatrixDataset>('fix-exploit-matrix', { fullName, category }, signal)

    const fetchAgeSeverity = (fullName?: string, category?: string, signal?: AbortSignal) =>
        fetchAnalysis<AgeSeverityDataset>('age-severity', { fullName, category }, signal)

    const fetchCrowdSecGeo = (fullName?: string, category?: string, signal?: AbortSignal) =>
        fetchAnalysis<CrowdSecGeoDataset>('crowdsec-geo', { fullName, category }, signal)

    const fetchCrowdSecBehaviours = (fullName?: string, category?: string, signal?: AbortSignal) =>
        fetchAnalysis<CrowdSecBehavioursDataset>('crowdsec-behaviours', { fullName, category }, signal)

    const fetchEnrichedSeverity = (fullName?: string, category?: string, signal?: AbortSignal) =>
        fetchAnalysis<EnrichedSeverityDataset>('enriched-severity', { fullName, category }, signal)

    const fetchMttr = (fullName?: string, category?: string, signal?: AbortSignal) =>
        fetchAnalysis<MttrDataset>('mttr', { fullName, category }, signal)

    const fetchRiskOwnership = (fullName?: string, category?: string, signal?: AbortSignal) =>
        fetchAnalysis<RiskOwnershipDataset>('risk-ownership', { fullName, category }, signal)

    const fetchRiskPriority = (fullName?: string, category?: string, signal?: AbortSignal) =>
        fetchAnalysis<RiskPriorityDataset>('risk-priority', { fullName, category }, signal)

    // Not an /analysis dataset: it has its own cache key (keyed on the active
    // strategy's rules) so editing a strategy re-ranks the diagram immediately.
    const fetchStrategyLens = (fullName?: string, category?: string) =>
        call<StrategyLensDataset>(scoped('/findings/strategy-lens', fullName, extraWithCategory(category)))

    return {
        fetchAnalysis,
        fetchMetrics,
        fetchStats,
        fetchFacets,
        fetchMetricDetail,
        fetchFindings,
        exportFindings,
        fetchEnrichment,
        updateTriage,
        updateScore,
        bulkTriage,
        bulkSuppress,
        bulkScore,
        fetchTimeline,
        fetchSeverityTrend,
        fetchStateDistribution,
        fetchRiskBreakdown,
        fetchExposureSources,
        fetchScoreDistribution,
        fetchCvssEpssScatter,
        fetchConcentration,
        fetchExploitMaturity,
        fetchComposition,
        fetchFixExploitMatrix,
        fetchAgeSeverity,
        fetchCrowdSecGeo,
        fetchCrowdSecBehaviours,
        fetchEnrichedSeverity,
        fetchMttr,
        fetchRiskOwnership,
        fetchRiskPriority,
        fetchStrategyLens,
    }
}
