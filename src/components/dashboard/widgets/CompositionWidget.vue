<script setup lang="ts">
// What the exposure is made of, by ecosystem or by scanner category. Both
// dimensions arrive in one response, so the two tiles share a single request.
import { computed } from 'vue'
import DashboardWidget from '../DashboardWidget.vue'
import DonutPanel from '../charts/DonutPanel.vue'
import { useDashboardSource } from '@/composables/useDashboardSource'
import { useFindings, type CompositionDataset } from '@/composables/useFindings'
import type { WidgetEmits, WidgetProps } from '@/dashboard/widget-props'

const props = defineProps<WidgetProps & {
    dimension: 'ecosystems' | 'categories'
}>()

const emit = defineEmits<WidgetEmits>()

const findings = useFindings()

const src = useDashboardSource<CompositionDataset>(
    () => `analysis:composition:${props.fullName}`,
    (signal: AbortSignal) => findings.fetchComposition(props.fullName || undefined, undefined, signal),
    { domain: 'findings' },
)

const rows = computed(() => src.data.value?.[props.dimension] ?? [])
const labels = computed(() => rows.value.map(r => r.label))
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
