<script setup lang="ts">
// Compact trend and headline number, drawn in SVG. Backs the 52-week
// histograms the API serves ({week, count}[]). Geometry: src/shared/dashboard-charts.
import { sparkPath } from '@/shared/dashboard-charts'
import { computed } from 'vue'

const props = withDefaults(defineProps<{

    /** Server histogram: week is a 'YYYY-MM-DD' bucket label. */
    histogram: { week: string; count: number }[]
    seriesName?: string
    color?: string
    height?: number
}>(), {
    seriesName: 'Count',
    color: 'rgb(var(--v-theme-info))',
    height: 92,
})

const W = 300
const H = 60

const sorted = computed(() => [...props.histogram]
    .filter(h => Number.isFinite(Date.parse(h.week)))
    .sort((a, b) => a.week.localeCompare(b.week)))

const values = computed<number[]>(() => sorted.value.map(h => Number(h.count) || 0))
const total = computed<number>(() => values.value.reduce((sum, v) => sum + v, 0))

// "Recent" = the last 4 buckets, so the tile says something about now rather than
// about the whole 52-week window.
const recent = computed<number>(() => values.value.slice(-4).reduce((sum, v) => sum + v, 0))

const paths = computed(() => sparkPath(values.value, W, H))
const gradId = `spk-${Math.random().toString(36).slice(2, 9)}`

const label = computed<string>(() => `${props.seriesName}: ${total.value.toLocaleString()} over ${values.value.length} weeks, ${recent.value.toLocaleString()} in the last four`)
</script>

<template>
    <div class="spk">
        <div class="spk__nums">
            <span class="spk__total">{{ total.toLocaleString() }}</span>
            <span class="spk__recent">{{ recent.toLocaleString() }} recent</span>
        </div>
        <svg
            v-if="values.length"
            class="spk__svg"
            :viewBox="`0 0 ${W} ${H}`"
            preserveAspectRatio="none"
            :style="{ height: `${height - 28}px` }"
            role="img"
            :aria-label="label"
        >
            <defs>
                <linearGradient
                    :id="gradId"
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                >
                    <stop
                        offset="0"
                        :style="{ stopColor: color }"
                        stop-opacity="0.35"
                    />
                    <stop
                        offset="1"
                        :style="{ stopColor: color }"
                        stop-opacity="0.03"
                    />
                </linearGradient>
            </defs>
            <path
                class="spk__area"
                :d="paths.area"
                :fill="`url(#${gradId})`"
            />
            <path
                class="spk__line"
                :d="paths.line"
                :style="{ stroke: color }"
            />
        </svg>
        <p
            v-else
            class="spk__none"
        >
            No weekly history yet.
        </p>
    </div>
</template>

<style scoped>
.spk { display: flex; flex-direction: column; gap: 0.35rem; }
.spk__nums { display: flex; align-items: baseline; gap: 0.45rem; }
.spk__total { font-size: 1.35rem; font-weight: 700; line-height: 1; }
.spk__recent { font-size: 0.72rem; color: var(--vx-fg-muted, rgba(127, 127, 127, 0.8)); }
.spk__svg { width: 100%; display: block; overflow: visible; }
.spk__line { fill: none; stroke-width: 2; vector-effect: non-scaling-stroke; stroke-linejoin: round; }
.spk__area { animation: spk-in 0.5s ease-out both; }
.spk__none { margin: 0; font-size: 0.78rem; color: var(--vx-fg-muted, rgba(127, 127, 127, 0.8)); }
@keyframes spk-in { from { opacity: 0; } to { opacity: 1; } }
@media (prefers-reduced-motion: reduce) { .spk__area { animation: none; } }
</style>
