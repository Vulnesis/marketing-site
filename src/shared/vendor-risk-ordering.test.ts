import { describe, expect, it } from 'vitest'
import {
    UNRANKED_TIER,
    matchedRuleLabel,
    orderAdvisories,
    unrankedCount,
    vendorSeverityRank,
    vulnetixPriorityTier,
    type AdvisoryRisk,
    type OrderableAdvisory,
} from './vendor-risk-ordering'

interface Adv {
    id: string
    severity?: string | null
    date: number
    risk?: AdvisoryRisk
}

const get = (a: Adv): OrderableAdvisory => ({ risk: a.risk, severity: a.severity, date: a.date, id: a.id })

const adv = (id: string, risk?: AdvisoryRisk, severity?: string | null, date = 0): Adv =>
    ({ id, risk, severity, date })

describe('vulnetixPriorityTier', () => {
    it('puts malware above everything, including a perfect CVSS', () => {
        expect(vulnetixPriorityTier({ malicious: true, cvss: 1 })).toBe(0)
        expect(vulnetixPriorityTier({ cvss: 10 })).toBe(16) // "CVSS critical"
    })

    it('puts a KEV listing above a higher unlisted score', () => {
        const kev = vulnetixPriorityTier({ kevCisa: true, cvss: 4.3 })
        const scored = vulnetixPriorityTier({ cvss: 9.9 })

        expect(kev).toBeLessThan(scored)
    })

    it('ranks the KEV catalogues CISA → Vulnesis → VulnCheck', () => {
        expect(vulnetixPriorityTier({ kevCisa: true })).toBe(1)
        expect(vulnetixPriorityTier({ kevVulnetix: true })).toBe(2)
        expect(vulnetixPriorityTier({ kevVulncheck: true })).toBe(3)
    })

    it('treats a weaponized artefact as also actively exploited', () => {
        expect(vulnetixPriorityTier({ exploitMaturity: 'weaponized', exploitCount: 1 })).toBe(4)
        expect(vulnetixPriorityTier({ exploitMaturity: 'active', exploitCount: 1 })).toBe(5)
        expect(vulnetixPriorityTier({ exploitMaturity: 'poc', exploitCount: 1 })).toBe(7)
    })

    it('never lets an absent score match a "less than" rule', () => {
        // A CVE with no EPSS must not fall into "EPSS <= 49%" as if it were 0,
        // it drops to REMAINING instead, below every genuinely scored row.
        expect(vulnetixPriorityTier({})).toBe(21)
        expect(vulnetixPriorityTier({ epss: 0.1 })).toBe(20)
    })

    it('leaves an advisory with no risk block unranked', () => {
        expect(vulnetixPriorityTier(undefined)).toBe(UNRANKED_TIER)
        expect(vulnetixPriorityTier(null)).toBe(UNRANKED_TIER)
    })

    it('reports the rule that placed the advisory', () => {
        expect(matchedRuleLabel({ kevCisa: true })).toBe('CISA KEV listed')
        expect(matchedRuleLabel({ epss: 0.9 })).toBe('EPSS > 79%')
        expect(matchedRuleLabel(null)).toBeNull()
    })
})

describe('vendorSeverityRank', () => {
    it('maps MSRC and generic vocabularies onto one scale', () => {
        expect(vendorSeverityRank('Critical')).toBe(0)
        expect(vendorSeverityRank('Important')).toBe(vendorSeverityRank('High'))
        expect(vendorSeverityRank('Moderate')).toBe(vendorSeverityRank('Medium'))
        expect(vendorSeverityRank('Low')).toBe(3)
    })

    it('sorts unknown and missing ratings last, not in the middle', () => {
        expect(vendorSeverityRank(undefined)).toBe(4)
        expect(vendorSeverityRank('')).toBe(4)
        expect(vendorSeverityRank('bananas')).toBe(4)
    })

    it('reads a rating out of a longer vendor phrase', () => {
        expect(vendorSeverityRank('Critical severity')).toBe(0)
        expect(vendorSeverityRank('Important - remote code execution')).toBe(1)
    })
})

describe('orderAdvisories', () => {
    const malware = adv('a-malware', { malicious: true, cvss: 2 }, 'Low')
    const kev = adv('b-kev', { kevCisa: true, cvss: 5, epss: 0.2 }, 'Moderate')
    const critical = adv('c-critical', { cvss: 9.8, epss: 0.05 }, 'Critical')
    const noSignal = adv('d-nothing', {}, null)
    const items = [noSignal, critical, kev, malware]

    it('defaults to the Vulnesis lens', () => {
        expect(orderAdvisories(items, get).map(a => a.id))
            .toEqual(['a-malware', 'b-kev', 'c-critical', 'd-nothing'])
    })

    it('reorders under the vendor-rating lens', () => {
        expect(orderAdvisories(items, get, 'severity').map(a => a.id))
            .toEqual(['c-critical', 'b-kev', 'a-malware', 'd-nothing'])
    })

    it('reorders under the CVSS lens', () => {
        expect(orderAdvisories(items, get, 'cvss').map(a => a.id))
            .toEqual(['c-critical', 'b-kev', 'a-malware', 'd-nothing'])
    })

    it('prefers the vendor CVSS over the highest score we hold', () => {
        const vendorLow = adv('vendor-low', { vendorCvss: 3, cvss: 9.9 })
        const vendorHigh = adv('vendor-high', { vendorCvss: 8, cvss: 8 })

        expect(orderAdvisories([vendorLow, vendorHigh], get, 'cvss').map(a => a.id))
            .toEqual(['vendor-high', 'vendor-low'])
    })

    it('sinks advisories with no EPSS to the bottom of the EPSS lens', () => {
        const ranked = orderAdvisories(items, get, 'epss').map(a => a.id)

        expect(ranked.slice(0, 2)).toEqual(['b-kev', 'c-critical'])

        // malware (no EPSS) and the empty one both fall through to the tail.
        expect(ranked.slice(2).sort()).toEqual(['a-malware', 'd-nothing'])
    })

    it('is total and stable, with equal keys falling back to date then id', () => {
        const older = adv('z-older', { cvss: 7 }, 'High', 1000)
        const newer = adv('a-newer', { cvss: 7 }, 'High', 2000)
        const sameAgain = adv('a-newer-2', { cvss: 7 }, 'High', 2000)

        expect(orderAdvisories([older, sameAgain, newer], get, 'severity').map(a => a.id))
            .toEqual(['a-newer', 'a-newer-2', 'z-older'])
    })

    it('does not mutate the input array', () => {
        const original = [...items]

        orderAdvisories(items, get, 'cvss')
        expect(items).toEqual(original)
    })
})

describe('unrankedCount', () => {
    it('counts what each lens cannot place', () => {
        const items = [
            adv('has-all', { cvss: 7, epss: 0.4 }, 'High'),
            adv('no-epss', { cvss: 7 }, 'High'),
            adv('nothing', {}, null),
        ]

        expect(unrankedCount(items, get, 'epss')).toBe(2)
        expect(unrankedCount(items, get, 'cvss')).toBe(1)
        expect(unrankedCount(items, get, 'severity')).toBe(1)

        // The Vulnesis lens always places a row, the REMAINING rule catches it.
        expect(unrankedCount(items, get, 'vulnetix')).toBe(0)
    })
})
