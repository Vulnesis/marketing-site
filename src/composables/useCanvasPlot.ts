// A HiDPI canvas for the console's small interactive charts (a day-by-day
// activity strip, a delivery timeline, a worker timeline).
//
// It owns the three things every such chart needs and gets wrong by hand: the
// backing store follows the element's size and the device pixel ratio, the
// colours are the --vx-* role tokens read from the element (so dark and light
// both work and a chart never carries a hex), and the chart repaints when the
// element resizes, the theme flips or the page asks. Drawing itself stays in
// the caller's function; hover state lives in the caller too.
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import type { Ref } from 'vue'
import { useDarkTheme } from '@/composables/useAgentTheme'

export interface PlotTokens {
    raised: string
    lane: string
    line: string
    lineStrong: string
    text: string
    muted: string
    accent: string
    accentWash: string
    accentFill: string
    onAccent: string
    selected: string
    onSelected: string
    ok: string
    warn: string
    warnFg: string
    warnWash: string
    danger: string
    dangerFg: string
    sans: string
    mono: string
}

export interface PlotSize {
    w: number
    h: number
}

export interface PlotPoint {
    x: number
    y: number
}

export interface PlotBox {
    x: number
    y: number
}

export type PlotDraw = (ctx: CanvasRenderingContext2D, size: PlotSize, tokens: PlotTokens) => void

// Only used when a token is not defined (no stylesheet: a test, SSR). A mid grey
// is theme-independent on purpose: it reads on both the light and dark ground.
const FALLBACK = 'rgb(136, 136, 136)'

export type ThemeName = 'light' | 'dark'

const VAR_REF = /var\(\s*(--[\w-]+)\s*(?:,[^()]*)?\)/g

/**
 * Plain colour strings for CSS colours that name tokens (`var(--vx-sev-high)`,
 * `rgb(var(--v-theme-error))`, `rgba(var(--v-theme-on-surface), 0.6)`), for the
 * consumers that cannot take a `var()`: canvas, ApexCharts, Mermaid.
 *
 * The tokens are read off a hidden probe that carries the theme's class
 * (`v-theme--light` / `v-theme--dark`, where _kit.scss and Vuetify define them),
 * so the answer is right for the theme asked for even mid-switch, before the
 * application element has re-rendered with its new class. A colour with no
 * `var()` passes through unchanged. Without a DOM, or for a token the page does
 * not define, the entry gets `fallback` (one string, or one per key).
 */
export const resolveThemeColours = <K extends string>(
    colours: Readonly<Record<K, string>>,
    theme?: ThemeName,
    fallback: string | Readonly<Record<K, string>> = FALLBACK,
): Record<K, string> => {
    const fall = (k: K): string => (typeof fallback === `string` ? fallback : fallback[k])
    const out = {} as Record<K, string>
    const keys = Object.keys(colours) as K[]

    if (typeof document === `undefined` || !document.body || typeof getComputedStyle !== `function`) {
        keys.forEach(k => { out[k] = colours[k].includes(`var(`) ? fall(k) : colours[k] })

        return out
    }

    const name = theme ?? (document.querySelector(`.v-application.v-theme--dark`) ? `dark` : `light`)
    const probe = document.createElement(`div`)

    probe.className = `v-theme--${name}`
    probe.hidden = true
    document.body.appendChild(probe)

    const cs = getComputedStyle(probe)

    keys.forEach(k => {
        let missing = false
        const value = colours[k].replace(VAR_REF, (_, token: string) => {
            const v = cs.getPropertyValue(token).trim()

            if (!v) missing = true

            return v
        })

        out[k] = missing ? fall(k) : value
    })
    probe.remove()

    return out
}

export interface ThemeColourCache {

    /** `colour` as a plain colour string; one without a `var()` is returned as is. */
    get: (colour: string) => string

    /** Forget every answer; call it when the theme flips. */
    reset: () => void
}

/**
 * One colour at a time, remembered, for a canvas that paints colours it is
 * handed (props, data) rather than a fixed set: resolving per frame would add
 * and remove a probe for every mark.
 */
export const themeColourCache = (theme?: () => ThemeName | undefined): ThemeColourCache => {
    const seen = new Map<string, string>()

    return {
        get: (colour: string): string => {
            if (!colour.includes(`var(`)) return colour

            let hit = seen.get(colour)

            if (hit === undefined) {
                hit = resolveThemeColours({ c: colour }, theme?.()).c
                seen.set(colour, hit)
            }

            return hit
        },
        reset: (): void => seen.clear(),
    }
}

/** `resolveThemeColours` for a list. */
export const resolveThemeColourList = (colours: readonly string[], theme?: ThemeName, fallback: string = FALLBACK): string[] => {
    const resolved = resolveThemeColours(Object.fromEntries(colours.map((c, i) => [String(i), c])), theme, fallback)

    return colours.map((_, i) => resolved[String(i)])
}

/** Where a tooltip of `box` size goes so it stays inside the plot, preferring above the anchor. */
export const placeTooltip = (size: PlotSize, anchor: PlotPoint, box: PlotSize, gap = 8): PlotBox => {
    const x = Math.max(4, Math.min(size.w - box.w - 4, anchor.x - box.w / 2))
    const above = anchor.y - box.h - gap

    return { x, y: above >= 2 ? above : Math.min(size.h - box.h - 2, anchor.y + gap) }
}

export const readPlotTokens = (el: HTMLElement): PlotTokens => {
    const cs = getComputedStyle(el)
    const v = (name: string): string => cs.getPropertyValue(name).trim() || FALLBACK

    return {
        raised: v(`--vx-raised`),
        lane: v(`--vx-lane`),
        line: v(`--vx-line`),
        lineStrong: v(`--vx-line-strong`),
        text: v(`--vx-text`),
        muted: v(`--vx-text-muted`),
        accent: v(`--vx-accent-fg`),
        accentWash: v(`--vx-accent-wash`),
        accentFill: v(`--vx-accent-fill`),
        onAccent: v(`--vx-on-accent`),
        selected: v(`--vx-selected`),
        onSelected: v(`--vx-on-selected`),
        ok: v(`--vx-ok-fg`),
        warn: v(`--vx-warn-line`),
        warnFg: v(`--vx-warn-fg`),
        warnWash: v(`--vx-warn-wash`),
        danger: v(`--vx-danger-line`),
        dangerFg: v(`--vx-danger-fg`),
        sans: `${cs.fontFamily || `system-ui, sans-serif`}`,
        mono: `"Geist Mono", ui-monospace, monospace`,
    }
}

/** Draws a boxed tooltip of text lines (the first bold) beside `anchor`. */
export const drawTooltip = (ctx: CanvasRenderingContext2D, size: PlotSize, t: PlotTokens, anchor: PlotPoint, lines: string[], tone: `normal` | `bad` = `normal`): void => {
    ctx.font = `600 12px ${t.sans}`

    const widest = lines.reduce((m, l, i) => {
        ctx.font = i === 0 ? `600 12px ${t.sans}` : `12px ${t.sans}`

        return Math.max(m, ctx.measureText(l).width)
    }, 0)

    const box = { w: Math.ceil(widest) + 22, h: lines.length * 17 + 12 }
    const at = placeTooltip(size, anchor, box)

    ctx.fillStyle = t.raised
    ctx.strokeStyle = t.lineStrong
    ctx.lineWidth = 1
    ctx.fillRect(at.x, at.y, box.w, box.h)
    ctx.strokeRect(at.x + 0.5, at.y + 0.5, box.w - 1, box.h - 1)
    ctx.textAlign = `left`
    ctx.textBaseline = `middle`
    lines.forEach((l, i) => {
        ctx.font = i === 0 ? `600 12px ${t.sans}` : `12px ${t.sans}`
        ctx.fillStyle = i === 0 ? (tone === `bad` ? t.dangerFg : t.text) : t.muted
        ctx.fillText(l, at.x + 11, at.y + 15 + i * 17)
    })
}

export interface CanvasPlot {
    canvas: Ref<HTMLCanvasElement | null>

    /** Repaint now (hover moved, data changed). */
    paint: () => void

    /** A pointer event as a point in the canvas's own CSS pixels, correct under a scaled ancestor. */
    pointer: (e: MouseEvent) => PlotPoint
}

export const useCanvasPlot = (draw: PlotDraw): CanvasPlot => {
    const canvas = ref<HTMLCanvasElement | null>(null)
    const dark = useDarkTheme()
    let observer: ResizeObserver | undefined

    const paint = (): void => {
        const c = canvas.value

        if (!c) return

        const w = c.clientWidth
        const h = c.clientHeight

        if (!w || !h) return

        const dpr = window.devicePixelRatio || 1

        if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) {
            c.width = Math.round(w * dpr)
            c.height = Math.round(h * dpr)
        }

        const ctx = c.getContext(`2d`)

        if (!ctx) return
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
        ctx.clearRect(0, 0, w, h)
        draw(ctx, { w, h }, readPlotTokens(c))
    }

    const pointer = (e: MouseEvent): PlotPoint => {
        const c = canvas.value

        if (!c) return { x: 0, y: 0 }

        const r = c.getBoundingClientRect()
        const k = r.width / (c.clientWidth || 1) || 1

        return { x: (e.clientX - r.left) / k, y: (e.clientY - r.top) / k }
    }

    onMounted(() => {
        if (typeof ResizeObserver !== `undefined` && canvas.value) {
            observer = new ResizeObserver(() => paint())
            observer.observe(canvas.value)
        }

        // The first paint can land before the web font does; paint again once it has.
        void document.fonts?.ready.then(paint)
        paint()
    })
    onBeforeUnmount(() => observer?.disconnect())
    watch(dark, () => requestAnimationFrame(paint))

    return { canvas, paint, pointer }
}
