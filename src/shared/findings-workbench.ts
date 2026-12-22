// Rules for the findings workbench: the category lens, the view state kept in
// the address bar, the plain-words read-back of what is on screen, and the
// facts each category puts in the inspector.
//
// The workbench replaces six pages that each carried their own copy of the
// table (.repo/findings-workbench.md). Everything that decides what a reader
// sees lives here, so the pages stay thin and the rules stay tested.
import { POSTURE_TASK_LABEL, postureContextOf, postureWhere } from './github-posture'
import type { FindingRowEntry, FindingsFacets, FindingsFilter, FindingsStats } from '@/composables/useFindings'
import type { StackedWeekPoint, WeekPoint } from '@/shared/dashboard-charts'
import { detectFindingCategory, isMisconfig } from '@/shared/finding-category'

// ─── Category lens ──────────────────────────────────────────────────────────

export type FindingsLensKey = 'all' | 'sca' | 'sast' | 'secrets' | 'iac' | 'license' | 'containers'

export interface FindingsLensEntry {
    key: FindingsLensKey
    label: string
    path: string

    /** The findings API's category slug; '' for every category, null when the lens has its own API. */
    apiCategory: string | null
}

export const FINDINGS_LENS: readonly FindingsLensEntry[] = [
    { key: 'all', label: 'All findings', path: '/resolve/findings', apiCategory: '' },
    { key: 'sca', label: 'Supply chain', path: '/resolve/sca', apiCategory: 'sca' },
    { key: 'sast', label: 'Static analysis', path: '/resolve/sast', apiCategory: 'sast' },
    { key: 'secrets', label: 'Secrets', path: '/resolve/secrets', apiCategory: 'secrets' },
    { key: 'iac', label: 'Infrastructure', path: '/resolve/iac', apiCategory: 'iac' },
    { key: 'license', label: 'Licenses', path: '/resolve/licenses', apiCategory: 'license' },

    // Container hardening findings come from their own table and endpoint
    // (/v1/containers), so this lens is a link to that page, not a filter.
    { key: 'containers', label: 'Containers', path: '/resolve/containers', apiCategory: null },
]

export const lensEntry = (key: FindingsLensKey): FindingsLensEntry =>
    FINDINGS_LENS.find(l => l.key === key) ?? FINDINGS_LENS[0]

/**
 * The query a lens link carries. The search and the repository travel with the
 * reader between findings lenses, because "this repo, this CVE" is the question
 * and the category is only the angle. Page, filters and the open row do not:
 * they belong to the population the reader is leaving. The containers lens has
 * its own API, so nothing travels to it.
 */
export const lensQuery = (current: Record<string, unknown>, target: FindingsLensEntry): Record<string, string> => {
    if (target.apiCategory === null) return {}

    const out: Record<string, string> = {}

    for (const key of ['q', 'fullName']) {
        const value = current[key]

        if (typeof value === 'string' && value.trim()) out[key] = value.trim()
    }

    return out
}

// ─── View state in the address bar ──────────────────────────────────────────

export const SEVERITIES = ['critical', 'high', 'medium', 'low'] as const
export type SeverityKey = typeof SEVERITIES[number]

export const FINDINGS_FILTERS: readonly FindingsFilter[] = [
    'open',
'resolved',
'notAffected',
'falsePositive',
'reachable',
'fixable',
'unfixable',
    'exploitable',
'malware',
'eol',
'aged',
'detectionBlind',
'suppressed',
'testCode',
]

export const FILTER_LABELS: Record<FindingsFilter, string> = {
    open: 'Open',
    resolved: 'Resolved',
    notAffected: 'Not affected',
    falsePositive: 'False positive',
    reachable: 'Reachable',
    fixable: 'Fixable',
    unfixable: 'No fix yet',
    exploitable: 'Exploitable',
    malware: 'Malware',
    eol: 'End of life',
    aged: 'Aged over 30 days',
    detectionBlind: 'Detection blind',
    suppressed: 'Suppressed',
    testCode: 'In test code',
}

/** The value `?filter=` carries when a page whose default is a filter shows none. */
export const NO_FILTER = 'none'

/**
 * `?filter=` to a filter. Absent means the page default; `none` means the reader
 * cleared it on a page whose default is not empty; anything unknown is ignored
 * rather than sent to the API, which would answer with an unfiltered list that
 * still looks filtered.
 */
export const readFilterParam = (raw: unknown, fallback: FindingsFilter | null): FindingsFilter | null => {
    if (raw === NO_FILTER) return null
    if (typeof raw === 'string' && (FINDINGS_FILTERS as readonly string[]).includes(raw)) return raw as FindingsFilter

    return fallback
}

/** The inverse: undefined when the value is the default, so the plain URL stays plain. */
export const writeFilterParam = (value: FindingsFilter | null, fallback: FindingsFilter | null): string | undefined => {
    if (value === fallback) return undefined

    return value ?? NO_FILTER
}

/**
 * `?filter=` as a set. The tiles combine, so the address carries a comma list
 * (`?filter=reachable,exploitable`). A single name is still the old link, so
 * every shared URL keeps landing on one tile. Unknown names are dropped one by
 * one rather than discarding the whole value, and repeats collapse.
 */
export const readFiltersParam = (raw: unknown, fallback: readonly FindingsFilter[]): FindingsFilter[] => {
    if (raw === NO_FILTER) return []
    if (typeof raw !== 'string') return [...fallback]

    const known = new Set<string>(FINDINGS_FILTERS)
    const out: FindingsFilter[] = []

    for (const part of raw.split(',')) {
        const name = part.trim()

        if (known.has(name) && !out.includes(name as FindingsFilter)) out.push(name as FindingsFilter)
    }

    return out.length ? out : [...fallback]
}

const sameSet = (a: readonly string[], b: readonly string[]): boolean =>
    a.length === b.length && a.every(x => b.includes(x))

/** The inverse: undefined when the set is the default, `none` when the reader cleared a default. */
export const writeFiltersParam = (value: readonly FindingsFilter[], fallback: readonly FindingsFilter[]): string | undefined => {
    if (sameSet(value, fallback)) return undefined

    return value.length ? value.join(',') : NO_FILTER
}

/**
 * The filter parameter a request carries. One bucket stays the legacy `filter`,
 * so the request is byte for byte what it always was and works against an API
 * that has no `filters`; two or more are `filters=a,b`, which the API ANDs.
 * Lives here, not in useFindings, so pages that mock that composable still get it.
 */
export const filterQueryPair = (
    filter: FindingsFilter | null | undefined,
    filters: readonly FindingsFilter[] | null | undefined,
): [string, string] | null => {
    const set = filters?.length ? [...new Set(filters)] : (filter ? [filter] : [])

    if (set.length === 0) return null
    if (set.length === 1) return ['filter', set[0]]

    return ['filters', set.join(',')]
}

/** Add the name when absent, remove it when present. Order is the order they were chosen. */
export const toggleFilter = (set: readonly FindingsFilter[], name: FindingsFilter): FindingsFilter[] =>
    set.includes(name) ? set.filter(x => x !== name) : [...set, name]

// The analysis states are one state per finding, so two of them can never both
// hold; fixable and unfixable are each other's complement. Opening
// a set that contains such a pair is not an error to the API, it is an empty
// queue, and the queue should say why.
const EXCLUSIVE_GROUPS: ReadonlyArray<readonly FindingsFilter[]> = [
    ['open', 'resolved', 'notAffected', 'falsePositive'],
    ['open', 'suppressed'],
    ['fixable', 'unfixable'],
]

/** The first pair in the set that cannot both be true, as words, or null. */
export const impossibleCombination = (set: readonly FindingsFilter[]): string | null => {
    for (const group of EXCLUSIVE_GROUPS) {
        const hits = group.filter(name => set.includes(name))

        if (hits.length >= 2) return `${FILTER_LABELS[hits[0]]} and ${FILTER_LABELS[hits[1]].toLowerCase()} cannot both be true of one finding`
    }

    return null
}

export const readSevParam = (raw: unknown): SeverityKey | '' =>
    typeof raw === 'string' && (SEVERITIES as readonly string[]).includes(raw) ? raw as SeverityKey : ''

const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/

export const readWeekParam = (raw: unknown): string =>
    typeof raw === 'string' && ISO_DAY.test(raw) && Number.isFinite(Date.parse(`${raw}T00:00:00Z`)) ? raw : ''

/** A row id from the address bar. Uuids only; anything else is dropped. */
export const readOpenParam = (raw: unknown): string =>
    typeof raw === 'string' && /^[A-Za-z0-9-]{8,64}$/.test(raw) ? raw : ''

/**
 * A histogram week as the period the list asks for: the week's first day to its
 * seventh, as dates the API reads as whole days (vdb-site parsePeriodParam
 * makes `to` inclusive of the day).
 */
export const weekBounds = (week: string): { from: string; to: string } | null => {
    if (!readWeekParam(week)) return null

    const start = Date.parse(`${week}T00:00:00Z`)
    const end = new Date(start + 6 * 86_400_000).toISOString().slice(0, 10)

    return { from: week, to: end }
}

// ─── The weekly chart and the severity counts ───────────────────────────────

/**
 * What the weekly chart can honestly draw from a stats response.
 *  - ready: the API answered with severity-stacked weeks.
 *  - warming: it timed out (`computed: false`). The chart says it is waiting;
 *    empty arrays here are not an empty estate.
 *  - legacy: an API that predates `by=severity` answered with the plain weekly
 *    histogram, which is a different count (raw scan events), drawn in one colour.
 *  - empty: nothing recorded.
 */
export type HistogramState = 'ready' | 'warming' | 'legacy' | 'empty' | 'none'

export const histogramState = (stats: FindingsStats | null): HistogramState => {
    if (!stats) return 'none'
    if (stats.computed === false) return 'warming'
    if (stats.stacked?.length) return 'ready'
    if (stats.histogram?.length) return 'legacy'

    return 'empty'
}

const whole = (n: unknown): number => (Number.isFinite(Number(n)) ? Math.max(0, Math.round(Number(n))) : 0)

/** Stacked weeks with the counts coerced to numbers and the date cut to the day. */
export const stackedPoints = (stats: FindingsStats | null): StackedWeekPoint[] =>
    (stats?.stacked ?? []).map(w => ({
        week: String(w.week).slice(0, 10),
        count: whole(w.count),
        critical: whole(w.critical),
        high: whole(w.high),
        medium: whole(w.medium),
        low: whole(w.low),
        unknown: whole(w.unknown),
    }))

/** The plain weekly points, for the legacy response. */
export const plainPoints = (stats: FindingsStats | null): WeekPoint[] =>
    (stats?.histogram ?? []).map(p => ({ week: String(p.week).slice(0, 10), count: whole(p.count) }))

/**
 * Counts for the severity lens, from /findings/facets. Null when the endpoint
 * is missing or failed, so the lens shows no numbers rather than zeros that read
 * as "none of this severity".
 */
export const severityCounts = (facets: FindingsFacets | null | undefined): Record<SeverityKey | 'all', number> | null => {
    if (!facets || !facets.severity) return null

    return {
        all: whole(facets.total),
        critical: whole(facets.severity.critical),
        high: whole(facets.severity.high),
        medium: whole(facets.severity.medium),
        low: whole(facets.severity.low),
    }
}

export const formatDay = (day: string): string => {
    const ms = Date.parse(`${day}T00:00:00Z`)

    if (!Number.isFinite(ms)) return day

    return new Date(ms).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
}

// ─── What is on screen, in words ────────────────────────────────────────────

export interface FindingsViewSummary {
    lens: FindingsLensKey

    /** Every tile in force; they all hold at once. */
    filters: FindingsFilter[]
    sev: SeverityKey | ''
    week: string
    q: string
    cwe: string
    fullName: string
    tools: string[]

    /** The state toggle on the category pages (open, resolved, notAffected, suppressed). */
    states?: string[]
}

const STATE_PHRASES: Record<string, string> = {
    open: 'open',
    resolved: 'resolved',
    notAffected: 'not-affected',
    suppressed: 'suppressed',
}

// The filter as an adjective in front of the lens noun.
const FILTER_PHRASES: Record<FindingsFilter, string> = {
    open: 'open',
    resolved: 'resolved',
    notAffected: 'not-affected',
    falsePositive: 'false-positive',
    reachable: 'reachable',
    fixable: 'fixable',
    unfixable: 'unfixable',
    exploitable: 'exploitable',
    malware: 'malware',
    eol: 'end-of-life',
    aged: 'aged',
    detectionBlind: 'detection-blind',
    suppressed: 'suppressed',
    testCode: 'test-code',
}

const LENS_NOUN: Record<FindingsLensKey, string> = {
    all: 'findings',
    sca: 'supply chain findings',
    sast: 'static analysis findings',
    secrets: 'secrets',
    iac: 'infrastructure findings',
    license: 'license findings',
    containers: 'container findings',
}

/** The plural noun for a lens, as the read-back and the chart title use it. */
export const lensNoun = (lens: FindingsLensKey): string => LENS_NOUN[lens]

/**
 * One sentence that says what the queue holds, so a shared link explains itself
 * and a screen reader hears the filters in one place.
 */
export const describeFindingsView = (v: FindingsViewSummary): string => {
    const noun = LENS_NOUN[v.lens]
    const states = (v.states ?? []).filter(s => STATE_PHRASES[s])
    const statePhrase = states.map(s => STATE_PHRASES[s]).join(' or ')
    const lead = v.filters.length
        ? `${v.filters.map(f => FILTER_PHRASES[f]).join(' and ')} ${noun}`
        : statePhrase ? `${statePhrase} ${noun}` : `all ${noun}`
    const parts: string[] = [`${lead.charAt(0).toUpperCase()}${lead.slice(1)}`]

    if (v.sev) parts.push(`${v.sev} severity only`)

    // The weekly chart counts each finding in the week of its newest observation:
    // first-seen is not stored. Saying "first seen" here would promise a number
    // the chart does not draw.
    if (v.week) parts.push(`last observed in the week of ${formatDay(v.week)}`)
    if (v.cwe) parts.push(`with weakness CWE-${v.cwe.replace(/^CWE-/i, '')}`)
    if (v.fullName) parts.push(`in ${v.fullName}`)
    if (v.tools.length) parts.push(`reported by ${v.tools.join(' or ')}`)
    if (v.q) parts.push(`matching "${v.q}"`)

    return `${parts.join(', ')}.`
}

export type FindingsChipKey = 'filter' | 'sev' | 'week' | 'cwe' | 'q'

export interface FindingsChip {
    key: FindingsChipKey
    label: string

    /** Which filter a `filter` chip stands for, so removing it leaves the others. */
    value?: FindingsFilter
}

/**
 * The removable chips above the queue, one per tile in force. The default
 * filters are not chips: a reader who never chose them should not be invited to
 * remove them.
 */
export const activeChips = (v: FindingsViewSummary, defaultFilters: readonly FindingsFilter[]): FindingsChip[] => {
    const out: FindingsChip[] = []

    for (const f of v.filters) {
        if (!defaultFilters.includes(f)) out.push({ key: 'filter', label: FILTER_LABELS[f], value: f })
    }
    if (v.sev) out.push({ key: 'sev', label: `${v.sev.charAt(0).toUpperCase()}${v.sev.slice(1)} only` })
    if (v.week) out.push({ key: 'week', label: `Week of ${formatDay(v.week)}` })
    if (v.cwe) out.push({ key: 'cwe', label: `CWE-${v.cwe.replace(/^CWE-/i, '')}` })
    if (v.q) out.push({ key: 'q', label: `"${v.q}"` })

    return out
}

// ─── Category facts for the inspector ───────────────────────────────────────

/**
 * Best-effort kind of a leaked secret from its rule title or id. The scanner
 * does not send a type, so this is a reading aid, never a filter.
 */
export const secretTypeOf = (f: Pick<FindingRowEntry, 'detectionTitle' | 'findingId'>): string => {
    const hay = `${f.detectionTitle ?? ''} ${f.findingId ?? ''}`.toLowerCase()
    const table: Array<[string[], string]> = [
        [['aws'], 'AWS key'],
        [['github', 'ghp_'], 'GitHub token'],
        [['gitlab', 'glpat'], 'GitLab token'],
        [['slack', 'xox'], 'Slack token'],
        [['stripe'], 'Stripe key'],
        [['google', 'gcp'], 'Google key'],
        [['private key', 'rsa', 'pem'], 'Private key'],
        [['jwt'], 'JWT'],
        [['npm'], 'npm token'],
    ]

    for (const [needles, label] of table) {
        if (needles.some(n => hay.includes(n))) return label
    }

    return 'Secret'
}

/**
 * The file a secret was found in: the first path the scanner recorded, falling
 * back to the package slot, which carries the file for code-level findings.
 */
export const secretFileOf = (f: Pick<FindingRowEntry, 'exploitIntelligenceJSON' | 'packageName'>): string => {
    if (f.exploitIntelligenceJSON) {
        try {
            const parsed = JSON.parse(f.exploitIntelligenceJSON) as { affectedFiles?: Array<string | null> }
            const first = Array.isArray(parsed?.affectedFiles) ? parsed.affectedFiles.find(p => p != null) : undefined

            if (first) return String(first)
        } catch {
            // A free-form field: an unparseable value falls back to the package slot.
        }
    }

    return f.packageName || ''
}

export type CopyleftFamily = 'strong' | 'weak' | 'permissive' | 'unknown'

/** SPDX id to its copyleft family. Version suffixes such as GPL-3.0-only still match. */
export const copyleftFamilyOf = (spdx?: string): CopyleftFamily => {
    const id = (spdx || '').trim().toLowerCase()
    const starts = (prefixes: string[]): boolean => prefixes.some(p => id.startsWith(p))

    if (!id) return 'unknown'
    if (starts(['gpl-', 'agpl-', 'sspl-'])) return 'strong'
    if (starts(['mpl-', 'lgpl-', 'epl-'])) return 'weak'
    if (starts(['mit', 'apache-2', 'bsd-', 'isc'])) return 'permissive'

    return 'unknown'
}

export const COPYLEFT_LABELS: Record<CopyleftFamily, string> = {
    strong: 'Strong copyleft',
    weak: 'Weak copyleft',
    permissive: 'Permissive',
    unknown: 'Unknown family',
}

const yesNo = (v?: boolean): string => (v === true ? 'Yes' : v === false ? 'No' : 'Not recorded')

export interface FindingFact {
    label: string
    value: string
    mono?: boolean
}

const dateOf = (ms?: number | null): string => (ms ? new Date(ms).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '')

/**
 * What the inspector lists before the enrichment loads, chosen by what the
 * finding is. A secret shows its kind and file, an IaC finding its resource, a
 * license finding its family and OSI and FSF status. Empty values are left out
 * rather than shown as dashes.
 */
export const findingFacts = (f: FindingRowEntry): FindingFact[] => {
    const kind = detectFindingCategory(f)
    const posture = kind === 'iac' ? postureContextOf(f) : null
    const facts: FindingFact[] = []
    const push = (label: string, value: string | undefined | null, mono = false): void => {
        if (value) facts.push({ label, value, mono })
    }

    if (kind === 'secrets') {
        push('Secret type', secretTypeOf(f))
        push('File', secretFileOf(f), true)
    } else if (kind === 'sast') {
        push('File', f.packageName, true)
        push('Rule', f.findingId, true)
    } else if (kind === 'iac' && posture) {
        // A GitHub posture finding has no cloud resource: say where on GitHub it is.
        push('Kind', `GitHub ${(POSTURE_TASK_LABEL[posture.task] ?? 'misconfiguration').toLowerCase()}`)
        push('Where', postureWhere(posture), true)
        push('Rule', f.findingId, true)
        push('Confidence', posture.confidence)
    } else if (kind === 'iac') {
        push('Kind', isMisconfig(f.detectionTitle) ? 'Misconfiguration' : 'Vulnerability')
        push('Resource', f.resourceType)
        push('Region', f.resourceRegion)
        push('Platform', f.resourcePlatform)
        push('Provider id', f.providerId, true)
    } else if (kind === 'license') {
        push('License', f.packageLicense, true)
        push('Family', COPYLEFT_LABELS[copyleftFamilyOf(f.packageLicense)])
        push('OSI approved', yesNo(f.isOsiApproved))
        push('FSF libre', yesNo(f.isFsfLibre))
        if (f.licenseDeprecated) push('Deprecated', 'Yes')
        push('Package', f.packageVersion ? `${f.packageName}@${f.packageVersion}` : f.packageName, true)
    } else {
        push('Package', f.packageVersion ? `${f.packageName}@${f.packageVersion}` : f.packageName, true)
        push('Ecosystem', f.packageEcosystem)
    }

    push('Repository', f.repoName, true)
    push('First seen', dateOf(f.createdAt))
    push('Reported by', posture ? 'Vulnesis GitHub (through the Vulnesis GitHub App)' : sourceLabel(f.source))

    return facts
}

// Finding.source values that name a system rather than read as one. Anything
// else is shown as stored.
const SOURCE_LABELS: Record<string, string> = {
    'github-app': 'GitHub alerts (through the Vulnesis GitHub App)',
    'github-actions': 'GitHub Actions',
    'www.vulnes.is/vdb': 'Vulnesis CLI',
}

/** What a finding's source reads as. */
export const sourceLabel = (source: string | null | undefined): string | undefined =>
    source ? (SOURCE_LABELS[source] ?? source) : undefined

/**
 * The category columns the six separate pages used to show, folded into one
 * line under the row's title so the shared queue keeps them: a secret's kind,
 * an IaC finding's resource, a license finding's family and OSI status.
 * Empty for categories whose row already says everything.
 */
export const rowNicheLine = (f: FindingRowEntry): string => {
    const kind = detectFindingCategory(f)
    const join = (parts: Array<string | undefined>): string => parts.filter(Boolean).join(' · ')

    if (kind === 'secrets') return secretTypeOf(f)
    if (kind === 'iac') {
        return join([isMisconfig(f.detectionTitle) ? 'Misconfiguration' : 'Vulnerability', f.resourceType, f.resourceRegion, f.resourcePlatform])
    }
    if (kind === 'license') {
        const osi = f.isOsiApproved === true ? 'OSI approved' : f.isOsiApproved === false ? 'not OSI approved' : undefined

        return join([f.packageLicense, COPYLEFT_LABELS[copyleftFamilyOf(f.packageLicense)], osi, f.licenseDeprecated ? 'deprecated' : undefined])
    }

    return ''
}

/** The badges a row carries, as words, for the inspector and its accessible name. */
export const findingSignals = (f: FindingRowEntry): string[] => {
    const out: string[] = []

    if (f.malicious) out.push('Malware')
    if (f.cisaKevDate) out.push('Known exploited')
    if (f.isExploitable) out.push('Exploitable')
    if (f.isReachable) out.push('Reachable')
    if (f.isEol) out.push('End of life')
    if (f.isTestSuite) out.push('In test code')
    if (f.suppressed) out.push('Suppressed')
    if (f.isFixable) out.push('Fix available')

    return out
}
