<script setup lang="ts">
// Autonomy limits as a staircase, with the kill switch beside it. Pick the maximum
// autonomy and the steps up to it light up; each step says what the factory may do there.
// Throw the kill switch and every step goes dark whatever the maximum says. The levels and
// the rule (`autonomyAllows`, `effectiveAllows`) are in @shared/software-factory. The
// steps and the lever move with short transitions that are off under prefers-reduced-motion.
import { computed, ref } from 'vue'
import { AUTONOMY_LEVELS, CONTROL_NOTES, effectiveAllows, type AutonomyId } from '@shared/software-factory'

const emit = defineEmits<{ interact: [name: string, detail: string] }>()

const max = ref<AutonomyId>(`draft_pr`)
const killed = ref<boolean>(false)

const allowed = computed(() => effectiveAllows(max.value, killed.value))
const allowedIds = computed<Set<string>>(() => new Set(allowed.value.map(l => l.id)))

const STEP_W = 190
const steps = AUTONOMY_LEVELS.map((l, i) => ({ ...l, x: 20 + i * (STEP_W + 10), h: 66 + i * 52 }))

const setMax = (id: AutonomyId): void => {
    max.value = id
    emit(`interact`, `autonomy`, id)
}

const toggleKill = (): void => {
    killed.value = !killed.value
    emit(`interact`, `kill_switch`, killed.value ? `thrown` : `reset`)
}

const ARIA = computed<string>(() => (killed.value
    ? `Autonomy staircase with four levels: observe, suggest, draft PR and approve when ready. The kill switch is thrown, so the factory may do nothing.`
    : `Autonomy staircase with four levels. The maximum is ${AUTONOMY_LEVELS.find(l => l.id === max.value)?.label}. The factory may: ${allowed.value.map(l => l.adds).join(` `)}`))
</script>

<template>
    <figure
        class="sfx"
        :class="{ 'is-killed': killed }"
    >
        <div class="sfx__controls">
            <div>
                <p class="sf-group-label">
                    Maximum autonomy
                </p>
                <ul
                    class="sf-pills"
                    role="group"
                    aria-label="Maximum autonomy"
                >
                    <li
                        v-for="l in AUTONOMY_LEVELS"
                        :key="l.id"
                    >
                        <button
                            type="button"
                            class="sf-pill"
                            :aria-pressed="max === l.id"
                            @click="setMax(l.id)"
                        >
                            {{ l.label }}
                        </button>
                    </li>
                </ul>
            </div>
            <div>
                <p class="sf-group-label">
                    Kill switch
                </p>
                <ul
                    class="sf-pills"
                    role="group"
                    aria-label="Kill switch"
                >
                    <li>
                        <button
                            type="button"
                            class="sf-pill sf-pill--switch"
                            :aria-pressed="killed"
                            @click="toggleKill"
                        >
                            {{ killed ? 'Thrown: the factory is stopped' : 'Throw the kill switch' }}
                        </button>
                    </li>
                </ul>
            </div>
        </div>

        <div class="sf-scroll">
            <svg
                viewBox="0 0 1000 250"
                role="img"
                :aria-label="ARIA"
            >
                <g
                    v-for="s in steps"
                    :key="s.id"
                    class="step"
                    :class="{ 'is-on': allowedIds.has(s.id), 'is-max': !killed && max === s.id }"
                >
                    <rect
                        class="step__rect"
                        :x="s.x"
                        :y="240 - s.h"
                        :width="STEP_W"
                        :height="s.h"
                        rx="10"
                    />
                    <text
                        class="t-strong"
                        :x="s.x + 16"
                        :y="240 - s.h + 28"
                    >
                        {{ s.label }}
                    </text>
                    <text
                        class="t-mono t-small"
                        :x="s.x + 16"
                        :y="240 - s.h + 48"
                    >
                        {{ allowedIds.has(s.id) ? 'allowed' : killed ? 'stopped' : 'above the limit' }}
                    </text>
                </g>
                <text
                    v-if="killed"
                    class="stopped t-strong t-mid"
                    x="500"
                    y="110"
                >
                    STOPPED
                </text>
            </svg>
        </div>

        <div
            class="sf-readout"
            aria-live="polite"
        >
            <h3>{{ killed ? 'Stopped' : `Up to ${AUTONOMY_LEVELS.find(l => l.id === max)?.label}` }}</h3>
            <p v-if="killed">
                The kill switch is thrown. No level applies until it is switched back on.
            </p>
            <ul
                v-else
                class="sfx__allows"
            >
                <li
                    v-for="l in allowed"
                    :key="l.id"
                >
                    <strong>{{ l.label }}.</strong> {{ l.adds }}
                </li>
            </ul>
        </div>

        <ul class="sfx__notes">
            <li
                v-for="n in CONTROL_NOTES"
                :key="n.title"
            >
                <strong>{{ n.title }}</strong>
                <span>{{ n.body }}</span>
            </li>
        </ul>
    </figure>
</template>

<style scoped lang="scss">
@use './sf-figure' as sf;

.sfx {
    @include sf.panel;
    @include sf.pills;
    @include sf.readout;
    @include sf.scroller(860px);
    @include sf.svg-text;
}

.sfx__controls {
    display: grid;
    grid-template-columns: minmax(0, 1.6fr) minmax(0, 1fr);
    gap: 4px 32px;

    @media (max-width: 860px) { grid-template-columns: minmax(0, 1fr); }
}

.step__rect { fill: var(--vx-ink-3); stroke: sf.bone(25%); stroke-width: 1.5; transition: fill 0.2s ease, stroke 0.2s ease; }
.step .t-strong { fill: sf.bone(45%); }
.step .t-mono { fill: sf.bone(40%); }
.step.is-on .step__rect { fill: sf.mint(16%); stroke: var(--vx-mint); }
.step.is-on .t-strong { fill: var(--vx-cream); }
.step.is-on .t-mono { fill: var(--vx-mint); }
.step.is-max .step__rect { stroke-width: 3; }
.is-killed .step__rect { fill: var(--vx-ink-3); stroke: sf.coral(50%); }
.stopped { fill: var(--vx-coral); font-size: 40px; letter-spacing: 0.2em; }

.sfx__allows { display: grid; gap: 6px; margin: 8px 0 0; padding: 0; list-style: none; font-size: 14px; line-height: 1.5; color: var(--vx-fg-on-dark-soft); strong { color: var(--vx-cream); } }

.sfx__notes {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 12px;
    margin: 16px 0 0;
    padding: 0;
    list-style: none;

    li { display: grid; gap: 4px; padding: 12px 14px; border: 1px solid sf.mint(20%); border-radius: 12px; font-size: 14px; line-height: 1.5; }
    strong { color: var(--vx-cream); }
    span { color: var(--vx-fg-on-dark-soft); }

    @media (max-width: 860px) { grid-template-columns: minmax(0, 1fr); }
}

@media (prefers-reduced-motion: reduce) {
    .step__rect { transition: none; }
}
</style>
