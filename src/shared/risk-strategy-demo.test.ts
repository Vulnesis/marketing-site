import { describe, expect, it } from 'vitest'
import {
    DEMO_DEFAULT_ORDER,
    DEMO_FINDINGS,
    DEMO_RULES,
    THREE_WAY,
    THREE_WAY_TRACED,
    firstMatchCounts,
    moveRule,
    rankFindings,
} from '@/shared/risk-strategy-demo'

const rank = (order: readonly string[] = DEMO_DEFAULT_ORDER, off: string[] = []) =>
    rankFindings(DEMO_FINDINGS, DEMO_RULES, { order: [...order], off: new Set(off) })

const ids = (order?: readonly string[], off?: string[]): string[] => rank(order, off).map(r => r.finding.id)

describe('rankFindings: first match wins', () => {
    it('puts the malicious package first under the sample strategy, though vendor CVSS puts it last', () => {
        const ranked = rank()

        expect(ranked[0].finding.id).toBe(THREE_WAY_TRACED)
        expect(ranked[0].tier).toBe(0)
        expect(ranked[0].moved).toBe(9)
    })

    it('a finding takes the tier of the FIRST rule it matches, not the best one', () => {
        // CVE-2026-39365 matches KEV (1), CVSS >= 9 (2), EPSS (3) and CVSS >= 7 (4).
        const kev = rank().find(r => r.finding.id === 'CVE-2026-39365')

        expect(kev?.tier).toBe(1)
        expect(kev?.rule?.id).toBe('kev')
    })

    it('moving a rule above another changes which one decides', () => {
        const order = moveRule(DEMO_DEFAULT_ORDER, 1, 1) // kev below cvss9
        const kev = rank(order).find(r => r.finding.id === 'CVE-2026-39365')

        expect(kev?.rule?.id).toBe('cvss9')
    })

    it('a switched-off rule is skipped, not treated as a match', () => {
        const ranked = rank(DEMO_DEFAULT_ORDER, ['malware'])
        const mal = ranked.find(r => r.finding.id === THREE_WAY_TRACED)

        expect(mal?.tier).toBeNull()
        expect(ranked[ranked.length - 1].finding.id === THREE_WAY_TRACED || mal?.rule === null).toBe(true)
    })

    it('an absent EPSS never reads as zero, so it cannot match an EPSS rule', () => {
        const noEpss = rank(['epss']).find(r => r.finding.id === 'GHSA-qx2v-qp2m-jg93')

        expect(noEpss?.tier).toBeNull()
    })

    it('"All remaining" is always last, ordered oldest first', () => {
        const ranked = rank(['malware'])
        const rest = ranked.filter(r => r.tier === null)

        expect(ranked.slice(-rest.length)).toEqual(rest)

        const ages = rest.map(r => r.finding.ageDays)

        expect([...ages].sort((a, b) => b - a)).toEqual(ages)
    })

    it('inside a tier the vendor order holds', () => {
        const tier2 = rank().filter(r => r.tier === 2).map(r => r.finding.vendorRank)

        expect([...tier2].sort((a, b) => a - b)).toEqual(tier2)
    })

    it('traceability catches the unscored SAST finding that no score rule can', () => {
        const sast = rank().find(r => r.finding.id === 'VNX-1048')

        expect(sast?.rule?.id).toBe('trace')
        expect(rank(DEMO_DEFAULT_ORDER, ['trace']).find(r => r.finding.id === 'VNX-1048')?.tier).toBeNull()
    })

    it('every finding is placed exactly once', () => {
        expect(new Set(ids()).size).toBe(DEMO_FINDINGS.length)
    })
})

describe('firstMatchCounts', () => {
    it('counts each finding against the one rule that caught it', () => {
        const counts = firstMatchCounts(rank())
        const total = Object.values(counts).reduce((a, b) => a + b, 0)
        const remaining = rank().filter(r => r.tier === null).length

        expect(total + remaining).toBe(DEMO_FINDINGS.length)
        expect(counts.malware).toBe(1)
    })
})

describe('moveRule', () => {
    it('swaps neighbours and ignores moves off either end', () => {
        expect(moveRule(['a', 'b', 'c'], 0, 1)).toEqual(['b', 'a', 'c'])
        expect(moveRule(['a', 'b', 'c'], 0, -1)).toEqual(['a', 'b', 'c'])
        expect(moveRule(['a', 'b', 'c'], 2, 1)).toEqual(['a', 'b', 'c'])
    })
})

describe('THREE_WAY', () => {
    it('ranks the same ten findings in every column', () => {
        const set = (rows: readonly { id: string }[]) => [...rows.map(r => r.id)].sort()

        expect(set(THREE_WAY.epss)).toEqual(set(THREE_WAY.cvss))
        expect(set(THREE_WAY.strategy)).toEqual(set(THREE_WAY.cvss))
        expect(set(DEMO_FINDINGS)).toEqual(set(THREE_WAY.cvss))
    })

    it('traces the malicious package from last by CVSS to first by strategy', () => {
        expect(THREE_WAY.cvss.findIndex(r => r.id === THREE_WAY_TRACED)).toBe(9)
        expect(THREE_WAY.strategy.findIndex(r => r.id === THREE_WAY_TRACED)).toBe(0)
    })
})
