// Cache keys for the console's list and aggregate endpoints.
//
// One builder per endpoint rather than template literals at the call sites,
// because each of these rules is a bug if a page forgets it:
//
//  - every request parameter is in the key. A key that omits `page` serves page
//    1's rows for page 2.
//  - `states` is sorted. ['open','resolved'] and ['resolved','open'] are one
//    request, and an unsorted key caches it twice.
//  - `from`/`to` are always present. A compliance evidence link carries a
//    period; reusing an unbounded entry for it would show today's estate for
//    last quarter's control.
//  - empty, false and undefined are omitted, so `filter: null` and an absent
//    filter share one entry.
//
// `persist: false` marks a key as memory-only. Free-text search is unbounded in
// cardinality, so those responses stay in the session and never reach disk.
// Deciding that here rather than per call site is the point: eight list pages
// can carry a `q`, and "remember to pass persist: !q" holds for about a month.

export interface SourceKey {
    key: string

    /** False keeps the response in memory but out of IndexedDB. */
    persist: boolean
}

type Param = string | number | boolean | string[] | null | undefined

const isEmpty = (value: Param): boolean =>
    value === undefined || value === null || value === '' || value === false
    || (Array.isArray(value) && value.length === 0)

/** Deterministic, sorted, empty-omitted. Array values are sorted too. */
export const qsKey = (params: Record<string, Param>): string => {
    const parts: string[] = []

    for (const name of Object.keys(params).sort()) {
        const value = params[name]
        if (isEmpty(value)) continue

        parts.push(`${name}=${Array.isArray(value) ? [...value].sort().join('+') : String(value)}`)
    }

    return parts.join('&')
}

const key = (prefix: string, params: Record<string, Param>, volatile?: Param): SourceKey => ({
    key: `${prefix}:${qsKey(params)}`,
    persist: isEmpty(volatile),
})

export interface FindingsScope {
    fullName?: string
    category?: string
    from?: string | number
    to?: string | number

    // Raw ScannerRun.toolName values from the tool filter. In the key for every
    // findings dataset, not just the list: the filter re-scopes the metric tiles
    // and the histogram too, so a shared key would paint Trivy's tile counts
    // over Semgrep's rows.
    tools?: string[]
}

export interface FindingsListParams extends FindingsScope {
    page?: number
    perPage?: number
    q?: string
    cwe?: string
    filter?: string

    // The tiles in force when more than one is. Sorted in the key: [a, b] and
    // [b, a] are one request.
    filters?: string[]
    sev?: string
    sort?: string
    states?: string[]
}

export const findingsListKey = (p: FindingsListParams): SourceKey => key('findings/list', {
    page: p.page,
    perPage: p.perPage,
    q: p.q,
    cwe: p.cwe,
    filter: p.filter,
    filters: p.filters,
    sev: p.sev,
    sort: p.sort,
    states: p.states,
    fullName: p.fullName,
    category: p.category,
    from: p.from,
    to: p.to,
    tools: p.tools,
}, p.q)

export const findingsMetricsKey = (pass: 'lite' | 'full', p: FindingsScope): SourceKey =>
    key(`findings/metrics/${pass}`, {
        fullName: p.fullName,
        category: p.category,
        from: p.from,
        to: p.to,
        tools: p.tools,
    })

export interface FindingsStatsParams extends FindingsScope {

    /** 'severity' for the stacked weeks; absent for the legacy histogram. */
    by?: string
    filter?: string
    filters?: string[]
    sev?: string
    q?: string
    cwe?: string
    states?: string[]
}

// The stacked weeks answer to the page's filters, so every one is in the key:
// a shared key would draw the Reachable chart over the Exploitable queue.
// `q` is free text, so it keeps the entry out of IndexedDB like the list does.
export const findingsStatsKey = (p: FindingsStatsParams): SourceKey => key('findings/stats', {
    by: p.by,
    filter: p.filter,
    filters: p.filters,
    sev: p.sev,
    q: p.q,
    cwe: p.cwe,
    states: p.states,
    fullName: p.fullName,
    category: p.category,
    from: p.from,
    to: p.to,
    tools: p.tools,
}, p.q)

export const findingsFacetsKey = (p: FindingsStatsParams): SourceKey => key('findings/facets', {
    filter: p.filter,
    filters: p.filters,
    q: p.q,
    cwe: p.cwe,
    states: p.states,
    fullName: p.fullName,
    category: p.category,
    from: p.from,
    to: p.to,
    tools: p.tools,
}, p.q)

export const findingsAnalysisKey = (dataset: string, p: FindingsScope & { window?: string }): SourceKey =>
    key(`findings/analysis/${dataset}`, {
        window: p.window,
        fullName: p.fullName,
        category: p.category,
        from: p.from,
        to: p.to,
        tools: p.tools,
    })

export const findingsEnrichmentKey = (findingUuid: string): SourceKey => ({
    key: `findings/enrichment:${findingUuid}`,
    persist: true,
})

export const containersListKey = (p: {
    q?: string
    severity?: string
    fullName?: string
    page?: number
    perPage?: number
    tools?: string[]
}): SourceKey => key('containers/list', {
    q: p.q,
    severity: p.severity,
    fullName: p.fullName,
    page: p.page,
    perPage: p.perPage,
    tools: p.tools,
}, p.q)

export const containersStatsKey = (fullName?: string, tools?: string[]): SourceKey =>
    key('containers/stats', { fullName, tools })

export const malwareListKey = (p: {
    q?: string
    ecosystem?: string
    repo?: string
    package?: string
    sort?: string
    dir?: string
    page?: number
    perPage?: number
    tools?: string[]
}): SourceKey => key('malware/list', {
    q: p.q,
    ecosystem: p.ecosystem,
    repo: p.repo,
    package: p.package,
    sort: p.sort,
    dir: p.dir,
    page: p.page,
    perPage: p.perPage,
    tools: p.tools,
}, p.q)

export const malwareStatsKey = (): SourceKey => ({ key: 'malware/stats', persist: true })

/** Every cloud filter, including the ones only the URL knows about. */
export type CloudFilterParams = Record<string, Param>

export const cloudGroupedKey = (f: CloudFilterParams): SourceKey => key('cloud/grouped', f, f.q)

export const cloudListKey = (f: CloudFilterParams): SourceKey => key('cloud/list', f, f.q)

export const cloudCoverageKey = (): SourceKey => ({ key: 'cloud/coverage', persist: true })

/** Runtime findings (/resolve/runtime). The search keeps the page out of IndexedDB. */
export const runtimeFindingsKey = (query: Record<string, string>): SourceKey => key('cloud/runtime', query, query.q)

// ── Catalog-correlation pages (detection-rules, KEV, EOL, bug bounty) ───────
//
// These endpoints are domain 'other': catalog data no org write can change
// (see domains.ts). Only the catalog-wide reads are cached here — each page's
// org-scoped "correlated"/"overlap" call carries plan-gating markers
// (PlanGate's blurred-sample-vs-real-data decision) that this cache layer
// does not propagate (useCachedFetch's run() only forwards data/error/
// notImplemented), so those stay direct fetches.

export const detectionRulesCatalogKey = (p: {
    q?: string
    type?: string
    source?: string
    page?: number
    perPage?: number
}): SourceKey => key('detection-rules/list', {
    q: p.q,
    type: p.type,
    source: p.source,
    page: p.page,
    perPage: p.perPage,
}, p.q)

export const kevStatsKey = (): SourceKey => ({ key: 'kev/stats', persist: true })

export const kevCatalogKey = (p: {
    source?: string
    q?: string
    reason?: string
    ransomware?: boolean
    page?: number
    perPage?: number
}): SourceKey => key('kev/catalog', {
    source: p.source,
    q: p.q,
    reason: p.reason,
    ransomware: p.ransomware,
    page: p.page,
    perPage: p.perPage,
}, p.q)

export const kevRecentKey = (days: number): SourceKey => key('kev/recent', { days })
export const kevTrendKey = (weeks: number): SourceKey => key('kev/trend', { weeks })
export const kevSourceComparisonKey = (): SourceKey => ({ key: 'kev/source-comparison', persist: true })

export const eolSoftwareStatsKey = (): SourceKey => ({ key: 'eol/software/stats', persist: true })

export const eolSoftwareListKey = (p: {
    q?: string
    repo?: string
    source?: string
    status?: string
    sort?: string
    dir?: string
    page?: number
    perPage?: number
}): SourceKey => key('eol/software/list', {
    q: p.q,
    repo: p.repo,
    source: p.source,
    status: p.status,
    sort: p.sort,
    dir: p.dir,
    page: p.page,
    perPage: p.perPage,
}, p.q)

// Attack surface (AESM): the spec inventory and the surface workbench.
export const apiSpecsListKey = (p: { status?: string, repo?: string, q?: string }): SourceKey =>
    key('api-specs/list', { status: p.status, repo: p.repo, q: p.q }, p.q)
export const apiSpecSourcesKey = (): SourceKey => ({ key: 'api-specs/sources', persist: true })
export const attackSurfaceSummaryKey = (): SourceKey => ({ key: 'attack-surface/summary', persist: true })
export const attackSurfaceElementsKey = (p: {
    lens?: string
    kind?: string
    exposure?: string
    basis?: string
    repo?: string
    host?: string
    state?: string
    sort?: string
    q?: string
}): SourceKey => key('attack-surface/elements', {
    lens: p.lens, kind: p.kind, exposure: p.exposure, basis: p.basis, repo: p.repo, host: p.host, state: p.state, sort: p.sort, q: p.q,
}, p.q)
export const attackSurfaceIssuesKey = (kind?: string): SourceKey => key('attack-surface/issues', { kind })
export const attackSurfaceHostsKey = (): SourceKey => ({ key: 'attack-surface/hosts', persist: true })

export const bugBountyStatsKey = (): SourceKey => ({ key: 'bug-bounty/stats', persist: true })
export const bugBountyResearchersKey = (): SourceKey => ({ key: 'bug-bounty/researchers', persist: true })
export const bugBountyTeamsKey = (): SourceKey => ({ key: 'bug-bounty/teams', persist: true })
export const bugBountyCweHeatmapKey = (): SourceKey => ({ key: 'bug-bounty/cwe-heatmap', persist: true })

// ── Software Factory ─────────────────────────────────────────────────────────
//
// All of these belong to the 'factory' domain. Each page's request parameters are
// in its key, and a free-text `q` keeps the entry out of IndexedDB like every
// other list above. The event stream is not cached: only its backfill list is,
// and only so a revisit paints before the stream reconnects.

/** The cockpit HUD. `scope` and `range` change the numbers, so both are in the key. */
export const factorySummaryKey = (p: { scope?: string; range?: string } = {}): SourceKey =>
    key('factory/summary', { scope: p.scope, range: p.range })

/** The kill switch state (running, paused, stopped). */
export const factoryStateKey = (): SourceKey => ({ key: 'factory/state', persist: true })

/** The cockpit's run-centred fleet rows and workers. */
export const factoryFleetKey = (p: { scope?: string; status?: string } = {}): SourceKey =>
    key('factory/fleet', { scope: p.scope, status: p.status })

/**
 * The Belai reads the Fleet and Health tabs draw from (hosts, live sessions, board
 * cards, sandboxes). They are Belai routes, kept under the factory domain so a
 * factory write refreshes them with the rest of the cockpit.
 */
export const factoryFleetHostsKey = (): SourceKey => ({ key: 'factory/fleet/hosts', persist: true })
export const factoryFleetSessionsKey = (): SourceKey => ({ key: 'factory/fleet/sessions', persist: true })
export const factoryFleetCardsKey = (): SourceKey => ({ key: 'factory/fleet/cards', persist: true })
export const factoryFleetSandboxesKey = (): SourceKey => ({ key: 'factory/fleet/sandboxes', persist: true })

export const factoryQuotaKey = (): SourceKey => ({ key: 'factory/quota', persist: true })

export const factoryOrgsKey = (): SourceKey => ({ key: 'factory/orgs', persist: true })

export const factoryMirroringKey = (): SourceKey => ({ key: 'factory/repos/mirroring', persist: true })

/** One repository's detail and settings. */
export const factoryRepoKey = (repo: string): SourceKey => key('factory/repo', { repo })

export const factoryReposKey = (p: {
    q?: string
    org?: string
    autonomy?: string
    sort?: string
    dir?: string
    page?: number
    perPage?: number
} = {}): SourceKey => key('factory/repos', {
    q: p.q,
    org: p.org,
    autonomy: p.autonomy,
    sort: p.sort,
    dir: p.dir,
    page: p.page,
    perPage: p.perPage,
}, p.q)

/** The first page of the Checkpoints queue. `kind` is sorted by `key`, so a:b and b:a are one entry. */
export const factoryCheckpointsKey = (p: { kind?: string[]; repo?: string; q?: string; limit?: number } = {}): SourceKey =>
    key('factory/checkpoints', { kind: p.kind, repo: p.repo, q: p.q, limit: p.limit }, p.q)

export const factoryWorkflowsKey = (p: { q?: string; status?: string } = {}): SourceKey =>
    key('factory/workflows', { q: p.q, status: p.status }, p.q)

export const factoryWorkflowKey = (id: string, version?: number): SourceKey =>
    key('factory/workflow', { id, version })

// v2: the palette lists the built-in agents by their belai: names; an answer cached before that has bare ones.
export const factoryPaletteKey = (): SourceKey => ({ key: 'factory/workflows/palette-v2', persist: true })

/** The crew and agent names a workflow may hold: the hosts' catalogue and the library, read once when the builder opens. */
export const factoryLibraryNamesKey = (): SourceKey => ({ key: 'factory/workflows/library-names', persist: true })

/** The cards' titles and the agents' faces the factory pages name instead of showing ids. */
export const factoryIdentitiesKey = (): SourceKey => ({ key: 'factory/identities', persist: false })

export const factoryAdaptersKey = (): SourceKey => ({ key: 'factory/systemone/adapters', persist: true })

export const factorySchedulesKey = (p: { kind?: string; host?: string; runsOn?: string } = {}): SourceKey =>
    key('factory/schedules', { kind: p.kind, host: p.host, runsOn: p.runsOn })

/** The six defaults with the tenant's state of each (GET /defaults). */
export const factoryDefaultsKey = (): SourceKey => ({ key: 'factory/defaults', persist: true })

/** The models an organisation may pick and the worker agents a model can be set for (GET /models). */
export const factoryModelsKey = (): SourceKey => ({ key: 'factory/models', persist: true })

export const factoryTemplatesKey = (p: { q?: string; category?: string } = {}): SourceKey =>
    key('factory/templates', { q: p.q, category: p.category }, p.q)

export const factoryRunsKey = (p: {
    tab?: string
    status?: string
    workflow?: string
    repo?: string
    source?: string
    trigger?: string
    card?: string
    fact?: string
    q?: string
    page?: number
    perPage?: number
} = {}): SourceKey => key('factory/runs', {
    tab: p.tab,
    status: p.status,
    workflow: p.workflow,
    repo: p.repo,
    source: p.source,
    trigger: p.trigger,
    card: p.card,
    fact: p.fact,
    q: p.q,
    page: p.page,
    perPage: p.perPage,
}, p.q)

export const factoryRunKey = (id: string): SourceKey => key('factory/run', { id })

/** The Sessions tab of Runs and sessions; `q` is free text, so a search stays in memory. */
export const factorySessionsKey = (p: {
    source?: string
    state?: string
    crew?: string
    agent?: string
    host?: string
    run?: string
    card?: string
    fact?: string
    q?: string
} = {}): SourceKey => key('factory/sessions', {
    source: p.source,
    state: p.state,
    crew: p.crew,
    agent: p.agent,
    host: p.host,
    run: p.run,
    card: p.card,
    fact: p.fact,
    q: p.q,
}, p.q)

export const factoryApprovalsKey = (state?: string): SourceKey => key('factory/approvals', { state })

export const factoryBudgetsKey = (): SourceKey => ({ key: 'factory/budgets', persist: true })

export const factoryBudgetUsageKey = (p: { range?: string; scope?: string } = {}): SourceKey =>
    key('factory/budgets/usage', { range: p.range, scope: p.scope })

export const factoryTrustKey = (p: { range?: string; repo?: string } = {}): SourceKey =>
    key('factory/trust', { range: p.range, repo: p.repo }, p.repo)

export const factoryAuditKey = (p: {
    kind?: string
    actor?: string
    repo?: string
    q?: string
    vuln?: string
    card?: string
    agent?: string
    wf?: string
    sessionSource?: string
    tmp?: boolean
    chain?: string
    fact?: string
    before?: string | number
    perPage?: number
} = {}): SourceKey => key('factory/audit', {
    kind: p.kind,
    actor: p.actor,
    repo: p.repo,
    q: p.q,
    vuln: p.vuln,
    card: p.card,
    agent: p.agent,
    wf: p.wf,
    sessionSource: p.sessionSource,
    tmp: p.tmp,
    chain: p.chain,
    fact: p.fact,
    before: p.before,
    perPage: p.perPage,
}, p.q)

/** Recomputing the chain is an action, not a read, so it has no key; its last result is part of the list response. */

export const factorySettingsKey = (section?: string): SourceKey => key('factory/settings', { section })

/** The backfill list behind the event stream, in the stream's own filter terms. */
export const factoryEventsListKey = (p: {
    kind?: string | string[]
    src?: string | string[]
    run?: string | string[]
    card?: string | string[]
    agent?: string | string[]
    crew?: string | string[]
    repo?: string | string[]
    host?: string | string[]
    wf?: string | string[]
    session?: string | string[]
    budget?: string | string[]
    node?: string | string[]
    step?: string | string[]
    needs?: string | string[]
    fact?: string | string[]
    around?: string | number
    from?: number
    to?: number
    after?: number | string
    limit?: number
} = {}): SourceKey => key('factory/events/list', {
    kind: p.kind,
    src: p.src,
    run: p.run,
    card: p.card,
    agent: p.agent,
    crew: p.crew,
    repo: p.repo,
    host: p.host,
    wf: p.wf,
    session: p.session,
    budget: p.budget,
    node: p.node,
    step: p.step,
    needs: p.needs,
    fact: p.fact,
    around: p.around,
    from: p.from,
    to: p.to,
    after: p.after,
    limit: p.limit,
})

/** The facet counts, sparkline and match count behind the events page. */
export const factoryEventsStatsKey = (p: {
    kind?: string | string[]
    src?: string | string[]
    run?: string | string[]
    card?: string | string[]
    agent?: string | string[]
    crew?: string | string[]
    repo?: string | string[]
    host?: string | string[]
    wf?: string | string[]
    session?: string | string[]
    budget?: string | string[]
    node?: string | string[]
    step?: string | string[]
    needs?: string | string[]
    fact?: string | string[]
    range?: string
} = {}): SourceKey => key('factory/events/stats', {
    kind: p.kind,
    src: p.src,
    run: p.run,
    card: p.card,
    agent: p.agent,
    crew: p.crew,
    repo: p.repo,
    host: p.host,
    wf: p.wf,
    session: p.session,
    budget: p.budget,
    node: p.node,
    step: p.step,
    needs: p.needs,
    fact: p.fact,
    range: p.range,
})

// ── the Fact index (docs/belai-session-facts.md) ────────────────────────────

/** A cross-tab of two kinds. `where` and `since` are part of the answer, so part of the key. */
export const factoryFactsMatrixKey = (p: { rows: string; cols: string; where?: string[]; since?: number; limit?: number }): SourceKey =>
    key('factory/facts/matrix', { rows: p.rows, cols: p.cols, where: p.where, since: p.since, limit: p.limit })

/** The most common values of one kind. */
export const factoryFactsTopKey = (p: { kind: string; since?: number; limit?: number }): SourceKey =>
    key('factory/facts/top', { kind: p.kind, since: p.since, limit: p.limit })

/** One run's facts, in the kinds a surface presents. */
export const factoryRunFactsKey = (id: string, kinds: string[]): SourceKey => key('factory/run/facts', { id, kinds })

/** One session's facts. */
export const factorySessionFactsKey = (id: string, kinds: string[]): SourceKey => key('factory/session/facts', { id, kinds })

/** The runs and sessions that carry one fact. */
export const factoryFactsLookupKey = (p: { kind: string; value: string; prefix?: boolean; limit?: number }): SourceKey =>
    key('factory/facts/lookup', { kind: p.kind, value: p.value, prefix: p.prefix, limit: p.limit })

// ── Software Factory delivery ────────────────────────────────────────────────
//
// What the factory delivered, for a range and a time zone (the day boundaries move
// with `tz`). The ledger's free-text search stays out of IndexedDB.

/** The Delivery summary: the cockpit section and its first ledger page. */
export const factoryDeliveryKey = (p: { range?: string; tz?: string } = {}): SourceKey =>
    key('factory/delivery', { range: p.range, tz: p.tz })

/** The outcomes ledger. `q` is free text, so a searched page is memory only. */
/** `result` is the ledger mode (outcomes, abandoned, all); the default is left out so its key does not move. */
export const factoryOutcomesKey = (p: { range?: string; q?: string; cursor?: string; result?: string } = {}): SourceKey =>
    key('factory/delivery/outcomes', { range: p.range, q: p.q, cursor: p.cursor, result: p.result === 'outcomes' ? undefined : p.result }, p.q)

/** The trace of one outcome (`card:<uuid>`, `pr:<owner/repo>#<n>` ...). */
export const factoryOutcomeKey = (outcome: string): SourceKey => key('factory/delivery/outcome', { outcome })

export const factoryDeliveryDecisionsKey = (p: { range?: string; tz?: string } = {}): SourceKey =>
    key('factory/delivery/decisions', { range: p.range, tz: p.tz })

export const factoryPeopleKey = (p: { range?: string } = {}): SourceKey =>
    key('factory/delivery/people', { range: p.range })

/** The contributors directory. `q` is a name, login or repository, so a searched page is memory only. */
export const factoryContributorsKey = (p: { range?: string; q?: string } = {}): SourceKey =>
    key('factory/delivery/contributors', { range: p.range, q: p.q }, p.q)

/** One contributor. The key is the server's person key. */
export const factoryContributorKey = (person: string, range?: string): SourceKey =>
    key('factory/delivery/contributor', { person, range })

// ── Software Factory lifecycle (vdb-site docs/factory-lifecycle.md) ─────────
//
// Work in against work done per stage. The day boundaries of `today`, `mtd` and
// day buckets move with `tz`, so it is in the key like the Delivery reads.

/** The flow of the stages asked for, over a range. */
export const factoryFlowKey = (p: { stages?: string; range?: string; bucket?: string; tz?: string } = {}): SourceKey =>
    key('factory/flow', { stages: p.stages, range: p.range, bucket: p.bucket, tz: p.tz })

/** The open items of the stages asked for, oldest or newest first. */
export const factoryFlowOpenKey = (p: { stages?: string; order?: string; limit?: number } = {}): SourceKey =>
    key('factory/flow/open', { stages: p.stages, order: p.order, limit: p.limit })

/** The capture coverage table: the ledger against its sources. */
export const factoryLifecycleCoverageKey = (p: { range?: string } = {}): SourceKey =>
    key('factory/lifecycle/coverage', { range: p.range })
