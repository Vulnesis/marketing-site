<script setup lang="ts">
// A merge-conflict card and its attempts. The agent tries up to five sets of choices, builds,
// lints and tests each, and stops at the first that passes. Pick the attempt that passes (or
// none) and say whether the pull request comes from a fork, and the diagram shows which
// attempts ran and where the work ends. The rules (`conflictOutcome`, `attemptStates`) are in
// @shared/software-factory. The pass marker fades in with a short transition that is off
// under prefers-reduced-motion.
import { computed, ref } from 'vue'
import { CONFLICT_MAX_ATTEMPTS, attemptStates, conflictOutcome, type AttemptState } from '@shared/software-factory'

const emit = defineEmits<{ interact: [name: string, detail: string] }>()

const passedOn = ref<number | null>(2)
const fork = ref<boolean>(false)

const attempts = Array.from({ length: CONFLICT_MAX_ATTEMPTS }, (_, i) => i + 1)
const states = computed<AttemptState[]>(() => attemptStates(passedOn.value))
const outcome = computed(() => conflictOutcome(passedOn.value, fork.value))

const X0 = 250
const STEP = 120

const pick = (n: number | null): void => {
    passedOn.value = n
    emit(`interact`, `conflict_attempt`, n === null ? `none` : String(n))
}

const toggleFork = (): void => {
    fork.value = !fork.value
    emit(`interact`, `conflict_fork`, fork.value ? `fork` : `same repository`)
}

const ENDING_LABEL = computed<string>(() => ({ pushed: `Pushed to the head branch`, comment: `Posted as a comment`, blocked: `Blocked for a person` })[outcome.value.ending])

const ARIA = computed<string>(() => `A pull request that conflicts with its base becomes a card. Up to ${CONFLICT_MAX_ATTEMPTS} attempts each build, lint and test one set of choices. ${outcome.value.text}`)
</script>

<template>
    <figure class="sfc">
        <div class="sfc__controls">
            <div>
                <p class="sf-group-label">
                    The attempt that passes
                </p>
                <ul
                    class="sf-pills"
                    role="group"
                    aria-label="The attempt that passes"
                >
                    <li
                        v-for="n in attempts"
                        :key="n"
                    >
                        <button
                            type="button"
                            class="sf-pill"
                            :aria-pressed="passedOn === n"
                            @click="pick(n)"
                        >
                            Attempt {{ n }}
                        </button>
                    </li>
                    <li>
                        <button
                            type="button"
                            class="sf-pill"
                            :aria-pressed="passedOn === null"
                            @click="pick(null)"
                        >
                            None passes
                        </button>
                    </li>
                </ul>
            </div>
            <div>
                <p class="sf-group-label">
                    Where the pull request comes from
                </p>
                <ul
                    class="sf-pills"
                    role="group"
                    aria-label="Where the pull request comes from"
                >
                    <li>
                        <button
                            type="button"
                            class="sf-pill sf-pill--switch"
                            :aria-pressed="fork"
                            @click="toggleFork"
                        >
                            {{ fork ? 'A fork' : 'The same repository' }}
                        </button>
                    </li>
                </ul>
            </div>
        </div>

        <div class="sf-scroll">
            <svg
                viewBox="0 0 1000 260"
                role="img"
                :aria-label="ARIA"
            >
                <rect
                    class="node"
                    x="20"
                    y="80"
                    width="170"
                    height="100"
                    rx="14"
                />
                <text
                    class="t-strong"
                    x="36"
                    y="112"
                >
                    Conflict card
                </text>
                <text
                    class="t-mono"
                    x="36"
                    y="136"
                >
                    one per pull request
                </text>
                <text
                    class="t-mono"
                    x="36"
                    y="156"
                >
                    belai:conflict-resolver
                </text>

                <path
                    class="belt"
                    :d="`M 190 130 H ${X0 + (CONFLICT_MAX_ATTEMPTS - 1) * STEP + 90}`"
                />

                <g
                    v-for="(s, i) in states"
                    :key="i"
                    class="attempt"
                    :class="`is-${s}`"
                >
                    <rect
                        class="attempt__rect"
                        :x="X0 + i * STEP"
                        y="70"
                        width="100"
                        height="120"
                        rx="12"
                    />
                    <text
                        class="t-strong t-mid"
                        :x="X0 + i * STEP + 50"
                        y="100"
                    >
                        Attempt {{ i + 1 }}
                    </text>
                    <text
                        class="t-mono t-small t-mid"
                        :x="X0 + i * STEP + 50"
                        y="122"
                    >
                        {{ i === 0 ? 'keeps both sides' : 'new choices' }}
                    </text>
                    <text
                        class="t-mono t-small t-mid"
                        :x="X0 + i * STEP + 50"
                        y="142"
                    >
                        build, lint, test
                    </text>
                    <text
                        class="attempt__state t-mono t-mid"
                        :x="X0 + i * STEP + 50"
                        y="172"
                    >
                        {{ s === 'passed' ? 'passed' : s === 'failed' ? 'failed' : 'not run' }}
                    </text>
                </g>

                <rect
                    class="ending"
                    :class="`is-${outcome.ending}`"
                    x="20"
                    y="210"
                    width="960"
                    height="40"
                    rx="12"
                />
                <text
                    class="t-strong"
                    x="40"
                    y="236"
                >
                    {{ ENDING_LABEL }}
                </text>
            </svg>
        </div>

        <div
            class="sf-readout"
            aria-live="polite"
        >
            <h3>{{ ENDING_LABEL }}</h3>
            <p>{{ outcome.text }}</p>
        </div>
    </figure>
</template>

<style scoped lang="scss">
@use './sf-figure' as sf;

.sfc {
    @include sf.panel;
    @include sf.pills;
    @include sf.readout;
    @include sf.scroller(860px);
    @include sf.svg-text;
}

.sfc__controls {
    display: grid;
    grid-template-columns: minmax(0, 1.6fr) minmax(0, 1fr);
    gap: 4px 32px;

    @media (max-width: 860px) { grid-template-columns: minmax(0, 1fr); }
}

.node { fill: var(--vx-ink-3); stroke: var(--vx-mint); stroke-width: 2; }
.belt { fill: none; stroke: sf.mint(40%); stroke-width: 3; stroke-dasharray: 8 6; }

.attempt__rect { fill: var(--vx-ink-3); stroke: sf.bone(25%); stroke-width: 1.5; transition: fill 0.2s ease, stroke 0.2s ease; }
.attempt__state { font-size: 13px; }
.attempt.is-failed .attempt__rect { stroke: sf.coral(60%); }
.attempt.is-failed .attempt__state { fill: var(--vx-coral); }
.attempt.is-passed .attempt__rect { fill: sf.mint(18%); stroke: var(--vx-mint); stroke-width: 3; }
.attempt.is-passed .attempt__state { fill: var(--vx-mint); font-weight: 600; }
.attempt.is-skipped { opacity: 0.45; }

.ending { fill: var(--vx-ink-3); stroke: var(--vx-mint); stroke-width: 1.5; }
.ending.is-comment { stroke: var(--vx-sand-amber); }
.ending.is-blocked { stroke: var(--vx-coral); }

@media (prefers-reduced-motion: reduce) {
    .attempt__rect { transition: none; }
}
</style>
