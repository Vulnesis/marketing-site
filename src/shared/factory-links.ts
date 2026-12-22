// Links for the Software Factory pages, and the translation of every retired
// Belai link onto them.
//
// Two jobs, kept in one file so a query key is spelled once:
//
//  1. Route builders. A page that links to another factory page calls the
//     builder instead of writing `/resolve/factory-board?tab=triage` by hand, so
//     the query contract below is the only place that knows the key names.
//  2. Redirect translators. The Belai pages that were folded into the factory
//     (overview, kanban and its four sub-pages, agents, crews, sessions, project
//     settings) keep working for as long as someone has an email, a bookmark or a
//     GitHub issue comment that names them: the Go emitters (belai_kanban.go,
//     belai_github_scheduler.go, messaging/view.go) still write the old paths.
//     Each translator takes the old query and returns the new location. They are
//     plain functions, so they are tested without a router; public-routes.ts only
//     has to register them.
//
// Query contract, per page:
//
//   /resolve/factory            ?tab=hud|fleet|health|delivery &by=model|mode|effort|profile (Runs on)
//                               &drange=7d|30d|90d (the Delivery section's own range)
//   /resolve/factory-events     ?kind=&src=&run=&card=&agent=&crew=&repo=&host=&wf=
//                               &session=&budget=&node=&step=&needs=human &fact=kind:value
//                               (a list is comma separated: kind=egress,pkg-fw; fact takes
//                               up to 5 pairs and never a private kind, see factory-facts.ts)
//                               plus the page's own range=1h|24h|7d|custom (from=&to=),
//                               around=<audit hash or eventSeq> and follow=0
//   /resolve/factory-board      ?tab=board|review|backlog|done|triage|conflicts &card=
//                               &cardTab=sessions|github (the card drawer's tab)
//   /resolve/factory-workforce  ?tab=agents|crews &agent= &crew=
//   /resolve/factory-agent      ?new=1 (&from=) | ?edit=<profile name>
//   /resolve/factory-session    ?id= &tab=session|thread (&crew= with tab=thread)
//   /resolve/factory-workflows  ?id= &view=builder|schedules (?new=1 focuses the new-workflow name field)
//   /resolve/factory-templates
//   /resolve/factory-runs       ?tab=runs|sessions (&source=worker|cloud|sandbox|tui|acp) &fact=kind:value
//   /resolve/factory-run        ?id=
//   /resolve/factory-repos      ?section= (mirroring is the old GitHub sync page)
//   /resolve/factory-budgets
//   /resolve/factory-trust
//   /resolve/factory-audit      ?kind= &fact=kind:value (&vuln= also reaches transcripts)
//   /resolve/factory-settings   ?section= (projects takes &host= &dir=)
//   /resolve/factory-memory     ?scope=repo|profile &key= &q=
//   /resolve/factory-conflicts  ?repo=owner/name &pr=<number> (the conflict editor for one pull request)
//   /resolve/factory-checkpoints ?kind=<a,b> &repo= &q= &c=<row key>
//   /resolve/factory-delivery-decisions ?range=7d|30d|90d (every decision the factory scored)
//   /resolve/factory-people     ?range= (who took part and where they were detected)
//   /resolve/factory-contributors ?range= &q= &scope=internal|external
//   /resolve/factory-contributor  ?id=<person key> &range= &part=started|decided|reviewed|signed
//   /resolve/factory-outcome    ?id=<outcome key: card:<uuid>, pr:<owner/repo>#<n>, issue:..., run:..., session:...>
//   /vuln/:id                   the signed-in vulnerability page; vulnLink(id) is the only builder

import { FACT_FILTER_MAX, parseFactChip, factChipsFromQuery, factChipsToQuery } from './factory-facts'
import type { FactChip } from './factory-facts'

export { isVulnId, vulnLink } from './factory-vuln'
export { aiFirewallLink, packageFirewallLink, safeFactoryFrom, sandboxEgressLink, sightingLinks } from './firewall-links'

/** A query as vue-router hands it over: a value, a bare flag (null) or a repeated key. */
export type FactoryQueryValue = string | null | (string | null)[]
export type FactoryQuery = Record<string, FactoryQueryValue | undefined>

/** Where a link goes: a path and a clean query (no undefined values). */
export interface FactoryLocation {
    path: string
    query: Record<string, FactoryQueryValue>

    /** A section of the page, for a link that lands part-way down it. */
    hash?: string
}

export const FACTORY_ROUTES = {
    cockpit: '/resolve/factory',
    events: '/resolve/factory-events',
    board: '/resolve/factory-board',
    checkpoints: '/resolve/factory-checkpoints',
    workforce: '/resolve/factory-workforce',
    agent: '/resolve/factory-agent',
    session: '/resolve/factory-session',
    workflows: '/resolve/factory-workflows',
    templates: '/resolve/factory-templates',
    runs: '/resolve/factory-runs',
    run: '/resolve/factory-run',
    repos: '/resolve/factory-repos',
    budgets: '/resolve/factory-budgets',
    trust: '/resolve/factory-trust',
    audit: '/resolve/factory-audit',
    settings: '/resolve/factory-settings',
    memory: '/resolve/factory-memory',
    conflicts: '/resolve/factory-conflicts',
    deliveryDecisions: '/resolve/factory-delivery-decisions',
    people: '/resolve/factory-people',
    contributors: '/resolve/factory-contributors',
    contributor: '/resolve/factory-contributor',
    outcome: '/resolve/factory-outcome',
} as const

export type FactoryRouteKey = keyof typeof FACTORY_ROUTES

/** Every factory path, in nav order. The router test checks the map against this. */
export const FACTORY_ROUTE_PATHS: readonly string[] = Object.values(FACTORY_ROUTES)

export const FACTORY_BOARD_TABS = ['board', 'review', 'backlog', 'done', 'triage', 'conflicts'] as const
export const FACTORY_COCKPIT_TABS = ['hud', 'fleet', 'health', 'delivery'] as const
export const FACTORY_WORKFORCE_TABS = ['agents', 'crews'] as const
export const FACTORY_SESSION_TABS = ['session', 'thread'] as const
export const FACTORY_WORKFLOW_VIEWS = ['builder', 'schedules'] as const
export const FACTORY_RUNS_TABS = ['runs', 'sessions'] as const
export const FACTORY_SESSION_SOURCES = ['worker', 'cloud', 'sandbox', 'tui', 'acp'] as const
export const FACTORY_CARD_TABS = ['sessions', 'github'] as const
export const FACTORY_DELIVERY_RANGES = ['today', '7d', '30d', 'mtd', '90d'] as const
export const FACTORY_CONTRIBUTOR_SCOPES = ['internal', 'external'] as const
export const FACTORY_CONTRIBUTOR_PARTS = ['started', 'decided', 'reviewed', 'signed'] as const

export type FactoryBoardTab = typeof FACTORY_BOARD_TABS[number]
export type FactoryCockpitTab = typeof FACTORY_COCKPIT_TABS[number]
export type FactoryWorkforceTab = typeof FACTORY_WORKFORCE_TABS[number]
export type FactorySessionTab = typeof FACTORY_SESSION_TABS[number]
export type FactoryWorkflowView = typeof FACTORY_WORKFLOW_VIEWS[number]
export type FactoryRunsTab = typeof FACTORY_RUNS_TABS[number]
export type FactorySessionSource = typeof FACTORY_SESSION_SOURCES[number]
export type FactoryCardTab = typeof FACTORY_CARD_TABS[number]
export type FactoryDeliveryRange = typeof FACTORY_DELIVERY_RANGES[number]
export type FactoryContributorScope = typeof FACTORY_CONTRIBUTOR_SCOPES[number]
export type FactoryContributorPart = typeof FACTORY_CONTRIBUTOR_PARTS[number]

/**
 * What the event stream and its page can be filtered on. A value is one id or a
 * list; a list is "any of". Different keys are "all of". The same shape is the
 * query of /resolve/factory-events, of /v1/factory/events and of
 * /v1/factory/events/list, so a link, a stream and a backfill agree.
 */
export const FACTORY_EVENT_FILTER_KEYS = ['kind', 'src', 'run', 'card', 'agent', 'crew', 'repo', 'host', 'wf', 'session', 'budget', 'node', 'step', 'needs', 'fact'] as const

export type FactoryEventFilterKey = typeof FACTORY_EVENT_FILTER_KEYS[number]
export type FactoryEventFilter = Partial<Record<FactoryEventFilterKey, string | string[]>>

// ── helpers ─────────────────────────────────────────────────────────────────

const loc = (path: string, query: Record<string, string | number | boolean | undefined | null> = {}): FactoryLocation => {
    const out: Record<string, FactoryQueryValue> = {}

    for (const [k, v] of Object.entries(query)) {
        if (v === undefined || v === null || v === '' || v === false) continue
        out[k] = v === true ? `1` : String(v)
    }

    return { path, query: out }
}

/** The values of one filter key as a clean list (no empties, no repeats, order kept). */
export const factoryFilterValues = (value: string | string[] | undefined): string[] => {
    const list = Array.isArray(value) ? value : value === undefined ? [] : [value]
    const seen = new Set<string>()
    const out: string[] = []

    for (const item of list) {
        const v = String(item).trim()
        if (!v || seen.has(v)) continue
        seen.add(v)
        out.push(v)
    }

    return out
}

/** The filter as a query: one entry per key, a list joined with commas. */
export const factoryFilterQuery = (filter: FactoryEventFilter = {}): Record<string, string> => {
    const out: Record<string, string> = {}

    for (const key of FACTORY_EVENT_FILTER_KEYS) {
        const values = factoryFilterValues(filter[key])
        if (values.length) out[key] = values.join(`,`)
    }

    return out
}

/** The event kinds the API accepts in `?kind=`. It answers 400 to any other, which would break the list and the stream for every panel on the tab. */
export const FACTORY_EVENT_KINDS = [
    'decision',
    'handoff',
    'gate',
    'egress',
    'pkg-fw',
    'ai-fw',
    'evidence',
    'tea',
    'budget',
    'provider',
    'quota',
    'cron',
    'card',
    'github',
    'worker',
    'host',
    'session',
    'approval',
    'run',
    'scan',
    'setting',
    'a2a',
] as const

/** The event sources the API accepts in `?src=`. */
export const FACTORY_EVENT_SRCS = ['webhook', 'posture', 'mirror', 's3', 'api', 'factory'] as const

const ALLOWED_VALUES: Partial<Record<FactoryEventFilterKey, readonly string[]>> = {
    kind: FACTORY_EVENT_KINDS,
    src: FACTORY_EVENT_SRCS,
    needs: ['human'],
}

/** The reverse: a page's route.query back into a filter. Unknown keys are ignored, and so are values the API would refuse (an unknown kind, src or needs). */
export const factoryFilterFromQuery = (query: FactoryQuery): FactoryEventFilter => {
    const out: FactoryEventFilter = {}

    for (const key of FACTORY_EVENT_FILTER_KEYS) {
        const raw = query[key]
        const first = Array.isArray(raw) ? raw[0] : raw
        const allowed = ALLOWED_VALUES[key]
        let values = typeof first === `string` ? factoryFilterValues(first.split(`,`)).filter(v => !allowed || allowed.includes(v)) : []

        // A fact pair is kept only when the event pages may send it: a known kind, never a private one.
        if (key === `fact`) values = values.filter(v => parseFactChip(v, { feed: true })).slice(0, FACT_FILTER_MAX)
        if (values.length) out[key] = values
    }

    return out
}

/** A location as a string, for an href. */
export const factoryUrl = (to: FactoryLocation): string => {
    const params = new URLSearchParams()

    for (const [k, v] of Object.entries(to.query)) {
        for (const item of Array.isArray(v) ? v : [v]) params.append(k, item ?? ``)
    }
    const qs = params.toString()

    return qs ? `${to.path}?${qs}` : to.path
}

// ── route builders ──────────────────────────────────────────────────────────

export const factoryCockpit = (p: { tab?: FactoryCockpitTab; scope?: string; range?: string; by?: string } = {}): FactoryLocation =>
    loc(FACTORY_ROUTES.cockpit, { tab: p.tab, scope: p.scope, range: p.range, by: p.by })

/** The event stream, pre-filtered. Every panel that says "see the events" links here with its own context. */
export const factoryEvents = (filter: FactoryEventFilter = {}): FactoryLocation =>
    ({ path: FACTORY_ROUTES.events, query: factoryFilterQuery(filter) })

/** The board; conflict selects one sync conflict (tab=conflicts), cause one triage group (tab=triage). */
export const factoryBoard = (p: { tab?: FactoryBoardTab; card?: string; cardTab?: FactoryCardTab; conflict?: string; cause?: string; label?: string } = {}): FactoryLocation =>
    loc(FACTORY_ROUTES.board, { tab: p.tab, card: p.card, cardTab: p.card ? p.cardTab : undefined, conflict: p.conflict, cause: p.cause, label: p.label })

export const factoryWorkforce = (p: { tab?: FactoryWorkforceTab; agent?: string; crew?: string } = {}): FactoryLocation =>
    loc(FACTORY_ROUTES.workforce, { tab: p.tab, agent: p.agent, crew: p.crew })

/** The agent builder: a new agent (optionally from a library item) or an existing profile by name. */
export const factoryAgent = (p: { new?: boolean; from?: string; edit?: string } = {}): FactoryLocation =>
    p.edit ? loc(FACTORY_ROUTES.agent, { edit: p.edit }) : loc(FACTORY_ROUTES.agent, { new: p.new ?? true, from: p.from })

/** One session or a crew thread; share opens the session's share dialog on arrival. */
export const factorySession = (p: { id?: string; tab?: FactorySessionTab; crew?: string; share?: boolean } = {}): FactoryLocation =>
    loc(FACTORY_ROUTES.session, { id: p.id, tab: p.tab, crew: p.tab === `thread` ? p.crew : undefined, share: p.share })

/** The workflow builder or the list; new=true opens the list with the new-workflow name field focused, origin=defaults lists the six defaults. */
/** `from=event` with `event` opens "Start from an event" for that delivery kind. */
export const factoryWorkflows = (p: { id?: string; view?: FactoryWorkflowView; new?: boolean; origin?: `defaults` | `mine`; from?: `event`; event?: string } = {}): FactoryLocation =>
    loc(FACTORY_ROUTES.workflows, { id: p.id, view: p.view, new: p.id ? undefined : p.new, origin: p.id ? undefined : p.origin, from: p.id ? undefined : p.from, event: p.id || !p.from ? undefined : p.event })

/** Templates; `q` searches, `source` narrows to a trigger source, `id` opens one in the inspector. */
export const factoryTemplates = (p: { q?: string; source?: string; id?: string } = {}): FactoryLocation =>
    loc(FACTORY_ROUTES.templates, { q: p.q, source: p.source, id: p.id })

/** Agent memory; `scope` and `key` open one repository's notes (owner/name) or one profile's lessons. */
export const factoryMemory = (p: { scope?: `repo` | `profile`; key?: string; q?: string } = {}): FactoryLocation =>
    loc(FACTORY_ROUTES.memory, { scope: p.scope, key: p.scope ? p.key : undefined, q: p.q })

/** The conflict editor for one pull request; `repo` is owner/name. Without both it is the bare page, which says what is missing. */
export const factoryConflicts = (p: { repo?: string; pr?: number | string } = {}): FactoryLocation =>
    loc(FACTORY_ROUTES.conflicts, { repo: p.repo, pr: p.repo ? p.pr : undefined })

/** Checkpoints: what waits on a person. `kind` narrows to those kinds, `c` opens one row by its key. */
export const factoryCheckpoints = (p: { kind?: readonly string[]; repo?: string; q?: string; c?: string } = {}): FactoryLocation =>
    loc(FACTORY_ROUTES.checkpoints, { kind: p.kind?.length ? p.kind.join(`,`) : undefined, repo: p.repo, q: p.q, c: p.c })

/** The Runs page; `fact` is a list of kind:value pairs the rows must all carry (a chip each). */
export const factoryRuns = (p: { tab?: FactoryRunsTab; source?: FactorySessionSource; fact?: readonly FactChip[] } = {}): FactoryLocation =>
    loc(FACTORY_ROUTES.runs, { tab: p.tab, source: p.tab === `sessions` ? p.source : undefined, fact: p.fact ? factChipsToQuery(p.fact) : undefined })

/** The chips a page's `fact` query holds, for the Runs and Sessions pages (they may show every kind). */
export const factoryFactChips = (query: FactoryQuery): FactChip[] => factChipsFromQuery(query.fact)

export const factoryRun = (id: string): FactoryLocation => loc(FACTORY_ROUTES.run, { id })

export const factoryRepos = (p: { section?: string; project?: string; repo?: string } = {}): FactoryLocation =>
    loc(FACTORY_ROUTES.repos, { section: p.section, project: p.project, repo: p.repo })

export const factoryBudgets = (p: { range?: string } = {}): FactoryLocation =>
    loc(FACTORY_ROUTES.budgets, { range: p.range })

export const factoryTrust = (): FactoryLocation => loc(FACTORY_ROUTES.trust)

/** The audit ledger; every key is one of the page's filters. */
export const factoryAudit = (p: {
    kind?: string
    q?: string
    vuln?: string
    card?: string
    agent?: string
    repo?: string
    wf?: string
    sessionSource?: string
    tmp?: boolean
    chain?: string
    fact?: readonly FactChip[]
} = {}): FactoryLocation =>
    loc(FACTORY_ROUTES.audit, {
        q: p.q, kind: p.kind, vuln: p.vuln, card: p.card, agent: p.agent, repo: p.repo, wf: p.wf,
        sessionSource: p.sessionSource, tmp: p.tmp, chain: p.chain, fact: p.fact ? factChipsToQuery(p.fact) : undefined,
    })

/** The event stream centred on an audit entry (its hash) or on an event sequence number. */
export const factoryEventsAround = (around: string | number): FactoryLocation =>
    loc(FACTORY_ROUTES.events, { around: String(around) })

export const factorySettings = (p: { section?: string; host?: string; dir?: string } = {}): FactoryLocation =>
    loc(FACTORY_ROUTES.settings, { section: p.section, host: p.host, dir: p.dir })

// ── delivery ────────────────────────────────────────────────────────────────

/** Thirty days is the Delivery pages' default, so a link to it carries no range. */
const deliveryRange = (r: FactoryDeliveryRange | undefined): FactoryDeliveryRange | undefined => (r === '30d' ? undefined : r)

/** Every decision the factory scored, by day, model and kind. */
export const factoryDeliveryDecisions = (p: { range?: FactoryDeliveryRange } = {}): FactoryLocation =>
    loc(FACTORY_ROUTES.deliveryDecisions, { range: deliveryRange(p.range) })

/** Who took part in the factory's work, and where each source detects them. */
export const factoryPeople = (p: { range?: FactoryDeliveryRange } = {}): FactoryLocation =>
    loc(FACTORY_ROUTES.people, { range: deliveryRange(p.range) })

/** The contributors directory; `scope` narrows it to internal or external people, `q` searches it. */
export const factoryContributors = (p: { range?: FactoryDeliveryRange; q?: string; scope?: FactoryContributorScope } = {}): FactoryLocation =>
    loc(FACTORY_ROUTES.contributors, { range: deliveryRange(p.range), q: p.q, scope: p.scope })

/** One contributor, by the server's person key. */
export const factoryContributor = (p: { id?: string; range?: FactoryDeliveryRange; part?: FactoryContributorPart } = {}): FactoryLocation =>
    loc(FACTORY_ROUTES.contributor, { id: p.id, range: p.id ? deliveryRange(p.range) : undefined, part: p.id ? p.part : undefined })

/** The trace of one outcome, by its key (`card:<uuid>`, `pr:<owner/repo>#<n>`, `issue:<owner/repo>#<n>`, `run:<uuid>`, `session:<uuid>`). */
export const factoryOutcome = (key: string): FactoryLocation => loc(FACTORY_ROUTES.outcome, { id: key })

// ── retired Belai links ─────────────────────────────────────────────────────

/** The Belai paths that no longer have a page. Each has a translator below. */
export const LEGACY_BELAI_PATHS = [
    `/resolve/belai-overview`,
    `/resolve/belai-kanban`,
    `/resolve/belai-kanban-lists`,
    `/resolve/belai-kanban-triage`,
    `/resolve/belai-kanban-conflicts`,
    `/resolve/belai-kanban-github`,
    `/resolve/belai-agents`,
    `/resolve/belai-agent-creator`,
    `/resolve/belai-crew`,
    `/resolve/belai-sessions`,
    `/resolve/belai-session`,
    `/resolve/belai-project-settings`,
] as const

export type LegacyBelaiPath = typeof LEGACY_BELAI_PATHS[number]

/** The first string value of a key, or empty. A repeated key means its first. */
const first = (query: FactoryQuery, key: string): string => {
    const raw = query[key]
    const v = Array.isArray(raw) ? raw[0] : raw

    return typeof v === `string` ? v : ``
}

/** The query minus the keys the translator consumed. Everything else rides along (range, tmp, share, session). */
const without = (query: FactoryQuery, drop: readonly string[]): Record<string, FactoryQueryValue> => {
    const out: Record<string, FactoryQueryValue> = {}

    for (const [k, v] of Object.entries(query)) {
        if (v === undefined || drop.includes(k)) continue
        out[k] = v
    }

    return out
}

const to = (path: string, set: Record<string, string | undefined>, carried: Record<string, FactoryQueryValue>): FactoryLocation => {
    const query: Record<string, FactoryQueryValue> = {}

    for (const [k, v] of Object.entries(set)) {
        if (v) query[k] = v
    }

    // What the translator decided wins over a key it was handed.
    for (const [k, v] of Object.entries(carried)) {
        if (!(k in query)) query[k] = v
    }

    return { path, query }
}

const oneOf = <T extends string>(allowed: readonly T[], value: string): T | undefined =>
    allowed.find(a => a === value)

/** The fleet overview is the cockpit. It kept no tab in the URL, so a link only carries its range. */
export const legacyOverviewToFactory = (q: FactoryQuery): FactoryLocation =>
    to(FACTORY_ROUTES.cockpit, { tab: oneOf(FACTORY_COCKPIT_TABS, first(q, `tab`)) }, without(q, [`tab`]))

/**
 * The board. `?card=` opened that card's drawer, on the tab `?tab=` named. The
 * drawer's tab is not a board tab (the board's own are board, review, ...), so it
 * travels as `cardTab`; the other drawer tabs (activity, details, assign, history)
 * were all the default, so they need no key.
 */
export const legacyKanbanToFactory = (q: FactoryQuery): FactoryLocation => {
    const card = first(q, `card`)
    const cardTab = card ? oneOf(FACTORY_CARD_TABS, first(q, `tab`)) : undefined

    return to(FACTORY_ROUTES.board, { card, cardTab }, without(q, [`card`, `tab`]))
}

/** "Work through lists": ?list=review|backlog|done, review when absent or unknown. */
export const legacyKanbanListsToFactory = (q: FactoryQuery): FactoryLocation => {
    const list = oneOf([`review`, `backlog`, `done`] as const, first(q, `list`)) ?? `review`

    return to(FACTORY_ROUTES.board, { tab: list }, without(q, [`list`]))
}

/** Blocked cards by cause; ?cause= selects the group and is kept. */
export const legacyKanbanTriageToFactory = (q: FactoryQuery): FactoryLocation =>
    to(FACTORY_ROUTES.board, { tab: `triage` }, without(q, [`tab`]))

/** Sync conflicts; ?conflict= selects one and is kept. */
export const legacyKanbanConflictsToFactory = (q: FactoryQuery): FactoryLocation =>
    to(FACTORY_ROUTES.board, { tab: `conflicts` }, without(q, [`tab`]))

/** GitHub sync settings are the Repositories page's issue mirroring section; ?project= is kept. */
export const legacyKanbanGithubToFactory = (q: FactoryQuery): FactoryLocation =>
    to(FACTORY_ROUTES.repos, { section: `mirroring` }, without(q, [`section`]))

/**
 * The Agents page. In the order the old page read its URL:
 *
 *   ?edit=<name> or ?new=1 (&from=)  the builder, which is now its own page
 *   ?tab=scheduled or ?view=scheduled the Schedules tab of Workflows
 *   ?tab=library or ?view=library     the Library page (it stays under Configuration)
 *   ?tab=statistics                   Budgets and usage
 *   ?tab=audit                        the Audit ledger
 *   ?tab=crews or ?crew=              Workforce, Crews tab
 *   anything else (overview, agents, ?agent=)  Workforce, Agents tab
 */
export const legacyAgentsToFactory = (q: FactoryQuery): FactoryLocation => {
    const edit = first(q, `edit`)
    const tab = first(q, `tab`)
    const view = first(q, `view`)
    const crew = first(q, `crew`)
    const agent = first(q, `agent`)
    const state = [`tab`, `view`, `agent`, `crew`, `edit`, `new`, `from`]

    if (edit) return to(FACTORY_ROUTES.agent, { edit }, without(q, state))
    if (first(q, `new`) === `1`) return to(FACTORY_ROUTES.agent, { new: `1`, from: first(q, `from`) }, without(q, state))

    if (tab === `scheduled` || view === `scheduled`) {
        return to(FACTORY_ROUTES.workflows, { view: `schedules` }, without(q, state))
    }
    if (tab === `library` || view === `library`) return to(`/resolve/belai-library`, { tab: `agents` }, without(q, state))
    if (tab === `statistics`) return to(FACTORY_ROUTES.budgets, {}, without(q, state))
    if (tab === `audit`) return to(FACTORY_ROUTES.audit, {}, without(q, state))
    if (tab === `crews` || crew) return to(FACTORY_ROUTES.workforce, { tab: `crews`, crew }, without(q, state))

    return to(FACTORY_ROUTES.workforce, { tab: `agents`, agent }, without(q, state))
}

/** The crew thread. It is the Session page's thread tab, keyed by crew rather than session. */
export const legacyCrewToFactory = (q: FactoryQuery): FactoryLocation => {
    const name = first(q, `name`)

    return name
        ? to(FACTORY_ROUTES.session, { tab: `thread`, crew: name }, without(q, [`name`]))
        : to(FACTORY_ROUTES.workforce, { tab: `crews` }, without(q, [`name`]))
}

/**
 * Sessions. The source tabs are the Runs page's Sessions tab filtered by how the
 * session started; Statistics and Audit moved out. ?tab=sessions was the History
 * page's ended list and has meant Audit since that page was replaced.
 * ?session=<id> (the detail beside the list) and ?tmp=1 are kept.
 */
export const legacySessionsToFactory = (q: FactoryQuery): FactoryLocation => {
    const tab = first(q, `tab`)
    const carried = without(q, [`tab`])

    if (tab === `statistics`) return to(FACTORY_ROUTES.budgets, {}, carried)
    if (tab === `audit` || tab === `sessions`) return to(FACTORY_ROUTES.audit, { kind: `session` }, carried)

    // The old URL says ?tab=workers; the code says worker.
    const source = oneOf(FACTORY_SESSION_SOURCES, tab === `workers` ? `worker` : tab)

    return to(FACTORY_ROUTES.runs, { tab: `sessions`, source }, carried)
}

/** One session. Without an id there is nothing to open, so land on the list of sessions. */
export const legacySessionToFactory = (q: FactoryQuery): FactoryLocation => {
    const id = first(q, `id`)

    return id
        ? to(FACTORY_ROUTES.session, { id }, without(q, [`id`]))
        : to(FACTORY_ROUTES.runs, { tab: `sessions` }, without(q, [`id`]))
}

/** Per-directory overrides are the Projects section of Settings; ?host= and ?dir= are kept. */
export const legacyProjectSettingsToFactory = (q: FactoryQuery): FactoryLocation =>
    to(FACTORY_ROUTES.settings, { section: `projects`, host: first(q, `host`), dir: first(q, `dir`) }, without(q, [`host`, `dir`, `section`]))

export const LEGACY_BELAI_TRANSLATORS: Record<LegacyBelaiPath, (query: FactoryQuery) => FactoryLocation> = {
    '/resolve/belai-overview': legacyOverviewToFactory,
    '/resolve/belai-kanban': legacyKanbanToFactory,
    '/resolve/belai-kanban-lists': legacyKanbanListsToFactory,
    '/resolve/belai-kanban-triage': legacyKanbanTriageToFactory,
    '/resolve/belai-kanban-conflicts': legacyKanbanConflictsToFactory,
    '/resolve/belai-kanban-github': legacyKanbanGithubToFactory,
    '/resolve/belai-agents': legacyAgentsToFactory,
    '/resolve/belai-agent-creator': legacyAgentsToFactory,
    '/resolve/belai-crew': legacyCrewToFactory,
    '/resolve/belai-sessions': legacySessionsToFactory,
    '/resolve/belai-session': legacySessionToFactory,
    '/resolve/belai-project-settings': legacyProjectSettingsToFactory,
}

/** Is this one of the retired Belai paths? A trailing slash is tolerated. */
export const isLegacyBelaiPath = (path: string): path is LegacyBelaiPath =>
    (LEGACY_BELAI_PATHS as readonly string[]).includes(path.length > 1 ? path.replace(/\/$/, ``) : path)

/** The factory location for a retired Belai path and its query, or null when the path was never retired. */
export const translateLegacyBelaiPath = (path: string, query: FactoryQuery = {}): FactoryLocation | null => {
    const clean = path.length > 1 ? path.replace(/\/$/, ``) : path

    return isLegacyBelaiPath(clean) ? LEGACY_BELAI_TRANSLATORS[clean](query) : null
}
