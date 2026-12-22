<script setup lang="ts">
// A model provider's mark on a tile. The SVGs are in public/icons/ai/ and
// resolve through @shared/ai-marks, which reads Belai provider names, firewall
// slugs and the free-form names an AIBOM or a session reports. A custom provider
// gets the neutral glyph, never a guessed vendor.
//
// Sizes follow .repo/ai-provider-marks.md: 18 for log lines and the
// footer, 24 for table cells and rails, 32 for list rows, 40 for group headers.
//
// `tenant` is for pages a tenant reads: the platform's Workers AI slugs show as
// Strix or System One (@shared/tenant-model-label).
import { providerMark } from '@shared/ai-marks'
import { tenantLabel, tenantProviderValue } from '@shared/tenant-model-label'
import { computed } from 'vue'

const props = withDefaults(defineProps<{
    slug: string | null | undefined
    size?: number
    withLabel?: boolean
    tenant?: boolean
}>(), { size: 24, withLabel: false, tenant: false })

const mark = computed(() => providerMark(props.tenant ? tenantProviderValue(tenantLabel(props.slug, '')[0]) : props.slug))
const tileStyle = computed((): string => `width:${props.size}px;height:${props.size}px;border-radius:${Math.max(4, Math.round(props.size * 0.25))}px`)
const imgSize = computed((): number => Math.round(props.size * 0.62))
</script>

<template>
    <span
        class="provider-mark"
        :title="mark.title"
    >
        <span
            class="provider-mark__tile"
            :style="tileStyle"
        >
            <img
                :src="mark.src"
                :alt="withLabel ? '' : `${mark.title} logo`"
                :width="imgSize"
                :height="imgSize"
                loading="lazy"
                decoding="async"
            >
        </span>
        <span
            v-if="withLabel"
            class="provider-mark__label"
        >{{ mark.title }}</span>
    </span>
</template>

<style scoped lang="scss">
@use '@styles/ai-mark-tile' as tile;

.provider-mark {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
    vertical-align: middle;
}

.provider-mark__tile {
    @include tile.tile;
}

.provider-mark__label {
    font-size: 0.86rem;
    font-weight: 600;
    white-space: nowrap;
}
</style>
