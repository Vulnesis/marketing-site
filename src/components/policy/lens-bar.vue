<script setup lang="ts">
// A stacked proportion bar for the sample lens on the policy pages: how many of
// ten sample records fail, or how a decision set splits them. The bar is
// decoration over the sentence beside it (aria-hidden); the counts are always
// said in text, so no state depends on colour.
import { computed } from 'vue'

export type LensTone = 'danger' | 'warn' | 'ok' | 'muted' | 'busy'

export interface LensSegment {
    key: string
    count: number
    tone: LensTone

    /** A CSS colour for a categorical segment (a source, a platform). Wins over the tone. */
    color?: string

    /** Names the segment for the hover title. */
    label?: string
}

const props = defineProps<{
    segments: LensSegment[]

    /** The whole the segments are a share of; defaults to their sum. */
    total?: number
}>()

const whole = computed<number>(() => props.total ?? props.segments.reduce((sum, s) => sum + s.count, 0))

const widthOf = (count: number): string => `${whole.value > 0 ? (count / whole.value) * 100 : 0}%`
</script>

<template>
    <div
        class="lens-bar"
        aria-hidden="true"
    >
        <span
            v-for="s in segments"
            :key="s.key"
            class="lens-bar__seg"
            :class="`lens-bar__seg--${s.tone}`"
            :style="{ width: widthOf(s.count), ...(s.color ? { background: s.color } : {}) }"
            :title="s.label ? `${s.label}: ${s.count.toLocaleString()}` : undefined"
        />
    </div>
</template>

<style scoped lang="scss">
.lens-bar {
    display: flex;
    height: 10px;
    border-radius: 5px;
    overflow: hidden;
    background: var(--vx-lane);
    border: 1px solid var(--vx-line);
}

.lens-bar__seg {
    height: 100%;
    transition: width 0.2s ease;

    &--danger { background: var(--vx-danger-line); }
    &--warn { background: var(--vx-warn-line); }
    &--ok { background: var(--vx-accent-fill); }
    &--muted { background: var(--vx-line-strong); }
    &--busy { background: var(--vx-accent-fg); }
}

@media (prefers-reduced-motion: reduce) {
    .lens-bar__seg { transition: none; }
}
</style>
