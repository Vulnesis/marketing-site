<script setup lang="ts">
// One Safe Harbour workspace capture (SH_SHOTS in @shared/safe-harbour-marketing). The page draws
// it from the first paint, so a visitor without JavaScript sees it too. Once the browser confirms
// that both themes load, SfShots redraws it with the Light and Dark switch.
import { computed } from 'vue'
import MarketingShot from '@/components/marketing/marketing-shot.vue'
import SfShots from '@/components/software-factory/sf-shots.vue'
import { SH_SHOTS, shShot, type ShShotSpec } from '@shared/safe-harbour-marketing'

const props = withDefaults(defineProps<{
    stem: string

    /** Pins the theme of the first paint; a mixed page such as the home page shows the light capture. */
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
            :name="spec.stem"
            :alt="spec.alt"
            :width="spec.width"
            :height="spec.height"
            :theme="spec.themes.length > 1 ? theme : spec.themes[0]"
        />
    </SfShots>
</template>
