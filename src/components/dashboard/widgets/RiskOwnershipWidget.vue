<script setup lang="ts">
// Risk-prioritization ownership: how much of the open backlog your org scored
// itself (custom analyst scores) vs how much rides on external scores you merely
// consumed. Consumed = someone on the internet is setting your risk order, a risk
// a risk manager must see. Includes prose; not just a chart.
import { computed } from 'vue'
import DashboardWidget from '../DashboardWidget.vue'
import DonutPanel from '../charts/DonutPanel.vue'
import { useDashboardSource } from '@/composables/useDashboardSource'
import { useFindings, type RiskOwnershipDataset } from '@/composables/useFindings'
import type { WidgetEmits, WidgetProps } from '@/dashboard/widget-props'

const props = defineProps<WidgetProps>()
const emit = defineEmits<WidgetEmits>()

const findings = useFindings()

const src = useDashboardSource<RiskOwnershipDataset>(
    () => `analysis:risk-ownership:${props.fullName}`,
    (signal: AbortSignal) => findings.fetchRiskOwnership(props.fullName || undefined, undefined, signal),
    { domain: 'findings' },
)

const rows = computed(() => src.data.value?.distribution ?? [])
const orgScored = computed(() => rows.value.find(r => r.ownership === 'org-scored')?.count ?? 0)
const consumed = computed(() => rows.value.find(r => r.ownership === 'consumed')?.count ?? 0)
const humanReviewed = computed(() => rows.value.reduce((n, r) => n + (r.humanReviewed ?? 0), 0))
const total = computed(() => orgScored.value + consumed.value)

const labels = computed(() => ['Scored by us', 'Others own our risk'])
const values = computed(() => [orgScored.value, consumed.value])
const isEmpty = computed(() => src.loaded.value && !src.error.value && total.value === 0)

const ownedPct = computed(() => total.value ? Math.round((orgScored.value / total.value) * 100) : 0)
</script>

<template>
    <DashboardWidget
        v-bind="props"
        :loading="src.loading.value"
        :error="src.error.value"
        :not-implemented="src.notImplemented.value"
        :empty="isEmpty"
        empty-hint="No open findings to attribute yet."
        @hide="emit('hide')"
        @move="(d) => emit('move', d)"
        @retry="src.reload"
    >
        <template #actions>
            <span
                class="risk-own__pct"
                :class="ownedPct >= 50 ? 'risk-own__pct--good' : 'risk-own__pct--warn'"
            >{{ ownedPct }}% owned</span>
        </template>

        <DonutPanel
            :labels="labels"
            :values="values"
            :colors="['rgb(var(--v-theme-success))', 'var(--vx-line-strong)']"
            total-label="Open"
        />
        <p class="risk-own__prose">
            <strong>{{ ownedPct }}%</strong> of your open backlog is prioritized by your own analysts;
            the rest rides on <strong>external scores you consumed</strong>, effectively letting
            strangers on the internet set your risk order. Recast findings to take ownership.
            <span
                v-if="humanReviewed"
                class="risk-own__sub"
            >{{ humanReviewed }} human-reviewed.</span>
        </p>
    </DashboardWidget>
</template>

<style scoped>
.risk-own__pct { font-size: 0.78rem; font-weight: 700; }
.risk-own__pct--good { color: rgb(var(--v-theme-success)); }
.risk-own__pct--warn { color: var(--vx-warn-fg); }
.risk-own__prose { font-size: 0.78rem; line-height: 1.5; color: rgba(127, 127, 127, 0.9); margin: 0.6rem 0 0; }
.risk-own__sub { display: block; margin-top: 0.25rem; color: rgba(127, 127, 127, 0.7); }
</style>
