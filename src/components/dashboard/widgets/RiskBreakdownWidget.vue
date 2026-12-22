<script setup lang="ts">
// Every open finding assigned to exactly one bucket by its highest-priority risk
// attribute (malware > exploitable > reachable > fix available > aged > other),
// so the buckets sum to the open total rather than double-counting.
import { computed } from 'vue'
import DashboardWidget from '../DashboardWidget.vue'
import BarPanel from '../charts/BarPanel.vue'
import { useDashboardSource } from '@/composables/useDashboardSource'
import { useFindings, type RiskBreakdownDataset } from '@/composables/useFindings'
import type { WidgetEmits, WidgetProps } from '@/dashboard/widget-props'

const props = defineProps<WidgetProps>()
const emit = defineEmits<WidgetEmits>()

const findings = useFindings()

const src = useDashboardSource<RiskBreakdownDataset>(
    () => `analysis:risk-breakdown:${props.fullName}`,
    (signal: AbortSignal) => findings.fetchRiskBreakdown(props.fullName || undefined, undefined, signal),
    { domain: 'findings' },
)

const buckets = computed(() => src.data.value?.buckets ?? [])
const categories = computed(() => buckets.value.map(b => b.label))
const values = computed(() => buckets.value.map(b => b.count))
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
        <BarPanel
            :categories="categories"
            :values="values"
            series-name="Open findings"
            horizontal
        />
    </DashboardWidget>
</template>
