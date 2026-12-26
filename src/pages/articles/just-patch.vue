<script setup lang="ts">
import MkCta from '@/components/marketing/mk-cta.vue'
import MkHero from '@/components/marketing/mk-hero.vue'
import SeoPageLayout from '@/components/SeoPageLayout.vue'
import { useVdbConsoleStore } from '@/stores/vdb-console'
import {
    CATEGORY_META,
    cveCumulative,
    cveMilestones,
    type CveCountPoint,
    type CveMilestone,
    type TimelineCategory,
} from '@shared/cveTimeline'
import { useGA4 } from '@shared/ga4-client'
import {
    axisTextColour,
    gridlineColour,
    resolveToken,
    tokenVar,
    withAlpha,
    type ChartToken,
} from '@shared/marketing-chart-palette'
import { useIntersectionObserver } from '@vueuse/core'
import type { ApexOptions } from 'apexcharts'
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import VueApexCharts from 'vue3-apexcharts'

const ga4 = useGA4()
const router = useRouter()

// Colours come from the one marketing chart palette (src/shared/marketing-chart-palette.ts).
// Layer, capability and source-group marks are labelled, so they carry ink for the
// distribution chain and the mint-on-light step for the rails and capabilities.
const CHAIN_MARK = `var(--vx-ink)`
const RAIL_MARK = `color-mix(in srgb, var(--vx-mint-strong) 82%, var(--vx-ink))`

// Timeline categories follow the categorical order; KEV is the critical step.
const CATEGORY_TOKENS: Record<TimelineCategory, ChartToken> = {
    count: `--vx-mint-strong`,
    nvd: `--vx-sand-amber`,
    cisa: `--vx-ink`,
    kev: `--vx-coral`,
    epss: `--vx-mint`,
    gcve: `--vx-sand`,
    governance: `--vx-gray-500`,
}

const categoryColour = (cat: TimelineCategory): string => resolveToken(CATEGORY_TOKENS[cat])
const categoryFill = (cat: TimelineCategory): string => tokenVar(CATEGORY_TOKENS[cat])

// Text on a category fill: cream on ink, ink on every lighter step.
const categoryInk = (cat: TimelineCategory): string =>
    CATEGORY_TOKENS[cat] === `--vx-ink` ? `var(--vx-cream)` : `var(--vx-ink)`

// Scroll-fade refs, matches the convention used across other articles.
const sectionRef = ref<HTMLElement | null>(null)
const sectionVisible = ref(false)
const chartRef = ref<HTMLElement | null>(null)
const chartVisible = ref(false)
const propagationRef = ref<HTMLElement | null>(null)
const propagationVisible = ref(false)
const solutionRef = ref<HTMLElement | null>(null)
const solutionVisible = ref(false)

// Per-annotation hover tooltip state. ApexCharts has no first-class hover
// tooltip on xaxis annotations, and the underlying SVG <text> elements only
// react to pointer events on their rendered glyphs (not the visible pill
// background). So instead of attaching listeners to the SVG, we measure each
// annotation's bounding rect after every (re)render and render absolutely-
// positioned transparent <div> overlays as Vue-native hover targets.
const chartHostRef = ref<{ $el?: HTMLElement } | HTMLElement | null>(null)
const hoveredMilestone = ref<CveMilestone | null>(null)

const tooltipPos = ref<{ left: number; top: number; placement: 'below' | 'above' }>({
    left: 0,
    top: 0,
    placement: 'below',
})

interface AnnotationHotspot {
    left: number
    top: number
    width: number
    height: number
    milestone: CveMilestone
}

const annotationHotspots = ref<AnnotationHotspot[]>([])

// Category-bound deep-dive sections are hidden until the reader selects the
// matching vertical on the chart. Hover only previews the tooltip; explicit
// click (or keyboard activation) anchors selectedCategory, revealing the
// matching panel below the chart. Pinned across document clicks; only
// selecting a different vertical changes it.
const selectedCategory = ref<TimelineCategory | null>(null)

// Layer metadata for Section 2's collapsible cards + the overview tiles.
// `subtitle` is the existing long-form h3 (unedited, surfaced inside the body
// when expanded). `title` is the new short label used in the card header and
// the overview tile. `abstract` is the one-line summary shown in the
// collapsed state. `group` partitions the visual aid into the main
// propagation chain (L1-6) and the parallel rails (L7-8).
type LayerKey = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8

interface LayerMeta {
    id: LayerKey
    title: string
    subtitle: string
    abstract: string
    group: 'chain' | 'rail'
    color: string
}

const LAYERS: LayerMeta[] = [
    {
        id: 1,
        title: 'Source',
        subtitle: '"The patch" is one commit, and probably not in a release yet',
        abstract: 'The patch is one commit in a maintainer\'s repository, and it is probably not in a release yet.',
        group: 'chain',
        color: CHAIN_MARK,
    },
    {
        id: 2,
        title: 'Distro',
        subtitle: 'Distros backport, on their schedule, into their build matrix',
        abstract: 'Linux distros backport on their schedule, against their supported branches, against their own build matrix.',
        group: 'chain',
        color: CHAIN_MARK,
    },
    {
        id: 3,
        title: '"Zero CVE"',
        subtitle: '"Zero CVE" is a marketing measurement, not a vulnerability claim',
        abstract: '"Zero CVE" is a measurement claim, not a vulnerability claim, scanner output, not defect absence.',
        group: 'chain',
        color: CHAIN_MARK,
    },
    {
        id: 4,
        title: 'Cloud-vendor OS',
        subtitle: 'Cloud-vendor OSes are downstream of a distro, on a slower cadence still',
        abstract: 'AWS, Broadcom Photon, Alibaba Cloud Linux, downstream of a distro, on a slower cadence, with vendor-tiered "no fix planned" policies.',
        group: 'chain',
        color: CHAIN_MARK,
    },
    {
        id: 5,
        title: 'Base image',
        subtitle: 'Official language base images sit three layers below your code, on a cache you don\'t control',
        abstract: 'Official language base images (python, node) rebuild on a cadence the consumer cannot trigger, behind a build cache you do not control.',
        group: 'chain',
        color: CHAIN_MARK,
    },
    {
        id: 6,
        title: 'Managed runtime',
        subtitle: 'Managed serverless and SaaS, patching happens or it doesn\'t, and you can\'t tell which',
        abstract: 'Lambda, Workers, SaaS, the platform owns the binary, the customer invokes it; patching happens, or it doesn\'t, and you cannot tell which.',
        group: 'chain',
        color: CHAIN_MARK,
    },
    {
        id: 7,
        title: 'Registry',
        subtitle: 'Package registries, the patch has to be published, and a human has to want to publish it',
        abstract: 'npm, PyPI, Maven, RubyGems, the public registry is where the patch has to be published, and a human has to want to publish it.',
        group: 'rail',
        color: RAIL_MARK,
    },
    {
        id: 8,
        title: 'Proxy / cache',
        subtitle: 'Package repositories, the proxy, the cache, the software firewall, the commercial gate',
        abstract: 'Artifactory, Nexus, Tanzu, UBI, the enterprise proxy decides what reaches your build, with hold-and-yank policies that cut both ways.',
        group: 'rail',
        color: RAIL_MARK,
    },
]

const chainLayers = computed(() => LAYERS.filter(l => l.group === 'chain'))
const railLayers = computed(() => LAYERS.filter(l => l.group === 'rail'))

function getLayer(id: LayerKey): LayerMeta {
    return LAYERS[id - 1]
}

const expandedLayers = ref<Set<LayerKey>>(new Set())

function isLayerExpanded(id: LayerKey): boolean {
    return expandedLayers.value.has(id)
}

function toggleLayer(id: LayerKey): void {
    const next = new Set(expandedLayers.value)

    if (next.has(id)) next.delete(id)
    else next.add(id)

    expandedLayers.value = next
}

function expandAllLayers(): void {
    expandedLayers.value = new Set(LAYERS.map(l => l.id))
}

function collapseAllLayers(): void {
    expandedLayers.value = new Set()
}

function goToLayer(id: LayerKey): void {
    if (!isLayerExpanded(id)) toggleLayer(id)
    requestAnimationFrame(() => {
        const el = document.querySelector(`[data-layer-id="${id}"]`)
        if (el instanceof HTMLElement) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
    })
}

// "How Vulnesis solves it" section. The capability cards reuse the layer-card
// markup and styles; CAPABILITIES is the layer-equivalent metadata array,
// split into the enrichment group (what we add to every record) and the
// outcome group (what that enrichment unlocks). State + handlers mirror the
// LAYERS block above, keyed by string id rather than numeric index.
type CapGroup = 'enrich' | 'outcome'

interface CapMeta {
    id: string
    title: string
    abstract: string
    icon: string
    group: CapGroup
    color: string
}

const CAPABILITIES: CapMeta[] = [
    {
        id: 'vex',
        title: 'VEX',
        abstract: 'Machine-readable "is this finding real", ingested from vendors, generated from triage.',
        icon: 'mdi-check-decagram',
        group: 'enrich',
        color: RAIL_MARK,
    },
    {
        id: 'scoring',
        title: 'Scoring',
        abstract: 'Every score worth having, gathered, plus the ones no catalogue computes for you.',
        icon: 'mdi-numeric',
        group: 'enrich',
        color: RAIL_MARK,
    },
    {
        id: 'exploits',
        title: 'Exploit intelligence',
        abstract: 'Public exploit code collected and linked, not inferred from a scary description.',
        icon: 'mdi-bug',
        group: 'enrich',
        color: RAIL_MARK,
    },
    {
        id: 'malware',
        title: 'Malware & IOCs',
        abstract: 'Malicious-package families, sightings and indicators, the supply-chain half of risk.',
        icon: 'mdi-virus',
        group: 'enrich',
        color: RAIL_MARK,
    },
    {
        id: 'rules',
        title: 'Detection rules',
        abstract: 'Snort/Suricata, YARA and Nuclei content, what a SOC deploys when the patch can\'t land yet.',
        icon: 'mdi-shield-search',
        group: 'enrich',
        color: RAIL_MARK,
    },
    {
        id: 'attack',
        title: 'Attack-vector data',
        abstract: 'MITRE ATT&CK technique mapping, and the attack-vector inputs behind the added scoring.',
        icon: 'mdi-sitemap',
        group: 'enrich',
        color: RAIL_MARK,
    },
    {
        id: 'fidelity',
        title: 'Scanner fidelity uplift',
        abstract: 'Re-added CPE and fixed-version data makes the scanners you already run match correctly.',
        icon: 'mdi-target',
        group: 'outcome',
        color: RAIL_MARK,
    },
    {
        id: 'crit',
        title: 'CRIT for CSPMs',
        abstract: 'Cloud-native resource identification, a CSPM that finds vulnerable resources, not just bad config.',
        icon: 'mdi-cloud-search',
        group: 'outcome',
        color: RAIL_MARK,
    },
    {
        id: 'eol',
        title: 'EOL & Patch Tuesday',
        abstract: 'End-of-life detection, and the vendor patch-cycle feeds that let you prepare for patch day.',
        icon: 'mdi-calendar-clock',
        group: 'outcome',
        color: RAIL_MARK,
    },
    {
        id: 'vkev',
        title: 'Vulnesis KEV',
        abstract: 'The exploited-vulnerability evidence the authority KEV lists haven\'t caught up to yet.',
        icon: 'mdi-radar',
        group: 'outcome',
        color: RAIL_MARK,
    },
]

const enrichCaps = computed(() => CAPABILITIES.filter(c => c.group === 'enrich'))
const outcomeCaps = computed(() => CAPABILITIES.filter(c => c.group === 'outcome'))

function getCap(id: string): CapMeta {
    return CAPABILITIES.find(c => c.id === id) ?? CAPABILITIES[0]
}

const expandedCaps = ref<Set<string>>(new Set())

function isCapExpanded(id: string): boolean {
    return expandedCaps.value.has(id)
}

function toggleCap(id: string): void {
    const next = new Set(expandedCaps.value)

    if (next.has(id)) next.delete(id)
    else next.add(id)

    expandedCaps.value = next
}

function expandAllCaps(): void {
    expandedCaps.value = new Set(CAPABILITIES.map(c => c.id))
}

function collapseAllCaps(): void {
    expandedCaps.value = new Set()
}

function goToCap(id: string): void {
    if (!isCapExpanded(id)) toggleCap(id)
    requestAnimationFrame(() => {
        const el = document.querySelector(`[data-cap-id="${id}"]`)
        if (el instanceof HTMLElement) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
    })
}

// Patch / advisory sources the VDB ingests, grouped for the article's source
// block. `sources` is the full enumeration; the template shows the first six
// per group until the reader flips the showAllSources toggle.
interface SourceGroup {
    id: string
    title: string
    blurb: string
    color: string
    sources: string[]
}

const PATCH_SOURCE_GROUPS: SourceGroup[] = [
    {
        id: 'certs',
        title: 'National & government catalogues',
        blurb: 'National and regional CERTs plus the US and EU known-exploited catalogues, the government view, from every government that publishes one.',
        color: RAIL_MARK,
        sources: [
            'CISA KEV',
            'CISA Vulnrichment',
            'ENISA EU KEV',
            'CERT-Bund (BSI)',
            'CERT-FR (ANSSI)',
            'CERT/CC',
            'CERT-EU',
            'NCSC-NL',
            'NCSC-FI',
            'CCCS Canada',
            'AUSCERT',
            'ACSC',
            'JPCERT / JVN',
            'CERT.at',
            'CERT.be',
            'CERT.LV',
            'CERT-IT',
            'CERT-PT',
            'CERT-SE',
            'CERT-UA',
            'CERT-IL',
            'CERT-TW',
            'CNVD (China)',
            'FSTEC BDU (Russia)',
        ],
    },
    {
        id: 'distros',
        title: 'Linux distributions',
        blurb: 'Each distribution\'s own advisory feed, on its own version scheme, because a backported fix has a distro NVR, not an upstream tag.',
        color: RAIL_MARK,
        sources: [
            'Red Hat RHSA',
            'Ubuntu USN (Canonical)',
            'SUSE',
            'AlmaLinux',
            'Gentoo GLSA',
            'Mageia',
            'Amazon Linux ALAS',
            'Alpine secdb',
            'Bitnami',
            'CleanStart',
        ],
    },
    {
        id: 'cloud',
        title: 'Cloud platforms & vendor OSes',
        blurb: 'The cloud-vendor OSes and platforms that, per Layer 4, sit downstream of a distro on a slower cadence still.',
        color: RAIL_MARK,
        sources: [
            'AWS Security Bulletins',
            'Microsoft MSRC',
            'Google Cloud',
            'Oracle Critical Patch Update',
            'Broadcom / VMware Photon',
            'Alibaba Cloud Linux',
            'IBM Security',
            'HashiCorp HCSEC',
            'Cloudflare',
            'Fastly',
            'Akamai',
            'Vercel',
            'OVHcloud',
            'DigitalOcean',
            'Databricks',
            'Snowflake',
        ],
    },
    {
        id: 'psirt',
        title: 'Vendor PSIRTs',
        blurb: 'Product security teams, IT, OT and SaaS, publishing CSAF, CVRF and RSS advisories for the software you actually run.',
        color: RAIL_MARK,
        sources: [
            'Cisco PSIRT',
            'Siemens ProductCERT',
            'ABB',
            'SICK',
            'Nozomi Networks',
            'Open-Xchange',
            'Atlassian',
            'SAP Security Patch Day',
            'ServiceNow',
            'Salesforce',
            'MongoDB',
            'Elastic',
            'Tailscale',
            'Binarly (UEFI)',
            'ISC (BIND)',
            'Zoom',
            'Box',
            'Twilio',
        ],
    },
    {
        id: 'ecosystem',
        title: 'Ecosystem advisory databases',
        blurb: 'Per-ecosystem advisory databases, where, as this article noted, GHSA alone now outpaces CVE on issuance.',
        color: RAIL_MARK,
        sources: [
            'GitHub Security Advisories (GHSA)',
            'GitLab Gemnasium',
            'PyPI Advisory DB',
            'RustSec',
            'OCaml Security',
            'Haskell HSEC',
            'Drupal',
            'OSS-Fuzz',
            'OpenSSF Malicious Packages',
            'OSV',
        ],
    },
    {
        id: 'intel',
        title: 'Exploitation & threat intelligence',
        blurb: 'The exploitation, scoring and threat-intel feeds that turn a defect record into a risk record.',
        color: RAIL_MARK,
        sources: [
            'NIST NVD',
            'MITRE CVE List',
            'VulnCheck NVD',
            'VulnCheck KEV',
            'CrowdSec',
            'Shadowserver',
            'FIRST EPSS',
            'Coalition CESS',
            'Zero Day Initiative (ZDI)',
            'HackerOne',
            'Bugcrowd',
            'Tenable',
            'CXSecurity',
            'VARIoT',
            'Anchore ADP',
            'MISP Galaxy',
            'ProjectDiscovery Nuclei',
            'Emerging Threats',
            'OpenSourceMalware',
            'endoflife.date',
            'Wiz open-cvdb',
            'Google Project Zero 0day tracker',
        ],
    },
]

const totalSourceCount = computed(() =>
    PATCH_SOURCE_GROUPS.reduce((n, g) => n + g.sources.length, 0),
)

const showAllSources = ref(false)

function toggleAllSources(): void {
    showAllSources.value = !showAllSources.value
    ga4.trackInteraction(
        showAllSources.value ? 'sources_expanded' : 'sources_collapsed',
        'engagement',
        'article_just_patch',
    )
}

// NVD deep-dive section, fetches the /api/vdb/v2/nvd-deep-dive payload and
// renders absolute counts of CVE records missing each enrichment field, as
// stat cards + a stacked bar chart of yearly buckets + a stacked bar chart
// of the last 36 months. Data is precomputed daily by the
// nvd-deepdive-processor ECS task and served from cache by the vdb-api.
interface NvdBucket {
    period?: string
    totalRecords: number
    missingCvss: number
    missingCpe: number
    missingCisaAdp: number
    onlyAffectedVersions: number
    noAffectedVersions: number
    noPackageName: number
    noProgramTarget: number
    noRepo: number
    noPlatforms: number
    noRemediation: number
    noFixVersion: number
    cannotMatch: number
}

interface NvdDeepDiveResponse {
    generatedAt?: number
    timestamp: number
    allTime: NvdBucket
    yearly: NvdBucket[]
    monthly: NvdBucket[]
}

const vdbStore = useVdbConsoleStore()

const nvdData = ref<NvdDeepDiveResponse | null>(null)
const nvdLoading = ref(true)
const nvdErrored = ref(false)
const nvdSectionRef = ref<HTMLElement | null>(null)
const nvdSectionVisible = ref(false)

async function fetchNvdDeepDive(): Promise<void> {
    if (!vdbStore.token) {
        const ok = await vdbStore.fetchToken()
        if (!ok || !vdbStore.token) {
            nvdLoading.value = false
            nvdErrored.value = true

            return
        }
    }
    try {
        const resp = await fetch('/api/vdb/v2/nvd-deep-dive', {
            headers: { Authorization: `Bearer ${vdbStore.token}` },
        })

        if (resp.ok) {
            nvdData.value = await resp.json() as NvdDeepDiveResponse
        }
        else {
            nvdErrored.value = true
        }
    }
    catch {
        nvdErrored.value = true
    }
    finally {
        nvdLoading.value = false
    }
}

onMounted(() => {
    useIntersectionObserver(sectionRef,     ([e]) => { if (e.isIntersecting) sectionVisible.value = true },     { threshold: 0.1 })
    useIntersectionObserver(chartRef,       ([e]) => { if (e.isIntersecting) chartVisible.value = true },       { threshold: 0.1 })
    useIntersectionObserver(nvdSectionRef,  ([e]) => { if (e.isIntersecting) nvdSectionVisible.value = true },  { threshold: 0.1 })
    useIntersectionObserver(propagationRef, ([e]) => { if (e.isIntersecting) propagationVisible.value = true }, { threshold: 0.1 })
    useIntersectionObserver(solutionRef,    ([e]) => { if (e.isIntersecting) solutionVisible.value = true },    { threshold: 0.1 })
    fetchNvdDeepDive()
})

// Categories shown in the legend chip-row, in the order they should read.
const legendCategories: TimelineCategory[] = ['count', 'nvd', 'cisa', 'kev', 'epss', 'gcve', 'governance']

function getChartHost(): HTMLElement | null {
    const r = chartHostRef.value
    if (!r) return null
    if (r instanceof HTMLElement) return r
    if ('$el' in r && r.$el instanceof HTMLElement) return r.$el

    return null
}

// Walk the SVG annotation labels after each (re)render and snapshot their
// bounding rects in card-local coordinates. The HOTSPOT_PAD adds a small
// forgiveness margin around each so the overlay is comfortable to hover.
const HOTSPOT_PAD = 6

function recomputeHotspots(): void {
    const host = getChartHost()
    if (!host) {
        annotationHotspots.value = []

        return
    }

    const hostRect = host.getBoundingClientRect()
    const labels = host.querySelectorAll<SVGGraphicsElement>('.apexcharts-xaxis-annotation-label')
    const next: AnnotationHotspot[] = []

    labels.forEach(el => {
        const rel = Number(el.getAttribute('rel'))
        const m = cveMilestones[rel]
        if (!m) return

        const bbox = el.getBoundingClientRect()
        if (bbox.width === 0 && bbox.height === 0) return

        next.push({
            left: bbox.left - hostRect.left - HOTSPOT_PAD,
            top: bbox.top - hostRect.top - HOTSPOT_PAD,
            width: bbox.width + HOTSPOT_PAD * 2,
            height: bbox.height + HOTSPOT_PAD * 2,
            milestone: m,
        })

        // Keep a11y on the SVG element itself for assistive-tech traversal.
        el.setAttribute('tabindex', '0')
        el.setAttribute('role', 'button')
        el.setAttribute('aria-label', `${m.label}, ${m.description}`)
    })

    annotationHotspots.value = next
}

// Defer to the next frame so ApexCharts has actually inserted the annotation
// nodes into the DOM (events.mounted fires before annotation insertion in
// some versions).
function scheduleHotspotRecompute(): void {
    requestAnimationFrame(() => { recomputeHotspots() })
}

function showHotspot(hot: AnnotationHotspot): void {
    const left = hot.left + hot.width / 2
    const placement: 'below' | 'above' = hot.top > 160 ? 'above' : 'below'

    const top = placement === 'above'
        ? hot.top - 4
        : hot.top + hot.height + 4

    tooltipPos.value = { left, top, placement }
    hoveredMilestone.value = hot.milestone
}

function hideHotspot(): void {
    hoveredMilestone.value = null
}

// Click on a hotspot: anchor both the tooltip and the deep-dive section for
// that vertical's category. stopPropagation so the document-level click
// handler does not immediately dismiss the tooltip we just opened.
function selectHotspot(hot: AnnotationHotspot, evt?: Event): void {
    if (evt) evt.stopPropagation()
    showHotspot(hot)
    selectedCategory.value = hot.milestone.category
}

// Persistent tooltip behaviour: a vertical's tooltip stays visible until
// either another vertical is hovered/focused (replacing the showing one) or
// the user clicks anywhere on the document. The deep-dive section is pinned
// across document clicks, only selecting a different vertical changes it.
function onDocumentClick(_evt: MouseEvent): void {
    if (hoveredMilestone.value) hideHotspot()
}

function formatTooltipDate(iso: string): string {
    const d = new Date(iso)
    if (Number.isNaN(d.getTime())) return iso

    return d.toLocaleDateString('en-GB', { year: 'numeric', month: 'short', day: 'numeric' })
}

function onWindowResize(): void {
    scheduleHotspotRecompute()
}

onMounted(() => {
    window.addEventListener('resize', onWindowResize)
    document.addEventListener('click', onDocumentClick)
})

onBeforeUnmount(() => {
    window.removeEventListener('resize', onWindowResize)
    document.removeEventListener('click', onDocumentClick)
})

const series = computed(() => [{
    name: 'Cumulative CVE records',
    data: cveCumulative.map(p => [new Date(p.date).getTime(), p.cumulative]),
}])

const chartOptions = computed<ApexOptions>(() => ({
    chart: {
        type: 'area',
        toolbar: { show: false },
        zoom: { enabled: false },
        fontFamily: 'inherit',
        foreColor: axisTextColour(),
        events: {
            // Recompute hotspot positions after every (re)render. ApexCharts
            // rewrites the annotation DOM on resize and reactive option
            // changes; the overlay positions need to track them.
            mounted: () => { scheduleHotspotRecompute() },
            updated: () => { scheduleHotspotRecompute() },
        },
    },
    stroke: { curve: 'straight', width: 2 },
    fill: {
        type: 'gradient',
        gradient: { shadeIntensity: 0.6, opacityFrom: 0.35, opacityTo: 0.05, stops: [0, 100] },
    },
    colors: [categoryColour(`count`)],
    dataLabels: { enabled: false },
    markers: { size: 4, strokeColors: resolveToken(`--vx-white`), strokeWidth: 2, hover: { sizeOffset: 2 } },
    xaxis: {
        type: 'datetime',
        labels: { datetimeUTC: true, format: 'yyyy', style: { fontSize: '11px' } },
        axisTicks: { show: false },
        axisBorder: { show: false },
    },
    yaxis: {
        title: { text: 'Cumulative CVE records', style: { fontSize: '11px', fontWeight: 600 } },
        labels: {
            formatter: (v: number) => v >= 1000 ? `${Math.round(v / 1000)}K` : String(v),
            style: { fontSize: '11px' },
        },
    },
    grid: { strokeDashArray: 4, borderColor: gridlineColour() },
    tooltip: {
        x: { format: 'MMM yyyy' },
        y: { formatter: (v: number) => `${v.toLocaleString()} records` },
        custom: ({ dataPointIndex }: { dataPointIndex: number }): string => {
            const p = cveCumulative[dataPointIndex]
            if (!p) return ''
            const date = new Date(p.date).toLocaleDateString('en-GB', { year: 'numeric', month: 'short' })
            const approx = p.approximate ? ' <span style="opacity:0.7">(approx.)</span>' : ''
            const label = p.label ? `<div style="font-size:11px;opacity:0.75;margin-top:2px">${p.label}</div>` : ''

            return `<div style="padding:8px 12px;font-family:inherit;">
                <div style="font-weight:600">${date}${approx}</div>
                <div style="color:${resolveToken(`--vx-ink`)};font-weight:600;margin-top:2px">${p.cumulative.toLocaleString()} records</div>
                ${label}
            </div>`
        },
    },
    annotations: {
        // Alternate each label's vertical offset so adjacent annotations in the
        // dense 2024-2026 cluster don't render their pills on top of each other.
        xaxis: cveMilestones.map((m, i) => ({
            x: new Date(m.date).getTime(),
            strokeDashArray: 3,
            borderColor: categoryColour(m.category),
            opacity: 0.55,
            label: {
                text: m.label,
                borderColor: categoryColour(m.category),
                borderWidth: 1,
                offsetY: i % 2 === 0 ? 0 : 28,
                style: {
                    background: categoryColour(m.category),
                    color: categoryInk(m.category) === `var(--vx-cream)` ? resolveToken(`--vx-cream`) : resolveToken(`--vx-ink`),
                    fontSize: '10px',
                    fontWeight: 600,
                    padding: { left: 6, right: 6, top: 3, bottom: 3 },
                },
            },
        })),
    },
}))

// Inline CSV pattern, mirrors src/pages/articles/vendor-disclosure-trends.vue.
function csvCell(value: string | number | boolean | undefined | null): string {
    const s = value === undefined || value === null ? '' : String(value)
    if (/[",\r\n]/.test(s)) {
        return `"${s.replace(/"/g, '""')}"`
    }

    return s
}

function buildCsv(): string {
    const header = ['date', 'category', 'cumulative', 'label', 'description', 'approximate', 'source'].join(',')
    const lines: string[] = [header]

    type Row = {
        date: string; category: string; cumulative: number | ''; label: string; description: string; approximate: string; source: string
    }
    const rows: Row[] = []
    for (const p of cveCumulative) {
        rows.push({
            date: p.date,
            category: 'count',
            cumulative: p.cumulative,
            label: p.label ?? '',
            description: '',
            approximate: p.approximate ? 'true' : '',
            source: '',
        })
    }
    for (const m of cveMilestones) {
        rows.push({
            date: m.date,
            category: m.category,
            cumulative: '',
            label: m.label,
            description: m.description,
            approximate: '',
            source: m.source ?? '',
        })
    }
    rows.sort((a, b) => a.date.localeCompare(b.date))
    for (const r of rows) {
        lines.push([r.date, r.category, r.cumulative, r.label, r.description, r.approximate, r.source].map(csvCell).join(','))
    }

    return lines.join('\r\n')
}

function downloadCsv(): void {
    const csv = buildCsv()
    const stamp = new Date().toISOString().slice(0, 10)
    const filename = `vulnetix-cve-timeline-${stamp}.csv`
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')

    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
    ga4.trackInteraction('csv_downloaded', 'engagement', 'article_just_patch')
}

function go(path: string): void {
    router.push(path)
}

// NVD deep-dive: per-metric metadata. The order here drives the legend, the
// stat-card grid order, and the stack order in the bar charts. Twelve metrics are
// more than the palette has hues, so each metric takes its trend panel's hue (below)
// at a step of opacity: members of one panel read as one family, and the legend
// names every series.
const NVD_PANEL_TOKENS = {
    nofix: `--vx-coral`,
    noversions: `--vx-sand-amber`,
    onlyaffected: `--vx-mint-strong`,
    cvss: `--vx-ink`,
    nevercarried: `--vx-gray-500`,
} as const satisfies Record<string, ChartToken>

const NVD_SHADE_ALPHAS = [1, 0.75, 0.55, 0.4, 0.28]

const nvdShade = (panel: keyof typeof NVD_PANEL_TOKENS, step: number): string =>
    withAlpha(resolveToken(NVD_PANEL_TOKENS[panel]), NVD_SHADE_ALPHAS[step] ?? 1)

interface NvdMetricMeta {
    key: keyof NvdBucket
    label: string
    color: string
}

const NVD_METRICS: NvdMetricMeta[] = [
    { key: 'missingCvss', label: 'No CVSS (vendors will ignore these)', color: nvdShade(`cvss`, 0) },
    { key: 'missingCpe', label: 'No CPE (scanners cannot match them)', color: nvdShade(`nofix`, 2) },
    { key: 'missingCisaAdp', label: 'No CISA ADP enrichment', color: nvdShade(`nevercarried`, 0) },
    { key: 'onlyAffectedVersions', label: 'No fixed versions', color: nvdShade(`onlyaffected`, 0) },
    { key: 'noAffectedVersions', label: 'No affected versions (remain affected after patching)', color: nvdShade(`noversions`, 0) },
    { key: 'noPackageName', label: 'No Package Name (for software)', color: nvdShade(`nevercarried`, 1) },
    { key: 'noProgramTarget', label: 'No Program target (for vendor products)', color: nvdShade(`nevercarried`, 2) },
    { key: 'noRepo', label: 'No repository', color: nvdShade(`nevercarried`, 3) },
    { key: 'noPlatforms', label: 'No platform ecosystem', color: nvdShade(`nevercarried`, 4) },
    { key: 'noRemediation', label: 'No remediation advice or workarounds', color: nvdShade(`nofix`, 0) },
    { key: 'noFixVersion', label: 'No fix version (no version boundary to patch toward)', color: nvdShade(`nofix`, 1) },
    { key: 'cannotMatch', label: 'Cannot match (no CPE and no package name)', color: nvdShade(`nofix`, 3) },
]

// The five curated trend panels below the bar charts. Each panel groups one or
// more NVD_METRICS keys with its own editorial analysis section: clicking a
// panel reveals that section's prose and hides the others (1:1 click-to-reveal).
// The first entry, 'nofix', is the highlight, rendered large; the other four
// fill the trend grid. metricKeys is an array so every metric in the group
// gets its own trend line; per-line colour and name come from NVD_METRICS.
interface NvdPanelMeta {
    id: string
    label: string
    metricKeys: (keyof NvdBucket)[]
    color: string
}

const NVD_PANELS: NvdPanelMeta[] = [
    { id: 'nofix', label: 'No Fix', metricKeys: ['noRemediation', 'noFixVersion', 'missingCpe', 'cannotMatch'], color: nvdShade(`nofix`, 0) },
    { id: 'noversions', label: 'No version data', metricKeys: ['noAffectedVersions'], color: nvdShade(`noversions`, 0) },
    { id: 'onlyaffected', label: 'Only affected, never fixed', metricKeys: ['onlyAffectedVersions'], color: nvdShade(`onlyaffected`, 0) },
    { id: 'cvss', label: 'CVSS held', metricKeys: ['missingCvss'], color: nvdShade(`cvss`, 0) },
    { id: 'nevercarried', label: 'No repo, package, platform, program-target or ADP data', metricKeys: ['missingCisaAdp', 'noPackageName', 'noProgramTarget', 'noRepo', 'noPlatforms'], color: nvdShade(`nevercarried`, 0) },
]

// The editorial analysis prose below the trend grid was written against the
// data as it stood on this date. The nvd-deepdive processor refreshes daily,
// so the time-series keep extending; everything from this marker onward moves
// AFTER the analysis was written. A future reader can check the analysis's
// predictions against the post-marker curve. Deliberately hand-set and frozen
//, it does not read from the live payload's generatedAt.
const NVD_ASSESSMENT_DATE = '20 May 2026'
const NVD_ASSESSMENT_MONTH = '2026-05'

// Counts vs. percentage-of-total toggle, shared by every NVD chart. The
// VBtnToggle binds the string mode; nvdAsPercent is the derived boolean that
// every chart's series and options read.
const nvdViewMode = ref<'counts' | 'percent'>('counts')
const nvdAsPercent = computed(() => nvdViewMode.value === 'percent')

// Click-to-reveal: the panel id whose analysis section is shown. null = none.
const nvdSelectedPanel = ref<string | null>(null)

function nvdSelectPanel(id: string): void {
    nvdSelectedPanel.value = nvdSelectedPanel.value === id ? null : id
}

// The deep-dive payload cannot be trusted field-by-field: the vdb-api may
// serve a stale/partial cached payload that predates newer metric keys, so
// any field may be missing, null, or non-numeric. safeNum coerces a raw
// value to a finite number (0 otherwise); nvdNum reads a bucket key through
// that guard. Every numeric field consumed from the payload routes through
// one of these so a malformed field degrades to 0 rather than NaN/Infinity.
function safeNum(v: unknown): number {
    return typeof v === 'number' && Number.isFinite(v) ? v : 0
}

function nvdNum(bucket: NvdBucket | null | undefined, key: keyof NvdBucket): number {
    return safeNum(bucket?.[key])
}

// One bucket's value for a metric, an absolute count, or a percentage of
// that bucket's total records when the nvdAsPercent toggle is on.
function nvdMetricVal(p: NvdBucket, key: keyof NvdBucket): number {
    const raw = nvdNum(p, key)
    if (!nvdAsPercent.value) return raw
    const total = nvdNum(p, 'totalRecords')

    return total ? Math.round((raw / total) * 1000) / 10 : 0
}

function fmtNvd(n: number): string {
    if (!Number.isFinite(n)) return '0'
    if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`
    if (n >= 1_000) return `${(n / 1_000).toFixed(1).replace(/\.0$/, '')}K`

    return String(n)
}

function nvdMonthLabel(period: string): string {
    const m = /^(\d{4})-(\d{2})$/.exec(period)
    if (!m) return period
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
    const idx = Math.max(0, Math.min(11, Number(m[2]) - 1))

    return `${months[idx]} ${m[1].slice(2)}`
}

const nvdYearly = computed<NvdBucket[]>(() => nvdData.value?.yearly ?? [])
const nvdMonthly = computed<NvdBucket[]>(() => nvdData.value?.monthly ?? [])

// Hero stat row, three headline numbers derived live from the deep-dive
// payload so they never drift from the daily-refreshed data. Each falls back
// to 'N/A' on error and renders a skeleton via heroStatsLoading while fetching.
const heroStatsLoading = computed(() => nvdLoading.value || !nvdData.value)

// Total published CVE records read from NVD's source, e.g. "333,074".
// A stale cached payload may omit totalRecords entirely; a genuinely-absent
// field must render 'N/A' (data unavailable), never a misleading "0". The raw
// payload value is checked with Number.isFinite BEFORE any coercion, so a
// field that is present and equal to 0 still renders normally.
const heroTotalRecords = computed(() => {
    if (nvdErrored.value || !nvdData.value) return 'N/A'
    const rawTotal = nvdData.value.allTime?.totalRecords
    if (!Number.isFinite(rawTotal)) return 'N/A'

    return safeNum(rawTotal).toLocaleString('en-US')
})

// Share of all records with no version boundary to patch toward, e.g. "~51%".
// A stale cached payload may omit noFixVersion entirely; coercing the absent
// numerator to 0 would render a misleading "~0%" that reads as a real zero
// measurement. Both source fields are checked with Number.isFinite on the raw
// payload value BEFORE coercion. An absent/non-finite numerator OR denominator
// degrades to 'N/A', while a denominator of zero still guards the division.
const heroNoVersionPct = computed(() => {
    if (nvdErrored.value || !nvdData.value) return 'N/A'
    const bucket = nvdData.value.allTime
    const rawNoFixVersion = bucket?.noFixVersion
    const rawTotalRecords = bucket?.totalRecords
    if (!Number.isFinite(rawNoFixVersion) || !Number.isFinite(rawTotalRecords)) return 'N/A'
    const noFixVersion = safeNum(rawNoFixVersion)
    const totalRecords = safeNum(rawTotalRecords)
    if (!totalRecords) return 'N/A'
    const pct = Math.round((noFixVersion / totalRecords) * 100)
    if (!Number.isFinite(pct)) return 'N/A'

    return `~${pct}%`
})

// Share of 2025-26 records carrying no CPE to match against, e.g. "~38%".
// A stale cached payload may carry no 2025/2026 yearly buckets, or buckets
// missing missingCpe/totalRecords; rather than summing absent fields as 0 and
// rendering a misleading "~0%", every required raw field is checked with
// Number.isFinite BEFORE coercion. No qualifying buckets, or any absent/
// non-finite required field, degrades to 'N/A'.
const heroNoCpePct = computed(() => {
    if (nvdErrored.value || !nvdData.value) return 'N/A'
    const recent = (nvdData.value.yearly ?? []).filter(b => b?.period === '2025' || b?.period === '2026')
    if (recent.length === 0) return 'N/A'

    const allFieldsPresent = recent.every(
        b => Number.isFinite(b?.missingCpe) && Number.isFinite(b?.totalRecords),
    )

    if (!allFieldsPresent) return 'N/A'
    const missing = recent.reduce((sum, b) => sum + safeNum(b?.missingCpe), 0)
    const total = recent.reduce((sum, b) => sum + safeNum(b?.totalRecords), 0)
    if (!total) return 'N/A'
    const pct = Math.round((missing / total) * 100)
    if (!Number.isFinite(pct)) return 'N/A'

    return `~${pct}%`
})

const nvdYearlySeries = computed(() =>
    NVD_METRICS.map(m => ({
        name: m.label,
        data: nvdYearly.value.map(p => nvdMetricVal(p, m.key)),
    })),
)

const nvdYearlyOptions = computed<ApexOptions>(() => {
    const pct = nvdAsPercent.value

    return {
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
        colors: NVD_METRICS.map(m => m.color),
        xaxis: {
            categories: nvdYearly.value.map(p => p.period || 'N/A'),
            labels: { style: { fontSize: '11px' } },
            axisTicks: { show: false },
        },
        yaxis: { labels: { formatter: (v: number) => (pct ? `${v}%` : fmtNvd(v)) } },
        legend: { position: 'top', horizontalAlign: 'center', offsetY: -4 },
        grid: { strokeDashArray: 4, borderColor: gridlineColour() },
        tooltip: { y: { formatter: (v: number) => (pct ? `${v.toFixed(1)}%` : v.toLocaleString()) } },
    }
})

const nvdMonthlySeries = computed(() =>
    NVD_METRICS.map(m => ({
        name: m.label,
        data: nvdMonthly.value.map(p => nvdMetricVal(p, m.key)),
    })),
)

const nvdMonthlyOptions = computed<ApexOptions>(() => {
    const pct = nvdAsPercent.value

    return {
        chart: {
            type: 'bar',
            stacked: true,
            toolbar: { show: false },
            fontFamily: 'inherit',
            foreColor: axisTextColour(),
        },
        plotOptions: { bar: { columnWidth: '70%', borderRadius: 2 } },
        dataLabels: { enabled: false },
        stroke: { width: 0 },
        colors: NVD_METRICS.map(m => m.color),
        xaxis: {
            categories: nvdMonthly.value.map(p => nvdMonthLabel(p.period || '')),
            labels: { style: { fontSize: '10px' }, rotate: -45, rotateAlways: false },
            axisTicks: { show: false },
        },
        yaxis: { labels: { formatter: (v: number) => (pct ? `${v}%` : fmtNvd(v)) } },
        legend: { position: 'top', horizontalAlign: 'center', offsetY: -4 },
        grid: { strokeDashArray: 4, borderColor: gridlineColour() },
        tooltip: { y: { formatter: (v: number) => (pct ? `${v.toFixed(1)}%` : v.toLocaleString()) } },
    }
})

// One mini-chart spec per panel for the curated trend grid. Each is an
// independent ApexCharts line chart over the monthly buckets, self-scaled on
// the y-axis so a low-count panel (CVSS held) and a high-count one (No repo,
// package...) are both legible. One line per metric in the panel's group,
// plus the total line; the total stays a neutral grey dashed line so it
// reads as context, not as another metric. A single dashed annotation marks
// the assessment month so a later reader can see what moved after the
// analysis was written.
function nvdMiniOptions(panel: NvdPanelMeta): ApexOptions {
    const pct = nvdAsPercent.value
    const cats = nvdMonthly.value.map(p => nvdMonthLabel(p.period || ''))
    const markerIdx = nvdMonthly.value.findIndex(p => p.period === NVD_ASSESSMENT_MONTH)

    const metricColors = panel.metricKeys.map(
        key => NVD_METRICS.find(m => m.key === key)?.color ?? panel.color,
    )

    const n = metricColors.length

    return {
        chart: {
            id: `nvd-mini-${panel.id}`,
            type: 'line',
            toolbar: { show: false },
            zoom: { enabled: false },
            fontFamily: 'inherit',
            foreColor: axisTextColour(),
        },

        // The metric lines are solid weight 2; the trailing total line is the
        // same weight but dashed so it stays visually distinct.
        stroke: {
            curve: 'smooth',
            width: 2,
            dashArray: [...Array(n).fill(0), 5],
        },
        colors: [...metricColors, resolveToken(`--vx-gray-500`)],
        dataLabels: { enabled: false },
        legend: { show: true, position: 'top', horizontalAlign: 'left', fontSize: '9px', offsetY: -4, itemMargin: { horizontal: 5, vertical: 1 }, markers: { size: 5 } },
        xaxis: {
            categories: cats,
            tickAmount: 4,
            axisTicks: { show: false },
            labels: { rotate: 0, hideOverlappingLabels: true, style: { fontSize: '9px' } },
        },
        yaxis: {
            tickAmount: 3,
            max: pct ? 100 : undefined,
            labels: {
                formatter: (v: number) => (pct ? `${Math.round(v)}%` : fmtNvd(v)),
                style: { fontSize: '9px' },
            },
        },
        grid: { strokeDashArray: 4, borderColor: gridlineColour(), padding: { left: 4, right: 4 } },
        tooltip: {
            shared: true,
            y: { formatter: (v: number) => (pct ? `${v.toFixed(1)}%` : v.toLocaleString()) },
        },
        annotations: markerIdx >= 0
            ? {
                xaxis: [{
                    x: cats[markerIdx],
                    strokeDashArray: 3,
                    borderColor: withAlpha(resolveToken(`--vx-ink`), 0.5),
                    label: {
                        text: 'assessed',
                        orientation: 'horizontal',
                        textAnchor: 'end',
                        position: 'top',
                        offsetX: -2,
                        style: { fontSize: `8px`, background: resolveToken(`--vx-ink`), color: resolveToken(`--vx-cream`) },
                    },
                }],
            }
            : {},
    }
}

// One spec per curated panel, drives the trend panels.
const nvdPanelCharts = computed(() =>
    NVD_PANELS.map(panel => ({
        meta: panel,

        // One line per metric in the panel's group (named and coloured from
        // NVD_METRICS), followed by the period's total as a dashed line, a
        // flat 100% when the percentage toggle is on. The gap between a metric
        // line and the total is context a bare count cannot give.
        series: [
            ...panel.metricKeys.map(key => ({
                name: NVD_METRICS.find(m => m.key === key)?.label ?? key,
                data: nvdMonthly.value.map(p => nvdMetricVal(p, key)),
            })),
            {
                name: nvdAsPercent.value ? 'NVD total (100%)' : 'Total NVD records',
                data: nvdMonthly.value.map(p => (nvdAsPercent.value ? 100 : nvdNum(p, 'totalRecords'))),
            },
        ],
        options: nvdMiniOptions(panel),
    })),
)

// The 'nofix' panel is the article's central metric, pulled out of the grid
// into its own highlighted block. nvdGridCharts is the other four.
const nvdHighlightChart = computed(() => nvdPanelCharts.value.find(t => t.meta.id === 'nofix'))
const nvdGridCharts = computed(() => nvdPanelCharts.value.filter(t => t.meta.id !== 'nofix'))

// CSV builder for the NVD deep-dive. Mirrors the inline csvCell/buildCsv
// pattern used by vendor-disclosure-trends and the chart-timeline download
// above. One row per (scope, period); columns are totalRecords + each metric.
function buildNvdCsv(payload: NvdDeepDiveResponse): string {
    const header = [
        'scope',
        'period',
        'totalRecords',
        ...NVD_METRICS.map(m => m.key),
    ].join(',')

    const lines: string[] = [header]

    const emit = (scope: string, period: string, b: NvdBucket): void => {
        lines.push([
            scope,
            period,
            nvdNum(b, 'totalRecords'),
            ...NVD_METRICS.map(m => nvdNum(b, m.key)),
        ].map(csvCell).join(','))
    }

    emit('allTime', '', payload.allTime)
    for (const b of payload.yearly) emit('yearly', b.period ?? '', b)
    for (const b of payload.monthly) emit('monthly', b.period ?? '', b)

    return lines.join('\r\n')
}

function downloadNvdCsv(): void {
    if (!nvdData.value) return
    const csv = buildNvdCsv(nvdData.value)
    const stamp = new Date().toISOString().slice(0, 10)
    const filename = `vulnetix-nvd-deep-dive-${stamp}.csv`
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')

    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
    ga4.trackInteraction('csv_downloaded', 'engagement', 'article_just_patch_nvd')
}

// Touch the types so unused-import lint stays happy if helpers are added later.
type _Untouched = CveCountPoint | CveMilestone
</script>

<template>
    <SeoPageLayout
        title="Just patch it"
        description="The decline of the CVE program, NVD obsolescence, the CISA ADP downgrade, and GCVE's federated takeover, visualised. Why 'just patch' is the security industry's alternator joke."
        keywords="CVE program, NVD, NIST, CISA, Vulnrichment, ADP, GCVE, CIRCL, CNA, patch availability, vulnerability disclosure, EO 14028, KEV, vulnerability database"
    >
        <MkHero
            eyebrow="Research"
            meta="Analysis written May 2026, data refreshed daily"
        >
            <template #title>
                "Just patch it", patch <em>what</em>, to what version?
            </template>
            <template #lede>
                <p class="mk-hero__lede">
                    We read all NIST NVD published CVE records. About half give no version
                    boundary to patch toward, and NVD never once uses the schema's explicit
                    fixed-version (`unaffected`) field. A patch then has to survive eight
                    layers of distros, registries, proxies and managed platforms before it
                    reaches you, the consumer of CVE itself. "Just patch" is advice for a
                    pipeline that no longer exists. It has never fit quite right has it?
                </p>
            </template>
        </MkHero>

        <section
            ref="sectionRef"
            class="mk-section prose-section"
            :class="{ 'animate-in': sectionVisible }"
            data-band="cream"
        >
            <div class="mk-wrap">
                <div class="art-stats mk-g3">
                    <div class="mk-card art-stat">
                        <span class="mk-card__ey">CVE records read from NVD's source</span>
                        <span class="mk-stat">
                            <span
                                v-if="heroStatsLoading"
                                class="art-stat__skeleton"
                            />
                            <template v-else>{{ heroTotalRecords }}</template>
                        </span>
                    </div>
                    <div class="mk-card art-stat">
                        <span class="mk-card__ey">Give no version boundary to patch toward</span>
                        <span class="mk-stat">
                            <span
                                v-if="heroStatsLoading"
                                class="art-stat__skeleton"
                            />
                            <template v-else>{{ heroNoVersionPct }}</template>
                        </span>
                    </div>
                    <div class="mk-card art-stat">
                        <span class="mk-card__ey">Of 2025&ndash;26 records carry no CPE to match</span>
                        <span class="mk-stat">
                            <span
                                v-if="heroStatsLoading"
                                class="art-stat__skeleton"
                            />
                            <template v-else>{{ heroNoCpePct }}</template>
                        </span>
                    </div>
                </div>
            </div>
            <div class="mk-wrap art-flow">
                <div class="section-eyebrow">
                    Myth
                </div>
                <h2 class="section-title">
                    "Just patch" is dogma and shows lack of expertise
                </h2>

                <p class="prose">
                    Most people who own a car know there is a thing called an alternator.
                    They know that sometimes it needs to be repaired or replaced. They have
                    heard the word in conversations about jump-starts, about flat batteries,
                    about that one time their phone wouldn't charge in the cigarette lighter
                    port. They could not, however, tell you the first thing about how the
                    alternator actually makes that phone charger work because the
                    relationship is real, but the mechanism is invisible to them. They are
                    not an auto-electrician, they are a "car guy." They are a person with a car.
                </p>

                <p class="prose">
                    A great deal of the security industry talks about patches the way that
                    person talks about alternators. They know patches exist. They know that
                    patches sometimes fix vulnerabilities. They know "just patch" sounds
                    firm and grown-up at a board meeting. They could not, however, tell you
                    that "a patch" is usually a single commit in a maintainer's repository;
                    that the commit may be months from a tagged release; that the release
                    may be quarters from your distro's backport branch; that the distro is
                    upstream of your cloud vendor's rebadged OS; and that even your base
                    container image rebuilds on a cadence the consumer cannot trigger. They
                    are not a vulnerability-management expert. They are a person with an
                    opinion about how teams should do patching from a project-management
                    perspective (which they call vulnerability management).
                </p>

                <p class="prose">
                    This article is the first of several. It will end at the place most
                    "just patch" advice begins: with the unspoken assumption that the patch
                    in question is actually available to you. To get there honestly, we
                    have to walk through what has happened to the disclosure pipeline that
                    "just patch" assumes is healthy. Spoiler: it is not.
                </p>

                <p class="prose">
                    What follows is a single chart. It is the spine of this whole post;
                    the rest of the page hangs off it. It plots cumulative CVE records from
                    1999 to today, overlaid with the governance and enrichment events that
                    quietly rewrote what "a CVE" actually is. The CSV is one click away,
                    top-right of the chart, for anyone who wants to read along in a
                    spreadsheet.
                </p>

                <div class="section-eyebrow">
                    The data behind a quiet collapse
                </div>
                <!-- The graph: cumulative CVE growth with milestone annotations -->
                <div
                    ref="chartRef"
                    class="chart-block"
                    :class="{ 'animate-in': chartVisible }"
                >
                    <VCard
                        ref="chartHostRef"
                        variant="outlined"
                        class="chart-card"
                    >
                        <VBtn
                            icon="mdi-download"
                            size="small"
                            variant="text"
                            class="chart-csv-btn"
                            title="Download timeline CSV"
                            aria-label="Download CVE timeline as CSV"
                            @click="downloadCsv"
                        />
                        <div class="chart-card__inner">
                            <VueApexCharts
                                type="area"
                                :height="420"
                                :series="series"
                                :options="chartOptions"
                            />
                        </div>
                        <div
                            v-for="(hot, i) in annotationHotspots"
                            :key="`hot-${i}`"
                            class="annotation-hotspot"
                            role="button"
                            tabindex="0"
                            :aria-label="`${hot.milestone.label}, ${hot.milestone.description}`"
                            :style="{
                                left: `${hot.left}px`,
                                top: `${hot.top}px`,
                                width: `${hot.width}px`,
                                height: `${hot.height}px`,
                            }"
                            @mouseenter="showHotspot(hot)"
                            @focus="showHotspot(hot)"
                            @click="selectHotspot(hot, $event)"
                            @keydown.enter="selectHotspot(hot, $event)"
                            @keydown.space.prevent="selectHotspot(hot, $event)"
                        />
                        <Transition name="annotation-tooltip">
                            <div
                                v-if="hoveredMilestone"
                                class="annotation-tooltip"
                                :class="`annotation-tooltip--${tooltipPos.placement}`"
                                :style="{ left: `${tooltipPos.left}px`, top: `${tooltipPos.top}px` }"
                                role="tooltip"
                            >
                                <div
                                    class="annotation-tooltip__head"
                                    :style="{ background: categoryFill(hoveredMilestone.category), color: categoryInk(hoveredMilestone.category) }"
                                >
                                    <span class="annotation-tooltip__category">
                                        {{ CATEGORY_META[hoveredMilestone.category].label }}
                                    </span>
                                    <span class="annotation-tooltip__date">
                                        {{ formatTooltipDate(hoveredMilestone.date) }}
                                    </span>
                                </div>
                                <div class="annotation-tooltip__body">
                                    <div class="annotation-tooltip__label">
                                        {{ hoveredMilestone.label }}
                                    </div>
                                    <div class="annotation-tooltip__desc">
                                        {{ hoveredMilestone.description }}
                                    </div>
                                    <a
                                        v-if="hoveredMilestone.source"
                                        class="annotation-tooltip__source"
                                        :href="hoveredMilestone.source"
                                        target="_blank"
                                        rel="noopener noreferrer"
                                    >
                                        Source
                                        <VIcon size="12">
                                            mdi-open-in-new
                                        </VIcon>
                                    </a>
                                </div>
                            </div>
                        </Transition>
                    </VCard>
                    <div class="chart-legend">
                        <span
                            v-for="cat in legendCategories"
                            :key="cat"
                            class="chart-legend__item"
                        >
                            <span
                                class="chart-legend__swatch"
                                :style="{ background: categoryFill(cat) }"
                            />
                            {{ CATEGORY_META[cat].label }}
                        </span>
                    </div>
                    <p class="chart-caption">
                        Cumulative CVE records 1999, May 2026. Vertical markers are
                        governance and enrichment shocks; click the download icon
                        top-right for the underlying CSV.
                    </p>
                </div>

                <h3 class="subsection-title">
                    From 1999 to a quarter-million records
                </h3>

                <p class="prose">
                    The CVE List went public in <strong>September 1999</strong> with
                    321 records, the output of a single MITRE paper presented at a Purdue
                    workshop earlier that year. For its first decade-and-change CVE grew
                    slowly: somewhere around <strong>2012</strong> it quietly crossed
                    50,000 cumulative records, an event nobody at the CVE Program
                    commemorated because the program was still small and the milestone was
                    just an arithmetic outcome.
                </p>

                <p class="prose">
                    In <strong>April 2018</strong> CVE crossed 100,000 records, and that
                    one the program <em>did</em> mark, a Medium post titled "CVE list
                    surpasses 100,000 records." It took another five years, to the month,
                    to hit the next round number: on <strong>25 April 2023</strong> the
                    list passed 200,895 records. By <strong>year-end 2025</strong> the
                    count stood at <strong>308,920</strong>, with 48,185 new CVEs published
                    in 2025 alone, a 20.6% jump year-over-year, and a record. By the time
                    you read this, the cumulative number is somewhere around 322,000.
                </p>

                <p class="prose">
                    The growth curve does not lie. CVE identifier issuance is at an
                    all-time high. What has actually declined is not the volume of CVEs.
                    It is everything that surrounded the CVE record, the enrichment,
                    the analysis, the central authority that everyone tacitly assumed
                    would keep up. That collapse is what the rest of the chart is for.
                </p>

                <p class="prose">
                    There is also another catalogue, one the chart above does not show
                    because it is curated entirely outside the CVE program.
                    <strong>GHSA</strong>, GitHub's Security Advisory database, has
                    quietly outpaced CVE on year-over-year and month-over-month issuance
                    for the last several years. A GHSA gets assigned when a maintainer
                    files a vulnerability through GitHub's UI; it is attached to the
                    specific ecosystem (npm, Go, PyPI, Maven, NuGet, RubyGems,
                    Composer) where the affected package actually lives; and it surfaces
                    in dependency graphs that consumers already consult. The CVE alias
                    on a GHSA is opt-in and increasingly skipped. A defender whose
                    tooling reads only CVE feeds is, in 2026, watching the smaller and
                    slower of the two main public catalogues, and almost no one in
                    security leadership has noticed. The
                    <a
                        href="/articles/vendor-disclosure-trends"
                        @click.prevent="go('/articles/vendor-disclosure-trends')"
                    >vendor disclosure trends</a>
                    article on this site quantifies the gap month-by-month.
                </p>

                <div
                    v-if="!selectedCategory"
                    class="category-prompt"
                >
                    <VIcon
                        size="18"
                        class="category-prompt__icon"
                    >
                        mdi-cursor-default-click-outline
                    </VIcon>
                    <span>
                        Pick a coloured marker on the chart above to read the story of
                        that event. Each colour matches a thread below.
                    </span>
                </div>

                <div
                    v-if="selectedCategory === 'nvd'"
                    class="category-panel category-panel--nvd"
                >
                    <div class="category-panel__chip">
                        {{ CATEGORY_META.nvd.label }}
                    </div>
                    <h3 class="subsection-title">
                        NVD goes dark
                    </h3>

                    <p class="prose">
                        On <strong>12 February 2024</strong> the U.S. National Vulnerability
                        Database stopped enriching new CVEs. There was no press release. There
                        was no maintenance window. NIST simply slowed the pipeline, and the
                        world found out by watching the dashboards lag. Between February and
                        May 2024, <strong>93.4%</strong> of newly published CVEs received no
                        NVD analysis, including 82% of those with public proof-of-concept
                        exploit code already in the wild.
                    </p>

                    <p class="prose">
                        NIST's stated cause was a "change in interagency support" colliding
                        with a surge in submission volume against a flat 21-person team. The
                        backlog never recovered. By 2025 the share of CVEs receiving full NVD
                        analysis fell to <strong>28%</strong>, even though NIST enriched more
                        CVEs that year than it ever had. Then, on
                        <strong>15 April 2026</strong>, NIST formally narrowed its mandate:
                        from that date forward, only CVEs in
                        <a
                            href="https://www.cisa.gov/known-exploited-vulnerabilities-catalog"
                            target="_blank"
                            rel="noopener noreferrer"
                        >CISA KEV</a>,
                        federal-government software inventories, or
                        <a
                            href="https://www.whitehouse.gov/briefing-room/presidential-actions/2021/05/12/executive-order-on-improving-the-nations-cybersecurity/"
                            target="_blank"
                            rel="noopener noreferrer"
                        >EO 14028</a>
                        critical-software categories would receive full enrichment.
                        Roughly 29,000 backlogged CVEs were reclassified as "Not Scheduled."
                        That is the official term for "we are not going to do this."
                    </p>

                    <p class="prose">
                        For anyone whose entire detection or prioritisation pipeline reads
                        <code>cveDetails.json</code> and trusts that the
                        <code>cvssMetricV31</code> field is populated, those numbers are an
                        ongoing apocalypse. For anyone who built their tooling around the
                        assumption that NVD is the source of truth, the source of truth no
                        longer exists for 80% of the catalogue.
                    </p>

                    <p class="prose">
                        And the 80% is the lookback. Going forward, the same policy means
                        roughly <strong>100% of newly-disclosed CVEs</strong> that don't pass
                        the US KEV / federal-software / EO 14028 test will arrive as
                        text-only advisories, no CVSS, no CPE mapping, no CWE
                        classification, no enrichment at all. The criteria are American by
                        design. They encode US-government threat models. They do not encode
                        the threat model of any other nation, any financial regulator, any
                        health-system operator, any rail or energy or aviation safety
                        authority, or any private-sector risk-management programme that
                        happens to operate outside US federal procurement. If "critical to
                        the United States federal government" is not the same as "critical
                        to you", and for the overwhelming majority of the world's defenders
                        it is not, then the US vulnerability data is, by its own published
                        policy, no longer the right primary source.
                    </p>

                    <p class="prose">
                        The alternatives exist and are improving fast. ENISA's European
                        catalogue and its KEV equivalent apply EU-side risk weighting and
                        cover advisories the US lens does not.
                        <a
                            href="/articles/vulnetix-kev"
                            @click.prevent="go('/articles/vulnetix-kev')"
                        >Vulnesis KEV</a>
                        tracks the exploited vulnerabilities that the authority lists
                        haven't reached yet. GCVE federates 25+ public advisory sources
                        without privileging any single government's lens. Independent
                        aggregators, the Vulnesis VDB among them, go further: concrete
                        remedies, safe-harbour advisories for packages whose upstream
                        maintainers have abandoned them, and exploitation intelligence with
                        enough context to tell a CVE-with-a-public-PoC apart from a
                        CVE-under-active-mass-exploitation. Pick one. Pick three. The
                        assumption that NVD remained a disinterested global authority of
                        last resort is, as of 2026, an assumption a person with an opinion
                        would make.
                    </p>
                </div>

                <div
                    v-if="selectedCategory === 'cisa'"
                    class="category-panel category-panel--cisa"
                >
                    <div class="category-panel__chip">
                        {{ CATEGORY_META.cisa.label }}
                    </div>
                    <h3 class="subsection-title">
                        CISA's Vulnrichment was a stopgap, then a downgrade
                    </h3>

                    <p class="prose">
                        CISA's answer landed on <strong>10 May 2024</strong>:
                        <strong>Vulnrichment</strong>, an Authorized Data Publisher (ADP)
                        container that would attach SSVC decision points, CVSS scores, and CWE
                        classifications to higher-risk CVEs. ADP was the federation move
                        everyone had been waiting for, instead of a single bottlenecked NVD,
                        multiple authorised publishers could enrich a record in parallel and
                        consumers could compose what they needed from the resulting JSON.
                    </p>

                    <p class="prose">
                        Then came the unwind. On <strong>10 December 2024</strong>, CISA quietly
                        stopped adding CPE identifiers to its enriched dataset, pushing the
                        most tedious, most error-prone, most consumer-load-bearing piece of
                        enrichment back onto the CNAs themselves. By August 2025 roughly 80%
                        of CNAs were self-enriching, but with <em>no</em> standardised
                        guidance on what a "good" ADP record actually looks like, and no
                        clear signal to consumers about what to expect from the resulting
                        data. The FY2026 CISA budget proposal then cut the agency by $707M
                        and shed nearly a thousand staff. The Vulnrichment repo is still
                        active. That is not the same thing as being a functioning backstop.
                    </p>

                    <p class="prose">
                        The result is not a "shut down" of CISA ADP, which is what the
                        headlines occasionally say. The result is something more pernicious:
                        an enrichment layer that <em>looks</em> like it's still working,
                        because the repo is still there and CNAs are still publishing into
                        it, but whose actual content is now wildly uneven across publishers,
                        because there is no editor.
                    </p>
                </div>

                <div
                    v-if="selectedCategory === 'kev'"
                    class="category-panel category-panel--kev"
                >
                    <div class="category-panel__chip">
                        {{ CATEGORY_META.kev.label }}
                    </div>
                    <h3 class="subsection-title">
                        The KEV catalogue is slowing down
                    </h3>

                    <p class="prose">
                        CISA's Known Exploited Vulnerabilities catalogue, launched under
                        Binding Operational Directive 22-01 in <strong>November
                            2021</strong>, did something no CVSS score could: it asserted,
                        with the U.S. government's name behind it, that a vulnerability was
                        being exploited <em>right now</em>. It crossed
                        <strong>1,000 entries within two years</strong> and became the
                        prioritisation signal the whole industry leaned on. "Patch KEV
                        first" is the one piece of "just patch" advice that was actually
                        sound, because it was backed by evidence rather than by a number.
                    </p>

                    <p class="prose">
                        Then the curation slowed. Through 2025, CISA shed roughly a
                        <strong>third of its workforce</strong> to layoffs, buyouts and
                        resignations. A KEV entry is not automatic; it is a judgement a
                        person makes after reviewing exploitation evidence, and there are
                        now fewer people to make it. The catalogue did not stop. It got
                        slower, and an exploitation catalogue that lags the exploitation it
                        describes is a catalogue with a widening blind spot at its leading
                        edge.
                    </p>

                    <p class="prose">
                        That blind spot is the gap
                        <a
                            href="/articles/vulnetix-kev"
                            @click.prevent="go('/articles/vulnetix-kev')"
                        >Vulnesis KEV</a>
                        exists to fill, not to replace CISA's list, but to carry the
                        exploitation evidence in the interval before an authority list
                        ratifies it. The last section of this article returns to it.
                    </p>
                </div>

                <div
                    v-if="selectedCategory === 'epss'"
                    class="category-panel category-panel--epss"
                >
                    <div class="category-panel__chip">
                        {{ CATEGORY_META.epss.label }}
                    </div>
                    <h3 class="subsection-title">
                        EPSS: scoring exploitation, not severity
                    </h3>

                    <p class="prose">
                        EPSS, the Exploit Prediction Scoring System run by FIRST.org,
                        answers a different question from CVSS. CVSS asks how bad the defect
                        is <em>if</em> exploited. EPSS asks how likely it is to be exploited
                        <em>at all</em>, within the next 30 days, expressed as a
                        probability. Version 3, in <strong>March 2023</strong>, was the
                        first accurate enough to prioritise on; version 4, in
                        <strong>March 2025</strong>, retrained on real-world exploitation
                        telemetry across tens of thousands of vulnerabilities a month.
                    </p>

                    <p class="prose">
                        EPSS matters to this article because it is the counterweight to the
                        catalogue's collapse. The NVD deep-dive below shows CVSS survived
                        where applicability data did not, but CVSS alone over-prioritises:
                        most high-CVSS CVEs are never exploited. EPSS, paired with the
                        exploitation evidence and KEV signals an independent aggregator
                        collects, is how a defender separates the CVE that merely
                        <em>could</em> be used from the one that <em>is</em> being used. It
                        is a probability, not an authority, which, in 2026, is increasingly
                        the more trustworthy thing to be.
                    </p>
                </div>

                <div
                    v-if="selectedCategory === 'governance'"
                    class="category-panel category-panel--governance"
                >
                    <div class="category-panel__chip">
                        {{ CATEGORY_META.governance.label }}
                    </div>
                    <h3 class="subsection-title">
                        April 2025: the week the program changed
                    </h3>

                    <p class="prose">
                        Two consecutive days in April 2025 rewrote the governance of the CVE
                        program. On <strong>15 April</strong>, MITRE notified the CVE Board
                        that the U.S. government would not renew its contract, funding was
                        set to expire the following day. For about 24 hours the public
                        assumption was that the CVE program itself might go dark.
                    </p>

                    <p class="prose">
                        On <strong>16 April</strong>, three things happened in parallel.
                        CISA executed an 11-month $57.8M contract extension, pushing the
                        cliff to <strong>16 March 2026</strong>. A coalition of CVE Board
                        members announced the <strong>CVE Foundation</strong>, a non-profit
                        successor whose explicit goal is to remove the single-government
                        dependency that had just nearly destroyed the program. And, the same
                        day, Luxembourg's CIRCL announced <strong>GCVE</strong>: a
                        decentralised, federated, EU-led alternative.
                    </p>

                    <p class="prose">
                        Same-day timing of three independent moves of that scale is not a
                        coincidence. It is a signal. The signal is that no single steward of
                        the world's vulnerability namespace is trusted any more, and that
                        the people who would know are quietly building parallel structures
                        against the day the next funding cliff is not caught in time.
                    </p>
                </div>

                <div
                    v-if="selectedCategory === 'gcve'"
                    class="category-panel category-panel--gcve"
                >
                    <div class="category-panel__chip">
                        {{ CATEGORY_META.gcve.label }}
                    </div>
                    <h3 class="subsection-title">
                        GCVE supersedes CVE
                    </h3>

                    <p class="prose">
                        Of those three April-16 moves, GCVE is the one most worth your time.
                        Architecturally, GCVE is a federation of
                        <strong>GNAs</strong>, Global Numbering Authorities. CIRCL is GNA 1.
                        And in the GCVE FAQ, on the GCVE side of the conversation, the
                        existing CVE program is positioned as a reserved
                        <strong>GNA 0</strong>: every legacy <code>CVE-YYYY-NNNN</code>
                        identifier is mechanically the same as <code>GCVE-0-YYYY-NNNN</code>.
                        That is a soft takeover. CVE keeps its name and its namespace; GCVE
                        absorbs the namespace into a federated model where MITRE is one
                        participant rather than the centre.
                    </p>

                    <p class="prose">
                        Read that as GCVE's framing, not CVE.org's: the CVE program has not
                        announced itself a GNA. But the framing is increasingly tenable. On
                        <strong>7 January 2026</strong>, <code>db.gcve.eu</code> went live:
                        an open advisory database aggregating 25+ public sources (CVE, GHSA,
                        PYSEC, GO, RUSTSEC, OSV, distro feeds) into one namespace and one
                        query surface. In February 2026, Vulnerability-Lookup 4.0 added
                        federated retrieval against the GCVE network. The infrastructure is
                        here; the question is no longer whether the federated model wins,
                        but how long the legacy model takes to admit it.
                    </p>
                </div>

                <p class="prose">
                    So this is where the data half of this post ends. The CVE List is
                    bigger than ever. NVD covers a shrinking minority of it. CISA's
                    Vulnrichment was a brief stopgap before becoming a quiet downgrade.
                    And the namespace itself is being absorbed into a federation that
                    CVE.org did not author. None of that has anything to do with whether
                    a patch actually exists for the CVE you've been told to apply. That
                    mismatch is what comes next, layers of propagation between
                    a maintainer's commit and your developer being told to "just patch".
                </p>
            </div>
        </section>

        <section
            ref="nvdSectionRef"
            class="mk-section prose-section mk-section--flush-top"
            :class="{ 'animate-in': nvdSectionVisible }"
            data-band="cream"
        >
            <div class="mk-wrap art-flow">
                <div class="section-eyebrow">
                    NVD enrichment, what's actually missing
                </div>
                <h2 class="section-title">
                    The NVD deep-dive
                </h2>

                <p class="prose">
                    The previous section told the governance story. This section counts.
                    Every bar below is a count of <strong>published CVE records, as the
                        NVD source ingested them</strong>, that are missing the field
                    the bar names. The data updates daily; the aggregation is all-time,
                    yearly, and monthly back through the NVD-darkness era.
                </p>

                <p class="prose">
                    Each "missing" category is asserted, in plain English, by the
                    surrounding article. The chart is what each assertion looks like
                    against the actual record set. None of these counts is an opinion.
                    They are predicates against the CVE 5.1.1 schema, executed against
                    the NVD-sourced copy of each published CVE, as Vulnesis has
                    ingested it.
                </p>

                <p class="nvd-assessment-note">
                    <strong>Live data, dated analysis.</strong> The cards and charts
                    here are regenerated every day by the Vulnesis VDB pipeline, the
                    counts are current. The written assessment further down, the
                    trend reading and the editorial analysis, was fixed on
                    <strong>{{ NVD_ASSESSMENT_DATE }}</strong>. The small-multiples
                    grid marks that month with a dashed line; anything from the marker
                    onward accumulated afterwards, so a later reader can check the
                    analysis against what the curves actually did.
                </p>

                <div class="nvd-chart-toggle">
                    <span class="nvd-chart-toggle__label">
                        Show every chart as
                    </span>
                    <VBtnToggle
                        v-model="nvdViewMode"
                        mandatory
                        density="comfortable"
                        variant="outlined"
                        divided
                        color="primary"
                    >
                        <VBtn
                            value="counts"
                            size="small"
                        >
                            Counts
                        </VBtn>
                        <VBtn
                            value="percent"
                            size="small"
                        >
                            % of total
                        </VBtn>
                    </VBtnToggle>
                </div>

                <div class="nvd-stat-grid">
                    <div class="nvd-stat-card nvd-stat-card--total">
                        <div class="nvd-stat-card__label">
                            Published CVE records
                        </div>
                        <div class="nvd-stat-card__value">
                            <template v-if="nvdLoading">
                                <div class="nvd-stat-card__skeleton" />
                            </template>
                            <template v-else>
                                {{ fmtNvd(nvdNum(nvdData?.allTime, 'totalRecords')) }}
                            </template>
                        </div>
                    </div>
                    <div
                        v-for="m in NVD_METRICS"
                        :key="m.key"
                        class="nvd-stat-card"
                        :style="{ '--nvd-color': m.color }"
                    >
                        <div class="nvd-stat-card__label">
                            {{ m.label }}
                        </div>
                        <div class="nvd-stat-card__value">
                            <template v-if="nvdLoading">
                                <div class="nvd-stat-card__skeleton" />
                            </template>
                            <template v-else>
                                {{ fmtNvd(nvdNum(nvdData?.allTime, m.key)) }}
                            </template>
                        </div>
                    </div>
                </div>

                <div
                    class="chart-block"
                    :class="{ 'animate-in': nvdSectionVisible }"
                >
                    <VCard
                        variant="outlined"
                        class="chart-card"
                    >
                        <VBtn
                            icon="mdi-download"
                            size="small"
                            variant="text"
                            class="chart-csv-btn"
                            title="Download NVD deep-dive CSV"
                            aria-label="Download NVD deep-dive data as CSV"
                            :disabled="nvdLoading || nvdErrored || !nvdData"
                            @click="downloadNvdCsv"
                        />
                        <div class="chart-card__inner">
                            <template v-if="nvdLoading">
                                <div class="chart-skeleton">
                                    <VProgressCircular
                                        indeterminate
                                        color="primary"
                                    />
                                    <div class="text-caption text-medium-emphasis mt-4">
                                        Aggregating published CVE records…
                                    </div>
                                </div>
                            </template>
                            <template v-else-if="nvdErrored || !nvdData">
                                <div class="chart-skeleton">
                                    <VIcon
                                        size="32"
                                        color="warning"
                                    >
                                        mdi-cloud-alert-outline
                                    </VIcon>
                                    <div class="text-caption text-medium-emphasis mt-3">
                                        Live data unavailable. Try again shortly.
                                    </div>
                                </div>
                            </template>
                            <template v-else>
                                <VueApexCharts
                                    type="bar"
                                    :height="420"
                                    :series="nvdYearlySeries"
                                    :options="nvdYearlyOptions"
                                />
                            </template>
                        </div>
                    </VCard>
                    <p class="chart-caption">
                        Yearly: NVD-sourced records missing each field, one colour per
                        field. Five of the ten sit at or near 100%, NVD's source was
                        never shaped to carry that data, so the stack is dominated by
                        them; the small-multiples grid below isolates the fields that
                        actually move. Download icon, top-right, for the full CSV.
                    </p>
                </div>

                <div
                    class="chart-block"
                    :class="{ 'animate-in': nvdSectionVisible }"
                >
                    <VCard
                        variant="outlined"
                        class="chart-card"
                    >
                        <div class="chart-card__inner">
                            <template v-if="nvdLoading">
                                <div class="chart-skeleton">
                                    <VProgressCircular
                                        indeterminate
                                        color="primary"
                                    />
                                </div>
                            </template>
                            <template v-else-if="nvdErrored || !nvdData">
                                <div class="chart-skeleton">
                                    <VIcon
                                        size="32"
                                        color="warning"
                                    >
                                        mdi-cloud-alert-outline
                                    </VIcon>
                                </div>
                            </template>
                            <template v-else>
                                <VueApexCharts
                                    type="bar"
                                    :height="360"
                                    :series="nvdMonthlySeries"
                                    :options="nvdMonthlyOptions"
                                />
                            </template>
                        </div>
                    </VCard>
                    <p class="chart-caption">
                        Monthly, last 36 months, the same stack. Read it for the
                        shape of the fields that move, CPE applicability and version
                        data, rising against the flat structural layers; the panels
                        below separate them out.
                    </p>
                </div>

                <div
                    class="chart-block"
                    :class="{ 'animate-in': nvdSectionVisible }"
                >
                    <template v-if="nvdLoading">
                        <div class="chart-skeleton">
                            <VProgressCircular
                                indeterminate
                                color="primary"
                            />
                        </div>
                    </template>
                    <template v-else-if="nvdErrored || !nvdData">
                        <div class="chart-skeleton">
                            <VIcon
                                size="32"
                                color="warning"
                            >
                                mdi-cloud-alert-outline
                            </VIcon>
                        </div>
                    </template>
                    <template v-else>
                        <div
                            v-if="nvdHighlightChart"
                            class="nvd-highlight"
                            :class="{ 'nvd-highlight--active': nvdSelectedPanel === nvdHighlightChart.meta.id }"
                            role="button"
                            tabindex="0"
                            @click="nvdSelectPanel(nvdHighlightChart.meta.id)"
                            @keydown.enter="nvdSelectPanel(nvdHighlightChart.meta.id)"
                        >
                            <div class="nvd-highlight__eyebrow">
                                {{ nvdHighlightChart.meta.label }}
                            </div>
                            <div class="nvd-highlight__title">
                                No version boundary to patch toward, and no workaround or
                                configuration either, nothing in the record a defender
                                can act on
                            </div>
                            <VueApexCharts
                                type="line"
                                :height="300"
                                :series="nvdHighlightChart.series"
                                :options="nvdHighlightChart.options"
                            />
                        </div>
                        <div class="nvd-trend-grid">
                            <div
                                v-for="t in nvdGridCharts"
                                :key="t.meta.id"
                                class="nvd-trend-card"
                                :class="{ 'nvd-trend-card--active': nvdSelectedPanel === t.meta.id }"
                                role="button"
                                tabindex="0"
                                @click="nvdSelectPanel(t.meta.id)"
                                @keydown.enter="nvdSelectPanel(t.meta.id)"
                            >
                                <div
                                    class="nvd-trend-card__label"
                                    :style="{ '--nvd-color': t.meta.color }"
                                >
                                    {{ t.meta.label }}
                                </div>
                                <VueApexCharts
                                    type="line"
                                    :height="210"
                                    :series="t.series"
                                    :options="t.options"
                                />
                            </div>
                        </div>
                    </template>
                    <p class="chart-caption">
                        Five curated panels, the highlighted panel above is the one
                        this article turns on. Pick a panel to read its analysis:
                        each panel opens one thread below; pick it again to close.
                        Each coloured line is one metric, the dashed grey line the
                        period total, the vertical marker {{ NVD_ASSESSMENT_DATE }}.
                    </p>
                </div>

                <h3 class="subsection-title">
                    Reading the curves, assessed {{ NVD_ASSESSMENT_DATE }}
                </h3>

                <p class="prose">
                    Everything that follows is one reading of the data, taken on a
                    single day, of a single source, the records NVD itself published.
                    The method is deliberately dull: count the NVD-sourced CVE records
                    that lack each field, bucket them by the month the CVE was first
                    published, plot the count. No weighting, no severity filter, no
                    opinion in the arithmetic. The opinion lives here, in the prose,
                    and it is dated. The processor re-runs daily, so by the time you
                    read this the curves have grown past the dashed marker; each
                    cluster below names what we think would push a trend further and
                    what would bend it back. If the post-marker curve does something
                    this analysis did not predict, trust the curve.
                </p>

                <p class="prose">
                    The analysis is split into five readings, one per panel above:
                    the configurations collapse, the records with no version data,
                    the records listing only affected versions, the CVSS
                    counter-story, and the fields NVD never carried. Nothing is open
                    by default, so the section stays a chart until you choose what to
                    read. The Counts / % of total toggle near the top switches every
                    chart between absolute records and share of NVD's published
                    total.
                </p>

                <div class="category-prompt">
                    <VIcon
                        size="18"
                        class="category-prompt__icon"
                    >
                        mdi-cursor-default-click-outline
                    </VIcon>
                    <span>
                        Pick a panel above to read its analysis, each panel opens
                        one thread below. Pick it again to close.
                    </span>
                </div>

                <div
                    v-show="nvdSelectedPanel === 'nofix'"
                    class="nvd-cluster"
                >
                    <h4 class="nvd-cluster-title">
                        The configurations collapse
                    </h4>
                    <p class="prose">
                        NVD does not store CPE the way a CNA might. There is no tidy CPE
                        string on an NVD record; NVD's machine-matchable identity for a
                        vulnerability is the <em>configurations</em> block, the
                        applicability statement that says which CPE ranges the CVE
                        affects. It is the single most valuable artefact NVD ever
                        produced, because it is what lets a scanner turn a CVE ID into a
                        verdict about your estate. Through 2023, NVD attached a
                        configurations block to about 99% of the records it published.
                    </p>
                    <p class="prose">
                        Then it stopped. Among NVD records first published in 2024, 19.7%
                        have no configurations block at all; in 2025, 37.7%; in 2026 so
                        far, 37.8%. The monthly panel dates the break precisely, the gap
                        opens in records published in March 2024, one month after NVD's
                        February-2024 enrichment slowdown, and never closes. More than a
                        third of every NVD record published since is, in CPE terms, blank.
                        The No CPE and No remediation panels are the same curve, and that
                        is not a bug: NVD publishes no workarounds or solutions text, so
                        its only structured remediation signal is the configurations
                        block, when that is gone, both are gone.
                    </p>
                    <p class="prose">
                        For the NVD source specifically, "No fix", "Cannot match" and
                        "No CPE" are tightly coupled findings. Measured against NVD's
                        feed, <strong>No fix version sits at ~51%</strong>, NVD never
                        once populates the schema's explicit fixed-version field, yet
                        ~49% of records still carry an affected-range upper bound
                        (a <code>lessThan</code> or <code>lessThanOrEqual</code> value
                        that points straight at the fix), while <strong>No package
                            name sits at 100%</strong>, NVD never names a package. With
                        package name pinned at the ceiling, the combination metrics
                        collapse onto the configurations curve: a record with no
                        configurations block has no CPE, and with no CPE and no package
                        name it cannot be matched. The configurations curve itself runs
                        roughly 1% in 2023 to 20% in 2024 to 38% across 2025 and 2026 so
                        far.
                    </p>
                    <p class="prose">
                        <strong>What would deepen it:</strong> NIST's formal narrowing of
                        NVD's enrichment scope in April 2026, and any further funding
                        erosion, NVD never cleared the analysis backlog that opened in
                        2024. <strong>What would reverse it:</strong> nothing is in motion,
                        and that is worth stating plainly; a reversal would need NVD's
                        funding restored and the backlog actually worked off, an automated
                        applicability generator, or a third party publishing
                        configurations data that NVD then adopts, each plausible, none
                        announced. <strong>What to watch:</strong> if the No fix panel
                        bends downward after the marker, NVD has resumed applicability
                        work, and this section's headline no longer holds.
                    </p>
                </div>

                <div
                    v-show="nvdSelectedPanel === 'noversions'"
                    class="nvd-cluster"
                >
                    <h4 class="nvd-cluster-title">
                        NVD stopped saying which versions
                    </h4>
                    <p class="prose">
                        Start with the structural number. Across all 333,074 NVD records,
                        in every year of the series, the share that uses the schema's
                        explicit <em>fixed</em> or unaffected version status field is
                        zero: NVD never populates that field at all. But that is
                        not the same as "no fix info": about ~49% of records carry an
                        affected-range upper bound, a <code>lessThan</code> or
                        <code>lessThanOrEqual</code> value, and a range like "&lt; 9.2.5"
                        names the fixed version (9.2.5) outright. The honest alarming
                        number is the other ~51%, the records that carry no
                        version boundary of any kind. That is the data-shape of this
                        whole article's question: "just patch" assumes the record can
                        tell you when you have succeeded, and for roughly half of NVD's
                        catalogue it cannot.
                    </p>
                    <p class="prose">
                        What <em>is</em> moving is whether there is any version data at
                        all. Through 2023 about 5% of NVD records named no affected
                        versions; in 2024 that is 21.9%, in 2025 39.8%, in 2026 39.6%. Two
                        in five recent NVD records name no versions whatsoever, the same
                        stub records that lost their configurations block.
                    </p>
                    <p class="prose">
                        <strong>What would deepen it:</strong> NVD continuing to publish
                        received-but-unanalysed stub records, no configurations, no
                        versions, to keep the intake queue moving. <strong>What would
                            reverse it:</strong> clearing the analysis backlog would restore
                        affected-version ranges, but note the deeper gap, a fixed-version
                        boundary, was never NVD's to give; that fix lives in the CNA's
                        container, a different source this metric does not even watch.
                        <strong>What to watch:</strong> the No version data panel
                        bending down means NVD is analysing again, it will not, on its
                        own, mean the records got any better at telling you what to
                        upgrade to.
                    </p>
                </div>

                <div
                    v-show="nvdSelectedPanel === 'onlyaffected'"
                    class="nvd-cluster"
                >
                    <h4 class="nvd-cluster-title">
                        Only affected, never fixed
                    </h4>
                    <p class="prose">
                        Where NVD does carry version data, it carries the wrong half of
                        it. The "Only affected versions" panel counts records that list
                        one or more affected versions and never a fixed or unaffected
                        one. It runs at roughly 95% through 2023 and falls toward
                        roughly 60% by 2025 and 2026, and that fall is the trap of this
                        whole section: it looks like improvement and is not. Those
                        records did not gain a fixed boundary, they dropped into the "No
                        version data" panel instead, trading a list of what is broken
                        for nothing at all.
                    </p>
                    <p class="prose">
                        This is the data-shape of "just patch" stated as a count. A
                        record that names only affected versions can tell you that you
                        are exposed; it cannot tell you which version makes the exposure
                        go away. The defender is left to infer the safe boundary from a
                        vendor advisory NVD does not link, or to upgrade blind and hope.
                    </p>
                    <p class="prose">
                        <strong>What would deepen it:</strong> nothing pushes this panel
                        up, it falls only because records leave it for the empty panel.
                        <strong>What would reverse it:</strong> the only honest reversal
                        is a fixed-version boundary appearing on NVD records, and that
                        boundary was never NVD's to give, it lives in the CNA's
                        container. <strong>What to watch:</strong> read this panel
                        against No version data, the two move as a pair, and a fall here
                        is a record lost, not a record fixed.
                    </p>
                </div>

                <div
                    v-show="nvdSelectedPanel === 'cvss'"
                    class="nvd-cluster"
                >
                    <h4 class="nvd-cluster-title">
                        CVSS: the one thing that held
                    </h4>
                    <p class="prose">
                        Against all of that, the No CVSS panel is the honest
                        counter-story. Just 0.3% of all NVD records lack a CVSS base
                        score; year by year the figure sits between near-zero and 1.5%.
                        Whatever else NVD stopped doing, it kept scoring.
                    </p>
                    <p class="prose">
                        The reason is worth dwelling on: a CVSS score is cheap. It is a
                        short vector string and a number, not an applicability analysis
                        across a product's entire version history. It is also the one
                        enrichment that is genuinely redundant, CNAs increasingly
                        self-score, so even a record NVD never analysed tends to arrive
                        with a score already attached. CVSS survived because it was both
                        the least work and the least dependent on NVD alone.
                    </p>
                    <p class="prose">
                        <strong>What would deepen it:</strong> the spreading position that
                        "CVSS without context is just noise", some CNAs, the Linux kernel
                        CNA most prominently, decline to score on principle, and if NVD
                        ever followed, this panel would lift. <strong>What would reverse
                            it:</strong> little, the metric is already on the floor.
                        <strong>What to watch:</strong> the No CVSS panel nudged up to
                        1.5% in 2025. Any sustained climb is the early warning that the
                        cheapest, most redundant enrichment is failing too, a worse
                        signal than the configurations collapse, because it would mean the
                        redundancy itself gave out.
                    </p>
                </div>

                <div
                    v-show="nvdSelectedPanel === 'nevercarried'"
                    class="nvd-cluster"
                >
                    <h4 class="nvd-cluster-title">
                        What NVD's source never carried
                    </h4>
                    <p class="prose">
                        The five flat panels deserve a paragraph of their own, because a
                        reader scanning the grid will see five lines pinned at 100% and
                        assume something failed. Nothing failed. No CISA ADP container
                        sits at 100% because ADP containers are CISA's, attached to the
                        CVE.org record, NVD's feed carries none, and never did. No
                        packageName, No repo, No platforms and No program target sit at or
                        near 100% because those are CNA-container fields; an NVD record is
                        CPE-and-configuration shaped, not package-shaped. It was never
                        NVD's job to say which Git repo or which package ecosystem a CVE
                        touched.
                    </p>
                    <p class="prose">
                        <strong>What would deepen it:</strong> nothing, these are at the
                        ceiling by construction. <strong>What would reverse it:</strong>
                        only NVD fundamentally changing what an NVD record is, adopting
                        CNA-container fields, or republishing ADP data as its own, none
                        of which is proposed. <strong>What to watch:</strong> if any of
                        these five panels lifts off 100%, NVD has begun carrying data it
                        never carried before. That would be the most surprising thing the
                        grid could show, and reason to check whether the source labelling
                        still means what it meant when this was written.
                    </p>
                </div>

                <p class="prose">
                    Measured strictly against its own source, NVD only ever gave a
                    defender three things: a severity score, a machine-matchable
                    applicability block, and a list of affected versions. The score
                    still arrives. The applicability block is now missing from a third
                    of recent records and the version list from two-fifths. NVD never
                    uses the schema's explicit fixed-version field, and only the records
                    that carry an affected-range upper bound (roughly half)
                    even imply the version that makes the vulnerability go away. That is
                    the catalogue the propagation chain below begins from: an instruction
                    to patch, issued against a record that for half its entries cannot
                    say to what.
                </p>
            </div>
        </section>

        <section
            ref="propagationRef"
            class="mk-section prose-section mk-section--flush-top"
            :class="{ 'animate-in': propagationVisible }"
            data-band="cream"
        >
            <div class="mk-wrap art-flow">
                <div class="section-eyebrow">
                    The propagation reality
                </div>
                <h2 class="section-title">
                    Where "a patch" actually lives
                </h2>

                <p class="prose">
                    If "a patch" were one thing in one place, "just patch" would be sound
                    advice. It isn't. The fix moves through a chain of layers, each
                    with its own cadence, its own policies, and its own dropouts. Here's
                    what's actually between you and the commit.
                </p>

                <p class="prose">
                    None of what follows is academic. Every example shipped in 2024, 2026.
                    Every one of these patterns is happening to a fleet somewhere right
                    now. The asymmetry is built in: the maintainers and vendors sit at the
                    top of the chain, the defender at the bottom. The defender cannot
                    patch until everyone upstream has acted, and the defender has the
                    least information about whether that's happened.
                </p>

                <p class="prose">
                    These numbered layers are not like OSI layers, they are numbered for
                    reference only, they do not represent a logical or structured, or
                    even an intentional and organised system. This is just how software,
                    open source or propietary or a mix of both, is assembled.
                </p>

                <div class="layer-overview">
                    <div class="layer-overview__row layer-overview__row--chain">
                        <div class="layer-overview__rail-label">
                            Main chain, a commit becomes your runtime
                        </div>
                        <div class="layer-overview__tiles">
                            <button
                                v-for="layer in chainLayers"
                                :key="layer.id"
                                type="button"
                                class="layer-overview__tile"
                                :style="{ '--layer-color': layer.color }"
                                :aria-label="`Layer ${layer.id}: ${layer.title}. ${layer.abstract}. Open this layer.`"
                                @click="goToLayer(layer.id)"
                            >
                                <span class="layer-overview__num">L{{ layer.id }}</span>
                                <span class="layer-overview__title">{{ layer.title }}</span>
                                <span class="layer-overview__abstract">{{ layer.abstract }}</span>
                            </button>
                        </div>
                    </div>
                    <div class="layer-overview__row layer-overview__row--rail">
                        <div class="layer-overview__rail-label">
                            Parallel rails, every consumer rides them
                        </div>
                        <div class="layer-overview__tiles">
                            <button
                                v-for="layer in railLayers"
                                :key="layer.id"
                                type="button"
                                class="layer-overview__tile"
                                :style="{ '--layer-color': layer.color }"
                                :aria-label="`Layer ${layer.id}: ${layer.title}. ${layer.abstract}. Open this layer.`"
                                @click="goToLayer(layer.id)"
                            >
                                <span class="layer-overview__num">L{{ layer.id }}</span>
                                <span class="layer-overview__title">{{ layer.title }}</span>
                                <span class="layer-overview__abstract">{{ layer.abstract }}</span>
                            </button>
                        </div>
                    </div>
                    <div class="layer-overview__controls">
                        <button
                            type="button"
                            class="layer-overview__control"
                            @click="expandAllLayers"
                        >
                            Expand all
                        </button>
                        <span class="layer-overview__control-sep">·</span>
                        <button
                            type="button"
                            class="layer-overview__control"
                            @click="collapseAllLayers"
                        >
                            Collapse all
                        </button>
                    </div>
                </div>

                <div
                    class="layer-card"
                    :class="{ 'layer-card--open': isLayerExpanded(1) }"
                    :data-layer-id="1"
                    :style="{ '--layer-color': getLayer(1).color }"
                >
                    <button
                        type="button"
                        class="layer-card__header"
                        :aria-expanded="isLayerExpanded(1)"
                        aria-controls="layer-1-body"
                        @click="toggleLayer(1)"
                    >
                        <span class="layer-card__num">L{{ getLayer(1).id }}</span>
                        <span class="layer-card__title-block">
                            <span class="layer-card__title">{{ getLayer(1).title }}</span>
                            <span class="layer-card__abstract">{{ getLayer(1).abstract }}</span>
                        </span>
                        <VIcon
                            class="layer-card__chevron"
                            size="22"
                        >
                            {{ isLayerExpanded(1) ? 'mdi-chevron-up' : 'mdi-chevron-down' }}
                        </VIcon>
                    </button>
                    <div
                        v-show="isLayerExpanded(1)"
                        id="layer-1-body"
                        class="layer-card__body"
                    >
                        <h3 class="subsection-title">
                            Layer 1: "The patch" is one commit, and probably not in a release yet
                        </h3>

                        <p class="prose">
                            The CVE Numbering Authority that opened the ticket is, in most cases,
                            the maintainer of the source code. They're not an external authority
                            adjudicating a fix, they <em>are</em> the fix. The artifact-of-record
                            for a CVE record is increasingly a git commit hash, not a release
                            tarball, and the gap between those two things is where "just patch"
                            advice quietly stops working.
                        </p>

                        <p class="prose">
                            The clearest case study is the Linux kernel. The Linux Foundation
                            became a CNA on <strong>13 February 2024</strong>
                            (<a
                                href="https://openssf.org/blog/2024/02/14/linux-kernel-achieves-cve-numbering-authority-status/"
                                target="_blank"
                                rel="noopener noreferrer"
                            >OpenSSF announcement</a>)
                            and immediately changed the economics of kernel CVEs. Volume jumped
                            from roughly 270 per year pre-CNA to
                            <strong>3,108 CVEs in 2024</strong>
                            (<a
                                href="https://lwn.net/Articles/961961/"
                                target="_blank"
                                rel="noopener noreferrer"
                            >LWN coverage</a>):
                            a ~13× increase, driven by the policy that any stable-tree commit
                            identified as security-related gets an ID. The kernel's own
                            documentation at
                            <a
                                href="https://docs.kernel.org/process/cve.html"
                                target="_blank"
                                rel="noopener noreferrer"
                            >docs.kernel.org</a>
                            states it bluntly: <em>"No CVEs will be assigned for unfixed security
                                issues."</em> Every kernel CVE you see is, by construction, a commit
                            that exists upstream. Whether the same commit exists in your kernel is
                            a downstream question the CVE record cannot answer.
                        </p>

                        <p class="prose">
                            The same pattern holds at every maintainer-CNA. Curl
                            CVE-2023-38545 ("SOCKS5 heap buffer overflow"): private distro
                            notification <strong>3 October 2023</strong>, public advisory + the
                            libcurl 8.4.0 tarball + fix commit <code>fb4415d8aee6c1</code> all on
                            <strong>11 October 2023</strong>
                            (<a
                                href="https://curl.se/docs/CVE-2023-38545.html"
                                target="_blank"
                                rel="noopener noreferrer"
                            >curl advisory</a>).
                            For eight days the patch existed only as a private commit shared under
                            embargo. Anyone running `curl --version` against the advisory would
                            have failed the check, the patched code existed but no release
                            carried it.
                        </p>
                    </div>
                </div>

                <div
                    class="layer-card"
                    :class="{ 'layer-card--open': isLayerExpanded(2) }"
                    :data-layer-id="2"
                    :style="{ '--layer-color': getLayer(2).color }"
                >
                    <button
                        type="button"
                        class="layer-card__header"
                        :aria-expanded="isLayerExpanded(2)"
                        aria-controls="layer-2-body"
                        @click="toggleLayer(2)"
                    >
                        <span class="layer-card__num">L{{ getLayer(2).id }}</span>
                        <span class="layer-card__title-block">
                            <span class="layer-card__title">{{ getLayer(2).title }}</span>
                            <span class="layer-card__abstract">{{ getLayer(2).abstract }}</span>
                        </span>
                        <VIcon
                            class="layer-card__chevron"
                            size="22"
                        >
                            {{ isLayerExpanded(2) ? 'mdi-chevron-up' : 'mdi-chevron-down' }}
                        </VIcon>
                    </button>
                    <div
                        v-show="isLayerExpanded(2)"
                        id="layer-2-body"
                        class="layer-card__body"
                    >
                        <h3 class="subsection-title">
                            Layer 2: Distros backport, on their schedule, into their build matrix
                        </h3>

                        <p class="prose">
                            Distros don't ship upstream releases verbatim. They backport, pluck
                            a fix out of the upstream commit and apply it against the older
                            version they're maintaining, often with hand-edits because the
                            surrounding code has drifted. Red Hat openly acknowledges this breaks
                            scanners: <em>"most scanning software we've encountered does not
                                account for the backporting of features that Red Hat uses for
                                maintaining and updating packages in the Red Hat Enterprise Linux
                                distribution"</em>
                            (<a
                                href="https://www.redhat.com/en/blog/what-backporting-and-how-does-it-apply-rhel-and-other-red-hat-products"
                                target="_blank"
                                rel="noopener noreferrer"
                            >Red Hat blog</a>).
                            RHEL 8 still ships a 4.18-based kernel into 2026, backporting fixes
                            from upstream 6.x; the upstream version string is, for that machine,
                            the wrong identifier.
                        </p>

                        <p class="prose">
                            The build matrix multiplies the problem. Same source patch, different
                            outputs. Distros build against their own toolchains, link to their own
                            system libraries, target their own supported architectures, and ship
                            the result through their own pipeline. Alpine builds against musl libc
                            rather than glibc; many "fixed upstream" patches don't apply cleanly,
                            and Alpine maintains its own secdb
                            (<a
                                href="https://security.alpinelinux.org/"
                                target="_blank"
                                rel="noopener noreferrer"
                            >security.alpinelinux.org</a>)
                            for the resulting divergence. Same CVE, different patch.
                        </p>

                        <p class="prose">
                            Then there's supported-branch fragmentation. Ubuntu LTS free coverage
                            is <strong>Main-only, about 2,300 packages</strong>. Universe is
                            roughly <strong>36,000 packages</strong>, including most language
                            toolchains and runtimes, and is community-best-effort unless you pay
                            for Ubuntu Pro/ESM
                            (<a
                                href="https://ubuntu.com/security/esm"
                                target="_blank"
                                rel="noopener noreferrer"
                            >Ubuntu ESM</a>).
                            That's a ~16× gap between what most teams think their distro covers
                            and what they actually get for free.
                        </p>

                        <p class="prose">
                            Concrete example: curl CVE-2023-38545 in Debian
                            (<a
                                href="https://security-tracker.debian.org/tracker/CVE-2023-38545"
                                target="_blank"
                                rel="noopener noreferrer"
                            >Debian tracker</a>).
                            The bullseye fix is <code>7.74.0-1.3+deb11u16</code>; bookworm is
                            <code>7.88.1-10+deb12u5</code>; trixie is <code>8.14.1-2+deb13u3</code>.
                            <em>None</em> of them got upstream 8.4.0, each suite got an
                            independent backport. A reader who searched their package manager for
                            "curl 8.4.0" would conclude they had no fix. They'd be wrong.
                        </p>

                        <p class="prose">
                            The XZ backdoor (CVE-2024-3094) is the canonical example of "the
                            upstream fix" being the wrong question entirely. Andres Freund's
                            discovery on <strong>28 March 2024</strong>; oss-security disclosure
                            <strong>29 March</strong>; Debian DSA-5649-1 the same day, with the
                            fixed version recorded as <code>5.6.1+really5.4.5-1</code>, a
                            <em>revert</em> to the pre-malicious upstream
                            (<a
                                href="https://security-tracker.debian.org/tracker/CVE-2024-3094"
                                target="_blank"
                                rel="noopener noreferrer"
                            >Debian tracker</a>,
                            <a
                                href="https://lists.debian.org/debian-security-announce/2024/msg00057.html"
                                target="_blank"
                                rel="noopener noreferrer"
                            >DSA-5649-1</a>).
                            Debian stable (buster/bullseye/bookworm) and RHEL stable: not
                            affected. Debian testing/unstable and Fedora rawhide/40-beta:
                            affected. Whether you were vulnerable depended on which branch of
                            which distro you shipped, and "just upgrade xz" was, briefly, the
                            worst possible advice.
                        </p>
                    </div>
                </div>

                <div
                    class="layer-card"
                    :class="{ 'layer-card--open': isLayerExpanded(3) }"
                    :data-layer-id="3"
                    :style="{ '--layer-color': getLayer(3).color }"
                >
                    <button
                        type="button"
                        class="layer-card__header"
                        :aria-expanded="isLayerExpanded(3)"
                        aria-controls="layer-3-body"
                        @click="toggleLayer(3)"
                    >
                        <span class="layer-card__num">L{{ getLayer(3).id }}</span>
                        <span class="layer-card__title-block">
                            <span class="layer-card__title">{{ getLayer(3).title }}</span>
                            <span class="layer-card__abstract">{{ getLayer(3).abstract }}</span>
                        </span>
                        <VIcon
                            class="layer-card__chevron"
                            size="22"
                        >
                            {{ isLayerExpanded(3) ? 'mdi-chevron-up' : 'mdi-chevron-down' }}
                        </VIcon>
                    </button>
                    <div
                        v-show="isLayerExpanded(3)"
                        id="layer-3-body"
                        class="layer-card__body"
                    >
                        <h3 class="subsection-title">
                            Layer 3: "Zero CVE" is a marketing measurement, not a vulnerability claim
                        </h3>

                        <p class="prose">
                            A growing class of container vendors markets "zero-CVE" images. If
                            they meant zero vulnerabilities, they would say zero vulnerabilities.
                            They say zero CVE because the property they ship is
                            <em>scanner output</em>, not <em>defect absence</em>. The distinction
                            matters: their images break your scanner's ability to find vulns
                            faster than they actually fix them.
                        </p>

                        <p class="prose">
                            Chainguard's own documentation admits two scanner blind spots they
                            cannot eliminate. They call them <em>"software dark matter"</em>
                            (orphaned files not tied to package metadata, invisible to scanners)
                            and <em>"missing CVEs"</em> (vulnerabilities fixed in code but never
                            reflected in public CVE feeds)
                            (<a
                                href="https://edu.chainguard.dev/chainguard/chainguard-images/about/zerocve/"
                                target="_blank"
                                rel="noopener noreferrer"
                            >Chainguard zero-CVE doc</a>).
                            Both of those describe defects the scanner <em>cannot</em> report.
                            By Chainguard's own admission, "zero CVE" does not mean "zero
                            defects." Note the careful wording of their marketing line: <em>"zero
                                CVEs at release time"</em>. The clock starts immediately after
                            release; production drift is the consumer's problem.
                        </p>

                        <p class="prose">
                            The mechanism underneath the claim is attack-surface
                            <em>reduction</em>: no shell, no package manager, minimal runtime.
                            That's a legitimate posture, but it isn't patching. A removed
                            component cannot show up in a CVE feed, it also cannot be patched if
                            a future defect is found via another path. Removed code from software
                            ≠ patched software.
                        </p>

                        <p class="prose">
                            And the mechanism deserves more scrutiny than the marketing receives.
                            Chainguard's builds are not just stripped of unused packages, the
                            binaries that remain are themselves transformed. Their pipeline
                            strips debug symbols, swaps dynamic dependencies for static links
                            where it shrinks the image, prunes configuration, and rewrites
                            version metadata to match the Wolfi naming scheme rather than
                            upstream. Each step changes the resulting binary's checksum,
                            rewrites the version strings most scanners key off, and removes
                            lines of code that the upstream maintainer wrote into the project.
                            The aggregate effect is a binary no third party can mechanically
                            compare against an upstream reference.
                        </p>

                        <p class="prose">
                            Some of that removed code is genuinely surface: debug symbols that
                            exist for development, build-time scaffolding that has no runtime
                            purpose. Some of it is harder to call. Compilers, language runtimes,
                            and system libraries carry decades of accumulated control flow whose
                            presence is not self-documenting, bounds checks added because
                            someone in 2014 found a use-after-free, signal handlers, sandbox
                            initialisers, retry logic that papers over network flakes that don't
                            show up in CI, mitigations added in response to incidents the
                            current maintainers don't remember. The vendor's claim is that none
                            of this matters for the runtime profile their image targets. The
                            vendor does not publish differential safety testing against the
                            un-stripped binary; does not enumerate the controls they removed;
                            cannot, mechanically, prove the negative. You are asked to trust
                            their judgement, and to take their claim that "less is safer" as
                            evidence that it is.
                        </p>

                        <p class="prose">
                            The motivation behind that judgement is worth being honest about.
                            Chainguard's engineering optimises for small image sizes, fast cold
                            starts, and developer-velocity metrics, the things customers
                            actually pay for. Security framing is layered on after. The product
                            is not "safer software" demonstrated as such; it is
                            <em>smaller</em>, <em>faster</em> software that, as a side effect of
                            being smaller, exposes less surface to today's scanners. That side
                            effect is the part the security industry chose to praise. There is
                            nothing dishonest about the company. There is something quietly
                            dishonest about how the industry has chosen to receive their work.
                        </p>

                        <p class="prose">
                            Edera, founded by ex-Chainguard staff, says the quiet part out loud:
                            <em>"The vulnerability management ecosystem is fundamentally broken.
                                Organizations spend countless hours tracking and patching CVEs that
                                pose zero real threat to their environments"</em>
                            (<a
                                href="https://edera.dev/stories/security-built-into-our-dna-how-edera-achieves-enterprise-grade-protection"
                                target="_blank"
                                rel="noopener noreferrer"
                            >Edera</a>).
                            Edera's pivot is isolation, a rewritten Xen hypervisor, not removal.
                            A different not-patching answer, but still not patching.
                        </p>
                    </div>
                </div>

                <div
                    class="layer-card"
                    :class="{ 'layer-card--open': isLayerExpanded(4) }"
                    :data-layer-id="4"
                    :style="{ '--layer-color': getLayer(4).color }"
                >
                    <button
                        type="button"
                        class="layer-card__header"
                        :aria-expanded="isLayerExpanded(4)"
                        aria-controls="layer-4-body"
                        @click="toggleLayer(4)"
                    >
                        <span class="layer-card__num">L{{ getLayer(4).id }}</span>
                        <span class="layer-card__title-block">
                            <span class="layer-card__title">{{ getLayer(4).title }}</span>
                            <span class="layer-card__abstract">{{ getLayer(4).abstract }}</span>
                        </span>
                        <VIcon
                            class="layer-card__chevron"
                            size="22"
                        >
                            {{ isLayerExpanded(4) ? 'mdi-chevron-up' : 'mdi-chevron-down' }}
                        </VIcon>
                    </button>
                    <div
                        v-show="isLayerExpanded(4)"
                        id="layer-4-body"
                        class="layer-card__body"
                    >
                        <h3 class="subsection-title">
                            Layer 4: Cloud-vendor OSes are downstream of a distro, on a slower cadence still
                        </h3>

                        <p class="prose">
                            Below the distro sits another layer that most people forget about:
                            the cloud vendors who repackage a distro into their own commercial OS.
                            AWS, Broadcom (post-VMware), Alibaba, and Microsoft Azure all run
                            their own forks. They do everything a distro maintainer does, build
                            matrix, backports, architecture targets, lifecycle policies, but for
                            a commercial product the customer cannot patch until the vendor does,
                            and the vendor may not even know the customer is waiting because the
                            vendor monitors only a handful of upstream sources, and those sources
                            are increasingly low quality as NVD and CISA decline.
                        </p>

                        <p class="prose">
                            AWS Amazon Linux 2023 rebases from upstream Fedora and ships on a
                            quarterly minor cadence through standard support (until
                            <strong>30 June 2027</strong>), security-only through maintenance
                            (until <strong>30 June 2029</strong>)
                            (<a
                                href="https://docs.aws.amazon.com/linux/al2023/ug/release-cadence.html"
                                target="_blank"
                                rel="noopener noreferrer"
                            >AL2023 release cadence</a>).
                            The kernel-CVE policy at
                            <a
                                href="https://docs.aws.amazon.com/linux/al2023/ug/kernel-lifecycle.html"
                                target="_blank"
                                rel="noopener noreferrer"
                            >AL2023 kernel lifecycle</a>
                            is severity-tiered: in years 3-4 of support, <strong>only
                                critical/important (CVSS ≥ 7.0) and KEV-listed CVEs are
                                backported</strong>. Low and medium CVEs that aren't covered by an
                            upstream LTS rebase within 60 days are marked <strong>"No fix
                                planned"</strong>. AWS, on the record, admits that some CVEs in
                            supported kernels will never be patched.
                        </p>

                        <p class="prose">
                            And the threshold itself depends on a number that increasingly isn't
                            there. AWS gates that lifecycle decision on CVSS ≥ 7.0, but CVSS is,
                            more and more, an artefact a defender hopes for, not something a CVE
                            record reliably ships with. NIST's enrichment narrowing means most
                            new CVEs no longer get an NVD-scored CVSS. CISA's ADP experiment
                            deliberately treats CVSS as one signal among many rather than a
                            requirement, and a growing fraction of CNAs (the Linux Foundation
                            for the kernel, Curl, and many GitHub-maintainer CNAs among them)
                            quietly decline to assign one at all, arguing it is noise without
                            context. The result is a CVE-2026-XXXXX that may have no public
                            CVSS attached. AWS's policy, read strictly, would not backport it.
                            Not because the bug is safe, because nobody ever scored it. The
                            severity gate inherits whichever upstream catalogue happened to
                            care, and increasingly nobody does.
                        </p>

                        <p class="prose">
                            AWS Bottlerocket, the container-optimised OS, releases every 6 - 8
                            weeks. In <strong>July 2024</strong>, Bottlerocket stopped publishing
                            GHSAs entirely
                            (<a
                                href="https://github.com/bottlerocket-os/bottlerocket/discussions/4063"
                                target="_blank"
                                rel="noopener noreferrer"
                            >Bottlerocket discussion &#35;4063</a>).
                            The canonical advisory source is now <code>updateinfo.xml.gz</code>
                            at <code>advisories.bottlerocket.aws</code>. Anyone with tooling
                            monitoring GHSA-only had to switch feeds, many didn't notice. A team
                            still using their old GHSA poller is silently missing advisories for
                            the OS underneath their containers.
                        </p>

                        <p class="prose">
                            Broadcom's Photon OS (the rebranded VMware Photon) states it outright:
                            <em>"VMware provides fixes for CVEs based on upstream package
                                availability for Photon OS 3.x"</em>
                            (<a
                                href="https://knowledge.broadcom.com/external/article/325921/investigating-vulnerability-cves-for-pho.html"
                                target="_blank"
                                rel="noopener noreferrer"
                            >Broadcom KB 325921</a>).
                            Translation: if upstream is slow, Photon is slow, with no SLA on the
                            gap. Alibaba Cloud Linux publishes advisories at
                            <code>alas.aliyuncs.com</code> and a vulnerability DB at
                            <code>avd.aliyun.com</code>, downstream of CentOS / Anolis OS, with
                            another layer of repackaging and another schedule
                            (<a
                                href="https://mirrors.aliyun.com/alinux/hotfix/"
                                target="_blank"
                                rel="noopener noreferrer"
                            >Alibaba hotfix mirror</a>).
                        </p>

                        <p class="prose">
                            AWS's response to Log4Shell (CVE-2021-44228) is the well-resourced
                            best case: Apache disclosure on <strong>9 - 10 December 2021</strong>,
                            AWS Security Bulletin AWS-2021-006 v1 on <strong>12 December</strong>,
                            final v6 on <strong>17 December</strong>, with per-service rolling
                            updates throughout the week
                            (<a
                                href="https://aws.amazon.com/security/security-bulletins/AWS-2021-006/"
                                target="_blank"
                                rel="noopener noreferrer"
                            >AWS-2021-006</a>).
                            That's the case where the vulnerability trended on Twitter. The
                            ordinary case is anything that doesn't, and you, the customer,
                            cannot patch until they do.
                        </p>
                    </div>
                </div>

                <div
                    class="layer-card"
                    :class="{ 'layer-card--open': isLayerExpanded(5) }"
                    :data-layer-id="5"
                    :style="{ '--layer-color': getLayer(5).color }"
                >
                    <button
                        type="button"
                        class="layer-card__header"
                        :aria-expanded="isLayerExpanded(5)"
                        aria-controls="layer-5-body"
                        @click="toggleLayer(5)"
                    >
                        <span class="layer-card__num">L{{ getLayer(5).id }}</span>
                        <span class="layer-card__title-block">
                            <span class="layer-card__title">{{ getLayer(5).title }}</span>
                            <span class="layer-card__abstract">{{ getLayer(5).abstract }}</span>
                        </span>
                        <VIcon
                            class="layer-card__chevron"
                            size="22"
                        >
                            {{ isLayerExpanded(5) ? 'mdi-chevron-up' : 'mdi-chevron-down' }}
                        </VIcon>
                    </button>
                    <div
                        v-show="isLayerExpanded(5)"
                        id="layer-5-body"
                        class="layer-card__body"
                    >
                        <h3 class="subsection-title">
                            Layer 5: Official language base images sit three layers below your code, on a cache you don't control
                        </h3>

                        <p class="prose">
                            The base container image you write in your <code>FROM</code> line is
                            its own propagation system, and it does not rebuild automatically when
                            an upstream security fix lands. The Docker Official Images program
                            states explicitly: <em>"Tags in the library file are only built
                                through an update to that library file or as a result of its base
                                image being updated"</em>
                            (<a
                                href="https://github.com/docker-library/official-images"
                                target="_blank"
                                rel="noopener noreferrer"
                            >docker-library/official-images</a>).
                            There is no manual-trigger rebuild API. Requests to rebuild are not
                            honoured by a build command.
                        </p>

                        <p class="prose">
                            That means a <code>debian-security</code> upload doesn't automatically
                            cascade into <code>python:3.12-slim</code>, the Python image only
                            rebuilds when its <code>FROM</code> digest changes
                            (<a
                                href="https://pythonspeed.com/articles/official-python-docker-image/"
                                target="_blank"
                                rel="noopener noreferrer"
                            >deep-dive on the python image</a>).
                            A consumer who notices a CVE in their Python base has no path other
                            than wait or rebuild locally with <code>apt-get upgrade</code> (maybe). The
                            steady-state requires the consumer to chase: a real example is
                            <a
                                href="https://github.com/docker-library/python/issues/908"
                                target="_blank"
                                rel="noopener noreferrer"
                            >docker-library/python#908</a>,
                            where someone had to file an issue requesting Alpine-based Python
                            images be rebuilt for the libexpat CVE-2023-52425 fix. The rebuild
                            was not automatic. The consumer chased it. That is the steady state,
                            not the exception.
                        </p>

                        <p class="prose">
                            Even after the Docker Library rebuilds, <em>your</em>
                            <code>docker build</code> doesn't pick up the new base layer without
                            <code>--no-cache</code> or <code>--pull</code>
                            (<a
                                href="https://pythonspeed.com/articles/security-updates-in-docker/"
                                target="_blank"
                                rel="noopener noreferrer"
                            >security updates in Docker</a>).
                            Layer-cache means stale base layers persist quietly in CI, often for
                            weeks. Many teams discover this only when their scanner flags
                            month-old CVEs in their "freshly built" images.
                        </p>

                        <p class="prose">
                            For iOS CI/CD on Mac mini fleets, there is no equivalent "official
                            base image" at all, macOS does not run in Docker. Mac CI runs on
                            bare metal or in Mac VMs at MacStadium / AWS EC2 Mac
                            (<a
                                href="https://aws.amazon.com/ec2/instance-types/mac/"
                                target="_blank"
                                rel="noopener noreferrer"
                            >EC2 Mac instances</a>,
                            <a
                                href="https://macstadium.com/orka-on-aws"
                                target="_blank"
                                rel="noopener noreferrer"
                            >MacStadium Orka on AWS</a>).
                            Patching means cutting a new "golden AMI" with patched Xcode and
                            command-line tools, then rolling the fleet. There is no central
                            rebuild trigger. The propagation chain terminates in operations.
                        </p>

                        <p class="prose">
                            Stack the layers honestly. An application's
                            <code>FROM python:3.12-slim</code> resolves to a Debian-based Docker
                            Official Image, which depends on the Debian package repo, which
                            depends on the upstream Python source release, which depends on a
                            maintainer's commit. That is <strong>four hops between you and the
                                commit</strong>, before you even consider the cloud-vendor host OS
                            underneath your runtime. A reader who says "just patch" is, in the
                            median case, prescribing an action against an object that exists
                            three or four layers above them.
                        </p>
                    </div>
                </div>

                <div
                    class="layer-card"
                    :class="{ 'layer-card--open': isLayerExpanded(6) }"
                    :data-layer-id="6"
                    :style="{ '--layer-color': getLayer(6).color }"
                >
                    <button
                        type="button"
                        class="layer-card__header"
                        :aria-expanded="isLayerExpanded(6)"
                        aria-controls="layer-6-body"
                        @click="toggleLayer(6)"
                    >
                        <span class="layer-card__num">L{{ getLayer(6).id }}</span>
                        <span class="layer-card__title-block">
                            <span class="layer-card__title">{{ getLayer(6).title }}</span>
                            <span class="layer-card__abstract">{{ getLayer(6).abstract }}</span>
                        </span>
                        <VIcon
                            class="layer-card__chevron"
                            size="22"
                        >
                            {{ isLayerExpanded(6) ? 'mdi-chevron-up' : 'mdi-chevron-down' }}
                        </VIcon>
                    </button>
                    <div
                        v-show="isLayerExpanded(6)"
                        id="layer-6-body"
                        class="layer-card__body"
                    >
                        <h3 class="subsection-title">
                            Layer 6: Managed serverless and SaaS, patching happens or it doesn't, and you can't tell which
                        </h3>

                        <p class="prose">
                            The previous five layers all assume the customer is, at some point,
                            the one running the patched binary. Managed serverless and SaaS
                            invert this. The platform vendor runs the binary; the customer
                            invokes it. Patching is something the platform does, or doesn't do,
                            on a schedule the customer cannot influence and is mostly not
                            allowed to inspect.
                        </p>

                        <p class="prose">
                            AWS Lambda is the cleanest illustration because the lifecycle is
                            documented. Each Lambda runtime, <code>nodejs22.x</code>,
                            <code>python3.13</code>, <code>java21</code>, and so on, is pinned
                            at launch to a snapshot of an Amazon Linux AMI. The AMI does not
                            receive in-place security updates. The "patch" cadence is
                            <em>launch</em> → <em>deprecation</em>: AWS publishes a runtime
                            deprecation schedule, the runtime is supported until end-of-life,
                            then customers must migrate to a newer runtime
                            (<a
                                href="https://docs.aws.amazon.com/lambda/latest/dg/lambda-runtimes.html"
                                target="_blank"
                                rel="noopener noreferrer"
                            >AWS Lambda runtimes</a>).
                            The interval between launch and deprecation is years. During that
                            interval, the underlying AL2 or AL2023 image, system libraries, and
                            anything bundled in a Lambda layer are effectively frozen at launch
                            time.
                        </p>

                        <p class="prose">
                            What gets bundled in those frozen images is the part that should
                            unsettle anyone with an opinion about patching. ImageMagick and
                            Ghostscript are the two most common Lambda-layer dependencies for
                            image-resize and document-processing workloads, and both have long,
                            ugly CVE histories that include remote code execution. The packaging
                            pattern means a customer who deployed in 2022 is, in 2026, still
                            running the 2022 build of those binaries unless they manually
                            re-uploaded the layer with a newer build, and most don't. AWS's own
                            Serverless Application Repository surfaces one-click templates for
                            exactly these workloads, and a meaningful share of them launch
                            dinosaur versions of Ghostscript, ImageMagick, headless Chrome, and
                            assorted PDF and font libraries directly into the customer
                            environment with a single button.
                        </p>

                        <p class="prose">
                            Worse: sometimes the platform's own new runtime is already old. When
                            AWS launches, say, <code>nodejs22.x</code>, the underlying AMI is
                            often selected from an internal Amazon Linux snapshot taken months
                            or quarters before the runtime's public launch date, then validated,
                            then released. The new runtime ships <em>already behind</em>. A
                            customer who migrates to the latest runtime to "get security
                            updates" inherits a system image that's been frozen at someone
                            else's chosen date in the recent past.
                        </p>

                        <p class="prose">
                            There is an escape valve, and it doesn't help in the way it sounds.
                            AWS Lambda supports
                            <a
                                href="https://docs.aws.amazon.com/lambda/latest/dg/runtimes-custom.html"
                                target="_blank"
                                rel="noopener noreferrer"
                            >custom runtimes</a>:
                            ship your own base layer and AWS will run it. That gives you
                            theoretical control over patching. It also forfeits most of the
                            value proposition of managed serverless, the automatic cold-start
                            optimisation, the AWS-tuned cgroup limits, the language-version
                            updates, the integration with the managed runtime telemetry. Teams
                            who actually use custom runtimes typically do so because they need
                            a specific Python micro-version or a non-supported language, not
                            because they wanted security ownership. The customers who chose
                            managed serverless in the first place chose it precisely to not own
                            this problem.
                        </p>

                        <p class="prose">
                            Lambda is the example with the cleanest documentation; the pattern
                            is not unique to AWS. Google Cloud Functions, Azure Functions,
                            Cloudflare Workers, Vercel, Netlify, Supabase, and every Function-
                            as-a-Service offering exposes some shape of frozen-image-with-
                            deprecation-cycle patching. SaaS goes a step further: there is no
                            runtime metadata exposed at all. The customer has zero visibility
                            into the underlying binaries, the OS image, the patch cadence, or
                            even the fact that any of those things exist. "Just patch" is
                            structurally impossible because there is nothing on the customer's
                            side of the API to patch.
                        </p>
                    </div>
                </div>

                <div
                    class="layer-card"
                    :class="{ 'layer-card--open': isLayerExpanded(7) }"
                    :data-layer-id="7"
                    :style="{ '--layer-color': getLayer(7).color }"
                >
                    <button
                        type="button"
                        class="layer-card__header"
                        :aria-expanded="isLayerExpanded(7)"
                        aria-controls="layer-7-body"
                        @click="toggleLayer(7)"
                    >
                        <span class="layer-card__num">L{{ getLayer(7).id }}</span>
                        <span class="layer-card__title-block">
                            <span class="layer-card__title">{{ getLayer(7).title }}</span>
                            <span class="layer-card__abstract">{{ getLayer(7).abstract }}</span>
                        </span>
                        <VIcon
                            class="layer-card__chevron"
                            size="22"
                        >
                            {{ isLayerExpanded(7) ? 'mdi-chevron-up' : 'mdi-chevron-down' }}
                        </VIcon>
                    </button>
                    <div
                        v-show="isLayerExpanded(7)"
                        id="layer-7-body"
                        class="layer-card__body"
                    >
                        <h3 class="subsection-title">
                            Layer 7: Package registries, the patch has to be published, and a human has to want to publish it
                        </h3>

                        <p class="prose">
                            Layers 7 and 8 are not strictly deeper than the six above; they are
                            parallel rails that every consumer rides regardless of whether their
                            workload runs on a bare-metal Linux box, a Docker image, a Lambda
                            function, or a managed SaaS. Layer 7 is the public package registry
                            , the moment a patched commit leaves the maintainer's repository and
                            tries to become installable via a package manager. The registry has
                            its own gating, its own social dynamics, and its own quiet failure
                            modes.
                        </p>

                        <p class="prose">
                            Each ecosystem has its primary registry: npm for JavaScript, PyPI
                            for Python, Maven Central for Java/Kotlin, RubyGems for Ruby,
                            crates.io for Rust, the Go module proxy at
                            <code>proxy.golang.org</code>, Packagist for PHP, NuGet for .NET.
                            Publishing a patched version requires a maintainer's authentication
                            token, a release workflow that runs to completion, and an absence of
                            any registry-side hold (verification, signing issues, abuse review).
                            When all three align, the version appears within minutes. When any
                            one fails, the patched commit lives upstream while consumers
                            continue to install the unpatched release.
                        </p>

                        <p class="prose">
                            The comfortable assumption is that open source is "comparatively
                            easy" because a defender who finds the bug can open the PR
                            themselves. Sometimes that's true. Often it isn't. The maintainer
                            can be on holiday. The maintainer can be burned out, a phenomenon
                            the OSS community has documented at scale, Tidelift, the Linux
                            Foundation, and OpenSSF have all published surveys showing chronic
                            under-resourcing of critical projects. The maintainer can have
                            abandoned the project to a new maintainer who isn't yet sure they
                            want the responsibility. The maintainer can have died. The
                            maintainer can argue with you, on a public GitHub thread, about
                            whether your fix is necessary, and refuse to merge for three months
                            while you learn the difference between security research and project
                            governance.
                        </p>

                        <p class="prose">
                            Concrete shape of that problem in recent memory: <strong>left-pad</strong>
                            (March 2016), an 11-line npm package whose maintainer unpublished it
                            in a dispute and broke builds for thousands of downstream projects
                            for the next 2.5 hours.
                            <strong>colors.js / faker.js</strong> (January 2022), where the
                            maintainer sabotaged his own widely-depended-on packages with an
                            infinite-loop "LIBERTY LIBERTY LIBERTY" payload to protest a lack of
                            compensation. The OpenSSL <strong>Heartbleed</strong> disclosure
                            (2014) that surfaced just how thin the maintenance for
                            cryptographic infrastructure-of-the-internet really was: two
                            underfunded volunteers carrying the work the entire web depended
                            on.
                        </p>

                        <p class="prose">
                            The other failure mode at this layer is credential takeover.
                            The <strong>rest-client</strong> Ruby gem (August 2019) is the
                            study case: a maintainer account was hijacked via a reusable
                            email address and a malicious version 1.6.13 shipped through the
                            front door of RubyGems before anyone noticed. The 2019 pattern has
                            scaled, in 2026, into an industry. <strong>TeamPCP</strong>, a
                            threat actor tracked by
                            <a
                                href="https://opensourcemalware.com"
                                target="_blank"
                                rel="noopener noreferrer"
                            >OpenSourceMalware.com</a>,
                            a threat intelligence service run by OSM Security, Inc.,
                            compromised two npm maintainer
                            accounts in May 2026 alone, including the maintainer behind the
                            AntV data-visualization suite, and republished 324 packages with
                            over 16 million combined weekly downloads. The same actor's
                            "Mini Shai-Hulud" worm self-spread across 170 npm packages, hit
                            the AWS-maintained
                            <code>@opensearch-project/opensearch</code> client (1.3M npm
                            downloads in the week of 4 to 10 May 2026, according to
                            <a
                                href="https://api.npmjs.org/downloads/point/2026-05-04:2026-05-10/@opensearch-project/opensearch"
                                target="_blank"
                                rel="noopener noreferrer"
                            >npm's download count</a>), and crossed into PyPI with
                            version 2.4.6 of <code>mistralai</code>, the official Mistral AI
                            client. The
                            OpenSourceMalware catalogue shows the same failure pattern in npm
                            and PyPI. The rest-client hijack and the
                            TeamPCP campaigns are the same failure mode at different volumes:
                            the registry trusts the maintainer's credentials, the credentials
                            get taken, and whatever the actor publishes ships through the
                            legitimate channel to every consumer with a fresh install.
                        </p>

                        <p class="prose">
                            And the registry layer hosts yet another failure mode. The
                            <strong>XZ backdoor (CVE-2024-3094)</strong> is the canonical
                            example: a new contributor spent more than
                            two years social-engineering their way into co-maintainer status on
                            xz-utils, then published a malicious tarball through the legitimate
                            release channel. The registry trusted the maintainer. The maintainer
                            was, by the time of publication, an unknown adversary. Every
                            consumer who pulled the new tarball through the normal channel was
                            running attacker-controlled code on the path to sshd. The "patch"
                            at the registry layer wasn't a missing fix; it was a present
                            malicious release that had cleared every gate the ecosystem had.
                        </p>

                        <p class="prose">
                            The same layer hosts a third failure mode the industry has not yet
                            given a tidy name. <strong>Hawk</strong> is a Node.js HTTP
                            authentication library, originally maintained by Mozilla for
                            Firefox Accounts. In February 2024 a researcher disclosed an
                            authentication-bypass vulnerability through Mozilla's bug-bounty
                            programme, Mozilla's own bug-tracker acknowledged it as
                            <em>"a significant vulnerability"</em>, submitted a patch that
                            Mozilla merged, and Mozilla then removed Hawk from Firefox Accounts
                            entirely. The repository carried, for years, an explicit notice:
                            <em>"This library is in maintenance mode, no features will be
                                added, and only security-related bugfixes will be applied."</em>
                            After Mozilla's involvement ended, new maintainers unaffiliated
                            with Mozilla took over the repository, added three features in
                            violation of the stated policy, and silently removed the security
                            fix Mozilla had merged. The repository is now archived and locked
                            , no issues, no pull requests, no discussions. The latest npm
                            release ships the un-patched code to roughly <strong>1.1 million
                                weekly downloads</strong>. A complete 3.0.0 branch, with tests,
                            changelog, documentation, has sat ready for nearly two years and
                            has never been released
                            (<a
                                href="https://bitsofcyber.substack.com/p/hawk-authentication-bypass-vulnerability"
                                target="_blank"
                                rel="noopener noreferrer"
                            >full timeline: bitsofcyber.substack.com</a>).
                        </p>

                        <p class="prose">
                            The institutions that exist to identify and track exactly this kind
                            of vulnerability have, in this case, refused to act. Mozilla
                            blocked CVE assignment on the grounds that the library was no
                            longer in their scope. MITRE declined to step in.
                            <strong>Snyk</strong>, as a CNA, was constrained by policy from
                            issuing a number for an authentication bypass in a hijacked-but-
                            still-published package. GitHub Security Advisories demanded that
                            Mozilla act as CNA, even though Mozilla's own bug-tracker
                            recorded that the library was no longer theirs. The vulnerability
                            is real; the bypass works; the package is downloaded a million
                            times a week through the normal channel; and no public identifier
                            has been issued. The only currently-installable way to consume
                            Hawk safely is a community-maintained fork. The CVE program's
                            reach, as a practical matter, does not extend to packages whose
                            original maintainer has withdrawn and whose new maintainers do not
                            want the responsibility, which is to say, it does not extend to a
                            meaningful and growing share of the open-source supply chain.
                        </p>

                        <p class="prose">
                            Even in the well-behaved case, registry-level latency is real. A
                            patched commit can sit on the maintainer's main branch for weeks
                            before a release is cut. A cut release can sit in CI for hours. A
                            registry can hold the release for moderation. None of this is
                            exotic; all of it is invisible to anyone typing <code>pip install
                                --upgrade</code> and reading "latest stable."
                        </p>
                    </div>
                </div>

                <div
                    class="layer-card"
                    :class="{ 'layer-card--open': isLayerExpanded(8) }"
                    :data-layer-id="8"
                    :style="{ '--layer-color': getLayer(8).color }"
                >
                    <button
                        type="button"
                        class="layer-card__header"
                        :aria-expanded="isLayerExpanded(8)"
                        aria-controls="layer-8-body"
                        @click="toggleLayer(8)"
                    >
                        <span class="layer-card__num">L{{ getLayer(8).id }}</span>
                        <span class="layer-card__title-block">
                            <span class="layer-card__title">{{ getLayer(8).title }}</span>
                            <span class="layer-card__abstract">{{ getLayer(8).abstract }}</span>
                        </span>
                        <VIcon
                            class="layer-card__chevron"
                            size="22"
                        >
                            {{ isLayerExpanded(8) ? 'mdi-chevron-up' : 'mdi-chevron-down' }}
                        </VIcon>
                    </button>
                    <div
                        v-show="isLayerExpanded(8)"
                        id="layer-8-body"
                        class="layer-card__body"
                    >
                        <h3 class="subsection-title">
                            Layer 8: Package repositories, the proxy, the cache, the software firewall, the commercial gate
                        </h3>

                        <p class="prose">
                            Above the registry sits the layer most enterprise teams insert
                            between themselves and the public internet: a private package
                            repository. JFrog Artifactory, Sonatype Nexus, Cloudsmith, GitHub
                            Packages-as-proxy, Verdaccio, GitLab Package Registry, internal
                            mirrors maintained by platform teams. Its job is to cache, to
                            control, to audit, to license-check, to vulnerability-scan, and to
                            act as a software firewall between "what got published on the
                            internet" and "what our builds can install." It is the part of the
                            supply chain the customer's own org controls, and that is where it
                            becomes its own bottleneck.
                        </p>

                        <p class="prose">
                            The proxy turns into the choke point. The repository's policies
                            decide when a patched version is allowed through. A "hold new
                            versions for 14 days for security review" policy is common in
                            regulated industries, financial services, health systems, defence
                            primes. Even a same-day registry publish is, under that policy, at
                            least two weeks from being installable in your environment. Some
                            configurations require manual per-version approval. The patch
                            exists upstream; the patch exists at the registry; the patch is
                            being held by the proxy. The customer's own infrastructure team is
                            the layer between the customer and the fix.
                        </p>

                        <p class="prose">
                            The same cache cuts the other way too, depending on which
                            direction the attack is coming from. A proxy holds copies of every
                            package it has previously fetched. When a registry removes a
                            malicious version, npm has now yanked thousands, including the
                            colors.js / faker.js sabotage releases, the rest-client hijack
                            version, and a steady stream of typosquats, the package is gone
                            from the registry. It is not gone from your proxy's cache. The
                            cache will keep serving it to every build that asks, indefinitely,
                            until someone deletes the entry by hand. The same is true for
                            vulnerable versions a maintainer has unpublished or marked yanked:
                            the registry says the version no longer exists; the cache says it
                            does and hands it over. The world is safer; the cached side of the
                            world is not.
                        </p>

                        <p class="prose">
                            The contradiction is the part that's worth holding still for. The
                            proxy's patching delay, the "hold for 14 days" rule that
                            obstructs your access to a critical fix, is the exact same
                            property that protects you from automatically pulling a malicious
                            version published two hours ago and yanked an hour later. The
                            cache that re-serves removed malware is the cache that, the
                            previous Tuesday, did not yet have a freshly-published malicious
                            release to give you. Each strategy is, demonstrably, a solution to
                            the other's weakness. Each introduces a new weakness the world did
                            not otherwise have to give you. The honest operational answer is
                            different policies per channel, fast-pull for security fixes,
                            quarantine-hold for first-time-seen versions, automatic eviction
                            on registry yank, and almost nobody runs it that way. Most teams
                            apply one set of rules to the whole proxy and discover which
                            weakness they bought only when something goes wrong.
                        </p>

                        <p class="prose">
                            Commercial proxies are slower still. Broadcom's
                            <strong>Tanzu</strong> (the rebranded Pivotal / VMware Tanzu
                            Application Service) ships container workloads as
                            <em>buildpacks</em> layered onto <em>stemcells</em>, a Cloud
                            Foundry-derived base OS image. A CVE in a stemcell-bundled binary
                            requires Broadcom to rebuild the stemcell, customers to roll their
                            stemcell across their foundation, and the platform to redeploy
                            every running application. Buildpack-level patching is similar:
                            Broadcom publishes a new buildpack, customers run a deployment
                            cycle to pick it up, and the cycle is rate-limited by maintenance
                            windows. The cumulative latency is measured in weeks to months for
                            security patches. Compared to <code>apt-get upgrade</code>, it is
                            an order of magnitude slower distribution channel.
                        </p>

                        <p class="prose">
                            <strong>Red Hat UBI</strong> in OpenShift is the most pernicious
                            example because the misdirection is structural. The Universal Base
                            Image is Red Hat's vendor-branded container base, marketed as the
                            secure choice for enterprise containers, and used as the default in
                            OpenShift's managed-build patterns, Source-to-Image (s2i),
                            OpenShift Builds, and any flow where the platform consumes your
                            source rather than your pre-built image. In a self-managed
                            deployment, you control when to rebuild your image off a newer UBI
                            tag. In a managed OpenShift build, you don't. Your code is written
                            and tested against your local container; your CI scanner reports
                            the base as patched. At runtime, the platform pulls a UBI on its
                            schedule, bundles your code in, and runs the result. The runtime
                            scanner reports the base has CVEs. Both scanners are correct. The
                            base image in your repository is not the base image that's running
                            in production, and the customer didn't know that layer existed.
                        </p>

                        <p class="prose">
                            The list of platforms doing this keeps growing. AWS ECS and
                            Fargate, GCP Cloud Run, Azure Container Apps,
                            <strong>Crossplane</strong>, <strong>Heroku</strong>, Google
                            <strong>Anthos</strong>, <strong>Cloudflare Workers</strong>,
                            Vercel, Netlify, Supabase. Every new managed platform adds another
                            place where the customer's container is one input and the runtime
                            image is the vendor's choice. The patching cadence of that runtime
                            image lives somewhere between <em>marketed</em> and
                            <em>audited</em>, and the gap between the two is reliably wider
                            than the marketing implies.
                        </p>

                        <p class="prose">
                            These vendors <em>could</em> patch better than self-managed
                            customers. They have economies of scale, dedicated security teams,
                            telemetry across the fleet, and an ability to push fixes without
                            negotiating maintenance windows with every customer. Many of them
                            choose not to. The SLAs they market do not survive contact with
                            their internal incident logs. Anyone who's seen a reverse shell get
                            popped under NDA after a bug-bounty submission knows the shape: the
                            marketing says "patched within hours of disclosure", the audit log
                            says "patched within weeks of being told a customer was about to
                            escalate", and the gap is structural, not exceptional. The emperor
                            has no clothes; the NDA prevents anyone from saying so on the
                            record.
                        </p>
                    </div>
                </div>

                <p class="prose">
                    Eight layers, every one of them with its own clock, its own policy,
                    its own quiet failure modes. None of it is academic. Every one of
                    these examples shipped in the last two years; every one of them is
                    happening right now to a fleet somewhere. Which leaves the question
                    this article has been deferring since its first paragraph: if the
                    catalogue can no longer describe the patch, and the chain cannot
                    deliver it on any schedule you control, what is a defender actually
                    supposed to do? The last section is the answer Vulnesis builds.
                </p>
            </div>
        </section>

        <section
            ref="solutionRef"
            class="mk-section prose-section mk-section--sand"
            :class="{ 'animate-in': solutionVisible }"
            data-band="sand"
        >
            <div class="mk-wrap art-flow">
                <div class="section-eyebrow">
                    The fix that scales
                </div>
                <h2 class="section-title">
                    How Vulnesis re-builds the record the catalogue stopped maintaining
                </h2>

                <p class="prose">
                    Everything above this line is diagnosis. The catalogue that "just
                    patch" assumes is healthy is not: NVD enriches a shrinking minority of
                    records, CISA's ADP stopped adding CPE, the KEV catalogue is thinning
                    as CISA loses staff, and the fix itself has to survive eight
                    propagation layers before a defender can apply it. A person with an
                    opinion stops here, at "the system is broken." The rest of this
                    section is what an auto-electrician does instead.
                </p>

                <p class="prose">
                    Vulnesis's answer is not another opinion about how teams should
                    patch. It is a vulnerability database built on the assumption that no
                    single authority will do the enrichment for you any more. It does two
                    things. It ingests the patch sources <em>directly</em>, not NVD's
                    summary of them, the vendor and distro feeds themselves, so the record
                    carries the fix as the people who shipped it described it. And it
                    re-adds, mechanically and every day, the enrichment the authorities
                    have stopped maintaining: the CPE and package identity, the fixed
                    versions, the exploit and malware intelligence, the detection content,
                    the scoring, and the cloud-resource mapping.
                </p>

                <p class="prose">
                    What follows is what that looks like, source by source and field by
                    field. None of it removes the need to patch. It makes "patch" a
                    sentence a defender can act on, and gives the teams who cannot patch
                    yet something to do in the meantime.
                </p>

                <h3 class="subsection-title">
                    Every patch source, ingested at the source
                </h3>

                <p class="prose">
                    If you run Red Hat, the record carries the <strong>RHSA</strong>
                    advisory and the exact RHEL package NVR that fixes the CVE. If you run
                    Ubuntu, it carries the <strong>USN</strong> and the
                    <code>+esm</code> or <code>+debNuN</code> build. SUSE, AlmaLinux,
                    Amazon Linux, Broadcom's Photon, Alibaba Cloud Linux, each distro's
                    own advisory, on each distro's own version scheme, because, as Layer 2
                    established, the upstream version string is the wrong identifier for a
                    backported fix. Across national CERTs, distributions, cloud-vendor
                    OSes, vendor PSIRTs, ecosystem advisory databases and intelligence
                    feeds, the VDB ingests <strong>{{ totalSourceCount }}+ distinct
                        sources</strong>.
                </p>

                <p class="prose">
                    The point of ingesting the vendor feed rather than NVD's copy of it is
                    fidelity. NVD never uses the schema's explicit fixed-version field,
                    and for roughly half its records carries no version boundary at all;
                    the RHSA states the fixed version outright. NVD stopped attaching
                    CPE; the CSAF advisory from the vendor carries product identity. By
                    going to the source, the record can answer the one question "just
                    patch" most needs, and that the CVE record increasingly cannot:
                    which version makes the exposure go away.
                </p>

                <div class="source-groups">
                    <div
                        v-for="g in PATCH_SOURCE_GROUPS"
                        :key="g.id"
                        class="source-group"
                        :style="{ '--group-color': g.color }"
                    >
                        <div class="source-group__title">
                            {{ g.title }}
                        </div>
                        <div class="source-group__blurb">
                            {{ g.blurb }}
                        </div>
                        <div class="source-chips">
                            <span
                                v-for="s in (showAllSources ? g.sources : g.sources.slice(0, 6))"
                                :key="s"
                                class="source-chip"
                            >
                                {{ s }}
                            </span>
                            <span
                                v-if="!showAllSources && g.sources.length > 6"
                                class="source-group__more"
                            >
                                +{{ g.sources.length - 6 }} more
                            </span>
                        </div>
                    </div>
                </div>

                <button
                    type="button"
                    class="source-toggle"
                    @click="toggleAllSources"
                >
                    <VIcon size="16">
                        {{ showAllSources ? 'mdi-chevron-up' : 'mdi-chevron-down' }}
                    </VIcon>
                    {{ showAllSources ? 'Show fewer' : `Show all ${totalSourceCount} sources` }}
                </button>

                <p class="prose">
                    Ingestion without gates would just relocate the chaos. Every record
                    runs the same quality checks: schema predicates against the CVE 5.1.1
                    structure, alias consolidation so the same flaw arriving as a CVE, a
                    GHSA, a PYSEC, a RUSTSEC and a distro ID becomes <em>one</em> record
                    rather than five, and affected-version ranges cross-checked against
                    the live package registry, so a "fixed in 8.4.0" claim is verified
                    against what npm, PyPI or Maven actually published. The
                    <a
                        href="/articles/vendor-disclosure-trends"
                        @click.prevent="go('/articles/vendor-disclosure-trends')"
                    >vendor disclosure trends</a>
                    article shows why the alias step matters: GHSA alone now outpaces CVE,
                    and a record keyed only to a CVE ID is already missing data.
                </p>

                <div class="layer-overview">
                    <div class="layer-overview__row">
                        <div class="layer-overview__rail-label">
                            Enrichment, what we add to every record
                        </div>
                        <div class="layer-overview__tiles">
                            <button
                                v-for="cap in enrichCaps"
                                :key="cap.id"
                                type="button"
                                class="layer-overview__tile"
                                :style="{ '--layer-color': cap.color }"
                                :aria-label="`${cap.title}. ${cap.abstract}. Open this card.`"
                                @click="goToCap(cap.id)"
                            >
                                <VIcon
                                    class="cap-tile__icon"
                                    :style="{ color: cap.color }"
                                    size="20"
                                >
                                    {{ cap.icon }}
                                </VIcon>
                                <span class="layer-overview__title">{{ cap.title }}</span>
                                <span class="layer-overview__abstract">{{ cap.abstract }}</span>
                            </button>
                        </div>
                    </div>
                    <div class="layer-overview__row">
                        <div class="layer-overview__rail-label">
                            Outcomes, what that enrichment unlocks
                        </div>
                        <div class="layer-overview__tiles">
                            <button
                                v-for="cap in outcomeCaps"
                                :key="cap.id"
                                type="button"
                                class="layer-overview__tile"
                                :style="{ '--layer-color': cap.color }"
                                :aria-label="`${cap.title}. ${cap.abstract}. Open this card.`"
                                @click="goToCap(cap.id)"
                            >
                                <VIcon
                                    class="cap-tile__icon"
                                    :style="{ color: cap.color }"
                                    size="20"
                                >
                                    {{ cap.icon }}
                                </VIcon>
                                <span class="layer-overview__title">{{ cap.title }}</span>
                                <span class="layer-overview__abstract">{{ cap.abstract }}</span>
                            </button>
                        </div>
                    </div>
                    <div class="layer-overview__controls">
                        <button
                            type="button"
                            class="layer-overview__control"
                            @click="expandAllCaps"
                        >
                            Expand all
                        </button>
                        <span class="layer-overview__control-sep">·</span>
                        <button
                            type="button"
                            class="layer-overview__control"
                            @click="collapseAllCaps"
                        >
                            Collapse all
                        </button>
                    </div>
                </div>

                <h3 class="subsection-title">
                    Enrichment: what we add to every record
                </h3>

                <div
                    class="layer-card"
                    :class="{ 'layer-card--open': isCapExpanded('vex') }"
                    data-cap-id="vex"
                    :style="{ '--layer-color': getCap('vex').color }"
                >
                    <button
                        type="button"
                        class="layer-card__header"
                        :aria-expanded="isCapExpanded('vex')"
                        aria-controls="cap-vex-body"
                        @click="toggleCap('vex')"
                    >
                        <VIcon
                            class="cap-card__icon"
                            :style="{ color: getCap('vex').color }"
                            size="22"
                        >
                            {{ getCap('vex').icon }}
                        </VIcon>
                        <span class="layer-card__title-block">
                            <span class="layer-card__title">{{ getCap('vex').title }}</span>
                            <span class="layer-card__abstract">{{ getCap('vex').abstract }}</span>
                        </span>
                        <VIcon
                            class="layer-card__chevron"
                            size="22"
                        >
                            {{ isCapExpanded('vex') ? 'mdi-chevron-up' : 'mdi-chevron-down' }}
                        </VIcon>
                    </button>
                    <div
                        v-show="isCapExpanded('vex')"
                        id="cap-vex-body"
                        class="layer-card__body"
                    >
                        <h3 class="subsection-title">
                            VEX: turning a finding into an answerable question
                        </h3>
                        <p class="prose">
                            A scanner finding is a question, not a verdict: "this image
                            contains a version range associated with CVE-XXXX." VEX,
                            Vulnerability Exploitability eXchange, is the machine-readable
                            answer. The VDB ingests OpenVEX statements published by vendors,
                            Docker Hardened Images among them, so a record can carry a
                            <code>not_affected</code> verdict with a justification before
                            the finding ever reaches a human.
                        </p>
                        <p class="prose">
                            It also generates VEX from triage. When an analyst rules a CVE
                            not-affected, fixed, or risk-accepted, that judgement leaves the
                            platform as a CycloneDX or OpenVEX attestation a downstream
                            consumer, or an auditor, can verify, rather than dying in a
                            ticket comment.
                        </p>
                        <p class="prose">
                            VEX is what stops the propagation chain's noise from becoming
                            the defender's workload. Layer 2 showed a Debian backport that a
                            naive scanner reads as unpatched; a VEX statement keyed to the
                            distro's build records the truth in a form the scanner consumes
                            automatically, so a human never has to re-litigate it.
                        </p>
                    </div>
                </div>

                <div
                    class="layer-card"
                    :class="{ 'layer-card--open': isCapExpanded('scoring') }"
                    data-cap-id="scoring"
                    :style="{ '--layer-color': getCap('scoring').color }"
                >
                    <button
                        type="button"
                        class="layer-card__header"
                        :aria-expanded="isCapExpanded('scoring')"
                        aria-controls="cap-scoring-body"
                        @click="toggleCap('scoring')"
                    >
                        <VIcon
                            class="cap-card__icon"
                            :style="{ color: getCap('scoring').color }"
                            size="22"
                        >
                            {{ getCap('scoring').icon }}
                        </VIcon>
                        <span class="layer-card__title-block">
                            <span class="layer-card__title">{{ getCap('scoring').title }}</span>
                            <span class="layer-card__abstract">{{ getCap('scoring').abstract }}</span>
                        </span>
                        <VIcon
                            class="layer-card__chevron"
                            size="22"
                        >
                            {{ isCapExpanded('scoring') ? 'mdi-chevron-up' : 'mdi-chevron-down' }}
                        </VIcon>
                    </button>
                    <div
                        v-show="isCapExpanded('scoring')"
                        id="cap-scoring-body"
                        class="layer-card__body"
                    >
                        <h3 class="subsection-title">
                            Scoring: what we gather, and what we add
                        </h3>
                        <p class="prose">
                            <strong>Gathered.</strong> The VDB collects every score a CVE
                            might carry: CVSS v2, v3.0, v3.1 and v4.0; FIRST.org's EPSS
                            exploitation probability; Coalition's CESS; and SSVC decision
                            outcomes. Where a CNA self-scored, that vector is kept; where
                            NVD scored, that is kept too. The record shows them side by
                            side rather than collapsing them to a single contested number.
                        </p>
                        <p class="prose">
                            <strong>Added.</strong> The NVD deep-dive above showed CVSS is
                            the one enrichment that survived, and also that a third of
                            recent records carry no applicability data at all. So the VDB
                            adds scoring of its own. CWSS, the Common Weakness Scoring
                            System, scores the weakness behind the CVE when the CVE itself
                            is unscored. A CWE-to-CVSS inference fills a base score for the
                            records a CNA declined to score, the Linux kernel CNA, curl,
                            and a growing list per Layer 4. And the
                            <code>x_vulnetix_crit</code> Criticality score folds
                            exploitation evidence, attack-vector data and asset context
                            into one prioritisation number.
                        </p>
                        <p class="prose">
                            The reason to add scoring rather than wait for it is Layer 4's
                            AWS example. AWS gates kernel-CVE backports on CVSS ≥ 7.0, a
                            threshold that silently fails open when nobody scored the CVE.
                            A record that arrives unscored drops out of every
                            severity-gated policy downstream of it. Re-scoring is not
                            cosmetic; it is what keeps those policies running at all.
                        </p>
                    </div>
                </div>

                <div
                    class="layer-card"
                    :class="{ 'layer-card--open': isCapExpanded('exploits') }"
                    data-cap-id="exploits"
                    :style="{ '--layer-color': getCap('exploits').color }"
                >
                    <button
                        type="button"
                        class="layer-card__header"
                        :aria-expanded="isCapExpanded('exploits')"
                        aria-controls="cap-exploits-body"
                        @click="toggleCap('exploits')"
                    >
                        <VIcon
                            class="cap-card__icon"
                            :style="{ color: getCap('exploits').color }"
                            size="22"
                        >
                            {{ getCap('exploits').icon }}
                        </VIcon>
                        <span class="layer-card__title-block">
                            <span class="layer-card__title">{{ getCap('exploits').title }}</span>
                            <span class="layer-card__abstract">{{ getCap('exploits').abstract }}</span>
                        </span>
                        <VIcon
                            class="layer-card__chevron"
                            size="22"
                        >
                            {{ isCapExpanded('exploits') ? 'mdi-chevron-up' : 'mdi-chevron-down' }}
                        </VIcon>
                    </button>
                    <div
                        v-show="isCapExpanded('exploits')"
                        id="cap-exploits-body"
                        class="layer-card__body"
                    >
                        <h3 class="subsection-title">
                            Exploit intelligence, collected not inferred
                        </h3>
                        <p class="prose">
                            "Is there an exploit" is a question most pipelines answer by
                            proxy, a high CVSS, a frightening description. The VDB answers
                            it by collection. It links the actual artefacts: ExploitDB
                            entries, Metasploit modules, ProjectDiscovery Nuclei templates,
                            Nmap NSE scripts, public GitHub proof-of-concept repositories,
                            and archive sources down to 0day.today. MISP Galaxy mappings tie
                            a CVE to the threat actors and tooling known to use it.
                        </p>
                        <p class="prose">
                            The distinction the NVD section drew, a CVE with a public PoC
                            versus a CVE under active mass exploitation, is only drawable if
                            you hold both halves. Exploit collection is the first half: code
                            exists, weaponisation is possible. The Vulnesis KEV card below
                            is the second: the code is being used.
                        </p>
                        <p class="prose">
                            Collected, not guessed, also means the absence of an exploit is
                            informative. A CVE with a year of history and no public exploit
                            artefact anywhere is a genuinely different risk from one with a
                            Metasploit module shipped the week of disclosure, and a defender
                            triaging a backlog can finally tell the two apart.
                        </p>
                    </div>
                </div>

                <div
                    class="layer-card"
                    :class="{ 'layer-card--open': isCapExpanded('malware') }"
                    data-cap-id="malware"
                    :style="{ '--layer-color': getCap('malware').color }"
                >
                    <button
                        type="button"
                        class="layer-card__header"
                        :aria-expanded="isCapExpanded('malware')"
                        aria-controls="cap-malware-body"
                        @click="toggleCap('malware')"
                    >
                        <VIcon
                            class="cap-card__icon"
                            :style="{ color: getCap('malware').color }"
                            size="22"
                        >
                            {{ getCap('malware').icon }}
                        </VIcon>
                        <span class="layer-card__title-block">
                            <span class="layer-card__title">{{ getCap('malware').title }}</span>
                            <span class="layer-card__abstract">{{ getCap('malware').abstract }}</span>
                        </span>
                        <VIcon
                            class="layer-card__chevron"
                            size="22"
                        >
                            {{ isCapExpanded('malware') ? 'mdi-chevron-up' : 'mdi-chevron-down' }}
                        </VIcon>
                    </button>
                    <div
                        v-show="isCapExpanded('malware')"
                        id="cap-malware-body"
                        class="layer-card__body"
                    >
                        <h3 class="subsection-title">
                            Malware samples and indicators of compromise
                        </h3>
                        <p class="prose">
                            Layer 7 made the point that the registry's worst failure mode is
                            not a missing patch but a present malicious release. The VDB
                            tracks that directly. It ingests the OpenSSF Malicious Packages
                            dataset and the reports we receive from OpenSourceMalware, a
                            threat intelligence service run by OSM Security, Inc. They cover
                            the npm and PyPI compromises of 2026 that Layer 7 described, among
                            them the TeamPCP campaigns and the Shai-Hulud worm.
                        </p>
                        <p class="prose">
                            For exploited CVEs it carries indicators: CrowdSec community
                            sightings, Shadowserver scan and honeypot telemetry, and MISP
                            Galaxy's actor and campaign mappings. These are what turn "this
                            CVE is bad" into "this CVE is being used, from these networks,
                            by this campaign", the inputs a SOC needs to write a blocklist,
                            not just a ticket.
                        </p>
                        <p class="prose">
                            It is also the half of the supply-chain problem the CVE program
                            structurally cannot cover. As Layer 7's Hawk case showed, a
                            hijacked-but-still-published package often gets no CVE at all.
                            A malware feed does not wait for an identifier; it records the
                            sample.
                        </p>
                    </div>
                </div>

                <div
                    class="layer-card"
                    :class="{ 'layer-card--open': isCapExpanded('rules') }"
                    data-cap-id="rules"
                    :style="{ '--layer-color': getCap('rules').color }"
                >
                    <button
                        type="button"
                        class="layer-card__header"
                        :aria-expanded="isCapExpanded('rules')"
                        aria-controls="cap-rules-body"
                        @click="toggleCap('rules')"
                    >
                        <VIcon
                            class="cap-card__icon"
                            :style="{ color: getCap('rules').color }"
                            size="22"
                        >
                            {{ getCap('rules').icon }}
                        </VIcon>
                        <span class="layer-card__title-block">
                            <span class="layer-card__title">{{ getCap('rules').title }}</span>
                            <span class="layer-card__abstract">{{ getCap('rules').abstract }}</span>
                        </span>
                        <VIcon
                            class="layer-card__chevron"
                            size="22"
                        >
                            {{ isCapExpanded('rules') ? 'mdi-chevron-up' : 'mdi-chevron-down' }}
                        </VIcon>
                    </button>
                    <div
                        v-show="isCapExpanded('rules')"
                        id="cap-rules-body"
                        class="layer-card__body"
                    >
                        <h3 class="subsection-title">
                            Detection rules: what to do when you cannot patch yet
                        </h3>
                        <p class="prose">
                            Every layer of the propagation chain is a reason a patch has not
                            landed: the maintainer has not released, the distro has not
                            backported, the proxy is holding it for 14 days, the managed
                            platform has not rebuilt. In every one of those windows the
                            vulnerability is real and the fix is unreachable. The VDB's
                            answer is detection content.
                        </p>
                        <p class="prose">
                            For each CVE where it exists, the record links Snort and
                            Suricata IDS/IPS rules, from the community and Emerging Threats
                            rulesets, YARA signatures, and ProjectDiscovery Nuclei
                            templates. A SOC that cannot patch can still deploy the IDS rule
                            to alert on exploitation attempts, run the YARA signature across
                            its estate to hunt for compromise that already happened, and use
                            the Nuclei template to confirm whether a given host is actually
                            exposed rather than merely flagged.
                        </p>
                        <p class="prose">
                            This is the practical content of "compensating control", a
                            phrase auditors love and tooling rarely supplies. The patch is
                            still the goal. The detection rule is what carries the risk
                            through the weeks the propagation chain takes to deliver it,
                            and it is the difference between a maintenance window you
                            schedule and an incident you discover.
                        </p>
                    </div>
                </div>

                <div
                    class="layer-card"
                    :class="{ 'layer-card--open': isCapExpanded('attack') }"
                    data-cap-id="attack"
                    :style="{ '--layer-color': getCap('attack').color }"
                >
                    <button
                        type="button"
                        class="layer-card__header"
                        :aria-expanded="isCapExpanded('attack')"
                        aria-controls="cap-attack-body"
                        @click="toggleCap('attack')"
                    >
                        <VIcon
                            class="cap-card__icon"
                            :style="{ color: getCap('attack').color }"
                            size="22"
                        >
                            {{ getCap('attack').icon }}
                        </VIcon>
                        <span class="layer-card__title-block">
                            <span class="layer-card__title">{{ getCap('attack').title }}</span>
                            <span class="layer-card__abstract">{{ getCap('attack').abstract }}</span>
                        </span>
                        <VIcon
                            class="layer-card__chevron"
                            size="22"
                        >
                            {{ isCapExpanded('attack') ? 'mdi-chevron-up' : 'mdi-chevron-down' }}
                        </VIcon>
                    </button>
                    <div
                        v-show="isCapExpanded('attack')"
                        id="cap-attack-body"
                        class="layer-card__body"
                    >
                        <h3 class="subsection-title">
                            Attack-vector data: how the vulnerability is actually used
                        </h3>
                        <p class="prose">
                            A CVE describes a defect. MITRE ATT&amp;CK describes what an
                            adversary does with it. The VDB maps CVEs to ATT&amp;CK
                            techniques, via MISP Galaxy and exploitation intelligence, so a
                            record carries not just "what is broken" but "which tactic this
                            enables", initial access, privilege escalation, lateral
                            movement, impact.
                        </p>
                        <p class="prose">
                            That mapping is an input, not just an output. Attack-vector
                            data, is the flaw network-reachable, does it need
                            authentication, does it need user interaction, feeds the CWSS
                            and Criticality scoring described above. It is how a record
                            earns a defensible priority when its CVSS is missing entirely:
                            the score is computed from how the weakness is reached and what
                            it grants, not inherited from a catalogue field nobody filled.
                        </p>
                        <p class="prose">
                            For a defender it closes the loop between vulnerability
                            management and detection engineering. A CVE mapped to a
                            technique is a CVE you can line up against the ATT&amp;CK
                            coverage your SOC already measures, and decide whether this
                            one widens a gap you are otherwise blind to.
                        </p>
                    </div>
                </div>

                <h3 class="subsection-title">
                    Outcomes: what that enrichment unlocks
                </h3>

                <div
                    class="layer-card"
                    :class="{ 'layer-card--open': isCapExpanded('fidelity') }"
                    data-cap-id="fidelity"
                    :style="{ '--layer-color': getCap('fidelity').color }"
                >
                    <button
                        type="button"
                        class="layer-card__header"
                        :aria-expanded="isCapExpanded('fidelity')"
                        aria-controls="cap-fidelity-body"
                        @click="toggleCap('fidelity')"
                    >
                        <VIcon
                            class="cap-card__icon"
                            :style="{ color: getCap('fidelity').color }"
                            size="22"
                        >
                            {{ getCap('fidelity').icon }}
                        </VIcon>
                        <span class="layer-card__title-block">
                            <span class="layer-card__title">{{ getCap('fidelity').title }}</span>
                            <span class="layer-card__abstract">{{ getCap('fidelity').abstract }}</span>
                        </span>
                        <VIcon
                            class="layer-card__chevron"
                            size="22"
                        >
                            {{ isCapExpanded('fidelity') ? 'mdi-chevron-up' : 'mdi-chevron-down' }}
                        </VIcon>
                    </button>
                    <div
                        v-show="isCapExpanded('fidelity')"
                        id="cap-fidelity-body"
                        class="layer-card__body"
                    >
                        <h3 class="subsection-title">
                            Higher fidelity for the scanners you already run
                        </h3>
                        <p class="prose">
                            Most teams do not need another scanner. They need the scanners
                            they have, Trivy, Grype, Snyk, the cloud-provider built-ins, to
                            stop missing real vulnerabilities and stop crying wolf on fixed
                            ones. Both failures have the same root cause, established across
                            the NVD deep-dive: scanners match on CPE and package identity,
                            and those fields are now absent from a third of recent CVE
                            records.
                        </p>
                        <p class="prose">
                            The VDB re-adds them. Package name and ecosystem, repository,
                            fixed and affected version ranges, CPE applicability, the
                            CNA-container and configuration fields the NVD deep-dive counted
                            as missing, are reconstructed from the vendor and distro feeds
                            and cross-checked against live registries. A scanner consuming
                            the enriched record matches the backported Debian build from
                            Layer 2 instead of failing the version compare; it stops
                            flagging a fixed package because it finally has the
                            fixed-version boundary; it stops missing a vulnerable one
                            because the CPE is finally present.
                        </p>
                        <p class="prose">
                            The fidelity gain is not a Vulnesis scanner beating yours. It is
                            your scanner, fed a record that can actually be matched, doing
                            the job it was always supposed to do.
                        </p>
                    </div>
                </div>

                <div
                    class="layer-card"
                    :class="{ 'layer-card--open': isCapExpanded('crit') }"
                    data-cap-id="crit"
                    :style="{ '--layer-color': getCap('crit').color }"
                >
                    <button
                        type="button"
                        class="layer-card__header"
                        :aria-expanded="isCapExpanded('crit')"
                        aria-controls="cap-crit-body"
                        @click="toggleCap('crit')"
                    >
                        <VIcon
                            class="cap-card__icon"
                            :style="{ color: getCap('crit').color }"
                            size="22"
                        >
                            {{ getCap('crit').icon }}
                        </VIcon>
                        <span class="layer-card__title-block">
                            <span class="layer-card__title">{{ getCap('crit').title }}</span>
                            <span class="layer-card__abstract">{{ getCap('crit').abstract }}</span>
                        </span>
                        <VIcon
                            class="layer-card__chevron"
                            size="22"
                        >
                            {{ isCapExpanded('crit') ? 'mdi-chevron-up' : 'mdi-chevron-down' }}
                        </VIcon>
                    </button>
                    <div
                        v-show="isCapExpanded('crit')"
                        id="cap-crit-body"
                        class="layer-card__body"
                    >
                        <h3 class="subsection-title">
                            CRIT: cloud-native resource identification
                        </h3>
                        <p class="prose">
                            A Cloud Security Posture Management tool checks configuration:
                            is the bucket public, is the security group open, is encryption
                            on. What it has never been able to do is tell you that a
                            specific running cloud resource is <em>vulnerable</em>, because
                            the CVE record and the cloud resource are described in two
                            different languages, and nothing translated between them.
                        </p>
                        <p class="prose">
                            CRIT records are that translation. For a given CVE, a CRIT
                            record maps the vulnerability onto the cloud-native resources it
                            actually affects, the AWS, GCP, Azure, Cloudflare, Oracle,
                            Salesforce, SAP and ServiceNow services and resource types, with
                            the lifecycle and shared-responsibility context that says who
                            can fix it and how the fix propagates: automatically, by version
                            bump, or only by rebuild-and-redeploy.
                        </p>
                        <p class="prose">
                            Fed CRIT data, a CSPM stops being a config checker. It can point
                            at a running Lambda function, a Fargate task, a managed-runtime
                            workload, the exact Layer 6 cases this article called
                            structurally un-patchable from the customer side, and say not
                            "this is misconfigured" but "this resource is vulnerable, here
                            is the CVE, here is who owns the fix." Complete impact fidelity,
                            on cloud-native resource identity, is something posture tooling
                            could not do before, because the data to do it did not exist in
                            a form a CSPM could consume.
                        </p>
                    </div>
                </div>

                <div
                    class="layer-card"
                    :class="{ 'layer-card--open': isCapExpanded('eol') }"
                    data-cap-id="eol"
                    :style="{ '--layer-color': getCap('eol').color }"
                >
                    <button
                        type="button"
                        class="layer-card__header"
                        :aria-expanded="isCapExpanded('eol')"
                        aria-controls="cap-eol-body"
                        @click="toggleCap('eol')"
                    >
                        <VIcon
                            class="cap-card__icon"
                            :style="{ color: getCap('eol').color }"
                            size="22"
                        >
                            {{ getCap('eol').icon }}
                        </VIcon>
                        <span class="layer-card__title-block">
                            <span class="layer-card__title">{{ getCap('eol').title }}</span>
                            <span class="layer-card__abstract">{{ getCap('eol').abstract }}</span>
                        </span>
                        <VIcon
                            class="layer-card__chevron"
                            size="22"
                        >
                            {{ isCapExpanded('eol') ? 'mdi-chevron-up' : 'mdi-chevron-down' }}
                        </VIcon>
                    </button>
                    <div
                        v-show="isCapExpanded('eol')"
                        id="cap-eol-body"
                        class="layer-card__body"
                    >
                        <h3 class="subsection-title">
                            EOL checks and Patch Tuesday readiness
                        </h3>
                        <p class="prose">
                            Two timing problems the propagation chain creates, two answers.
                        </p>
                        <p class="prose">
                            <strong>End-of-life.</strong> A patch cannot reach an
                            unsupported runtime, there is no backport branch to carry it,
                            Layer 2's Universe-versus-Main gap, Layer 4's "no fix planned"
                            tiers. The VDB ingests endoflife.date and flags, on the record,
                            when an affected runtime or package version is past EOL or
                            approaching it. A finding against an EOL component is not a
                            patch ticket; it is a migration ticket, and labelling it
                            correctly is the difference between a fix that exists and one
                            that never will.
                        </p>
                        <p class="prose">
                            <strong>Patch Tuesday.</strong> The big vendor cycles are
                            predictable, and predictability is preparable. The VDB ingests
                            Microsoft's MSRC feed, Oracle's quarterly Critical Patch Update
                            and SAP's Security Patch Day the moment they publish, structured,
                            scored and cross-referenced against exploit and KEV status, so a
                            team walks into patch day with the affected-product list and the
                            priority order already assembled, instead of reverse-engineering
                            it from a PDF while the clock runs.
                        </p>
                    </div>
                </div>

                <div
                    class="layer-card"
                    :class="{ 'layer-card--open': isCapExpanded('vkev') }"
                    data-cap-id="vkev"
                    :style="{ '--layer-color': getCap('vkev').color }"
                >
                    <button
                        type="button"
                        class="layer-card__header"
                        :aria-expanded="isCapExpanded('vkev')"
                        aria-controls="cap-vkev-body"
                        @click="toggleCap('vkev')"
                    >
                        <VIcon
                            class="cap-card__icon"
                            :style="{ color: getCap('vkev').color }"
                            size="22"
                        >
                            {{ getCap('vkev').icon }}
                        </VIcon>
                        <span class="layer-card__title-block">
                            <span class="layer-card__title">{{ getCap('vkev').title }}</span>
                            <span class="layer-card__abstract">{{ getCap('vkev').abstract }}</span>
                        </span>
                        <VIcon
                            class="layer-card__chevron"
                            size="22"
                        >
                            {{ isCapExpanded('vkev') ? 'mdi-chevron-up' : 'mdi-chevron-down' }}
                        </VIcon>
                    </button>
                    <div
                        v-show="isCapExpanded('vkev')"
                        id="cap-vkev-body"
                        class="layer-card__body"
                    >
                        <h3 class="subsection-title">
                            Vulnesis KEV completes the KEV
                        </h3>
                        <p class="prose">
                            The KEV thread on the chart above tells the uncomfortable half
                            of this story. CISA's KEV catalogue was the industry's
                            exploitation signal of record. It launched in 2021, crossed a
                            thousand entries in 2023, and then CISA lost roughly a third of
                            its staff. A catalogue is only as fast as the team curating it,
                            and a slower exploitation catalogue is a wider blind spot.
                        </p>
                        <p class="prose">
                            Vulnesis KEV is not a competing authority. It is the evidence
                            the authority lists have not reached yet. An entry qualifies on
                            evidence, not endorsement: a direct assertion of exploitation
                            (a vendor's own exploitation-detected flag, a Project Zero
                            in-the-wild entry, a MISP sighting of type exploited, a named
                            ransomware campaign) stands alone; a CrowdSec or Shadowserver
                            sighting needs a second independent signal, another sensor
                            network or a working artefact such as a Snort rule, a Nuclei
                            template or a Metasploit module; and an artefact never qualifies
                            by itself. When CISA or ENISA does ratify a CVE, it graduates
                            <em>out</em> of Vulnesis KEV. The catalogue is, by design, only
                            the leading edge.
                        </p>
                        <p class="prose">
                            That is what "completes the KEV" means. The authority catalogues
                            remain correct; they are just slower than the exploitation they
                            describe, and getting slower. Vulnesis KEV is the interval
                            between a vulnerability being exploited and a government list
                            saying so, the interval a defender is otherwise blind in. The
                            <a
                                href="/articles/vulnetix-kev"
                                @click.prevent="go('/articles/vulnetix-kev')"
                            >Vulnesis KEV</a>
                            article sets out the qualifying logic in full.
                        </p>
                    </div>
                </div>

                <p class="prose">
                    A defender still has to patch. Nothing here removes that. What it
                    removes is the part this article spent eight layers on: the patch
                    issued against a record that cannot say to what, against a catalogue
                    that no longer enriches it, with no way to tell whether exploitation
                    has already started. "Just patch" was never wrong because patching is
                    wrong. It was wrong because it was said as though the patch, and the
                    data needed to act on it, were already in the defender's hands.
                    Putting them there is the whole job.
                </p>

                <p class="prose prose--muted">
                    Related reading on this site:
                    <a
                        href="/articles/vendor-disclosure-trends"
                        @click.prevent="go('/articles/vendor-disclosure-trends')"
                    >vendor disclosure trends</a> shows
                    that CVE is already a minority of the world's advisories;
                    <a
                        href="/articles/vulnetix-kev"
                        @click.prevent="go('/articles/vulnetix-kev')"
                    >Vulnesis KEV</a> tracks
                    the exploited vulnerabilities that the authority lists haven't reached
                    yet; and the
                    <a
                        href="/vulnerability-history"
                        @click.prevent="go('/vulnerability-history')"
                    >vulnerability program history page</a>
                    holds the deeper timeline of governance, standards, and CNAs from
                    1999 to today.
                </p>
            </div>
        </section>

        <MkCta
            eyebrow="The data, in your tooling"
            lede="Vulnesis VDB re-attaches what NVD dropped (fixed-version boundaries, CPE applicability, exploit-tier intelligence) and ingests every advisory the moment it's published. It is the disclosure pipeline &quot;just patch&quot; assumed you already had."
            location="article_just_patch"
            secondary-text="Sign up to VDB plans"
            secondary-to="/vdb"
        >
            <template #title>
                Patch against records that say <em>what to fix</em>
            </template>
        </MkCta>
    </SeoPageLayout>
</template>

<style lang="scss" scoped>
@use "@styles/marketing" as mk;

@include mk.all;

// Severity and caution text on light bands: the palette hue darkened toward ink so
// small text holds contrast. Fills and borders use the tokens themselves.
$coral-text: color-mix(in srgb, var(--vx-coral) 62%, var(--vx-ink));
$amber-text: color-mix(in srgb, var(--vx-sand-amber) 45%, var(--vx-ink));

.mk-hero__lede strong {
    color: var(--vx-mint);
    font-weight: 600;
}

// Bands fade up once as they enter the viewport.
.prose-section {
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

// Prose holds the 720px measure; charts, stat grids and the layer map break out
// to the full column.
.art-flow > :is(h2, h3, h4, p, .section-eyebrow, .category-prompt, .category-panel, .nvd-cluster, .source-toggle, .layer-card) {
    max-width: 720px;
    margin-inline: auto;
}

.art-stats { margin-bottom: 72px; }

.art-stat {
    display: flex;
    flex-direction: column;
    gap: 12px;
}

.art-stat__skeleton {
    display: inline-block;
    width: 120px;
    height: 36px;
    border-radius: 6px;
    background: mk.ink(8%);
}

.section-eyebrow {
    font-family: mk.$mono;
    font-size: 12px;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: mk.$mint-on-light;
    margin-bottom: 14px;
}

.section-title {
    font-family: mk.$display;
    font-size: 52px;
    font-weight: 400;
    line-height: 1.04;
    color: var(--vx-ink);
    margin-bottom: 24px;
    text-wrap: balance;

    @media (max-width: mk.$bp-md) { font-size: 42px; }
    @media (max-width: mk.$bp-sm) { font-size: 34px; }
}

.subsection-title {
    font-family: mk.$display;
    font-size: 34px;
    font-weight: 400;
    line-height: 1.1;
    color: var(--vx-ink);
    margin: 48px auto 16px;
    text-wrap: balance;

    @media (max-width: mk.$bp-sm) { font-size: 28px; }
}

.prose {
    font-size: 17px;
    line-height: 1.7;
    color: var(--vx-fg-muted);
    margin-bottom: 18px;

    &:last-child { margin-bottom: 0; }

    &--muted {
        color: var(--vx-fg-muted);
        font-size: 15px;
        margin-top: 32px;
        padding-top: 20px;
        border-top: 1px solid mk.$hair;
    }

    em {
        font-style: italic;
        color: var(--vx-ink);
    }

    code {
        font-family: mk.$mono;
        font-size: 0.88em;
        background: var(--vx-ink-05);
        color: var(--vx-ink);
        padding: 2px 6px;
        border-radius: 6px;
    }

    a {
        color: mk.$mint-on-light;
        text-decoration: underline;
        text-decoration-color: mk.mint(50%);
        text-underline-offset: 3px;
        cursor: pointer;

        &:hover { color: var(--vx-ink); }
    }
}


// Chart block, the spine of the page.
.chart-block {
    margin: 32px 0 36px;
    opacity: 0;
    transform: translateY(16px);
    transition: all 0.7s cubic-bezier(0.4, 0, 0.2, 1);

    &.animate-in {
        opacity: 1;
        transform: translateY(0);
    }
}

.chart-card {
    position: relative;
    border-radius: 16px;
    // overflow visible (overrides Vuetify VCard's default) so the annotation
    // tooltip can extend past the card's rounded boundary when an annotation
    // sits near the edge. The chart's own SVG remains bounded by its viewport.
    overflow: visible;
}

.chart-card__inner {
    padding: 28px 12px 8px;
}

// Subtle download affordance, faint at rest, opaque on hover.
.chart-csv-btn {
    position: absolute;
    top: 10px;
    right: 10px;
    z-index: 2;
    opacity: 0.45;
    transition: opacity 0.2s ease;

    &:hover,
    &:focus-visible {
        opacity: 1;
    }
}

.chart-legend {
    display: flex;
    flex-wrap: wrap;
    gap: 16px;
    justify-content: center;
    margin: 18px 0 8px;
}

.chart-legend__item {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    font-size: 0.82rem;
    font-weight: 600;
    color: var(--vx-fg-muted);
    letter-spacing: 0.02em;
}

.chart-legend__swatch {
    display: inline-block;
    width: 12px;
    height: 12px;
    border-radius: 6px;
}

.chart-caption {
    font-size: 0.85rem;
    color: mk.ink(55%);
    text-align: center;
    margin: 6px auto 0;
    max-width: 56ch;
    line-height: 1.55;
}

// Hidden-by-default deep-dive panels. Revealed when a reader clicks a
// vertical above; the chip takes the vertical's category colour (the same
// token as its chart marker) and names it, so the link never rests on colour.
.category-panel {
    position: relative;
    margin: 28px 0;

    .subsection-title {
        margin-top: 4px;
    }
}

.category-panel__chip {
    display: inline-block;
    font-family: mk.$mono;
    font-size: 11px;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    padding: 3px 10px;
    border-radius: 999px;
    color: var(--vx-ink);
    margin-bottom: 6px;

    .category-panel--nvd & { background: var(--vx-sand-amber); }
    .category-panel--cisa & { background: var(--vx-ink); color: var(--vx-cream); }
    .category-panel--kev & { background: var(--vx-coral); }
    .category-panel--epss & { background: var(--vx-mint); }
    .category-panel--gcve & { background: var(--vx-sand); }
    .category-panel--governance & { background: var(--vx-gray-500); }
}

// Placeholder shown when no vertical is selected, invites the reader to
// interact with the chart.
.category-prompt {
    display: flex;
    align-items: flex-start;
    gap: 12px;
    padding: 18px 22px;
    margin: 28px 0;
    border: 1px dashed mk.ink(18%);
    border-radius: 12px;
    color: var(--vx-fg-muted);
    font-size: 0.92rem;
    line-height: 1.55;
    background: mk.ink(2%);
}

.category-prompt__icon {
    color: mk.$mint-on-light;
    flex: 0 0 auto;
    margin-top: 2px;
}

// Transparent overlay hotspots, one per ApexCharts xaxis annotation. They
// sit above the chart canvas and capture mouseenter/mouseleave for the
// surrounding tooltip, because the SVG <text> annotation labels themselves
// only fire pointer events on their glyph bounding boxes.
.annotation-hotspot {
    position: absolute;
    z-index: 3;
    background: transparent;
    cursor: help;
    border-radius: 6px;
    outline: none;
    transition: background-color 0.15s ease;

    &:hover,
    &:focus-visible {
        background-color: color-mix(in srgb, var(--vx-mint-strong) 8%, transparent);
    }

    &:focus-visible {
        box-shadow: 0 0 0 2px color-mix(in srgb, var(--vx-mint-strong) 55%, transparent);
    }
}

// Per-annotation hover tooltip, positioned inside .chart-card via absolute.
// pointer-events: none lets the mouse pass through to the annotation; the
// source link inside re-enables pointer-events so it remains clickable.
.annotation-tooltip {
    position: absolute;
    // Sit above ApexCharts internal layers (annotations at z 4-5, markers up
    // to ~6) AND above the .chart-card boundary which we've opened to
    // overflow: visible, so the tooltip is visible when it extends past the
    // card edge.
    z-index: 50;
    transform: translateX(-50%);
    max-width: 320px;
    min-width: 240px;
    background: var(--vx-white);
    border-radius: 10px;
    box-shadow: var(--shadow-pop);
    border: 1px solid mk.ink(6%);
    pointer-events: none;
    overflow: hidden;

    &--above {
        transform: translate(-50%, -100%);
    }
}

.annotation-tooltip__head {
    padding: 6px 10px;
    display: flex;
    justify-content: space-between;
    align-items: center;
    color: var(--vx-white);
    font-size: 10px;
    font-weight: 700;
    letter-spacing: 0.06em;
    text-transform: uppercase;
}

.annotation-tooltip__category {
    opacity: 0.95;
}

.annotation-tooltip__date {
    opacity: 0.85;
    font-weight: 600;
}

.annotation-tooltip__body {
    padding: 10px 12px 12px;
}

.annotation-tooltip__label {
    font-weight: 700;
    font-size: 0.95rem;
    margin-bottom: 4px;
    color: var(--vx-ink);
    line-height: 1.3;
}

.annotation-tooltip__desc {
    font-size: 0.85rem;
    line-height: 1.5;
    color: mk.ink(72%);
}

.annotation-tooltip__source {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    margin-top: 10px;
    font-size: 0.78rem;
    font-weight: 600;
    color: mk.$mint-on-light;
    text-decoration: none;
    pointer-events: auto;

    &:hover {
        text-decoration: underline;
    }
}

.annotation-tooltip-enter-active,
.annotation-tooltip-leave-active {
    transition: opacity 0.15s ease, transform 0.15s ease;
}

.annotation-tooltip-enter-from,
.annotation-tooltip-leave-to {
    opacity: 0;
}

.annotation-tooltip-enter-from.annotation-tooltip--below,
.annotation-tooltip-leave-to.annotation-tooltip--below {
    transform: translateX(-50%) translateY(4px);
}

.annotation-tooltip-enter-from.annotation-tooltip--above,
.annotation-tooltip-leave-to.annotation-tooltip--above {
    transform: translate(-50%, -100%) translateY(-4px);
}

// Section 2 propagation-chain overview, at-a-glance summary of all eight
// layers, with two semantically-distinct rows for the chain (L1-6) and the
// parallel rails (L7-8). Each tile clicks through to the matching layer card.
.layer-overview {
    margin: 32px 0 40px;
    padding: 22px 22px 18px;
    border-radius: 16px;
    background: var(--vx-white);
    border: 1px solid mk.$hair-soft;
}

.layer-overview__row {
    margin-bottom: 18px;

    &:last-of-type {
        margin-bottom: 6px;
    }
}

.layer-overview__rail-label {
    font-size: 0.72rem;
    font-weight: 700;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: mk.ink(55%);
    margin-bottom: 10px;
}

.layer-overview__tiles {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(170px, 1fr));
    gap: 10px;
}

.layer-overview__tile {
    text-align: left;
    padding: 12px 12px 10px;
    border-radius: 12px;
    background: var(--vx-cream);
    border: 1px solid mk.$hair-soft;
    cursor: pointer;
    transition: transform 0.12s ease, box-shadow 0.15s ease, border-color 0.15s ease;
    display: flex;
    flex-direction: column;
    gap: 4px;
    font-family: inherit;

    &:hover,
    &:focus-visible {
        transform: translateY(-2px);
        box-shadow: var(--shadow-pop);
        outline: none;
    }
}

.layer-overview__num {
    font-size: 0.7rem;
    font-weight: 700;
    letter-spacing: 0.06em;
    color: var(--layer-color);
}

.layer-overview__title {
    font-size: 0.95rem;
    font-weight: 700;
    color: var(--vx-ink);
    line-height: 1.25;
}

.layer-overview__abstract {
    font-size: 0.8rem;
    line-height: 1.45;
    color: mk.ink(62%);
}

.layer-overview__controls {
    margin-top: 14px;
    display: flex;
    justify-content: flex-end;
    align-items: center;
    gap: 6px;
    font-size: 0.78rem;
}

.layer-overview__control {
    background: none;
    border: none;
    padding: 4px 8px;
    color: mk.$mint-on-light;
    cursor: pointer;
    font-weight: 600;
    border-radius: 6px;
    font-family: inherit;

    &:hover {
        background: color-mix(in srgb, var(--vx-mint-strong) 8%, transparent);
    }
}

.layer-overview__control-sep {
    color: mk.ink(30%);
}

// Collapsible per-layer cards, header is always visible (number + short
// title + abstract + chevron); body is hidden until expanded via toggle.
.layer-card {
    border: 1px solid mk.$hair-soft;
    border-radius: 14px;
    margin: 18px 0;
    overflow: hidden;
    background: var(--vx-white);
    transition: box-shadow 0.15s ease;

    &--open {
        box-shadow: var(--shadow-pop);
    }
}

.layer-card__header {
    display: flex;
    align-items: flex-start;
    gap: 12px;
    width: 100%;
    background: none;
    border: none;
    padding: 16px 18px;
    cursor: pointer;
    text-align: left;
    font-family: inherit;

    &:hover {
        background: mk.ink(2%);
    }

    &:focus-visible {
        outline: 2px solid var(--layer-color);
        outline-offset: -2px;
    }
}

.layer-card__num {
    font-size: 0.78rem;
    font-weight: 700;
    color: var(--layer-color);
    flex: 0 0 auto;
    padding-top: 2px;
    letter-spacing: 0.06em;
}

.layer-card__title-block {
    display: flex;
    flex-direction: column;
    gap: 4px;
    flex: 1 1 auto;
}

.layer-card__title {
    font-family: mk.$sans;
    font-size: 1.1rem;
    font-weight: 700;
    color: var(--vx-ink);
    line-height: 1.3;
}

.layer-card__abstract {
    font-size: 0.9rem;
    line-height: 1.55;
    color: mk.ink(65%);
}

.layer-card__chevron {
    flex: 0 0 auto;
    color: mk.ink(45%);
    margin-top: 4px;
}

.layer-card__body {
    padding: 4px 18px 22px 18px;
    border-top: 1px solid mk.ink(6%);

    // The existing h3 inside the body keeps its own .subsection-title styles,
    // including a 40px top margin. Pull it back so it isn't shoved off the
    // top of the expanded body.
    .subsection-title:first-child {
        margin-top: 18px;
    }
}

// NVD deep-dive stat-card grid, eleven tiles (one totalRecords + ten
// missing-field metrics) showing all-time counts. Each tile draws its
// accent left border from the inline `--nvd-color` CSS var.
.nvd-stat-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(170px, 1fr));
    gap: 12px;
    margin: 28px 0 32px;
}

.nvd-stat-card {
    padding: 14px 14px 12px;
    border-radius: 12px;
    background: var(--vx-white);
    border: 1px solid mk.ink(6%);
    border-left: 4px solid var(--nvd-color, mk.ink(18%));
    display: flex;
    flex-direction: column;
    gap: 6px;

    &--total {
        --nvd-color: var(--vx-ink);
    }
}

.nvd-stat-card__label {
    font-size: 0.72rem;
    font-weight: 700;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: mk.ink(55%);
    line-height: 1.3;
}

.nvd-stat-card__value {
    font-size: 1.5rem;
    font-weight: 700;
    color: var(--vx-ink);
    line-height: 1;
    min-height: 1.5rem;
    font-variant-numeric: tabular-nums;
}

.nvd-stat-card__skeleton {
    display: inline-block;
    width: 90px;
    height: 1.5rem;
    background: color-mix(in srgb, var(--vx-mint-strong) 18%, transparent);
    border-radius: 10px;
    animation: pulse 1.5s infinite;
}

// Used inside the NVD chart cards while data is loading / errored.
.chart-skeleton {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: 80px 20px;
    text-align: center;
    min-height: 280px;
}

@keyframes pulse {
    0%, 100% { opacity: 0.4; }
    50%      { opacity: 0.8; }
}

// Disclaimer callout: live data vs. the fixed-date written assessment.
.nvd-assessment-note {
    margin: 4px 0 28px;
    padding: 13px 16px;
    border: 1px solid mk.$hair-soft;
    background: var(--vx-white);
    border-radius: 14px;
    font-size: 0.92rem;
    line-height: 1.62;
    color: var(--vx-fg-muted);

    strong { color: var(--vx-ink); }
}

// Curated trend grid: one self-scaled mini time-series per panel. With only
// four grid panels (plus the highlight) the layout runs two-up so each panel
// is large enough to read on its own.
.nvd-trend-grid {
    display: grid;
    // Exactly two columns, each of the four non-featured panels is 50% wide.
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 18px;
    margin: 4px 0;

    @media (max-width: 720px) {
        grid-template-columns: minmax(0, 1fr);
    }
}

.nvd-trend-card {
    border: 1px solid mk.ink(7%);
    border-radius: 12px;
    padding: 16px 12px 8px;
    background: var(--vx-white);
    cursor: pointer;
    transition: border-color 0.18s ease, box-shadow 0.18s ease;

    &:hover {
        border-color: mk.ink(30%);
        box-shadow: var(--shadow-pop);
    }

    &--active {
        border-color: var(--vx-ink);
        box-shadow: 0 0 0 2px mk.ink(32%);
    }
}

.nvd-trend-card__label {
    font-size: 0.92rem;
    font-weight: 700;
    color: var(--vx-ink);
    line-height: 1.3;
    padding: 3px 6px 6px 10px;
    margin: 2px 0 6px 2px;
    border-left: 4px solid var(--nvd-color, var(--vx-ink));
}

// Sub-headings inside the editorial analysis, a step down from .subsection-title.
.nvd-cluster-title {
    font-family: mk.$display;
    font-size: 20px;
    font-weight: 400;
    line-height: 1.3;
    color: var(--vx-ink);
    margin: 30px 0 10px;
    text-wrap: balance;
}

// Counts / percentage toggle above the NVD charts.
.nvd-chart-toggle {
    display: flex;
    align-items: center;
    gap: 12px;
    flex-wrap: wrap;
    margin: 4px 0 24px;
}

.nvd-chart-toggle__label {
    font-size: 0.78rem;
    font-weight: 700;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: mk.ink(55%);
}

// The onlyAffectedVersions panel, the article's central metric, pulled out
// of the grid and given a deliberately loud, eye-catching treatment.
.nvd-highlight {
    position: relative;
    margin: 8px 0 22px;
    padding: 20px 20px 10px;
    border-radius: 14px;
    cursor: pointer;
    background: var(--vx-white);
    border: 2px solid var(--vx-mint-strong);
    transition: box-shadow 0.2s ease;

    &:hover {
        box-shadow: var(--shadow-pop);
    }

    &--active {
        box-shadow: 0 0 0 3px color-mix(in srgb, var(--vx-mint-strong) 45%, transparent), var(--shadow-pop);
    }
}

.nvd-highlight__eyebrow {
    display: inline-block;
    font-family: mk.$mono;
    font-size: 11px;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: var(--vx-mint);
    background: var(--vx-ink);
    padding: 4px 10px;
    border-radius: 999px;
    margin-bottom: 10px;
}

.nvd-highlight__title {
    font-family: mk.$display;
    font-size: 26px;
    font-weight: 400;
    line-height: 1.2;
    color: var(--vx-ink);
    margin-bottom: 6px;
    text-wrap: balance;
}

// A revealed editorial cluster, accent rule on the left so it reads as the
// detail panel a graph click opened.
.nvd-cluster {
    margin: 6px auto;

    .nvd-cluster-title:first-child {
        margin-top: 8px;
    }
}

// "How Vulnesis solves it" section. The capability cards and their overview
// reuse the .layer-card / .layer-overview rules above; the only new pieces are
// the leading icon (which takes the slot .layer-card__num held for layers) and
// the patch-source block.
.cap-card__icon {
    flex: 0 0 auto;
    padding-top: 2px;
}

.cap-tile__icon {
    flex: 0 0 auto;
}

// Patch-source block: one card per source group, each with a coloured left
// rule and a wrap of source-name chips.
.source-groups {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
    gap: 14px;
    margin: 24px 0 16px;
}

.source-group {
    padding: 16px 16px 14px;
    border-radius: 12px;
    background: var(--vx-white);
    border: 1px solid mk.$hair-soft;
}

.source-group__title {
    font-family: mk.$display;
    font-size: 1rem;
    font-weight: 400;
    color: var(--vx-ink);
    margin-bottom: 4px;
}

.source-group__blurb {
    font-size: 0.86rem;
    line-height: 1.5;
    color: mk.ink(62%);
    margin-bottom: 12px;
}

.source-chips {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    align-items: center;
}

.source-chip {
    font-size: 0.74rem;
    font-weight: 600;
    padding: 3px 9px;
    border-radius: 999px;
    background: mk.ink(6%);
    color: mk.ink(82%);
}

.source-group__more {
    font-size: 0.74rem;
    font-weight: 600;
    color: mk.ink(42%);
}

.source-toggle {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    margin: 2px 0 8px;
    padding: 8px 14px;
    border: 1px solid color-mix(in srgb, var(--vx-mint-strong) 40%, transparent);
    border-radius: 10px;
    background: none;
    color: mk.$mint-on-light;
    font-family: inherit;
    font-weight: 600;
    font-size: 0.85rem;
    cursor: pointer;
    transition: background 0.15s ease;

    &:hover,
    &:focus-visible {
        background: color-mix(in srgb, var(--vx-mint-strong) 7%, transparent);
        outline: none;
    }
}
</style>
