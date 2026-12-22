<script setup lang="ts">
// The checkpoint queue. Pull requests, issues, board cards and the factory's own needs flow
// into one queue, and the head of that queue is the Needs you panel on the cockpit. Pick a
// kind of waiting item and its source lights up, with the words the console uses for it
// and the button a person presses. The kinds, their words and their sources come from
// @shared/software-factory (which reads the console's own list of kinds). The lit source
// changes with a short transition that is off under prefers-reduced-motion.
import { computed, ref } from 'vue'
import type { CheckpointKind } from '@shared/factory-checkpoint-kinds'
import { CHECKPOINT_SOURCES, checkpointKindViews, checkpointSource, type CheckpointSourceId } from '@shared/software-factory'

const emit = defineEmits<{ interact: [name: string, detail: string] }>()

const kinds = checkpointKindViews()
const kind = ref<CheckpointKind>(kinds[0].kind)

const selected = computed(() => kinds.find(k => k.kind === kind.value) ?? kinds[0])
const lit = computed<CheckpointSourceId>(() => checkpointSource(kind.value))

const SOURCE_Y = 28
const SOURCE_STEP = 66

const sources = CHECKPOINT_SOURCES.map((s, i) => ({ ...s, y: SOURCE_Y + i * SOURCE_STEP }))

const pick = (k: CheckpointKind): void => {
    kind.value = k
    emit(`interact`, `checkpoint_kind`, k)
}

const ARIA = `Pull requests, issues, board cards and the factory's own needs flow into one checkpoint queue, oldest first. The head of the queue is the Needs you panel on the cockpit.`
</script>

<template>
    <figure class="sfq">
        <p class="sf-group-label">
            Kinds of item that wait on a person
        </p>
        <ul
            class="sf-pills"
            role="group"
            aria-label="Kinds of item that wait on a person"
        >
            <li
                v-for="k in kinds"
                :key="k.kind"
            >
                <button
                    type="button"
                    class="sf-pill"
                    :aria-pressed="kind === k.kind"
                    @click="pick(k.kind)"
                >
                    {{ k.filter }}
                </button>
            </li>
        </ul>

        <div class="sf-scroll">
            <svg
                viewBox="0 0 1000 290"
                role="img"
                :aria-label="ARIA"
            >
                <g
                    v-for="s in sources"
                    :key="s.id"
                    class="source"
                    :class="{ 'is-lit': lit === s.id }"
                >
                    <path
                        class="source__edge"
                        :d="`M 270 ${s.y + 25} C 340 ${s.y + 25}, 350 145, 420 145`"
                    />
                    <rect
                        class="source__rect"
                        x="20"
                        :y="s.y"
                        width="250"
                        height="50"
                        rx="12"
                    />
                    <text
                        class="t-strong"
                        x="36"
                        :y="s.y + 22"
                    >
                        {{ s.label }}
                    </text>
                    <text
                        class="t-mono t-small"
                        x="36"
                        :y="s.y + 40"
                    >
                        {{ s.sub }}
                    </text>
                </g>

                <rect
                    class="queue"
                    x="420"
                    y="60"
                    width="210"
                    height="170"
                    rx="16"
                />
                <text
                    class="t-strong"
                    x="438"
                    y="94"
                >
                    Checkpoints
                </text>
                <text
                    class="t-mono t-small"
                    x="438"
                    y="116"
                >
                    one queue, oldest first
                </text>
                <g
                    v-for="n in 4"
                    :key="n"
                >
                    <rect
                        class="queue__row"
                        x="438"
                        :y="132 + (n - 1) * 24"
                        :width="174 - (n % 2) * 24"
                        height="14"
                        rx="7"
                    />
                </g>

                <path
                    class="head"
                    d="M 630 145 H 740"
                />
                <rect
                    class="needs"
                    x="740"
                    y="105"
                    width="240"
                    height="80"
                    rx="14"
                />
                <text
                    class="t-strong"
                    x="758"
                    y="140"
                >
                    Needs you
                </text>
                <text
                    class="t-mono t-small"
                    x="758"
                    y="162"
                >
                    the head of the queue
                </text>
            </svg>
        </div>

        <div
            class="sf-readout"
            aria-live="polite"
        >
            <h3>{{ selected.label }}</h3>
            <p>{{ selected.explained }} The button reads "{{ selected.action }}".</p>
        </div>
    </figure>
</template>

<style scoped lang="scss">
@use './sf-figure' as sf;

.sfq {
    @include sf.panel;
    @include sf.pills;
    @include sf.readout;
    @include sf.scroller(860px);
    @include sf.svg-text;
}

.source__rect { fill: var(--vx-ink-3); stroke: sf.bone(25%); stroke-width: 1.5; transition: fill 0.2s ease, stroke 0.2s ease; }
.source__edge { fill: none; stroke: sf.bone(25%); stroke-width: 2; transition: stroke 0.2s ease; }
.source .t-strong { fill: sf.bone(70%); }
.source.is-lit .source__rect { fill: sf.mint(18%); stroke: var(--vx-mint); stroke-width: 3; }
.source.is-lit .source__edge { stroke: var(--vx-mint); stroke-width: 3; }
.source.is-lit .t-strong { fill: var(--vx-cream); }

.queue { fill: var(--vx-ink-3); stroke: var(--vx-mint); stroke-width: 2; }
.queue__row { fill: sf.bone(18%); }
.head { fill: none; stroke: var(--vx-mint); stroke-width: 3; }
.needs { fill: sf.mint(14%); stroke: var(--vx-mint); stroke-width: 2.5; }

@media (prefers-reduced-motion: reduce) {
    .source__rect, .source__edge { transition: none; }
}
</style>
