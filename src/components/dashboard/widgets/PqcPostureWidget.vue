<script setup lang="ts">
// Post-quantum readiness. Two registry entries share one request:
//   'gauge', the single readiness percentage (quantum-safe + hybrid share)
//   'mix'  , the full algorithm posture breakdown
//
// Replaces the per-repo PQC table; the drill-down is /resolve/crypto-inventory.
import { computed } from 'vue'
import DashboardWidget from '../DashboardWidget.vue'
import GaugePanel from '../charts/GaugePanel.vue'
import DonutPanel from '../charts/DonutPanel.vue'
import { useDashboardSource } from '@/composables/useDashboardSource'
import { useCryptoInventory, type CryptoInventorySummary } from '@/composables/useCryptoInventory'
import type { WidgetEmits, WidgetProps } from '@/dashboard/widget-props'

const props = defineProps<WidgetProps & {
    view: 'gauge' | 'mix'
}>()

const emit = defineEmits<WidgetEmits>()

const crypto = useCryptoInventory()

const src = useDashboardSource<CryptoInventorySummary>(
    'crypto-inventory/summary',
    () => crypto.fetchSummary(),
    { domain: 'other' },
)

const posture = computed(() => src.data.value?.posture)

const total = computed(() => {
    const p = posture.value
    if (!p) return 0

    return p.quantumSafe + p.hybrid + p.quantumVulnerable + p.deprecated
})

// Hybrid counts as ready: it is the sanctioned migration step, not a gap.
const readiness = computed(() => {
    const p = posture.value
    if (!p || total.value === 0) return 0

    return ((p.quantumSafe + p.hybrid) / total.value) * 100
})

const labels = ['Quantum-safe', 'Hybrid', 'Quantum-vulnerable', 'Deprecated']
const colors = ['rgb(var(--v-theme-success))', 'rgb(var(--v-theme-info))', 'var(--vx-sev-critical)', 'var(--vx-text-muted)']

const values = computed(() => {
    const p = posture.value
    if (!p) return []

    return [p.quantumSafe, p.hybrid, p.quantumVulnerable, p.deprecated]
})

const isEmpty = computed(() => src.loaded.value && !src.error.value && total.value === 0)
</script>

<template>
    <DashboardWidget
        v-bind="props"
        :loading="src.loading.value"
        :error="src.error.value"
        :not-implemented="src.notImplemented.value"
        :empty="isEmpty"
        empty-hint="Run `vulnesis cbom` to inventory your cryptography."
        @hide="emit('hide')"
        @move="(d) => emit('move', d)"
        @retry="src.reload"
    >
        <GaugePanel
            v-if="view === 'gauge'"
            :value="readiness"
            label="PQC ready"
        />
        <DonutPanel
            v-else
            :labels="labels"
            :values="values"
            :colors="colors"
            total-label="Algorithms"
        />
    </DashboardWidget>
</template>
