<script setup lang="ts">
// Top packages by composite supply-chain risk (malware, KEV, EPSS, severity, EOL,
// OSSF scorecard).
//
// HEAVY: /packages/org-risk carries a 25s server guard and was the single largest
// cost on the old dashboard, where it sat on the critical render path. Here it is
// hidden by default and never auto-fetches, the user asks for it explicitly. The
// full ranked table lives on /resolve/packages.
import { computed, ref } from 'vue'
import DashboardWidget from '../DashboardWidget.vue'
import BarPanel from '../charts/BarPanel.vue'
import { useDashboardSource } from '@/composables/useDashboardSource'
import { useOrgRisk, type OrgRiskResponse } from '@/composables/useScannerResults'
import type { WidgetEmits, WidgetProps } from '@/dashboard/widget-props'

const props = defineProps<WidgetProps>()
const emit = defineEmits<WidgetEmits>()

const risk = useOrgRisk()

const requested = ref(false)

const src = useDashboardSource<OrgRiskResponse>(
    () => `packages/org-risk:${props.fullName}`,
    () => risk.fetchOrgRisk({ page: 1, perPage: 10 }),
    { immediate: false, domain: 'findings' },
)

function compute() {
    requested.value = true
    void src.reload()
}

const rows = computed(() => (src.data.value?.packages ?? []).slice(0, 10))

// Same package can appear for several CVEs: label with the version so the bars
// stay distinguishable.
const categories = computed(() => rows.value.map(p => `${p.packageName}@${p.packageVersion}`))
const values = computed(() => rows.value.map(p => Math.round(p.score)))
// A result computed on an earlier visit comes back from the persisted cache, so
// the Compute gate lifts without another 25s request. It stays down while the
// cache is still being read, otherwise the chart flashes empty first.
const settled = computed(() => (requested.value || src.loaded.value) && !src.hydrating.value)
const isEmpty = computed(() => settled.value && src.loaded.value && !src.error.value && rows.value.length === 0)
</script>

<template>
    <DashboardWidget
        v-bind="props"
        :awaiting-compute="!settled"
        :loading="src.loading.value || src.hydrating.value"
        :error="src.error.value"
        :not-implemented="src.notImplemented.value"
        :empty="isEmpty"
        @hide="emit('hide')"
        @move="(d) => emit('move', d)"
        @retry="compute"
    >
        <BarPanel
            :categories="categories"
            :values="values"
            series-name="Risk score"
            horizontal
        />
    </DashboardWidget>
</template>
