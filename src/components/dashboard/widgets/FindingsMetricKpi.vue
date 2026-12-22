<script setup lang="ts">
// Backs the entire findings KPI ribbon: one component, parameterised by which
// field of FindingsMetrics it reads.
//
// All instances share a single /findings/metrics?scope=lite request via
// useDashboardSource's in-flight dedup: ten tiles, one HTTP call.
//
// `scope=lite` is deliberate and load-bearing: the full metrics response computes
// the catalog-heavy buckets (fixable/unfixable via the 225M-row
// CVEMetadataReferences join; exploitable via CVEMetadataReferences + CVEAlias)
// and takes ~60s versus ~3s for lite. Tiles reading a catalog-heavy bucket must
// set `full` so they fetch the (cached, slower) full set instead of reading the
// lite pass's placeholder 0: see the `metric: 'exploitable'` entry in the
// dashboard registry.
import { computed } from 'vue'
import DashboardWidget from '../DashboardWidget.vue'
import KpiValue from '../charts/KpiValue.vue'
import { useDashboardSource } from '@/composables/useDashboardSource'
import { useFindings, type FindingsMetrics } from '@/composables/useFindings'
import { TWELVE_HOURS_MS } from '@/lib/dashboard-cache/types'
import type { WidgetEmits, WidgetProps } from '@/dashboard/widget-props'

const props = defineProps<WidgetProps & {
    metric: keyof FindingsMetrics
    accent?: string
    caption?: string
    // Set for catalog-heavy buckets (exploitable, fixable, unfixable), the lite
    // pass returns those as 0, so the tile must read the full set.
    full?: boolean
}>()

const emit = defineEmits<WidgetEmits>()

const findings = useFindings()

const src = useDashboardSource<FindingsMetrics>(
    () => `findings/metrics:${props.full ? 'full' : 'lite'}:${props.fullName}`,
    (signal: AbortSignal) => findings.fetchMetrics(
        props.full ? undefined : 'lite', props.fullName || undefined, undefined, signal,
    ),
    // A heavy tile (the full metrics pass) may paint stale rather than refresh
    // itself: that endpoint sits behind a 25s server guard, and nobody asked.
    // The lite pass is a worklist headline, so it always refreshes behind its
    // cached value; the full pass keeps the 12h rule.
    {
        autoRevalidate: () => props.cost !== 'heavy',
        domain: 'findings',
        maxAge: () => (props.full ? TWELVE_HOURS_MS : 0),
    },
)

const value = computed(() => {
    const m = src.data.value
    if (!m) return null
    const v = m[props.metric]

    return typeof v === 'number' ? v : null
})
</script>

<template>
    <DashboardWidget
        v-bind="props"
        :loading="src.loading.value"
        :error="src.error.value"
        :not-implemented="src.notImplemented.value"
        @hide="emit('hide')"
        @move="(d) => emit('move', d)"
        @retry="src.reload"
    >
        <KpiValue
            :value="value"
            :accent="accent"
            :caption="caption"
            :to="deepLink"
            :inspect-id="props.id"
        />
    </DashboardWidget>
</template>
