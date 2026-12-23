<script setup lang="ts">
// One box in an AifFlow diagram.
export interface NodeVerdict {
    mark: string
    text: string
    result: string
    tone: 'bad' | 'warn' | 'ok'
}

export interface FlowNode {
    kicker: string
    title: string
    body?: string
    code?: string
    chips?: string[]
    verdicts?: NodeVerdict[]

    /** The end of the flow: filled gold. */
    end?: boolean

    /** Centre the text, for a box beside taller ones. */
    middle?: boolean
}

defineProps<{ node: FlowNode }>()
</script>

<template>
    <div
        class="node"
        :class="{ 'node--end': node.end, 'node--middle': node.middle || node.end }"
    >
        <span class="node__kicker">{{ node.kicker }}</span>
        <strong class="node__title">{{ node.title }}</strong>
        <span
            v-if="node.body"
            class="node__body"
        >{{ node.body }}</span>
        <code
            v-if="node.code"
            class="node__code"
        >{{ node.code }}</code>
        <ul
            v-if="node.verdicts"
            class="node__verdicts"
        >
            <li
                v-for="v in node.verdicts"
                :key="v.text"
            >
                <span>{{ v.text }}</span>
                <strong :class="`is-${v.tone}`"><span aria-hidden="true">{{ v.mark }}</span> {{ v.result }}</strong>
            </li>
        </ul>
        <ul
            v-if="node.chips"
            class="node__chips"
        >
            <li
                v-for="c in node.chips"
                :key="c"
            >
                {{ c }}
            </li>
        </ul>
    </div>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;

.node {
    display: flex;
    flex-direction: column;
    gap: 8px;
    box-sizing: border-box;
    min-width: 0;
    padding: 18px;
    border: 1px solid mk.bone(20%);
    border-radius: 12px;
    background: var(--vx-ink);
    color: var(--vx-bone);

    &--middle { justify-content: center; }

    &--end {
        background: var(--vx-mint);
        border-color: var(--vx-mint);
        color: var(--vx-ink);
    }
}

.node__kicker {
    font-family: mk.$mono;
    font-size: 12px;
    line-height: 1.4;
    color: var(--vx-mint);
}

.node__title {
    font-size: 16px;
    font-weight: 600;
    line-height: 1.3;
    color: var(--vx-cream);
}

.node__body {
    font-size: 14px;
    line-height: 1.5;
    color: var(--vx-fg-on-dark-soft);
}

.node--end {
    .node__kicker,
    .node__title,
    .node__body { color: var(--vx-ink); }
}

.node__code {
    margin-top: 4px;
    padding: 0;
    background: none;
    font-family: mk.$mono;
    font-size: 13px;
    color: var(--vx-bone);
    overflow-wrap: anywhere;
}

.node__verdicts,
.node__chips {
    margin: 0;
    padding: 0;
    list-style: none;
}

.node__verdicts li {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 10px;
    padding: 8px 0;
    border-top: 1px solid var(--vx-hairline-on-dark);
    font-size: 14px;

    &:last-child { padding-bottom: 0; }

    strong { font-weight: 600; white-space: nowrap; }
}

.is-bad { color: var(--vx-coral); }
.is-warn { color: var(--vx-sand-amber); }
.is-ok { color: var(--vx-mint-light); }

.node__chips {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;

    li {
        padding: 4px 9px;
        border: 1px solid mk.bone(28%);
        border-radius: var(--radius-pill);
        font-size: 13px;
    }
}
</style>
