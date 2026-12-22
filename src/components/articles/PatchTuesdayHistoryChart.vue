<script setup lang="ts">
import type { ApexOptions } from 'apexcharts'
import { axisTextColour, categoricalColours, gridlineColour, resolveToken, severityColour } from '@shared/marketing-chart-palette'
import { computed } from 'vue'
import VueApexCharts from 'vue3-apexcharts'

export interface PatchTuesdayChartSummary {
    releaseDate: number
    dateSlug: string
    title: string
    cveCount: number
    exploitedCount?: number
    kbCount?: number

    // Microsoft is the only archive that publishes a per-CVE remediation signal
    // (vendor_fix / KB article / fixed build), so it is the only one where
    // "does this CVE actually have a patch?" can be answered honestly.
    patchedCount?: number
    noPatchCount?: number
    isPreparation?: boolean
}

const props = defineProps<{
    summaries: PatchTuesdayChartSummary[]
    activeDate?: string | null
}>()

const emit = defineEmits<{
    select: [dateSlug: string]
}>()

// Share of the release's CVEs that ship with a vendor fix (0-100).
function coveragePct(p: PatchTuesdayChartSummary): number {
    const patched = p.patchedCount ?? 0
    const total = patched + (p.noPatchCount ?? 0)

    return total > 0 ? Math.round((patched / total) * 100) : 0
}

const ordered = computed<PatchTuesdayChartSummary[]>(
    () => [...props.summaries].sort((a, b) => a.releaseDate - b.releaseDate),
)

const monthLabel = (slug: string) => {
    // Slug is YYYY-MM-DD; render as "Apr 2026" for compact x-axis.
    const d = new Date(`${slug}T00:00:00Z`)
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
            name: 'Patch coverage (%)',
            type: 'line',
            data: periods.map(p => coveragePct(p)),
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
                if (bucket) emit('select', bucket.dateSlug)
            },
        },
    },
    plotOptions: { bar: { columnWidth: '62%', borderRadius: 2 } },
    dataLabels: { enabled: false },
    stroke: {
        // Per-data-point (point-major across the 3 series): solid 0px for
        // published bars, dashed 1.5px amber for preparation bars (an upcoming
        // state, labelled in the tooltip), solid 2.5px for the coverage line.
        show: true,
        width: ordered.value.flatMap(p => [
            p.isPreparation ? 1.5 : 0,
            p.isPreparation ? 1.5 : 0,
            2.5,
        ]),
        colors: ordered.value.flatMap(p => [
            p.isPreparation ? resolveToken(`--vx-sand-amber`) : 'transparent',
            p.isPreparation ? resolveToken(`--vx-sand-amber`) : 'transparent',
            categoricalColours(2)[1],
        ]),
        dashArray: ordered.value.flatMap(p => [
            p.isPreparation ? 4 : 0,
            p.isPreparation ? 4 : 0,
            0,
        ]),
        curve: 'smooth',
    },

    // Patched bars and the ratio line take the first two categorical slots;
    // exploited is a state, so it wears the critical severity token.
    colors: [categoricalColours(1)[0], severityColour(`critical`), categoricalColours(2)[1]],
    markers: { size: 0, hover: { size: 4 } },
    fill: {
        opacity: ordered.value.flatMap(p => [
            p.isPreparation ? 0.35 : 1,
            p.isPreparation ? 0.35 : 1,
            1,
        ]),
    },
    xaxis: {
        categories: ordered.value.map(p => monthLabel(p.dateSlug)),
        labels: { style: { fontSize: '11px' }, rotate: -45, rotateAlways: false },
        axisTicks: { show: false },
    },
    yaxis: [
        { seriesName: ['Patched CVEs', 'Exploited in the wild'], labels: { formatter: (v: number) => Math.round(v).toLocaleString() } },
        { seriesName: 'Patch coverage (%)', opposite: true, min: 0, max: 100, labels: { formatter: (v: number) => `${Math.round(v)}%` } },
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
            const isActive = bucket.dateSlug === props.activeDate
            const isPrep = bucket.isPreparation === true
            const patchedLabel = isPrep ? 'CVEs ingested so far' : 'Patched CVEs'

            return `
                <div class="pt-chart-tooltip ${isActive ? 'pt-chart-tooltip--active' : ''} ${isPrep ? 'pt-chart-tooltip--prep' : ''}">
                    <div class="pt-chart-tooltip__title">
                        ${isPrep ? '<span class="pt-chart-tooltip__badge">Upcoming</span> ' : ''}${bucket.title}
                    </div>
                    <div class="pt-chart-tooltip__row">
                        <span class="pt-chart-tooltip__swatch ${isPrep ? 'pt-chart-tooltip__swatch--prep' : 'pt-chart-tooltip__swatch--patched'}"></span>
                        ${patchedLabel} <strong>${patched.toLocaleString()}</strong>
                    </div>
                    <div class="pt-chart-tooltip__row">
                        <span class="pt-chart-tooltip__swatch pt-chart-tooltip__swatch--exploited"></span>
                        Exploited <strong>${exploited.toLocaleString()}</strong>
                    </div>
                    <div style="display:flex;align-items:center;gap:.4rem;margin:.15rem 0">
                        <span class="pt-chart-tooltip__swatch pt-chart-tooltip__swatch--ratio"></span>
                        Patch coverage <strong style="margin-left:auto">${coveragePct(bucket)}%</strong>
                    </div>
                    <div class="pt-chart-tooltip__row pt-chart-tooltip__row--meta">
                        No patch <strong style="margin-left:auto">${(bucket.noPatchCount ?? 0).toLocaleString()}</strong>
                    </div>
                    <div class="pt-chart-tooltip__hint">${isPrep ? 'Preparation: bundle not yet released' : 'Click bar to open release'}</div>
                </div>
            `
        },
    },
    states: {
        hover: { filter: { type: 'lighten', value: 0.08 } },
        active: { filter: { type: 'darken', value: 0.15 } },
    },
}))

const totalCves = computed(() => ordered.value.reduce((s, p) => s + p.cveCount, 0))
const totalExploited = computed(() => ordered.value.reduce((s, p) => s + (p.exploitedCount ?? 0), 0))

const chartHeight = computed(() => {
    const n = ordered.value.length
    if (n <= 12) return 280
    if (n <= 36) return 320

    return 360
})

const activeSummary = computed(() => ordered.value.find(p => p.dateSlug === props.activeDate) ?? null)
const peakCves = computed(() => ordered.value.reduce((m, p) => Math.max(m, p.cveCount), 0))
const selectedCves = computed<number | null>(() => activeSummary.value?.cveCount ?? null)
const cvePctOfPeak = computed<number | null>(() => (selectedCves.value != null && peakCves.value > 0 ? Math.round((selectedCves.value / peakCves.value) * 100) : null))

// Patch coverage for the selected release: how many of its CVEs actually ship a
// vendor fix. The remainder are CVEs Microsoft disclosed with no patch.
const selectedPatched = computed<number | null>(() => activeSummary.value?.patchedCount ?? null)
const selectedNoPatch = computed<number | null>(() => activeSummary.value?.noPatchCount ?? null)

const selectedCoverage = computed<number | null>(
    () => (activeSummary.value ? coveragePct(activeSummary.value) : null),
)
</script>

<template>
    <div
        v-if="ordered.length >= 2"
        class="pt-chart"
    >
        <div class="pt-chart__header">
            <div>
                <h3 class="pt-chart__title">
                    Release history at a glance
                </h3>
                <p class="pt-chart__subtitle">
                    {{ ordered.length }} Patch Tuesdays · {{ totalCves.toLocaleString() }} CVEs · {{ totalExploited.toLocaleString() }} exploited in the wild
                </p>
            </div>
            <div class="pt-chart__hint">
                <VIcon
                    size="14"
                    color="primary"
                >
                    mdi-cursor-default-click-outline
                </VIcon>
                Click a bar to open that release
            </div>
        </div>
        <div class="pt-chart__metrics">
            <div class="pt-chart__metric">
                <span class="pt-chart__metric-label">Vulnerabilities · selected release</span>
                <span class="pt-chart__metric-value">{{ selectedCves != null ? selectedCves.toLocaleString() : '—' }}</span>
                <span class="pt-chart__metric-sub">
                    <template v-if="cvePctOfPeak != null">{{ cvePctOfPeak }}% of all-time peak ({{ peakCves.toLocaleString() }})</template>
                    <template v-else>all-time peak {{ peakCves.toLocaleString() }}</template>
                </span>
            </div>
            <div class="pt-chart__metric">
                <span class="pt-chart__metric-label">Patch coverage · selected release</span>
                <span class="pt-chart__metric-value">{{ selectedCoverage != null ? `${selectedCoverage}%` : '—' }}</span>
                <span class="pt-chart__metric-sub">
                    <template v-if="selectedPatched != null && selectedCves != null">
                        {{ selectedPatched.toLocaleString() }} of {{ selectedCves.toLocaleString() }} have a fix ·
                        <strong>{{ (selectedNoPatch ?? 0).toLocaleString() }} with no patch</strong>
                    </template>
                    <template v-else>no remediation data</template>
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
.pt-chart {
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

:deep(.pt-chart-tooltip) {
    padding: 10px 12px;
    font-size: 13px;
    color: var(--vx-ink);
    background: var(--vx-white);
    border: 1px solid mk.$hair;
    border-radius: 10px;
    box-shadow: var(--shadow-pop);
    min-width: 200px;
}

:deep(.pt-chart-tooltip--active) {
    border-color: var(--vx-mint-strong);
}

:deep(.pt-chart-tooltip__title) {
    font-weight: 600;
    margin-bottom: .35rem;
    color: var(--vx-ink);
}

:deep(.pt-chart-tooltip__row) {
    display: flex;
    align-items: center;
    gap: .4rem;
    margin: .15rem 0;

    strong {
        margin-left: auto;
    }
}

:deep(.pt-chart-tooltip__row--meta) {
    margin-top: .35rem;
    padding-top: .35rem;
    border-top: 1px solid mk.$hair-soft;
    color: var(--vx-fg-muted);
}

:deep(.pt-chart-tooltip__swatch) {
    display: inline-block;
    width: 10px;
    height: 10px;
    border-radius: 999px;
}

:deep(.pt-chart-tooltip__swatch--patched) {
    background: var(--vx-ink);
}

:deep(.pt-chart-tooltip__swatch--exploited) {
    background: var(--vx-coral);
}

:deep(.pt-chart-tooltip__swatch--ratio) {
    background: var(--vx-mint-strong);
}

:deep(.pt-chart-tooltip__swatch--adv),
:deep(.pt-chart-tooltip__swatch--rhsa) {
    background: var(--vx-gray-500);
}

:deep(.pt-chart-tooltip__swatch--prep) {
    background: color-mix(in srgb, var(--vx-sand-amber) 35%, transparent);
    border: 1px dashed var(--vx-sand-amber);
    box-sizing: border-box;
}

:deep(.pt-chart-tooltip--prep) {
    border-color: var(--vx-sand-amber);
}

:deep(.pt-chart-tooltip__badge) {
    display: inline-block;
    padding: 1px 6px;
    font-family: mk.$mono;
    font-size: 11px;
    letter-spacing: .12em;
    text-transform: uppercase;
    color: var(--vx-ink);
    background: color-mix(in srgb, var(--vx-sand-amber) 18%, transparent);
    border: 1px solid color-mix(in srgb, var(--vx-sand-amber) 45%, transparent);
    border-radius: 999px;
    vertical-align: middle;
    margin-right: .35rem;
}

:deep(.pt-chart-tooltip__hint) {
    margin-top: .4rem;
    padding-top: .4rem;
    border-top: 1px solid mk.$hair-soft;
    font-size: 12px;
    color: var(--vx-fg-muted);
    font-style: italic;
}
</style>
