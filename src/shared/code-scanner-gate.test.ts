import { describe, expect, it } from 'vitest'
import { evaluateGate, gateCommand, gateOutcome, HERO_FINDINGS, type GateOptions } from './code-scanner-gate'

const base: GateOptions = { severity: 'high', blockMalware: true, disableSast: false }

describe('code scanner gate', () => {
    it('matches the hero terminal: malware, secrets and two SCA findings fail at high', () => {
        const r = evaluateGate(HERO_FINDINGS, base)

        expect(r.exitCode).toBe(1)
        expect(r.reasons).toEqual([
            'malware detected',
            'secrets found',
            '2 findings exceed threshold',
            '2 SAST findings at or above high',
        ])
    })

    it('gates malware on --block-malware, not on severity', () => {
        const mal = HERO_FINDINGS[0]

        expect(gateOutcome(mal, { ...base, severity: 'low', blockMalware: false })).toBe('pass')
        expect(gateOutcome(mal, { ...base, severity: 'critical', blockMalware: true })).toBe('fail')
    })

    it('fails a finding at the threshold and passes one below it', () => {
        const medium = HERO_FINDINGS.find(f => f.id === 'CVE-2024-45296')!

        expect(gateOutcome(medium, { ...base, severity: 'medium' })).toBe('fail')
        expect(gateOutcome(medium, { ...base, severity: 'high' })).toBe('pass')
    })

    it('skips SAST and secrets rules under --disable-sast, but still gates SCA', () => {
        const r = evaluateGate(HERO_FINDINGS, { severity: 'critical', blockMalware: false, disableSast: true })
        const skipped = r.rows.filter(row => row.outcome === 'skipped').map(row => row.finding.id)

        expect(skipped).toEqual(['VNX-SEC-001', 'VNX-PY-003', 'VNX-PY-001'])
        expect(r.reasons).toEqual(['1 finding exceeds threshold'])
        expect(r.exitCode).toBe(1)
    })

    it('exits 0 when nothing breaches the gate', () => {
        const r = evaluateGate(HERO_FINDINGS.filter(f => f.severity === 'medium'), { ...base, severity: 'critical' })

        expect(r.exitCode).toBe(0)
        expect(r.reasons).toEqual([])
    })

    it('keeps VNX-PY-001 at the severity its Rego metadata declares', () => {
        expect(HERO_FINDINGS.find(f => f.id === 'VNX-PY-001')?.severity).toBe('high')
    })

    it('builds the command from the flags', () => {
        expect(gateCommand(base)).toBe('vulnesis scan --severity high --block-malware')
        expect(gateCommand({ severity: 'low', blockMalware: false, disableSast: true })).toBe('vulnesis scan --severity low --disable-sast')
    })
})
