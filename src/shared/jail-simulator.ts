// The verdict simulator on /features/jails: one sample repository graded against
// the five rules in the page's rule-list capture, with the policy controls a
// reader can change (enforcement, the stale-evidence posture, the age of the
// secrets scan, the date against the goal deadline, an exemption, --no-fail).
//
// Grading is NOT reimplemented here. It is `gradeRepo` from jail-lens.ts, the
// same preview /resolve/jail runs, so the marketing page and the console cannot
// disagree about what a rule does. This module only builds the sample, applies
// --no-fail (a CLI flag the console has no reason to model) and writes the
// `vulnesis jail explain` lines. The CLI stays authoritative.
import type { JailExemption, JailOnStale, JailRule } from '@/composables/useJail'
import { type JailCell, type JailFact, type JailPolicyView, type JailSampleRepo, gradeRepo } from '@/shared/jail-lens'

const DAY = 86_400_000

/** The goal rule's deadline, as in the capture. */
export const GOAL_DEADLINE = Date.UTC(2026, 9, 7)
export const BEFORE_DEADLINE = Date.UTC(2026, 9, 1)
export const AFTER_DEADLINE = Date.UTC(2026, 9, 12)
export const STALENESS_WINDOW_DAYS = 7

export interface JailSimSettings {
    enforcement: 'enforce' | 'warn'

    /** fail reports indeterminate (exit 3), warn grades old evidence anyway, pass skips the rule. */
    onStale: JailOnStale

    /** Age in days of the newest secrets scan. Every other category is two days old. */
    secretsAgeDays: number
    now: number

    /** A 30 day exemption on the known exploited rule. */
    exemptKnownExploited: boolean
    noFail: boolean
}

export const DEFAULT_SIM_SETTINGS: JailSimSettings = {
    enforcement: 'enforce',
    onStale: 'fail',
    secretsAgeDays: 3,
    now: AFTER_DEADLINE,
    exemptKnownExploited: false,
    noFail: false,
}

const rule = (over: Partial<JailRule> & Pick<JailRule, 'uuid' | 'kind' | 'label'>): JailRule => ({
    policyUuid: 'org-default', orderIndex: 0, enabled: true, category: null, toolName: null, ecosystem: null,
    severityFloor: null, flags: null, targetPattern: null, aggregate: 'COUNT', operator: 'GT', thresholdLow: 0,
    thresholdHigh: null, deadline: null, ratchet: false, onBreach: 'BLOCK', stalenessDays: null, onStale: null,
    createdAt: 0, updatedAt: 0, ...over,
})

/** The five rules in the page's capture of the organisation default. */
export const SIM_RULES: readonly JailRule[] = [
    rule({ uuid: 'sla', kind: 'VULN', orderIndex: 0, label: 'Criticals past their remediation window', category: 'SCA', severityFloor: 'critical', aggregate: 'COUNT_PAST_SLA' }),
    rule({ uuid: 'kev', kind: 'VULN', orderIndex: 1, label: 'Known exploited vulnerabilities, any age', flags: '["kev"]' }),
    rule({ uuid: 'eol', kind: 'EOL', orderIndex: 2, label: 'Runtimes and packages already past end of life', onBreach: 'WARN' }),
    rule({ uuid: 'goal', kind: 'GOAL', orderIndex: 3, label: 'Retire moment.js across the estate', targetPattern: 'pkg:npm/moment*', deadline: GOAL_DEADLINE, ratchet: true }),
    rule({ uuid: 'secrets', kind: 'HYGIENE', orderIndex: 4, label: 'Secrets committed to the repository', category: 'SECRETS' }),
]

/** The sentence each rule reads as in the console. */
export const RULE_SENTENCES: Record<string, string> = {
    sla: 'Breach when count past SLA at critical or above is more than 0.',
    kev: 'Breach when the count of KEV-listed findings is more than 0.',
    eol: 'Breach when count is more than 0. Warns.',
    goal: 'Count matching pkg:npm/moment* more than 0. Deadline 2026-10-07, warns until then. Ratcheted.',
    secrets: 'Breach when count in SECRETS is more than 0.',
}

const fact = (over: Partial<JailFact> & Pick<JailFact, 'kind' | 'category' | 'id' | 'n'>): JailFact => ({
    severity: null, ecosystem: null, prev: over.n, pastSla: false, oldestDays: 0, flags: [], ...over,
})

/** A sample repository's accumulated state: facts, not verdicts. */
export const simRepo = (secretsAgeDays: number): JailSampleRepo => ({
    name: 'platform/payments-api',
    overallAgeDays: 2,
    categoryAgeDays: { SECRETS: secretsAgeDays },
    facts: [
        fact({ kind: 'VULN', category: 'SCA', id: 'SCA:critical', n: 3, severity: 'critical', pastSla: true, oldestDays: 41 }),
        fact({ kind: 'VULN', category: 'SCA', id: 'SCA:high:kev', n: 2, severity: 'high', flags: ['kev', 'hasFix'], oldestDays: 12 }),
        fact({ kind: 'EOL', category: 'SCA', id: 'eol:retired', n: 1, oldestDays: 30 }),
        fact({ kind: 'GOAL', category: 'SCA', id: 'pkg:npm/moment@2.29.4', n: 4, ecosystem: 'npm' }),
        fact({ kind: 'HYGIENE', category: 'SECRETS', id: 'SECRETS:open', n: 1 }),
    ],
})

export interface SimRuleResult {
    rule: JailRule
    cell: JailCell
}

export interface JailSimResult {
    rules: SimRuleResult[]

    /** What the command exits with, after --no-fail. */
    exitCode: 0 | 1 | 3

    /** What it would have exited with without --no-fail. */
    verdictCode: 0 | 1 | 3
    verdict: 'Clear' | 'Jailed' | 'Indeterminate'

    /** The rule that supplies the headline reason: the first blocking rule in order. */
    headline: JailRule | null
    explain: string[]
}

const VERDICT: Record<0 | 1 | 3, JailSimResult['verdict']> = { 0: 'Clear', 1: 'Jailed', 3: 'Indeterminate' }

const STATUS_WORD: Record<JailCell['status'], string> = {
    clear: 'pass',
    warn: 'breach, warn',
    block: 'breach, block',
    exempt: 'exempt',
    stale: 'indeterminate',
    skipped: 'skipped',
    off: 'off',
    unpreviewed: 'not graded',
}

export const STATUS_GLYPH: Record<JailCell['status'], string> = {
    clear: '✓', warn: '!', block: '✕', exempt: '~', stale: '?', skipped: '-', off: '-', unpreviewed: '-',
}

/** One line of explanation: the observed value against the threshold, or why there is none. */
export const describeCell = (r: JailRule, cell: JailCell): string => {
    if (cell.observed === null) return cell.detail

    const base = cell.status === 'clear'
        ? `${cell.observed}, threshold > ${r.thresholdLow}`
        : `${cell.observed} > ${r.thresholdLow}`

    if (cell.status === 'exempt') return `${base}, would have breached`
    if (cell.detail.includes('before the deadline')) return `${base}, before the deadline`
    if (cell.detail.startsWith('Rose')) return `${base}, ${cell.detail.toLowerCase()}`

    return base
}

/** Run the sample through the console's own grading and describe the result. */
export const simulateJail = (settings: JailSimSettings): JailSimResult => {
    const policy: JailPolicyView = {
        enabled: true,
        enforcementMode: settings.enforcement,
        defaultStalenessDays: STALENESS_WINDOW_DAYS,
        onStale: settings.onStale,
    }

    const repo = simRepo(settings.secretsAgeDays)

    const exemptions: JailExemption[] = settings.exemptKnownExploited
        ? [{
            uuid: 'x-kev', policyUuid: 'org-default', repoName: repo.name, ruleUuid: 'kev',
            reason: 'Fix scheduled for the next release', approvedBy: 'security lead',
            createdAt: settings.now, expiresAt: settings.now + 30 * DAY, isActive: true,
        }]
        : []

    const graded = gradeRepo(repo, [...SIM_RULES], policy, exemptions, settings.now)
    const rules = SIM_RULES.map((r, i) => ({ rule: r, cell: graded.cells[i] }))
    const verdictCode = graded.exitCode
    const exitCode = settings.noFail ? 0 : verdictCode
    const headline = rules.find(r => r.cell.status === 'block')?.rule ?? null

    const explain = [
        `$ vulnesis jail${settings.noFail ? ' --no-fail' : ''}`,
        `policy: organisation default, enforcement ${settings.enforcement}, window ${STALENESS_WINDOW_DAYS}d`,
        '',
        ...rules.map(({ rule: r, cell }) =>
            `${STATUS_GLYPH[cell.status]} ${r.kind.padEnd(8)}${STATUS_WORD[cell.status].padEnd(16)}${describeCell(r, cell)}`),
        ...(settings.exemptKnownExploited ? ['  exemption: known exploited, 30 days, reason and approver on record'] : []),
        '',
        'wrote .vulnesis/jail.vex.json',
        'wrote .vulnesis/jail.sarif',
        settings.noFail && verdictCode !== 0 ? `exit 0 (would have exited ${verdictCode})` : `exit ${exitCode}`,
    ]

    return { rules, exitCode, verdictCode, verdict: VERDICT[verdictCode], headline, explain }
}
