<script setup lang="ts">
// Severity as originally reported by the scanner vs severity after Vulnesis
// enrichment. The gap is the value the enrichment adds, and where a vendor's
// "medium" turns out to be a KEV.
import { computed } from 'vue'
import DashboardWidget from '../DashboardWidget.vue'
import StackedBarPanel from '../charts/StackedBarPanel.vue'
import { useDashboardSource } from '@/composables/useDashboardSource'
import { useFindings, type EnrichedSeverityDataset } from '@/composables/useFindings'
import { SEVERITY_COLORS } from '../charts/chart-theme'
import type { WidgetEmits, WidgetProps } from '@/dashboard/widget-props'

const props = defineProps<WidgetProps>()
const emit = defineEmits<WidgetEmits>()

const findings = useFindings()

const src = useDashboardSource<EnrichedSeverityDataset>(
    () => `analysis:enriched-severity:${props.fullName}`,
    (signal: AbortSignal) => findings.fetchEnrichedSeverity(props.fullName || undefined, undefined, signal),
    { domain: 'findings' },
)

const SEVERITIES = ['critical', 'high', 'medium', 'low', 'unknown']

const categories = ['As reported', 'After enrichment']

const series = computed(() => {
    const original = src.data.value?.original ?? []
    const current = src.data.value?.current ?? []

    const count = (list: { severity: string; count: number }[], sev: string) =>
        list.find(s => s.severity.toLowerCase() === sev)?.count ?? 0

    return SEVERITIES.map(sev => ({
        name: sev[0].toUpperCase() + sev.slice(1),
        data: [count(original, sev), count(current, sev)],
        color: SEVERITY_COLORS[sev],
    }))
})

const isEmpty = computed(() => src.loaded.value
    && !src.error.value
    && !series.value.some(s => s.data.some(v => v > 0)))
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
        <StackedBarPanel
            :categories="categories"
            :series="series"
            horizontal
        />
    </DashboardWidget>
</template>
