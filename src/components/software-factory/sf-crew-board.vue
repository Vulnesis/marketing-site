<script setup lang="ts">
// The board and the workforce. Five lanes (review, backlog, done, triage, conflicts) hold
// cards, a band underneath shows the GitHub issue mirror, and a row of crew chips shows who
// works the board. Pick a crew to read its remit. The lanes are BOARD_LANES and the crews
// FACTORY_CREWS in @shared/software-factory. The sample card crosses the lanes once on
// scroll-in and rests in place under prefers-reduced-motion.
import { computed, ref } from 'vue'
import { BOARD_LANES, FACTORY_CREWS } from '@shared/software-factory'
import { useSfMotion } from './use-sf-motion'

const emit = defineEmits<{ interact: [name: string, detail: string] }>()

const root = ref<HTMLElement | null>(null)
const { animate } = useSfMotion(root)
const crew = ref<string>(FACTORY_CREWS[0].name)

const LANE_W = 176
const LANE_GAP = 16

const lanes = BOARD_LANES.map((name, i) => ({ name, x: 20 + i * (LANE_W + LANE_GAP) }))
// The chips share the 960 units under the lanes, whatever the number of crews.
const CHIP_GAP = 12
const CHIP_W = Math.floor((960 - CHIP_GAP * (FACTORY_CREWS.length - 1)) / FACTORY_CREWS.length)
const crews = FACTORY_CREWS.map((c, i) => ({ ...c, x: 20 + i * (CHIP_W + CHIP_GAP) }))
const selected = computed(() => FACTORY_CREWS.find(c => c.name === crew.value) ?? FACTORY_CREWS[0])

const laneX = (name: string): number => lanes.find(l => l.name === name)?.x ?? 0

const pick = (name: string): void => {
    crew.value = name
    emit(`interact`, `crew`, name)
}

const ARIA = `The board has five lanes: review, backlog, done, triage and conflicts. Cards mirror GitHub issues in both directions. ${FACTORY_CREWS.length} crews work the board: ${FACTORY_CREWS.slice(0, -1).map(c => c.name).join(`, `)} and ${FACTORY_CREWS[FACTORY_CREWS.length - 1].name}.`
</script>

<template>
    <figure
        ref="root"
        class="sfb"
        :class="{ 'is-live': animate }"
    >
        <p class="sf-group-label">
            Crews
        </p>
        <ul
            class="sf-pills"
            role="group"
            aria-label="Crews"
        >
            <li
                v-for="c in FACTORY_CREWS"
                :key="c.name"
            >
                <button
                    type="button"
                    class="sf-pill sfb__crew"
                    :aria-pressed="crew === c.name"
                    @click="pick(c.name)"
                >
                    {{ c.name }}
                </button>
            </li>
        </ul>

        <div class="sf-scroll">
            <svg
                viewBox="0 0 1000 440"
                role="img"
                :aria-label="ARIA"
            >
                <g
                    v-for="l in lanes"
                    :key="l.name"
                >
                    <rect
                        class="lane"
                        :x="l.x"
                        y="20"
                        :width="LANE_W"
                        height="250"
                        rx="14"
                    />
                    <text
                        class="t-mono t-mint"
                        :x="l.x + 14"
                        y="46"
                    >
                        {{ l.name }}
                    </text>
                    <g
                        v-for="n in l.name === 'backlog' ? 3 : l.name === 'done' ? 3 : 2"
                        :key="n"
                    >
                        <rect
                            class="card"
                            :x="l.x + 12"
                            :y="62 + (n - 1) * 62"
                            :width="LANE_W - 24"
                            height="52"
                            rx="9"
                        />
                        <circle
                            class="card__dot"
                            :cx="l.x + 28"
                            :cy="80 + (n - 1) * 62"
                            r="4.5"
                        />
                        <rect
                            class="card__bar"
                            :x="l.x + 42"
                            :y="75 + (n - 1) * 62"
                            :width="LANE_W - 82 - (n % 2) * 20"
                            height="8"
                            rx="4"
                        />
                        <rect
                            class="card__bar card__bar--short"
                            :x="l.x + 28"
                            :y="94 + (n - 1) * 62"
                            :width="70 + (n % 3) * 18"
                            height="7"
                            rx="3.5"
                        />
                    </g>
                </g>

                <!-- The sample card, crossing backlog, review, done -->
                <g
                    class="mover"
                    :class="{ 'is-moving': animate }"
                    :style="{ '--from': `${laneX('backlog')}px`, '--mid': `${laneX('review')}px`, '--to': `${laneX('done')}px` }"
                >
                    <rect
                        class="card card--mover"
                        x="12"
                        y="62"
                        :width="LANE_W - 24"
                        height="52"
                        rx="9"
                    />
                    <circle
                        class="card__dot"
                        cx="28"
                        cy="80"
                        r="4.5"
                    />
                    <rect
                        class="card__bar"
                        x="42"
                        y="75"
                        :width="LANE_W - 82"
                        height="8"
                        rx="4"
                    />
                    <rect
                        class="card__bar card__bar--short"
                        x="28"
                        y="94"
                        width="84"
                        height="7"
                        rx="3.5"
                    />
                </g>

                <!-- GitHub issue mirror -->
                <rect
                    class="mirror"
                    x="20"
                    y="292"
                    width="960"
                    height="48"
                    rx="12"
                />
                <text
                    class="t-strong"
                    x="40"
                    y="322"
                >
                    GitHub issues
                </text>
                <text
                    class="t-mono"
                    x="190"
                    y="321"
                >
                    a card and its issue are one record, mirrored both ways
                </text>
                <g
                    v-for="l in lanes"
                    :key="`m-${l.name}`"
                >
                    <path
                        class="arrow"
                        :d="`M ${l.x + LANE_W - 26} 290 V 272 M ${l.x + LANE_W - 32} 278 L ${l.x + LANE_W - 26} 271 L ${l.x + LANE_W - 20} 278`"
                    />
                    <path
                        class="arrow"
                        :d="`M ${l.x + LANE_W - 46} 272 V 290 M ${l.x + LANE_W - 52} 284 L ${l.x + LANE_W - 46} 291 L ${l.x + LANE_W - 40} 284`"
                    />
                </g>

                <!-- The workforce -->
                <text
                    class="t-mono"
                    x="20"
                    y="372"
                >
                    workforce
                </text>
                <g
                    v-for="c in crews"
                    :key="c.name"
                    class="chip"
                    :class="{ 'is-active': crew === c.name }"
                >
                    <rect
                        :x="c.x"
                        y="384"
                        :width="CHIP_W"
                        height="40"
                        rx="20"
                    />
                    <text
                        class="t-label t-mid"
                        :x="c.x + CHIP_W / 2"
                        y="409"
                    >
                        {{ c.name }}
                    </text>
                </g>
            </svg>
        </div>

        <div
            class="sf-readout"
            aria-live="polite"
        >
            <h3>{{ selected.name }}</h3>
            <p>{{ selected.remit }}</p>
        </div>
    </figure>
</template>

<style scoped lang="scss">
@use './sf-figure' as sf;

.sfb {
    @include sf.panel;
    @include sf.pills;
    @include sf.readout;
    @include sf.scroller(900px);
    @include sf.svg-text;
}

.sfb__crew { font-family: sf.$mono; font-size: 13px; }

.lane { fill: sf.mint(6%); stroke: sf.mint(30%); stroke-width: 1.5; }
.card { fill: var(--vx-ink-3); stroke: sf.mint(35%); stroke-width: 1.5; }
.card--mover { stroke: var(--vx-mint); stroke-width: 2.5; fill: sf.mint(16%); }
.card__dot { fill: var(--vx-mint); }
.card__bar { fill: sf.bone(30%); }
.card__bar--short { fill: sf.bone(18%); }
.mirror { fill: var(--vx-ink-3); stroke: sf.mint(40%); stroke-width: 1.5; stroke-dasharray: 6 5; }
.arrow { fill: none; stroke: var(--vx-mint); stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }

.chip rect { fill: var(--vx-ink-3); stroke: sf.mint(40%); stroke-width: 1.5; transition: fill 0.15s ease; }
.chip.is-active rect { fill: sf.mint(22%); stroke: var(--vx-mint); stroke-width: 2.5; }
.chip.is-active text { fill: var(--vx-cream); font-weight: 600; }

// The mover rests in the review lane. On scroll-in it crosses backlog, review and done once.
.mover { transform: translateX(var(--mid)); }
.mover.is-moving { animation: sfb-cross 6s ease-in-out 1 forwards; }

@keyframes sfb-cross {
    0% { transform: translateX(var(--from)); }
    35% { transform: translateX(var(--from)); }
    55% { transform: translateX(var(--mid)); }
    75% { transform: translateX(var(--mid)); }
    100% { transform: translateX(var(--to)); }
}

@media (prefers-reduced-motion: reduce) {
    .mover.is-moving { animation: none; }
    .chip rect { transition: none; }
}
</style>
