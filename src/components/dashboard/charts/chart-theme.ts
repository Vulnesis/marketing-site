// House ApexCharts theme for dashboard widgets.
//
// Every chart primitive builds on baseOptions() so the ~160 widgets read as one
// system rather than 160 independent chart configs. This module is the ONLY place
// that should know about colours, fonts and toolbar defaults.
//
// Colours are theme tokens written as CSS (`var(--vx-sev-high)`,
// `rgb(var(--v-theme-info))`), so the SVG panels that paint them through a style
// binding follow the light/dark switch. ApexCharts cannot take a `var()`, so
// baseOptions() resolves its colours for the current theme each time it runs.

import type { ApexOptions } from 'apexcharts'
import { useTheme } from 'vuetify'
import { resolveThemeColourList, resolveThemeColours } from '@/composables/useCanvasPlot'

/** Severity ramp, the kit's severity swatches (src/styles/_kit.scss). */
export const SEVERITY_COLORS: Record<string, string> = {
    critical: `var(--vx-sev-critical)`,
    high: `var(--vx-sev-high)`,
    medium: `var(--vx-sev-medium)`,
    low: `var(--vx-sev-low)`,
    unknown: `var(--vx-sev-unrated)`,
}

/** Categorical ramp for non-severity dimensions (ecosystems, tools, states…). */
export const CATEGORICAL = [
    `rgb(var(--v-theme-info))`,
    `rgb(var(--v-theme-accent-purple))`,
    `rgb(var(--v-theme-accent-cyan))`,
    `rgb(var(--v-theme-success))`,
    `rgb(var(--v-theme-warning))`,
    `rgb(var(--v-theme-primary))`,
    `rgb(var(--v-theme-error))`,
    `var(--vx-qa-required)`,
    `var(--vx-list-backlog)`,
    `var(--vx-sev-medium)`,
]

export const severityColor = (s: string) => SEVERITY_COLORS[s.toLowerCase()] ?? SEVERITY_COLORS.unknown

const reducedMotion = () => typeof window !== 'undefined'
    && Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)

export function useChartTheme() {
    const theme = useTheme()

    const isDark = () => theme.global.current.value.dark

    function baseOptions(overrides: ApexOptions = {}): ApexOptions {
        const dark = isDark()
        const mode = dark ? `dark` : `light`
        const { fg, grid } = resolveThemeColours({
            fg: `rgba(var(--v-theme-on-surface), ${dark ? 0.72 : 0.68})`,
            grid: `rgba(var(--v-theme-on-surface), ${dark ? 0.09 : 0.08})`,
        }, mode)

        const base: ApexOptions = {
            chart: {
                fontFamily: 'inherit',
                background: 'transparent',
                toolbar: { show: false },
                zoom: { enabled: false },
                animations: { enabled: !reducedMotion() },
                parentHeightOffset: 0,
            },
            theme: { mode: dark ? 'dark' : 'light' },
            colors: CATEGORICAL,
            grid: {
                borderColor: grid,
                strokeDashArray: 3,
                padding: { left: 4, right: 4, top: 0, bottom: 0 },
            },
            dataLabels: { enabled: false },
            legend: {
                fontSize: '11px',
                labels: { colors: fg },
                markers: { size: 6 },
                itemMargin: { horizontal: 6, vertical: 2 },
            },
            tooltip: { theme: dark ? 'dark' : 'light' },
            xaxis: {
                labels: { style: { colors: fg, fontSize: '11px' } },
                axisBorder: { color: grid },
                axisTicks: { color: grid },
            },
            yaxis: {
                labels: { style: { colors: fg, fontSize: '11px' } },
            },
            states: { hover: { filter: { type: 'lighten' } } },
        }

        const out = merge(
            base as unknown as Record<string, unknown>,
            overrides as unknown as Record<string, unknown>,
        ) as ApexOptions

        if (Array.isArray(out.colors)) out.colors = resolveThemeColourList(out.colors as string[], mode)

        return out
    }

    return { baseOptions, isDark, severityColor, CATEGORICAL, SEVERITY_COLORS }
}

/** Deep merge of plain objects; enough for ApexOptions' nested config. */
function merge(a: Record<string, unknown>, b: Record<string, unknown>): Record<string, unknown> {
    const out: Record<string, unknown> = { ...a }
    for (const [k, v] of Object.entries(b)) {
        const prev = out[k]
        if (v && typeof v === 'object' && !Array.isArray(v) && prev && typeof prev === 'object' && !Array.isArray(prev)) {
            out[k] = merge(prev as Record<string, unknown>, v as Record<string, unknown>)
        }
        else {
            out[k] = v
        }
    }

    return out
}
