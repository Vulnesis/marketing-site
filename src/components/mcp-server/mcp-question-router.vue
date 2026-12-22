<script setup lang="ts">
// The six questions an agent asks, and what one tool call composes for each.
// Picking a question lights the sources that tool reads and runs pulses from
// them into the call, then into the agent. Motion stops under reduced motion.
import { MCP_QUESTIONS, routerDescription, type McpQuestion } from '@shared/mcp-server-page'
import { computed, ref } from 'vue'

const emit = defineEmits<{ pick: [id: string] }>()

const selected = ref<number>(1)
const question = computed<McpQuestion>(() => MCP_QUESTIONS[selected.value])
const lit = computed<boolean[]>(() => question.value.sources.map((_, i) => question.value.reads.includes(i)))

const pick = (i: number): void => {
    selected.value = i
    emit('pick', MCP_QUESTIONS[i].id)
}

// Seven source rows on the right, each wired into the tool block at (640, 190).
const rowY = (i: number): number => 40 + i * 50

const wire = (i: number): string => {
    const y = rowY(i)

    return y === 190 ? 'M 860 190 L 640 190' : `M 860 ${y} C 780 ${y}, 760 190, 640 190`
}
</script>

<template>
    <div class="qr">
        <div
            class="qr__qs"
            role="group"
            aria-label="Question"
        >
            <button
                v-for="(q, i) in MCP_QUESTIONS"
                :key="q.id"
                type="button"
                :class="{ 'is-on': i === selected }"
                :aria-pressed="i === selected"
                @click="pick(i)"
            >
                <small>Q{{ i + 1 }}</small>{{ q.label }}
            </button>
        </div>

        <div class="qr__panel">
            <svg
                class="qr__svg"
                viewBox="0 0 1150 380"
                role="img"
                :aria-label="routerDescription(question)"
            >
                <path
                    v-for="(on, i) in lit"
                    :key="`w${i}`"
                    class="qr__wire"
                    :class="{ 'is-on': on }"
                    :d="wire(i)"
                />
                <path
                    v-for="(on, i) in lit"
                    :key="`p${selected}-${i}`"
                    class="qr__pulse"
                    :class="{ 'is-on': on }"
                    :d="wire(i)"
                    pathLength="600"
                    :style="{ animationDelay: `${i * 0.3}s` }"
                />
                <path
                    class="qr__wire is-on"
                    d="M 380 190 L 250 190"
                />
                <path
                    :key="`out${selected}`"
                    class="qr__pulse is-on"
                    d="M 380 190 L 250 190"
                    pathLength="600"
                    style="animation-delay: 2.1s"
                />

                <g
                    v-for="(s, i) in question.sources"
                    :key="`s${i}`"
                    class="qr__src"
                    :class="{ 'is-on': lit[i] }"
                >
                    <rect
                        x="860"
                        :y="rowY(i) - 20"
                        width="280"
                        height="40"
                        rx="8"
                    />
                    <text
                        x="876"
                        :y="rowY(i) + 5"
                    >{{ s }}</text>
                </g>

                <g class="qr__tool">
                    <rect
                        x="380"
                        y="140"
                        width="260"
                        height="100"
                        rx="12"
                    />
                    <text
                        class="qr__mono qr__host"
                        x="510"
                        y="172"
                        text-anchor="middle"
                    >mcp.vulnes.is</text>
                    <text
                        class="qr__mono qr__name"
                        x="510"
                        y="198"
                        text-anchor="middle"
                    >{{ question.tool }}</text>
                    <text
                        class="qr__mono qr__sub"
                        x="510"
                        y="222"
                        text-anchor="middle"
                    >one call, composed</text>
                </g>

                <g class="qr__agent">
                    <rect
                        x="10"
                        y="130"
                        width="240"
                        height="120"
                        rx="12"
                    />
                    <text
                        class="qr__mono qr__sub"
                        x="26"
                        y="156"
                    >your agent asks</text>
                    <text
                        class="qr__ask"
                        x="26"
                        y="184"
                    >{{ question.lines[0] }}</text>
                    <text
                        class="qr__ask"
                        x="26"
                        y="206"
                    >{{ question.lines[1] }}</text>
                    <text
                        class="qr__mono qr__num"
                        x="26"
                        y="234"
                    >Q{{ selected + 1 }}</text>
                </g>
            </svg>
        </div>

        <div
            class="qr__answer"
            aria-live="polite"
        >
            <div>
                <h3>{{ question.label }}</h3>
                <p>{{ question.what }}</p>
            </div>
            <p>{{ question.why }}</p>
        </div>
    </div>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;

.qr__qs {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 8px;

    button {
        display: flex;
        align-items: center;
        gap: 12px;
        min-height: 58px;
        padding: 10px 14px;
        border: 1px solid mk.$hair-soft;
        border-radius: 10px;
        background: var(--vx-white);
        font-family: mk.$sans;
        font-size: 15px;
        font-weight: 600;
        color: var(--vx-ink);
        text-align: left;
        cursor: pointer;
        transition: box-shadow 0.2s ease;

        small { font-family: mk.$mono; font-size: 11px; color: mk.$mint-on-light; }
        &:hover { box-shadow: var(--shadow-pop); }
        &:focus-visible { outline: 2px solid var(--vx-mint-strong); outline-offset: 2px; }

        &.is-on {
            background: var(--vx-ink);
            border-color: var(--vx-ink);
            color: var(--vx-cream);

            small { color: var(--vx-mint); }
        }
    }
}

.qr__panel { margin-top: 22px; border-radius: 16px; background: var(--vx-ink-2); padding: 22px 24px; }
.qr__svg { display: block; width: 100%; height: auto; overflow: visible; }

.qr__wire {
    fill: none;
    stroke: mk.bone(10%);
    stroke-width: 1.4;
    transition: stroke 0.35s;

    &.is-on { stroke: mk.mint(40%); }
}

.qr__pulse {
    fill: none;
    stroke: var(--vx-mint);
    stroke-width: 2.4;
    stroke-linecap: round;
    stroke-dasharray: 14 586;
    stroke-dashoffset: 600;
    opacity: 0;

    &.is-on { opacity: 1; animation: qr-flow 2.6s linear infinite; }
}

@keyframes qr-flow {
    from { stroke-dashoffset: 600; }
    to { stroke-dashoffset: 0; }
}

.qr__src {
    rect { fill: mk.bone(4%); stroke: mk.bone(16%); transition: fill 0.35s, stroke 0.35s; }
    text { font-family: mk.$sans; font-size: 13px; font-weight: 600; fill: mk.bone(45%); transition: fill 0.35s; }

    &.is-on {
        rect { fill: mk.mint(12%); stroke: var(--vx-mint); }
        text { fill: var(--vx-white); }
    }
}

.qr__tool rect { fill: mk.mint(8%); stroke: mk.mint(60%); stroke-width: 1.5; }
.qr__agent rect { fill: mk.bone(6%); stroke: mk.bone(30%); }
.qr__mono { font-family: mk.$mono; }
.qr__host { font-size: 11px; fill: var(--vx-mint); }
.qr__name { font-size: 14px; font-weight: 500; fill: var(--vx-white); }
.qr__sub { font-size: 11px; fill: mk.$on-dark-faint; }
.qr__num { font-size: 11px; fill: var(--vx-mint); }
.qr__ask { font-family: mk.$sans; font-size: 15px; font-weight: 600; fill: var(--vx-white); }

.qr__answer {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 28px;
    margin-top: 22px;

    h3 { margin: 0 0 8px; font-family: mk.$display; font-size: 34px; font-weight: 400; line-height: 1.1; color: var(--vx-ink); }
    p { margin: 0; font-size: 15px; line-height: 1.6; color: var(--vx-fg-muted); }
}

@media (prefers-reduced-motion: reduce) {
    .qr__pulse.is-on { animation: none; stroke-dasharray: none; opacity: 0.6; }
    .qr__qs button { transition: none; }
}

@media (max-width: mk.$bp-md) {
    .qr__qs { grid-template-columns: 1fr; }
    .qr__answer { grid-template-columns: 1fr; }
    .qr__panel { padding: 14px; overflow-x: auto; }
    .qr__svg { min-width: 720px; }
}
</style>
