<script setup lang="ts">
// Budgets as boxes inside boxes: month, day, workflow, run, step, with the per-repository
// budget as a strip across all of them. Pick a level and an action at the limit; the
// covered levels light up, a bar fills the chosen level and the sentence under the
// diagram says what happens. The levels, actions and `limitEffect` are in
// @shared/software-factory. The bar fills once per choice and is full at once under
// prefers-reduced-motion.
import { computed, ref } from 'vue'
import {
    BUDGET_FUNDING,
    BUDGET_LEVELS,
    LIMIT_ACTIONS,
    NESTED_LEVELS,
    budgetLevel,
    levelsCovered,
    limitEffect,
    type BudgetLevelId,
    type LimitActionId,
} from '@shared/software-factory'
import { useSfMotion } from './use-sf-motion'

const emit = defineEmits<{ interact: [name: string, detail: string] }>()

const root = ref<HTMLElement | null>(null)
const { animate, live } = useSfMotion(root)
const level = ref<BudgetLevelId>(`run`)
const action = ref<LimitActionId>(`pause_run`)

const covered = computed<Set<BudgetLevelId>>(() => new Set(levelsCovered(level.value)))
const effect = computed<string>(() => limitEffect(level.value, action.value))
const current = computed(() => budgetLevel(level.value))
const actionLabel = computed<string>(() => LIMIT_ACTIONS.find(a => a.id === action.value)?.label ?? ``)

const boxes = NESTED_LEVELS.map((id, i) => ({
    id,
    label: budgetLevel(id).label,
    x: 20 + i * 36,
    y: 20 + i * 40,
    w: 960 - i * 72,
    h: 420 - i * 80,
}))

const repoX = 790

const chooseLevel = (id: BudgetLevelId): void => {
    level.value = id
    emit(`interact`, `budget_level`, id)
}

const chooseAction = (id: LimitActionId): void => {
    action.value = id
    emit(`interact`, `budget_action`, id)
}

const ARIA = computed<string>(() => `Budgets nest: month holds day, day holds workflow, workflow holds run, run holds step, and a per-repository budget cuts across them. ${effect.value}`)
</script>

<template>
    <figure
        ref="root"
        class="sfn"
        :class="{ 'is-live': animate }"
    >
        <div class="sfn__controls">
            <div>
                <p class="sf-group-label">
                    Budget level
                </p>
                <ul
                    class="sf-pills"
                    role="group"
                    aria-label="Budget level"
                >
                    <li
                        v-for="l in BUDGET_LEVELS"
                        :key="l.id"
                    >
                        <button
                            type="button"
                            class="sf-pill"
                            :aria-pressed="level === l.id"
                            @click="chooseLevel(l.id)"
                        >
                            {{ l.label }}
                        </button>
                    </li>
                </ul>
            </div>
            <div>
                <p class="sf-group-label">
                    Action at the limit
                </p>
                <ul
                    class="sf-pills"
                    role="group"
                    aria-label="Action at the limit"
                >
                    <li
                        v-for="a in LIMIT_ACTIONS"
                        :key="a.id"
                    >
                        <button
                            type="button"
                            class="sf-pill"
                            :aria-pressed="action === a.id"
                            @click="chooseAction(a.id)"
                        >
                            {{ a.label }}
                        </button>
                    </li>
                </ul>
            </div>
        </div>

        <div class="sf-scroll">
            <svg
                viewBox="0 0 1000 480"
                role="img"
                :aria-label="ARIA"
            >
                <g
                    v-for="b in boxes"
                    :key="b.id"
                    class="box"
                    :class="{ 'is-covered': covered.has(b.id), 'is-chosen': level === b.id }"
                >
                    <rect
                        class="box__rect"
                        :x="b.x"
                        :y="b.y"
                        :width="b.w"
                        :height="b.h"
                        rx="18"
                    />
                    <text
                        class="t-strong"
                        :x="b.x + 18"
                        :y="b.y + 30"
                    >
                        {{ b.label }}
                    </text>
                    <rect
                        v-if="live && level === b.id"
                        :key="`fill-${level}-${action}`"
                        class="fill"
                        :x="b.x + 18"
                        :y="b.y + b.h - 22"
                        :width="b.w - 36"
                        height="8"
                        rx="4"
                    />
                </g>

                <g
                    class="repo"
                    :class="{ 'is-chosen': level === 'repo' }"
                >
                    <rect
                        :x="repoX"
                        y="8"
                        width="84"
                        height="450"
                        rx="14"
                    />
                    <text
                        class="t-mono t-mid t-amber"
                        :x="repoX + 42"
                        y="30"
                    >
                        per repo
                    </text>
                    <rect
                        v-if="live && level === 'repo'"
                        :key="`fill-repo-${action}`"
                        class="fill fill--v"
                        :x="repoX + 38"
                        y="44"
                        width="8"
                        height="390"
                        rx="4"
                    />
                </g>

                <text
                    class="t-strong t-mid limit"
                    x="500"
                    y="470"
                >
                    At the limit: {{ actionLabel.toLowerCase() }}
                </text>
            </svg>
        </div>

        <div
            class="sf-readout"
            aria-live="polite"
        >
            <h3>{{ current.label }} budget</h3>
            <p>{{ current.body }}</p>
            <p class="sfn__effect">
                {{ effect }}
            </p>
        </div>

        <ul class="sfn__fund">
            <li
                v-for="f in BUDGET_FUNDING"
                :key="f.title"
            >
                <strong>{{ f.title }}</strong>
                <span>{{ f.body }}</span>
            </li>
        </ul>
    </figure>
</template>

<style scoped lang="scss">
@use './sf-figure' as sf;

.sfn {
    @include sf.panel;
    @include sf.pills;
    @include sf.readout;
    @include sf.scroller(860px);
    @include sf.svg-text;
}

.sfn__controls {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    gap: 4px 32px;

    @media (max-width: 860px) { grid-template-columns: minmax(0, 1fr); }
}

.box__rect { fill: sf.mint(4%); stroke: sf.mint(30%); stroke-width: 1.5; transition: stroke 0.2s ease, fill 0.2s ease; }
.box .t-strong { fill: sf.bone(55%); }
.box.is-covered .box__rect { stroke: var(--vx-mint); fill: sf.mint(8%); }
.box.is-covered .t-strong { fill: var(--vx-cream); }
.box.is-chosen .box__rect { stroke-width: 3; }

.fill { fill: var(--vx-mint); transform-box: fill-box; transform-origin: left center; animation: sfn-fill 1.4s ease-out 1 forwards; }
.fill--v { transform-origin: center top; animation-name: sfn-fill-v; fill: var(--vx-sand-amber); }

.repo rect:first-child { fill: sf.amber(10%); stroke: var(--vx-sand-amber); stroke-width: 1.5; stroke-dasharray: 6 5; }
.repo.is-chosen rect:first-child { fill: sf.amber(22%); stroke-width: 3; stroke-dasharray: none; }

.limit { fill: var(--vx-sand-amber); font-size: 15px; }

.sfn__effect { margin-top: 10px !important; font-family: sf.$mono; font-size: 13px; color: var(--vx-mint) !important; }

.sfn__fund {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 12px;
    margin: 16px 0 0;
    padding: 0;
    list-style: none;

    li { display: grid; gap: 4px; padding: 12px 14px; border: 1px solid sf.mint(20%); border-radius: 12px; font-size: 14px; line-height: 1.5; }
    strong { color: var(--vx-cream); }
    span { color: var(--vx-fg-on-dark-soft); }

    @media (max-width: 860px) { grid-template-columns: minmax(0, 1fr); }
}

@keyframes sfn-fill { from { transform: scaleX(0); } to { transform: scaleX(1); } }
@keyframes sfn-fill-v { from { transform: scaleY(0); } to { transform: scaleY(1); } }

@media (prefers-reduced-motion: reduce) {
    .fill { animation: none; }
    .box__rect { transition: none; }
}
</style>
