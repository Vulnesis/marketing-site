<script setup lang="ts">
// The same ten findings ranked three ways (vendor CVSS, EPSS, the organisation's
// own strategy), drawn from the ranking capture. Lines join each finding across
// the columns; the malicious package is traced from last to first.
import { THREE_WAY, THREE_WAY_TRACED, type ThreeWayRow } from '@/shared/risk-strategy-demo'

interface Column {
    key: 'cvss' | 'epss' | 'strategy'
    title: string
    blurb: string
    x: number
    rows: readonly ThreeWayRow[]
}

const ROW_H = 40
const STEP = 50
const COL_W = 340
const GAP = 62

const columns: Column[] = [
    { key: 'cvss', title: 'Vendor CVSS', blurb: 'Someone else\'s score, assigned once, before anyone saw your estate.', x: 0, rows: THREE_WAY.cvss },
    { key: 'epss', title: 'EPSS', blurb: 'The odds an exploit shows up in the next 30 days. Says nothing about impact.', x: COL_W + GAP, rows: THREE_WAY.epss },
    { key: 'strategy', title: 'Exploit driven', blurb: 'Your organisation\'s own order, rule by rule.', x: (COL_W + GAP) * 2, rows: THREE_WAY.strategy },
]

const rowY = (i: number): number => 2 + i * STEP
const midY = (i: number): number => rowY(i) + ROW_H / 2

interface Link {
    d: string
    hot: boolean
}

const links: Link[] = [0, 1].flatMap(c => {
    const from = columns[c]
    const to = columns[c + 1]
    const x1 = from.x + COL_W
    const x2 = to.x

    return from.rows.map((row, i) => {
        const j = to.rows.findIndex(r => r.id === row.id)
        const mx = (x1 + x2) / 2

        return { d: `M ${x1} ${midY(i)} C ${mx} ${midY(i)}, ${mx} ${midY(j)}, ${x2} ${midY(j)}`, hot: row.id === THREE_WAY_TRACED }
    })
})

const width = (COL_W + GAP) * 2 + COL_W
const height = rowY(10)
</script>

<template>
    <figure class="r3">
        <div class="r3__heads">
            <div
                v-for="c in columns"
                :key="c.key"
            >
                <h3>{{ c.title }}</h3>
                <p>{{ c.blurb }}</p>
            </div>
        </div>
        <svg
            class="r3__svg"
            :viewBox="`0 0 ${width} ${height}`"
            role="img"
            aria-label="Ten findings from one organisation ranked three ways: vendor CVSS, EPSS, and the organisation's own exploit driven strategy. The malicious package GCVE-110-NPM-2026-001552 is tenth by CVSS, ninth by EPSS and first in the strategy."
        >
            <path
                v-for="(l, i) in links"
                :key="i"
                class="r3__link"
                :class="{ 'r3__link--hot': l.hot }"
                :d="l.d"
            />
            <g
                v-for="c in columns"
                :key="c.key"
            >
                <g
                    v-for="(r, i) in c.rows"
                    :key="r.id"
                    class="r3__row"
                    :class="{ 'r3__row--hot': r.id === THREE_WAY_TRACED }"
                >
                    <rect
                        :x="c.x"
                        :y="rowY(i)"
                        :width="COL_W"
                        :height="ROW_H"
                        rx="6"
                    />
                    <rect
                        class="r3__bar"
                        :x="c.x"
                        :y="rowY(i)"
                        width="4"
                        :height="ROW_H"
                    />
                    <text
                        class="r3__n"
                        :x="c.x + 14"
                        :y="c.key === 'strategy' ? rowY(i) + 18 : rowY(i) + 25"
                    >{{ i + 1 }}</text>
                    <text
                        :class="r.score ? 'r3__s' : 'r3__none'"
                        :x="c.x + 40"
                        :y="c.key === 'strategy' ? rowY(i) + 18 : rowY(i) + 25"
                    >{{ r.score || r.note }}</text>
                    <text
                        class="r3__id"
                        :x="c.x + (c.key === 'strategy' ? 100 : 108)"
                        :y="c.key === 'strategy' ? rowY(i) + 18 : rowY(i) + 25"
                    >{{ r.id }}</text>
                    <text
                        v-if="c.key === 'strategy'"
                        class="r3__note"
                        :x="c.x + 40"
                        :y="rowY(i) + 33"
                    >{{ r.note }}</text>
                </g>
            </g>
        </svg>
        <figcaption class="r3__cap">
            Same ten findings, three orderings. The traced row is a malicious package: vendor CVSS has no score for it at
            all, so it sits <b>last of ten</b>. This organisation's strategy puts it <b>first</b>. Two findings carry no
            vendor CVSS and four carry no EPSS, so a score-sorted queue has nothing to rank them by.
        </figcaption>
    </figure>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;

.r3 { margin: 0; overflow-x: auto; }

.r3__heads {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 24px;
    margin-bottom: 10px;

    h3 { margin: 0; font-family: mk.$display; font-size: 22px; font-weight: 400; line-height: 1.15; color: var(--vx-ink); }
    p { margin: 2px 0 0; font-size: 0.8rem; line-height: 1.45; color: var(--vx-fg-muted); }
}

.r3__svg { display: block; width: 100%; height: auto; }

.r3__row {
    rect { fill: var(--vx-white); stroke: mk.$hair; }
    .r3__bar { fill: mk.ink(24%); stroke: none; }
    text { font-family: var(--font-mono); font-size: 13px; fill: var(--vx-ink); }
}

.r3__row--hot {
    rect { stroke: var(--vx-coral); stroke-width: 1.6; }
    .r3__bar { fill: var(--vx-coral); }
    .r3__id { font-weight: 700; }
}

.r3__n { fill: var(--vx-fg-muted) !important; font-size: 12px !important; }
.r3__s { font-weight: 700; }
.r3__none { fill: var(--vx-fg-muted) !important; font-style: italic; }
.r3__note { font-family: var(--font-sans) !important; font-size: 10.5px !important; fill: var(--vx-fg-muted) !important; }

.r3__link { fill: none; stroke: mk.$hair; stroke-width: 1.4; }

.r3__link--hot {
    stroke: var(--vx-coral);
    stroke-width: 3;
    stroke-dasharray: 600;
    stroke-dashoffset: 600;
    animation: r3-trace 1.6s 0.3s ease forwards;
}

@keyframes r3-trace { to { stroke-dashoffset: 0; } }

.r3__cap {
    margin-top: 12px;
    font-size: 0.86rem;
    line-height: 1.6;
    color: var(--vx-fg-muted);

    b { color: var(--vx-ink); }
}

@media (prefers-reduced-motion: reduce) {
    .r3__link--hot { animation: none; stroke-dashoffset: 0; }
}

// Below this width the three columns stop being legible, so the figure scrolls sideways.
@media (max-width: 900px) {
    .r3__heads { display: none; }
    .r3__svg { min-width: 860px; }
}
</style>
