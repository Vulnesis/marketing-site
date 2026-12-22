import { describe, expect, it } from 'vitest'
import type { JailExemption, JailRule } from '@/composables/useJail'
import {
    compare,
    globMatches,
    gradeRepo,
    gradeRule,
    gradeSampleRepos,
    JAIL_SAMPLE,
    measure,
    normalizeCategory,
    selectFacts,
    summarizeJail,
    type JailPolicyView,
} from './jail-lens'

const NOW = Date.UTC(2026, 9, 12)

const policy: JailPolicyView = { enabled: true, enforcementMode: 'enforce', defaultStalenessDays: 7, onStale: 'fail' }

const rule = (over: Partial<JailRule> = {}): JailRule => ({
    uuid: 'r1', policyUuid: 'p', kind: 'VULN', orderIndex: 0, enabled: true, label: 'No criticals past SLA',
    category: null, toolName: null, ecosystem: null, severityFloor: 'critical', flags: null, targetPattern: null,
    aggregate: 'COUNT_PAST_SLA', operator: 'GT', thresholdLow: 0, thresholdHigh: null, deadline: null, ratchet: false,
    onBreach: 'BLOCK', stalenessDays: null, onStale: null, createdAt: 0, updatedAt: 0, ...over,
})

const exemption = (over: Partial<JailExemption> = {}): JailExemption => ({
    uuid: 'x', policyUuid: 'p', repoName: 'platform/billing-service', ruleUuid: null, reason: 'waiver', approvedBy: 'a',
    createdAt: 0, expiresAt: null, isActive: true, ...over,
})

const billing = JAIL_SAMPLE[0]

describe('jail lens', () => {
    it('normalises the aliased categories', () => {
        expect(normalizeCategory('infra')).toBe('IAC')
        expect(normalizeCategory('Container')).toBe('OCI')
        expect(normalizeCategory(null)).toBeNull()
    })

    it('matches a glob where * is the only wildcard', () => {
        expect(globMatches('pkg:npm/moment*', 'pkg:npm/moment@2.29.4')).toBe(true)
        expect(globMatches('pkg:npm/moment*', 'pkg:npm/lodash@4.17.15')).toBe(false)
        expect(globMatches('pkg:npm/a.b', 'pkg:npm/aXb')).toBe(false)
    })

    it('selects by kind, severity floor and target', () => {
        expect(selectFacts(rule(), billing)).toHaveLength(1)
        expect(selectFacts(rule({ severityFloor: 'high' }), billing)).toHaveLength(2)
        expect(selectFacts(rule({ kind: 'GOAL', severityFloor: null, targetPattern: 'pkg:npm/moment*' }), billing)).toHaveLength(1)
        expect(selectFacts(rule({ kind: 'GOAL', severityFloor: null, targetPattern: 'pkg:npm/lodash*' }), billing)).toHaveLength(0)
    })

    it('measures count, count past SLA and oldest age, and leaves percent unpreviewed', () => {
        const all = selectFacts(rule({ severityFloor: null }), billing)

        expect(measure(rule({ aggregate: 'COUNT' }), all)).toBe(7)
        expect(measure(rule({ aggregate: 'COUNT_PAST_SLA' }), all)).toBe(2)
        expect(measure(rule({ aggregate: 'MAX_AGE_DAYS' }), all)).toBe(41)
        expect(measure(rule({ aggregate: 'PERCENT' }), all)).toBeNull()
    })

    it('compares with every operator, inclusive between and outside', () => {
        const r = (operator: JailRule['operator'], low: number, high: number | null = null) => ({ operator, thresholdLow: low, thresholdHigh: high })

        expect(compare(r('GT', 2), 3)).toBe(true)
        expect(compare(r('GT', 3), 3)).toBe(false)
        expect(compare(r('GTE', 3), 3)).toBe(true)
        expect(compare(r('LT', 3), 2)).toBe(true)
        expect(compare(r('LTE', 3), 3)).toBe(true)
        expect(compare(r('EQ', 3), 3)).toBe(true)
        expect(compare(r('NEQ', 3), 3)).toBe(false)
        expect(compare(r('BETWEEN', 1, 5), 5)).toBe(true)
        expect(compare(r('OUTSIDE', 1, 5), 5)).toBe(false)
        expect(compare(r('OUTSIDE', 1, 5), 6)).toBe(true)
    })

    it('blocks a breach and reports exit 1', () => {
        const result = gradeRepo(billing, [rule()], policy, [], NOW)

        expect(result.cells[0].status).toBe('block')
        expect(result.exitCode).toBe(1)
    })

    it('clears a rule that is not breached', () => {
        expect(gradeRule(rule(), JAIL_SAMPLE[3], policy, [], NOW).status).toBe('clear')
    })

    it('downgrades a breach to a warning in warn-only mode, per rule and by kill switch', () => {
        expect(gradeRule(rule({ onBreach: 'WARN' }), billing, policy, [], NOW).status).toBe('warn')
        expect(gradeRule(rule(), billing, { ...policy, enforcementMode: 'warn' }, [], NOW).status).toBe('warn')
    })

    it('reports a rule as exempt but keeps the observed value', () => {
        const cell = gradeRule(rule(), billing, policy, [exemption()], NOW)

        expect(cell.status).toBe('exempt')
        expect(cell.observed).toBe(2)
    })

    it('scopes an exemption to one rule, to its repository and to its expiry', () => {
        expect(gradeRule(rule(), billing, policy, [exemption({ ruleUuid: 'other' })], NOW).status).toBe('block')
        expect(gradeRule(rule(), billing, policy, [exemption({ repoName: 'platform/identity' })], NOW).status).toBe('block')
        expect(gradeRule(rule(), billing, policy, [exemption({ expiresAt: NOW - 1 })], NOW).status).toBe('block')
        expect(gradeRule(rule(), billing, policy, [exemption({ isActive: false })], NOW).status).toBe('block')
    })

    it('is indeterminate on stale evidence by default, and exits 3 rather than 1', () => {
        const legacy = JAIL_SAMPLE[2]
        const result = gradeRepo(legacy, [rule()], policy, [], NOW)

        expect(result.cells[0].status).toBe('stale')
        expect(result.exitCode).toBe(3)
    })

    it('lets a stale rule warn-grade, or be skipped, by posture', () => {
        const legacy = JAIL_SAMPLE[2]
        const medium = rule({ severityFloor: 'medium' })

        expect(gradeRule(medium, legacy, { ...policy, onStale: 'warn' }, [], NOW).status).toBe('block')
        expect(gradeRule(medium, legacy, { ...policy, onStale: 'pass' }, [], NOW).status).toBe('skipped')
        expect(gradeRule(medium, legacy, policy, [], NOW).status).toBe('stale')
    })

    it('uses the rule window over the policy window', () => {
        const identity = JAIL_SAMPLE[3]

        expect(gradeRule(rule({ stalenessDays: 2 }), identity, policy, [], NOW).status).toBe('stale')
        expect(gradeRule(rule({ stalenessDays: 60 }), JAIL_SAMPLE[2], policy, [], NOW).status).not.toBe('stale')
    })

    it('warns a goal until its deadline, then blocks', () => {
        const goalRule = rule({ kind: 'GOAL', severityFloor: null, aggregate: 'COUNT', targetPattern: 'pkg:npm/moment*', onBreach: 'BLOCK', deadline: NOW + 86400000 })

        expect(gradeRule(goalRule, billing, policy, [], NOW).status).toBe('warn')
        expect(gradeRule({ ...goalRule, deadline: NOW - 1 }, billing, policy, [], NOW).status).toBe('block')
    })

    it('blocks a rising ratchet even before the deadline, and not a falling one', () => {
        const goalRule = rule({ kind: 'GOAL', severityFloor: null, aggregate: 'COUNT', operator: 'GT', thresholdLow: 1000, targetPattern: 'pkg:npm/moment*', ratchet: true, deadline: NOW + 86400000 })
        const dataPipeline = JAIL_SAMPLE[4]

        expect(gradeRule(goalRule, billing, policy, [], NOW)).toMatchObject({ status: 'block', detail: 'Rose from 12 to 14' })
        expect(gradeRule(goalRule, dataPipeline, policy, [], NOW).status).toBe('clear')
    })

    it('marks every cell off when the policy is disabled, and exits 0', () => {
        const result = gradeRepo(billing, [rule()], { ...policy, enabled: false }, [], NOW)

        expect(result.cells[0].status).toBe('off')
        expect(result.exitCode).toBe(0)
    })

    it('skips a disabled rule', () => {
        expect(gradeRule(rule({ enabled: false }), billing, policy, [], NOW).status).toBe('off')
    })

    it('says so when a measure cannot be previewed', () => {
        expect(gradeRule(rule({ aggregate: 'PERCENT' }), billing, policy, [], NOW).status).toBe('unpreviewed')
    })

    it('summarises the run', () => {
        const results = gradeSampleRepos([rule()], policy, [], NOW)

        expect(summarizeJail(results)).toBe('2 of 6 fail (exit 1), 2 indeterminate (exit 3)')
        expect(summarizeJail(gradeSampleRepos([], policy, [], NOW))).toBe('All 6 repositories clear')
    })
})
