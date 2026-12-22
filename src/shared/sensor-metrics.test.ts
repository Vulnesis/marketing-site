import { describe, expect, it } from 'vitest'
import {
    barShare, cpuSeries, cpuSummary, DEFAULT_RANGE, failingPasses, failingText, fmtDuration, fmtMb, fmtPct, fmtUptime,
    isRestart, memorySeries, memorySummary, METRICS_RANGES, parseMetrics, parseMetricsHistory, passHistory, rangeWindow,
    restartCount, statTiles, tableRows,
    type MetricPoint, type SensorMetrics,
} from './sensor-metrics'

const MB = 1024 * 1024

const metrics = (over: Partial<SensorMetrics> = {}): SensorMetrics => ({
    cpuPct: 12.34,
    rssBytes: 48 * MB,
    heapBytes: 20 * MB,
    uptimeSec: 90061,
    cpuSec: 125,
    goroutines: 42,
    passes: {
        inventory: { lastAt: 1, durationMs: 4200, ok: true, error: '', runs: 12, failures: 0 },
        rules: { lastAt: 1, durationMs: 80, ok: false, error: 'feed signature did not verify', runs: 30, failures: 2 },
    },
    ...over,
})

const point = (at: number, over: Partial<MetricPoint> = {}): MetricPoint => ({
    at, cpuPct: 5, rssBytes: 40 * MB, heapBytes: 10 * MB, goroutines: 30, uptimeSec: at / 1000, passes: {}, ...over,
})

describe('ranges', () => {
    it('offers 1h, 24h, 7d and 14d, 24h by default, never beyond the 14 day maximum', () => {
        expect(METRICS_RANGES.map(r => r.value)).toEqual(['1h', '24h', '7d', '14d'])
        expect(DEFAULT_RANGE).toBe('24h')
        expect(rangeWindow('1h', 10_000_000)).toEqual({ since: 10_000_000 - 3_600_000, until: 10_000_000 })
        expect(Math.max(...METRICS_RANGES.map(r => r.ms))).toBe(14 * 24 * 3_600_000)
    })
})

describe('words', () => {
    it('formats memory, CPU, uptime and durations', () => {
        expect(fmtMb(48 * MB)).toBe('48 MB')
        expect(fmtMb(1.25 * MB)).toBe('1.3 MB')
        expect(fmtPct(12.34)).toBe('12.3%')
        expect(fmtUptime(90061)).toBe('1d 1h')
        expect(fmtUptime(3725)).toBe('1h 2m')
        expect(fmtUptime(65)).toBe('1m 5s')
        expect(fmtUptime(-3)).toBe('0s')
        expect(fmtDuration(850)).toBe('850 ms')
        expect(fmtDuration(4200)).toBe('4.2 s')
        expect(fmtDuration(190_000)).toBe('3m 10s')
    })

    it('builds the tiles from the latest heartbeat, saying what was not reported', () => {
        const tiles = Object.fromEntries(statTiles(metrics()).map(t => [t.key, t]))

        expect(tiles.cpu!.value).toBe('12.3%')
        expect(tiles.cpu!.sub).toContain('of one core')
        expect(tiles.memory!.value).toBe('48 MB')
        expect(tiles.heap!.sub).toBe('42 goroutines')
        expect(tiles.uptime!.value).toBe('1d 1h')
        expect(tiles.inventory!.value).toBe('4.2 s')

        const bare = Object.fromEntries(statTiles(metrics({ cpuPct: null, passes: {} })).map(t => [t.key, t.value]))

        expect(bare.cpu).toBe('Not reported')
        expect(bare.inventory).toBe('Not run yet')
    })

    it('names each failing pass with its error, worst first', () => {
        const failing = failingPasses(metrics())

        expect(failing.map(f => f.name)).toEqual(['rules'])
        expect(failingText(failing[0]!)).toBe('rules failed: feed signature did not verify (2 of 30 runs)')
        expect(failingPasses(metrics({ passes: { a: { lastAt: 0, durationMs: 0, ok: false, error: '', runs: 1, failures: 1 } } }))[0]!.error).toContain('No error text')
    })
})

describe('series', () => {
    const points = [point(3000, { cpuPct: null, uptimeSec: 1 }), point(1000, { cpuPct: 8 }), point(2000, { cpuPct: 9 }), point(4000, { cpuPct: 7, uptimeSec: 2 })]

    it('orders CPU by time and breaks the line at a restart', () => {
        expect(cpuSeries(points)).toEqual([{ x: 1000, y: 8 }, { x: 2000, y: 9 }, { x: 3000, y: null }, { x: 4000, y: 7 }])
    })

    it('keeps memory at a restart and puts the gap just before it', () => {
        const { rss, heap } = memorySeries(points)

        expect(rss.map(p => [p.x, p.y])).toEqual([[1000, 40], [2000, 40], [2999, null], [3000, 40], [4000, 40]])
        expect(heap.find(p => p.x === 2999)?.y).toBeNull()
    })

    it('counts a restart from a null CPU or uptime going backwards', () => {
        expect(isRestart(point(2, { uptimeSec: 1 }), point(1, { uptimeSec: 50 }))).toBe(true)
        expect(isRestart(point(2, { uptimeSec: 60 }), point(1, { uptimeSec: 50 }))).toBe(false)
        expect(restartCount(points)).toBe(1)
    })

    it('summarises pass durations over the window', () => {
        const rows = passHistory([
            point(1, { passes: { inventory: { durationMs: 4000, ok: true }, rules: { durationMs: 50, ok: true } } }),
            point(2, { passes: { inventory: { durationMs: 6000, ok: false } } }),
        ])

        expect(rows).toEqual([
            { name: 'inventory', runs: 2, lastMs: 6000, avgMs: 5000, maxMs: 6000, failures: 1 },
            { name: 'rules', runs: 1, lastMs: 50, avgMs: 50, maxMs: 50, failures: 0 },
        ])
        expect(barShare(3000, rows)).toBe(50)
        expect(barShare(1, [])).toBe(0)
    })

    it('names a chart by its latest value and peak', () => {
        expect(cpuSummary(points, '24h')).toBe('CPU over the last 24 hours, as a percentage of one core: latest 7%, peak 9%.')
        expect(cpuSummary([], '1h')).toContain('no reading yet')
        expect(memorySummary(points, '7d')).toBe('Memory over the last 7 days in MB: latest 40 resident and 10 heap, peak 40 resident.')
    })

    it('thins the table behind a chart, keeping the first and newest points', () => {
        const many = Array.from({ length: 100 }, (_, i) => point(i + 1))
        const rows = tableRows(many, 10)

        expect(rows).toHaveLength(10)
        expect(rows[0]!.at).toBe(1)
        expect(rows.at(-1)!.at).toBe(100)
        expect(tableRows(many.slice(0, 3), 10)).toHaveLength(3)
    })
})

describe('parsing', () => {
    it('reads a row\'s metrics, and null when none were sent', () => {
        const m = parseMetrics({ cpuPct: 3.5, rssBytes: 10, passes: { inventory: { durationMs: 5, ok: false, error: 'x', runs: 1, failures: 1 } } })

        expect(m).toMatchObject({ cpuPct: 3.5, rssBytes: 10, heapBytes: 0 })
        expect(m!.passes.inventory).toEqual({ lastAt: 0, durationMs: 5, ok: false, error: 'x', runs: 1, failures: 1 })
        expect(parseMetrics({ rssBytes: 1 })!.cpuPct).toBeNull()
        expect(parseMetrics(undefined)).toBeNull()
        expect(parseMetrics(null)).toBeNull()
        expect(parseMetrics([])).toBeNull()
    })

    it('reads history, keeping a null CPU and dropping points without a time', () => {
        const h = parseMetricsHistory({ serverTime: 9, points: [{ at: 5, cpuPct: null, rssBytes: 1, passes: { a: { durationMs: 2 } } }, { cpuPct: 1 }] })

        expect(h.serverTime).toBe(9)
        expect(h.points).toEqual([{ at: 5, cpuPct: null, rssBytes: 1, heapBytes: 0, goroutines: 0, uptimeSec: 0, passes: { a: { durationMs: 2, ok: true } } }])
        expect(parseMetricsHistory(null)).toEqual({ serverTime: 0, points: [] })
    })
})
