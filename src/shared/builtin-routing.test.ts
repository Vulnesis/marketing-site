import { describe, expect, it } from 'vitest'
import {
    MAX_RANKED_MODELS, addModel, costLabel, hourlyTrend, joinRanking, latencyLabel, moveModel, perfFor, perfSummary, removeModel, sameRanking, sharePct, splitRanking,
    type BuiltinModelPerf,
} from './builtin-routing'

const A = '@cf/a/one'
const B = '@cf/b/two'
const C = '@cf/c/three'

const perf = (over: Partial<BuiltinModelPerf>): BuiltinModelPerf => ({ tier: 'smart', model: A, calls: 0, ok: 0, refused: 0, p50Ms: null, p95Ms: null, tokens: 0, costMicroUsd: 0, lastAt: 0, ...over })

describe('a ranking behind a label', () => {
    it('is the first choice then its fallbacks, once each', () => {
        expect(joinRanking(A, [B, A, ' ' + C + ' ', ''])).toEqual([A, B, C])
        expect(joinRanking('', [B])).toEqual([B])
        expect(joinRanking(undefined, undefined)).toEqual([])
        expect(joinRanking(A, [B, C, '@cf/d/4', '@cf/e/5', '@cf/f/6'])).toHaveLength(MAX_RANKED_MODELS)
    })

    it('splits back into the stored pair', () => {
        expect(splitRanking([A, B, C])).toEqual({ first: A, fallbacks: [B, C] })
        expect(splitRanking([])).toEqual({ first: '', fallbacks: [] })
    })

    it('moves a model up or down, and a move to the top changes the first choice', () => {
        expect(moveModel([A, B, C], 2, 0)).toEqual([C, A, B])
        expect(moveModel([A, B, C], 0, 1)).toEqual([B, A, C])
        expect(splitRanking(moveModel([A, B], 1, 0)).first).toBe(B)
    })

    it('leaves the list alone for a move that goes nowhere', () => {
        const r = [A, B]

        expect(moveModel(r, 0, 0)).toBe(r)
        expect(moveModel(r, 0, 5)).toBe(r)
        expect(moveModel(r, -1, 0)).toBe(r)
    })

    it('adds only a Workers AI id, once, up to the limit', () => {
        expect(addModel([A], B)).toEqual([A, B])
        expect(addModel([A], A)).toEqual([A])
        expect(addModel([A], 'gpt-4')).toEqual([A])
        expect(addModel([A], '@cf/../x')).toEqual([A])
        const full = [A, B, C, '@cf/d/4', '@cf/e/5']

        expect(addModel(full, '@cf/f/6')).toBe(full)
    })

    it('removes a model and compares by order', () => {
        expect(removeModel([A, B, C], B)).toEqual([A, C])
        expect(sameRanking([A, B], [A, B])).toBe(true)
        expect(sameRanking([A, B], [B, A])).toBe(false)
    })
})

describe('how a record reads', () => {
    it('does not judge a model on a handful of calls', () => {
        expect(perfSummary(undefined)).toMatchObject({ health: 'unknown', successPct: null })
        expect(perfSummary(perf({ calls: 0 }))).toMatchObject({ health: 'unknown' })
        expect(perfSummary(perf({ calls: 4, ok: 0 }))).toMatchObject({ health: 'unknown', successPct: 0 })
    })

    it('calls 90% answered healthy, half degraded, and less refusing, in words', () => {
        expect(perfSummary(perf({ calls: 100, ok: 95 }))).toMatchObject({ health: 'healthy', label: 'Healthy, 95% answered' })
        expect(perfSummary(perf({ calls: 100, ok: 60 }))).toMatchObject({ health: 'degraded' })
        expect(perfSummary(perf({ calls: 100, ok: 20 }))).toMatchObject({ health: 'refusing', label: 'Refusing, 20% answered' })
    })

    it('finds a model under its label, and shares calls within a label', () => {
        const rows = [perf({ model: A, calls: 30 }), perf({ model: B, calls: 10 }), perf({ tier: 'fast', model: A, calls: 500 })]

        expect(perfFor(rows, 'smart', B)?.calls).toBe(10)
        expect(perfFor(rows, 'fast', B)).toBeUndefined()
        expect(sharePct(rows, rows[0]!)).toBe(75)
        expect(sharePct(rows, rows[2]!)).toBe(100)
    })

    it('formats latency and cost', () => {
        expect(latencyLabel(null)).toBe('-')
        expect(latencyLabel(450)).toBe('0.5 s')
        expect(latencyLabel(12_400)).toBe('12 s')
        expect(costLabel(0)).toBe('-')
        expect(costLabel(750)).toBe('$0.0008')
        expect(costLabel(2_500_000)).toBe('$2.50')
    })
})

describe('an hourly trend', () => {
    it('fills the hours with no calls so the line has no holes', () => {
        const H = 3_600_000
        const base = 1_792_800_000_000 - (1_792_800_000_000 % H)
        const out = hourlyTrend([{ model: A, hour: base, calls: 10, ok: 8 }, { model: A, hour: base + 3 * H, calls: 4, ok: 4 }, { model: B, hour: base + H, calls: 99, ok: 99 }], A, base, base + 3 * H)

        expect(out.map(b => b.calls)).toEqual([10, 0, 0, 4])
        expect(out.map(b => b.hour)).toEqual([base, base + H, base + 2 * H, base + 3 * H])
    })
})
