<script setup lang="ts">
// Current triage/VEX state of every deduped open finding.
import { computed } from 'vue'
import DashboardWidget from '../DashboardWidget.vue'
import DonutPanel from '../charts/DonutPanel.vue'
import { useDashboardSource } from '@/composables/useDashboardSource'
import { useFindings, type StateDistributionDataset } from '@/composables/useFindings'
import type { WidgetEmits, WidgetProps } from '@/dashboard/widget-props'

const props = defineProps<WidgetProps>()
const emit = defineEmits<WidgetEmits>()

const findings = useFindings()

const src = useDashboardSource<StateDistributionDataset>(
    () => `analysis:state-distribution:${props.fullName}`,
    (signal: AbortSignal) => findings.fetchStateDistribution(props.fullName || undefined, undefined, signal),
    { domain: 'findings' },
)

const rows = computed(() => src.data.value?.distribution ?? [])

const labels = computed(() => rows.value.map(r => r.state.replace(/_/g, ' ')))
const values = computed(() => rows.value.map(r => r.count))
const isEmpty = computed(() => src.loaded.value && !src.error.value && !values.value.some(v => v > 0))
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
        <DonutPanel
            :labels="labels"
            :values="values"
            total-label="Findings"
        />
    </DashboardWidget>
</template>
