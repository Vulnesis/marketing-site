<script setup lang="ts">
/**
 * A single brand mark, drawn inside a parent <svg>.
 *
 * Marks are inlined rather than loaded as <img> so they can be tinted: the
 * gateway diagrams sit on both the dark and the cream sections, and several
 * brand colours (OpenAI purple, Rust black) are unreadable on ink-2. The
 * generated module carries a lightness-floored colour for that case.
 */
import { computed } from 'vue'
import { brandMarks } from '@/shared/brand-marks.generated'

interface Props {
    /** Key into `brandMarks`. An unknown id renders nothing rather than a broken tile. */
    id: string
    x: number
    y: number
    size?: number
    /** Background the mark sits on, which decides which of the two colours is used. */
    on?: 'dark' | 'light'
}

const props = withDefaults(defineProps<Props>(), { size: 22, on: 'dark' })

// trusted static: the body is generated at build time from the simple-icons and LobeHub SVGs (scripts/extract-brand-marks.mjs), never from page input.
const mark = computed(() => brandMarks[props.id])
const tint = computed(() => (props.on === 'light' ? mark.value?.hex : mark.value?.dark))
</script>

<template>
    <svg
        v-if="mark"
        :x="x"
        :y="y"
        :width="size"
        :height="size"
        :viewBox="mark.viewBox"
        :style="{ color: tint }"
        aria-hidden="true"
        focusable="false"
        v-html="mark.body"
    />
</template>
