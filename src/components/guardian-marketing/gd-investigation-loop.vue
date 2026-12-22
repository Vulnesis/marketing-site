<script setup lang="ts">
// The loop a Guardian fire runs, in the shape of the vdb-site graph: a rule tick, the
// trigger's levers drawn as a counter gate, the fire as a FactorySourceEvent with source
// siem, the investigator inside a Keleustes Sandbox outline with a one-way valve to the customer's
// AWS or Cloudflare (reads come out, nothing goes in), the needs_remediation decision with
// two real buttons, the person's gate, the remediator with its two exits, then notify and
// the card, whose rows land back in product_events and close the ring. Stations, routes
// and packet timing are loopLayout, loopRoute and loopPacketTiming in
// @shared/guardian-marketing. The packet runs on scroll-in, pauses at the counter gate and
// the person's gate, and takes the chosen exit; nothing moves under prefers-reduced-motion.
import { computed, ref } from 'vue'
import {
    GD_DECISION,
    GD_LOOP_ARIA,
    LOOP_OUTCOME_WORDS,
    loopLayout,
    loopPacketTiming,
    loopPath,
    loopRoute,
    type LoopLayout,
    type LoopOutcome,
    type LoopPlacedStation,
} from '@shared/guardian-marketing'
import { useSfMotion } from '@/components/software-factory/use-sf-motion'

const emit = defineEmits<{ interact: [name: string, detail: string] }>()

const root = ref<HTMLElement | null>(null)
const { animate } = useSfMotion(root)

const outcome = ref<LoopOutcome>(`remediate`)
const layouts = computed<LoopLayout[]>(() => [loopLayout(`wide`), loopLayout(`tall`)])
const onPath = computed<Set<string>>(() => new Set(loopPath(outcome.value)))
const words = computed(() => LOOP_OUTCOME_WORDS[outcome.value])

const pick = (o: LoopOutcome): void => {
    outcome.value = o
    emit(`interact`, `loop_outcome`, o)
}

const at = (lay: LoopLayout, id: string): LoopPlacedStation => lay.stations.find(s => s.id === id) ?? lay.stations[0]

/** A straight edge between two stations. */
const edge = (lay: LoopLayout, a: string, b: string): string => `M ${at(lay, a).x} ${at(lay, a).y} L ${at(lay, b).x} ${at(lay, b).y}`

const SHARED: [string, string][] = [[`rule`, `gate`], [`gate`, `fire`], [`fire`, `investigator`], [`investigator`, `decision`], [`notify`, `card`]]
const REMEDIATE: [string, string][] = [[`decision`, `approval`], [`approval`, `remediator`], [`remediator`, `output`], [`output`, `notify`]]

const PERSON = `M12 4 A3.5 3.5 0 1 1 11.99 4 M5 21 C5 15 19 15 19 21`
const R = 18

const labelAt = (lay: LoopLayout, s: LoopPlacedStation, line: 0 | 1): { x: number; y: number; mid: boolean } => (lay.kind === `wide`
    ? { x: s.x, y: s.y + R + (line === 0 ? 18 : 34), mid: true }
    : { x: s.x + R + 10, y: s.y + (line === 0 ? -1 : 15), mid: false })

/** The one-way valve: reads leave the cloud account for the sandbox, nothing goes the other way. */
const valve = (lay: LoopLayout): string => {
    const y = lay.cloud.y + lay.cloud.h / 2

    return `M ${lay.cloud.x} ${y} L ${lay.sandbox.x + lay.sandbox.w + 4} ${y}`
}
</script>

<template>
    <figure
        ref="root"
        class="gdl"
        :class="{ 'is-live': animate }"
    >
        <p class="gd-group-label">
            {{ GD_DECISION.name }}: {{ GD_DECISION.question }}
        </p>
        <div
            class="gd-pills"
            role="group"
            aria-label="Decision outcome"
        >
            <button
                v-for="o in GD_DECISION.outcomes"
                :key="o"
                type="button"
                class="gd-pill"
                :class="{ 'gd-pill--switch': o === 'no_change' }"
                :aria-pressed="outcome === o"
                @click="pick(o)"
            >
                {{ LOOP_OUTCOME_WORDS[o].label }}
            </button>
        </div>

        <svg
            v-for="lay in layouts"
            :key="`${lay.kind}-${outcome}`"
            class="gdl__svg"
            :class="`gdl__svg--${lay.kind}`"
            :viewBox="`0 0 ${lay.width} ${lay.height}`"
            role="img"
            :aria-label="GD_LOOP_ARIA"
        >
            <defs>
                <marker
                    :id="`gdl-arrow-${lay.kind}`"
                    viewBox="0 0 10 10"
                    refX="9"
                    refY="5"
                    markerWidth="7"
                    markerHeight="7"
                    orient="auto-start-reverse"
                >
                    <path
                        class="gdl__arrowhead"
                        d="M 0 0 L 10 5 L 0 10 Z"
                    />
                </marker>
            </defs>

            <!-- Edges: the shared run, the remediate branch, the no_change chord, the ring back -->
            <path
                v-for="[a, b] in SHARED"
                :key="`${a}-${b}`"
                class="gdl__edge"
                :d="edge(lay, a, b)"
            />
            <path
                v-for="[a, b] in REMEDIATE"
                :key="`${a}-${b}`"
                class="gdl__edge"
                :class="{ 'is-off': outcome !== 'remediate' }"
                :d="edge(lay, a, b)"
            />
            <path
                class="gdl__edge gdl__chord"
                :class="{ 'is-off': outcome !== 'no_change' }"
                :d="lay.chord"
            />
            <path
                class="gdl__edge gdl__ring"
                :d="lay.ring"
                :marker-end="`url(#gdl-arrow-${lay.kind})`"
            />
            <text
                class="t-mono t-mid t-mint"
                :x="lay.ringLabel.x"
                :y="lay.ringLabel.y"
                :transform="`rotate(${lay.ringLabel.rotate} ${lay.ringLabel.x} ${lay.ringLabel.y})`"
            >
                product_events
            </text>
            <text
                v-for="o in GD_DECISION.outcomes"
                :key="o"
                class="t-mono t-small t-mid"
                :class="o === 'remediate' ? 't-mint' : 't-amber'"
                :x="lay.labels[o].x"
                :y="lay.labels[o].y"
                :transform="`rotate(${lay.labels[o].rotate} ${lay.labels[o].x} ${lay.labels[o].y})`"
            >
                {{ o }}
            </text>

            <!-- The chosen route, lit -->
            <path
                class="gdl__flow"
                :d="loopRoute(lay, outcome)"
            />

            <!-- The Keleustes Sandbox outline and the one-way valve to the cloud account -->
            <rect
                class="gdl__sandbox"
                :x="lay.sandbox.x"
                :y="lay.sandbox.y"
                :width="lay.sandbox.w"
                :height="lay.sandbox.h"
                rx="14"
            />
            <text
                class="t-mono t-small t-mint"
                :x="lay.sandbox.x + 10"
                :y="lay.sandbox.y + 14"
            >
                KELEUSTES SANDBOX
            </text>
            <rect
                class="gdl__cloud"
                :x="lay.cloud.x"
                :y="lay.cloud.y"
                :width="lay.cloud.w"
                :height="lay.cloud.h"
                rx="10"
            />
            <text
                class="t-label t-small t-mid"
                :x="lay.cloud.x + lay.cloud.w / 2"
                :y="lay.cloud.y + 22"
            >
                Your AWS or
            </text>
            <text
                class="t-label t-small t-mid"
                :x="lay.cloud.x + lay.cloud.w / 2"
                :y="lay.cloud.y + 38"
            >
                Cloudflare
            </text>
            <text
                class="t-mono t-small t-mid t-amber"
                :x="lay.cloud.x + lay.cloud.w / 2"
                :y="lay.cloud.y + 56"
            >
                read only
            </text>
            <path
                class="gdl__valve"
                :d="valve(lay)"
                :marker-end="`url(#gdl-arrow-${lay.kind})`"
            />

            <!-- Stations -->
            <g
                v-for="s in lay.stations"
                :key="s.id"
                class="gdl__stn"
                :class="[`gdl__stn--${s.shape}`, { 'is-on': onPath.has(s.id) }]"
            >
                <polygon
                    v-if="s.shape === 'diamond'"
                    class="gdl__node"
                    :points="`${s.x},${s.y - 22} ${s.x + 22},${s.y} ${s.x},${s.y + 22} ${s.x - 22},${s.y}`"
                />
                <rect
                    v-else-if="s.shape === 'gate'"
                    class="gdl__node"
                    :x="s.x - 22"
                    :y="s.y - 16"
                    width="44"
                    height="32"
                    rx="6"
                />
                <circle
                    v-else
                    class="gdl__node"
                    :cx="s.x"
                    :cy="s.y"
                    :r="R"
                />
                <path
                    v-if="s.shape === 'person'"
                    class="gdl__glyph"
                    :d="PERSON"
                    :transform="`translate(${s.x - 12} ${s.y - 12})`"
                />
                <text
                    v-else-if="s.shape === 'gate'"
                    class="t-mono t-small t-mid t-amber"
                    :x="s.x"
                    :y="s.y + 4"
                >
                    N
                </text>
                <text
                    v-else-if="s.shape === 'diamond'"
                    class="t-mono t-small t-mid t-amber"
                    :x="s.x"
                    :y="s.y + 4"
                >
                    ?
                </text>
                <text
                    class="t-strong"
                    :class="{ 't-mid': labelAt(lay, s, 0).mid }"
                    :x="labelAt(lay, s, 0).x"
                    :y="labelAt(lay, s, 0).y"
                >
                    {{ s.label }}
                </text>
                <text
                    class="t-mono"
                    :class="{ 't-mid': labelAt(lay, s, 1).mid }"
                    :x="labelAt(lay, s, 1).x"
                    :y="labelAt(lay, s, 1).y"
                >
                    {{ s.sub }}
                </text>
            </g>

            <!-- The packet: waits at the counter gate and at the person's gate -->
            <circle
                v-if="animate"
                class="gdl__packet"
                r="7"
            >
                <animateMotion
                    :path="loopRoute(lay, outcome)"
                    dur="16s"
                    repeatCount="indefinite"
                    calcMode="linear"
                    :keyPoints="loopPacketTiming(lay, outcome).keyPoints"
                    :keyTimes="loopPacketTiming(lay, outcome).keyTimes"
                />
            </circle>
        </svg>

        <div
            class="gd-readout"
            aria-live="polite"
        >
            <h3>{{ words.label }}</h3>
            <p>{{ words.readout }}</p>
        </div>
    </figure>
</template>

<style scoped lang="scss">
@use './gd-figure' as gd;

.gdl {
    @include gd.panel;
    @include gd.pills;
    @include gd.readout;
    @include gd.svg-text;

    container-type: inline-size;
}

.gdl__svg {
    display: block;
    width: 100%;
    height: auto;
}

.gdl__svg--tall { display: none; }

@container (max-width: 559px) {
    .gdl__svg--wide { display: none; }

    .gdl__svg--tall {
        display: block;
        max-width: 420px;
        margin: 0 auto;
    }
}

.gdl__edge { fill: none; stroke: gd.bone(30%); stroke-width: 4; stroke-linecap: round; stroke-linejoin: round; transition: stroke 0.3s ease; }
.gdl__edge.is-off { stroke: gd.bone(12%); stroke-dasharray: 2 8; }
.gdl__chord { stroke: gd.amber(55%); }
.gdl__ring { stroke: gd.mint(40%); }
.gdl__arrowhead { fill: var(--vx-mint); }

.gdl__flow { fill: none; stroke: var(--vx-mint); stroke-width: 2; stroke-dasharray: 3 12; stroke-linecap: round; stroke-linejoin: round; }
.is-live .gdl__flow { animation: gdl-flow 1.4s linear infinite; }

.gdl__sandbox { fill: gd.mint(6%); stroke: var(--vx-mint); stroke-width: 1.5; stroke-dasharray: 6 6; }
.gdl__cloud { fill: var(--vx-ink-3); stroke: gd.amber(60%); stroke-width: 1.5; }
.gdl__valve { fill: none; stroke: var(--vx-sand-amber); stroke-width: 2; stroke-linecap: round; }

.gdl__node { fill: var(--vx-ink-3); stroke: gd.mint(45%); stroke-width: 2.5; transition: stroke 0.3s ease; }
.gdl__stn.is-on .gdl__node { stroke: var(--vx-mint); }
.gdl__stn--diamond .gdl__node, .gdl__stn--gate .gdl__node { stroke: gd.amber(55%); }
.gdl__stn--diamond.is-on .gdl__node, .gdl__stn--gate.is-on .gdl__node { stroke: var(--vx-sand-amber); }
.gdl__stn--person .gdl__node { fill: gd.amber(16%); stroke: gd.amber(55%); stroke-width: 3; }
.gdl__stn--person.is-on .gdl__node { stroke: var(--vx-sand-amber); }
.gdl__glyph { fill: none; stroke: var(--vx-sand-amber); stroke-width: 1.6; stroke-linecap: round; stroke-linejoin: round; }
.gdl__stn:not(.is-on) .t-strong { fill: gd.bone(55%); }
.gdl__stn:not(.is-on) .t-mono { fill: gd.bone(40%); }

.gdl__packet { fill: var(--vx-mint); filter: drop-shadow(0 0 6px var(--vx-mint)); }

@keyframes gdl-flow { to { stroke-dashoffset: -30; } }

@media (prefers-reduced-motion: reduce) {
    .is-live .gdl__flow { animation: none; }
    .gdl__edge, .gdl__node { transition: none; }
}
</style>
