<script setup lang="ts">
// How a strategy moves from the read-only system default to the places its order
// shows up: clone and edit (or chain an attack path), activate one at a time,
// and the active order drives What to fix first, the dashboard priority widget
// and the findings API ranking.
</script>

<template>
    <svg
        class="rsl"
        viewBox="0 0 1200 230"
        role="img"
        aria-label="Lifecycle: the read-only system default of 23 rules is cloned, edited as one signal, operator and threshold per rule or chained as a path of up to three links, activated one strategy at a time, and then applied to What to fix first, the dashboard priority widget and the findings API ranking."
    >
        <path
            class="rsl__wire"
            d="M 210 90 L 250 90 M 470 90 L 510 90 M 730 90 L 770 90 M 930 90 C 960 90, 960 40, 990 40 M 930 90 L 990 106 M 930 90 C 960 90, 960 172, 990 172"
        />
        <path
            class="rsl__pulse"
            d="M 210 90 L 250 90 M 470 90 L 510 90 M 730 90 L 770 90 M 930 90 C 960 90, 960 40, 990 40"
            pathLength="600"
        />
        <g class="rsl__st rsl__st--ro">
            <rect
                x="10"
                y="40"
                width="200"
                height="100"
                rx="12"
            />
            <text
                class="rsl__t"
                x="28"
                y="74"
            >System default</text>
            <text
                class="rsl__m"
                x="28"
                y="98"
            >23 rules, read-only</text>
            <text
                class="rsl__m"
                x="28"
                y="118"
            >evidence, then org scores</text>
        </g>
        <g class="rsl__st">
            <rect
                x="250"
                y="40"
                width="220"
                height="100"
                rx="12"
            />
            <text
                class="rsl__t"
                x="268"
                y="74"
            >Clone and edit</text>
            <text
                class="rsl__m"
                x="268"
                y="98"
            >one signal, one operator,</text>
            <text
                class="rsl__m"
                x="268"
                y="118"
            >one threshold or a range</text>
        </g>
        <g class="rsl__st">
            <rect
                x="510"
                y="40"
                width="220"
                height="100"
                rx="12"
            />
            <text
                class="rsl__t"
                x="528"
                y="74"
            >Or chain a path</text>
            <text
                class="rsl__m"
                x="528"
                y="98"
            >two or three links:</text>
            <text
                class="rsl__m"
                x="528"
                y="118"
            >vector, ATT&amp;CK, evidence</text>
        </g>
        <g class="rsl__st rsl__st--on">
            <rect
                x="770"
                y="40"
                width="160"
                height="100"
                rx="12"
            />
            <text
                class="rsl__t"
                x="788"
                y="74"
            >Activate</text>
            <text
                class="rsl__m"
                x="788"
                y="98"
            >one at a time</text>
            <text
                class="rsl__m"
                x="788"
                y="118"
            >position 0 is highest</text>
        </g>
        <g
            v-for="(out, i) in ['What to fix first', 'Dashboard priority widget', 'Findings API ranking']"
            :key="out"
            class="rsl__st"
        >
            <rect
                x="990"
                :y="16 + i * 66"
                width="200"
                height="48"
                rx="10"
            />
            <text
                class="rsl__m rsl__m--ink"
                x="1004"
                :y="45 + i * 66"
            >{{ out }}</text>
        </g>
    </svg>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;

.rsl { display: block; width: 100%; height: auto; }

.rsl__st {
    rect { fill: var(--vx-white); stroke: mk.ink(24%); }

    &--ro rect { fill: var(--vx-ink-05); stroke-dasharray: 5 4; }
    &--on rect { fill: mk.mint(16%); stroke: mk.$mint-on-light; stroke-width: 1.8; }
}

.rsl__t { font-family: var(--font-sans); font-size: 15px; font-weight: 600; fill: var(--vx-ink); }
.rsl__m { font-family: var(--font-mono); font-size: 11px; fill: var(--vx-fg-muted); }
.rsl__m--ink { font-size: 12px; fill: var(--vx-ink); }
.rsl__wire { fill: none; stroke: mk.ink(24%); stroke-width: 1.6; }

.rsl__pulse {
    fill: none;
    stroke: mk.$mint-on-light;
    stroke-width: 2.6;
    stroke-linecap: round;
    stroke-dasharray: 18 582;
    animation: rsl-flow 4s linear infinite;
}

@keyframes rsl-flow {
    from { stroke-dashoffset: 600; }
    to { stroke-dashoffset: 0; }
}

@media (prefers-reduced-motion: reduce) {
    .rsl__pulse { animation: none; stroke-dasharray: none; opacity: 0.4; }
}
</style>
