<script setup lang="ts">
// Where attacks against the org's CVEs are actually coming from, and what the
// attackers do. Backed by CrowdSec community sightings, so this is observed
// in-the-wild behaviour rather than theoretical exposure.
import { computed } from 'vue'
import DashboardWidget from '../DashboardWidget.vue'
import BarPanel from '../charts/BarPanel.vue'
import { useDashboardSource } from '@/composables/useDashboardSource'
import { useFindings, type CrowdSecBehavioursDataset, type CrowdSecGeoDataset } from '@/composables/useFindings'
import type { WidgetEmits, WidgetProps } from '@/dashboard/widget-props'

const props = defineProps<WidgetProps & {
    dimension: 'countries' | 'asns' | 'behaviours'
}>()

const emit = defineEmits<WidgetEmits>()

const findings = useFindings()

const isBehaviours = computed(() => props.dimension === 'behaviours')

// Geo and behaviours are separate endpoints; countries/asns share the geo one.
const src = useDashboardSource<CrowdSecGeoDataset | CrowdSecBehavioursDataset>(
    () => `analysis:crowdsec-${isBehaviours.value ? 'behaviours' : 'geo'}:${props.fullName}`,
    (signal: AbortSignal) => (isBehaviours.value
        ? findings.fetchCrowdSecBehaviours(props.fullName || undefined, undefined, signal)
        : findings.fetchCrowdSecGeo(props.fullName || undefined, undefined, signal)),
    { domain: 'findings' },
)

// The array guards are load-bearing, not defensive noise. The declared dataset
// types make every array non-optional, so TypeScript sees no way for these to be
// undefined — but the value arriving here is whatever JSON the endpoint sent. An
// error body carries no `dataset` discriminant, falls through to the geo branch,
// and `undefined.slice` throws inside a computed, which takes down the whole
// dashboard render rather than this one widget. An absent array is the same
// state as an empty one for this chart, so treat it that way.
const rows = computed(() => {
    const data = src.data.value
    if (!data) return []
    if (data.dataset === 'crowdsec-behaviours') return (data.behaviours ?? []).slice(0, 10)

    return ((props.dimension === 'asns' ? data.asns : data.countries) ?? []).slice(0, 10)
})

const categories = computed(() => rows.value.map(r => r.label))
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
        empty-hint="No in-the-wild sightings recorded against your findings."
        @hide="emit('hide')"
        @move="(d) => emit('move', d)"
        @retry="src.reload"
    >
        <BarPanel
            :categories="categories"
            :values="values"
            series-name="Sightings"
            horizontal
        />
    </DashboardWidget>
</template>
