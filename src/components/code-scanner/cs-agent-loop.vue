<script setup lang="ts">
// The coding agent loop as an orbit: write, scan the change, store, remediate.
interface LoopStep {
    n: number
    title: string
    note: string
    x: number
    y: number
}

const steps: LoopStep[] = [
    { n: 1, title: 'Agent writes code', note: 'adds or updates a manifest', x: 190, y: 60 },
    { n: 2, title: 'Scanner in the loop', note: 'only the changed items', x: 370, y: 230 },
    { n: 3, title: 'Stored in CycloneDX', note: 'minimal tokens in and out', x: 190, y: 400 },
    { n: 4, title: 'Agent remediates', note: 'safe version, or a human', x: 10, y: 230 },
]
</script>

<template>
    <svg
        class="cs-loop"
        viewBox="0 0 560 520"
        role="img"
        aria-label="A loop of four steps: the agent writes code, the scanner runs in the loop on the changed manifest items, findings are stored in CycloneDX, and the agent remediates by picking a safe version or flagging for review."
    >
        <circle
            cx="280"
            cy="260"
            r="170"
            class="track"
        />
        <circle
            cx="280"
            cy="260"
            r="170"
            class="orbit"
        />
        <g
            v-for="s in steps"
            :key="s.n"
        >
            <rect
                class="step"
                :x="s.x"
                :y="s.y"
                width="180"
                height="60"
                rx="10"
            />
            <text
                :x="s.x + 90"
                :y="s.y + 26"
                font-size="13.5"
                font-weight="700"
                text-anchor="middle"
            >{{ s.n }} · {{ s.title }}</text>
            <text
                class="m mu"
                :x="s.x + 90"
                :y="s.y + 46"
                font-size="10.5"
                text-anchor="middle"
            >{{ s.note }}</text>
        </g>
        <text
            class="m hub"
            x="280"
            y="256"
            font-size="13"
            font-weight="700"
            text-anchor="middle"
        >exit 0 or 1</text>
        <text
            class="m mu"
            x="280"
            y="276"
            font-size="11"
            text-anchor="middle"
        >one JSON answer</text>
    </svg>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;
@use "cs-svg" as cs;

// Drawn for a cream band.
.cs-loop {
    @include cs.svg-light;

    .track { fill: none; stroke: mk.$hair; stroke-width: 2; }

    .orbit {
        fill: none;
        stroke: var(--vx-mint-strong);
        stroke-width: 3;
        stroke-linecap: round;
        stroke-dasharray: 40 1028;
        transform-origin: 280px 260px;
        animation: cs-orbit 6s linear infinite;

        @media (prefers-reduced-motion: reduce) { animation: none; }
    }

    .step { fill: var(--vx-white); stroke: var(--vx-mint-strong); }
    .hub { fill: mk.$mint-on-light; }
}

@keyframes cs-orbit { to { transform: rotate(360deg); } }
</style>
