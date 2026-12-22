// Jail lens: grades six sample repositories against the policy being edited on
// /resolve/jail, the way `vulnesis jail` grades one repository in CI.
//
// A rule selects a population of facts, aggregates it and compares it against a
// threshold. The sample carries facts, not verdicts, so editing any rule, the
// staleness window, the enforcement mode or an exemption changes the matrix.
// The CLI stays authoritative; this is a preview (see .repo/policy-lens.md).
import type { JailExemption, JailOnStale, JailPolicy, JailRule, JailRuleKind } from '@/composables/useJail'

export type JailSeverity = 'low' | 'medium' | 'high' | 'critical'

/** A group of identical facts in one repository's accumulated state. */
export interface JailFact {
    kind: JailRuleKind

    /** Canonical scanner category (SCA, SAST, SECRETS, LICENSE, IAC, OCI, MALWARE). */
    category: string
    severity: JailSeverity | null
    ecosystem: string | null

    /** The identifier a GOAL pattern globs over, e.g. `pkg:npm/moment@2.29.4`. */
    id: string

    /** How many facts are in the group now, and at the same branch's last assessment. */
    n: number
    prev: number
    pastSla: boolean

    /** Age in days of the oldest fact in the group. */
    oldestDays: number
    flags: string[]
}

export interface JailSampleRepo {
    name: string

    /** Age of the newest scan in the stalest category. */
    overallAgeDays: number

    /** Age of the newest scan by category; a category not listed uses the overall age. */
    categoryAgeDays: Record<string, number>
    facts: JailFact[]
}

export type JailCellStatus = 'clear' | 'warn' | 'block' | 'exempt' | 'stale' | 'skipped' | 'off' | 'unpreviewed'

export interface JailCell {
    ruleUuid: string
    status: JailCellStatus

    /** The observed value, null when the rule was not graded. */
    observed: number | null
    detail: string
}

export type JailExitCode = 0 | 1 | 3

export interface JailRepoResult {
    repo: JailSampleRepo
    cells: JailCell[]
    exitCode: JailExitCode
}

export interface JailPolicyView {
    enabled: boolean
    enforcementMode: JailPolicy['enforcementMode']
    defaultStalenessDays: number
    onStale: JailOnStale
}

const SEVERITY_RANK: Record<string, number> = { low: 1, medium: 2, high: 3, critical: 4 }

const CATEGORY_ALIASES: Record<string, string> = { INFRA: 'IAC', CONTAINER: 'OCI' }

/** IAC/infra and OCI/container are one category each; the server aliases both. */
export const normalizeCategory = (category: string | null): string | null => {
    if (!category) return null
    const upper = category.trim().toUpperCase()

    return CATEGORY_ALIASES[upper] ?? upper
}

const fact = (kind: JailRuleKind, category: string, over: Partial<JailFact>): JailFact => ({
    kind, category, severity: null, ecosystem: null, id: '', n: 0, prev: 0, pastSla: false, oldestDays: 0, flags: [], ...over,
})

const vuln = (category: string, severity: JailSeverity, n: number, pastSla: boolean, oldestDays: number): JailFact =>
    fact('VULN', category, { severity, n, prev: n, pastSla, oldestDays, id: `${category}:${severity}` })

const retired = (n: number, oldestDays: number): JailFact =>
    fact('EOL', 'SCA', { n, prev: n, oldestDays, id: 'eol:retired' })

const goal = (id: string, n: number, prev: number): JailFact =>
    fact('GOAL', 'SCA', { n, prev, id, ecosystem: 'npm' })

const hygiene = (category: string, n: number, severity: JailSeverity | null = null): JailFact =>
    fact('HYGIENE', category, { n, prev: n, severity, id: `${category}:open` })

export const JAIL_SAMPLE: JailSampleRepo[] = [
    {
        name: 'platform/billing-service', overallAgeDays: 2, categoryAgeDays: {},
        facts: [vuln('SCA', 'critical', 2, true, 41), vuln('SCA', 'high', 5, false, 20), goal('pkg:npm/moment@2.29.4', 14, 12), hygiene('OCI', 3, 'high')],
    },
    {
        name: 'platform/web-frontend', overallAgeDays: 1, categoryAgeDays: {},
        facts: [retired(1, 30), vuln('SCA', 'high', 2, true, 33), goal('pkg:npm/moment@2.29.4', 31, 31), hygiene('OCI', 9, 'high')],
    },
    {
        name: 'platform/legacy-reports', overallAgeDays: 40, categoryAgeDays: {},
        facts: [retired(5, 220), vuln('SCA', 'medium', 8, true, 120)],
    },
    {
        name: 'platform/identity', overallAgeDays: 3, categoryAgeDays: {},
        facts: [vuln('SCA', 'low', 4, false, 9), hygiene('LICENSE', 2)],
    },
    {
        name: 'platform/data-pipeline', overallAgeDays: 6, categoryAgeDays: {},
        facts: [vuln('SCA', 'critical', 1, true, 18), goal('pkg:npm/moment@2.29.4', 3, 5), hygiene('OCI', 12, 'high')],
    },
    {
        name: 'platform/mobile-api', overallAgeDays: 9, categoryAgeDays: { SCA: 3, SAST: 9 },
        facts: [],
    },
]

/** A glob over an identifier where `*` matches anything. Anything else is literal. */
export const globMatches = (pattern: string, value: string): boolean => {
    const escaped = pattern.trim().toLowerCase().replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*')

    return new RegExp(`^${escaped}$`).test(value.toLowerCase())
}

const parseFlags = (flags: string | null): string[] => {
    if (!flags) return []
    try {
        const parsed = JSON.parse(flags) as string[]

        return Array.isArray(parsed) ? parsed.filter(f => typeof f === 'string') : []
    } catch {
        return []
    }
}

/** The facts a rule selects: kind, category, ecosystem, severity floor, required flags and target glob. */
export const selectFacts = (rule: JailRule, repo: JailSampleRepo): JailFact[] => {
    const category = normalizeCategory(rule.category)
    const flags = parseFlags(rule.flags)
    const floor = rule.severityFloor ? SEVERITY_RANK[rule.severityFloor.toLowerCase()] ?? 0 : 0

    return repo.facts.filter(f =>
        f.kind === rule.kind
        && (!category || normalizeCategory(f.category) === category)
        && (!rule.ecosystem || (f.ecosystem ?? '').toLowerCase() === rule.ecosystem.toLowerCase())
        && (!floor || (f.severity ? SEVERITY_RANK[f.severity] : 0) >= floor)
        && flags.every(flag => f.flags.includes(flag))
        && (!rule.targetPattern || globMatches(rule.targetPattern, f.id)))
}

/** The aggregate a rule measures, or null for PERCENT, which the sample cannot answer. */
export const measure = (rule: JailRule, selected: JailFact[]): number | null => {
    switch (rule.aggregate) {
    case 'COUNT':
        return selected.reduce((sum, f) => sum + f.n, 0)
    case 'COUNT_PAST_SLA':
        return selected.filter(f => f.pastSla).reduce((sum, f) => sum + f.n, 0)
    case 'MAX_AGE_DAYS':
        return selected.reduce((max, f) => (f.n > 0 ? Math.max(max, f.oldestDays) : max), 0)
    default:
        return null
    }
}

export const compare = (rule: Pick<JailRule, 'operator' | 'thresholdLow' | 'thresholdHigh'>, value: number): boolean => {
    const low = rule.thresholdLow
    const high = rule.thresholdHigh ?? rule.thresholdLow

    switch (rule.operator) {
    case 'GT': return value > low
    case 'GTE': return value >= low
    case 'LT': return value < low
    case 'LTE': return value <= low
    case 'EQ': return value === low
    case 'NEQ': return value !== low
    case 'BETWEEN': return value >= low && value <= high
    case 'OUTSIDE': return value < low || value > high
    default: return false
    }
}

const evidenceAge = (rule: JailRule, repo: JailSampleRepo): number => {
    const category = normalizeCategory(rule.category)

    return category ? repo.categoryAgeDays[category] ?? repo.overallAgeDays : repo.overallAgeDays
}

const isExempt = (rule: JailRule, repo: JailSampleRepo, exemptions: JailExemption[], now: number): boolean =>
    exemptions.some(e =>
        e.isActive
        && e.repoName === repo.name
        && (e.ruleUuid === null || e.ruleUuid === rule.uuid)
        && (e.expiresAt === null || e.expiresAt > now))

/** Grade one rule against one repository. */
export const gradeRule = (
    rule: JailRule,
    repo: JailSampleRepo,
    policy: JailPolicyView,
    exemptions: JailExemption[],
    now: number,
): JailCell => {
    const cell = (status: JailCellStatus, observed: number | null, detail: string): JailCell => ({ ruleUuid: rule.uuid, status, observed, detail })

    if (!policy.enabled) return cell('off', null, 'Policy disabled')
    if (!rule.enabled) return cell('off', null, 'Rule disabled')

    const age = evidenceAge(rule, repo)
    const window = rule.stalenessDays ?? policy.defaultStalenessDays
    const onStale = rule.onStale ?? policy.onStale
    if (age > window) {
        if (onStale === 'fail') return cell('stale', null, `Newest evidence is ${age} days old, window ${window}`)
        if (onStale === 'pass') return cell('skipped', null, `Skipped, evidence ${age} days old`)
    }

    const selected = selectFacts(rule, repo)
    const value = measure(rule, selected)
    if (value === null) return cell('unpreviewed', null, 'Not previewed for this measure')

    const previous = selected.reduce((sum, f) => sum + f.prev, 0)
    const risen = rule.ratchet && value > previous
    const breached = compare(rule, value) || risen

    if (!breached) return cell('clear', value, `${value}`)
    if (isExempt(rule, repo, exemptions, now)) return cell('exempt', value, `Would breach at ${value}`)

    const disarmed = policy.enforcementMode === 'warn' || rule.onBreach === 'WARN'
    const beforeDeadline = rule.deadline !== null && rule.deadline > now

    if (risen) return cell(policy.enforcementMode === 'warn' ? 'warn' : 'block', value, `Rose from ${previous} to ${value}`)

    // A goal warns until its deadline: one that jails you the day it is written is a threshold.
    return cell(disarmed || beforeDeadline ? 'warn' : 'block', value, beforeDeadline ? `${value}, before the deadline` : `${value}`)
}

/** Grade every enabled rule for one repository and fold the cells into an exit code:
 *  1 for a breach a developer fixes, 3 for missing coverage the CI owner fixes, else 0. */
export const gradeRepo = (
    repo: JailSampleRepo,
    rules: JailRule[],
    policy: JailPolicyView,
    exemptions: JailExemption[],
    now: number,
): JailRepoResult => {
    const cells = rules.map(rule => gradeRule(rule, repo, policy, exemptions, now))
    const exitCode: JailExitCode = cells.some(c => c.status === 'block') ? 1 : cells.some(c => c.status === 'stale') ? 3 : 0

    return { repo, cells, exitCode }
}

export const gradeSampleRepos = (
    rules: JailRule[],
    policy: JailPolicyView,
    exemptions: JailExemption[],
    now: number,
    sample: JailSampleRepo[] = JAIL_SAMPLE,
): JailRepoResult[] => sample.map(repo => gradeRepo(repo, rules, policy, exemptions, now))

export const summarizeJail = (results: JailRepoResult[]): string => {
    const failing = results.filter(r => r.exitCode === 1).length
    const indeterminate = results.filter(r => r.exitCode === 3).length
    if (failing + indeterminate === 0) return `All ${results.length} repositories clear`

    return `${failing} of ${results.length} fail (exit 1)${indeterminate ? `, ${indeterminate} indeterminate (exit 3)` : ''}`
}
