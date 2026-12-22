import { describe, expect, it } from 'vitest'
import {
    BEFORE_DEADLINE,
    DEFAULT_SIM_SETTINGS,
    type JailSimSettings,
    SIM_RULES,
    simulateJail,
} from '@/shared/jail-simulator'

const run = (over: Partial<JailSimSettings> = {}) => simulateJail({ ...DEFAULT_SIM_SETTINGS, ...over })

const status = (over: Partial<JailSimSettings>, uuid: string): string | undefined =>
    run(over).rules.find(r => r.rule.uuid === uuid)?.cell.status

describe('simulateJail', () => {
    it('jails the sample repository by default (exit 1), headlined by the first blocking rule', () => {
        const res = run()

        expect(res.exitCode).toBe(1)
        expect(res.verdict).toBe('Jailed')
        expect(res.headline?.uuid).toBe('sla')
    })

    it('evaluates every rule, never short-circuits', () => {
        expect(run().rules).toHaveLength(SIM_RULES.length)
        expect(run().rules.every(r => r.cell.status !== 'off')).toBe(true)
    })

    it('a breach outranks indeterminate: stale secrets plus a breach still exits 1', () => {
        const res = run({ secretsAgeDays: 9 })

        expect(status({ secretsAgeDays: 9 }, 'secrets')).toBe('stale')
        expect(res.exitCode).toBe(1)
    })

    it('stale evidence alone exits 3 when nothing else blocks', () => {
        const res = run({ secretsAgeDays: 9, enforcement: 'warn' })

        expect(res.exitCode).toBe(3)
        expect(res.verdict).toBe('Indeterminate')
    })

    it('inside the 7 day window the secrets rule is graded', () => {
        expect(status({ secretsAgeDays: 7 }, 'secrets')).toBe('block')
        expect(status({ secretsAgeDays: 8 }, 'secrets')).toBe('stale')
    })

    it('warn and grade grades old evidence; skip skips it', () => {
        expect(status({ secretsAgeDays: 12, onStale: 'warn' }, 'secrets')).toBe('block')
        expect(status({ secretsAgeDays: 12, onStale: 'pass' }, 'secrets')).toBe('skipped')
    })

    it('enforcement warn downgrades every block at once, so the run is clear', () => {
        const res = run({ enforcement: 'warn' })

        expect(res.exitCode).toBe(0)
        expect(res.rules.some(r => r.cell.status === 'block')).toBe(false)
        expect(res.rules.filter(r => r.cell.status === 'warn').length).toBeGreaterThan(0)
    })

    it('a goal warns before its deadline and blocks after it', () => {
        expect(status({ now: BEFORE_DEADLINE }, 'goal')).toBe('warn')
        expect(status({}, 'goal')).toBe('block')
    })

    it('the EOL rule set to warn never blocks', () => {
        expect(status({}, 'eol')).toBe('warn')
    })

    it('an exemption keeps the real count and says the rule would have breached', () => {
        const kev = run({ exemptKnownExploited: true }).rules.find(r => r.rule.uuid === 'kev')

        expect(kev?.cell.status).toBe('exempt')
        expect(kev?.cell.observed).toBe(2)
        expect(run({ exemptKnownExploited: true }).explain.join('\n')).toContain('would have breached')
    })

    it('--no-fail exits 0 but still reports the verdict it would have given', () => {
        const res = run({ noFail: true })

        expect(res.exitCode).toBe(0)
        expect(res.verdictCode).toBe(1)
        expect(res.explain[res.explain.length - 1]).toBe('exit 0 (would have exited 1)')
    })

    it('writes the artefacts before the exit line, on failing runs too', () => {
        const lines = run().explain
        const vex = lines.indexOf('wrote .vulnetix/jail.vex.json')

        expect(vex).toBeGreaterThan(-1)
        expect(lines.indexOf('wrote .vulnetix/jail.sarif')).toBeGreaterThan(vex)
        expect(lines[lines.length - 1]).toBe('exit 1')
    })
})
