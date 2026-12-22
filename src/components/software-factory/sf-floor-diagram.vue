<script setup lang="ts">
// The factory floor: a GitHub event rides one belt through nine stations inside the Strix
// Sandbox and leaves as an output, with the record kept for the people who own the repositories. Decide,
// gate and approve are drawn as diamonds because each is a switch where a run can branch,
// stop or wait. The stations come from FACTORY_STATIONS in @shared/software-factory, the
// same list the crawler copy renders. The packet on the belt starts on scroll-in and is
// not drawn under prefers-reduced-motion.
import { computed, ref } from 'vue'
import { FACTORY_STATIONS, stationById, type StationId } from '@shared/software-factory'
import { useSfMotion } from './use-sf-motion'

const emit = defineEmits<{ interact: [name: string, detail: string] }>()

const root = ref<HTMLElement | null>(null)
const { animate } = useSfMotion(root)
const selected = ref<StationId>(`decide`)

const PITCH = 100
const FIRST = 236
const BELT_Y = 230

const stations = FACTORY_STATIONS.map((s, i) => ({ ...s, cx: FIRST + i * PITCH, n: i + 1 }))
const current = computed(() => stationById(selected.value))

const GLYPHS: Record<StationId, string> = {
    trigger: `M13 2 L5 14 H11 L10 22 L19 9 H13 Z`,
    read: `M4 6 C4 3 20 3 20 6 V18 C20 21 4 21 4 18 Z M4 6 C4 9 20 9 20 6 M4 12 C4 15 20 15 20 12`,
    scan: `M10 3 A7 7 0 1 1 9.99 3 M15 15 L21 21`,
    decide: `M4 12 H10 L16 6 H21 M10 12 L16 18 H21`,
    work: `M8 7 L3 12 L8 17 M16 7 L21 12 L16 17 M14 5 L10 19`,
    gate: `M12 3 L20 6 V12 C20 17 16 20 12 21 C8 20 4 17 4 12 V6 Z M8 12 L11 15 L16 9`,
    approve: `M12 4 A3.5 3.5 0 1 1 11.99 4 M5 21 C5 15 19 15 19 21`,
    output: `M5 12 H19 M13 6 L19 12 L13 18`,
    evidence: `M10 14 L14 10 M8 12 L6 14 A3 3 0 0 0 10 18 L12 16 M16 12 L18 10 A3 3 0 0 0 14 6 L12 8`,
}

const SPURS: Partial<Record<StationId, string[]>> = {
    decide: [`below threshold or abstain:`, `escalate, retry, fall back, end`],
    gate: [`on fail:`, `return to crew, end, ask`],
    approve: [`until an approver answers:`, `the run waits`],
}

const SPUR_ANCHOR: Partial<Record<StationId, `start` | `end`>> = { decide: `end`, gate: `end`, approve: `start` }

const pick = (id: StationId): void => {
    selected.value = id
    emit(`interact`, `floor_station`, id)
}

const diamond = (cx: number): string => `${cx},${BELT_Y - 44} ${cx + 46},${BELT_Y} ${cx},${BELT_Y + 44} ${cx - 46},${BELT_Y}`

const ARIA = `The factory floor. A GitHub event enters the Keleustes Sandbox and passes nine stations in order: trigger, context, scan, decide, work, gate, approve, output and evidence. Decide, gate and approve are switches where a run can branch, stop or wait. The output leaves as a draft pull request, comment, TEA publish, notification or VEX statement, and the record of the run is kept and can be verified.`
</script>

<template>
    <figure
        ref="root"
        class="sff"
        :class="{ 'is-live': animate }"
    >
        <p class="sf-group-label">
            Stations
        </p>
        <ul
            class="sf-pills"
            role="group"
            aria-label="Factory stations"
        >
            <li
                v-for="s in stations"
                :key="s.id"
            >
                <button
                    type="button"
                    class="sf-pill"
                    :class="{ 'sf-pill--switch': s.kind === 'switch' }"
                    :aria-pressed="selected === s.id"
                    @click="pick(s.id)"
                >
                    {{ s.n }} {{ s.label }}
                </button>
            </li>
        </ul>

        <div class="sf-scroll">
            <svg
                viewBox="0 0 1240 520"
                role="img"
                :aria-label="ARIA"
            >
                <!-- Outside the machine -->
                <g>
                    <rect
                        class="box"
                        x="6"
                        y="186"
                        width="120"
                        height="88"
                        rx="12"
                    />
                    <text
                        class="t-strong t-mid"
                        x="66"
                        y="226"
                    >
                        GitHub
                    </text>
                    <text
                        class="t-mono t-mid"
                        x="66"
                        y="246"
                    >
                        event in
                    </text>
                    <rect
                        class="box"
                        x="1114"
                        y="186"
                        width="120"
                        height="88"
                        rx="12"
                    />
                    <text
                        class="t-strong t-mid"
                        x="1174"
                        y="222"
                    >
                        GitHub
                    </text>
                    <text
                        class="t-mono t-mid"
                        x="1174"
                        y="242"
                    >
                        and people
                    </text>
                    <text
                        class="t-mono t-mid"
                        x="1174"
                        y="260"
                    >
                        outputs
                    </text>
                </g>

                <!-- The Keleustes Sandbox -->
                <rect
                    class="sandbox"
                    x="150"
                    y="40"
                    width="940"
                    height="350"
                    rx="26"
                />
                <text
                    class="t-strong t-mint"
                    x="176"
                    y="76"
                >
                    Keleustes Sandbox
                </text>
                <text
                    class="t-mono"
                    x="176"
                    y="96"
                >
                    isolated machine, egress controlled
                </text>

                <!-- Belt -->
                <path
                    class="belt"
                    :d="`M 126 ${BELT_Y} H 1114`"
                />
                <path
                    class="belt-flow"
                    :d="`M 126 ${BELT_Y} H 1114`"
                />
                <path
                    class="belt-arrow"
                    :d="`M 1104 ${BELT_Y - 7} L 1114 ${BELT_Y} L 1104 ${BELT_Y + 7}`"
                />

                <!-- Stores -->
                <rect
                    class="box box--store"
                    x="300"
                    y="432"
                    width="770"
                    height="70"
                    rx="14"
                />
                <text
                    class="t-strong t-mid"
                    x="685"
                    y="462"
                >
                    The record
                </text>
                <text
                    class="t-mono t-mid"
                    x="685"
                    y="484"
                >
                    events, traces, evidence files and the ledger, readable and verifiable
                </text>
                <path
                    class="tether"
                    :d="`M ${stations[1].cx} 432 V 392`"
                />
                <path
                    class="tether-head"
                    :d="`M ${stations[1].cx - 6} 402 L ${stations[1].cx} 392 L ${stations[1].cx + 6} 402`"
                />
                <text
                    class="t-mono"
                    :x="stations[1].cx + 12"
                    y="416"
                >
                    reads history
                </text>
                <path
                    class="tether"
                    :d="`M ${stations[8].cx} 392 V 432`"
                />
                <path
                    class="tether-head"
                    :d="`M ${stations[8].cx - 6} 422 L ${stations[8].cx} 432 L ${stations[8].cx + 6} 422`"
                />
                <text
                    class="t-mono"
                    :x="stations[8].cx - 12"
                    y="416"
                    text-anchor="end"
                >
                    writes the record
                </text>

                <!-- Stations -->
                <g
                    v-for="s in stations"
                    :key="s.id"
                    class="stn"
                    :class="{ 'is-active': selected === s.id, 'is-switch': s.kind === 'switch' }"
                    @click="pick(s.id)"
                >
                    <polygon
                        v-if="s.kind === 'switch'"
                        class="stn__shape"
                        :points="diamond(s.cx)"
                    />
                    <rect
                        v-else
                        class="stn__shape"
                        :x="s.cx - 42"
                        :y="BELT_Y - 42"
                        width="84"
                        height="84"
                        rx="14"
                    />
                    <path
                        class="stn__glyph"
                        :d="GLYPHS[s.id]"
                        :transform="`translate(${s.cx - 16} ${BELT_Y - 16}) scale(1.33)`"
                    />
                    <text
                        class="t-label t-mid stn__label"
                        :x="s.cx"
                        :y="BELT_Y - 58"
                    >
                        {{ s.n }} {{ s.label }}
                    </text>
                </g>

                <!-- What a switch can do besides pass -->
                <g
                    v-for="s in stations.filter(x => x.kind === 'switch')"
                    :key="`spur-${s.id}`"
                >
                    <path
                        class="spur"
                        :d="`M ${s.cx} ${BELT_Y + 46} C ${s.cx} ${BELT_Y + 70}, ${s.cx + 10} ${BELT_Y + 84}, ${s.cx + 10} ${BELT_Y + 96}`"
                    />
                    <circle
                        class="spur-end"
                        :cx="s.cx + 10"
                        :cy="BELT_Y + 100"
                        r="5"
                    />
                    <text
                        class="t-mono t-small"
                        :x="s.cx + 10"
                        :text-anchor="SPUR_ANCHOR[s.id]"
                        :y="BELT_Y + 122"
                    >
                        {{ SPURS[s.id]?.[0] }}
                    </text>
                    <text
                        class="t-mono t-small"
                        :x="s.cx + 10"
                        :text-anchor="SPUR_ANCHOR[s.id]"
                        :y="BELT_Y + 138"
                    >
                        {{ SPURS[s.id]?.[1] }}
                    </text>
                </g>

                <!-- The packet -->
                <circle
                    v-if="animate"
                    class="packet"
                    r="8"
                    cy="0"
                    cx="0"
                >
                    <animateMotion
                        :path="`M 126 ${BELT_Y} H 1114`"
                        dur="12s"
                        repeatCount="indefinite"
                    />
                </circle>
            </svg>
        </div>

        <div
            class="sf-readout"
            aria-live="polite"
        >
            <h3>{{ current.label }}: {{ current.title }}</h3>
            <p>{{ current.body }}</p>
            <p
                v-if="current.kind === 'switch'"
                class="sf-caption"
            >
                This is a switch. A run can branch, stop or wait here.
            </p>
            <ul class="sf-tags">
                <li
                    v-for="e in current.examples"
                    :key="e"
                >
                    {{ e }}
                </li>
            </ul>
        </div>
    </figure>
</template>

<style scoped lang="scss">
@use './sf-figure' as sf;

.sff {
    @include sf.panel;
    @include sf.pills;
    @include sf.readout;
    @include sf.scroller(1000px);
    @include sf.svg-text;
}

.box { fill: var(--vx-ink-3); stroke: sf.mint(30%); stroke-width: 1.5; }
.box--store { stroke-dasharray: 6 5; }
.sandbox { fill: sf.mint(8%); stroke: var(--vx-mint); stroke-width: 2; stroke-dasharray: 10 6; }
.belt { fill: none; stroke: sf.bone(25%); stroke-width: 6; stroke-linecap: round; }
.belt-flow { fill: none; stroke: var(--vx-mint); stroke-width: 2; stroke-dasharray: 3 14; stroke-linecap: round; }
.belt-arrow { fill: none; stroke: sf.bone(55%); stroke-width: 3; stroke-linecap: round; stroke-linejoin: round; }
.tether { fill: none; stroke: sf.mint(60%); stroke-width: 2; stroke-dasharray: 4 4; }
.tether-head { fill: none; stroke: sf.mint(60%); stroke-width: 2; }
.spur { fill: none; stroke: var(--vx-sand-amber); stroke-width: 2; stroke-dasharray: 4 4; }
.spur-end { fill: var(--vx-sand-amber); }
.packet { fill: var(--vx-mint); filter: drop-shadow(0 0 6px var(--vx-mint)); }

.stn { cursor: pointer; }
.stn__shape { fill: var(--vx-ink-3); stroke: sf.mint(55%); stroke-width: 2; transition: fill 0.15s ease, stroke 0.15s ease; }
.stn.is-switch .stn__shape { stroke: var(--vx-sand-amber); }
.stn__glyph { fill: none; stroke: var(--vx-mint); stroke-width: 1.6; stroke-linecap: round; stroke-linejoin: round; }
.stn.is-switch .stn__glyph { stroke: var(--vx-sand-amber); }
.stn:hover .stn__shape { fill: sf.mint(12%); }
.stn.is-active .stn__shape { fill: sf.mint(22%); stroke: var(--vx-mint); stroke-width: 3; }
.stn.is-switch.is-active .stn__shape { fill: sf.amber(22%); stroke: var(--vx-sand-amber); }
.stn.is-active .stn__label { fill: var(--vx-cream); font-weight: 600; }

.is-live .belt-flow { animation: sff-flow 1.4s linear infinite; }

@keyframes sff-flow { to { stroke-dashoffset: -34; } }

@media (prefers-reduced-motion: reduce) {
    .is-live .belt-flow { animation: none; }
    .stn__shape { transition: none; }
}
</style>
