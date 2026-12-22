<script setup lang="ts">
// One Safe Harbour workspace capture (SH_SHOTS in @shared/safe-harbour-marketing). The slot asks
// the browser whether the capture is published and draws it once it loads; until then, and for
// good if it never lands, it draws the older capture named as the placeholder. A page never shows
// a broken image or an empty frame.
import { computed } from 'vue'
import MarketingShot from '@/components/marketing/marketing-shot.vue'
import SfShots from '@/components/software-factory/sf-shots.vue'
import { SH_SHOTS, shShot, type ShShotSpec } from '@shared/safe-harbour-marketing'

const props = withDefaults(defineProps<{
    stem: string

    /** Pins the placeholder's theme; a mixed page such as the home page shows the light capture. */
    theme?: 'auto' | 'light' | 'dark'
}>(), { theme: 'auto' })

const spec = computed<ShShotSpec>(() => shShot(props.stem))
</script>

<template>
    <SfShots
        :stems="[spec.stem]"
        :catalog="SH_SHOTS"
    >
        <MarketingShot
            :name="spec.placeholder.name"
            :alt="spec.placeholder.alt"
            :width="spec.placeholder.width"
            :height="spec.placeholder.height"
            :theme="theme"
        />
    </SfShots>
</template>
