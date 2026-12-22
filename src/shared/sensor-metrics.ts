// Sensor performance: what a sensor reports about itself on each heartbeat
// (CPU, memory, uptime, its passes) and the history of those reports. Shown
// in the fleet lens of /resolve/sensor and the Devices lens of
// /resolve/sensor-provisioning through SensorPerformance.vue. Pure, so both
// pages and the test share one definition. API: vdb-site
// docs/runtime-sensor-api.md (metrics) and docs/sensor-provisioning-api.md.

type Json = string | number | boolean | null | Json[] | { [k: string]: Json }

export interface PassStat {
    lastAt: number
    durationMs: number
    ok: boolean
    error: string
    runs: number
    failures: number
}

export interface SensorMetrics {

    /** The last interval's CPU, as a percentage of one core; null when the sensor has not sent it. */
    cpuPct: number | null
    rssBytes: number
    heapBytes: number
    uptimeSec: number
    cpuSec: number
    goroutines: number
    passes: Record<string, PassStat>
}

export interface MetricPoint {
    at: number

    /** Null on the first heartbeat after a restart, where there is no interval to measure. */
    cpuPct: number | null
    rssBytes: number
    heapBytes: number
    goroutines: number
    uptimeSec: number
    passes: Record<string, { durationMs: number, ok: boolean }>
}

export interface MetricsHistory {
    points: MetricPoint[]
    serverTime: number
}

// ── ranges ──────────────────────────────────────────────────────────────────

export type MetricsRange = '1h' | '24h' | '7d' | '14d'

const HOUR = 3_600_000

export const METRICS_RANGES: readonly { value: MetricsRange, label: string, ms: number, words: string }[] = [
    { value: '1h', label: '1h', ms: HOUR, words: 'the last hour' },
    { value: '24h', label: '24h', ms: 24 * HOUR, words: 'the last 24 hours' },
    { value: '7d', label: '7d', ms: 7 * 24 * HOUR, words: 'the last 7 days' },
    { value: '14d', label: '14d', ms: 14 * 24 * HOUR, words: 'the last 14 days' },
]

export const DEFAULT_RANGE: MetricsRange = '24h'

const rangeOf = (r: MetricsRange): (typeof METRICS_RANGES)[number] => METRICS_RANGES.find(x => x.value === r) ?? METRICS_RANGES[1]!

/** The since and until a history request sends, in unix milliseconds. */
export const rangeWindow = (r: MetricsRange, now: number): { since: number, until: number } => ({ since: now - rangeOf(r).ms, until: now })

export const rangeWords = (r: MetricsRange): string => rangeOf(r).words

// ── words ───────────────────────────────────────────────────────────────────

const MB = 1024 * 1024

export const toMb = (bytes: number): number => Math.round((bytes / MB) * 10) / 10

export const fmtMb = (bytes: number): string => `${toMb(bytes).toLocaleString('en-US')} MB`

export const fmtPct = (pct: number): string => `${(Math.round(pct * 10) / 10).toLocaleString('en-US')}%`

/** "3d 4h", "2h 5m", "45s". */
export const fmtUptime = (sec: number): string => {
    const s = Math.max(0, Math.floor(sec))
    const d = Math.floor(s / 86400)
    const h = Math.floor((s % 86400) / 3600)
    const m = Math.floor((s % 3600) / 60)

    if (d > 0) return `${d}d ${h}h`
    if (h > 0) return `${h}h ${m}m`
    if (m > 0) return `${m}m ${s % 60}s`

    return `${s}s`
}

/** "850 ms", "4.2 s", "3m 10s". */
export const fmtDuration = (ms: number): string => {
    if (ms < 1000) return `${Math.round(ms)} ms`
    if (ms < 60_000) return `${(Math.round(ms / 100) / 10).toLocaleString('en-US')} s`

    return fmtUptime(ms / 1000)
}

/** The pass whose duration the tiles show as "last inventory". */
export const INVENTORY_PASS = 'inventory'

export interface StatTile {
    key: string
    label: string
    value: string
    sub: string
}

/** The tiles above the charts, from the latest heartbeat. A figure not sent reads "Not reported", never zero. */
export const statTiles = (m: SensorMetrics): StatTile[] => {
    const inventory = m.passes[INVENTORY_PASS]

    return [
        { key: 'cpu', label: 'CPU', value: m.cpuPct === null ? 'Not reported' : fmtPct(m.cpuPct), sub: m.cpuPct === null ? 'No interval measured since the last start' : 'of one core, last interval' },
        { key: 'memory', label: 'Memory', value: fmtMb(m.rssBytes), sub: 'resident' },
        { key: 'heap', label: 'Heap', value: fmtMb(m.heapBytes), sub: `${m.goroutines.toLocaleString('en-US')} goroutines` },
        { key: 'uptime', label: 'Uptime', value: fmtUptime(m.uptimeSec), sub: `${fmtDuration(m.cpuSec * 1000)} of CPU since start` },
        {
            key: 'inventory',
            label: 'Last inventory',
            value: inventory ? fmtDuration(inventory.durationMs) : 'Not run yet',
            sub: inventory ? (inventory.ok ? `${inventory.runs.toLocaleString('en-US')} runs` : 'Failed') : '',
        },
    ]
}

export interface FailingPass {
    name: string
    error: string
    failures: number
    runs: number
}

/** Passes whose last run failed, worst first. */
export const failingPasses = (m: SensorMetrics): FailingPass[] =>
    Object.entries(m.passes)
        .filter(([, p]) => !p.ok)
        .map(([name, p]) => ({ name, error: p.error || 'No error text was sent', failures: p.failures, runs: p.runs }))
        .sort((a, b) => b.failures - a.failures || a.name.localeCompare(b.name))

export const failingText = (f: FailingPass): string =>
    `${f.name} failed: ${f.error} (${f.failures.toLocaleString('en-US')} of ${f.runs.toLocaleString('en-US')} runs)`

// ── series ──────────────────────────────────────────────────────────────────

export interface XY {
    x: number
    y: number | null
}

const byTime = (points: readonly MetricPoint[]): MetricPoint[] => [...points].sort((a, b) => a.at - b.at)

/** A restart: CPU is null, or uptime went backwards. */
export const isRestart = (p: MetricPoint, prev: MetricPoint | undefined): boolean =>
    p.cpuPct === null || (prev !== undefined && p.uptimeSec < prev.uptimeSec)

/** CPU per point; a null at a restart breaks the line. */
export const cpuSeries = (points: readonly MetricPoint[]): XY[] => byTime(points).map(p => ({ x: p.at, y: p.cpuPct }))

/**
 * Memory and heap in MB. Their values at a restart are real, so the gap is a
 * null placed a millisecond before the restart point rather than in its place.
 */
export const memorySeries = (points: readonly MetricPoint[]): { rss: XY[], heap: XY[] } => {
    const rss: XY[] = []
    const heap: XY[] = []
    const sorted = byTime(points)

    sorted.forEach((p, i) => {
        if (i > 0 && isRestart(p, sorted[i - 1])) {
            rss.push({ x: p.at - 1, y: null })
            heap.push({ x: p.at - 1, y: null })
        }
        rss.push({ x: p.at, y: toMb(p.rssBytes) })
        heap.push({ x: p.at, y: toMb(p.heapBytes) })
    })

    return { rss, heap }
}

export const restartCount = (points: readonly MetricPoint[]): number => {
    const sorted = byTime(points)

    return sorted.filter((p, i) => i > 0 && isRestart(p, sorted[i - 1])).length
}

export interface PassHistoryRow {
    name: string
    runs: number
    lastMs: number
    avgMs: number
    maxMs: number
    failures: number
}

/** Per pass over the window: how often it ran, its last, average and longest duration, and how often it failed. */
export const passHistory = (points: readonly MetricPoint[]): PassHistoryRow[] => {
    const acc = new Map<string, { durations: number[], failures: number }>()

    for (const p of byTime(points)) {
        for (const [name, pass] of Object.entries(p.passes)) {
            const row = acc.get(name) ?? { durations: [], failures: 0 }

            row.durations.push(pass.durationMs)
            if (!pass.ok) row.failures += 1
            acc.set(name, row)
        }
    }

    return [...acc.entries()]
        .map(([name, r]) => ({
            name,
            runs: r.durations.length,
            lastMs: r.durations.at(-1) ?? 0,
            avgMs: r.durations.reduce((s, d) => s + d, 0) / Math.max(1, r.durations.length),
            maxMs: Math.max(0, ...r.durations),
            failures: r.failures,
        }))
        .sort((a, b) => b.maxMs - a.maxMs || a.name.localeCompare(b.name))
}

/** A bar's share of the longest pass, 0 to 100, for the pass duration bars. */
export const barShare = (ms: number, rows: readonly PassHistoryRow[]): number => {
    const top = Math.max(0, ...rows.map(r => r.maxMs))

    return top > 0 ? Math.round((ms / top) * 100) : 0
}

const peak = (xs: readonly XY[]): number | null => {
    const ys = xs.map(p => p.y).filter((y): y is number => y !== null)

    return ys.length ? Math.max(...ys) : null
}

const last = (xs: readonly XY[]): number | null => [...xs].reverse().find(p => p.y !== null)?.y ?? null

/** The chart's accessible name: its latest value and its peak over the window. */
export const cpuSummary = (points: readonly MetricPoint[], r: MetricsRange): string => {
    const s = cpuSeries(points)
    const now = last(s)
    const top = peak(s)

    if (now === null || top === null) return `CPU over ${rangeWords(r)}: no reading yet.`

    return `CPU over ${rangeWords(r)}, as a percentage of one core: latest ${fmtPct(now)}, peak ${fmtPct(top)}.`
}

export const memorySummary = (points: readonly MetricPoint[], r: MetricsRange): string => {
    const { rss, heap } = memorySeries(points)
    const now = last(rss)

    if (now === null) return `Memory over ${rangeWords(r)}: no reading yet.`

    return `Memory over ${rangeWords(r)} in MB: latest ${now} resident and ${last(heap) ?? 0} heap, peak ${peak(rss)} resident.`
}

/** At most `max` points, evenly picked and always keeping the newest, for the table behind a chart. */
export const tableRows = (points: readonly MetricPoint[], max = 24): MetricPoint[] => {
    const sorted = byTime(points)

    if (sorted.length <= max) return sorted
    const step = (sorted.length - 1) / (max - 1)

    return Array.from({ length: max }, (_, i) => sorted[Math.round(i * step)]!)
}

// ── parsing ─────────────────────────────────────────────────────────────────

const num = (v: Json | undefined): number => (typeof v === 'number' && Number.isFinite(v) ? v : 0)
const str = (v: Json | undefined): string => (typeof v === 'string' ? v : '')
const obj = (v: Json | undefined): Record<string, Json> =>
    (v !== null && v !== undefined && typeof v === 'object' && !Array.isArray(v) ? v : {})
const nullableNum = (v: Json | undefined): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null)
const isObj = (v: Json | undefined): boolean => v !== null && v !== undefined && typeof v === 'object' && !Array.isArray(v)

const parsePasses = (raw: Json | undefined): Record<string, PassStat> =>
    Object.fromEntries(Object.entries(obj(raw)).map(([name, v]) => {
        const p = obj(v)

        return [name, { lastAt: num(p.lastAt), durationMs: num(p.durationMs), ok: p.ok !== false, error: str(p.error), runs: num(p.runs), failures: num(p.failures) }]
    }))

/** A row's `metrics`, or null when the site sent none (an older sensor or site). */
export const parseMetrics = (raw: Json | undefined): SensorMetrics | null => {
    if (!isObj(raw)) return null
    const m = obj(raw)

    return {
        cpuPct: nullableNum(m.cpuPct),
        rssBytes: num(m.rssBytes),
        heapBytes: num(m.heapBytes),
        uptimeSec: num(m.uptimeSec),
        cpuSec: num(m.cpuSec),
        goroutines: num(m.goroutines),
        passes: parsePasses(m.passes),
    }
}

export const parseMetricsHistory = (body: Json | null | undefined): MetricsHistory => {
    const b = obj(body ?? null)
    const points = Array.isArray(b.points) ? b.points : []

    return {
        serverTime: num(b.serverTime),
        points: points.map(obj).filter(p => num(p.at) > 0).map(p => ({
            at: num(p.at),
            cpuPct: nullableNum(p.cpuPct),
            rssBytes: num(p.rssBytes),
            heapBytes: num(p.heapBytes),
            goroutines: num(p.goroutines),
            uptimeSec: num(p.uptimeSec),
            passes: Object.fromEntries(Object.entries(obj(p.passes)).map(([name, v]) => {
                const x = obj(v)

                return [name, { durationMs: num(x.durationMs), ok: x.ok !== false }]
            })),
        })),
    }
}
