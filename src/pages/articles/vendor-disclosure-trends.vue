<script setup lang="ts">
import MkBand from '@/components/marketing/mk-band.vue'
import MkCta from '@/components/marketing/mk-cta.vue'
import MkHero from '@/components/marketing/mk-hero.vue'
import SeoPageLayout from '@/components/SeoPageLayout.vue'
import { useVdbConsoleStore } from '@/stores/vdb-console'
import { useGA4 } from '@shared/ga4-client'
import { axisTextColour, categoricalColours, gridlineColour, resolveToken, tokenVar, type ChartToken } from '@shared/marketing-chart-palette'
import { useIntersectionObserver } from '@vueuse/core'
import type { ApexOptions } from 'apexcharts'
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import VueApexCharts from 'vue3-apexcharts'
import { VDB_SOURCES } from '@shared/marketing-counts'

const ga4 = useGA4()
const router = useRouter()
const vdbStore = useVdbConsoleStore()

// CVE, GHSA and Other take the first three categorical tokens, in order, on every
// chart and swatch; the yearly Total line is the neutral grey, dashed.
const SERIES_TOKENS: readonly ChartToken[] = [`--vx-ink`, `--vx-mint-strong`, `--vx-sand-amber`]
const seriesColours = (): string[] => categoricalColours(3)
const totalColour = (): string => resolveToken(`--vx-gray-500`)
const seriesVar = (i: number): string => tokenVar(SERIES_TOKENS[i])

interface VendorRow {
    vendor: string
    count: number
    cve: number
    ghsa: number
    other: number
}

interface Period {
    period: string
    totals: { cve: number; ghsa: number; other: number; total: number }
    topVendors: VendorRow[]
}

interface VendorTrendsResponse {
    timestamp: number
    generatedAt?: number
    monthly: Period[]
    yearly: Period[]
}

const data = ref<VendorTrendsResponse | null>(null)
const loading = ref(true)
const errored = ref(false)

async function fetchTrends(): Promise<void> {
    if (!vdbStore.token) {
        const ok = await vdbStore.fetchToken()
        if (!ok || !vdbStore.token) {
            loading.value = false
            errored.value = true
            
            return
        }
    }
    try {
        const resp = await fetch('/api/vdb/v2/vendor-trends', {
            headers: { Authorization: `Bearer ${vdbStore.token}` },
        })

        if (resp.ok) {
            data.value = await resp.json() as VendorTrendsResponse
        }
        else {
            errored.value = true
        }
    }
    catch {
        errored.value = true
    }
    finally {
        loading.value = false
    }
}

function fmt(n: number): string {
    if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`
    if (n >= 1_000) return `${(n / 1_000).toFixed(1).replace(/\.0$/, '')}K`
    
    return String(n)
}

// Filter junk / placeholder vendor names (Unknown, Packages, n/a, blank)
// before any top-N slicing so real vendors aren't pushed out of the display.
// "Packages" is the display override the pre-compute applies to the upstream
// "n/a" vendor. Useful in aggregate stats, noise in a top-ten chart.
function isDisplayableVendor(vendor: string | undefined | null): boolean {
    if (!vendor) return false
    const v = vendor.trim().toLowerCase()

    return v !== ''
        && v !== 'unknown'
        && v !== 'n/a'
        && v !== 'na'
        && v !== 'packages'
}

// Escape a single CSV cell: wrap in quotes when it contains comma / quote /
// newline, and double any embedded quotes. RFC 4180.
function csvCell(value: string | number): string {
    const s = String(value ?? '')
    if (/[",\r\n]/.test(s)) {
        return `"${s.replace(/"/g, '""')}"`
    }

    return s
}

// Flatten the VendorTrendsResponse into a wide CSV. One row per
// (scope, period, vendor) tuple; placeholder vendor entries are filtered, same
// as the display. An extra "(period total)" row per period carries the
// CVE/GHSA/Other breakdown for the whole bucket.
function buildCsv(payload: VendorTrendsResponse): string {
    const header = ['scope', 'period', 'vendor', 'count', 'cve', 'ghsa', 'other'].join(',')
    const lines: string[] = [header]

    const emitPeriods = (scope: 'monthly' | 'yearly', periods: Period[]) => {
        for (const p of periods) {
            lines.push([
                scope,
                p.period,
                '(period total)',
                p.totals.total,
                p.totals.cve,
                p.totals.ghsa,
                p.totals.other,
            ].map(csvCell).join(','))

            for (const v of p.topVendors ?? []) {
                if (!isDisplayableVendor(v.vendor)) continue
                lines.push([scope, p.period, v.vendor, v.count, v.cve, v.ghsa, v.other].map(csvCell).join(','))
            }
        }
    }

    emitPeriods('monthly', [...payload.monthly].sort((a, b) => a.period.localeCompare(b.period)))
    emitPeriods('yearly',  [...payload.yearly].sort((a, b) => a.period.localeCompare(b.period)))

    return lines.join('\r\n')
}

function downloadCsv(): void {
    if (!data.value) return
    const csv = buildCsv(data.value)
    const stamp = new Date().toISOString().slice(0, 10)
    const filename = `vulnetix-vendor-trends-${stamp}.csv`
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')

    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
    ga4.trackInteraction('csv_downloaded', 'engagement', 'article_vendor_disclosure_trends')
}

function monthLabel(period: string): string {
    const m = /^(\d{4})-(\d{2})$/.exec(period)
    if (!m) return period
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
    const idx = Math.max(0, Math.min(11, Number(m[2]) - 1))
    
    return `${months[idx]} ${m[1].slice(2)}`
}

// Monthly series: oldest → newest so the chart reads left-to-right
const monthlyOrdered = computed<Period[]>(() => {
    if (!data.value) return []
    
    return [...data.value.monthly].sort((a, b) => a.period.localeCompare(b.period))
})

const yearlyOrdered = computed<Period[]>(() => {
    if (!data.value) return []
    
    return [...data.value.yearly].sort((a, b) => a.period.localeCompare(b.period))
})

// A processor run that times out mid-aggregation can still persist a SummaryLog
// row, but a structurally collapsed one: only a handful of buckets instead of
// the full 18 months / 10 years. The response is a valid 200 so `errored` stays
// false; detect the collapse explicitly so the totals charts and hero show an
// honest unavailable state rather than drawing a few points as the whole series.
const payloadDegraded = computed<boolean>(() => {
    if (!data.value) return false
    const monthlyCount = data.value.monthly?.length ?? 0
    const yearlyCount = data.value.yearly?.length ?? 0

    return monthlyCount < 8 || yearlyCount < 5
})

const monthlySeries = computed(() => {
    const periods = monthlyOrdered.value
    
    return [
        { name: 'CVE',   data: periods.map(p => p.totals.cve) },
        { name: 'GHSA',  data: periods.map(p => p.totals.ghsa) },
        { name: 'Other', data: periods.map(p => p.totals.other) },
    ]
})

const monthlyOptions = computed<ApexOptions>(() => ({
    chart: {
        type: 'bar',
        stacked: true,
        toolbar: { show: false },
        fontFamily: 'inherit',
        foreColor: axisTextColour(),
    },
    plotOptions: { bar: { columnWidth: '62%', borderRadius: 2 } },
    dataLabels: { enabled: false },
    stroke: { width: 0 },
    colors: seriesColours(),
    xaxis: {
        categories: monthlyOrdered.value.map(p => monthLabel(p.period)),
        labels: { style: { fontSize: '11px' } },
        axisTicks: { show: false },
    },
    yaxis: { labels: { formatter: (v: number) => fmt(v) } },
    legend: { position: 'top', horizontalAlign: 'right', offsetY: -6 },
    grid: { strokeDashArray: 4, borderColor: gridlineColour() },
    tooltip: {
        y: { formatter: (v: number) => v.toLocaleString() },
    },
}))

const yearlyCategories = computed(() => yearlyOrdered.value.map(p => p.period))

// Yearly view uses overlaid lines instead of stacked bars: CVE / GHSA / Other as
// solid lines, plus a dashed grey Total so each series can be read
// against the whole without mentally summing a stack.
const yearlySeries = computed(() => {
    const periods = yearlyOrdered.value

    return [
        { name: 'CVE',   data: periods.map(p => p.totals.cve) },
        { name: 'GHSA',  data: periods.map(p => p.totals.ghsa) },
        { name: 'Other', data: periods.map(p => p.totals.other) },
        { name: 'Total', data: periods.map(p => p.totals.total) },
    ]
})

// Accumulated variant: running cumulative sum across the visible years.
// yearlyOrdered is oldest → newest, so a single forward pass is the running
// total. Same four series, same dashed grey Total convention.
const yearlyCumulativeSeries = computed(() => {
    const cve: number[] = []
    const ghsa: number[] = []
    const other: number[] = []
    const total: number[] = []
    let cveAcc = 0
    let ghsaAcc = 0
    let otherAcc = 0
    let totalAcc = 0

    for (const p of yearlyOrdered.value) {
        cveAcc += p.totals.cve
        ghsaAcc += p.totals.ghsa
        otherAcc += p.totals.other
        totalAcc += p.totals.total
        cve.push(cveAcc)
        ghsa.push(ghsaAcc)
        other.push(otherAcc)
        total.push(totalAcc)
    }

    return [
        { name: 'CVE',   data: cve },
        { name: 'GHSA',  data: ghsa },
        { name: 'Other', data: other },
        { name: 'Total', data: total },
    ]
})

// Shared line-chart config for both yearly views. The 4th series (Total) is
// drawn as a dashed grey line; markers stay on so every datapoint is
// hoverable. tooltip.shared lines up CVE / GHSA / Other / Total in one tooltip
// so a year reads as a column, the comparison the stacked bars used to give.
function yearlyLineOptions(): ApexOptions {
    return {
        chart: {
            type: 'line',
            toolbar: { show: false },
            fontFamily: 'inherit',
            foreColor: axisTextColour(),
            zoom: { enabled: false },
        },
        colors: [...seriesColours(), totalColour()],
        stroke: {
            width: [3, 3, 3, 2],
            curve: 'straight',
            dashArray: [0, 0, 0, 5],
        },
        markers: { size: 4, strokeWidth: 0, hover: { size: 6 } },
        dataLabels: { enabled: false },
        xaxis: {
            categories: yearlyCategories.value,
            labels: { style: { fontSize: '12px' } },
            axisTicks: { show: false },
        },
        yaxis: { labels: { formatter: (v: number) => fmt(v) } },
        legend: { position: 'top', horizontalAlign: 'right', offsetY: -6 },
        grid: { strokeDashArray: 4, borderColor: gridlineColour() },
        tooltip: {
            shared: true,
            intersect: false,
            y: { formatter: (v: number) => v.toLocaleString() },
        },
    }
}

const yearlyOptions = computed<ApexOptions>(() => yearlyLineOptions())
const yearlyCumulativeOptions = computed<ApexOptions>(() => yearlyLineOptions())

// The latest month often has zero topVendors because freshly-ingested "Other"
// identifiers (PYSEC, GO-, distro advisories, bulk imports) frequently have no
// CVEAffected.vendor rows. Fall back to the most recent month that actually has
// data so the chart isn't empty.
const latestMonthWithVendors = computed<Period | null>(() => {
    const list = monthlyOrdered.value
    for (let i = list.length - 1; i >= 0; i--) {
        if (list[i].topVendors && list[i].topVendors.length > 0) return list[i]
    }

    return null
})

const vendorSeries = computed(() => {
    const top = (latestMonthWithVendors.value?.topVendors ?? []).slice(0, 10)

    return [
        { name: 'CVE',   data: top.map(v => v.cve) },
        { name: 'GHSA',  data: top.map(v => v.ghsa) },
        { name: 'Other', data: top.map(v => v.other) },
    ]
})

const vendorOptions = computed<ApexOptions>(() => {
    const top = (latestMonthWithVendors.value?.topVendors ?? []).slice(0, 10)

    return {
        chart: {
            type: 'bar',
            stacked: true,
            toolbar: { show: false },
            fontFamily: 'inherit',
            foreColor: axisTextColour(),
        },
        plotOptions: { bar: { horizontal: true, barHeight: '72%', borderRadius: 2 } },
        dataLabels: { enabled: false },
        stroke: { width: 0 },
        colors: seriesColours(),
        xaxis: {
            categories: top.map(v => v.vendor),
            labels: { formatter: (v: string | number) => fmt(typeof v === 'number' ? v : Number(v)), style: { fontSize: '11px' } },
        },
        yaxis: { labels: { style: { fontSize: '12px' } } },
        legend: { position: 'top', horizontalAlign: 'right', offsetY: -6 },
        grid: { strokeDashArray: 4, borderColor: gridlineColour() },
        tooltip: { y: { formatter: (v: number) => v.toLocaleString() } },
    }
})

// Per-vendor monthly timelines. Roll up every vendor that appears in any
// monthly topVendors list across the 18-month window. A vendor absent from a
// month's top 50 contributes 0 for that month, an approximation that is
// exact for the head of the distribution (they're in the top 50 every month)
// and harmless for the long tail.
interface VendorPoint {
    period: string
    cve: number
    ghsa: number
    other: number
    total: number
}

interface VendorTimeline {
    vendor: string
    total: number
    peak: number
    points: VendorPoint[]
}

const vendorTimelines = computed<VendorTimeline[]>(() => {
    const periods = monthlyOrdered.value
    if (periods.length === 0) return []

    const map = new Map<string, Map<string, { cve: number; ghsa: number; other: number }>>()
    for (const p of periods) {
        for (const v of p.topVendors ?? []) {
            if (!isDisplayableVendor(v.vendor)) continue
            if (!map.has(v.vendor)) map.set(v.vendor, new Map())
            map.get(v.vendor)!.set(p.period, { cve: v.cve, ghsa: v.ghsa, other: v.other })
        }
    }

    const result: VendorTimeline[] = []
    for (const [vendor, byPeriod] of map.entries()) {
        let total = 0
        let peak = 0

        const points: VendorPoint[] = periods.map(p => {
            const d = byPeriod.get(p.period) ?? { cve: 0, ghsa: 0, other: 0 }
            const t = d.cve + d.ghsa + d.other

            total += t
            if (t > peak) peak = t

            return { period: p.period, ...d, total: t }
        })

        result.push({ vendor, total, peak, points })
    }

    result.sort((a, b) => b.total - a.total)

    return result.slice(0, 50)
})

// One horizontal-bar chart per monthly bucket that has vendor data: newest
// first, top 10 vendors per month with the CVE / GHSA / Other prefix breakdown.
// Skips months where the pre-compute yielded no vendors (current month often
// has distro advisories that don't populate CVEAffected.vendor yet).
interface MonthlyVendorChart {
    period: string
    label: string
    totals: Period['totals']
    vendorCount: number
    series: { name: string; data: number[] }[]
    options: ApexOptions
}

const monthlyVendorCharts = computed<MonthlyVendorChart[]>(() => {
    return [...monthlyOrdered.value]
        .reverse()
        .map(p => ({ p, vendors: (p.topVendors ?? []).filter(v => isDisplayableVendor(v.vendor)) }))
        .filter(({ vendors }) => vendors.length > 0)
        .map(({ p, vendors }) => {
            const top = vendors.slice(0, 10)

            return {
                period: p.period,
                label: monthLabel(p.period),
                totals: p.totals,
                vendorCount: vendors.length,
                series: [
                    { name: 'CVE',   data: top.map(v => v.cve) },
                    { name: 'GHSA',  data: top.map(v => v.ghsa) },
                    { name: 'Other', data: top.map(v => v.other) },
                ],
                options: {
                    chart: {
                        type: 'bar',
                        stacked: true,
                        toolbar: { show: false },
                        fontFamily: 'inherit',
                        foreColor: axisTextColour(),
                    },
                    plotOptions: { bar: { horizontal: true, barHeight: '72%', borderRadius: 2 } },
                    dataLabels: { enabled: false },
                    stroke: { width: 0 },
                    colors: seriesColours(),
                    xaxis: {
                        categories: top.map(v => v.vendor),
                        labels: {
                            formatter: (v: string | number) => fmt(typeof v === 'number' ? v : Number(v)),
                            style: { fontSize: '10px' },
                        },
                    },
                    yaxis: { labels: { style: { fontSize: '11px' } } },
                    legend: { show: false },
                    grid: { strokeDashArray: 4, borderColor: gridlineColour() },
                    tooltip: { y: { formatter: (v: number) => v.toLocaleString() } },
                } as ApexOptions,
            }
        })
})

// SVG geometry for a single vendor sparkline: 18 columns × 3 stacks.
const sparklineWidth = 216
const sparklineHeight = 44
const sparklineGap = 2

function vendorBars(t: VendorTimeline) {
    const n = t.points.length || 1
    const col = (sparklineWidth - (n - 1) * sparklineGap) / n
    const chartH = sparklineHeight - 4
    const scale = t.peak > 0 ? chartH / t.peak : 0

    return t.points.map((pt, i) => {
        const x = i * (col + sparklineGap)
        const cveH = pt.cve * scale
        const ghsaH = pt.ghsa * scale
        const otherH = pt.other * scale
        const cveY = sparklineHeight - cveH
        const ghsaY = cveY - ghsaH
        const otherY = ghsaY - otherH

        return {
            period: pt.period,
            total: pt.total,
            cve: pt.cve,
            ghsa: pt.ghsa,
            other: pt.other,
            cve_rect: { x, y: cveY,   w: col, h: cveH },
            ghsa_rect: { x, y: ghsaY,  w: col, h: ghsaH },
            other_rect: { x, y: otherY, w: col, h: otherH },
        }
    })
}

// Readable headline figures for the prose
const monthlyTotal = computed(() => monthlyOrdered.value.reduce((s, p) => s + p.totals.total, 0))
const monthlyCveTotal = computed(() => monthlyOrdered.value.reduce((s, p) => s + p.totals.cve, 0))
const monthlyGhsaTotal = computed(() => monthlyOrdered.value.reduce((s, p) => s + p.totals.ghsa, 0))
const monthlyOtherTotal = computed(() => monthlyOrdered.value.reduce((s, p) => s + p.totals.other, 0))

const otherShareMonthly = computed(() => {
    return monthlyTotal.value ? Math.round((monthlyOtherTotal.value / monthlyTotal.value) * 100) : 0
})

const cveShareMonthly = computed(() => {
    return monthlyTotal.value ? Math.round((monthlyCveTotal.value / monthlyTotal.value) * 100) : 0
})

const ghsaShareMonthly = computed(() => {
    return monthlyTotal.value ? Math.round((monthlyGhsaTotal.value / monthlyTotal.value) * 100) : 0
})

const contextRef = ref<HTMLElement>()
const monthlyRef = ref<HTMLElement>()
const yearlyRef = ref<HTMLElement>()
const vendorRef = ref<HTMLElement>()
const vendorGridRef = ref<HTMLElement>()
const sourcesRef = ref<HTMLElement>()
const closerRef = ref<HTMLElement>()

const contextVisible = ref(false)
const monthlyVisible = ref(false)
const yearlyVisible = ref(false)
const vendorVisible = ref(false)
const vendorGridVisible = ref(false)
const sourcesVisible = ref(false)
const closerVisible = ref(false)

useIntersectionObserver(contextRef, ([{ isIntersecting }]) => { contextVisible.value = isIntersecting })
useIntersectionObserver(monthlyRef, ([{ isIntersecting }]) => { monthlyVisible.value = isIntersecting })
useIntersectionObserver(yearlyRef,  ([{ isIntersecting }]) => { yearlyVisible.value  = isIntersecting })
useIntersectionObserver(vendorRef,  ([{ isIntersecting }]) => { vendorVisible.value  = isIntersecting })
useIntersectionObserver(vendorGridRef, ([{ isIntersecting }]) => { vendorGridVisible.value = isIntersecting })
useIntersectionObserver(sourcesRef, ([{ isIntersecting }]) => { sourcesVisible.value = isIntersecting })
useIntersectionObserver(closerRef,  ([{ isIntersecting }]) => { closerVisible.value  = isIntersecting })

onMounted(() => {
    ga4.trackPageView(window.location.pathname)
    fetchTrends()
})

function openDemo() {
    ga4.trackInteraction('demo_dialog_opened', 'engagement', 'article_vendor_disclosure_trends')
    router.push('/request-a-demo')
}
</script>

<template>
    <SeoPageLayout
        title="Vendor disclosure trends"
        :description="`Monthly and yearly vendor disclosure counts, broken down by CVE, GHSA, and everything else. Live data from the Vulnesis VDB, sourced from ${VDB_SOURCES} authorities. An honest look at who's actually writing the world's advisories.`"
        keywords="CVE trends, GHSA, vulnerability disclosure, vendor advisories, CNA, vulnerability database, VDB, OSV, supply chain security"
    >
        <MkHero
            eyebrow="Research"
            meta="Live data from the Vulnesis VDB, updated daily"
        >
            <template #title>
                Vendor disclosure trends
            </template>
            <template #lede>
                <p class="mk-hero__lede">
                    Everyone has an opinion on whether vulnerability disclosure is broken.
                    This is a straight tally, monthly for the last eighteen months, yearly for the last decade.
                    From the <strong>Vulnesis VDB</strong>, which aggregates {{ VDB_SOURCES }} sources and does not pretend any single one of them is useful alone.
                </p>
            </template>
            <template #actions>
                <button
                    type="button"
                    class="mk-hero-btn mk-hero-btn--mint hero-csv-btn"
                    :disabled="loading || errored || !data || payloadDegraded"
                    @click="downloadCsv"
                >
                    <VIcon
                        icon="mdi-download"
                        size="20"
                    />
                    Download CSV
                </button>
            </template>
        </MkHero>

        <!-- Headline figures and context: what we're counting and why -->
        <MkBand
            ref="contextRef"
            :wrap="false"
            class="reveal-band"
            :class="{ 'animate-in': contextVisible }"
        >
            <div class="mk-wrap">
                <div class="mk-g4 stats">
                    <div class="mk-card stat">
                        <span class="mk-card__ey">Total, 18 months</span>
                        <span
                            v-if="loading"
                            class="mk-stat stat__n stat__n--loading"
                        />
                        <span
                            v-else-if="errored || payloadDegraded"
                            class="mk-stat stat__n"
                        >n/a</span>
                        <span
                            v-else
                            class="mk-stat stat__n"
                        >{{ fmt(monthlyTotal) }}</span>
                    </div>
                    <div class="mk-card stat">
                        <span class="mk-card__ey">
                            <span
                                class="swatch"
                                :style="{ background: seriesVar(0) }"
                            />CVE including aliases
                        </span>
                        <span
                            v-if="loading"
                            class="mk-stat stat__n stat__n--loading"
                        />
                        <span
                            v-else-if="errored || payloadDegraded"
                            class="mk-stat stat__n"
                        >n/a</span>
                        <span
                            v-else
                            class="mk-stat stat__n"
                        >{{ cveShareMonthly }}%</span>
                    </div>
                    <div class="mk-card stat">
                        <span class="mk-card__ey">
                            <span
                                class="swatch"
                                :style="{ background: seriesVar(1) }"
                            />GHSA only, not aliased to CVE
                        </span>
                        <span
                            v-if="loading"
                            class="mk-stat stat__n stat__n--loading"
                        />
                        <span
                            v-else-if="errored || payloadDegraded"
                            class="mk-stat stat__n"
                        >n/a</span>
                        <span
                            v-else
                            class="mk-stat stat__n"
                        >{{ ghsaShareMonthly }}%</span>
                    </div>
                    <div class="mk-card stat">
                        <span class="mk-card__ey">
                            <span
                                class="swatch"
                                :style="{ background: seriesVar(2) }"
                            />All others
                        </span>
                        <span
                            v-if="loading"
                            class="mk-stat stat__n stat__n--loading"
                        />
                        <span
                            v-else-if="errored || payloadDegraded"
                            class="mk-stat stat__n"
                        >n/a</span>
                        <span
                            v-else
                            class="mk-stat stat__n"
                        >{{ otherShareMonthly }}%</span>
                    </div>
                </div>
            </div>

            <div class="mk-wrap mk-wrap--prose">
                <div class="mk-prose">
                    <span class="mk-ey">The boring part you need first</span>
                    <h2 class="first-h2">
                        What's actually being counted
                    </h2>

                    <p>
                        A vulnerability advisory has an identifier. The identifier has a prefix. The prefix tells you, roughly, who
                        cared enough to write the record. That's it. That's the entire taxonomy this graph uses.
                    </p>

                    <ul>
                        <li>
                            <strong>CVE</strong>: a record from the traditional CVE pipeline. A CNA publishes it; MITRE assigns the number; NVD eventually gets around to enriching it. This is what most people mean when they say "vulnerability."
                        </li>
                        <li>
                            <strong>GHSA</strong>: a GitHub Security Advisory. Increasingly the way open-source maintainers actually disclose. Often has a CVE attached. Often doesn't. May end up in the public GitHub Advisory Database and then it flows into OSV. Sometimes it's undiscoverable unless you know the identifier.
                        </li>
                        <li>
                            <strong>Others</strong>: everything the industry has quietly stopped pretending CVE covers. PYSEC, GO-, RUSTSEC, all the patches orphaned outside CVE data, vendor-issued identifiers that nobody else indexes but have everything real defenders actually need to fix the problems.
                        </li>
                    </ul>

                    <p>
                        Each bar you're about to see is a count of distinct identifiers with <code>Date Published</code> in that month
                        or that year. Not vendor reported dates. Not date disclosed to the vendro. Just: published advisories, publicly.
                    </p>

                    <p>
                        There is no clever math. Clever math is how you end up with slide decks that prove everything, explain a narative, and solve nothing.
                    </p>
                </div>
            </div>
        </MkBand>

        <!-- Monthly chart -->
        <MkBand
            ref="monthlyRef"
            :wrap="false"
            flush
            class="reveal-band"
            :class="{ 'animate-in': monthlyVisible }"
        >
            <div class="mk-wrap mk-wrap--prose">
                <div class="mk-prose">
                    <h2>Eighteen months, month by month</h2>
                    <p class="mk-lede sub">
                        Three stacks per column: CVE, GHSA, and everything else. Updated daily.
                    </p>
                </div>
            </div>

            <div class="mk-wrap">
                <figure class="fig chart-card">
                    <div class="chart-card__inner">
                        <template v-if="loading">
                            <div class="chart-skeleton">
                                <VProgressCircular
                                    indeterminate
                                    class="spinner"
                                />
                                <div class="chart-skeleton__text">
                                    Aggregating from {{ VDB_SOURCES }} sources…
                                </div>
                            </div>
                        </template>
                        <template v-else-if="errored || !data || payloadDegraded">
                            <div class="chart-skeleton">
                                <VIcon
                                    size="32"
                                    icon="mdi-cloud-alert-outline"
                                    class="warn"
                                />
                                <div class="chart-skeleton__text">
                                    Live data unavailable. Try again shortly.
                                </div>
                            </div>
                        </template>
                        <template v-else>
                            <VueApexCharts
                                type="bar"
                                :height="420"
                                :options="monthlyOptions"
                                :series="monthlySeries"
                            />
                        </template>
                    </div>
                </figure>
            </div>

            <div class="mk-wrap mk-wrap--prose">
                <div class="mk-prose">
                    <p>
                        The first thing to notice is the thing nobody wants to notice.
                    </p>
                    <p>
                        The amber bar ("Other") is almost all of it. In most months it is five to ten times the size of
                        the CVE stack and the GHSA stack combined. If your mental model of vulnerability disclosure was
                        shaped by NVD in the nineties, this graph is a bit of a correction. Most advisory records in the
                        world today do not carry a CVE- or GHSA- prefix. They are PYSEC, GO-, RUSTSEC, distro-issued,
                        PSIRT-issued, or ecosystem-native identifiers that simply never went through the CVE pipeline.
                        That's not a failure. That is the ecosystem routing around a bottleneck.
                    </p>
                    <p>
                        Second: CVE is a minority. Not a dead one, but a minority. The dark CVE stack is a rounding error next
                        to the amber in most months. If your tooling only queries CVE, you are looking at a thin slice and
                        making policy from it.
                    </p>
                    <p>
                        Third: the GHSA stack is small but consistent at three to six thousand a month, every month. That
                        is a steady-state number, not a measurement gap. GitHub writes roughly that many new advisories
                        monthly, and it has done for the last eighteen months. The 2022 GitHub backfill on the yearly chart below
                        aside, month-to-month GHSA behaves like a metronome.
                    </p>
                    <p>
                        Then the spikes. November 2025 and April 2026 are not only ingest artefacts and backfills. They are
                        also what a month looks like when Linux distributions push a lot of security advisories: AlmaLinux
                        ALSA records, openSUSE SUSE-SU updates, and other distro-native identifiers that genuinely publish
                        a lot of material in a single month. Distros don't pace themselves. When an upstream distros ship,
                        everything downstream of it also publishes its own advisory with its own identifier, and the counts
                        pile up fast.
                    </p>
                </div>
            </div>
        </MkBand>

        <!-- Yearly chart -->
        <MkBand
            ref="yearlyRef"
            :wrap="false"
            class="reveal-band"
            :class="{ 'animate-in': yearlyVisible }"
        >
            <div class="mk-wrap mk-wrap--prose">
                <div class="mk-prose">
                    <h2>The same thing, stretched out to ten years</h2>
                    <p class="mk-lede sub">
                        Monthly noise flattens. The trend is obvious. It's also slightly uncomfortable.
                    </p>
                </div>
            </div>

            <div class="mk-wrap">
                <figure class="fig chart-card">
                    <div class="chart-card__inner">
                        <template v-if="loading">
                            <div class="chart-skeleton">
                                <VProgressCircular
                                    indeterminate
                                    class="spinner"
                                />
                            </div>
                        </template>
                        <template v-else-if="errored || !data || payloadDegraded">
                            <div class="chart-skeleton">
                                <VIcon
                                    size="32"
                                    icon="mdi-cloud-alert-outline"
                                    class="warn"
                                />
                                <div class="chart-skeleton__text">
                                    Live data unavailable. Try again shortly.
                                </div>
                            </div>
                        </template>
                        <template v-else>
                            <div class="yearly-chart-label">
                                Per year: published advisories
                            </div>
                            <VueApexCharts
                                type="line"
                                :height="360"
                                :options="yearlyOptions"
                                :series="yearlySeries"
                            />
                            <div class="yearly-chart-label yearly-chart-label--spaced">
                                Accumulated: running total across the decade
                            </div>
                            <VueApexCharts
                                type="line"
                                :height="360"
                                :options="yearlyCumulativeOptions"
                                :series="yearlyCumulativeSeries"
                            />
                        </template>
                    </div>
                </figure>
            </div>

            <div class="mk-wrap mk-wrap--prose">
                <div class="mk-prose">
                    <p>
                        Ignore the absolute heights for a moment. Watch how the lines pull apart.
                    </p>
                    <p>
                        From 2016 through 2021 the lines run low and bunched together: CVE and "Other" tracking
                        each other, GHSA flat against the axis. Everything climbs gradually. Nothing unusual.
                    </p>
                    <p>
                        Then 2022 happens. The GHSA line leaps (2022 lands as roughly half CVE, half GHSA) and its
                        total spikes clear of 2023 and 2024 combined. That is not 2022 being an apocalyptic year for software. That is a
                        <strong>GitHub backfill</strong>: the moment the Advisory Database retroactively published
                        a huge batch of historical records and dated them to when they were first written. The VDB
                        faithfully bucketed those records under 2022 because that is literally when they entered the
                        public record. Honest graphs do not hide this; they just admit it.
                    </p>
                    <p>
                        After 2022, the CVE line drifts gently upward (twenty to sixty thousand a year) and then the
                        <strong>Other</strong> line explodes. 2025's "Other" alone clears every prior year's total,
                        the dashed grey Total line. The partial 2026 point is already higher than 2025. That growth
                        is not "more vulnerabilities." It is Vulnesis
                        onboarding the long tail of non-CVE sources (PSIRTs, CERTs, Linux distribution advisories,
                        ecosystem-native databases) that were always publishing advisories, just nowhere the
                        CVE pipeline was looking.
                    </p>
                    <p>
                        The second chart is the same data accumulated: each line a running total across the decade.
                        It strips out the year-to-year noise and answers one question: of every advisory ever
                        published, how much of the pile is CVE, how much GHSA, how much everything else. The "Other"
                        curve overtaking the rest is the whole argument of this page, drawn as one line.
                    </p>
                </div>
            </div>
        </MkBand>

        <!-- Vendors per month -->
        <MkBand
            ref="vendorRef"
            :wrap="false"
            class="reveal-band"
            :class="{ 'animate-in': vendorVisible }"
        >
            <div class="mk-wrap mk-wrap--prose">
                <div class="mk-prose">
                    <h2>Who published most, month by month</h2>
                    <p class="mk-lede sub">
                        Top ten vendors for each of the last 18 months, split by identifier type.
                    </p>
                </div>
            </div>

            <div class="mk-wrap">
                <div class="fig">
                    <template v-if="loading">
                        <div class="chart-card">
                            <div class="chart-card__inner">
                                <div class="chart-skeleton">
                                    <VProgressCircular
                                        indeterminate
                                        class="spinner"
                                    />
                                    <div class="chart-skeleton__text">
                                        Aggregating monthly vendor leaderboards…
                                    </div>
                                </div>
                            </div>
                        </div>
                    </template>
                    <template v-else-if="errored || monthlyVendorCharts.length === 0">
                        <div class="chart-card">
                            <div class="chart-card__inner">
                                <div class="chart-skeleton">
                                    <VIcon
                                        size="32"
                                        icon="mdi-cloud-alert-outline"
                                        class="warn"
                                    />
                                    <div class="chart-skeleton__text">
                                        No per-month vendor data available yet.
                                    </div>
                                </div>
                            </div>
                        </div>
                    </template>
                    <template v-else>
                        <div class="monthly-vendor-grid">
                            <div
                                v-for="mvc in monthlyVendorCharts"
                                :key="mvc.period"
                                class="mk-card monthly-vendor-card"
                            >
                                <div class="monthly-vendor-card__header">
                                    <div class="monthly-vendor-card__title">
                                        {{ mvc.label }}
                                    </div>
                                    <div class="monthly-vendor-card__totals">
                                        <span class="mvc-chip"><span
                                            class="swatch"
                                            :style="{ background: seriesVar(0) }"
                                        />CVE {{ fmt(mvc.totals.cve) }}</span>
                                        <span class="mvc-chip"><span
                                            class="swatch"
                                            :style="{ background: seriesVar(1) }"
                                        />GHSA {{ fmt(mvc.totals.ghsa) }}</span>
                                        <span class="mvc-chip"><span
                                            class="swatch"
                                            :style="{ background: seriesVar(2) }"
                                        />Other {{ fmt(mvc.totals.other) }}</span>
                                    </div>
                                </div>
                                <VueApexCharts
                                    type="bar"
                                    :height="300"
                                    :options="mvc.options"
                                    :series="mvc.series"
                                />
                            </div>
                        </div>
                    </template>
                </div>
            </div>

            <div class="mk-wrap mk-wrap--prose">
                <div class="mk-prose">
                    <p>
                        Each card is one month. Each bar on the card is one vendor, in the colours the rest of the page
                        uses: dark ink for CVE, teal for GHSA, amber for everything else. This is the leaderboard that
                        actually matters. It isn't "who had the worst year overall", it's "who made the advisory backlog
                        this month."
                    </p>
                    <p>
                        The vendor name on a CVE is the name of the company whose software was affected, not the company
                        that wrote the advisory. It almost never is the same company. So these aren't the "worst" vendors.
                        They're the most deployed, most targeted, most researched. Microsoft doesn't top this list
                        because Microsoft's security team is failing. It tops the list because the world runs on
                        Microsoft.
                    </p>
                    <p>
                        Months where a card doesn't appear (you'll notice the current month often drops out) are months
                        where the new arrivals were mostly non-CVE identifiers whose source records don't populate the
                        vendor field. The prefix count is still honest; the vendor list is just whatever the source data
                        gave us. The pre-compute doesn't invent vendors.
                    </p>
                </div>
            </div>
        </MkBand>

        <!-- Per-vendor sparkline grid -->
        <MkBand
            ref="vendorGridRef"
            :wrap="false"
            flush
            class="reveal-band"
            :class="{ 'animate-in': vendorGridVisible }"
        >
            <div class="mk-wrap mk-wrap--prose">
                <div class="mk-prose">
                    <h2>Top 50 vendors, eighteen months, one strip each</h2>
                    <p class="mk-lede sub">
                        Small multiples. Each row is one vendor. Each column is one month. Colours stack CVE, GHSA, and Other.
                        Sorted by total advisories in the window, descending, capped at fifty.
                    </p>
                </div>
            </div>

            <div class="mk-wrap">
                <figure class="fig mk-card vendor-grid-card">
                    <template v-if="loading">
                        <div class="chart-skeleton">
                            <VProgressCircular
                                indeterminate
                                class="spinner"
                            />
                            <div class="chart-skeleton__text">
                                Building per-vendor timelines…
                            </div>
                        </div>
                    </template>
                    <template v-else-if="errored || vendorTimelines.length === 0">
                        <div class="chart-skeleton">
                            <VIcon
                                size="32"
                                icon="mdi-cloud-alert-outline"
                                class="warn"
                            />
                            <div class="chart-skeleton__text">
                                No per-vendor data available.
                            </div>
                        </div>
                    </template>
                    <template v-else>
                        <div class="vendor-grid-meta">
                            <span>{{ vendorTimelines.length }} vendors · {{ monthlyOrdered.length }} months · peak-scaled per row</span>
                            <span class="vendor-grid-legend">
                                <span class="vgl vgl--cve" />CVE
                                <span class="vgl vgl--ghsa" />GHSA
                                <span class="vgl vgl--other" />Other
                            </span>
                        </div>
                        <div class="vendor-grid">
                            <div
                                v-for="vt in vendorTimelines"
                                :key="vt.vendor"
                                class="vendor-row"
                            >
                                <div
                                    class="vendor-row__name"
                                    :title="vt.vendor"
                                >
                                    {{ vt.vendor }}
                                </div>
                                <svg
                                    class="vendor-row__chart"
                                    :viewBox="`0 0 ${sparklineWidth} ${sparklineHeight}`"
                                    preserveAspectRatio="none"
                                    role="img"
                                    :aria-label="`${vt.vendor} monthly advisories, ${vt.total} total over the window`"
                                >
                                    <g
                                        v-for="(bar, bi) in vendorBars(vt)"
                                        :key="bi"
                                    >
                                        <title>{{ monthLabel(bar.period) }}: {{ bar.total.toLocaleString() }} (CVE {{ bar.cve }} / GHSA {{ bar.ghsa }} / Other {{ bar.other }})</title>
                                        <rect
                                            v-if="bar.other_rect.h > 0"
                                            class="vbar vbar--other"
                                            :x="bar.other_rect.x"
                                            :y="bar.other_rect.y"
                                            :width="bar.other_rect.w"
                                            :height="bar.other_rect.h"
                                        />
                                        <rect
                                            v-if="bar.ghsa_rect.h > 0"
                                            class="vbar vbar--ghsa"
                                            :x="bar.ghsa_rect.x"
                                            :y="bar.ghsa_rect.y"
                                            :width="bar.ghsa_rect.w"
                                            :height="bar.ghsa_rect.h"
                                        />
                                        <rect
                                            v-if="bar.cve_rect.h > 0"
                                            class="vbar vbar--cve"
                                            :x="bar.cve_rect.x"
                                            :y="bar.cve_rect.y"
                                            :width="bar.cve_rect.w"
                                            :height="bar.cve_rect.h"
                                        />
                                    </g>
                                </svg>
                                <div class="vendor-row__total">
                                    {{ fmt(vt.total) }}
                                </div>
                            </div>
                        </div>
                    </template>
                </figure>
            </div>

            <div class="mk-wrap mk-wrap--prose">
                <div class="mk-prose">
                    <p>
                        Each row is independently scaled to its own peak, so small vendors are readable. The number on the
                        right is the total across the 18-month window. If a vendor is absent from a given month's top 50
                        that cell is rendered as zero, which is close enough to true for the head of the list, where these
                        names live every month.
                    </p>
                    <p>
                        Watch the tail for how non-traditional identifier vendors start appearing in 2025 and 2026.
                        That's the "Other" column manifesting as individual names.
                    </p>
                </div>
            </div>
        </MkBand>

        <!-- Where the numbers come from -->
        <MkBand
            ref="sourcesRef"
            tone="sand"
            :wrap="false"
            class="reveal-band"
            :class="{ 'animate-in': sourcesVisible }"
        >
            <div class="mk-wrap mk-wrap--prose">
                <div class="mk-prose">
                    <span class="mk-ey">Transparency section, skip if you trust us</span>
                    <h2 class="first-h2">
                        Where these numbers come from
                    </h2>

                    <p>
                        The data is computed daily by a pre-compute job that reads the Vulnesis VDB and writes a single row
                        back to it. The VDB itself aggregates <strong>{{ VDB_SOURCES }} primary sources</strong> across seven categories:
                    </p>

                    <ul>
                        <li><strong>Vulnerability authorities</strong>: MITRE CVE, NVD, GitHub Security Advisories, OSV, and other index databases.</li>
                        <li><strong>Government and national cyber</strong>: CISA, JPCERT, CERT-FR, BSI, and thirteen more CERTs.</li>
                        <li><strong>Vendor and product PSIRTs</strong>: Microsoft, Cisco, Red Hat, Oracle, industrial ICS, and more.</li>
                        <li><strong>Supply chain and malware</strong>: OpenSSF Malicious, OSM feeds, typosquat indices.</li>
                        <li><strong>Exploit intelligence</strong>: ExploitDB, Metasploit, Nuclei, VulnCheck XDB, public PoC repositories.</li>
                        <li><strong>Threat observation</strong>: honeypot networks, sightings feeds.</li>
                        <li><strong>Ecosystem and patch</strong>: distro advisories, per-package fix intelligence across 47+ ecosystems.</li>
                    </ul>

                    <p>
                        The full list lives at
                        <a
                            href="https://docs.vulnes.is/vdb-api/sources/overview/"
                            target="_blank"
                            rel="noopener noreferrer"
                        >
                            docs.vulnes.is/vdb-api/sources
                        </a>.
                        If you want to argue with any of the numbers on this page, the sources page is where you start. If a
                        source is missing from the list, it's not in the count.
                    </p>

                    <p>
                        No curation, weighting, or severity filtering has been applied to the counts. An unscored or low-
                        severity CVE counts the same as a critical CVE. That is the right default for a shape-of-the-world chart.
                        It is absolutely not the right default for a remediation backlog.
                    </p>
                </div>
            </div>
        </MkBand>

        <!-- Closer -->
        <MkBand
            ref="closerRef"
            :wrap="false"
            class="reveal-band"
            :class="{ 'animate-in': closerVisible }"
        >
            <div class="mk-wrap mk-wrap--prose">
                <div class="mk-prose">
                    <span class="mk-ey">So what</span>
                    <h2 class="first-h2">
                        Three things you can take from this, and one you probably shouldn't
                    </h2>

                    <p>
                        One. CVE is a minority source. Not dead, not irrelevant, just a minority. A tool that queries only
                        CVE is, by the actual count, missing most of the public advisory record. That used to be a
                        reasonable trade-off. It isn't anymore.
                    </p>
                    <p>
                        Two. The 2022 GHSA+CVE spike is a legitimate backfill: GitHub retroactively stitched its advisory
                        history into the dataset in one go. The recent "Other" spikes (Nov '25, Apr '26) are a different
                        thing: Linux distributions and PSIRTs publishing at their normal cadence, now that those sources
                        are wired into the VDB. Neither is a month of software collapsing.
                    </p>
                    <p>
                        Three. "Other" is the actual story. The category exists because the ecosystem produced more
                        identifiers than the CVE pipeline could issue, and somebody (distros, PSIRTs, language-specific
                        databases) filled the gap anyway. This is where all the real fix information lives, CVE expects you build from source code like it's still 1999.
                        GitHub doesn't curate, they validate. So everything you see from them came from open-source maintainers who don't have capacity to produce the best records,
                        and can not produce information to inform you of all down-stream software distributors, or the 50 different repackers that change the versions and builds before you get their software.
                    </p>
                    <p class="muted">
                        The thing you probably shouldn't take: a panic reaction to the numbers going up. More advisories
                        counted means more sources integrated means more of the real world showing up in one place. The Vulnesis VDB.
                        That's the ecosystem doing its job and it is mostly, if quietly, good. If your scanners have the right data that is..
                    </p>
                </div>
            </div>
        </MkBand>

        <MkCta
            eyebrow="Vulnesis VDB"
            location="article_vendor_disclosure_trends"
            :lede="`Every data-point on this page comes from the VDB API, your own tooling could be using. ${VDB_SOURCES} sources, normalised into one place, with matching and the enrichments you actually need. You don't have to build a database yourself. You just have to point at it.`"
        >
            <template #title>
                This chart is one <em><code class="cta-code">GET</code> away.</em>
            </template>
            <template #actions>
                <button
                    type="button"
                    class="mk-cta__btn mk-cta__btn--sand get-demo"
                    @click="openDemo"
                >
                    See the VDB in action
                </button>
                <a
                    class="mk-cta__btn mk-cta__btn--ghost"
                    href="https://docs.vulnes.is/vdb-api/sources/overview/"
                    target="_blank"
                    rel="noopener noreferrer"
                >
                    All {{ VDB_SOURCES }} sources
                </a>
            </template>
        </MkCta>
    </SeoPageLayout>
</template>

<style lang="scss" scoped>
@use "@styles/marketing" as mk;

@include mk.wrap;
@include mk.type;
@include mk.card;
@include mk.layout;
@include mk.prose;

// Bands fade up once as they scroll in; everything shows at once under reduced motion.
.reveal-band {
    opacity: 0;
    transform: translateY(30px);
    transition: opacity .7s ease, transform .7s ease;

    &.animate-in {
        opacity: 1;
        transform: none;
    }

    @media (prefers-reduced-motion: reduce) {
        opacity: 1;
        transform: none;
        transition: none;
    }
}

.mk-hero__lede strong {
    color: var(--vx-mint);
    font-weight: 600;
}

.hero-csv-btn {
    cursor: pointer;
    font: inherit;
    font-size: 18px;
    font-weight: 500;

    &:disabled {
        opacity: 0.45;
        cursor: not-allowed;
        transform: none;
    }
}

// ── Headline figures ──────────────────────────────────
.stats { margin-bottom: 64px; }

.stat {
    display: flex;
    flex-direction: column;
    gap: 14px;
}

.stat__n {
    font-variant-numeric: tabular-nums;

    &--loading {
        width: 96px;
        height: 40px;
        border-radius: 6px;
        background: var(--vx-ink-05);
    }
}

.swatch {
    display: inline-block;
    width: 10px;
    height: 10px;
    border-radius: 6px;
    margin-right: 8px;
    vertical-align: 0;
}

// ── Prose ─────────────────────────────────────────────
.mk-prose {
    .first-h2 { margin-top: 14px; }
    h2:first-child { margin-top: 0; }

    .sub {
        margin: 0;
        font-size: 18px;
    }

    .muted { color: var(--vx-fg-muted); }
}

// ── Figures: break out of the prose measure into the full column ──
.fig {
    margin: 40px 0 48px;
}

.chart-card {
    border-radius: 14px;
    overflow: hidden;
    background: var(--vx-white);
    border: 1px solid mk.$hair-soft;
}

.chart-card__inner {
    padding: 16px 12px 8px;
    min-height: 300px;

    :deep(.apexcharts-legend) {
        padding: 0 10px !important;
    }
}

.yearly-chart-label {
    font-family: mk.$mono;
    font-size: 12px;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: var(--vx-fg-muted);
    padding: 0 8px;

    &--spaced {
        margin-top: 24px;
        padding-top: 20px;
        border-top: 1px solid mk.$hair-soft;
    }
}

.chart-skeleton {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: 80px 20px;
    text-align: center;

    &__text {
        margin-top: 14px;
        font-size: 13px;
        color: var(--vx-fg-muted);
    }

    .spinner { color: mk.$mint-on-light; }
    .warn { color: var(--vx-sand-amber); }
}

// ── Monthly vendor leaderboards: one card per month ───
.monthly-vendor-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 20px;

    @media (max-width: mk.$bp-md) {
        grid-template-columns: minmax(0, 1fr);
    }
}

.monthly-vendor-card {
    padding: 18px 18px 10px;

    :deep(.apexcharts-canvas) {
        margin: 0 -8px;
    }
}

.monthly-vendor-card__header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 12px;
    flex-wrap: wrap;
    margin-bottom: 8px;
    padding-bottom: 10px;
    border-bottom: 1px solid mk.$hair-soft;
}

.monthly-vendor-card__title {
    font-family: mk.$display;
    font-size: 24px;
    font-weight: 400;
    color: var(--vx-ink);
}

.monthly-vendor-card__totals {
    display: inline-flex;
    gap: 6px;
    flex-wrap: wrap;
}

.mvc-chip {
    display: inline-flex;
    align-items: center;
    font-family: mk.$mono;
    font-size: 11px;
    letter-spacing: 0.04em;
    padding: 3px 8px;
    border-radius: 6px;
    background: var(--vx-ink-05);
    color: var(--vx-ink);
    font-variant-numeric: tabular-nums;

    .swatch {
        width: 8px;
        height: 8px;
        margin-right: 6px;
    }
}

// ── Per-vendor sparkline grid ─────────────────────────
.vendor-grid-card {
    padding: 22px 22px 26px;
}

.vendor-grid-meta {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 16px;
    flex-wrap: wrap;
    padding-bottom: 14px;
    margin-bottom: 14px;
    border-bottom: 1px solid mk.$hair-soft;
    font-family: mk.$mono;
    font-size: 12px;
    color: var(--vx-fg-muted);
    letter-spacing: 0.12em;
    text-transform: uppercase;
}

.vendor-grid-legend {
    display: inline-flex;
    align-items: center;
    gap: 14px;

    .vgl {
        display: inline-block;
        width: 10px;
        height: 10px;
        border-radius: 6px;
        margin-right: 4px;
        vertical-align: -1px;

        &--cve { background: var(--vx-ink); }
        &--ghsa { background: var(--vx-mint-strong); }
        &--other { background: var(--vx-sand-amber); }
    }
}

.vendor-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 6px 24px;

    @media (max-width: 720px) {
        grid-template-columns: minmax(0, 1fr);
    }
}

.vendor-row {
    display: grid;
    grid-template-columns: minmax(120px, 160px) 1fr 56px;
    align-items: center;
    gap: 10px;
    padding: 4px 0;
    border-bottom: 1px dashed mk.$hair-soft;
    font-size: 13px;
    min-height: 36px;

    &:last-of-type { border-bottom: none; }
}

.vendor-row__name {
    font-weight: 600;
    color: var(--vx-ink);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.vendor-row__chart {
    width: 100%;
    height: 30px;
    display: block;

    .vbar {
        transition: opacity 0.15s ease;

        // A thin white rule keeps stacked segments apart.
        stroke: var(--vx-white);
        stroke-width: 0.5;

        &--cve { fill: var(--vx-ink); }
        &--ghsa { fill: var(--vx-mint-strong); }
        &--other { fill: var(--vx-sand-amber); }
    }

    &:hover .vbar { opacity: 0.75; }
}

.vendor-row__total {
    text-align: right;
    font-family: mk.$mono;
    font-size: 12px;
    font-variant-numeric: tabular-nums;
    color: mk.$mint-on-light;
}

// ── Closing CTA ───────────────────────────────────────
.cta-code {
    font-family: mk.$mono;
    font-size: 0.8em;
    font-style: normal;
    padding: 2px 10px;
    border-radius: 6px;
    background: mk.mint(14%);
    color: var(--vx-cream);
}
</style>
