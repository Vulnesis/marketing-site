// Rules behind the estate workbench (/resolve/repositories and /resolve/packages):
// which signals a row carries, how the lens counts them, how a signal filters the
// queue, and how the inspector's charts are bucketed. Pure and tested; the pages
// only fetch and render. See .repo/estate-workbench.md.
import type { LensSegment } from '@/components/policy/lens-bar.vue'

export type EstateLens = 'repositories' | 'packages'

export type RepoSignal = 'malware' | 'vulns' | 'findings' | 'archived' | 'enriching' | 'clear'
export type PackageSignal = 'malware' | 'kev' | 'exploits' | 'eol' | 'vulnerable' | 'clear'

/** The fields of a repository row the rules read. */
export interface RepoSignalInput {
    isMalware: boolean
    vulnCount: number
    findingsOpen: number
    archived: boolean
    needsEnrichment: boolean
}

/** The fields of a package row the rules read. */
export interface PackageSignalInput {
    isMalware?: boolean
    inCisaKev?: boolean
    exploitCount?: number
    eol?: { isEol: boolean } | null
    vulnCount?: number
}

export interface SignalDef<K extends string> {
    key: K
    label: string
    tone: LensSegment['tone']
}

// Order is the order of the lens bar and the legend: worst first.
export const REPO_SIGNALS: SignalDef<RepoSignal>[] = [
    { key: 'malware', label: 'Malware', tone: 'danger' },
    { key: 'vulns', label: 'Vulnerable', tone: 'warn' },
    { key: 'findings', label: 'Other open findings', tone: 'muted' },
    { key: 'archived', label: 'Archived', tone: 'muted' },
    { key: 'enriching', label: 'Being enriched', tone: 'muted' },
    { key: 'clear', label: 'Nothing open', tone: 'ok' },
]

export const PACKAGE_SIGNALS: SignalDef<PackageSignal>[] = [
    { key: 'malware', label: 'Malware', tone: 'danger' },
    { key: 'kev', label: 'CISA KEV', tone: 'danger' },
    { key: 'exploits', label: 'Public exploit', tone: 'warn' },
    { key: 'eol', label: 'End of life', tone: 'warn' },
    { key: 'vulnerable', label: 'Vulnerable', tone: 'warn' },
    { key: 'clear', label: 'No known issue', tone: 'ok' },
]

/** Every signal a repository carries. A row with none of the problem signals is `clear`. */
export const repoSignalsOf = (row: RepoSignalInput): RepoSignal[] => {
    const out: RepoSignal[] = []

    if (row.isMalware) out.push('malware')
    if (row.vulnCount > 0) out.push('vulns')
    if (row.findingsOpen > 0 && row.findingsOpen > row.vulnCount) out.push('findings')
    if (row.archived) out.push('archived')
    if (row.needsEnrichment) out.push('enriching')
    if (!row.isMalware && row.vulnCount === 0 && row.findingsOpen === 0) out.push('clear')

    return out
}

/** Every signal a package carries. A package with no problem signal is `clear`. */
export const packageSignalsOf = (row: PackageSignalInput): PackageSignal[] => {
    const out: PackageSignal[] = []

    if (row.isMalware) out.push('malware')
    if (row.inCisaKev) out.push('kev')
    if ((row.exploitCount ?? 0) > 0) out.push('exploits')
    if (row.eol?.isEol) out.push('eol')
    if ((row.vulnCount ?? 0) > 0) out.push('vulnerable')
    if (out.length === 0) out.push('clear')

    return out
}

/**
 * The single signal that decides a row's colour and glyph in the queue: the first of
 * its signals in the definition order. A row is placed once in the lens bar by this,
 * so the bar's segments add up to the rows on the page.
 */
export const primarySignal = <K extends string>(signals: K[], defs: SignalDef<K>[]): K => {
    for (const def of defs) {
        if (signals.includes(def.key)) return def.key
    }

    return defs[defs.length - 1].key
}

export type EstatePillTone = 'err' | 'warn' | 'ok' | 'muted' | 'busy'

const PILL: Record<LensSegment['tone'], EstatePillTone> = { danger: 'err', warn: 'warn', ok: 'ok', muted: 'muted', busy: 'busy' }

/** The glyph and label of a row's state pill: its primary signal. */
export const rowState = <K extends string>(signals: K[], defs: SignalDef<K>[]): { tone: EstatePillTone; label: string } => {
    const key = primarySignal(signals, defs)
    const def = defs.find(d => d.key === key) ?? defs[defs.length - 1]

    return { tone: PILL[def.tone], label: def.label }
}

/** The signals as words under the row name, worst first. `clear` is the pill, not a tag. */
export const rowTags = <K extends string>(signals: K[], defs: SignalDef<K>[]): { label: string; tone: LensSegment['tone'] }[] =>
    defs.filter(d => d.key !== 'clear' && signals.includes(d.key)).map(d => ({ label: d.label, tone: d.tone }))

/** Lens bar segments: each row counted once, under its primary signal. */
export const lensSegments = <R, K extends string>(
    rows: R[],
    signalsOf: (row: R) => K[],
    defs: SignalDef<K>[],
): LensSegment[] => {
    const counts = new Map<K, number>()

    for (const row of rows) {
        const key = primarySignal(signalsOf(row), defs)

        counts.set(key, (counts.get(key) ?? 0) + 1)
    }

    return defs.map(d => ({ key: d.key, label: d.label, tone: d.tone, count: counts.get(d.key) ?? 0 }))
}

/** Rows that carry `signal` (any position, not only the primary one). An empty signal keeps every row. */
export const filterBySignal = <R, K extends string>(rows: R[], signalsOf: (row: R) => K[], signal: string): R[] => {
    if (!signal) return rows

    return rows.filter(row => (signalsOf(row) as string[]).includes(signal))
}

/** How many rows carry each signal, for the rail and the "work through" shortcuts. */
export const signalCounts = <R, K extends string>(rows: R[], signalsOf: (row: R) => K[], defs: SignalDef<K>[]): Record<K, number> => {
    const out = {} as Record<K, number>

    for (const d of defs) out[d.key] = 0
    for (const row of rows) {
        for (const s of signalsOf(row)) out[s] = (out[s] ?? 0) + 1
    }

    return out
}

// ─── Server signal counts ──────────────────────────────────────────────────
//
// vdb-site answers `signal=` filters and `signalCounts` over the whole filtered set
// (docs/estate-signals.md there), so the chips and the list no longer describe only
// the loaded page. A row can carry several signals, so these counts overlap: each one
// is how many rows pressing that signal would keep.

/** Counts the server returned. A key is absent while the server cannot answer it yet. */
export type ServerSignalCounts<K extends string> = Partial<Record<K, number>>

/** Where a lens's counts came from: the server's whole set, or the rows loaded on this page. */
export type SignalCountSource = 'server' | 'page'

export interface ResolvedSignals<K extends string> {
    source: SignalCountSource
    counts: Record<K, number | null>

    /** Signals the server could not count yet. Never read as zero or as "clear". */
    pending: K[]
}

/**
 * Counts for the lens. The server's win when it sent them; an older API sends none, so
 * the rows on the page are counted instead and the caller keeps the page caveat. A key
 * the server left out, or named in `pending`, is `null` (not calculated), never zero.
 */
export const resolveSignals = <R, K extends string>(
    server: ServerSignalCounts<K> | null | undefined,
    pending: readonly K[] | null | undefined,
    pageRows: R[],
    signalsOf: (row: R) => K[],
    defs: SignalDef<K>[],
): ResolvedSignals<K> => {
    if (!server) {
        const page = signalCounts(pageRows, signalsOf, defs)

        return { source: 'page', counts: page as Record<K, number | null>, pending: [] }
    }

    const waiting = (pending ?? []).filter(k => defs.some(d => d.key === k))
    const counts = {} as Record<K, number | null>

    for (const d of defs) {
        const n = server[d.key]

        counts[d.key] = waiting.includes(d.key) || typeof n !== 'number' ? null : n
    }

    return { source: 'server', counts, pending: waiting }
}

/** Lens bar segments from resolved counts. A signal that is not calculated yet has no segment. */
export const serverSegments = <K extends string>(counts: Record<K, number | null>, defs: SignalDef<K>[]): LensSegment[] =>
    defs.flatMap(d => {
        const n = counts[d.key]

        return n == null ? [] : [{ key: d.key, label: d.label, tone: d.tone, count: n }]
    })

/** A signal's label inside a sentence: lower case, except an acronym such as CISA KEV, which keeps its capitals. */
export const inSentence = (label: string): string => /[A-Z]{2,}/.test(label) ? label : label.toLowerCase()

/** Words for signals the server has not counted yet, or `''` when none are waiting. */
export const pendingNote = <K extends string>(pending: readonly K[], defs: SignalDef<K>[]): string => {
    const names = pending.map(k => {
        const label = defs.find(d => d.key === k)?.label

        return label ? inSentence(label) : undefined
    }).filter((n): n is string => !!n)

    if (!names.length) return ''

    return `Still calculating ${names.join(', ')} across your whole inventory. Those counts and filters appear when it finishes; nothing here treats them as zero.`
}

/** Only a signal this lens knows is sent to the server, so a stale link cannot make a 400. */
export const signalParam = <K extends string>(signal: string, defs: SignalDef<K>[]): K | undefined =>
    defs.find(d => d.key === signal)?.key

/** Seconds-ish delays between polls while the server fills in KEV and exploit facts. A fifth try is not made. */
export const PENDING_RETRY_MS: readonly number[] = [4_000, 8_000, 15_000, 30_000]

/** The wait before poll number `attempt` (0 is the first), or `null` once the bound is spent. */
export const nextRetryDelay = (attempt: number): number | null => PENDING_RETRY_MS[attempt] ?? null

/** The sentence under the lens bar, which says what the bar counts and where the numbers came from. */
export const lensNoteFor = (resolved: ResolvedSignals<string>, noun: string, shownRows: number, facetTotal: number | undefined): string => {
    if (resolved.source === 'server') {
        const whole = facetTotal != null ? `the ${facetTotal.toLocaleString()} ${noun} that match your search and scope` : `all matching ${noun}`

        return `Each segment counts ${whole} that carry that signal. A row can carry several. Press a signal to show only those rows.`
    }

    return shownRows ? `The bar counts the ${shownRows} ${noun} on this page by their worst signal. Press a signal to show only those rows.` : ''
}

/** The open-row key in the address bar. Host and name for a repository, ecosystem and name for a package. */
export const repoRowId = (row: { host?: string; fullName: string }): string => `${row.host ?? ''}/${row.fullName}`
export const packageRowId = (row: { ecosystem?: string; name: string }): string => `${row.ecosystem ?? ''}/${row.name}`

// ─── Inspector charts ──────────────────────────────────────────────────────

export interface SeverityCounts {
    critical: number
    high: number
    medium: number
    low: number
}

export interface SnapshotSeverityInput {
    category: string
    createdAt: number
    ingestedSeverityCritical: number
    ingestedSeverityHigh: number
    ingestedSeverityMedium: number
    ingestedSeverityLow: number
}

/**
 * Severity of what the repository carries now: the latest snapshot of each scan
 * category, summed. Older snapshots of a category are superseded, so they are not
 * added again.
 */
export const latestSeverity = (snapshots: SnapshotSeverityInput[]): SeverityCounts => {
    const latest = new Map<string, SnapshotSeverityInput>()

    for (const s of snapshots) {
        const key = s.category.toUpperCase()
        const seen = latest.get(key)

        if (!seen || s.createdAt > seen.createdAt) latest.set(key, s)
    }

    const out: SeverityCounts = { critical: 0, high: 0, medium: 0, low: 0 }

    for (const s of latest.values()) {
        out.critical += s.ingestedSeverityCritical || 0
        out.high += s.ingestedSeverityHigh || 0
        out.medium += s.ingestedSeverityMedium || 0
        out.low += s.ingestedSeverityLow || 0
    }

    return out
}

/** `latestScanSeverity` from /repositories/detail: ingested counts of the newest snapshot per scan category. */
export interface ServerScanSeverity {
    critical: number
    high: number
    medium: number
    low: number
    informational: number
    categories: number
}

export interface ReportedSeverity extends SeverityCounts {

    /** Only present when the server reported it; a sum from loaded snapshots has no such figure. */
    informational?: number

    /** How many scan categories the counts were summed over. */
    categories: number
}

/**
 * Severity the latest scans reported. The server's sum wins when it sent one (it reads
 * the newest snapshot of every category, not only the first 100 rows the inspector
 * fetches); otherwise the loaded snapshots are summed, as before. Either way these are
 * the counts each scanner ingested, not triaged open findings.
 */
export const reportedSeverity = (server: ServerScanSeverity | null | undefined, snapshots: SnapshotSeverityInput[]): ReportedSeverity => {
    if (server) {
        return {
            critical: server.critical || 0,
            high: server.high || 0,
            medium: server.medium || 0,
            low: server.low || 0,
            informational: server.informational || 0,
            categories: server.categories || 0,
        }
    }

    const local = latestSeverity(snapshots)
    const categories = new Set(snapshots.map(s => s.category.toUpperCase())).size

    return { ...local, categories }
}

/**
 * Scans per week, oldest first. The server's twelve numbers win when the response has
 * them and the right length; otherwise the loaded snapshots are bucketed.
 */
export const weeklyScans = (server: number[] | null | undefined, timestamps: number[], weeks: number, now = Date.now()): number[] =>
    Array.isArray(server) && server.length === weeks && server.every(n => Number.isFinite(n))
        ? server.map(n => Math.max(0, Math.trunc(n)))
        : scansPerWeek(timestamps, weeks, now)

/** One package version and the repositories running it, from /dependency/related. */
export interface VersionInUse {
    version: string
    repos: string[]

    /** How many of the repositories use it directly, and how many only as a dev dependency. */
    direct: number
    dev: number
}

/** How the inspector words one version's use: "3 repositories, 2 direct, 1 dev". */
export const versionUseLabel = (use: VersionInUse): string => {
    const n = use.repos.length
    const parts = [`${n} ${n === 1 ? 'repository' : 'repositories'}`]

    if (use.direct > 0) parts.push(`${use.direct} direct`)
    if (use.dev > 0) parts.push(`${use.dev} dev`)

    return parts.join(', ')
}

/** The share of the busiest version, for the bar beside each row. A version in use is never drawn empty. */
export const versionShare = (use: VersionInUse, uses: VersionInUse[]): number => {
    const peak = uses.reduce((m, u) => Math.max(m, u.repos.length), 0)

    return barShare(use.repos.length, peak)
}

/**
 * The line that says how complete the usage list is. The server stops scanning at 500
 * snapshots, so a truncated answer names the cap instead of implying it is the whole estate.
 */
export const usageCaption = (repoCount: number, truncated: boolean): string => {
    const repos = `${repoCount} ${repoCount === 1 ? 'repository' : 'repositories'}`

    return truncated
        ? `Showing ${repos} from the first 500 snapshots scanned. Older repositories may be missing.`
        : `${repos} at ${repoCount === 1 ? 'its' : 'their'} latest scan.`
}

/** Scans per week for the last `weeks` weeks, oldest first. A scan in the future or before the window is left out. */
export const scansPerWeek = (timestamps: number[], weeks: number, now = Date.now()): number[] => {
    const week = 7 * 86_400_000
    const out = new Array<number>(weeks).fill(0)

    for (const t of timestamps) {
        const age = now - t
        if (age < 0) continue

        const idx = weeks - 1 - Math.floor(age / week)
        if (idx >= 0) out[idx] += 1
    }

    return out
}

export interface DecisionDay {

    /** Days before today: 0 is today. */
    daysAgo: number
    pass: number
    block: number
    other: number
}

/**
 * Package firewall decisions per day for the last `days` days, oldest first.
 * PASS and BLOCK are counted apart; anything else (ERROR, WARN) is `other`.
 */
export const decisionsPerDay = (
    logs: { action: string; createdAt: number }[],
    days: number,
    now = Date.now(),
): DecisionDay[] => {
    const day = 86_400_000
    const out: DecisionDay[] = Array.from({ length: days }, (_, i) => ({ daysAgo: days - 1 - i, pass: 0, block: 0, other: 0 }))

    for (const log of logs) {
        const ago = Math.floor((now - log.createdAt) / day)
        if (ago < 0 || ago >= days) continue

        const slot = out[days - 1 - ago]
        const action = log.action.toUpperCase()

        if (action === 'PASS') slot.pass += 1
        else if (action === 'BLOCK') slot.block += 1
        else slot.other += 1
    }

    return out
}

/** A width for a share of a whole, in percent, with a visible floor for any non-zero part. */
export const barShare = (part: number, whole: number): number => {
    if (part <= 0 || whole <= 0) return 0

    return Math.max(2, Math.round(part / whole * 1000) / 10)
}
