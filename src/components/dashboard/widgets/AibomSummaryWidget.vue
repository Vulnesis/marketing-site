<script setup lang="ts">
// AI bill of materials rollup: distinct AI agents, SDKs and models discovered
// across the org. Replaces the per-repo table the old dashboard rendered,
// the drill-down lives on /resolve/ai-inventory.
import { computed } from 'vue'
import DashboardWidget from '../DashboardWidget.vue'
import DonutPanel from '../charts/DonutPanel.vue'
import { useDashboardSource } from '@/composables/useDashboardSource'
import { useVdbAuthStore, type AibomSummaryResponse } from '@/stores/vdb-auth'
import type { WidgetEmits, WidgetProps } from '@/dashboard/widget-props'

const props = defineProps<WidgetProps>()
const emit = defineEmits<WidgetEmits>()

const auth = useVdbAuthStore()

const src = useDashboardSource<AibomSummaryResponse>(
    'ai-inventory/summary',
    () => auth.fetchAiInventorySummary(),
    { domain: 'other' },
)

const summary = computed(() => src.data.value)

const labels = ['Agents', 'SDKs', 'Models', 'Conventions']

const values = computed(() => {
    const s = summary.value
    if (!s) return []

    return [s.agents, s.sdks, s.models, s.conventions]
})

const isEmpty = computed(() => src.loaded.value
    && !src.error.value
    && !values.value.some(v => v > 0))
</script>

<template>
    <DashboardWidget
        v-bind="props"
        :loading="src.loading.value"
        :error="src.error.value"
        :not-implemented="src.notImplemented.value"
        :empty="isEmpty"
        empty-hint="Run `vulnesis aibom` to discover AI agents, SDKs and models."
        @hide="emit('hide')"
        @move="(d) => emit('move', d)"
        @retry="src.reload"
    >
        <DonutPanel
            :labels="labels"
            :values="values"
            total-label="Components"
        />
    </DashboardWidget>
</template>
