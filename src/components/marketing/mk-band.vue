<script setup lang="ts">
// One band of a marketing page. Cream is the ground, sand is a pause and ink is
// emphasis; `src/shared/marketing-bands.ts` holds the rules for their order.
import { provide } from 'vue'
import { MK_TONE_KEY, type BandTone } from '@shared/marketing-bands'
import { useDarkChrome } from '@/composables/useDarkChrome'

const props = withDefaults(defineProps<{
    tone?: BandTone
    id?: string

    /** Drop the top padding: the band continues the one above it. */
    flush?: boolean

    /** A 24px top: a new topic that follows closely. */
    short?: boolean

    /** Wrap the slot in the 1360px column. */
    wrap?: boolean
}>(), {
    tone: `cream`,
    id: undefined,
    flush: false,
    short: false,
    wrap: true,
})

provide(MK_TONE_KEY, props.tone)

// An ink band's controls take the dark theme's gold.
const darkChrome = useDarkChrome(() => props.tone === 'ink')
</script>

<template>
    <section
        :id="id"
        class="mk-section"
        :class="[{
            'mk-section--ink': tone === 'ink',
            'mk-section--sand': tone === 'sand',
            'mk-section--flush-top': flush,
            'mk-section--short-top': short && !flush,
        }, darkChrome]"
        :data-band="tone"
    >
        <div
            v-if="wrap"
            class="mk-wrap"
        >
            <slot />
        </div>
        <slot v-else />
    </section>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;

@include mk.section;
@include mk.wrap;
</style>
