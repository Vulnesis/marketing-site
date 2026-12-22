<script setup lang="ts">
// Backs the 52-week histograms the API already served but nothing rendered:
// findings, repositories, scans, packages, malware, EOL, firewall blocks.
//
// They all return {week, count}[], but each endpoint nests it under a different
// key (histogram / scanHistogram / publishHistogram / detectionHistogram /
// introducedHistogram / blockedHistogram), so the mapping lives here and the
// chart only ever sees Week[].
//
// KEV trend is deliberately NOT here: /kev/trend returns {week, cisa, enisa,
// vulnetix} (three series, not one) and gets its own widget.
import { computed } from 'vue'
import DashboardWidget from '../DashboardWidget.vue'
import SparklinePanel from '../charts/SparklinePanel.vue'
import { useDashboardSource, type SourceResult } from '@/composables/useDashboardSource'
import { domainForStatSource } from '@/lib/dashboard-cache/domains'
import { useFindings } from '@/composables/useFindings'
import { useRepositories } from '@/composables/useRepositories'
import { useScannerResults } from '@/composables/useScannerResults'
import { useMalware } from '@/composables/useMalware'
import { useEolSoftware } from '@/composables/useEolSoftware'
import { useVdbAuthStore } from '@/stores/vdb-auth'
import type { WidgetEmits, WidgetProps } from '@/dashboard/widget-props'

export type HistogramSource =
    | 'findings' | 'repositories' | 'scans' | 'packages'
    | 'malware' | 'eol' | 'firewall'

const props = defineProps<WidgetProps & {
    source: HistogramSource
    accent?: string
}>()

const emit = defineEmits<WidgetEmits>()

type Week = { week: string; count: number }
type DashboardStatValue = number | string | boolean | object | null
type DashboardStats = Record<string, DashboardStatValue>

const findings = useFindings()
const repos = useRepositories()
const scans = useScannerResults()
const malware = useMalware()
const eol = useEolSoftware()
const auth = useVdbAuthStore()

/** Preserve the complete endpoint payload so KPI and histogram widgets share it. */
const widen = (res: { data?: object; error?: string; notImplemented?: boolean }): SourceResult<DashboardStats> => {
    if (res.error) return { error: res.error }
    if (res.notImplemented) return { notImplemented: true }

    return { data: (res.data ?? {}) as DashboardStats }
}

const load = async (): Promise<SourceResult<DashboardStats>> => {
    const repo = props.fullName || undefined

    switch (props.source) {
    case 'findings': return widen(await findings.fetchStats(repo))
    case 'repositories': return widen(await repos.fetchRepositoryStats())
    case 'scans': return widen(await scans.fetchScannerStats())
    case 'packages': return widen(await scans.fetchOrgPackageStats())
    case 'malware': return widen(await malware.fetchMalwareStats())
    case 'eol': return widen(await eol.fetchEolStats())
    case 'firewall': return widen(await auth.fetchFirewallStats())
    }
}

const src = useDashboardSource<DashboardStats>(
    () => `stats:${props.source}:${props.fullName}`,
    load,
    { domain: domainForStatSource(props.source) },
)

const histogramField: Record<HistogramSource, string> = {
    findings: 'histogram',
    repositories: 'scanHistogram',
    scans: 'histogram',
    packages: 'publishHistogram',
    malware: 'detectionHistogram',
    eol: 'introducedHistogram',
    firewall: 'blockedHistogram',
}

const histogram = computed<Week[]>(() => {
    const raw = src.data.value?.[histogramField[props.source]]
    return Array.isArray(raw) ? raw as Week[] : []
})
const isEmpty = computed(() => src.loaded.value && !src.error.value && histogram.value.length === 0)
</script>

<template>
    <DashboardWidget
        v-bind="props"
        :loading="src.loading.value"
        :error="src.error.value"
        :not-implemented="src.notImplemented.value"
        :empty="isEmpty"
        empty-hint="No activity in the last 52 weeks."
        @hide="emit('hide')"
        @move="(d) => emit('move', d)"
        @retry="src.reload"
    >
        <SparklinePanel
            :histogram="histogram"
            :series-name="title"
            :color="accent"
        />
    </DashboardWidget>
</template>
