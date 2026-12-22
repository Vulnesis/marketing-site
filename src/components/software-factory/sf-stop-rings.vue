<script setup lang="ts">
// The five stops as rings of reach around one sandbox machine, with a second host joined by
// the A2A relay. Pick a stop and the rings it halts turn coral, and the readout says where the
// control is, what it halts and what keeps working. The A2A blackout cuts the relay instead of
// a ring. The stops, the geometry and the rule (`haltedRings`, `relayRuns`) are in
// @shared/pix-pocket. Messages move along the relay once the figure scrolls into view, and stay
// still under prefers-reduced-motion. Used on /features/software-factory#call and the
// Strix Personal Assistant article.
import { computed, ref } from 'vue'
import { PIX_DIAGRAM as D, PIX_PHONES, PIX_RINGS, PIX_STOPS, PIX_STOP_WHERE_LABEL, haltedRings, relayRuns, ringLabelY, type PixStopId } from '@shared/pix-pocket'
import SfShots from './sf-shots.vue'
import { useSfMotion } from './use-sf-motion'

withDefaults(defineProps<{

    /** Shows the cockpit capture with the pause and blackout buttons under the readout. */
    withCapture?: boolean
}>(), { withCapture: false })

const emit = defineEmits<{ interact: [name: string, detail: string] }>()

const CAPTURE_NOTE = `The pause and the A2A blackout sit at the top of the cockpit on a phone. The kill switch is at the top of Settings, and Stop machine is on Keleustes Sandboxes.`
const captureShown = ref<boolean>(false)

const root = ref<HTMLElement | null>(null)
const { animate } = useSfMotion(root)

const picked = ref<PixStopId>(`session`)

const stop = computed(() => PIX_STOPS.find(s => s.id === picked.value) ?? PIX_STOPS[0])
const halted = computed<Set<number>>(() => new Set(haltedRings(picked.value)))
const relay = computed<boolean>(() => relayRuns(picked.value))

const linkFrom = D.cx + PIX_RINGS[PIX_RINGS.length - 1].r
const linkTo = D.hostX - D.hostR
const linkMid = (linkFrom + linkTo) / 2

const pick = (id: PixStopId): void => {
    picked.value = id
    emit(`interact`, `stop_rings`, id)
}

const ARIA = computed<string>(() => {
    const rings = PIX_RINGS.filter(r => halted.value.has(r.ring)).map(r => r.label.toLowerCase())
    const what = rings.length ? `It halts: ${rings.join(`; `)}.` : `It halts no ring on the machine.`

    return `One sandbox machine drawn as four rings of reach, from one session to the sandbox container, joined to another host by the A2A relay. Selected: ${stop.value.label}. ${what} The A2A relay ${relay.value ? `keeps running` : `is cut`}.`
})
</script>

<template>
    <figure
        ref="root"
        class="sfr"
    >
        <ul
            class="sf-pills"
            role="group"
            aria-label="Pick a stop"
        >
            <li
                v-for="s in PIX_STOPS"
                :key="s.id"
            >
                <button
                    type="button"
                    class="sf-pill"
                    :class="{ 'sf-pill--switch': s.where !== 'voice' }"
                    :aria-pressed="picked === s.id"
                    @click="pick(s.id)"
                >
                    {{ s.label }}
                </button>
            </li>
        </ul>

        <div class="sfr__body">
            <div class="sf-scroll">
                <svg
                    :viewBox="`0 0 ${D.width} ${D.height}`"
                    role="img"
                    :aria-label="ARIA"
                >
                    <g
                        v-for="r in [...PIX_RINGS].reverse()"
                        :key="r.ring"
                        class="ring"
                        :class="{ 'is-halted': halted.has(r.ring) }"
                    >
                        <circle
                            class="ring__c"
                            :cx="D.cx"
                            :cy="D.cy"
                            :r="r.r"
                        />
                        <text
                            class="ring__t t-mid"
                            :x="D.cx"
                            :y="ringLabelY(r)"
                            :font-size="D.labelSize"
                        >
                            {{ r.label }}
                        </text>
                    </g>

                    <g
                        class="relay"
                        :class="{ 'is-cut': !relay, 'is-moving': animate && relay }"
                    >
                        <line
                            class="relay__line"
                            :x1="linkFrom"
                            :y1="D.cy"
                            :x2="linkTo"
                            :y2="D.cy"
                        />
                        <line
                            class="relay__msgs"
                            :x1="linkFrom"
                            :y1="D.cy"
                            :x2="linkTo"
                            :y2="D.cy"
                        />
                        <text
                            class="relay__t t-mid"
                            :x="linkMid"
                            :y="D.cy - 18"
                            :font-size="D.labelSize"
                        >
                            A2A relay
                        </text>
                        <text
                            v-if="!relay"
                            class="relay__cut t-mid"
                            :x="linkMid"
                            :y="D.cy + 34"
                            :font-size="D.labelSize"
                        >
                            cut
                        </text>
                        <path
                            v-if="!relay"
                            class="relay__x"
                            :d="`M ${linkMid - 9} ${D.cy - 9} L ${linkMid + 9} ${D.cy + 9} M ${linkMid + 9} ${D.cy - 9} L ${linkMid - 9} ${D.cy + 9}`"
                        />
                    </g>

                    <g class="host">
                        <circle
                            class="host__c"
                            :cx="D.hostX"
                            :cy="D.cy"
                            :r="D.hostR"
                        />
                        <text
                            class="host__t t-mid"
                            :x="D.hostX"
                            :y="D.cy + 6"
                            :font-size="D.labelSize"
                        >
                            Other host
                        </text>
                    </g>
                </svg>
            </div>

            <div class="sfr__side">
                <div
                    class="sf-readout"
                    aria-live="polite"
                >
                    <p
                        class="sfr__tag"
                        :class="{ 'is-voice': stop.where === 'voice' }"
                    >
                        {{ PIX_STOP_WHERE_LABEL[stop.where] }}
                    </p>
                    <h3>{{ stop.label }}</h3>
                    <p class="sfr__where">
                        {{ stop.place }}
                    </p>
                    <dl class="sfr__dl">
                        <dt class="sfr__halts">
                            Halts
                        </dt>
                        <dd>{{ stop.stops }}</dd>
                        <dt>Keeps working</dt>
                        <dd>{{ stop.keeps }}</dd>
                    </dl>
                </div>
                <div
                    v-if="withCapture"
                    class="sfr__capture"
                    :class="{ 'is-shown': captureShown }"
                >
                    <SfShots
                        :stems="[PIX_PHONES.controls.stem]"
                        @shown="captureShown = true"
                    />
                    <p>{{ CAPTURE_NOTE }}</p>
                </div>
            </div>
        </div>
    </figure>
</template>

<style scoped lang="scss">
@use './sf-figure' as sf;

.sfr {
    @include sf.panel;
    @include sf.pills;
    @include sf.readout;
    @include sf.scroller(560px);
    @include sf.svg-text;
}

.ring__c { fill: sf.mint(5%); stroke: sf.mint(45%); stroke-width: 1.5; transition: fill 0.2s ease, stroke 0.2s ease; }
.ring__t { font-family: var(--font-sans); fill: var(--vx-fg-on-dark-soft); }
.ring.is-halted .ring__c { fill: sf.coral(14%); stroke: var(--vx-coral); stroke-width: 2.5; }
.ring.is-halted .ring__t { fill: var(--vx-cream); font-weight: 600; }

.relay__line { stroke: sf.mint(45%); stroke-width: 2; }
.relay__msgs { stroke: var(--vx-mint); stroke-width: 4; stroke-linecap: round; stroke-dasharray: 2 22; }
.relay__t, .host__t { font-family: var(--font-sans); fill: var(--vx-bone); }
.relay.is-moving .relay__msgs { animation: sfr-flow 1.6s linear infinite; }
.relay.is-cut .relay__line { stroke: sf.coral(50%); stroke-dasharray: 6 8; }
.relay.is-cut .relay__msgs { opacity: 0; }
.relay__x { stroke: var(--vx-coral); stroke-width: 3; stroke-linecap: round; }
.relay__cut { font-family: var(--font-mono); fill: var(--vx-coral); }

.host__c { fill: var(--vx-ink-3); stroke: sf.bone(30%); stroke-width: 1.5; }

// Rings on the left and the readout beside them when the panel is wide; stacked when it is not,
// which is the case in an article column as well as on a phone.
.sfr { container-type: inline-size; }

.sfr__body {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 0;
    align-items: start;

    .sf-readout { margin-top: 18px; }
}

@container (min-width: 1000px) {
    .sfr__body {
        grid-template-columns: minmax(0, 1fr) minmax(0, 400px);
        gap: 24px;

        .sf-readout { margin-top: 0; }
    }
}

.sfr__tag {
    margin: 0 0 6px !important;
    font-family: var(--font-mono);
    font-size: 12px;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: var(--vx-sand-amber) !important;

    &.is-voice { color: var(--vx-mint) !important; }
}

.sfr__halts { color: var(--vx-coral) !important; }

.sfr__capture {
    display: none;
    grid-template-columns: 180px minmax(0, 1fr);
    gap: 14px;
    align-items: start;
    margin-top: 16px;

    &.is-shown { display: grid; }

    p { margin: 0; font-size: 13px; line-height: 1.5; color: var(--vx-fg-on-dark-soft); }

    :deep(.sfsh__item) { max-width: none; }
}

.sfr__where { margin: 0 0 10px !important; }

.sfr__dl {
    display: grid;
    grid-template-columns: max-content minmax(0, 1fr);
    gap: 6px 14px;
    margin: 0;

    dt { font-family: var(--font-mono); font-size: 12px; letter-spacing: 0.08em; text-transform: uppercase; color: var(--vx-mint); padding-top: 3px; }
    dd { margin: 0; color: var(--vx-fg-on-dark-soft); }

    @media (max-width: 520px) { grid-template-columns: minmax(0, 1fr); }
}

@keyframes sfr-flow {
    to { stroke-dashoffset: -24; }
}

@media (prefers-reduced-motion: reduce) {
    .ring__c { transition: none; }
    .relay.is-moving .relay__msgs { animation: none; }
}
</style>
