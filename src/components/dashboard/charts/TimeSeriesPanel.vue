<script setup lang="ts">
// Multi-series time chart (lines or stacked areas) over [timestampMillis, value]
// pairs, the shape every backend series already emits (bucketSeries in
// findings.go), drawn in SVG. The legend entries are toggles: switching a
// series off redraws the scale for the ones left on. Geometry:
// src/shared/dashboard-charts.
import { CATEGORICAL } from './chart-theme'
import { seriesPaths } from '@/shared/dashboard-charts'
import { computed, ref } from 'vue'

export type SeriesPair = [number, number]

const props = withDefaults(defineProps<{
    series: { name: string; data: SeriesPair[]; color?: string }[]
    height?: number
    stacked?: boolean
    area?: boolean
    colors?: string[]
}>(), {
    height: 260,
    stacked: false,
    area: false,
    colors: undefined,
})

const W = 600
const H = 180

const hidden = ref<Set<string>>(new Set())

const colorOf = (i: number): string => {
    if (props.colors?.length) return props.colors[i % props.colors.length]

    return props.series[i]?.color ?? CATEGORICAL[i % CATEGORICAL.length]
}

const visible = computed(() => props.series
    .map((s, i) => ({ ...s, color: colorOf(i) }))
    .filter(s => !hidden.value.has(s.name)))

const geometry = computed(() => seriesPaths(visible.value.map(s => s.data), W, H, props.stacked))

const toggle = (name: string): void => {
    const next = new Set(hidden.value)

    if (next.has(name)) next.delete(name)
    else if (props.series.length - next.size > 1) next.add(name)
    hidden.value = next
}

const day = (ms: number): string => (ms ? new Date(ms).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: '2-digit' }) : '')

const latest = (data: SeriesPair[]): number => {
    const sorted = [...data].sort((a, b) => a[0] - b[0])

    return Number(sorted[sorted.length - 1]?.[1] ?? 0)
}

const ariaLabel = computed<string>(() => `${visible.value.map(s => `${s.name}, latest ${latest(s.data)}`).join('; ')}; from ${day(geometry.value.minTs)} to ${day(geometry.value.maxTs)}`)
</script>

<template>
    <figure
        class="tsp"
        :style="{ minHeight: `${Math.min(height, 300)}px` }"
    >
        <ul
            v-if="series.length > 1"
            class="tsp__legend"
            aria-label="Series"
        >
            <li
                v-for="(s, i) in series"
                :key="s.name"
            >
                <button
                    type="button"
                    class="tsp__key"
                    :class="{ 'tsp__key--off': hidden.has(s.name) }"
                    :aria-pressed="!hidden.has(s.name)"
                    @click="toggle(s.name)"
                >
                    <i :style="{ background: colorOf(i) }" />{{ s.name }}
                </button>
            </li>
        </ul>
        <svg
            class="tsp__svg"
            :viewBox="`0 0 ${W} ${H + 2}`"
            preserveAspectRatio="none"
            role="img"
            :aria-label="ariaLabel"
        >
            <line
                v-for="f in [0.25, 0.5, 0.75]"
                :key="f"
                class="tsp__grid"
                x1="0"
                :y1="H * f"
                :x2="W"
                :y2="H * f"
            />
            <line
                class="tsp__base"
                x1="0"
                :y1="H + 1"
                :x2="W"
                :y2="H + 1"
            />
            <template
                v-for="(s, i) in visible"
                :key="s.name"
            >
                <path
                    v-if="area || stacked"
                    class="tsp__area"
                    :d="geometry.paths[i]?.area"
                    :style="{ fill: s.color }"
                />
                <path
                    class="tsp__line"
                    :d="geometry.paths[i]?.line"
                    :style="{ stroke: s.color }"
                />
            </template>
        </svg>
        <figcaption
            class="tsp__axis"
            aria-hidden="true"
        >
            <span>{{ day(geometry.minTs) }}</span>
            <span>peak {{ Math.round(geometry.max).toLocaleString() }}</span>
            <span>{{ day(geometry.maxTs) }}</span>
        </figcaption>
    </figure>
</template>

<style scoped>
.tsp { margin: 0; display: flex; flex-direction: column; gap: 0.35rem; }
.tsp__legend { list-style: none; margin: 0; padding: 0; display: flex; flex-wrap: wrap; gap: 0.3rem; }
.tsp__key {
    display: inline-flex; align-items: center; gap: 0.35rem; min-height: 28px; padding: 0 0.55rem;
    border-radius: 14px; border: 1px solid var(--vx-line, rgba(127, 127, 127, 0.25)); background: transparent;
    font: inherit; font-size: 0.74rem; color: inherit; cursor: pointer;
}
.tsp__key i { width: 9px; height: 9px; border-radius: 2px; display: block; }
.tsp__key--off { opacity: 0.5; text-decoration: line-through; }
.tsp__key:focus-visible { outline: 2px solid var(--vx-link, rgb(var(--v-theme-primary))); outline-offset: 1px; }
.tsp__svg { width: 100%; height: 180px; display: block; overflow: visible; }
.tsp__grid { stroke: var(--vx-line, rgba(127, 127, 127, 0.14)); stroke-dasharray: 3 5; vector-effect: non-scaling-stroke; }
.tsp__base { stroke: var(--vx-line-strong, rgba(127, 127, 127, 0.35)); vector-effect: non-scaling-stroke; }
.tsp__area { fill-opacity: 0.16; animation: tsp-in 0.45s ease-out both; }
.tsp__line { fill: none; stroke-width: 2; vector-effect: non-scaling-stroke; stroke-linejoin: round; }
.tsp__axis { display: flex; justify-content: space-between; font-size: 0.7rem; font-family: var(--font-mono); color: var(--vx-fg-muted, rgba(127, 127, 127, 0.85)); }
@keyframes tsp-in { from { opacity: 0; } to { opacity: 1; } }
@media (prefers-reduced-motion: reduce) { .tsp__area { animation: none; } }
</style>
