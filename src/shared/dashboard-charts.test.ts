import { describe, expect, it } from 'vitest'
import {
    barFractions,
    donutSegments,
    gaugeArc,
    linearTicks,
    niceMax,
    scatterLayout,
    seriesPaths,
    sparkPath,
    stackedWeekBars,
    weekBars,
} from './dashboard-charts'

describe('scales', () => {
    it('rounds a maximum up to 1, 2 or 5 times a power of ten', () => {
        expect(niceMax(37)).toBe(50)
        expect(niceMax(100)).toBe(100)
        expect(niceMax(101)).toBe(200)
        expect(niceMax(0.3)).toBe(0.5)
        expect(niceMax(0)).toBe(1)
        expect(niceMax(Number.NaN)).toBe(1)
    })

    it('spaces ticks evenly up to the nice maximum', () => {
        expect(linearTicks(37, 5)).toEqual([0, 10, 20, 30, 40, 50])
    })
})

describe('weekBars', () => {
    it('orders weeks oldest first and scales to the nice maximum', () => {
        const { bars, max } = weekBars([
            { week: '2026-10-05T00:00:00Z', count: 10 },
            { week: '2026-09-28', count: 5 },
        ], 100, 50, 0)

        expect(max).toBe(10)
        expect(bars.map(b => b.week)).toEqual(['2026-09-28', '2026-10-05'])
        expect(bars[1]).toMatchObject({ x: 50, w: 50, h: 50, y: 0 })
        expect(bars[0].h).toBe(25)
    })

    it('keeps an empty week pickable with a stub bar', () => {
        const { bars } = weekBars([{ week: '2026-10-05', count: 0 }], 10, 20)

        expect(bars[0].h).toBe(1)
    })

    it('returns nothing for no data', () => {
        expect(weekBars([], 100, 50)).toEqual({ bars: [], max: 0 })
    })
})

describe('paths', () => {
    it('draws a sparkline and closes its area along the baseline', () => {
        const { line, area } = sparkPath([0, 5, 10], 100, 10)

        expect(line).toBe('M 0 10 L 50 5 L 100 0')
        expect(area).toBe('M 0 10 L 50 5 L 100 0 L 100 10 L 0 10 Z')
        expect(sparkPath([], 10, 10)).toEqual({ line: '', area: '' })
    })

    it('stacks series so the top line is the total', () => {
        const { paths, max } = seriesPaths([
            [[0, 2], [10, 2]],
            [[0, 3], [10, 8]],
        ], 100, 100, true)

        expect(max).toBe(10)
        expect(paths[1].line).toBe('M 0 50 L 100 0')
        expect(paths[1].area.endsWith('Z')).toBe(true)
    })

    it('treats a missing point as zero when stacking', () => {
        const { paths } = seriesPaths([[[0, 4]], [[10, 4]]], 100, 100, true)

        // Both stamps total 4 (4 + 0, then 0 + 4); the scale tops out at 5.
        expect(paths[1].line).toBe('M 0 20 L 100 20')
    })
})

describe('donutSegments', () => {
    it('splits the ring by share and skips zero values', () => {
        const segs = donutSegments([1, 0, 3], 50, 50, 40, 25)

        expect(segs.map(s => s.index)).toEqual([0, 2])
        expect(segs[0].fraction).toBeCloseTo(0.25)
        expect(segs[1].path.startsWith('M 50 10')).toBe(false)
    })

    it('draws a single value as a full ring rather than nothing', () => {
        const [seg] = donutSegments([7], 50, 50, 40, 25)

        expect(seg.fraction).toBe(1)
        expect(seg.path).toContain(' 1 1 ')
    })

    it('returns nothing when every value is zero', () => {
        expect(donutSegments([0, 0], 50, 50, 40, 25)).toEqual([])
    })
})

describe('gaugeArc and bars', () => {
    it('draws half a circle for a full gauge and nothing for zero', () => {
        expect(gaugeArc(50, 50, 40, 1)).toBe('M 10 50 A 40 40 0 0 1 90 50')
        expect(gaugeArc(50, 50, 40, 0)).toBe('')
        expect(gaugeArc(50, 50, 40, 2)).toBe(gaugeArc(50, 50, 40, 1))
    })

    it('measures bars against the longest', () => {
        expect(barFractions([5, 10, 0])).toEqual([0.5, 1, 0])
        expect(barFractions([0, 0])).toEqual([0, 0])
    })
})

describe('scatterLayout', () => {
    it('places dots on fixed axes and clamps outliers to the edge', () => {
        const { dots, xTop, yTop } = scatterLayout([{ data: [{ x: 10, y: 1 }, { x: 5, y: 0.5 }, { x: 20, y: 2 }] }], 100, 100, 10, 1)

        expect(xTop).toBe(10)
        expect(yTop).toBe(1)
        expect(dots[0]).toMatchObject({ cx: 100, cy: 0 })
        expect(dots[1]).toMatchObject({ cx: 50, cy: 50 })
        expect(dots[2]).toMatchObject({ cx: 100, cy: 0 })
    })
})

describe('stackedWeekBars', () => {
    const week = (over: Partial<{ week: string; count: number; critical: number; high: number; medium: number; low: number; unknown: number }>) => ({
        week: '2026-10-05', count: 0, critical: 0, high: 0, medium: 0, low: 0, unknown: 0, ...over,
    })

    it('cuts a bar into bands that add up to its height, worst on the baseline', () => {
        const { bars } = stackedWeekBars([week({ count: 10, critical: 2, high: 3, medium: 4, low: 1 })], 100, 80)
        const [bar] = bars

        expect(bar.segments.map(s => s.band)).toEqual(['critical', 'high', 'medium', 'low'])
        expect(bar.segments.reduce((sum, s) => sum + s.h, 0)).toBeCloseTo(bar.h, 1)
        expect(bar.segments[0].y + bar.segments[0].h).toBeCloseTo(80, 1)
    })

    it('keeps a single finding visible in a busy week', () => {
        const { bars } = stackedWeekBars([
            week({ week: '2026-09-28', count: 200, high: 199, low: 1 }),
            week({ count: 1, critical: 1 }),
        ], 100, 80)

        expect(bars[0].segments.find(s => s.band === 'low')?.h).toBeGreaterThanOrEqual(1)
    })

    it('draws no segment for a band with nothing in it, and none for an empty week', () => {
        const { bars } = stackedWeekBars([week({ count: 3, high: 3 }), week({ week: '2026-09-28', count: 0 })], 100, 80)

        expect(bars.find(b => b.week === '2026-10-05')?.segments.map(s => s.band)).toEqual(['high'])
        expect(bars.find(b => b.week === '2026-09-28')?.segments).toEqual([])
    })

    it('shares its geometry with the plain chart so the two line up', () => {
        const points = [week({ count: 5, high: 5 }), week({ week: '2026-09-28', count: 2, low: 2 })]
        const stacked = stackedWeekBars(points, 100, 80).bars.map(({ x, y, w, h }) => ({ x, y, w, h }))
        const plain = weekBars(points, 100, 80).bars.map(({ x, y, w, h }) => ({ x, y, w, h }))

        expect(stacked).toEqual(plain)
    })
})
