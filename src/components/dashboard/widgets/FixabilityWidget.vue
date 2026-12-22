<script setup lang="ts">
// Fixable vs unfixable open findings.
//
// HEAVY, and the reason `scope=lite` exists everywhere else on this page: the
// full /findings/metrics response computes these two buckets through a six-channel
// join that includes the 185M-row CVEMetadataReferences table, roughly 60s
// against ~2s for lite. This is the ONLY widget permitted to omit scope=lite, and
// it does so only when the user explicitly asks it to compute.
import { computed, ref } from 'vue'
import DashboardWidget from '../DashboardWidget.vue'
import DonutPanel from '../charts/DonutPanel.vue'
import { useDashboardSource } from '@/composables/useDashboardSource'
import { useFindings, type FindingsMetrics } from '@/composables/useFindings'
import type { WidgetEmits, WidgetProps } from '@/dashboard/widget-props'

const props = defineProps<WidgetProps>()
const emit = defineEmits<WidgetEmits>()

const findings = useFindings()

const requested = ref(false)

const src = useDashboardSource<FindingsMetrics>(
    () => `findings/metrics:full:${props.fullName}`,
    (signal: AbortSignal) => findings.fetchMetrics(undefined, props.fullName || undefined, undefined, signal),
    { immediate: false, domain: 'findings' },
)

const compute = (): void => {
    requested.value = true
    void src.reload()
}

const labels = ['Fixable', 'Unfixable']

const values = computed(() => {
    const m = src.data.value
    if (!m) return []

    return [m.fixable, m.unfixable]
})

// A result computed on an earlier visit comes back from the persisted cache, so
// the Compute gate lifts without paying the full metrics pass again. It stays
// down while the cache is still being read, otherwise the donut flashes empty.
const settled = computed(() => (requested.value || src.loaded.value) && !src.hydrating.value)

const isEmpty = computed(() => settled.value
    && src.loaded.value
    && !src.error.value
    && !values.value.some(v => v > 0))
</script>

<template>
    <DashboardWidget
        v-bind="props"
        :awaiting-compute="!settled"
        :loading="src.loading.value || src.hydrating.value"
        :error="src.error.value"
        :not-implemented="src.notImplemented.value"
        :empty="isEmpty"
        empty-hint="No open findings to classify."
        @hide="emit('hide')"
        @move="(d) => emit('move', d)"
        @retry="compute"
    >
        <DonutPanel
            :labels="labels"
            :values="values"
            :colors="['rgb(var(--v-theme-success))', 'var(--vx-sev-critical)']"
            total-label="Open"
        />
    </DashboardWidget>
</template>
