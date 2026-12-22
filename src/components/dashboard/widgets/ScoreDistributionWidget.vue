<script setup lang="ts">
// Distribution of findings across score buckets for one scoring system.
// Three registry entries (CVSS, EPSS, CESS) share one request, the endpoint
// returns every metric's distribution together.
import { computed } from 'vue'
import DashboardWidget from '../DashboardWidget.vue'
import BarPanel from '../charts/BarPanel.vue'
import { useDashboardSource } from '@/composables/useDashboardSource'
import { useFindings, type ScoreDistributionDataset } from '@/composables/useFindings'
import type { WidgetEmits, WidgetProps } from '@/dashboard/widget-props'

const props = defineProps<WidgetProps & {
    metric: string
    accent?: string
}>()

const emit = defineEmits<WidgetEmits>()

const findings = useFindings()

const src = useDashboardSource<ScoreDistributionDataset>(
    () => `analysis:score-distribution:${props.fullName}`,
    (signal: AbortSignal) => findings.fetchScoreDistribution(props.fullName || undefined, undefined, signal),
    { domain: 'findings' },
)

const rows = computed(() => (src.data.value?.distributions ?? [])
    .filter(d => d.metric.toLowerCase() === props.metric.toLowerCase()))

const categories = computed(() => rows.value.map(r => r.bucket))
const values = computed(() => rows.value.map(r => r.count))
const isEmpty = computed(() => src.loaded.value && !src.error.value && rows.value.length === 0)
</script>

<template>
    <DashboardWidget
        v-bind="props"
        :loading="src.loading.value"
        :error="src.error.value"
        :not-implemented="src.notImplemented.value"
        :empty="isEmpty"
        :empty-hint="`No findings carry a ${metric.toUpperCase()} score yet.`"
        @hide="emit('hide')"
        @move="(d) => emit('move', d)"
        @retry="src.reload"
    >
        <BarPanel
            :categories="categories"
            :values="values"
            :colors="accent ? [accent] : undefined"
            series-name="Findings"
            :horizontal="false"
            :distributed="false"
        />
    </DashboardWidget>
</template>
