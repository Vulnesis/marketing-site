<script setup lang="ts">
// Horizontal or vertical bars, the "top N by X" primitive, drawn in SVG with
// the value printed beside every bar. With `selectable`, each horizontal bar is
// a button that emits `select`, so a widget can scope the page to what was
// picked (the riskiest repositories do). Geometry: src/shared/dashboard-charts.
import { CATEGORICAL } from './chart-theme'
import { barFractions, niceMax } from '@/shared/dashboard-charts'
import { computed } from 'vue'

const props = withDefaults(defineProps<{
    categories: string[]
    values: number[]
    seriesName?: string
    horizontal?: boolean
    height?: number

    /** Per-bar colours; falls back to the categorical ramp. */
    colors?: string[]
    distributed?: boolean

    /** Horizontal bars become buttons that emit `select`. */
    selectable?: boolean

    /** The category currently picked, drawn as selected. */
    selected?: string
}>(), {
    seriesName: 'Count',
    horizontal: true,
    height: 220,
    colors: undefined,
    distributed: undefined,
    selectable: false,
    selected: '',
})

const emit = defineEmits<{ select: [category: string, index: number] }>()

const palette = computed<string[]>(() => (props.colors?.length ? props.colors : CATEGORICAL))

// Distributed bars take one colour each; otherwise every bar shares the first.
const colorAt = (i: number): string => ((props.distributed ?? props.horizontal) ? palette.value[i % palette.value.length] : palette.value[0])

const fractions = computed<number[]>(() => barFractions(props.values))

const rows = computed(() => props.categories.map((c, i) => ({
    label: c,
    value: Number(props.values[i]) || 0,
    pct: Math.round((fractions.value[i] ?? 0) * 100),
    color: colorAt(i),
    index: i,
})))

// Vertical columns.
const VW = 320
const VH = 140
const top = computed<number>(() => niceMax(Math.max(0, ...props.values.map(v => Number(v) || 0))))
const cols = computed(() => {
    const n = rows.value.length || 1
    const slot = VW / n
    const w = Math.max(2, slot * 0.62)

    return rows.value.map((r, i) => {
        const h = top.value ? (r.value / top.value) * VH : 0

        return { ...r, x: i * slot + (slot - w) / 2, y: VH - h, w, h: Math.max(r.value ? 1 : 0, h) }
    })
})

const ariaLabel = computed<string>(() => `${props.seriesName}: ${rows.value.map(r => `${r.label} ${r.value}`).join(', ')}`)
</script>

<template>
    <div
        class="brp"
        :style="{ minHeight: horizontal ? undefined : `${Math.min(height, 220)}px` }"
    >
        <template v-if="horizontal">
            <ul
                class="brp__rows"
                :aria-label="ariaLabel"
            >
                <li
                    v-for="r in rows"
                    :key="r.label"
                >
                    <component
                        :is="selectable ? 'button' : 'div'"
                        :type="selectable ? 'button' : undefined"
                        class="brp__row"
                        :class="{ 'brp__row--btn': selectable, 'brp__row--on': selectable && selected === r.label }"
                        :aria-pressed="selectable ? selected === r.label : undefined"
                        @click="selectable && emit('select', r.label, r.index)"
                    >
                        <span
                            class="brp__label"
                            :title="r.label"
                        >{{ r.label }}</span>
                        <svg
                            class="brp__bar"
                            viewBox="0 0 100 10"
                            preserveAspectRatio="none"
                            aria-hidden="true"
                        >
                            <rect
                                class="brp__track"
                                x="0"
                                y="1"
                                width="100"
                                height="8"
                                rx="1.5"
                            />
                            <rect
                                class="brp__fill"
                                x="0"
                                y="1"
                                :width="r.pct"
                                height="8"
                                rx="1.5"
                                :style="{ fill: r.color }"
                            />
                        </svg>
                        <span class="brp__val">{{ r.value.toLocaleString() }}</span>
                    </component>
                </li>
            </ul>
        </template>

        <figure
            v-else
            class="brp__cols"
        >
            <svg
                :viewBox="`0 0 ${VW} ${VH + 2}`"
                preserveAspectRatio="none"
                class="brp__colsvg"
                role="img"
                :aria-label="ariaLabel"
            >
                <line
                    class="brp__base"
                    x1="0"
                    :y1="VH + 1"
                    :x2="VW"
                    :y2="VH + 1"
                />
                <rect
                    v-for="c in cols"
                    :key="c.label"
                    class="brp__col"
                    :x="c.x"
                    :y="c.y"
                    :width="c.w"
                    :height="c.h"
                    rx="2"
                    :style="{ fill: c.color }"
                >
                    <title>{{ c.label }}: {{ c.value }}</title>
                </rect>
            </svg>
            <figcaption
                class="brp__ticks"
                :style="{ gridTemplateColumns: `repeat(${cols.length || 1}, minmax(0, 1fr))` }"
            >
                <span
                    v-for="c in cols"
                    :key="c.label"
                >{{ c.label }}<b>{{ c.value.toLocaleString() }}</b></span>
            </figcaption>
        </figure>
    </div>
</template>

<style scoped>
.brp__rows { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 0.25rem; }
.brp__row {
    display: grid; grid-template-columns: minmax(0, 38%) minmax(0, 1fr) auto; align-items: center; gap: 0.6rem;
    width: 100%; min-height: 28px; padding: 0.1rem 0.3rem; border-radius: 6px; font: inherit; font-size: 0.8rem;
    color: inherit; text-align: left; border: 1px solid transparent; background: none;
}
.brp__row--btn { cursor: pointer; }
.brp__row--btn:hover { background: var(--vx-wash, rgba(127, 127, 127, 0.08)); }
.brp__row--btn:focus-visible { outline: 2px solid var(--vx-link, rgb(var(--v-theme-primary))); outline-offset: 1px; }
.brp__row--on { border-color: var(--vx-link, rgb(var(--v-theme-primary))); background: var(--vx-wash, var(--vx-accent-wash)); font-weight: 600; }
.brp__label { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.brp__bar { width: 100%; height: 12px; display: block; }
.brp__track { fill: var(--vx-lane, rgba(127, 127, 127, 0.1)); }
.brp__fill { animation: brp-grow 0.45s ease-out both; transform-origin: left; transform-box: fill-box; }
.brp__val { font-family: var(--font-mono); font-size: 0.76rem; color: var(--vx-fg-muted, rgba(127, 127, 127, 0.9)); }
.brp__cols { margin: 0; }
.brp__colsvg { width: 100%; height: 150px; display: block; }
.brp__base { stroke: var(--vx-line-strong, rgba(127, 127, 127, 0.35)); vector-effect: non-scaling-stroke; }
.brp__col { animation: brp-rise 0.45s ease-out both; transform-origin: bottom; transform-box: fill-box; }
.brp__ticks { display: grid; gap: 2px; margin-top: 0.3rem; font-size: 0.68rem; text-align: center; color: var(--vx-fg-muted, rgba(127, 127, 127, 0.85)); }
.brp__ticks span { display: flex; flex-direction: column; overflow: hidden; text-overflow: ellipsis; }
.brp__ticks b { font-family: var(--font-mono); font-weight: 600; color: var(--vx-fg, inherit); }
@keyframes brp-grow { from { transform: scaleX(0); } to { transform: scaleX(1); } }
@keyframes brp-rise { from { transform: scaleY(0); } to { transform: scaleY(1); } }
@media (prefers-reduced-motion: reduce) { .brp__fill, .brp__col { animation: none; } }
</style>
