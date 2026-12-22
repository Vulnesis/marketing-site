// Strix built-in model allowance arithmetic: the cost estimate, the UTC month
// window and the token and money formatting the admin panel and the tenant
// Usage tab share.
import { describe, expect, it } from 'vitest'
import {
    clampInPct, daysUntil, estimateCost, formatTokens, formatUsd, microUsdToUsd, monthBoundsUtc, monthLabelUtc, parseTokens, pctUsed, resetDateUtc, tokensHint, usageColor,
} from './builtin-quota'

describe('estimateCost', () => {
    it('weights input and output prices by the in:out share', () => {
        // 10M tokens at 90:10, $0.10 in and $0.30 out per M: 10 * (0.9*0.10 + 0.1*0.30) = 1.20
        expect(estimateCost({ tokens: 10_000_000, inPct: 90, prices: { inPerM: 0.1, outPerM: 0.3 } })).toBeCloseTo(1.2, 10)
        expect(estimateCost({ tokens: 1_000_000, inPct: 50, prices: { inPerM: 2, outPerM: 4 } })).toBeCloseTo(3, 10)
    })

    it('moves toward the output price as the input share falls', () => {
        const prices = { inPerM: 1, outPerM: 5 }
        const low = estimateCost({ tokens: 1e6, inPct: 10, prices })
        const high = estimateCost({ tokens: 1e6, inPct: 90, prices })

        expect(low).toBeGreaterThan(high)
    })

    it('is zero for no tokens or free prices and never negative or NaN', () => {
        expect(estimateCost({ tokens: 0, inPct: 90, prices: { inPerM: 1, outPerM: 1 } })).toBe(0)
        expect(estimateCost({ tokens: 1e6, inPct: 90, prices: { inPerM: 0, outPerM: 0 } })).toBe(0)
        expect(estimateCost({ tokens: -5, inPct: 90, prices: { inPerM: 1, outPerM: 1 } })).toBe(0)
        expect(estimateCost({ tokens: Number.NaN, inPct: 90, prices: { inPerM: 1, outPerM: 1 } })).toBe(0)
        expect(estimateCost({ tokens: 1e6, inPct: 50, prices: { inPerM: -1, outPerM: Number.NaN } })).toBe(0)
    })

    it('keeps the share inside 1 to 99', () => {
        const prices = { inPerM: 1, outPerM: 3 }

        expect(estimateCost({ tokens: 1e6, inPct: 100, prices })).toBeCloseTo(estimateCost({ tokens: 1e6, inPct: 99, prices }), 10)
        expect(estimateCost({ tokens: 1e6, inPct: 0, prices })).toBeCloseTo(estimateCost({ tokens: 1e6, inPct: 1, prices }), 10)
        expect(clampInPct(Number.NaN)).toBe(90)
        expect(clampInPct(54.6)).toBe(55)
    })
})

describe('parsing and formatting', () => {
    it('reads plain numbers and K, M, B suffixes', () => {
        expect(parseTokens('250000')).toBe(250_000)
        expect(parseTokens('250,000')).toBe(250_000)
        expect(parseTokens(' 250k ')).toBe(250_000)
        expect(parseTokens('2.5M')).toBe(2_500_000)
        expect(parseTokens('1b')).toBe(1_000_000_000)
        expect(parseTokens('0')).toBe(0)
    })

    it('rejects anything else', () => {
        for (const bad of ['', 'abc', '-5', '1.2.3', '5x', 'M', '1e6']) expect(parseTokens(bad)).toBeNull()
    })

    it('prints tokens the way the budget gauge does', () => {
        expect(formatTokens(0)).toBe('0')
        expect(formatTokens(950)).toBe('950')
        expect(formatTokens(250_000)).toBe('250K')
        expect(formatTokens(2_500_000)).toBe('2.5M')
        expect(formatTokens(1_200_000_000)).toBe('1.2B')
    })

    it('prints USD with four places under a cent', () => {
        expect(formatUsd(0)).toBe('$0.00')
        expect(formatUsd(12.345)).toBe('$12.35')
        expect(formatUsd(1234.5)).toBe('$1,234.50')
        expect(formatUsd(0.0042)).toBe('$0.0042')
        expect(microUsdToUsd(1_500_000)).toBe(1.5)
    })

    it('describes an allowance', () => {
        expect(tokensHint(null)).toBe('No allowance set')
        expect(tokensHint(0)).toContain('stay off')
        expect(tokensHint(2_500_000)).toBe('2,500,000 tokens (2.5M)')
    })
})

describe('usage share', () => {
    it('is null without a positive allowance and uncapped above it', () => {
        expect(pctUsed(10, null)).toBeNull()
        expect(pctUsed(10, 0)).toBeNull()
        expect(pctUsed(250, 1000)).toBe(25)
        expect(pctUsed(1500, 1000)).toBe(150)
    })

    it('colours by how close the limit is', () => {
        expect(usageColor(null)).toBe('primary')
        expect(usageColor(79.9)).toBe('primary')
        expect(usageColor(80)).toBe('warning')
        expect(usageColor(100)).toBe('error')
    })
})

describe('UTC month', () => {
    it('bounds the calendar month in UTC, not the viewer clock', () => {
        const now = Date.UTC(2026, 9, 31, 23, 59, 59)
        const b = monthBoundsUtc(now)

        expect(b.start).toBe(Date.UTC(2026, 9, 1))
        expect(b.end).toBe(Date.UTC(2026, 10, 1))
        expect(monthBoundsUtc(b.end).start).toBe(b.end)
    })

    it('rolls December into January', () => {
        const b = monthBoundsUtc(Date.UTC(2026, 11, 15))

        expect(b.end).toBe(Date.UTC(2027, 0, 1))
    })

    it('labels the period and the reset date', () => {
        expect(monthLabelUtc(Date.UTC(2026, 9, 1))).toBe('October 2026 (UTC)')
        expect(resetDateUtc(Date.UTC(2026, 10, 1))).toBe('1 November 2026')
    })

    it('counts whole days to a reset, never negative', () => {
        const now = Date.UTC(2026, 9, 30, 12)

        expect(daysUntil(Date.UTC(2026, 10, 1), now)).toBe(2)
        expect(daysUntil(Date.UTC(2026, 9, 1), now)).toBe(0)
    })
})
