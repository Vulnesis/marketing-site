<script setup lang="ts">
// Four lifecycle streams on one axis: when CVEs were published upstream, when we
// discovered them, when they were triaged, and scan cadence. The gap between
// "CVE published" and "discovered" is scan latency; the gap between "discovered"
// and "triaged" is the team's response latency.
import { computed, ref } from 'vue'
import DashboardWidget from '../DashboardWidget.vue'
import TimeSeriesPanel from '../charts/TimeSeriesPanel.vue'
import { useDashboardSource } from '@/composables/useDashboardSource'
import { useFindings, type AnalysisWindow, type TimelineDataset } from '@/composables/useFindings'
import type { WidgetEmits, WidgetProps } from '@/dashboard/widget-props'

const props = defineProps<WidgetProps>()
const emit = defineEmits<WidgetEmits>()

const findings = useFindings()

const WINDOWS: AnalysisWindow[] = ['24h', '48h', '7d', '14d', '28d', '30d']
const window = ref<AnalysisWindow>('30d')

const src = useDashboardSource<TimelineDataset>(
    () => `analysis:timeline:${window.value}:${props.fullName}`,
    (signal: AbortSignal) => findings.fetchTimeline(
        window.value, props.fullName || undefined, undefined, signal,
    ),
    { domain: 'findings' },
)

const COLORS: Record<string, string> = {
    discovered: 'rgb(var(--v-theme-info))',
    published: 'rgb(var(--v-theme-accent-purple))',
    triaged: 'rgb(var(--v-theme-success))',
    scans: 'var(--vx-line-strong)',
}

const series = computed(() => (src.data.value?.series ?? [])
    .filter(s => s.data.length)
    .map(s => ({ name: s.name, data: s.data, color: COLORS[s.key] })))

const isEmpty = computed(() => src.loaded.value && !src.error.value && series.value.length === 0)
</script>

<template>
    <DashboardWidget
        v-bind="props"
        :loading="src.loading.value"
        :error="src.error.value"
        :not-implemented="src.notImplemented.value"
        :empty="isEmpty"
        empty-hint="No lifecycle activity in this window."
        @hide="emit('hide')"
        @move="(d) => emit('move', d)"
        @retry="src.reload"
    >
        <template #actions>
            <select
                v-model="window"
                class="dw-window"
                aria-label="Time window"
            >
                <option
                    v-for="w in WINDOWS"
                    :key="w"
                    :value="w"
                >
                    {{ w }}
                </option>
            </select>
        </template>

        <TimeSeriesPanel
            :series="series"
            :height="240"
        />
    </DashboardWidget>
</template>

<style scoped>
.dw-window {
    font-size: 0.72rem; padding: 0.1rem 0.3rem; border-radius: 5px;
    color: inherit; background: transparent;
    border: 1px solid rgba(127, 127, 127, 0.3);
}
</style>
