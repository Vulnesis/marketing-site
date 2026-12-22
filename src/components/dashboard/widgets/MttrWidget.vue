<script setup lang="ts">
// Mean time to resolve, over time. The backend has computed this since the
// analysis endpoints landed but nothing has ever rendered it.
//
// Caveat worth knowing: MTTR rewards closing easy findings fast and says nothing
// about whether the *right* things were fixed, read it next to the exploitable
// and KEV tiles, not on its own.
import { computed } from 'vue'
import DashboardWidget from '../DashboardWidget.vue'
import TimeSeriesPanel from '../charts/TimeSeriesPanel.vue'
import { useDashboardSource } from '@/composables/useDashboardSource'
import { useFindings, type MttrDataset } from '@/composables/useFindings'
import type { WidgetEmits, WidgetProps } from '@/dashboard/widget-props'

const props = defineProps<WidgetProps>()
const emit = defineEmits<WidgetEmits>()

const findings = useFindings()

const src = useDashboardSource<MttrDataset>(
    () => `analysis:mttr:${props.fullName}`,
    (signal: AbortSignal) => findings.fetchMttr(props.fullName || undefined, undefined, signal),
    { domain: 'findings' },
)

const overTime = computed(() => src.data.value?.overTime ?? [])

const series = computed(() => [{
    name: 'MTTR (days)',
    data: overTime.value.map(p => [p.ts, Math.round(p.mttrDays * 10) / 10] as [number, number]),
    color: 'rgb(var(--v-theme-info))',
}])

// Headline: the most recent bucket, which is what "are we getting faster?" means.
const latest = computed(() => {
    const last = overTime.value[overTime.value.length - 1]

    return last ? Math.round(last.mttrDays * 10) / 10 : null
})

const isEmpty = computed(() => src.loaded.value && !src.error.value && overTime.value.length === 0)
</script>

<template>
    <DashboardWidget
        v-bind="props"
        :loading="src.loading.value"
        :error="src.error.value"
        :not-implemented="src.notImplemented.value"
        :empty="isEmpty"
        empty-hint="Nothing resolved yet: MTTR needs closed findings to measure."
        @hide="emit('hide')"
        @move="(d) => emit('move', d)"
        @retry="src.reload"
    >
        <template #actions>
            <span
                v-if="latest !== null"
                class="mttr__latest"
            >{{ latest }}d</span>
        </template>

        <TimeSeriesPanel
            :series="series"
            :height="220"
        />
    </DashboardWidget>
</template>

<style scoped>
.mttr__latest { font-size: 0.9rem; font-weight: 700; color: rgb(var(--v-theme-info)); }
</style>
