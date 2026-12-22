import { describe, expect, it } from 'vitest'
import { RISK_SIGNALS, RISK_SIGNAL_KINDS } from '@/shared/risk-signals'

describe('RISK_SIGNALS', () => {
    it('gives every signal a kind the explorer groups by', () => {
        expect(RISK_SIGNALS.every(s => RISK_SIGNAL_KINDS.includes(s.kind))).toBe(true)
    })

    it('has exactly one catch-all, and it is the last signal', () => {
        const catchAll = RISK_SIGNALS.filter(s => s.kind === 'Catch all')

        expect(catchAll).toHaveLength(1)
        expect(RISK_SIGNALS[RISK_SIGNALS.length - 1].key).toBe('remaining')
    })

    it('names four KEV catalogues as separate sources', () => {
        expect(RISK_SIGNALS.find(s => s.key === 'kev')?.sources).toEqual(['CISA KEV', 'ENISA EU KEV', 'Vulnesis KEV', 'VulnCheck KEV'])
    })

    it('uses unique keys and no em dashes in copy', () => {
        expect(new Set(RISK_SIGNALS.map(s => s.key)).size).toBe(RISK_SIGNALS.length)
        expect(RISK_SIGNALS.some(s => /—/.test(`${s.label}${s.body}${s.sources.join('')}`))).toBe(false)
    })
})
