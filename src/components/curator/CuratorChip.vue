<script setup lang="ts">
// A small status chip used across the curator. The text carries the meaning; the
// tone only tints it, so it reads without colour. Not a VChip: package names and
// versions are case sensitive and VChip upper-cases.
import type { Tone } from '@/shared/manifest-curator/list'

withDefaults(defineProps<{
    tone?: Tone | 'plain'

    /** An mdi icon name shown before the text. */
    icon?: string
}>(), { tone: 'plain', icon: '' })
</script>

<template>
    <span
        class="cu-chip"
        :class="`cu-chip--${tone}`"
    >
        <VIcon
            v-if="icon"
            :icon="icon"
            size="14"
            aria-hidden="true"
        />
        <slot />
    </span>
</template>

<style scoped lang="scss">
@use './curator' as c;

.cu-chip {
    @include c.chip;

    &--ok { @include c.tone('ok'); }
    &--warn { @include c.tone('warn'); }
    &--bad { @include c.tone('bad'); }
    &--acc { @include c.tone('acc'); }
    &--mute { @include c.tone('mute'); }
}
</style>
