<script setup lang="ts">
// KPI tiles sourced from the various cheap /*/stats endpoints (repos, packages,
// malware, containers, KEV catalog). One component, one registry entry per number.
//
// Tiles reading the same endpoint share a single request via the dedup cache.
import { computed } from 'vue'
import DashboardWidget from '../DashboardWidget.vue'
import KpiValue from '../charts/KpiValue.vue'
import { useDashboardSource, type SourceResult } from '@/composables/useDashboardSource'
import { useRepositories } from '@/composables/useRepositories'
import { useScannerResults } from '@/composables/useScannerResults'
import { useMalware } from '@/composables/useMalware'
import { useEolSoftware } from '@/composables/useEolSoftware'
import { useContainers } from '@/composables/useContainers'
import { useKevWatch } from '@/composables/useKevWatch'
import { domainForStatSource } from '@/lib/dashboard-cache/domains'
import type { WidgetEmits, WidgetProps } from '@/dashboard/widget-props'

export type StatSource =
    | 'repositories' | 'packages' | 'malware' | 'eol' | 'containers' | 'kev'

const props = defineProps<WidgetProps & {
    source: StatSource

    /** Dot-free key into the stats payload, e.g. 'totalRepos'. */
    field: string
    accent?: string
    caption?: string
}>()

const emit = defineEmits<WidgetEmits>()

const repos = useRepositories()
const scans = useScannerResults()
const malware = useMalware()
const eol = useEolSoftware()
const containers = useContainers()
const kev = useKevWatch()

type StatValue = number | string | boolean | object | null
type Stats = Record<string, StatValue>

/** Every stats endpoint returns a flat object; the widget reads one field of it. */
const widen = (res: { data?: object; error?: string; notImplemented?: boolean; notFound?: boolean }): SourceResult<Stats> => {
    if (res.error) return { error: res.error }
    if (res.notImplemented || res.notFound) return { notImplemented: true }

    return { data: (res.data ?? {}) as Stats }
}

const load = async (): Promise<SourceResult<Stats>> => {
    const repo = props.fullName || undefined

    switch (props.source) {
    case 'repositories': return widen(await repos.fetchRepositoryStats())
    case 'packages': return widen(await scans.fetchOrgPackageStats())
    case 'malware': return widen(await malware.fetchMalwareStats())
    case 'eol': return widen(await eol.fetchEolStats())
    case 'containers': return widen(await containers.fetchContainerStats(repo))
    case 'kev': return widen(await kev.fetchKevStats())
    }
}

const src = useDashboardSource<Stats>(
    () => `stats:${props.source}:${props.fullName}`,
    load,
    // A heavy source paints stale rather than refreshing itself unasked.
    { autoRevalidate: () => props.cost !== 'heavy', domain: domainForStatSource(props.source) },
)

const value = computed(() => {
    const raw = src.data.value?.[props.field]

    return typeof raw === 'number' ? raw : null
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
        />
    </DashboardWidget>
</template>
