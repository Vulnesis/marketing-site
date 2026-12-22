<script setup lang="ts">
// CVSS (how bad if exploited) against EPSS (how likely it is to be exploited).
// The top-right quadrant is the work queue; the top-left is what severity-only
// prioritisation over-invests in. Known-exploited findings are split into their
// own series so they stay visible against the bulk.
import { computed } from 'vue'
import DashboardWidget from '../DashboardWidget.vue'
import ScatterPanel from '../charts/ScatterPanel.vue'
import { useDashboardSource } from '@/composables/useDashboardSource'
import { useFindings, type CvssEpssScatterDataset } from '@/composables/useFindings'
import type { WidgetEmits, WidgetProps } from '@/dashboard/widget-props'

const props = defineProps<WidgetProps>()
const emit = defineEmits<WidgetEmits>()

const findings = useFindings()

const src = useDashboardSource<CvssEpssScatterDataset>(
    () => `analysis:cvss-epss-scatter:${props.fullName}`,
    (signal: AbortSignal) => findings.fetchCvssEpssScatter(props.fullName || undefined, undefined, signal),
    { domain: 'findings' },
)

const points = computed(() => src.data.value?.points ?? [])

const series = computed(() => {
    const exploited = points.value.filter(p => p.exploitable)
    const rest = points.value.filter(p => !p.exploitable)
    const toXy = (p: { cvss: number; epss: number }) => ({ x: p.cvss, y: p.epss })

    return [
        { name: 'Other', data: rest.map(toXy), color: 'rgb(var(--v-theme-info))' },
        { name: 'Known exploited', data: exploited.map(toXy), color: 'var(--vx-sev-critical)' },
    ].filter(s => s.data.length)
})

const isEmpty = computed(() => src.loaded.value && !src.error.value && points.value.length === 0)
</script>

<template>
    <DashboardWidget
        v-bind="props"
        :loading="src.loading.value"
        :error="src.error.value"
        :not-implemented="src.notImplemented.value"
        :empty="isEmpty"
        empty-hint="No findings carry both a CVSS and an EPSS score yet."
        @hide="emit('hide')"
        @move="(d) => emit('move', d)"
        @retry="src.reload"
    >
        <ScatterPanel
            :series="series"
            x-title="CVSS"
            y-title="EPSS"
            :x-max="10"
            :y-max="1"
            :quadrant="{ x: 7, y: 0.5, label: 'Likely and severe' }"
        />
    </DashboardWidget>
</template>
