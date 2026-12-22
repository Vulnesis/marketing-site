<script setup lang="ts">
// Donut for compositional breakdowns (states, ecosystems, verdicts), drawn in
// SVG with an HTML legend that carries every value as text, so the split never
// depends on telling colours apart. Geometry: src/shared/dashboard-charts.
import { CATEGORICAL } from './chart-theme'
import { donutSegments } from '@/shared/dashboard-charts'
import { computed } from 'vue'

const props = withDefaults(defineProps<{
    labels: string[]
    values: number[]
    height?: number
    colors?: string[]

    /** Centre label; defaults to the summed total. */
    totalLabel?: string
}>(), {
    height: 220,
    colors: undefined,
    totalLabel: 'Total',
})

const palette = computed<string[]>(() => (props.colors?.length ? props.colors : CATEGORICAL))
const colorAt = (i: number): string => palette.value[i % palette.value.length]

const total = computed<number>(() => props.values.reduce((sum, v) => sum + Math.max(0, Number(v) || 0), 0))
const segments = computed(() => donutSegments(props.values, 60, 60, 56, 38))

const pct = (v: number): string => (total.value ? `${Math.round((v / total.value) * 100)}%` : '0%')

const legend = computed(() => props.labels.map((label, i) => ({
    label,
    value: Number(props.values[i]) || 0,
    color: colorAt(i),
})))

const ariaLabel = computed<string>(() => `${props.totalLabel} ${total.value}: ${legend.value.map(l => `${l.label} ${l.value}`).join(', ')}`)
</script>

<template>
    <div
        class="dnp"
        :style="{ minHeight: `${Math.min(height, 240)}px` }"
    >
        <svg
            class="dnp__svg"
            viewBox="0 0 120 120"
            role="img"
            :aria-label="ariaLabel"
        >
            <circle
                class="dnp__track"
                cx="60"
                cy="60"
                r="47"
            />
            <path
                v-for="s in segments"
                :key="s.index"
                class="dnp__seg"
                :d="s.path"
                :style="{ fill: colorAt(s.index) }"
            >
                <title>{{ labels[s.index] }}: {{ s.value }} ({{ pct(s.value) }})</title>
            </path>
            <text
                class="dnp__total"
                x="60"
                y="60"
                text-anchor="middle"
            >{{ total.toLocaleString() }}</text>
            <text
                class="dnp__label"
                x="60"
                y="75"
                text-anchor="middle"
            >{{ totalLabel }}</text>
        </svg>
        <ul class="dnp__legend">
            <li
                v-for="l in legend"
                :key="l.label"
            >
                <i :style="{ background: l.color }" />
                <span class="dnp__name">{{ l.label }}</span>
                <span class="dnp__val">{{ l.value.toLocaleString() }} · {{ pct(l.value) }}</span>
            </li>
        </ul>
    </div>
</template>

<style scoped>
.dnp { display: flex; align-items: center; gap: 1rem; flex-wrap: wrap; }
.dnp__svg { width: 132px; height: 132px; flex: none; }
.dnp__track { fill: none; stroke: var(--vx-line, rgba(127, 127, 127, 0.15)); stroke-width: 18; }
.dnp__seg { stroke: var(--vx-card); stroke-width: 1; animation: dnp-in 0.45s ease-out both; }
.dnp__total { font-size: 16px; font-weight: 700; fill: var(--vx-fg, currentColor); }
.dnp__label { font-size: 8px; fill: var(--vx-fg-muted, rgba(127, 127, 127, 0.8)); text-transform: uppercase; letter-spacing: 0.06em; }
.dnp__legend { list-style: none; margin: 0; padding: 0; flex: 1 1 140px; display: flex; flex-direction: column; gap: 0.3rem; font-size: 0.78rem; }
.dnp__legend li { display: grid; grid-template-columns: 10px minmax(0, 1fr) auto; align-items: center; gap: 0.45rem; }
.dnp__legend i { width: 10px; height: 10px; border-radius: 2px; display: block; }
.dnp__name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.dnp__val { font-family: var(--font-mono); color: var(--vx-fg-muted, rgba(127, 127, 127, 0.85)); font-size: 0.74rem; }
@keyframes dnp-in { from { opacity: 0; } to { opacity: 1; } }
@media (prefers-reduced-motion: reduce) { .dnp__seg { animation: none; } }
</style>
