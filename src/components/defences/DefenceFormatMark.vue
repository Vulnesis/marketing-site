<script setup lang="ts">
// A rule format's monogram. On the console it sits on a light tile with the brand
// colour as an underline, so a dark or orange brand stays visible on the teal
// black surface in both themes, the same way the bug bounty platform marks do.
// On the public pages the `solid` variant fills the tile with the brand colour.
// A feed type with no entry (the combined catalogue feed) renders nothing.
import { computed } from 'vue'
import { detectionFormat } from '@/shared/detection-formats'

const props = withDefaults(defineProps<{
    feedType: string | null | undefined
    size?: number
    variant?: 'tile' | 'solid'
    round?: boolean
}>(), { size: 28, variant: 'tile', round: false })

const format = computed(() => detectionFormat(props.feedType))

const style = computed<Record<string, string>>(() => {
    const f = format.value

    if (!f) return {}

    return {
        '--dfm-size': `${props.size}px`,
        '--dfm-color': f.color,
    }
})
</script>

<template>
    <span
        v-if="format"
        class="dfm"
        :class="[`dfm--${variant}`, { 'dfm--round': round }]"
        :style="style"
        aria-hidden="true"
    >{{ format.mono }}</span>
</template>

<style scoped lang="scss">
.dfm {
    flex: none;
    display: inline-grid;
    place-items: center;
    box-sizing: border-box;
    width: var(--dfm-size);
    height: var(--dfm-size);
    border-radius: 6px;
    font-family: var(--font-mono);
    font-weight: 500;
    font-size: calc(var(--dfm-size) * 0.43);
    line-height: 1;

    &--round { border-radius: 999px; }

    // White is an external brand-mark ground, not a kit surface.
    &--tile {
        background: var(--vx-white);
        color: var(--dfm-color);
        border-bottom: 3px solid var(--dfm-color);
    }

    &--solid {
        background: var(--dfm-color);
        color: var(--vx-white);
    }
}
</style>
