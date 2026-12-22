<script setup lang="ts">
// Backs every repo-mode facet: scan tooling, CLI environment, manifests,
// reachability, triage. One component, one registry entry per facet.
//
// All instances share a single /repositories/facets request via the dedup cache,
// so fifteen tiles cost one round trip.
import { computed } from 'vue'
import DashboardWidget from '../DashboardWidget.vue'
import BarPanel from '../charts/BarPanel.vue'
import DonutPanel from '../charts/DonutPanel.vue'
import { useDashboardSource } from '@/composables/useDashboardSource'
import { useRepositories, type RepoFacetId, type RepoFacetsResponse } from '@/composables/useRepositories'
import type { WidgetEmits, WidgetProps } from '@/dashboard/widget-props'

const props = defineProps<WidgetProps & {
    facet: RepoFacetId
    chart?: 'bar' | 'donut'
    limit?: number
    /** Shown when this repo simply has no data of this kind. */
    hint?: string
}>()

const emit = defineEmits<WidgetEmits>()

const repos = useRepositories()

const src = useDashboardSource<RepoFacetsResponse>(
    () => `repositories/facets:${props.fullName}`,
    () => repos.fetchRepositoryFacets(props.fullName),
    // Repo mode only; there is nothing to fetch without a repo.
    { immediate: Boolean(props.fullName), domain: 'repos' },
)

const rows = computed(() => (src.data.value?.facets?.[props.facet] ?? []).slice(0, props.limit ?? 10))

const labels = computed(() => rows.value.map(r => r.label))
const values = computed(() => rows.value.map(r => r.count))

// A facet whose query failed is reported as an error on that tile alone; the
// rest of the response is still good.
const failed = computed(() => (src.data.value?.partial ?? []).includes(props.facet))

const isEmpty = computed(() => src.loaded.value
    && !src.error.value
    && !failed.value
    && rows.value.length === 0)
</script>

<template>
    <DashboardWidget
        v-bind="props"
        :loading="src.loading.value"
        :error="failed ? 'This metric could not be computed.' : src.error.value"
        :not-implemented="src.notImplemented.value"
        :empty="isEmpty"
        :empty-hint="hint"
        @hide="emit('hide')"
        @move="(d) => emit('move', d)"
        @retry="src.reload"
    >
        <DonutPanel
            v-if="chart === 'donut'"
            :labels="labels"
            :values="values"
        />
        <BarPanel
            v-else
            :categories="labels"
            :values="values"
            series-name="Count"
            horizontal
        />
    </DashboardWidget>
</template>
