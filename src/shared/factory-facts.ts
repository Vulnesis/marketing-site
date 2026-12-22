// The Fact index as data (vdb-site docs/belai-session-facts.md, docs/factory.md
// 2.18): the shapes of its reads, the catalogue that says what each kind is called
// and which surface may show it, the `fact=kind:value` filter chip, and every rule
// the pages apply to the answers: how a model-by-host cross-tab is shaped, which
// hosts are behind the fleet's newest belai, how friction is ranked, what the
// fleet is touching. No Vue and no network here, so each is a plain function.
//
// The index stores everything the extractor can derive, file paths and command
// lines included. WHAT TO SHOW is the page's decision, and the catalogue records
// it: a page asks for `factKindsFor(surface)` and nothing else. The Factory event
// and audit pages never ask for the private kinds (file.*, filename, command,
// command.line, agent.mention): their rule is facts only.
import type { FactoryStamped } from '@/composables/useFactoryRequest'
import type { FactoryLocation } from '@/shared/factory-links'
import { vulnLink } from '@/shared/factory-vuln'
import { tenantModelName, tenantProviderName } from '@/shared/tenant-model-label'
import { FACT_CATALOGUE } from './factory-facts-catalogue'

// ── the catalogue ───────────────────────────────────────────────────────────

export const FACT_SURFACES = ['vuln', 'session', 'run', 'runs', 'sessions', 'cockpit', 'events', 'audit'] as const

export type FactSurface = typeof FACT_SURFACES[number]

export interface FactKind {
    kind: string
    label: string
    group: string
    icon: string

    /** Where the kind may be shown. */
    surfaces: FactSurface[]

    /** Holds a file path, a command line or what the user typed. Never requested by the event and audit pages. */
    private?: boolean
}

/**
 * Every kind, in display order (`factory-facts-catalogue.ts`). A copy of vdb-site
 * `api/internal/facts/kinds.go`, pinned to it by the shared fixture
 * (`factory-facts-kinds.json`, tested on both sides). The API also returns the entry
 * for each kind it answers, which `mergeKinds` prefers, so a kind added there shows
 * before this file catches up.
 */
export const FACT_KINDS: readonly FactKind[] = FACT_CATALOGUE

export const FACT_GROUPS: readonly string[] = [...new Set(FACT_KINDS.map(k => k.group))]

const BY_KIND = new Map(FACT_KINDS.map(k => [k.kind, k]))

export const isFactKind = (kind: string): boolean => BY_KIND.has(kind)

export const factKind = (kind: string): FactKind | undefined => BY_KIND.get(kind)

/** The kinds a surface may present, in display order. */
export const factKindsFor = (surface: FactSurface): string[] => FACT_KINDS.filter(k => k.surfaces.includes(surface)).map(k => k.kind)

export const isPrivateFactKind = (kind: string): boolean => BY_KIND.get(kind)?.private === true

/** The private kinds. */
export const PRIVATE_FACT_KINDS: readonly string[] = FACT_KINDS.filter(k => k.private).map(k => k.kind)

/** The kind's label, or the kind itself when this file does not know it. */
export const factKindLabel = (kind: string, extra?: readonly FactKind[]): string =>
    extra?.find(k => k.kind === kind)?.label ?? BY_KIND.get(kind)?.label ?? kind

/** The built-in catalogue with the entries a response carried laid over it. */
export const mergeKinds = (extra: readonly FactKind[] | undefined): Map<string, FactKind> => {
    const out = new Map(BY_KIND)

    for (const k of extra ?? []) out.set(k.kind, k)

    return out
}

// ── the reads ───────────────────────────────────────────────────────────────

/** One fact of a subject. `node` is a run step's node; absent for a session or the run itself. */
export interface FactRow {
    kind: string
    value: string
    node?: string
    firstAt: number
    lastAt: number
    firstSeq?: number
    lastSeq?: number
    userTyped?: boolean
    source?: string
}

export interface FactsCatalogued {
    kinds?: FactKind[]
}

export interface SessionFactsResponse extends FactsCatalogued, FactoryStamped {
    sessionUuid: string
    facts: FactRow[]
    truncated?: boolean
}

export interface RunFactsSession {
    sessionUuid: string
    nodes: string[]
    facts: FactRow[]
}

export interface RunFactsResponse extends FactsCatalogued, FactoryStamped {
    runUuid: string
    facts: FactRow[]
    sessions: RunFactsSession[]
    truncated?: boolean
}

export interface FactMatrixCell {
    row: string
    col: string

    /** Distinct sessions (and runs) that carry both values. Not a call count. */
    sessions: number
    lastAt: number
}

export interface FactMatrixResponse extends FactsCatalogued, FactoryStamped {
    rows: string
    cols: string
    cells: FactMatrixCell[]
    truncated?: boolean
}

export interface FactTopValue {
    value: string
    sessions: number
    lastAt: number
}

export interface FactTopResponse extends FactsCatalogued, FactoryStamped {
    kind: string
    values: FactTopValue[]
}

export interface FactRunHit {
    runUuid: string
    workflowUuid: string
    slug: string
    name: string
    repo: string
    status: string
    createdAt: number
    firstAt: number
    lastAt: number
}

export interface FactSessionHit {
    sessionUuid: string
    name: string
    projectName: string
    activeProfile: string
    updatedAt: number
    firstAt: number
    lastAt: number
    userTyped: boolean
    matches: number
    sample: string
}

export interface FactLookupResponse extends FactsCatalogued, FactoryStamped {
    kind: string
    value: string
    prefix: boolean
    runs: FactRunHit[]
    sessions: FactSessionHit[]
    truncated?: boolean
}

// ── the filter chip: kind:value ─────────────────────────────────────────────

/** The API takes at most this many `fact=` pairs. */
export const FACT_FILTER_MAX = 5

export interface FactChip {
    kind: string
    value: string
}

const VALUE_MAX = 256

/**
 * `kind:value` as a chip, or null when the API would refuse it: an unknown kind, an
 * empty or over-long value, a comma (the list separator, so a value holding one
 * cannot be sent) or, for a page that is `feed` (events, audit), a private kind.
 */
export const parseFactChip = (text: string, opts: { feed?: boolean } = {}): FactChip | null => {
    const i = text.indexOf(':')

    if (i <= 0) return null

    const kind = text.slice(0, i).trim()
    const value = text.slice(i + 1).trim()

    if (!isFactKind(kind) || (opts.feed && isPrivateFactKind(kind))) return null
    if (!value || value.length > VALUE_MAX || value.includes(',')) return null

    return { kind, value }
}

export const factChipText = (c: FactChip): string => `${c.kind}:${c.value}`

export type FactQueryValue = string | null | (string | null)[] | undefined

/**
 * A page's `fact` query back into chips. The key is a comma list (`fact=vuln:CVE-2021-44228,model:m`, the
 * same shape as every other filter), and a repeated key is read too. Invalid and duplicate pairs are
 * dropped, at most FACT_FILTER_MAX are kept.
 */
export const factChipsFromQuery = (raw: FactQueryValue, opts: { feed?: boolean } = {}): FactChip[] => {
    const list = (Array.isArray(raw) ? raw : raw === undefined ? [] : [raw]).flatMap(v => (typeof v === 'string' ? v.split(',') : []))
    const seen = new Set<string>()
    const out: FactChip[] = []

    for (const item of list) {
        const chip = parseFactChip(item, opts)

        if (!chip || seen.has(factChipText(chip))) continue
        seen.add(factChipText(chip))
        out.push(chip)
        if (out.length >= FACT_FILTER_MAX) break
    }

    return out
}

/** The chips as the page's URL and the API carry them: one comma list; empty when there are none. */
export const factChipsToQuery = (chips: readonly FactChip[]): string => chips.map(factChipText).join(',')

export const addFactChip = (chips: readonly FactChip[], chip: FactChip): FactChip[] =>
    chips.some(c => factChipText(c) === factChipText(chip)) || chips.length >= FACT_FILTER_MAX ? [...chips] : [...chips, chip]

export const removeFactChip = (chips: readonly FactChip[], chip: FactChip): FactChip[] => chips.filter(c => factChipText(c) !== factChipText(chip))

/**
 * What a person reads for a fact value. A platform model or provider stored
 * before vdb-site kept labels reads as its product name (Strix Smart, Clef,
 * System One), never its Workers AI id. Filters keep the stored value.
 */
export const factValueLabel = (kind: string, value: string): string => {
    if (kind === 'model' || kind === 'adapter') return tenantModelName('', value)
    if (kind === 'provider') return tenantProviderName(value)

    return value
}

/** The words on a chip: "Vulnerability CVE-2021-44228". */
export const factChipLabel = (c: FactChip): string => `${factKindLabel(c.kind)} ${factValueLabel(c.kind, c.value)}`

// ── the cockpit's range as a `since` ────────────────────────────────────────

const HOUR_MS = 3_600_000
const DAY_MS = 24 * HOUR_MS

/**
 * Where a cockpit range starts, in ms, for the `since` of a facts read. Rounded down
 * (to the hour for a day, to the day beyond) so the value, and with it the cache key,
 * is the same for everyone reading in the same hour and the read is cached.
 */
export const rangeSince = (range: string, now: number = Date.now()): number => {
    const span = range === '30d' ? 30 * DAY_MS : range === '7d' ? 7 * DAY_MS : DAY_MS
    const step = range === '24h' || !range ? HOUR_MS : DAY_MS

    return Math.floor((now - span) / step) * step
}

// ── a cross-tab, shaped for a table ─────────────────────────────────────────

/** What the Runs on panel can cross the host axis (or the model axis) with. */
export const MATRIX_BYS = ['model', 'mode', 'effort', 'profile'] as const

export type MatrixBy = typeof MATRIX_BYS[number]

export const MATRIX_BY_LABELS: Record<MatrixBy, string> = { model: 'Model', mode: 'Mode', effort: 'Effort', profile: 'Profile' }

const one = (v: FactQueryValue): string => (Array.isArray(v) ? v[0] : v) ?? ''

/** `?by=` back to a kind; the default (model) stays out of the URL. */
export const parseBy = (value: FactQueryValue): MatrixBy => MATRIX_BYS.find(b => b === one(value)) ?? 'model'

export interface MatrixCellView {
    col: string
    sessions: number
    lastAt: number

    /** 1 (few) to 4 (the most), for the shade. */
    level: 1 | 2 | 3 | 4
}

export interface MatrixAxisView {
    key: string
    label: string

    /** The sum of the cells on the axis: a session counts once for each pair it is in. */
    total: number
    lastAt: number
}

export interface MatrixRowView extends MatrixAxisView {
    cells: (MatrixCellView | null)[]
}

export interface MatrixView {
    cols: MatrixAxisView[]
    rows: MatrixRowView[]
    max: number
    hiddenRows: number
    hiddenCols: number
    empty: boolean
    truncated: boolean
}

export interface MatrixOptions {
    rowLabel?: (value: string) => string
    colLabel?: (value: string) => string
    maxRows?: number
    maxCols?: number
}

const byTotal = (a: MatrixAxisView, b: MatrixAxisView): number => b.total - a.total || b.lastAt - a.lastAt || a.label.localeCompare(b.label)

/**
 * A matrix response as a table: rows and columns by the sessions they hold, the
 * busiest first, cut to the busiest few with the rest counted, cells shaded by
 * their share of the largest. A cell with no sessions is null.
 */
export const shapeMatrix = (resp: FactMatrixResponse | null | undefined, opts: MatrixOptions = {}): MatrixView => {
    const cells = resp?.cells ?? []
    const rowLabel = opts.rowLabel ?? ((v: string) => factValueLabel(resp?.rows ?? '', v))
    const colLabel = opts.colLabel ?? ((v: string) => factValueLabel(resp?.cols ?? '', v))
    const maxRows = opts.maxRows ?? 12
    const maxCols = opts.maxCols ?? 8
    const rows = new Map<string, MatrixAxisView>()
    const cols = new Map<string, MatrixAxisView>()

    for (const c of cells) {
        const r = rows.get(c.row) ?? { key: c.row, label: rowLabel(c.row), total: 0, lastAt: 0 }
        const k = cols.get(c.col) ?? { key: c.col, label: colLabel(c.col), total: 0, lastAt: 0 }

        r.total += c.sessions
        r.lastAt = Math.max(r.lastAt, c.lastAt)
        k.total += c.sessions
        k.lastAt = Math.max(k.lastAt, c.lastAt)
        rows.set(c.row, r)
        cols.set(c.col, k)
    }

    const sortedRows = [...rows.values()].sort(byTotal)
    const sortedCols = [...cols.values()].sort(byTotal)
    const keepRows = sortedRows.slice(0, maxRows)
    const keepCols = sortedCols.slice(0, maxCols)
    const colIndex = new Map(keepCols.map((c, i) => [c.key, i]))
    const max = cells.reduce((m, c) => Math.max(m, c.sessions), 0)
    const byPair = new Map(cells.map(c => [`${c.row}\u0000${c.col}`, c]))

    return {
        cols: keepCols,
        rows: keepRows.map(r => ({
            ...r,
            cells: keepCols.map((c): MatrixCellView | null => {
                const cell = byPair.get(`${r.key}\u0000${c.key}`)

                if (!cell || cell.sessions <= 0) return null

                return { col: c.key, sessions: cell.sessions, lastAt: cell.lastAt, level: Math.min(4, Math.max(1, Math.ceil((cell.sessions / max) * 4))) as MatrixCellView['level'] }
            }),
        })),
        max,
        hiddenRows: sortedRows.length - keepRows.length,
        hiddenCols: sortedCols.length - colIndex.size,
        empty: cells.length === 0,
        truncated: resp?.truncated === true,
    }
}

/** "4 sessions, last seen 3m ago" for a cell's title; the age comes from the caller. */
export const matrixCellTitle = (rowLabel: string, colLabel: string, cell: MatrixCellView, ago: string): string =>
    `${rowLabel} on ${colLabel}: ${cell.sessions} ${cell.sessions === 1 ? 'session' : 'sessions'}, last seen ${ago}`

// ── version skew ────────────────────────────────────────────────────────────

/**
 * belai restarted its versions at 0.0.1 on 2026-11-29; the retired line ran
 * 0.100.0 to 0.176.x. Every release of the new line is newer than every release
 * of the retired one, so a 0.MINOR version with MINOR at or above
 * BELAI_RETIRED_LINE_MINOR ranks below any version of the new line. The new
 * line reaches 0.100 only after a hundred minor releases, long after the last
 * retired host has upgraded.
 */
export const BELAI_RETIRED_LINE_MINOR = 100

/** 0 for a version of belai's retired line (0.100.0 to 0.176.x), 1 otherwise. */
export const belaiLine = (v: string): number => {
    const m = /^v?0\.(\d+)\./.exec(v.trim())

    return m && Number(m[1]) >= BELAI_RETIRED_LINE_MINOR ? 0 : 1
}

/** compareVersions for belai versions: the retired line first, then numeric order. */
export const compareBelaiVersions = (a: string, b: string): number => belaiLine(a) - belaiLine(b) || compareVersions(a, b)

/**
 * Compare two belai versions: numeric parts first (`0.158.0` > `0.99.9`), and a
 * pre-release (`0.158.0-rc1`) below its release. Anything that does not parse
 * falls back to a string compare, so the order is at least stable.
 */
export const compareVersions = (a: string, b: string): number => {
    const parse = (v: string): { nums: number[]; pre: string } | null => {
        const m = /^v?(\d+(?:\.\d+)*)(?:[-+]([0-9A-Za-z.-]+))?$/.exec(v.trim())

        return m ? { nums: m[1].split('.').map(Number), pre: m[2] ?? '' } : null
    }

    const x = parse(a)
    const y = parse(b)

    if (!x || !y) return a < b ? -1 : a > b ? 1 : 0

    for (let i = 0; i < Math.max(x.nums.length, y.nums.length); i++) {
        const d = (x.nums[i] ?? 0) - (y.nums[i] ?? 0)

        if (d) return d < 0 ? -1 : 1
    }
    if (x.pre === y.pre) return 0
    if (!x.pre) return 1
    if (!y.pre) return -1

    return x.pre < y.pre ? -1 : 1
}

export interface HostVersion {
    version: string
    sessions: number
    lastAt: number
}

export interface HostSkewRow {
    host: string
    label: string

    /** The version the host's newest session ran under. */
    current: string
    versions: HostVersion[]
    os: string[]

    /** Behind the newest version any host in the fleet ran. */
    behind: boolean

    /** More than one version in the window. */
    mixed: boolean
    lastAt: number
}

export interface VersionSkew {
    /** The newest belai version any host ran a session under in the window; empty with no data. */
    newest: string
    rows: HostSkewRow[]
    behind: number
}

/**
 * Per host, the belai versions and OS its sessions ran under, and whether it is
 * behind. "Behind" is measured against the newest version in the fleet in the
 * window, not against a release list: a host whose newest session ran an older
 * belai than another host's. Hosts that are behind come first, then mixed ones.
 */
export const buildVersionSkew = (
    versions: FactMatrixResponse | null | undefined,
    os: FactMatrixResponse | null | undefined,
    hostLabel: (host: string) => string = h => h,
): VersionSkew => {
    const byHost = new Map<string, HostVersion[]>()
    const osByHost = new Map<string, Set<string>>()

    for (const c of versions?.cells ?? []) {
        byHost.set(c.row, [...(byHost.get(c.row) ?? []), { version: c.col, sessions: c.sessions, lastAt: c.lastAt }])
    }
    for (const c of os?.cells ?? []) {
        osByHost.set(c.row, (osByHost.get(c.row) ?? new Set()).add(c.col))
    }

    let newest = ''

    for (const list of byHost.values()) {
        for (const v of list) {
            if (!newest || compareBelaiVersions(v.version, newest) > 0) newest = v.version
        }
    }

    const rows = [...byHost.entries()].map(([host, list]): HostSkewRow => {
        const sorted = [...list].sort((a, b) => b.lastAt - a.lastAt || compareBelaiVersions(b.version, a.version))
        const current = sorted[0].version

        return {
            host,
            label: hostLabel(host),
            current,
            versions: [...list].sort((a, b) => compareBelaiVersions(b.version, a.version)),
            os: [...(osByHost.get(host) ?? [])].sort(),
            behind: compareBelaiVersions(current, newest) < 0,
            mixed: list.length > 1,
            lastAt: sorted[0].lastAt,
        }
    })

    rows.sort((a, b) => Number(b.behind) - Number(a.behind) || Number(b.mixed) - Number(a.mixed) || a.label.localeCompare(b.label))

    return { newest, rows, behind: rows.filter(r => r.behind).length }
}

// ── friction ────────────────────────────────────────────────────────────────

/** The turn outcomes that are trouble; `superseded` is a person typing over a turn. */
export const FRICTION_TURNS: readonly string[] = ['error', 'interrupted']

export const FRICTION_PERMISSIONS: readonly string[] = ['deny']

export interface FrictionInput {
    /** tool.error by model. */
    toolModel?: FactMatrixResponse | null

    /** tool.error by host. */
    toolHost?: FactMatrixResponse | null

    /** turn by model. */
    turnModel?: FactMatrixResponse | null

    /** permission by model. */
    permissionModel?: FactMatrixResponse | null
}

export interface FrictionItem {
    key: string
    label: string
    total: number
    lastAt: number
}

export interface Friction {
    /** What went wrong, ranked: a tool's errors, an error or interrupted turn, a denied permission. */
    signals: FrictionItem[]
    byModel: FrictionItem[]
    byHost: FrictionItem[]
    byTool: FrictionItem[]
    total: number
}

const addTo = (m: Map<string, FrictionItem>, key: string, label: string, n: number, at: number): void => {
    const cur = m.get(key) ?? { key, label, total: 0, lastAt: 0 }

    cur.total += n
    cur.lastAt = Math.max(cur.lastAt, at)
    m.set(key, cur)
}

const ranked = (m: Map<string, FrictionItem>, limit: number): FrictionItem[] =>
    [...m.values()].sort((a, b) => b.total - a.total || b.lastAt - a.lastAt || a.label.localeCompare(b.label)).slice(0, limit)

/**
 * Friction from the cross-tabs: `tool.error`, a `turn` that ended in error or was
 * interrupted, and a `permission` that was denied, each by model, and the tool
 * errors by host. A count is the sessions in a pair, so a session counts once for
 * each model it used; the panel says so.
 */
export const buildFriction = (input: FrictionInput, hostLabel: (host: string) => string = h => h, limit = 6): Friction => {
    const signals = new Map<string, FrictionItem>()
    const byModel = new Map<string, FrictionItem>()
    const byHost = new Map<string, FrictionItem>()
    const byTool = new Map<string, FrictionItem>()
    let total = 0

    for (const c of input.toolModel?.cells ?? []) {
        addTo(signals, `tool.error:${c.row}`, `${c.row} errors`, c.sessions, c.lastAt)
        addTo(byTool, c.row, c.row, c.sessions, c.lastAt)
        addTo(byModel, c.col, factValueLabel('model', c.col), c.sessions, c.lastAt)
        total += c.sessions
    }
    for (const c of input.toolHost?.cells ?? []) addTo(byHost, c.col, hostLabel(c.col), c.sessions, c.lastAt)
    for (const c of input.turnModel?.cells ?? []) {
        if (!FRICTION_TURNS.includes(c.row)) continue
        addTo(signals, `turn:${c.row}`, `turn ${c.row}`, c.sessions, c.lastAt)
        addTo(byModel, c.col, factValueLabel('model', c.col), c.sessions, c.lastAt)
        total += c.sessions
    }
    for (const c of input.permissionModel?.cells ?? []) {
        if (!FRICTION_PERMISSIONS.includes(c.row)) continue
        addTo(signals, `permission:${c.row}`, `permission ${c.row === 'deny' ? 'denied' : c.row}`, c.sessions, c.lastAt)
        addTo(byModel, c.col, factValueLabel('model', c.col), c.sessions, c.lastAt)
        total += c.sessions
    }

    return { signals: ranked(signals, limit), byModel: ranked(byModel, limit), byHost: ranked(byHost, limit), byTool: ranked(byTool, limit), total }
}

// ── what the fleet is touching ──────────────────────────────────────────────

/** The kinds the HUD's Touching panel lists, in order. Files are the ones written. */
export const TOUCHING_KINDS = ['repo', 'vuln', 'domain', 'file.write'] as const

export type TouchingKind = typeof TOUCHING_KINDS[number]

export const TOUCHING_TITLES: Record<TouchingKind, string> = { repo: 'Repositories', vuln: 'Vulnerabilities', domain: 'Domains', 'file.write': 'Files written' }

export interface TouchingItem {
    value: string
    label: string
    sessions: number
    lastAt: number

    /** Where the value leads, when there is somewhere: a vulnerability to its page. */
    to: FactoryLocation | null

    /** The same page at its sessions list: "Show all sessions" for a vulnerability. */
    sessionsTo: FactoryLocation | null
}

export interface TouchingList {
    kind: TouchingKind
    title: string
    items: TouchingItem[]
}

const SHORT_PATH_MAX = 52

/** A long path with its middle cut out: `~/GitHub/…/internal/handler/factory.go`. */
export const shortPath = (p: string, max = SHORT_PATH_MAX): string => {
    if (p.length <= max) return p

    const parts = p.split('/')
    const tail = parts.slice(-3).join('/')

    return tail.length + 2 >= max ? `…${p.slice(-(max - 1))}` : `${parts.slice(0, 2).join('/')}/…/${tail}`
}

/** `acme/payments-api` for `github.com/acme/payments-api`: the host is the same for the whole panel. */
export const repoLabel = (v: string): string => v.split('/').slice(1).join('/') || v

const touchingItem = (kind: TouchingKind, v: FactTopValue): TouchingItem => ({
    value: v.value,
    label: kind === 'repo' ? repoLabel(v.value) : kind === 'file.write' ? shortPath(v.value) : v.value,
    sessions: v.sessions,
    lastAt: v.lastAt,
    to: kind === 'vuln' ? vulnLink(v.value) : null,
    sessionsTo: kind === 'vuln' ? vulnLink(v.value, 'sessions') : null,
})

/** The Touching lists from their reads, in TOUCHING_KINDS order; a kind with no read or no rows is left out. */
export const buildTouching = (tops: Partial<Record<TouchingKind, FactTopResponse | null>>, limit = 5): TouchingList[] =>
    TOUCHING_KINDS
        .map((kind): TouchingList => ({ kind, title: TOUCHING_TITLES[kind], items: (tops[kind]?.values ?? []).slice(0, limit).map(v => touchingItem(kind, v)) }))
        .filter(l => l.items.length > 0)

// ── one subject's facts, grouped for a page ─────────────────────────────────

export interface FactTimelineEntry {
    value: string
    firstAt: number
    lastAt: number
}

/** The kinds that change over a session's life, and so get a timeline. */
export const TIMELINE_KINDS = ['model', 'provider', 'mode', 'effort', 'profile', 'belai.version', 'host'] as const

export interface FactTimeline {
    kind: string
    label: string
    entries: FactTimelineEntry[]

    /** More than one value: something changed. */
    changed: boolean
}

/** A timeline per kind, the oldest value first. A kind with no facts is left out. */
export const factTimelines = (rows: readonly FactRow[], kinds: readonly string[] = TIMELINE_KINDS): FactTimeline[] =>
    kinds
        .map((kind): FactTimeline => {
            const byValue = new Map<string, FactTimelineEntry>()

            // An old and a new name for one platform model are one entry.
            for (const r of rows.filter(x => x.kind === kind)) {
                const value = factValueLabel(kind, r.value)
                const had = byValue.get(value)

                byValue.set(value, had ? { value, firstAt: Math.min(had.firstAt, r.firstAt), lastAt: Math.max(had.lastAt, r.lastAt) } : { value, firstAt: r.firstAt, lastAt: r.lastAt })
            }

            const entries = [...byValue.values()].sort((a, b) => a.firstAt - b.firstAt || a.value.localeCompare(b.value))

            return { kind, label: factKindLabel(kind), entries, changed: entries.length > 1 }
        })
        .filter(t => t.entries.length > 0)

/** The Touched block: these kinds, in this order, each with a few values and a count of the rest. */
export const TOUCHED_KINDS = ['vuln', 'repo', 'pr', 'issue', 'commit', 'domain', 'file.write', 'file.read', 'command', 'mcp', 'skill', 'subagent'] as const

export interface TouchedBlock {
    kind: string
    label: string
    values: FactRow[]
    more: number
}

export const buildTouched = (rows: readonly FactRow[], kinds: readonly string[] = TOUCHED_KINDS, per = 6): TouchedBlock[] =>
    kinds
        .map((kind): TouchedBlock => {
            const all = rows.filter(r => r.kind === kind).sort((a, b) => b.lastAt - a.lastAt || a.value.localeCompare(b.value))

            return { kind, label: factKindLabel(kind), values: all.slice(0, per), more: Math.max(0, all.length - per) }
        })
        .filter(b => b.values.length > 0)

/** The distinct values of a kind, in the order the rows came. */
export const factValues = (rows: readonly FactRow[], kind: string): string[] => [...new Set(rows.filter(r => r.kind === kind).map(r => r.value))]

// ── which events move the facts panels ──────────────────────────────────────

/**
 * Does a live event say the facts changed? A session starting or ending and a
 * run step moving are when a model, a host or a file can first appear, so those
 * reload the facts panels; the page coalesces the reads like the summary's.
 */
export const eventMovesFactsKind = (e: { kind: string; step?: string; payload?: Record<string, unknown> }): boolean => {
    if (e.kind === 'session' || e.kind === 'run') return true
    if (e.step) return true

    const action = e.payload?.action

    return e.kind === 'worker' && typeof action === 'string' && action.startsWith('step.')
}
