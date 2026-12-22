// Geometry for the SVG chart primitives in src/components/dashboard/charts and
// the findings workbench. Pure functions of their inputs, so the drawing is
// tested here and the components only bind the numbers to <path> and <rect>.
//
// Every function takes the drawing area's width and height in viewBox units
// and returns coordinates inside it. Nothing here knows about colour or theme.

export type SeriesPair = [number, number]

export interface WeekPoint {
    week: string
    count: number
}

export interface WeekBar {
    x: number
    y: number
    w: number
    h: number
    week: string
    count: number
}

export interface DonutSegment {
    path: string
    value: number
    fraction: number
    index: number
}

export interface ScatterDot {
    cx: number
    cy: number
    series: number
    index: number
    x: number
    y: number
}

export interface SeriesPath {
    line: string
    area: string
}

const round = (n: number): number => Math.round(n * 100) / 100

/**
 * The smallest "nice" number at or above `n`: 1, 2 or 5 times a power of ten.
 * An axis that tops out at 37 reads worse than one that tops out at 50, and a
 * zero or negative maximum still needs a non-zero scale to draw on.
 */
export const niceMax = (n: number): number => {
    if (!Number.isFinite(n) || n <= 0) return 1

    const power = 10 ** Math.floor(Math.log10(n))

    for (const step of [1, 2, 5, 10]) {
        if (step * power >= n) return step * power
    }

    return 10 * power
}

/** Evenly spaced tick values from 0 to `max` inclusive. */
export const linearTicks = (max: number, count = 4): number[] => {
    const top = niceMax(max)
    const out: number[] = []

    for (let i = 0; i <= count; i++) out.push(round((top / count) * i))

    return out
}

/**
 * One bar per week, oldest on the left. Bars share the width evenly with a gap
 * between them; a week with no findings still gets a 1 unit stub so the reader
 * can see the week exists and can still pick it.
 */
export const weekBars = (points: WeekPoint[], width: number, height: number, gap = 2): { bars: WeekBar[]; max: number } => {
    const sorted = [...points]
        .filter(p => typeof p.week === 'string' && p.week.length >= 10)
        .sort((a, b) => a.week.localeCompare(b.week))

    if (!sorted.length) return { bars: [], max: 0 }

    const max = Math.max(...sorted.map(p => Number(p.count) || 0))
    const top = niceMax(max)
    const slot = width / sorted.length
    const w = Math.max(1, slot - gap)

    const bars = sorted.map((p, i) => {
        const count = Number(p.count) || 0
        const h = count > 0 ? Math.max(2, (count / top) * height) : 1

        return { x: round(i * slot), y: round(height - h), w: round(w), h: round(h), week: p.week.slice(0, 10), count }
    })

    return { bars, max }
}

export type StackBand = 'critical' | 'high' | 'medium' | 'low' | 'unknown'

/** Bottom to top: the worst band sits on the baseline, so its height is comparable week to week. */
export const STACK_ORDER: readonly StackBand[] = ['critical', 'high', 'medium', 'low', 'unknown']

export interface StackedWeekPoint extends WeekPoint {
    critical: number
    high: number
    medium: number
    low: number
    unknown: number
}

export interface StackSegment {
    band: StackBand
    y: number
    h: number
    count: number
}

export interface StackedWeekBar extends WeekBar {
    segments: StackSegment[]
}

/**
 * `weekBars` with each bar cut into severity bands. The bar's height is the
 * week's total, as in the plain chart; each band's height is its share of that
 * total, so the bands always add up to the bar. A band with no findings gets no
 * segment at all, and a band that is present is at least one unit tall so a
 * single finding in a busy week is still visible.
 */
export const stackedWeekBars = (points: StackedWeekPoint[], width: number, height: number, gap = 2): { bars: StackedWeekBar[]; max: number } => {
    const { bars, max } = weekBars(points, width, height, gap)
    const byWeek = new Map(points.map(p => [p.week.slice(0, 10), p]))

    const stacked = bars.map(bar => {
        const point = byWeek.get(bar.week)
        const segments: StackSegment[] = []

        if (point && bar.count > 0) {
            const bands = STACK_ORDER.filter(b => (Number(point[b]) || 0) > 0)
            const min = 1
            const room = Math.max(0, bar.h - bands.length * min)
            let cursor = bar.y + bar.h

            for (const band of bands) {
                const count = Number(point[band]) || 0
                const h = round(min + (count / bar.count) * room)

                cursor -= h
                segments.push({ band, y: round(cursor), h, count })
            }
        }

        return { ...bar, segments }
    })

    return { bars: stacked, max }
}

/** Line and filled-area paths for one series of values spread evenly across the width. */
export const sparkPath = (values: number[], width: number, height: number): SeriesPath => {
    if (!values.length) return { line: '', area: '' }

    const top = niceMax(Math.max(...values))
    const step = values.length > 1 ? width / (values.length - 1) : 0
    const pts = values.map((v, i) => [round(i * step), round(height - ((Number(v) || 0) / top) * height)])
    const line = pts.map(([x, y], i) => `${i ? 'L' : 'M'} ${x} ${y}`).join(' ')
    const last = pts[pts.length - 1]

    return { line, area: `${line} L ${last[0]} ${height} L 0 ${height} Z` }
}

/**
 * Paths for several time series that share one time axis and one value axis.
 * Stacked series add onto the ones before them, so the topmost line is the
 * total. Pairs are [timestampMillis, value], the shape the API emits.
 */
export const seriesPaths = (series: SeriesPair[][], width: number, height: number, stacked = false): { paths: SeriesPath[]; max: number; minTs: number; maxTs: number } => {
    const all = series.flat().filter(([ts]) => Number.isFinite(ts))

    if (!all.length) return { paths: series.map(() => ({ line: '', area: '' })), max: 0, minTs: 0, maxTs: 0 }

    const minTs = Math.min(...all.map(([ts]) => ts))
    const maxTs = Math.max(...all.map(([ts]) => ts))
    const span = maxTs - minTs || 1

    const sortedSeries = series.map(s => [...s].filter(([ts]) => Number.isFinite(ts)).sort((a, b) => a[0] - b[0]))

    // Stacking needs one value per timestamp per series; a missing point counts as 0.
    const stamps = [...new Set(all.map(([ts]) => ts))].sort((a, b) => a - b)
    const valueAt = (s: SeriesPair[], ts: number): number => Number(s.find(p => p[0] === ts)?.[1] ?? 0)

    const layers: SeriesPair[][] = stacked
        ? sortedSeries.map((_, si) => stamps.map(ts => [ts, sortedSeries.slice(0, si + 1).reduce((sum, s) => sum + valueAt(s, ts), 0)] as SeriesPair))
        : sortedSeries

    const max = Math.max(1, ...layers.flat().map(([, v]) => Number(v) || 0))
    const top = niceMax(max)
    const x = (ts: number): number => round(((ts - minTs) / span) * width)
    const y = (v: number): number => round(height - (v / top) * height)

    const paths = layers.map((layer, li) => {
        if (!layer.length) return { line: '', area: '' }

        const line = layer.map(([ts, v], i) => `${i ? 'L' : 'M'} ${x(ts)} ${y(Number(v) || 0)}`).join(' ')

        if (!stacked || li === 0) {
            return { line, area: `${line} L ${x(layer[layer.length - 1][0])} ${height} L ${x(layer[0][0])} ${height} Z` }
        }

        const below = layers[li - 1]
        const back = [...below].reverse().map(([ts, v]) => `L ${x(ts)} ${y(Number(v) || 0)}`).join(' ')

        return { line, area: `${line} ${back} Z` }
    })

    return { paths, max, minTs, maxTs }
}

const polar = (cx: number, cy: number, r: number, angle: number): [number, number] =>
    [round(cx + r * Math.cos(angle)), round(cy + r * Math.sin(angle))]

/**
 * Ring segments for a donut, clockwise from 12 o'clock. A single non-zero value
 * is drawn as two half arcs, because an SVG arc whose start and end coincide
 * draws nothing.
 */
export const donutSegments = (values: number[], cx: number, cy: number, r: number, inner: number): DonutSegment[] => {
    const total = values.reduce((sum, v) => sum + Math.max(0, Number(v) || 0), 0)

    if (total <= 0) return []

    let angle = -Math.PI / 2
    const out: DonutSegment[] = []

    values.forEach((raw, index) => {
        const value = Math.max(0, Number(raw) || 0)

        if (value === 0) return

        const fraction = value / total
        const sweep = Math.min(fraction * Math.PI * 2, Math.PI * 2 - 0.0001)
        const end = angle + sweep
        const large = sweep > Math.PI ? 1 : 0
        const [x1, y1] = polar(cx, cy, r, angle)
        const [x2, y2] = polar(cx, cy, r, end)
        const [x3, y3] = polar(cx, cy, inner, end)
        const [x4, y4] = polar(cx, cy, inner, angle)

        out.push({
            path: `M ${x1} ${y1} A ${r} ${r} 0 ${large} 1 ${x2} ${y2} L ${x3} ${y3} A ${inner} ${inner} 0 ${large} 0 ${x4} ${y4} Z`,
            value,
            fraction,
            index,
        })
        angle = end
    })

    return out
}

/**
 * A gauge arc over the top half of a circle, from 9 o'clock towards 3 o'clock,
 * covering `fraction` of the half. Clamped to [0, 1]; 0 draws nothing.
 */
export const gaugeArc = (cx: number, cy: number, r: number, fraction: number): string => {
    const f = Math.min(1, Math.max(0, Number.isFinite(fraction) ? fraction : 0))

    if (f === 0) return ''

    const start = polar(cx, cy, r, Math.PI)
    const end = polar(cx, cy, r, Math.PI + Math.PI * f)

    return `M ${start[0]} ${start[1]} A ${r} ${r} 0 0 1 ${end[0]} ${end[1]}`
}

/** Bar lengths as fractions of the longest, for "top N" bars drawn in SVG. */
export const barFractions = (values: number[]): number[] => {
    const top = Math.max(0, ...values.map(v => Number(v) || 0))

    return values.map(v => (top > 0 ? round((Math.max(0, Number(v) || 0) / top) * 100) / 100 : 0))
}

/** Dot positions for scatter series on fixed or derived axes. */
export const scatterLayout = (
    series: { data: { x: number; y: number }[] }[],
    width: number,
    height: number,
    xMax?: number,
    yMax?: number,
): { dots: ScatterDot[]; xTop: number; yTop: number } => {
    const xs = series.flatMap(s => s.data.map(d => d.x))
    const ys = series.flatMap(s => s.data.map(d => d.y))
    const xTop = xMax ?? niceMax(Math.max(0, ...xs))
    const yTop = yMax ?? niceMax(Math.max(0, ...ys))

    const dots = series.flatMap((s, si) => s.data
        .filter(d => Number.isFinite(d.x) && Number.isFinite(d.y))
        .map((d, index) => ({
            cx: round(Math.min(1, Math.max(0, d.x / xTop)) * width),
            cy: round(height - Math.min(1, Math.max(0, d.y / yTop)) * height),
            series: si,
            index,
            x: d.x,
            y: d.y,
        })))

    return { dots, xTop, yTop }
}
