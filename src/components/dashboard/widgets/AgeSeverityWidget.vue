<script setup lang="ts">
// How long findings have been open, by severity. Critical findings in the older
// age columns are the SLA breaches.
import { computed } from 'vue'
import DashboardWidget from '../DashboardWidget.vue'
import HeatmapPanel from '../charts/HeatmapPanel.vue'
import { useDashboardSource } from '@/composables/useDashboardSource'
import { useFindings, type AgeSeverityDataset } from '@/composables/useFindings'
import type { WidgetEmits, WidgetProps } from '@/dashboard/widget-props'

const props = defineProps<WidgetProps>()
const emit = defineEmits<WidgetEmits>()

const findings = useFindings()

const src = useDashboardSource<AgeSeverityDataset>(
    () => `analysis:age-severity:${props.fullName}`,
    (signal: AbortSignal) => findings.fetchAgeSeverity(props.fullName || undefined, undefined, signal),
    { domain: 'findings' },
)

const cells = computed(() => src.data.value?.cells ?? [])

const SEV_ORDER = ['critical', 'high', 'medium', 'low', 'unknown']

const rows = computed(() => {
    const bySeverity = new Map<string, { x: string; y: number }[]>()
    for (const c of cells.value) {
        const row = bySeverity.get(c.severity) ?? []

        row.push({ x: c.age, y: c.count })
        bySeverity.set(c.severity, row)
    }

    // Apex draws the first series at the bottom; reverse so critical reads on top.
    return [...bySeverity.entries()]
        .sort((a, b) => SEV_ORDER.indexOf(b[0]) - SEV_ORDER.indexOf(a[0]))
        .map(([name, data]) => ({ name, data }))
})

const isEmpty = computed(() => src.loaded.value && !src.error.value && cells.value.length === 0)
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
        <HeatmapPanel :rows="rows" />
    </DashboardWidget>
</template>
