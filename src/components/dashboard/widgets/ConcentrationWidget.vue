<script setup lang="ts">
// "Where is the risk piled up?": top repos, packages or CWE families. One
// component, three registry entries, one shared request (the endpoint returns all
// three dimensions together, so the dedup cache means three tiles cost one call).
import { computed } from 'vue'
import DashboardWidget from '../DashboardWidget.vue'
import BarPanel from '../charts/BarPanel.vue'
import { useDashboardSource } from '@/composables/useDashboardSource'
import { useFindings, type ConcentrationDataset } from '@/composables/useFindings'
import type { WidgetEmits, WidgetProps } from '@/dashboard/widget-props'
import { useDashboardLayoutStore } from '@/stores/dashboard-layout'

const props = defineProps<WidgetProps & {
    dimension: 'repos' | 'packages' | 'cwes'
    limit?: number
}>()

const emit = defineEmits<WidgetEmits>()

const findings = useFindings()

const src = useDashboardSource<ConcentrationDataset>(
    () => `analysis:concentration:${props.fullName}`,
    (signal: AbortSignal) => findings.fetchConcentration(props.fullName || undefined, undefined, signal),
    { domain: 'findings' },
)

const rows = computed(() => (src.data.value?.[props.dimension] ?? []).slice(0, props.limit ?? 10))
const categories = computed(() => rows.value.map(r => r.label))
const values = computed(() => rows.value.map(r => r.count))
const isEmpty = computed(() => src.loaded.value && !src.error.value && rows.value.length === 0)

// The riskiest repositories scope the whole dashboard: picking one is the same
// as choosing it in the repository selector. Only from the org-wide view, where
// there is a whole estate to narrow.
const store = useDashboardLayoutStore()
const scopes = computed<boolean>(() => props.dimension === 'repos' && !props.fullName)
const onPick = (repo: string): void => { store.setRepo(repo) }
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
        <BarPanel
            :categories="categories"
            :values="values"
            series-name="Findings"
            horizontal
            :selectable="scopes"
            @select="onPick"
        />
        <p
            v-if="scopes && rows.length"
            class="cnw__hint"
        >
            Pick a repository to scope the dashboard to it.
        </p>
    </DashboardWidget>
</template>

<style scoped>
.cnw__hint { margin: 0.4rem 0 0; font-size: 0.74rem; color: var(--vx-fg-muted, rgba(127, 127, 127, 0.85)); }
</style>
