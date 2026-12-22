<script setup lang="ts">
// A sync, job or health state as a small pill. Each tone has its own glyph
// shape as well as its own colour, so the state reads without colour (WCAG
// 1.4.1): ok is a tick in a circle, busy a loop, wait a clock, warn a triangle,
// err a cross in an octagon, muted a dash.
import { computed } from 'vue'

export type VxTone = 'ok' | 'busy' | 'wait' | 'warn' | 'err' | 'muted'

const props = withDefaults(defineProps<{
    tone: VxTone
    label?: string

    /** Show only the glyph; label then becomes the accessible name and tooltip. */
    iconOnly?: boolean

    /** A longer explanation for the tooltip. */
    title?: string
    size?: 'sm' | 'md'
}>(), { label: '', iconOnly: false, title: '', size: 'sm' })

const GLYPHS: Record<VxTone, string> = {
    ok: 'mdi-check-circle-outline',
    busy: 'mdi-sync',
    wait: 'mdi-clock-outline',
    warn: 'mdi-alert-outline',
    err: 'mdi-close-octagon-outline',
    muted: 'mdi-minus-circle-outline',
}

const glyph = computed<string>(() => GLYPHS[props.tone])
const tip = computed<string>(() => props.title || props.label)
</script>

<template>
    <span
        class="vx-pill"
        :class="[`vx-pill--${tone}`, `vx-pill--${size}`, { 'vx-pill--icon': iconOnly }]"
        :title="tip || undefined"
        :role="iconOnly ? 'img' : undefined"
        :aria-label="iconOnly ? tip : undefined"
    >
        <VIcon
            :icon="glyph"
            :size="size === 'sm' ? 14 : 16"
            aria-hidden="true"
        />
        <span
            v-if="!iconOnly && label"
            class="vx-pill__label"
        >{{ label }}</span>
    </span>
</template>

<style scoped lang="scss">
.vx-pill {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    white-space: nowrap;
    font-size: 12px;
    font-weight: 500;
    line-height: 1;

    &--md { font-size: 13px; gap: 6px; }

    &--ok { color: var(--vx-ok-fg); }
    &--busy { color: var(--vx-busy-fg); }
    &--wait { color: var(--vx-wait-fg); }
    &--warn { color: var(--vx-warn-fg); }
    &--err { color: var(--vx-danger-fg); }
    &--muted { color: var(--vx-text-muted); }
}
</style>
