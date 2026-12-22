<script setup lang="ts">
// A terminal window drawn from typed lines, so the control rail can swap
// transcripts without each one being hand-written markup.
import type { TerminalLine } from '@/shared/firewall-controls'

defineProps<{
    title: string
    lines: TerminalLine[]
}>()
</script>

<template>
    <div class="fw-term">
        <div
            class="fw-term__bar"
            aria-hidden="true"
        >
            <i /><i /><i />
            <span>{{ title }}</span>
        </div>
        <pre
            class="fw-term__body"
            :aria-label="title"
        ><span
            v-for="(l, i) in lines"
            :key="i"
            class="fw-term__line"
            :class="`fw-term__line--${l.kind}`"
        >{{ l.text || ' ' }}</span></pre>
    </div>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;

.fw-term {
    border-radius: 12px;
    overflow: hidden;
    background: var(--vx-ink-3);
    border: 1px solid var(--vx-mint-30);
    box-shadow: 0 26px 70px color-mix(in srgb, var(--vx-black) 45%, transparent);
}

.fw-term__bar {
    display: flex;
    align-items: center;
    gap: 6px;
    height: 30px;
    padding: 0 12px;
    background: var(--vx-ink-2);

    i { width: 9px; height: 9px; border-radius: 50%; display: block; background: mk.bone(25%); }

    span {
        margin-left: 8px;
        font-family: var(--font-mono);
        font-size: 11px;
        color: mk.bone(65%);
    }
}

.fw-term__body {
    margin: 0;
    padding: 18px 20px;
    font-family: var(--font-mono);
    font-size: 12.5px;
    line-height: 1.7;
    color: var(--vx-bone);
    overflow-x: auto;
    white-space: pre;
}

.fw-term__line {
    display: block;
    min-height: 1.7em;

    &--dim { color: mk.$on-dark-faint; }
    &--cmd { color: var(--vx-cream); font-weight: 500; }
    &--err { color: var(--vx-coral); }
    &--ok { color: var(--vx-mint-light); }
}
</style>
