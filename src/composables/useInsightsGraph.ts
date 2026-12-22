// useInsightsGraph: typed fetch helpers for the /resolve/graph page.
//
// Reads the Insights* tables written by `vulnesis analyze` (CLI → vdb-api
// /v2/cli.insights → vdb-site /v1/insights/*). Mirrors the useScannerResults
// idiom exactly: raw fetch + Bearer JWT, 401 → logout, 405/blank-404 →
// notImplemented, so the page can render a placeholder until the endpoint ships.
//
// The API is split the way the page loads, not the way the tables are laid out.
// fetchGraph() returns only the repo-level skeleton; a repo's interior is fetched
// by fetchRepoNodes() when the user actually opens it. A large org would be
// hundreds of thousands of nodes, and none of them are worth downloading until
// someone looks.

import { useInsightsGraphPrefsStore } from '@/stores/insights-graph-prefs'
import { useVdbAuthStore } from '@/stores/vdb-auth'

const API_BASE = '/api/site/v1'

export interface FetchResult<T> {
    data?: T
    error?: string
    notImplemented?: boolean
    notFound?: boolean
}

// ─────────────────────────────────────────────────────────────────────────
// Wire types
// ─────────────────────────────────────────────────────────────────────────

export interface InsightsRepo {
    repoId: string
    orgKey?: string
    repoName?: string
    branchName?: string
    commitSha?: string
    runUuid: string
    analysedAt: number

    // The head commit's own timestamp: "analysed as of when the code last changed".
    // Absent on runs from CLIs that predate it.
    headCommittedAt?: number

    // What the repo holds. The canvas badges an unopened repo with these, so a repo
    // with nothing in it never looks the same as a repo we simply haven't fetched.
    nodeCount: number
    edgeCount: number
    crossRepoEdgeCount: number
    metricCount: number
    evidenceCount: number
    commitsWalked: number
}

export interface InsightsCrossLink {
    joinKind: string
    joinKey: string
    fromRepoId: string
    toRepoId: string
    fromNodeId: string
    toNodeId: string
    confidence: number
    matchType: string

    // Provenance: the two scans this edge was formed from. Set on materialised edges.
    fromRunUuid?: string
    toRunUuid?: string
}

export interface InsightsGraphSkeleton {
    repos: InsightsRepo[]
    links: InsightsCrossLink[]

    // Echoed back by the server: the instant this graph was resolved at, 0 for live. The
    // page labels the canvas from this, never from what it asked for.
    asOf?: number
}

// One point in time the graph can be rewound to, the moment a scan landed. There is no
// stored "graph at time T": every endpoint resolves each repo to the newest run it had at
// or before the instant, which is why the instants worth offering are exactly these.
export interface InsightsSnapshot {
    at: number

    // Set when exactly one run landed at this instant, which is what makes it nameable.
    // Several at once is a bulk upload and naming one of them would misdescribe it.
    runUuid?: string
    repoId?: string
    repoName?: string
    commitSha?: string

    // Runs at this instant, and repositories analysed at all by it. A snapshot from before
    // half the estate was onboarded is a smaller graph, not a broken one.
    runCount: number
    repoCount: number
}

export interface InsightsSnapshotList {
    snapshots: InsightsSnapshot[]

    // The read hit the server's history cap: older instants exist but are not listed.
    truncated?: boolean
}

export interface InsightsNode {
    nodeId: string
    kind: string
    name: string
    qualifiedName?: string
    path?: string
    startLine?: number
    endLine?: number
    language?: string
    purl?: string
    exported: boolean
    properties?: unknown
}

export interface InsightsEdge {
    edgeId: string
    kind: string
    from: string
    to: string
    confidence: number
    resolution?: string
    properties?: unknown
}

export interface InsightsRepoGraph {
    repoId: string
    runUuid: string
    nodes: InsightsNode[]
    edges: InsightsEdge[]

    // The canvas must be able to tell "this is all of it" from "this is some of it".
    truncated: boolean
    nodeTotal: number
    edgeTotal: number
    nodesReturned: number
    edgesReturned: number
}

// The security-intel overlay for one repo. Same node/edge shape as the interior so
// the canvas merges it in without special-casing; nodes carry global-identifiable
// fields (purl for dependencies, qualifiedName = CVE for findings) so canonical
// identity dedupes an exploit or CVE that appears in several repos onto one node.
export interface InsightsRepoIntel {
    repoId: string
    runUuid?: string
    nodes: InsightsNode[]
    edges: InsightsEdge[]
}

export interface InsightsMetric {
    metricId: string
    family: string
    name: string

    // The formula and its cutoffs, verbatim from the report. A number whose meaning
    // you have to go and look up is a number people will misread.
    definition: string

    unit?: string
    statistic?: string
    valueNum?: number | null
    valueText?: string | null
    valueBool?: boolean | null
    classification?: string
    thresholds?: string

    // The window this metric was computed over. A commit count with no window is a vibe.
    windowSince?: number | null
    windowUntil?: number | null
    windowLabel?: string

    // The sources the metric's definition cites: [{title?, url}].
    references?: Array<{ title?: string, url: string }>

    evidenceSemantics?: string
    evidenceCompleteness?: string
    populationSize?: number | null
    omittedCount: number
    truncationReason?: string

    // Counted from the evidence rows actually stored, not a number the report asserted
    // about itself. If it disagrees with the value, the metric is lying and you can see it.
    evidenceCount: number
}

export interface InsightsNodeDetail {
    repoId: string
    runUuid?: string
    node: InsightsNode
    neighbours: InsightsEdge[]
    citedBy: InsightsMetric[]
    crossings: Array<{
        joinKind: string
        joinKey: string
        role: string
        targetRepoHint?: string
        confidence: number
    }>
}

export interface InsightsSummary {
    repos: InsightsRepo[]
    totals: { repos: number, nodes: number, edges: number, metrics: number }
}

export interface InsightsTrendPoint {
    at: number
    commitSha?: string
    valueNum?: number | null
    valueText?: string | null
    valueBool?: boolean | null
    classification?: string
    completeness?: string
    omittedCount: number
}

// One evidence item behind a metric. For `RECORD` evidence the record itself is inlined, the
// point of the drill-down is to see the commit, not a pointer to a commit. GRAPH_ELEMENT
// records carry {elementType, element} for a repo metric, or {elementType, matches:[{repoId,
// element}]} for an org metric, where the same id can legitimately match in several repos.
export interface InsightsEvidenceItem {
    kind: 'SARIF' | 'VEX' | 'CYCLONEDX' | 'SPDX' | 'SCORECARD' | 'RECORD'
    recordType?: string
    recordUuid?: string
    record?: Record<string, unknown>

    // Set when the thing this item names could not be loaded. Rendered as an explicit
    // error row, a silent nil record is how "RECORD" with no content happened.
    hydrationError?: string

    sarifRunIndex?: number
    sarifResultIndex?: number
    vexStatementIndex?: number
    bomRef?: string
    spdxId?: string
    scorecardCheck?: string
}

export interface InsightsEvidencePage {
    metricId: string
    family?: string
    name: string
    definition: string
    unit?: string
    statistic?: string
    value: number | null
    valueNum?: number | null
    valueText?: string | null
    valueBool?: boolean | null
    classification?: string
    thresholds?: string
    windowSince?: number | null
    windowUntil?: number | null
    windowLabel?: string
    references?: Array<{ title?: string, url: string }>

    evidenceSemantics: string
    evidenceCompleteness: string
    populationSize: number | null
    omittedCount: number
    truncationReason?: string

    // What kinds of evidence back this metric, across the whole set (not just this page).
    kindCounts?: Record<string, number>

    items: InsightsEvidenceItem[]
    pagination: { page: number, perPage: number, total: number, totalPages: number }

    // Whether the stored evidence actually accounts for the metric's value. It should always be
    // true, the CLI refuses to emit a report where it is false, and the API refuses to store one.
    // If it is ever false, the number on screen is lying and the UI says so rather than showing it
    // like any other.
    reconciles: boolean
}

// The run itself: tool, window, collectors, diagnostics, truncation, history.
export interface InsightsRunDetail {
    runUuid: string
    repoId: string
    orgKey?: string
    repoName?: string
    branchName?: string
    commitSha?: string
    remoteUrl?: string
    createdAt: number
    startedAt?: number
    completedAt?: number
    durationSeconds?: number
    headCommittedAt?: number
    toolName?: string
    toolVersion?: string
    catalogVersion?: string
    windowSince?: number
    windowUntil?: number
    commitsWalked: number
    commitLimit?: number
    metricCount: number
    evidenceCount: number
    nodeCount: number
    edgeCount: number
    crossRepoEdgeCount: number
    collectors?: Array<{ name: string, status: string, reason?: string, durationSeconds?: number }>
    diagnostics?: Array<{ level: string, collector?: string, metricId?: string, message: string, caveat?: boolean }>
    graphTruncation?: { nodesOmitted?: number, edgesOmitted?: number, filesSkipped?: number, reason?: string }
    hasReport: boolean
    history: Array<{ runUuid: string, createdAt: number, commitSha?: string }>
}

// One row from the browse-everything endpoint: the full record, and how many metrics cite it.
export interface InsightsRecordRow {
    record: Record<string, unknown>
    citedBy: number
}

export interface InsightsRecordsPage {
    repoId: string
    runUuid: string
    type: string
    items: InsightsRecordRow[]
    counts: Record<string, number>
    pagination: { page: number, perPage: number, total: number, totalPages: number }
    sort: string
    dir: string
}

export interface InsightsOrgMetrics {
    runUuid?: string
    builtAt?: number
    metrics: InsightsMetric[]
    diagnostics?: Array<{ level: string, message: string, caveat?: boolean }>

    // The hourly job has not run for this org yet. Distinct from "the org has no problems".
    pending?: boolean
    message?: string
}

export function useInsightsGraph() {
    const auth = useVdbAuthStore()
    const prefs = useInsightsGraphPrefsStore()

    // Time-shift is applied here, once, rather than at each call site. Every insights
    // endpoint resolves `at` the same way, each repo to the newest run it had at or
    // before that instant, so stamping it centrally is what guarantees the canvas, the
    // side panel and the drawers are all describing the same moment. A call site that
    // forgot the parameter would silently mix a snapshot with head.
    function withAsOf(path: string): string {
        if (!prefs.asOf) {
            return path
        }

        return `${path}${path.includes('?') ? '&' : '?'}at=${prefs.asOf}`
    }

    async function call<T>(
        path: string,
        init?: RequestInit,
        // Set for the one request that must ignore the time shift: the snapshot list itself.
        ignoreTimeShift = false,
    ): Promise<FetchResult<T>> {
        try {
            const resp = await fetch(`${API_BASE}${ignoreTimeShift ? path : withAsOf(path)}`, {
                ...init,
                headers: { ...auth.authHeaders(), ...(init?.headers ?? {}) },
            })

            if (resp.status === 401) {
                auth.logout()

                return { error: 'Session expired' }
            }
            if (resp.status === 405) {
                return { notImplemented: true }
            }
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
                const msg = body && typeof body === 'object' && 'error' in body
                    ? String((body as Record<string, unknown>).error)
                    : `Request failed (${resp.status})`

                return { error: msg }
            }

            return { data: body as T }
        } catch (e) {
            return { error: e instanceof Error ? e.message : 'Network error' }
        }
    }

    return {
        fetchSummary: () => call<InsightsSummary>('/insights/summary'),

        // The instants the graph can be rewound to, newest first. Deliberately not
        // time-shifted itself, the picker must keep listing every snapshot, including the
        // ones after the one currently selected, or you could rewind but never come back.
        fetchSnapshots: (limit = 200) =>
            call<InsightsSnapshotList>(`/insights/snapshots?limit=${limit}`, undefined, true),

        // The repo-level skeleton: every analysed repo, and the edges between them. The
        // edges are derived server-side by matching one repo's provides against another's
        // consumes, no repo ever saw another repo.
        fetchGraph: () => call<InsightsGraphSkeleton>('/insights/graph'),

        // One repo's interior. This is the lazy-load, fired when a repo node is opened.
        // The limit matches the server cap: an 8k-node interior is normal, and the canvas
        // aggregates it into clusters rather than asking for less than there is.
        //
        // ignoreTimeShift is for embeds outside /resolve/graph (the finding page's
        // repo-scoped canvas): those pages describe now, and silently inheriting the
        // graph page's rewind pref would mix a snapshot into a live page.
        fetchRepoNodes: (repoId: string, limit = 20000, kinds?: string[], opts?: { ignoreTimeShift?: boolean }) => {
            const params = new URLSearchParams({ limit: String(limit) })
            if (kinds?.length) {
                params.set('kind', kinds.join(','))
            }

            return call<InsightsRepoGraph>(
                `/insights/graph/${encodeURIComponent(repoId)}/nodes?${params.toString()}`,
                undefined,
                opts?.ignoreTimeShift ?? false,
            )
        },

        // One repo's security-intel overlay: finding, malware, EOL, KEV, exploit, bug
        // bounty, detection-rule, CBOM and AI-BOM nodes, plus the dependency/finding
        // nodes they attach to so the edges resolve against the interior already loaded.
        // Fired after the interior lands; these kinds are off by default in the filter.
        fetchRepoIntel: (repoId: string, opts?: { ignoreTimeShift?: boolean }) =>
            call<InsightsRepoIntel>(
                `/insights/graph/${encodeURIComponent(repoId)}/intel`,
                undefined,
                opts?.ignoreTimeShift ?? false,
            ),

        fetchNodeDetail: (repoId: string, nodeId: string, runUuid?: string) => {
            const params = new URLSearchParams({ repoId, nodeId })
            if (runUuid) {
                params.set('runUuid', runUuid)
            }

            return call<InsightsNodeDetail>(`/insights/node?${params.toString()}`)
        },

        fetchMetrics: (repoId: string, family?: string) =>
            call<{ repoId: string, runUuid: string, metrics: InsightsMetric[] }>(
                `/insights/metrics?repoId=${encodeURIComponent(repoId)}${family ? `&family=${family}` : ''}`,
            ),

        // repoId absent means the org-scoped series, the org metrics have history too.
        fetchTrend: (metricId: string, repoId?: string) => {
            const params = new URLSearchParams({ metricId })
            if (repoId) {
                params.set('repoId', repoId)
            }

            return call<{ repoId: string, metricId: string, points: InsightsTrendPoint[] }>(
                `/insights/trends?${params.toString()}`,
            )
        },

        // The run itself: tool, window + commit cap, timings, collectors, the diagnostics
        // that explain every degraded number, graph truncation, and the run history.
        fetchRun: (repoId: string, runUuid?: string) => {
            const params = new URLSearchParams({ repoId })
            if (runUuid) {
                params.set('runUuid', runUuid)
            }

            return call<InsightsRunDetail>(`/insights/run?${params.toString()}`)
        },

        // Browse everything the scan stored, not only what a metric cited.
        fetchRecords: (repoId: string, type: string, opts?: {
            page?: number, perPage?: number, sort?: string, dir?: string, q?: string,
        }) => {
            const params = new URLSearchParams({ repoId, type })
            if (opts?.page) params.set('page', String(opts.page))
            if (opts?.perPage) params.set('perPage', String(opts.perPage))
            if (opts?.sort) params.set('sort', opts.sort)
            if (opts?.dir) params.set('dir', opts.dir)
            if (opts?.q) params.set('q', opts.q)

            return call<InsightsRecordsPage>(`/insights/records?${params.toString()}`)
        },

        // An open-format attachment from the stored report, what a sarifRunIndex/resultIndex
        // evidence pointer dereferences into.
        fetchAttachment: (repoId: string, kind: string, runUuid?: string) => {
            const params = new URLSearchParams({ repoId, kind })
            if (runUuid) {
                params.set('runUuid', runUuid)
            }

            return call<{ runUuid: string, kind: string, attachment: unknown }>(
                `/insights/attachment?${params.toString()}`,
            )
        },

        // The verbatim report, for download. A link, not a fetch, the browser streams it.
        // The time shift is stamped here too, so downloading while rewound downloads the
        // report being looked at rather than the newest one.
        reportUrl: (repoId: string, runUuid?: string) => {
            const params = new URLSearchParams({ repoId })
            if (runUuid) {
                params.set('runUuid', runUuid)
            }

            return `${API_BASE}${withAsOf(`/insights/report?${params.toString()}`)}`
        },

        // The drill-down. A metric of 23 opens into the 23 things it counted.
        //
        // repoId is optional: an org metric (orphaned repos, the org bus factor) has no repository,
        // and requiring one would make exactly the metrics that matter most undrillable.
        fetchEvidence: (metricId: string, repoId?: string, page = 1, perPage = 50) => {
            const params = new URLSearchParams({
                metricId,
                page: String(page),
                perPage: String(perPage),
            })
            if (repoId) {
                params.set('repoId', repoId)
            }

            return call<InsightsEvidencePage>(`/insights/evidence?${params.toString()}`)
        },

        // The metrics no single repository can compute.
        fetchOrgMetrics: () => call<InsightsOrgMetrics>('/insights/org/metrics'),
    }
}
