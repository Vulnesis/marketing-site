<script setup lang="ts">
// The open vuln-coordinator benchmark, all nineteen scanners, as bars that grow
// in. Each tool name links to its column in the matrix.
import { computed } from 'vue'
import { BENCHMARK, BENCHMARK_TOTAL, benchmarkPct } from '@shared/code-scanner-content'

const emit = defineEmits<{ (e: 'open', tool: string): void }>()

const PLOT_X = 160
const PLOT_W = 840

const barW = (score: number): number => Math.round(score / BENCHMARK_TOTAL * PLOT_W)
const rowY = (i: number): number => 24 + i * 35

const label = computed<string>(() => `Native capabilities out of ${BENCHMARK_TOTAL}: ${BENCHMARK.map(b => `${b.tool} ${b.score}`).join(', ')}.`)
</script>

<template>
    <svg
        class="cs-bench"
        :viewBox="`0 0 1100 ${rowY(BENCHMARK.length) + 10}`"
        role="img"
        :aria-label="label"
    >
        <line
            :x1="PLOT_X"
            y1="10"
            :x2="PLOT_X"
            :y2="rowY(BENCHMARK.length)"
            class="axis"
        />
        <line
            :x1="PLOT_X + PLOT_W"
            y1="10"
            :x2="PLOT_X + PLOT_W"
            :y2="rowY(BENCHMARK.length)"
            class="axis dashed"
        />
        <text
            class="m mu"
            :x="PLOT_X + PLOT_W"
            y="8"
            font-size="10"
            text-anchor="middle"
        >{{ BENCHMARK_TOTAL }}</text>
        <g
            v-for="(b, i) in BENCHMARK"
            :key="b.tool"
        >
            <a
                :href="b.href"
                target="_blank"
                rel="noopener noreferrer"
                @click="emit('open', b.tool)"
            >
                <text
                    class="m tool"
                    :class="{ lead: i === 0 }"
                    :x="PLOT_X - 10"
                    :y="rowY(i) + 15"
                    text-anchor="end"
                    font-size="12.5"
                >{{ b.tool }}</text>
            </a>
            <rect
                class="bar"
                :class="i === 0 ? 'bar--lead' : i === 1 ? 'bar--next' : ''"
                :x="PLOT_X"
                :y="rowY(i)"
                :width="barW(b.score)"
                height="20"
                rx="3"
                :style="{ animationDelay: `${i * 0.05}s` }"
            />
            <text
                class="m"
                :class="i === 0 ? 'lead' : 'mu'"
                :x="PLOT_X + barW(b.score) + 10"
                :y="rowY(i) + 15"
                font-size="12.5"
            >{{ i < 2 ? `${b.score} · ${benchmarkPct(b.score)}%` : b.score }}</text>
        </g>
    </svg>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;
@use "cs-svg" as cs;

.cs-bench {
    @include cs.svg-light;

    margin-top: 40px;

    .axis { stroke: mk.$hair; }
    .dashed { stroke-dasharray: 3 4; }
    .tool { fill: var(--vx-ink); text-decoration: underline; text-decoration-color: cs.$stroke-light; }
    .lead { font-weight: 700; }
    a:focus-visible .tool { outline: 2px solid var(--vx-mint-strong); }

    .bar {
        fill: mk.ink(22%);
        transform-box: fill-box;
        transform-origin: left center;
        animation: cs-grow 1.4s cubic-bezier(0.3, 0.7, 0.3, 1) both;

        @media (prefers-reduced-motion: reduce) { animation: none; }
    }

    .bar--lead { fill: var(--vx-mint-strong); }
    .bar--next { fill: var(--vx-sand-amber); }
}

@keyframes cs-grow {
    from { transform: scaleX(0); }
    to { transform: scaleX(1); }
}
</style>
