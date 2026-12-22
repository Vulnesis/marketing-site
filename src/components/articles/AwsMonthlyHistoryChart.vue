<script setup lang="ts">
import type { ApexOptions } from 'apexcharts'
import { axisTextColour, categoricalColours, gridlineColour, severityColour } from '@shared/marketing-chart-palette'
import { computed } from 'vue'
import VueApexCharts from 'vue3-apexcharts'

export interface AwsChartSummary {
    month: string
    title: string
    advisoryCount: number
    cveCount: number
    exploitedCount?: number
    sourceBreakdown?: Record<string, number>
    latestDate?: number
}

const props = defineProps<{
    summaries: AwsChartSummary[]
    activeMonth?: string | null
}>()

const emit = defineEmits<{
    select: [month: string]
}>()

const ordered = computed<AwsChartSummary[]>(
    () => [...props.summaries].sort((a, b) => a.month.localeCompare(b.month)),
)

function monthLabel(slug: string): string {
    const d = new Date(`${slug}-01T00:00:00Z`)
    if (Number.isNaN(d.getTime())) return slug

    return d.toLocaleString('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' })
}

const series = computed(() => {
    const periods = ordered.value

    return [
        {
            name: 'Patched CVEs',
            type: 'bar',
            data: periods.map(p => Math.max(0, p.cveCount - (p.exploitedCount ?? 0))),
        },
        {
            name: 'Exploited in the wild',
            type: 'bar',
            data: periods.map(p => p.exploitedCount ?? 0),
        },
        {
            // A single advisory bundles many CVEs, so this is a RATIO (e.g. 5.3x),
            // not a percentage. It only means anything because cveCount is now a
            // real CVEAlias fan-out rather than a copy of the advisory count.
            name: 'CVEs per advisory',
            type: 'line',
            data: periods.map(p => (p.advisoryCount > 0 ? Math.round((p.cveCount / p.advisoryCount) * 10) / 10 : 0)),
        },
    ]
})

const options = computed<ApexOptions>(() => ({
    chart: {
        type: 'bar',
        stacked: true,
        toolbar: { show: false },
        fontFamily: 'inherit',
        foreColor: axisTextColour(),
        events: {
            dataPointSelection: (_evt, _ctx, config) => {
                const idx = config?.dataPointIndex
                if (typeof idx !== 'number' || idx < 0) return
                const bucket = ordered.value[idx]
                if (bucket) emit('select', bucket.month)
            },
        },
    },
    plotOptions: { bar: { columnWidth: '62%', borderRadius: 2 } },
    dataLabels: { enabled: false },

    // Patched bars and the ratio line take the first two categorical slots;
    // exploited is a state, so it wears the critical severity token.
    colors: [categoricalColours(1)[0], severityColour(`critical`), categoricalColours(2)[1]],
    stroke: { width: [0, 0, 2.5], curve: 'smooth' },
    markers: { size: 0, hover: { size: 4 } },
    xaxis: {
        categories: ordered.value.map(p => monthLabel(p.month)),
        labels: { style: { fontSize: '11px' }, rotate: -45, rotateAlways: false },
        axisTicks: { show: false },
    },
    yaxis: [
        { seriesName: ['Patched CVEs', 'Exploited in the wild'], labels: { formatter: (v: number) => Math.round(v).toLocaleString() } },
        { seriesName: 'CVEs per advisory', opposite: true, min: 0, labels: { formatter: (v: number) => `${v.toFixed(1)}×` } },
    ],
    legend: { position: 'top', horizontalAlign: 'right', offsetY: -6 },
    grid: { strokeDashArray: 4, borderColor: gridlineColour() },
    tooltip: {
        shared: true,
        intersect: false,
        y: { formatter: (v: number) => v.toLocaleString() },
        custom: ({ dataPointIndex }: { dataPointIndex: number }) => {
            const bucket = ordered.value[dataPointIndex]
            if (!bucket) return ''
            const exploited = bucket.exploitedCount ?? 0
            const patched = Math.max(0, bucket.cveCount - exploited)
            const isActive = bucket.month === props.activeMonth
            const sb = bucket.sourceBreakdown ?? {}
            const al1 = sb['alas-al1'] ?? 0
            const al2 = sb['alas-al2'] ?? 0
            const al2023 = sb['alas-al2023'] ?? 0
            const bull = sb['aws-bulletin'] ?? 0
            const sdk = sb['aws-sdk'] ?? 0
            const alasTotal = al1 + al2 + al2023

            const mixParts: string[] = []
            if (alasTotal > 0) mixParts.push(`${alasTotal} ALAS`)
            if (bull > 0) mixParts.push(`${bull} Bulletin`)
            if (sdk > 0) mixParts.push(`${sdk} SDK`)

            const mixLine = mixParts.length
                ? `<div class="aws-chart-tooltip__row aws-chart-tooltip__row--meta">
                       <span>${mixParts.join(' · ')}</span>
                   </div>`
                : ''

            return `
                <div class="aws-chart-tooltip ${isActive ? 'aws-chart-tooltip--active' : ''}">
                    <div class="aws-chart-tooltip__title">${bucket.title}</div>
                    <div class="aws-chart-tooltip__row">
                        <span class="aws-chart-tooltip__swatch aws-chart-tooltip__swatch--patched"></span>
                        Patched CVEs <strong>${patched.toLocaleString()}</strong>
                    </div>
                    <div class="aws-chart-tooltip__row">
                        <span class="aws-chart-tooltip__swatch aws-chart-tooltip__swatch--exploited"></span>
                        Exploited <strong>${exploited.toLocaleString()}</strong>
                    </div>
                    <div style="display:flex;align-items:center;gap:.4rem;margin:.15rem 0">
                        <span class="aws-chart-tooltip__swatch aws-chart-tooltip__swatch--ratio"></span>
                        CVEs per advisory <strong style="margin-left:auto">${bucket.advisoryCount > 0 ? (bucket.cveCount / bucket.advisoryCount).toFixed(1) : '0.0'}×</strong>
                    </div>
                    <div class="aws-chart-tooltip__row aws-chart-tooltip__row--meta">
                        <span class="aws-chart-tooltip__swatch aws-chart-tooltip__swatch--adv"></span>
                        Advisories <strong>${bucket.advisoryCount.toLocaleString()}</strong>
                    </div>
                    ${mixLine}
                    <div class="aws-chart-tooltip__hint">Click bar to open the month</div>
                </div>
            `
        },
    },
    states: {
        hover: { filter: { type: 'lighten', value: 0.08 } },
        active: { filter: { type: 'darken', value: 0.15 } },
    },
}))

const totalAdv = computed(() => ordered.value.reduce((s, p) => s + (p.advisoryCount ?? 0), 0))
const totalCves = computed(() => ordered.value.reduce((s, p) => s + (p.cveCount ?? 0), 0))
const totalExploited = computed(() => ordered.value.reduce((s, p) => s + (p.exploitedCount ?? 0), 0))

const chartHeight = computed(() => {
    const n = ordered.value.length
    if (n <= 12) return 280
    if (n <= 36) return 320

    return 360
})

const activeSummary = computed(() => ordered.value.find(p => p.month === props.activeMonth) ?? null)
const peakCves = computed(() => ordered.value.reduce((m, p) => Math.max(m, p.cveCount), 0))
const peakPatches = computed(() => ordered.value.reduce((m, p) => Math.max(m, p.advisoryCount ?? 0), 0))
const selectedCves = computed<number | null>(() => activeSummary.value?.cveCount ?? null)
const selectedPatches = computed<number | null>(() => activeSummary.value?.advisoryCount ?? null)
const cvePctOfPeak = computed<number | null>(() => (selectedCves.value != null && peakCves.value > 0 ? Math.round((selectedCves.value / peakCves.value) * 100) : null))
const patchPctOfPeak = computed<number | null>(() => (selectedPatches.value != null && peakPatches.value > 0 ? Math.round((selectedPatches.value / peakPatches.value) * 100) : null))
</script>

<template>
    <div
        v-if="ordered.length >= 2"
        class="aws-chart"
    >
        <div class="aws-chart__header">
            <div>
                <h3 class="aws-chart__title">
                    AWS advisory history at a glance
                </h3>
                <p class="aws-chart__subtitle">
                    {{ ordered.length }} months · {{ totalAdv.toLocaleString() }} advisories ·
                    {{ totalCves.toLocaleString() }} CVEs ·
                    {{ totalExploited.toLocaleString() }} exploited in the wild
                </p>
            </div>
            <div class="aws-chart__hint">
                <VIcon
                    size="14"
                    color="primary"
                >
                    mdi-cursor-default-click-outline
                </VIcon>
                Click a bar to open that month
            </div>
        </div>
        <div class="aws-chart__metrics">
            <div class="aws-chart__metric">
                <span class="aws-chart__metric-label">Vulnerabilities · selected month</span>
                <span class="aws-chart__metric-value">{{ selectedCves != null ? selectedCves.toLocaleString() : '—' }}</span>
                <span class="aws-chart__metric-sub">
                    <template v-if="cvePctOfPeak != null">{{ cvePctOfPeak }}% of all-time peak ({{ peakCves.toLocaleString() }})</template>
                    <template v-else>all-time peak {{ peakCves.toLocaleString() }}</template>
                </span>
            </div>
            <div class="aws-chart__metric">
                <span class="aws-chart__metric-label">Advisories · selected month</span>
                <span class="aws-chart__metric-value">{{ selectedPatches != null ? selectedPatches.toLocaleString() : '—' }}</span>
                <span class="aws-chart__metric-sub">
                    <template v-if="patchPctOfPeak != null">{{ patchPctOfPeak }}% of all-time peak ({{ peakPatches.toLocaleString() }})</template>
                    <template v-else>all-time peak {{ peakPatches.toLocaleString() }}</template>
                </span>
            </div>
        </div>
        <VueApexCharts
            type="bar"
            :height="chartHeight"
            :options="options"
            :series="series"
        />
    </div>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;

// A white card on the cream band. Series colours come from
// src/shared/marketing-chart-palette.ts; the tooltip swatches use the same tokens.
.aws-chart {
    background: var(--vx-white);
    border: 1px solid mk.$hair-soft;
    border-radius: 14px;
    padding: 22px 22px 8px;
    color: var(--vx-ink);

    &__header {
        display: flex;
        align-items: flex-end;
        justify-content: space-between;
        gap: 1rem;
        margin-bottom: .5rem;
        flex-wrap: wrap;
    }

    &__title {
        font-family: mk.$display;
        font-weight: 400;
        font-size: 30px;
        line-height: 1.1;
        color: var(--vx-ink);
        margin: 0;
    }

    &__subtitle {
        margin: .25rem 0 0;
        color: var(--vx-fg-muted);
        font-size: 14px;
        line-height: 1.55;
    }

    &__hint {
        display: inline-flex;
        align-items: center;
        gap: .35rem;
        font-size: 13px;
        color: var(--vx-fg-muted);
    }

    &__metrics {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: .75rem;
        margin: .25rem 0 1rem;

        @media (max-width: 560px) {
            grid-template-columns: 1fr;
        }
    }

    &__metric {
        display: flex;
        flex-direction: column;
        gap: .2rem;
        padding: 12px 16px;
        background: var(--vx-cream);
        border: 1px solid mk.$hair-soft;
        border-radius: 10px;
    }

    &__metric-label {
        font-family: mk.$mono;
        font-size: 12px;
        letter-spacing: .12em;
        text-transform: uppercase;
        color: var(--vx-fg-muted);
    }

    &__metric-value {
        font-family: mk.$display;
        font-weight: 400;
        font-size: 40px;
        line-height: 1;
        color: var(--vx-ink);
    }

    &__metric-sub {
        font-size: 13px;
        color: var(--vx-fg-muted);
    }
}

:deep(.aws-chart-tooltip) {
    padding: 10px 12px;
    font-size: 13px;
    color: var(--vx-ink);
    background: var(--vx-white);
    border: 1px solid mk.$hair;
    border-radius: 10px;
    box-shadow: var(--shadow-pop);
    min-width: 200px;
}

:deep(.aws-chart-tooltip--active) {
    border-color: var(--vx-mint-strong);
}

:deep(.aws-chart-tooltip__title) {
    font-weight: 600;
    margin-bottom: .35rem;
    color: var(--vx-ink);
}

:deep(.aws-chart-tooltip__row) {
    display: flex;
    align-items: center;
    gap: .4rem;
    margin: .15rem 0;

    strong {
        margin-left: auto;
    }
}

:deep(.aws-chart-tooltip__row--meta) {
    margin-top: .35rem;
    padding-top: .35rem;
    border-top: 1px solid mk.$hair-soft;
    color: var(--vx-fg-muted);
}

:deep(.aws-chart-tooltip__swatch) {
    display: inline-block;
    width: 10px;
    height: 10px;
    border-radius: 999px;
}

:deep(.aws-chart-tooltip__swatch--patched) {
    background: var(--vx-ink);
}

:deep(.aws-chart-tooltip__swatch--exploited) {
    background: var(--vx-coral);
}

:deep(.aws-chart-tooltip__swatch--ratio) {
    background: var(--vx-mint-strong);
}

:deep(.aws-chart-tooltip__swatch--adv),
:deep(.aws-chart-tooltip__swatch--rhsa) {
    background: var(--vx-gray-500);
}

:deep(.aws-chart-tooltip__hint) {
    margin-top: .4rem;
    padding-top: .4rem;
    border-top: 1px solid mk.$hair-soft;
    font-size: 12px;
    color: var(--vx-fg-muted);
    font-style: italic;
}
</style>
