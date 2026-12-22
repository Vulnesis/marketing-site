<script setup lang="ts">
// Which scanners/sources are producing the exposure. Treemap because the
// relative mass is the point, one source usually dominates.
import { computed } from 'vue'
import DashboardWidget from '../DashboardWidget.vue'
import TreemapPanel from '../charts/TreemapPanel.vue'
import { useDashboardSource } from '@/composables/useDashboardSource'
import { useFindings, type ExposureSourcesDataset } from '@/composables/useFindings'
import type { WidgetEmits, WidgetProps } from '@/dashboard/widget-props'

const props = defineProps<WidgetProps>()
const emit = defineEmits<WidgetEmits>()

const findings = useFindings()

const src = useDashboardSource<ExposureSourcesDataset>(
    () => `analysis:exposure-sources:${props.fullName}`,
    (signal: AbortSignal) => findings.fetchExposureSources(props.fullName || undefined, undefined, signal),
    { domain: 'findings' },
)

const items = computed(() => (src.data.value?.sources ?? [])
    .map(s => ({ label: s.source, value: s.count })))

const isEmpty = computed(() => src.loaded.value && !src.error.value && items.value.length === 0)
</script>

<template>
    <DashboardWidget
        v-bind="props"
        :loading="src.loading.value"
        :error="src.error.value"
        :not-implemented="src.notImplemented.value"
        :empty="isEmpty"
        @hide="emit('hide')"
        @move="(d) => emit('move', d)"
        @retry="src.reload"
    >
        <TreemapPanel :items="items" />
    </DashboardWidget>
</template>
