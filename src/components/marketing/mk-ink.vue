<script setup lang="ts">
// A hand-built ink section on a light marketing page (a page-specific hero, a dark
// panel) whose Vuetify controls must use the dark theme, as on every other ink
// surface: canary gold with ink text, never the light theme's brown primary. It renders
// one element of the given tag and adds nothing but the theme. mk-hero, mk-band
// tone="ink" and mk-cta already do this; use this only for a section they cannot draw.
import { useDarkChrome } from '@/composables/useDarkChrome'

withDefaults(defineProps<{
    tag?: string
}>(), {
    tag: `div`,
})

const darkChrome = useDarkChrome()
</script>

<template>
    <component
        :is="tag"
        :class="darkChrome"
    >
        <slot />
    </component>
</template>
