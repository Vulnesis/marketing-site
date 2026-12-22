<script setup lang="ts">
// A System One decision node on a scale. Each sample decision sits at the confidence the
// model reported; the threshold is a line you move. Dots right of the line follow their
// outcome, dots left of it take the below-threshold action you pick, and an abstain takes
// its own action whatever the threshold. Every result comes from `settleDecision` in
// @shared/software-factory. The samples are sample data. Motion is a short transition on the
// threshold line and dots, off under prefers-reduced-motion.
import { computed, ref } from 'vue'
import {
    ABSTAIN_ACTIONS,
    BELOW_ACTIONS,
    DECISION_OUTCOMES,
    DECISION_SAMPLES,
    DEFAULT_DECISION_CONFIG,
    SAFEST_OUTCOME,
    THRESHOLD_MAX,
    THRESHOLD_MIN,
    THRESHOLD_STEP,
    clampThreshold,
    percent,
    settleDecision,
    tallyDecisions,
    type AbstainAction,
    type BelowAction,
    type DecisionRoute,
} from '@shared/software-factory'
import { useSfMotion } from './use-sf-motion'

const emit = defineEmits<{ interact: [name: string, detail: string] }>()

const root = ref<HTMLElement | null>(null)
const { animate } = useSfMotion(root)
const threshold = ref<number>(DEFAULT_DECISION_CONFIG.threshold)
const below = ref<BelowAction>(DEFAULT_DECISION_CONFIG.below)
const abstain = ref<AbstainAction>(DEFAULT_DECISION_CONFIG.abstain)

const cfg = computed(() => ({ threshold: threshold.value, below: below.value, abstain: abstain.value }))
const tally = computed(() => tallyDecisions(DECISION_SAMPLES, cfg.value))

const X0 = 60
const X1 = 940
const xOf = (c: number): number => X0 + ((c - THRESHOLD_MIN) / (1 - THRESHOLD_MIN)) * (X1 - X0)
const thresholdX = computed<number>(() => xOf(threshold.value))

const plotted = computed(() => DECISION_SAMPLES.filter(d => d.confidence !== null).map((d, i) => {
    const x = xOf(d.confidence ?? 0)

    return { ...d, x, y: 76 + i * 38, left: x > 600, result: settleDecision(d, cfg.value) }
}))

const abstained = computed(() => DECISION_SAMPLES.filter(d => d.confidence === null).map(d => ({ ...d, result: settleDecision(d, cfg.value) })))

const ROUTE_LABEL: Record<DecisionRoute, string> = { act: `follows the outcome`, below: `below the minimum`, abstain: `abstained` }

const setThreshold = (event: Event): void => {
    threshold.value = clampThreshold(Number((event.target as HTMLInputElement).value) / 100)
    emit(`interact`, `decision_threshold`, percent(threshold.value))
}

const setBelow = (id: BelowAction): void => {
    below.value = id
    emit(`interact`, `decision_below`, id)
}

const setAbstain = (id: AbstainAction): void => {
    abstain.value = id
    emit(`interact`, `decision_abstain`, id)
}

const tallyText = computed<string>(() => `${tally.value.act} follow their outcome, ${tally.value.below} fall below the minimum, ${tally.value.abstain} abstained`)

const ARIA = computed<string>(() => `Confidence scale from ${percent(THRESHOLD_MIN)} to 100%. The minimum is ${percent(threshold.value)}. ${tallyText.value}.`)
</script>

<template>
    <figure
        ref="root"
        class="sfd"
        :class="{ 'is-live': animate }"
    >
        <div class="sfd__node">
            <p class="sf-group-label">
                A sample decision node
            </p>
            <dl>
                <div>
                    <dt>Question</dt>
                    <dd>How urgent is this finding?</dd>
                </div>
                <div>
                    <dt>Outcomes (an enum you define)</dt>
                    <dd>
                        <code
                            v-for="o in DECISION_OUTCOMES"
                            :key="o"
                        >{{ o }}</code>
                    </dd>
                </div>
                <div>
                    <dt>Model</dt>
                    <dd>The default System One model from your Strix allocation</dd>
                </div>
                <div>
                    <dt>Marked safest</dt>
                    <dd><code>{{ SAFEST_OUTCOME }}</code></dd>
                </div>
            </dl>
        </div>

        <label
            class="sfd__range"
            for="sfd-threshold"
        >
            <span class="sf-group-label">Minimum confidence</span>
            <strong>{{ percent(threshold) }}</strong>
        </label>
        <input
            id="sfd-threshold"
            type="range"
            :min="THRESHOLD_MIN * 100"
            :max="THRESHOLD_MAX * 100"
            :step="THRESHOLD_STEP * 100"
            :value="threshold * 100"
            :aria-valuetext="percent(threshold)"
            @input="setThreshold"
        >

        <div class="sfd__groups">
            <div>
                <p class="sf-group-label">
                    Below the minimum
                </p>
                <ul
                    class="sf-pills"
                    role="group"
                    aria-label="Below the minimum"
                >
                    <li
                        v-for="a in BELOW_ACTIONS"
                        :key="a.id"
                    >
                        <button
                            type="button"
                            class="sf-pill"
                            :aria-pressed="below === a.id"
                            @click="setBelow(a.id)"
                        >
                            {{ a.label }}
                        </button>
                    </li>
                </ul>
            </div>
            <div>
                <p class="sf-group-label">
                    On abstain or error
                </p>
                <ul
                    class="sf-pills"
                    role="group"
                    aria-label="On abstain or error"
                >
                    <li
                        v-for="a in ABSTAIN_ACTIONS"
                        :key="a.id"
                    >
                        <button
                            type="button"
                            class="sf-pill"
                            :aria-pressed="abstain === a.id"
                            @click="setAbstain(a.id)"
                        >
                            {{ a.label }}
                        </button>
                    </li>
                </ul>
            </div>
        </div>

        <div class="sf-scroll">
            <svg
                viewBox="0 0 1000 340"
                role="img"
                :aria-label="ARIA"
            >
                <rect
                    class="zone zone--below"
                    :x="X0"
                    y="30"
                    :width="thresholdX - X0"
                    height="240"
                />
                <rect
                    class="zone zone--act"
                    :x="thresholdX"
                    y="30"
                    :width="X1 - thresholdX"
                    height="240"
                />
                <g
                    class="cut"
                    :style="{ transform: `translateX(${thresholdX}px)` }"
                >
                    <line
                        x1="0"
                        y1="22"
                        x2="0"
                        y2="278"
                    />
                    <text
                        class="t-strong t-mid"
                        x="0"
                        y="16"
                    >
                        {{ percent(threshold) }}
                    </text>
                </g>
                <text
                    class="t-mono t-amber"
                    :x="X0 + 8"
                    y="50"
                >
                    takes the action you chose
                </text>
                <text
                    class="t-mono t-mint"
                    :x="X1 - 8"
                    y="50"
                    text-anchor="end"
                >
                    follows its outcome
                </text>

                <g
                    v-for="d in plotted"
                    :key="d.id"
                    class="dot"
                    :class="`dot--${d.result.route}`"
                >
                    <circle
                        :cx="d.x"
                        :cy="d.y"
                        r="9"
                    />
                    <text
                        class="t-label t-small"
                        :x="d.left ? d.x - 16 : d.x + 16"
                        :y="d.y + 4"
                        :text-anchor="d.left ? 'end' : 'start'"
                    >
                        {{ d.subject }} ({{ percent(d.confidence ?? 0) }})
                    </text>
                </g>

                <line
                    class="axis"
                    :x1="X0"
                    y1="278"
                    :x2="X1"
                    y2="278"
                />
                <g
                    v-for="t in [50, 60, 70, 80, 90, 100]"
                    :key="t"
                >
                    <line
                        class="axis"
                        :x1="xOf(t / 100)"
                        y1="278"
                        :x2="xOf(t / 100)"
                        y2="286"
                    />
                    <text
                        class="t-mono t-small t-mid"
                        :x="xOf(t / 100)"
                        y="304"
                    >
                        {{ t }}%
                    </text>
                </g>
                <text
                    class="t-mono t-small"
                    :x="X0"
                    y="328"
                >
                    model confidence (sample data)
                </text>
            </svg>
        </div>

        <div
            class="sf-readout"
            aria-live="polite"
        >
            <h3>{{ tallyText }}</h3>
            <ul class="sfd__list">
                <li
                    v-for="d in [...plotted, ...abstained]"
                    :key="d.id"
                >
                    <span class="sfd__subject">{{ d.subject }}</span>
                    <span
                        class="sfd__route"
                        :class="`sfd__route--${d.result.route}`"
                    >{{ ROUTE_LABEL[d.result.route] }}</span>
                    <span class="sfd__text">{{ d.result.text }}</span>
                </li>
            </ul>
        </div>
    </figure>
</template>

<style scoped lang="scss">
@use './sf-figure' as sf;

.sfd {
    @include sf.panel;
    @include sf.pills;
    @include sf.readout;
    @include sf.scroller(900px);
    @include sf.svg-text;
}

.sfd__node {
    margin-bottom: 20px;
    padding: 14px 16px;
    border: 1px solid sf.mint(20%);
    border-radius: 12px;
    background: var(--vx-ink-3);

    dl { display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 12px; margin: 0; }
    dt { font-family: sf.$mono; font-size: 11px; letter-spacing: 0.08em; text-transform: uppercase; color: var(--vx-fg-on-dark-soft); }
    dd { margin: 4px 0 0; font-size: 14px; line-height: 1.5; color: var(--vx-bone); }

    code {
        display: inline-block;
        margin: 0 6px 4px 0;
        padding: 1px 8px;
        border: 1px solid sf.mint(30%);
        border-radius: var(--radius-pill);
        font-family: sf.$mono;
        font-size: 12px;
        color: var(--vx-mint);
    }
}

.sfd__range {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    margin-bottom: 4px;

    .sf-group-label { margin: 0; }
    strong { font-family: sf.$mono; font-size: 22px; color: var(--vx-mint); }
}

input[type='range'] {
    width: 100%;
    min-height: 32px;
    margin: 0 0 18px;
    accent-color: var(--vx-mint);
    cursor: pointer;

    &:focus-visible { outline: 2px solid var(--vx-mint); outline-offset: 4px; }
}

.sfd__groups {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 8px 32px;

    @media (max-width: 860px) { grid-template-columns: minmax(0, 1fr); }
}

.zone { transition: width 0.2s ease, x 0.2s ease; }
.zone--below { fill: sf.amber(10%); }
.zone--act { fill: sf.mint(8%); }
.cut { transition: transform 0.2s ease; }
.cut line { stroke: var(--vx-cream); stroke-width: 2.5; stroke-dasharray: 6 4; }
.axis { stroke: sf.bone(40%); stroke-width: 1.5; }
.dot text { paint-order: stroke; stroke: var(--vx-ink-3); stroke-width: 5px; stroke-linejoin: round; }
.dot circle { stroke-width: 2; transition: fill 0.2s ease, stroke 0.2s ease; }
.dot--act circle { fill: var(--vx-mint); stroke: var(--vx-mint); }
.dot--below circle { fill: var(--vx-sand-amber); stroke: var(--vx-sand-amber); }

.sfd__list {
    display: grid;
    gap: 10px;
    margin: 12px 0 0;
    padding: 0;
    list-style: none;

    li {
        display: grid;
        grid-template-columns: minmax(0, 1.1fr) auto minmax(0, 2fr);
        gap: 6px 14px;
        align-items: baseline;
        padding-top: 10px;
        border-top: 1px solid sf.bone(15%);
        font-size: 14px;
        line-height: 1.5;

        @media (max-width: 860px) { grid-template-columns: minmax(0, 1fr); }
    }
}

.sfd__subject { color: var(--vx-cream); }
.sfd__text { color: var(--vx-fg-on-dark-soft); }

.sfd__route {
    padding: 1px 10px;
    border: 1px solid currentcolor;
    border-radius: var(--radius-pill);
    font-family: sf.$mono;
    font-size: 11px;
    white-space: nowrap;

    &--act { color: var(--vx-mint); }
    &--below { color: var(--vx-sand-amber); }
    &--abstain { color: var(--vx-bone); }
}

@media (prefers-reduced-motion: reduce) {
    .zone, .cut, .dot circle { transition: none; }
}
</style>
