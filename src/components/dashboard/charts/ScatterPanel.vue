<script setup lang="ts">
// Scatter in SVG: CVSS against EPSS being the canonical case, severity on one
// axis and real-world exploit probability on the other, so the top-right
// quadrant is the work queue. With `quadrant` set, that corner is shaded and
// named, and the count of points in it is printed. Geometry:
// src/shared/dashboard-charts.
import { CATEGORICAL } from './chart-theme'
import { scatterLayout } from '@/shared/dashboard-charts'
import { computed } from 'vue'

const props = withDefaults(defineProps<{
    series: { name: string; data: { x: number; y: number }[]; color?: string }[]
    height?: number
    xTitle?: string
    yTitle?: string
    xMax?: number
    yMax?: number

    /** Shade and name the top-right quarter, from these thresholds up. */
    quadrant?: { x: number; y: number; label: string }
}>(), {
    height: 260,
    xTitle: '',
    yTitle: '',
    xMax: undefined,
    yMax: undefined,
    quadrant: undefined,
})

const W = 460
const H = 220
const PAD = 34

const layout = computed(() => scatterLayout(props.series, W - PAD, H - 24, props.xMax, props.yMax))
const colorOf = (i: number): string => props.series[i]?.color ?? CATEGORICAL[i % CATEGORICAL.length]

const quad = computed(() => {
    if (!props.quadrant) return null

    const x = PAD + (props.quadrant.x / layout.value.xTop) * (W - PAD)
    const y = (H - 24) - (props.quadrant.y / layout.value.yTop) * (H - 24)
    const inside = layout.value.dots.filter(d => d.x >= props.quadrant!.x && d.y >= props.quadrant!.y).length

    return { x, y, w: W - x, h: y, inside, label: props.quadrant.label }
})

const fmt = (n: number): string => (n >= 10 ? String(Math.round(n)) : String(Math.round(n * 100) / 100))

const ariaLabel = computed<string>(() => {
    const total = layout.value.dots.length
    const base = `${total} points, ${props.xTitle || 'x'} against ${props.yTitle || 'y'}`

    return quad.value ? `${base}; ${quad.value.inside} in ${quad.value.label}` : base
})
</script>

<template>
    <figure
        class="scp"
        :style="{ minHeight: `${Math.min(height, 280)}px` }"
    >
        <ul
            v-if="series.length > 1"
            class="scp__legend"
        >
            <li
                v-for="(s, i) in series"
                :key="s.name"
            >
                <i :style="{ background: colorOf(i) }" />{{ s.name }} <b>{{ s.data.length }}</b>
            </li>
        </ul>
        <svg
            class="scp__svg"
            :viewBox="`0 0 ${W} ${H}`"
            role="img"
            :aria-label="ariaLabel"
        >
            <rect
                v-if="quad"
                class="scp__quad"
                :x="quad.x"
                y="0"
                :width="quad.w"
                :height="quad.h"
            />
            <text
                v-if="quad"
                class="scp__quadlab"
                :x="W - 6"
                y="13"
                text-anchor="end"
            >{{ quad.label }}: {{ quad.inside }}</text>
            <line
                class="scp__axis"
                :x1="PAD"
                y1="0"
                :x2="PAD"
                :y2="H - 24"
            />
            <line
                class="scp__axis"
                :x1="PAD"
                :y1="H - 24"
                :x2="W"
                :y2="H - 24"
            />
            <line
                class="scp__grid"
                :x1="PAD"
                :y1="(H - 24) / 2"
                :x2="W"
                :y2="(H - 24) / 2"
            />
            <text
                class="scp__tick"
                :x="PAD - 4"
                y="9"
                text-anchor="end"
            >{{ fmt(layout.yTop) }}</text>
            <text
                class="scp__tick"
                :x="PAD - 4"
                :y="H - 26"
                text-anchor="end"
            >0</text>
            <text
                class="scp__tick"
                :x="W"
                :y="H - 8"
                text-anchor="end"
            >{{ fmt(layout.xTop) }}</text>
            <text
                class="scp__title"
                :x="(W + PAD) / 2"
                :y="H - 4"
                text-anchor="middle"
            >{{ xTitle }}</text>
            <text
                class="scp__title"
                x="8"
                :y="(H - 24) / 2"
                text-anchor="middle"
                :transform="`rotate(-90 8 ${(H - 24) / 2})`"
            >{{ yTitle }}</text>
            <circle
                v-for="d in layout.dots"
                :key="`${d.series}-${d.index}`"
                class="scp__dot"
                :cx="d.cx + PAD"
                :cy="d.cy"
                r="4"
                :style="{ fill: colorOf(d.series) }"
            >
                <title>{{ series[d.series]?.name }}: {{ xTitle || 'x' }} {{ d.x }}, {{ yTitle || 'y' }} {{ d.y }}</title>
            </circle>
        </svg>
    </figure>
</template>

<style scoped>
.scp { margin: 0; }
.scp__legend { list-style: none; margin: 0 0 0.3rem; padding: 0; display: flex; flex-wrap: wrap; gap: 0.3rem 0.9rem; font-size: 0.74rem; }
.scp__legend li { display: inline-flex; align-items: center; gap: 0.35rem; }
.scp__legend i { width: 9px; height: 9px; border-radius: 50%; display: block; }
.scp__legend b { font-family: var(--font-mono); font-weight: 600; color: var(--vx-fg-muted, rgba(127, 127, 127, 0.9)); }
.scp__svg { width: 100%; height: auto; display: block; overflow: visible; }
.scp__axis { stroke: var(--vx-line-strong, rgba(127, 127, 127, 0.4)); }
.scp__grid { stroke: var(--vx-line, rgba(127, 127, 127, 0.15)); stroke-dasharray: 3 4; }
.scp__quad { fill: var(--vx-danger-wash, rgba(226, 86, 78, 0.12)); stroke: var(--vx-danger-line); stroke-dasharray: 4 4; }
.scp__quadlab { font-size: 10px; font-weight: 600; fill: var(--vx-danger-fg); }
.scp__tick, .scp__title { font-size: 10px; fill: var(--vx-fg-muted, rgba(127, 127, 127, 0.85)); }
.scp__dot { fill-opacity: 0.75; stroke: var(--vx-card); stroke-width: 1; animation: scp-in 0.4s ease-out both; }
@keyframes scp-in { from { opacity: 0; } to { opacity: 1; } }
@media (prefers-reduced-motion: reduce) { .scp__dot { animation: none; } }
</style>
