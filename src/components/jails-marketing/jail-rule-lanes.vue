<script setup lang="ts">
// "Four kinds of rule, one shape": every kind passes through the same three
// stages (select a population, aggregate it, compare to a threshold), drawn as
// four lanes so the shared shape is the first thing a reader sees.
interface Lane {
    kind: string
    colour: string
    select: [string, string]
    aggregate: string
    compare: string
}

const lanes: Lane[] = [
    { kind: 'VULN', colour: 'var(--vx-coral)', select: ['open findings: severity, KEV, malicious,', 'fix, reachable, direct, not test code'], aggregate: 'count, or count past SLA', compare: 'more than 0, block' },
    { kind: 'EOL', colour: 'var(--vx-sand-amber)', select: ['latest dependency set joined to', 'lifecycle data, by proximity bucket'], aggregate: 'count, or days past EOL', compare: 'at critical severity, warn' },
    { kind: 'GOAL', colour: 'var(--vx-sand)', select: ['a glob over package URLs, names,', 'finding ids or rule ids'], aggregate: 'count, with an optional ratchet', compare: '0 by 1 December, then block' },
    { kind: 'HYGIENE', colour: 'var(--vx-mint)', select: ['secrets, licence, IaC, containers,', 'malware'], aggregate: 'count per category', compare: 'category secrets, more than 0' },
]

const laneY = (i: number): number => 95 + i * 95
</script>

<template>
    <svg
        class="jrl"
        viewBox="0 0 1200 430"
        role="img"
        aria-label="Four lanes, VULN, EOL, GOAL and HYGIENE, pass through the same three stages: select a population, aggregate it, compare to a threshold. VULN selects open findings and counts them, or counts those past SLA. EOL joins the latest dependency set to lifecycle data. GOAL globs over package URLs, names, finding ids or rule ids, with an optional ratchet. HYGIENE counts secrets, licence, IaC, container and malware findings per category."
    >
        <rect
            v-for="(s, i) in [[200, 300], [560, 280], [900, 290]]"
            :key="i"
            class="jrl__stage"
            :x="s[0]"
            y="10"
            :width="s[1]"
            height="410"
            rx="14"
        />
        <text
            class="jrl__cap"
            x="218"
            y="38"
        >1 · SELECT A POPULATION</text>
        <text
            class="jrl__cap"
            x="578"
            y="38"
        >2 · AGGREGATE</text>
        <text
            class="jrl__cap"
            x="918"
            y="38"
        >3 · COMPARE TO A THRESHOLD</text>
        <g
            v-for="(l, i) in lanes"
            :key="l.kind"
        >
            <path
                class="jrl__wire"
                :d="`M 150 ${laneY(i)} L 1170 ${laneY(i)}`"
            />
            <path
                class="jrl__flow"
                :d="`M 150 ${laneY(i)} L 1170 ${laneY(i)}`"
                pathLength="600"
                :style="{ stroke: l.colour, animationDelay: `${i * 0.9}s` }"
            />
            <rect
                x="10"
                :y="laneY(i) - 25"
                width="140"
                height="50"
                rx="10"
                :style="{ fill: `color-mix(in srgb, ${l.colour} 14%, transparent)`, stroke: l.colour }"
            />
            <text
                class="jrl__kind"
                x="80"
                :y="laneY(i) + 6"
                text-anchor="middle"
                :style="{ fill: l.colour }"
            >{{ l.kind }}</text>
            <rect
                class="jrl__cell"
                x="214"
                :y="laneY(i) - 29"
                width="272"
                height="58"
                rx="8"
            />
            <text
                x="226"
                :y="laneY(i) - 6"
            >{{ l.select[0] }}</text>
            <text
                class="jrl__mu"
                x="226"
                :y="laneY(i) + 13"
            >{{ l.select[1] }}</text>
            <rect
                class="jrl__cell"
                x="574"
                :y="laneY(i) - 25"
                width="252"
                height="50"
                rx="8"
            />
            <text
                class="jrl__mono"
                x="586"
                :y="laneY(i) + 5"
            >{{ l.aggregate }}</text>
            <rect
                class="jrl__cell"
                x="914"
                :y="laneY(i) - 25"
                width="262"
                height="50"
                rx="8"
            />
            <text
                class="jrl__mono"
                x="926"
                :y="laneY(i) + 5"
            >{{ l.compare }}</text>
        </g>
    </svg>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;

// Drawn for an ink band.
.jrl { display: block; width: 100%; height: auto; margin-top: 40px; }
.jrl text { font-family: mk.$sans; font-size: 12.5px; fill: var(--vx-bone); }
.jrl__cap { font-family: mk.$mono !important; font-size: 11px !important; letter-spacing: 0.08em; fill: mk.$on-dark-faint !important; }
.jrl__stage { fill: mk.bone(4%); stroke: var(--vx-hairline-on-dark); }
.jrl__cell { fill: var(--vx-ink-3); stroke: var(--vx-hairline-on-dark); }
.jrl__mu { fill: mk.$on-dark-faint !important; }
.jrl__mono { font-family: mk.$mono !important; }
.jrl__kind { font-family: mk.$mono !important; font-size: 15px !important; font-weight: 500; }
.jrl__wire { fill: none; stroke: var(--vx-hairline-on-dark); stroke-width: 1.4; }

.jrl__flow {
    fill: none;
    stroke-width: 2.4;
    stroke-linecap: round;
    stroke-dasharray: 16 584;
    animation: jrl-flow 3.6s linear infinite;
}

@keyframes jrl-flow {
    from { stroke-dashoffset: 600; }
    to { stroke-dashoffset: 0; }
}

@media (prefers-reduced-motion: reduce) {
    .jrl__flow { animation: none; opacity: 0.4; }
}
</style>
