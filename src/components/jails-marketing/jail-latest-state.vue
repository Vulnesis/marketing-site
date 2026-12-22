<script setup lang="ts">
// "Only the newest result of each tool counts, per category": fourteen days of
// scans in four categories with the newest of each circled. Secrets was last
// scanned nine days ago, outside the seven day window, so its rules report
// indeterminate instead of grading old evidence.
interface Lane {
    name: string
    older: number[]
    newest: number
    stale: boolean
}

// x positions: 540 is fourteen days ago, 840 is seven, 1140 is now.
const lanes: Lane[] = [
    { name: 'Supply chain', older: [560, 660, 760, 860, 960, 1060], newest: 1110, stale: false },
    { name: 'Static analysis', older: [600, 800, 1000], newest: 1080, stale: false },
    { name: 'Infrastructure', older: [700], newest: 900, stale: false },
    { name: 'Secrets', older: [560, 640], newest: 740, stale: true },
]

const y = (i: number): number => 70 + i * 54
</script>

<template>
    <svg
        class="jls"
        viewBox="0 0 1200 300"
        role="img"
        aria-label="Fourteen days of scans in four categories. The newest result of each is circled. Supply chain, static analysis and infrastructure are inside the seven day window. Secrets was last scanned nine days ago, outside the window, so its rules report indeterminate instead of grading old evidence."
    >
        <rect
            class="jls__win"
            x="840"
            y="20"
            width="300"
            height="230"
            rx="8"
        />
        <text
            class="jls__m jls__m--acc"
            x="852"
            y="40"
        >staleness window, 7 days</text>
        <line
            class="jls__now"
            x1="1140"
            y1="14"
            x2="1140"
            y2="262"
        />
        <text
            class="jls__m"
            x="1140"
            y="284"
            text-anchor="middle"
        >now</text>
        <text
            class="jls__m jls__m--mu"
            x="840"
            y="284"
            text-anchor="middle"
        >7 days ago</text>
        <text
            class="jls__m jls__m--mu"
            x="540"
            y="284"
            text-anchor="middle"
        >14 days ago</text>
        <g
            v-for="(l, i) in lanes"
            :key="l.name"
        >
            <text
                class="jls__name"
                x="0"
                :y="y(i) + 4"
            >{{ l.name }}</text>
            <line
                class="jls__lane"
                x1="180"
                :y1="y(i)"
                x2="1140"
                :y2="y(i)"
            />
            <circle
                v-for="x in l.older"
                :key="x"
                class="jls__old"
                :cx="x"
                :cy="y(i)"
                r="6"
            />
            <circle
                :class="l.stale ? 'jls__new jls__new--stale' : 'jls__new'"
                :cx="l.newest"
                :cy="y(i)"
                r="10"
            />
            <text
                v-if="l.stale"
                class="jls__m jls__m--warn"
                :x="l.newest + 20"
                :y="y(i) + 5"
            >9 days old, indeterminate</text>
        </g>
        <text
            class="jls__m jls__m--ok"
            x="1110"
            y="54"
            text-anchor="middle"
        >newest</text>
    </svg>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;

// Drawn for a cream band. Amber marks the stale lane, which is also labelled.
.jls { display: block; width: 100%; height: auto; margin-top: 36px; }
.jls__win { fill: var(--vx-mint-12); stroke: var(--vx-mint-strong); stroke-dasharray: 5 5; }
.jls__now { stroke: var(--vx-ink); stroke-width: 2; }
.jls__lane { stroke: mk.$hair; }
.jls__old { fill: var(--vx-ink-20); }
.jls__new { fill: var(--vx-mint-strong); stroke: var(--vx-cream); stroke-width: 2; }
.jls__new--stale { fill: var(--vx-sand-amber); }
.jls__name { font-family: mk.$sans; font-size: 14px; font-weight: 600; fill: var(--vx-ink); }
.jls__m { font-family: mk.$mono; font-size: 11px; fill: var(--vx-ink); }
.jls__m--mu { fill: var(--vx-fg-muted); }
.jls__m--acc { fill: mk.$mint-on-light; }
.jls__m--ok { fill: mk.$mint-on-light; }
.jls__m--warn { fill: var(--vx-ink); font-size: 12px; }
</style>
