<script setup lang="ts">
import CveLookup from '@/components/CveLookup.vue'
import SeoPageLayout from '@/components/SeoPageLayout.vue'
import VulnetixKevPromo from '@/components/articles/VulnetixKevPromo.vue'
import { useVdbConsoleStore } from '@/stores/vdb-console'
import { useGA4 } from '@shared/ga4-client'
import { NON_QUALIFYING_REASONS, REASON_LABELS, reasonLabel } from '@shared/vulnetix-kev-reasons'
import { useIntersectionObserver } from '@vueuse/core'
import type { ApexOptions } from 'apexcharts'
import { computed, onMounted, ref } from 'vue'
import VueApexCharts from 'vue3-apexcharts'
import MarketingShowcase, { type ShowcaseShot } from '@/components/marketing/marketing-showcase.vue'
import MkCta from '@/components/marketing/mk-cta.vue'
import MkHero from '@/components/marketing/mk-hero.vue'
import { axisTextColour, categoricalColours, gridlineColour, resolveToken } from '@shared/marketing-chart-palette'

const kevShots: ShowcaseShot[] = [
    { name: 'kev-spot', width: 2400, height: 1688, alt: 'The KEV Watch page in the Resolve Platform. A count of known exploited vulnerabilities that affect your estate sits above a list of CVEs, with the CISA, ENISA and Vulnesis catalogues as filters and the selected CVE open to show its dates, vendor, product and ransomware use.' },
]
const ga4 = useGA4()
const vdbStore = useVdbConsoleStore()

interface KevItem {
    cveId: string
    vendorProject?: string | null
    product?: string | null
    vulnerabilityName?: string | null
    shortDescription?: string | null
    requiredAction?: string | null
    dateAdded?: string | null
    dueDate?: string | null
    overdue?: boolean | null
    daysUntilDue?: number | null
    knownRansomwareCampaignUse?: string | null
    reasons?: string[] | null
    lastEvaluatedAt?: string | null
}

interface KevResponse {
    /** Size of the whole catalogue. `count` is only the size of this page. */
    total: number
    count?: number
    generatedAt?: number
    items: KevItem[]
}

// The feed pages at 1,000 by default and caps a page at 5,000. Every chart on
// this page is computed from the rows, so the whole catalogue is fetched, one
// page after another, and the hero reads the envelope's total rather than the
// row count (which once reported the page size as "1,000 CVEs on the list").
const KEV_PAGE_SIZE = 5000

const data = ref<KevResponse | null>(null)
const loading = ref(true)
const errored = ref(false)

async function fetchKevPage(offset: number): Promise<KevResponse | null> {
    const resp = await fetch(`/api/vdb/v2/vulnetix-kev?limit=${KEV_PAGE_SIZE}&offset=${offset}`, {
        headers: { Authorization: `Bearer ${vdbStore.token}` },
    })
    if (!resp.ok) return null

    const body = await resp.json() as KevResponse & { planLocked?: boolean }

    // KEV data is public and must never be plan-locked. If a gate ever
    // reappears the marker body is HTTP 200 with items: [], which this
    // page rendered as "0 CVEs on the list" for seven weeks. Treat it as
    // an outage, not as an empty catalogue.
    if (body.planLocked === true) return null

    return body
}

async function fetchKev(): Promise<void> {
    if (!vdbStore.token) {
        const ok = await vdbStore.fetchToken()
        if (!ok || !vdbStore.token) {
            loading.value = false
            errored.value = true

            return
        }
    }
    try {
        const first = await fetchKevPage(0)
        if (!first) {
            errored.value = true

            return
        }

        const items = [...first.items]
        while (items.length < first.total) {
            const next = await fetchKevPage(items.length)
            if (!next || next.items.length === 0) break
            items.push(...next.items)
        }

        data.value = { ...first, items }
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

function isDisplayableName(v: string | undefined | null): boolean {
    if (!v) return false
    const s = v.trim().toLowerCase()

    return s !== '' && s !== 'n/a' && s !== 'na' && s !== 'unknown'
}

// ── Derived data ──────────────────────────────────────────────────────────────

const items = computed<KevItem[]>(() => data.value?.items ?? [])

const totalCount = computed<number>(() => data.value?.total ?? items.value.length)

// Entries listed in the last 30 days, from the feed's own dateAdded. This is
// the hero's evidence that the catalogue is actually moving: the previous
// "past due date" stat could only ever read 0% (due dates slid forward with
// every re-evaluation) or 100% (entries the processor had stopped evaluating).
const addedLast30Count = computed<number>(() => {
    const cutoff = Date.now() - 30 * 24 * 60 * 60 * 1000

    return items.value.filter(i => {
        if (!i.dateAdded) return false
        const t = Date.parse(i.dateAdded)

        return !Number.isNaN(t) && t >= cutoff
    }).length
})

const ransomwareItems = computed<KevItem[]>(() => {
    return items.value.filter(i => {
        const v = (i.knownRansomwareCampaignUse ?? '').toString().trim().toLowerCase()

        return v !== '' && v !== 'unknown' && v !== 'null' && v !== 'no' && v !== 'false'
    })
})

const lastEvaluatedAt = computed<string | null>(() => {
    let latest = 0
    let raw: string | null = null
    for (const it of items.value) {
        if (!it.lastEvaluatedAt) continue
        const t = Date.parse(it.lastEvaluatedAt)
        if (!Number.isNaN(t) && t > latest) {
            latest = t
            raw = it.lastEvaluatedAt
        }
    }

    return raw
})

const lastEvaluatedLabel = computed<string>(() => {
    if (!lastEvaluatedAt.value) return 'N/A'
    const d = new Date(lastEvaluatedAt.value)
    if (Number.isNaN(d.getTime())) return 'N/A'

    return d.toISOString().slice(0, 10)
})

// Evidence-signal distribution across every item. Only keys present in the
// shared REASON_LABELS map are counted, and the context-only keys are left
// out: critical_cvss is emitted alongside the evidence but never qualifies a
// CVE, so counting it under "what gets a CVE on the list" would put a severity
// score second in a chart about exploitation evidence.
const isEvidenceReason = (r: string | null | undefined): r is string =>
    !!r && r in REASON_LABELS && !NON_QUALIFYING_REASONS.has(r)

const reasonDistribution = computed<Record<string, number>>(() => {
    const out: Record<string, number> = {}
    for (const it of items.value) {
        for (const r of it.reasons ?? []) {
            if (!isEvidenceReason(r)) continue
            out[r] = (out[r] ?? 0) + 1
        }
    }

    return out
})

const reasonRows = computed<{ key: string; label: string; count: number }[]>(() => {
    return Object.entries(reasonDistribution.value)
        .map(([key, count]) => ({ key, label: reasonLabel(key), count }))
        .sort((a, b) => b.count - a.count)
})

const allReasonKeys = computed<string[]>(() => reasonRows.value.map(r => r.key))

// Bar chart: signals breakdown
const reasonChartSeries = computed(() => [{ name: 'Entries', data: reasonRows.value.map(r => r.count) }])

const reasonChartOptions = computed<ApexOptions>(() => ({
    chart: { type: 'bar', toolbar: { show: false }, fontFamily: 'inherit', foreColor: axisTextColour() },
    plotOptions: { bar: { horizontal: true, barHeight: '70%', borderRadius: 3 } },
    dataLabels: { enabled: true, formatter: (v: number) => v.toLocaleString(), style: { fontSize: '11px', colors: [resolveToken(`--vx-white`)] } },
    legend: { show: false },

    // One series, one colour: each bar's label names its signal, so rank never picks a hue.
    colors: categoricalColours(1),
    xaxis: {
        categories: reasonRows.value.map(r => r.label),
        labels: { formatter: (v: string | number) => fmt(typeof v === 'number' ? v : Number(v)), style: { fontSize: '11px' } },
    },
    yaxis: { labels: { style: { fontSize: '12px' } } },
    grid: { strokeDashArray: 4, borderColor: gridlineColour() },
    tooltip: { y: { formatter: (v: number) => `${v.toLocaleString()} CVEs` } },
}))

// Age distribution: bucket by the CVE assignment year parsed from the
// identifier. Every current entry was added to Vulnesis KEV in the same
// release batch, so a dateAdded timeline collapses to a single bar; the
// CVE-year axis reveals that the unaddressed exploitation evidence stretches
// across decades, which is the genuinely interesting shape.
interface TimelinePoint { year: string; count: number; cumulative: number }

const timelinePoints = computed<TimelinePoint[]>(() => {
    const byYear = new Map<string, number>()
    for (const it of items.value) {
        const m = /^CVE-(\d{4})-/i.exec(it.cveId ?? '')
        if (!m) continue
        const year = m[1]

        byYear.set(year, (byYear.get(year) ?? 0) + 1)
    }
    if (byYear.size === 0) return []

    // Fill missing years between min and max so the x-axis is continuous and
    // the cumulative line reads as a real timeline rather than a sparse list.
    const years = [...byYear.keys()].map(y => Number(y))
    const min = Math.min(...years)
    const max = Math.max(...years)
    let running = 0
    const result: TimelinePoint[] = []
    for (let y = min; y <= max; y++) {
        const c = byYear.get(String(y)) ?? 0

        running += c
        result.push({ year: String(y), count: c, cumulative: running })
    }

    return result
})

const timelineSeries = computed(() => [
    { name: 'Entries (by CVE year)', type: 'column', data: timelinePoints.value.map(p => p.count) },
    { name: 'Cumulative', type: 'line', data: timelinePoints.value.map(p => p.cumulative) },
])

const timelineOptions = computed<ApexOptions>(() => ({
    chart: { type: 'line', stacked: false, toolbar: { show: false }, fontFamily: 'inherit', foreColor: axisTextColour() },
    plotOptions: { bar: { columnWidth: '70%', borderRadius: 2 } },
    dataLabels: { enabled: false },
    stroke: { width: [0, 3], curve: 'smooth' },
    colors: categoricalColours(2),
    xaxis: {
        categories: timelinePoints.value.map(p => p.year),
        labels: { style: { fontSize: '11px' } },
        axisTicks: { show: false },
        title: { text: 'CVE assignment year' },
    },
    yaxis: [
        { seriesName: 'Entries (by CVE year)', labels: { formatter: (v: number) => fmt(v) }, title: { text: 'Entries' } },
        { seriesName: 'Cumulative', opposite: true, labels: { formatter: (v: number) => fmt(v) }, title: { text: 'Cumulative' } },
    ],
    legend: { position: 'top', horizontalAlign: 'right', offsetY: -6 },
    grid: { strokeDashArray: 4, borderColor: gridlineColour() },
    tooltip: { shared: true, y: { formatter: (v: number) => v.toLocaleString() } },
}))

// Vendor / product concentration
function topByField(field: 'vendorProject' | 'product', n: number): { name: string; count: number }[] {
    const map = new Map<string, number>()
    for (const it of items.value) {
        const raw = (it[field] ?? '').toString().trim()
        if (!isDisplayableName(raw)) continue
        map.set(raw, (map.get(raw) ?? 0) + 1)
    }

    return [...map.entries()]
        .map(([name, count]) => ({ name, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, n)
}

const topVendors = computed(() => topByField('vendorProject', 10))
const topProducts = computed(() => topByField('product', 10))

function makeConcentrationOptions(rows: { name: string; count: number }[], color: string): ApexOptions {
    return {
        chart: { type: 'bar', toolbar: { show: false }, fontFamily: 'inherit', foreColor: axisTextColour() },
        plotOptions: { bar: { horizontal: true, barHeight: '70%', borderRadius: 2 } },
        dataLabels: { enabled: true, formatter: (v: number) => v.toLocaleString(), style: { fontSize: '11px', colors: [resolveToken(`--vx-white`)] } },
        colors: [color],
        xaxis: {
            categories: rows.map(r => r.name),
            labels: { formatter: (v: string | number) => fmt(typeof v === 'number' ? v : Number(v)), style: { fontSize: '11px' } },
        },
        yaxis: { labels: { style: { fontSize: '12px' } } },
        legend: { show: false },
        grid: { strokeDashArray: 4, borderColor: gridlineColour() },
        tooltip: { y: { formatter: (v: number) => `${v.toLocaleString()} CVEs` } },
    }
}

const vendorSeries = computed(() => [{ name: 'Entries', data: topVendors.value.map(r => r.count) }])
const vendorOptions = computed<ApexOptions>(() => makeConcentrationOptions(topVendors.value, categoricalColours(1)[0]))
const productSeries = computed(() => [{ name: 'Entries', data: topProducts.value.map(r => r.count) }])
const productOptions = computed<ApexOptions>(() => makeConcentrationOptions(topProducts.value, categoricalColours(2)[1]))

// ── Searchable table ──────────────────────────────────────────────────────────
const search = ref('')
const overdueOnly = ref(false)
const selectedReasons = ref<string[]>([])
const page = ref(1)
const pageSize = 25

function toggleReason(r: string): void {
    const i = selectedReasons.value.indexOf(r)
    if (i === -1) selectedReasons.value.push(r)
    else selectedReasons.value.splice(i, 1)
    page.value = 1
    ga4.trackInteraction('kev_table_reason_toggle', 'engagement', r)
}

function clearFilters(): void {
    search.value = ''
    overdueOnly.value = false
    selectedReasons.value = []
    page.value = 1
}

const filteredItems = computed<KevItem[]>(() => {
    const q = search.value.trim().toLowerCase()
    const reasons = selectedReasons.value

    return items.value.filter(it => {
        if (overdueOnly.value && !it.overdue) return false
        if (reasons.length > 0) {
            const has = (it.reasons ?? []).some(r => reasons.includes(r))
            if (!has) return false
        }
        if (q) {
            const hay = [
                it.cveId,
                it.vendorProject ?? '',
                it.product ?? '',
                it.vulnerabilityName ?? '',
            ].join(' ').toLowerCase()

            if (!hay.includes(q)) return false
        }

        return true
    })
})

const sortedItems = computed<KevItem[]>(() => {
    return [...filteredItems.value].sort((a, b) => {
        const da = a.dateAdded ?? ''
        const db = b.dateAdded ?? ''
        if (da !== db) return db.localeCompare(da)

        return a.cveId.localeCompare(b.cveId)
    })
})

const pageCount = computed<number>(() => {
    return Math.max(1, Math.ceil(sortedItems.value.length / pageSize))
})

const pageStart = computed<number>(() => (page.value - 1) * pageSize)
const pageEnd = computed<number>(() => Math.min(pageStart.value + pageSize, sortedItems.value.length))

const pageItems = computed<KevItem[]>(() => {
    return sortedItems.value.slice(pageStart.value, pageEnd.value)
})

function goPage(p: number): void {
    page.value = Math.max(1, Math.min(pageCount.value, p))
}

function truncate(s: string | null | undefined, n: number): string {
    if (!s) return ''
    if (s.length <= n) return s

    return `${s.slice(0, n - 1)}…`
}

// ── Scroll-fade refs ──────────────────────────────────────────────────────────
const introRef = ref<HTMLElement>()
const signalsRef = ref<HTMLElement>()
const timelineRef = ref<HTMLElement>()
const concentrationRef = ref<HTMLElement>()
const ransomwareRef = ref<HTMLElement>()
const tableRef = ref<HTMLElement>()
const closerRef = ref<HTMLElement>()

const introVisible = ref(false)
const signalsVisible = ref(false)
const timelineVisible = ref(false)
const concentrationVisible = ref(false)
const ransomwareVisible = ref(false)
const tableVisible = ref(false)
const closerVisible = ref(false)

useIntersectionObserver(introRef,         ([{ isIntersecting }]) => { introVisible.value         = isIntersecting })
useIntersectionObserver(signalsRef,       ([{ isIntersecting }]) => { signalsVisible.value       = isIntersecting })
useIntersectionObserver(timelineRef,      ([{ isIntersecting }]) => { timelineVisible.value      = isIntersecting })
useIntersectionObserver(concentrationRef, ([{ isIntersecting }]) => { concentrationVisible.value = isIntersecting })
useIntersectionObserver(ransomwareRef,    ([{ isIntersecting }]) => { ransomwareVisible.value    = isIntersecting })
useIntersectionObserver(tableRef,         ([{ isIntersecting }]) => { tableVisible.value         = isIntersecting })
useIntersectionObserver(closerRef,        ([{ isIntersecting }]) => { closerVisible.value        = isIntersecting })

onMounted(() => {
    ga4.trackPageView(window.location.pathname)
    fetchKev()
})
</script>


<template>
    <SeoPageLayout
        title="Vulnesis KEV: evidence the authority lists haven't Reached Yet"
        description="A live analysis of Vulnesis KEV, an independent, evidence-driven catalogue of CVEs with corroborated exploitation signals that aren't (yet) on CISA KEV or ENISA's EU KEV. Qualifying-signal breakdowns, added-over-time pace, vendor concentration, ransomware overlap, and a searchable table of every entry."
        keywords="Vulnesis KEV, known exploited vulnerabilities, CISA KEV, ENISA, VulnCheck KEV, exploitation evidence, CrowdSec, MISP, Shadowserver, Snort, Nuclei, Metasploit, ransomware, EPSS, vulnerability prioritisation"
    >
        <MkHero eyebrow="Research">
            <template #title>
                Exploitation evidence the authority lists haven't reached yet
            </template>
            <template #lede>
                <p class="mk-hero__lede">
                    Vulnesis KEV is a daily-updated, evidence-driven catalogue of CVEs with
                    exploitation evidence that have <strong>not</strong> yet been listed in
                    CISA KEV or ENISA's EU KEV. This page reads the live feed and
                    re-shapes itself as the catalogue evolves.
                </p>
            </template>
        </MkHero>

        <!-- Product screenshots -->
        <MarketingShowcase
            id="in-the-console"
            :shots="kevShots"
            tone="sand"
        />

        <!-- Intro, with the live figures -->
        <section
            ref="introRef"
            class="mk-section reveal-band"
            data-band="cream"
            :class="{ 'animate-in': introVisible }"
        >
            <div class="mk-wrap">
                <div class="kev-stats mk-g3">
                    <div class="mk-card kev-stat">
                        <span
                            v-if="loading"
                            class="kev-stat__loading"
                        />
                        <span
                            v-else
                            class="mk-stat"
                        >{{ fmt(totalCount) }}</span>
                        <span class="mk-card__ey kev-stat__label">CVEs on the list</span>
                    </div>
                    <div class="mk-card kev-stat">
                        <span
                            v-if="loading"
                            class="kev-stat__loading"
                        />
                        <span
                            v-else
                            class="mk-stat"
                        >{{ fmt(addedLast30Count) }}</span>
                        <span class="mk-card__ey kev-stat__label">Added in last 30 days</span>
                    </div>
                    <div class="mk-card kev-stat">
                        <span
                            v-if="loading"
                            class="kev-stat__loading"
                        />
                        <span
                            v-else
                            class="mk-stat kev-stat__date"
                        >{{ lastEvaluatedLabel }}</span>
                        <span class="mk-card__ey kev-stat__label">Last evaluated</span>
                    </div>
                </div>

                <div class="kev-measure mk-prose">
                    <span class="mk-ey">What this list is, and isn't</span>
                    <h2>
                        Not another authority. Just the evidence.
                    </h2>
                    <p>
                        CISA KEV is curated by a small federal team with a deliberately high bar. ENISA's
                        equivalent lags by weeks. Both are valuable and both leave a gap where exploitation
                        is happening but hasn't been ratified yet. VulnCheck's commercial KEV is a different
                        kind of list: a vendor catalogue that carries all of CISA plus its own additions
                        behind paywalled evidence, so it is not treated as an authority here.
                    </p>
                    <p>
                        Vulnesis KEV fills that gap with the only thing that matters when patching gets
                        prioritised: <strong>evidence of exploitation, not of exploitability</strong>. The
                        rule has three tiers. A direct assertion qualifies on its own: a vendor's own
                        "exploitation detected" flag, a Project Zero in-the-wild entry, a MISP sighting
                        of type <em>exploited</em>, a named ransomware campaign, or mass exploitation
                        across Shadowserver's sensors. A sensor observation, a CrowdSec or Shadowserver
                        sighting that passes a noise gate, needs a second, independent signal: another
                        sensor network, or a working exploit artefact such as a Snort rule, a Nuclei
                        template, a Metasploit module or an Nmap NSE script. An artefact on its own never
                        qualifies, because a working exploit says someone <em>could</em>, not that anyone
                        <em>did</em>. Every entry on this page would already be patched if the rest of the
                        world had already decided to talk about it.
                    </p>
                    <p>
                        The list does not duplicate CISA or ENISA. When an entry graduates to one of those,
                        it leaves Vulnesis KEV as soon as the authority record lands. What's left is the
                        leading edge.
                    </p>
                </div>
            </div>
        </section>

        <!-- Qualifying signals -->
        <section
            ref="signalsRef"
            class="mk-section mk-section--flush-top reveal-band"
            data-band="cream"
            :class="{ 'animate-in': signalsVisible }"
        >
            <div class="mk-wrap">
                <div class="kev-measure mk-prose">
                    <h2>
                        What gets a CVE on the list
                    </h2>
                    <p class="kev-sub">
                        Frequency of each evidence signal across every current entry. A direct assertion
                        admits a CVE alone; a sensor sighting needs a second signal; an exploit artefact
                        never admits one by itself. Severity scores are not evidence and are not counted.
                    </p>
                </div>

                <div class="kev-chart">
                    <div class="kev-chart__inner">
                        <template v-if="loading">
                            <div class="kev-chart__state">
                                <VProgressCircular
                                    indeterminate
                                    color="primary"
                                />
                                <div class="kev-chart__note">
                                    Loading exploitation signals…
                                </div>
                            </div>
                        </template>
                        <template v-else-if="errored || reasonRows.length === 0">
                            <div class="kev-chart__state">
                                <VIcon size="32">
                                    mdi-cloud-alert-outline
                                </VIcon>
                                <div class="kev-chart__note">
                                    {{ errored ? 'Live data unavailable. Try again shortly.' : 'No reasons reported yet.' }}
                                </div>
                            </div>
                        </template>
                        <template v-else>
                            <VueApexCharts
                                type="bar"
                                :height="Math.max(280, reasonRows.length * 40)"
                                :options="reasonChartOptions"
                                :series="reasonChartSeries"
                            />
                        </template>
                    </div>
                </div>

                <div class="kev-measure mk-prose kev-after">
                    <p>
                        Different signals carry different weight. A Shadowserver surge is a count of
                        sensors that suddenly started seeing exploitation; a Snort rule is intent codified
                        by an analyst; an active Metasploit module is a turnkey. Vulnesis KEV doesn't treat
                        them as interchangeable, but beyond the tier rule it doesn't show you the weighting
                        either. That lives with the per-CVE Threat Exposure score in the VDB. This chart
                        is the raw evidence tally, and one bar dominating it means most entries rest on
                        that single kind of assertion: read the tally as breadth of evidence, not as a
                        ranking of certainty.
                    </p>
                </div>
            </div>
        </section>

        <!-- Added over time -->
        <section
            ref="timelineRef"
            class="mk-section mk-section--flush-top reveal-band"
            data-band="cream"
            :class="{ 'animate-in': timelineVisible }"
        >
            <div class="mk-wrap">
                <div class="kev-measure mk-prose">
                    <h2>
                        How far back the unaddressed exploitation evidence goes
                    </h2>
                    <p class="kev-sub">
                        Entries by the year their CVE was assigned (bars), with a cumulative count across the
                        years (line). Old CVEs with fresh exploitation evidence are the most uncomfortable
                        finding: the bar that's still showing in 1999 is not a typo.
                    </p>
                </div>

                <div class="kev-chart">
                    <div class="kev-chart__inner">
                        <template v-if="loading">
                            <div class="kev-chart__state">
                                <VProgressCircular
                                    indeterminate
                                    color="primary"
                                />
                            </div>
                        </template>
                        <template v-else-if="errored || timelinePoints.length === 0">
                            <div class="kev-chart__state">
                                <VIcon size="32">
                                    mdi-cloud-alert-outline
                                </VIcon>
                                <div class="kev-chart__note">
                                    No timeline data available.
                                </div>
                            </div>
                        </template>
                        <template v-else>
                            <VueApexCharts
                                type="line"
                                :height="380"
                                :options="timelineOptions"
                                :series="timelineSeries"
                            />
                        </template>
                    </div>
                </div>
            </div>
        </section>

        <!-- Vendor / product concentration -->
        <section
            ref="concentrationRef"
            class="mk-section mk-section--flush-top reveal-band"
            data-band="cream"
            :class="{ 'animate-in': concentrationVisible }"
        >
            <div class="mk-wrap">
                <div class="kev-measure mk-prose">
                    <h2>
                        Where the exploitation evidence clusters
                    </h2>
                    <p class="kev-sub">
                        Top ten vendors and top ten products by number of entries currently on the list.
                        These are the names attackers actually have working code for.
                    </p>
                </div>

                <template v-if="loading">
                    <div class="kev-chart">
                        <div class="kev-chart__inner">
                            <div class="kev-chart__state">
                                <VProgressCircular
                                    indeterminate
                                    color="primary"
                                />
                            </div>
                        </div>
                    </div>
                </template>
                <template v-else-if="errored || (topVendors.length === 0 && topProducts.length === 0)">
                    <div class="kev-chart">
                        <div class="kev-chart__inner">
                            <div class="kev-chart__state">
                                <VIcon size="32">
                                    mdi-cloud-alert-outline
                                </VIcon>
                                <div class="kev-chart__note">
                                    No vendor / product data available.
                                </div>
                            </div>
                        </div>
                    </div>
                </template>
                <template v-else>
                    <div class="mk-g2">
                        <div
                            v-if="topVendors.length"
                            class="kev-chart"
                        >
                            <h3 class="kev-chart__title">Top vendors</h3>
                            <VueApexCharts
                                type="bar"
                                :height="320"
                                :options="vendorOptions"
                                :series="vendorSeries"
                            />
                        </div>
                        <div
                            v-if="topProducts.length"
                            class="kev-chart"
                        >
                            <h3 class="kev-chart__title">Top products</h3>
                            <VueApexCharts
                                type="bar"
                                :height="320"
                                :options="productOptions"
                                :series="productSeries"
                            />
                        </div>
                    </div>
                </template>
            </div>
        </section>

        <!-- Ransomware callout -->
        <section
            v-if="!loading && ransomwareItems.length > 0"
            ref="ransomwareRef"
            class="mk-section reveal-band"
            data-band="cream"
            :class="{ 'animate-in': ransomwareVisible }"
        >
            <div class="mk-wrap">
                <div class="kev-measure mk-prose">
                    <span class="mk-ey">Known ransomware overlap</span>
                    <h2>
                        {{ ransomwareItems.length }} {{ ransomwareItems.length === 1 ? 'entry is' : 'entries are' }} flagged for ransomware use
                    </h2>
                    <p>
                        These CVEs aren't theoretical. Shadowserver's exploited-vulnerability feed reports
                        them in use by ransomware operators today, yet they are still missing from CISA
                        and ENISA's KEV. Patch order should follow.
                    </p>
                </div>

                <div class="ransom-grid">
                    <a
                        v-for="r in ransomwareItems"
                        :key="r.cveId"
                        :href="`/vdb/${r.cveId}`"
                        class="mk-card ransom-card"
                    >
                        <div class="ransom-card__id">{{ r.cveId }}</div>
                        <div class="ransom-card__product">
                            <template v-if="isDisplayableName(r.vendorProject)">{{ r.vendorProject }}</template>
                            <template v-if="isDisplayableName(r.vendorProject) && isDisplayableName(r.product)"> · </template>
                            <template v-if="isDisplayableName(r.product)">{{ r.product }}</template>
                        </div>
                        <div class="ransom-card__meta">
                            <span class="ransom-pill ransom-pill--family">
                                <VIcon
                                    size="12"
                                    aria-hidden="true"
                                >mdi-alert-octagon</VIcon>
                                {{ r.knownRansomwareCampaignUse }}
                            </span>
                            <span
                                v-if="r.dueDate"
                                class="ransom-pill"
                            >due {{ r.dueDate }}</span>
                        </div>
                    </a>
                </div>
            </div>
        </section>

        <!-- Searchable table -->
        <section
            ref="tableRef"
            class="mk-section reveal-band"
            data-band="cream"
            :class="{ 'animate-in': tableVisible }"
        >
            <div class="mk-wrap">
                <div class="kev-measure mk-prose">
                    <h2>
                        Every entry, filterable
                    </h2>
                    <p class="kev-sub">
                        Filter by CVE, vendor, product, or qualifying signal. Click any row through to the VDB
                        for the full evidence trail.
                    </p>
                </div>

                <div class="table-card">
                    <div class="table-controls">
                        <VTextField
                            v-model="search"
                            density="compact"
                            variant="outlined"
                            placeholder="Search CVE, vendor, product, vulnerability name…"
                            prepend-inner-icon="mdi-magnify"
                            hide-details
                            clearable
                            class="table-search"
                            @update:model-value="page = 1"
                        />
                        <button
                            type="button"
                            class="kev-toggle"
                            :class="{ 'kev-toggle--on': overdueOnly }"
                            :aria-pressed="overdueOnly"
                            @click="overdueOnly = !overdueOnly; page = 1"
                        >
                            <VIcon size="16">mdi-alert-octagon-outline</VIcon>
                            Overdue only
                        </button>
                        <VBtn
                            v-if="search || overdueOnly || selectedReasons.length"
                            variant="text"
                            size="small"
                            prepend-icon="mdi-filter-off-outline"
                            @click="clearFilters"
                        >
                            Clear
                        </VBtn>
                    </div>

                    <div
                        v-if="allReasonKeys.length"
                        class="reason-filter-row"
                    >
                        <span class="reason-filter-label">Signals</span>
                        <button
                            v-for="r in allReasonKeys"
                            :key="r"
                            type="button"
                            class="reason-chip"
                            :class="{ 'reason-chip--on': selectedReasons.includes(r) }"
                            :aria-pressed="selectedReasons.includes(r)"
                            @click="toggleReason(r)"
                        >
                            <span v-if="r in REASON_LABELS">
                                {{ reasonLabel(r) }}
                                <span class="reason-chip__count">{{ reasonDistribution[r] }}</span>
                            </span>
                        </button>
                    </div>

                    <div class="table-meta">
                        <template v-if="loading">Loading…</template>
                        <template v-else>
                            Showing {{ sortedItems.length === 0 ? 0 : (pageStart + 1).toLocaleString() }}–{{ pageEnd.toLocaleString() }}
                            of {{ sortedItems.length.toLocaleString() }}
                            <template v-if="sortedItems.length !== totalCount">
                                (filtered from {{ totalCount.toLocaleString() }})
                            </template>
                        </template>
                    </div>

                    <div class="kev-table-wrap">
                        <table class="kev-table">
                            <thead>
                                <tr>
                                    <th>CVE</th>
                                    <th>Vendor</th>
                                    <th>Product</th>
                                    <th>Added</th>
                                    <th>Due</th>
                                    <th>Signals</th>
                                    <th>Required action</th>
                                </tr>
                            </thead>
                            <tbody>
                                <tr v-if="loading">
                                    <td
                                        colspan="7"
                                        class="kev-table__empty"
                                    >
                                        <VProgressCircular
                                            indeterminate
                                            size="20"
                                            color="primary"
                                        /> Loading entries…
                                    </td>
                                </tr>
                                <tr v-else-if="errored">
                                    <td
                                        colspan="7"
                                        class="kev-table__empty"
                                    >
                                        Live data unavailable. Try again shortly.
                                    </td>
                                </tr>
                                <tr v-else-if="pageItems.length === 0">
                                    <td
                                        colspan="7"
                                        class="kev-table__empty"
                                    >
                                        No entries match your filters.
                                    </td>
                                </tr>
                                <tr
                                    v-for="it in pageItems"
                                    v-else
                                    :key="it.cveId"
                                >
                                    <td>
                                        <CveLookup :cve="it.cveId">
                                            <a
                                                :href="`/vdb/${it.cveId}`"
                                                class="kev-cve"
                                            >{{ it.cveId }}</a>
                                        </CveLookup>
                                    </td>
                                    <td>{{ isDisplayableName(it.vendorProject) ? it.vendorProject : 'N/A' }}</td>
                                    <td>{{ isDisplayableName(it.product) ? it.product : 'N/A' }}</td>
                                    <td class="kev-num">
                                        {{ it.dateAdded ?? 'N/A' }}
                                    </td>
                                    <td class="kev-num">
                                        <span
                                            class="kev-due"
                                            :class="[{ 'kev-due--overdue': it.overdue }]"
                                        >
                                            {{ it.dueDate ?? 'N/A' }}
                                            <template v-if="it.overdue"> · overdue</template>
                                        </span>
                                    </td>
                                    <td>
                                        <span
                                            v-for="r in (it.reasons ?? []).filter(isEvidenceReason)"
                                            :key="r"
                                            class="kev-sig-chip"
                                        >
                                            {{ reasonLabel(r) }}
                                        </span>
                                    </td>
                                    <td
                                        class="kev-action"
                                        :title="it.requiredAction ?? ''"
                                    >
                                        {{ truncate(it.requiredAction, 100) }}
                                    </td>
                                </tr>
                            </tbody>
                        </table>
                    </div>

                    <div
                        v-if="!loading && pageCount > 1"
                        class="table-pager"
                    >
                        <VBtn
                            size="small"
                            variant="text"
                            :disabled="page === 1"
                            prepend-icon="mdi-chevron-left"
                            @click="goPage(page - 1)"
                        >
                            Prev
                        </VBtn>
                        <span class="table-pager__pos">Page {{ page }} of {{ pageCount }}</span>
                        <VBtn
                            size="small"
                            variant="text"
                            :disabled="page === pageCount"
                            append-icon="mdi-chevron-right"
                            @click="goPage(page + 1)"
                        >
                            Next
                        </VBtn>
                    </div>
                </div>
            </div>
        </section>

        <!-- Promo embed: the page's one ink band -->
        <VulnetixKevPromo
            :total="totalCount"
            :reasons-distribution="reasonDistribution"
        />

        <!-- Closer -->
        <section
            ref="closerRef"
            class="mk-section reveal-band"
            data-band="cream"
            :class="{ 'animate-in': closerVisible }"
        >
            <div class="mk-wrap">
                <div class="kev-measure mk-prose">
                    <span class="mk-ey">What to take from this</span>
                    <h2>
                        An evidence-led list complements the authority lists; it doesn't replace them
                    </h2>
                    <p>
                        CISA and ENISA remain the right places to look for ratified exploitation calls.
                        Vulnesis KEV is for the days, weeks, or months <em>before</em> those lists move,
                        when the evidence is already in your honeypot, your IDS, your CrowdSec feed, and
                        someone has to make the call to prioritise the patch anyway.
                    </p>
                    <p>
                        The whole list is free, Apache-2.0 licensed, and updated every 24 hours. Pull it
                        directly: <code>curl /api/vdb/v2/vulnetix-kev</code>, append <code>?format=csv</code>
                        for a spreadsheet and <code>&amp;include=cisa,enisa</code> to fold the authority
                        catalogues into the same file, or use the CLI:
                        <code>vulnesis vdb kev download --include-cisa --include-enisa</code>.
                    </p>
                    <p class="kev-muted">
                        One caveat: this list is a claim of evidence, not of authority. If a CVE here
                        isn't running in your environment, the entry doesn't matter for you. Use it as
                        input to prioritisation, never as a substitute for it.
                    </p>
                </div>
            </div>
        </section>

        <MkCta
            eyebrow="Vulnesis KEV"
            location="vulnetix_kev_cta"
            secondary-text="Open the VDB"
            secondary-to="/vdb"
        >
            <template #title>
                Prioritise the patch <em>before the lists move</em>
            </template>
        </MkCta>
    </SeoPageLayout>
</template>

<style lang="scss" scoped>
@use "@styles/marketing" as mk;

@include mk.section;
@include mk.wrap;
@include mk.type;
@include mk.card;
@include mk.layout;
@include mk.prose;

// Bands fade up once as they scroll in; everything shows at once under reduced motion.
.reveal-band {
    opacity: 0;
    transform: translateY(30px);
    transition: opacity 0.7s ease, transform 0.7s ease;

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

// Prose holds a 720px measure; charts, tables and card grids take the full column.
.kev-measure {
    max-width: 720px;
    margin: 0 auto;

    > :first-child { margin-top: 0; }

    .mk-ey + h2 { margin-top: 14px; }
}

.kev-sub {
    color: var(--vx-fg-muted);
}

.kev-after {
    margin-top: 40px;
}

.kev-muted {
    color: var(--vx-fg-muted);
    font-style: italic;
}

// ── Live figures ──────────────────────────────────────────────────────────────
.kev-stats {
    margin-bottom: 72px;
}

.kev-stat {
    display: flex;
    flex-direction: column;
    gap: 12px;

    .mk-stat { font-variant-numeric: tabular-nums; }
}

.kev-stat__date {
    font-size: 32px;
}

.kev-stat__loading {
    display: block;
    width: 96px;
    height: 40px;
    border-radius: 6px;
    background: mk.ink(8%);
    animation: kev-pulse 1.5s infinite;

    @media (prefers-reduced-motion: reduce) { animation: none; }
}

@keyframes kev-pulse {
    0%, 100% { opacity: 0.5; }
    50% { opacity: 1; }
}

// ── Charts ────────────────────────────────────────────────────────────────────
.kev-chart {
    margin-top: 32px;
    background: var(--vx-white);
    border: 1px solid mk.$hair-soft;
    border-radius: 14px;
    overflow: hidden;
}

.kev-chart__inner {
    padding: 16px 12px 8px;
    min-height: 300px;
}

.kev-chart__state {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: 80px 20px;
    text-align: center;
    color: var(--vx-fg-muted);
}

.kev-chart__note {
    margin-top: 12px;
    font-size: 13px;
}

.kev-chart__title {
    font-family: mk.$display;
    font-weight: 400;
    font-size: 24px;
    line-height: 1.2;
    margin: 0;
    padding: 18px 20px 4px;
    color: var(--vx-ink);
}

// ── Ransomware overlap ────────────────────────────────────────────────────────
.ransom-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
    gap: 16px;
    margin-top: 32px;
}

.ransom-card {
    padding: 16px 18px;
    border-color: color-mix(in srgb, var(--vx-coral) 35%, transparent);
}

.ransom-card__id {
    font-family: mk.$mono;
    font-weight: 500;
    color: var(--vx-ink);
    margin-bottom: 4px;
}

.ransom-card__product {
    font-size: 14px;
    color: var(--vx-fg-muted);
    margin-bottom: 8px;
    min-height: 1.2em;
}

.ransom-card__meta {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
}

.ransom-pill {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    padding: 2px 8px;
    font-family: mk.$mono;
    font-size: 11px;
    border-radius: 999px;
    background: mk.ink(6%);
    color: var(--vx-fg-muted);

    // Critical: the coral wash carries a glyph and the campaign name, never colour alone.
    &--family {
        background: color-mix(in srgb, var(--vx-coral) 16%, transparent);
        color: var(--vx-ink);
        font-weight: 500;
    }
}

// ── Table ─────────────────────────────────────────────────────────────────────
.table-card {
    margin-top: 32px;
    padding: 22px 22px 14px;
    background: var(--vx-white);
    border: 1px solid mk.$hair-soft;
    border-radius: 14px;
}

.table-controls {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
    align-items: center;
    margin-bottom: 12px;
}

.table-search {
    flex: 1 1 280px;
    min-width: 240px;
}

.kev-toggle {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-height: 36px;
    padding: 0 14px;
    border-radius: 10px;
    border: 1px solid mk.$hair;
    background: transparent;
    color: var(--vx-ink);
    font-size: 13px;
    font-weight: 600;
    cursor: pointer;

    &:focus-visible { outline: 2px solid var(--vx-mint-strong); outline-offset: 2px; }

    &--on {
        background: color-mix(in srgb, var(--vx-sand-amber) 22%, transparent);
        border-color: var(--vx-sand-amber);
    }
}

.reason-filter-row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px;
    padding: 8px 0 12px;
    border-bottom: 1px solid mk.$hair-soft;
    margin-bottom: 10px;
}

.reason-filter-label {
    font-family: mk.$mono;
    font-size: 12px;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: var(--vx-fg-muted);
    margin-right: 6px;
}

.reason-chip {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 3px 10px;
    font-family: mk.$mono;
    font-size: 12px;
    background: mk.ink(4%);
    border: 1px solid mk.$hair;
    border-radius: 999px;
    color: var(--vx-ink);
    cursor: pointer;
    transition: background 0.15s ease, border-color 0.15s ease;

    &:hover { border-color: var(--vx-ink); }
    &:focus-visible { outline: 2px solid var(--vx-mint-strong); outline-offset: 2px; }

    &--on {
        background: var(--vx-ink);
        border-color: var(--vx-ink);
        color: var(--vx-cream);

        .reason-chip__count { color: var(--vx-mint); }
    }
}

.reason-chip__count {
    font-variant-numeric: tabular-nums;
    color: var(--vx-fg-muted);
}

.table-meta {
    font-size: 13px;
    color: var(--vx-fg-muted);
    margin-bottom: 8px;
}

.kev-table-wrap {
    overflow-x: auto;
    border-radius: 10px;
    border: 1px solid mk.$hair-soft;
}

.kev-table {
    width: 100%;
    border-collapse: collapse;
    font-size: 14px;
    color: var(--vx-ink);

    th, td {
        padding: 10px 12px;
        text-align: left;
        border-bottom: 1px solid mk.$hair-soft;
        vertical-align: top;
    }

    thead th {
        font-family: mk.$mono;
        font-size: 11px;
        font-weight: 400;
        text-transform: uppercase;
        letter-spacing: 0.12em;
        color: var(--vx-fg-muted);
        background: var(--vx-ink-05);
    }

    tbody tr:hover {
        background: mk.ink(3%);
    }
}

.kev-table__empty {
    text-align: center;
    padding: 40px 20px !important;
    color: var(--vx-fg-muted);
}

.kev-cve {
    font-family: mk.$mono;
    color: mk.$mint-on-light;
    font-weight: 500;
    text-decoration: none;
    white-space: nowrap;

    &:hover { text-decoration: underline; }
}

.kev-num {
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
}

// Overdue reads as the word "overdue" beside the date; coral only reinforces it.
.kev-due--overdue {
    color: color-mix(in srgb, var(--vx-coral) 70%, var(--vx-ink));
    font-weight: 600;
}

.kev-sig-chip {
    display: inline-block;
    padding: 1px 7px;
    margin: 0 4px 4px 0;
    font-family: mk.$mono;
    font-size: 11px;
    border-radius: 999px;
    background: mk.ink(5%);
    color: var(--vx-ink);
    border: 1px solid mk.$hair-soft;
}

.kev-action {
    max-width: 320px;
    color: var(--vx-fg-muted);
}

.table-pager {
    display: flex;
    justify-content: center;
    align-items: center;
    gap: 12px;
    margin-top: 12px;
}

.table-pager__pos {
    font-size: 13px;
    color: var(--vx-fg-muted);
    font-variant-numeric: tabular-nums;
}
</style>
