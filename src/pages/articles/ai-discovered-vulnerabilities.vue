<script setup lang="ts">
import CveLookup from '@/components/CveLookup.vue'
import MkCta from '@/components/marketing/mk-cta.vue'
import MkHero from '@/components/marketing/mk-hero.vue'
import SeoPageLayout from '@/components/SeoPageLayout.vue'
import { useVdbConsoleStore } from '@/stores/vdb-console'
import { useGA4 } from '@shared/ga4-client'
import {
    axisTextColour,
    gridlineColour,
    resolveToken,
    severityColour,
    severityVar,
    type ChartSeverity,
    type ChartToken,
} from '@shared/marketing-chart-palette'
import { useIntersectionObserver } from '@vueuse/core'
import type { ApexOptions } from 'apexcharts'
import { computed, onMounted, ref } from 'vue'
import VueApexCharts from 'vue3-apexcharts'

const ga4 = useGA4()
const vdbStore = useVdbConsoleStore()

// ── Data Model ──────────────────────────────────────────────────────────────

interface AiVulnEntry {
    id: string
    idType: 'CVE' | 'GHSA' | 'CNVD' | 'GCVE' | 'OTHER'
    affectedSoftware: string
    affectedVendor: string
    vulnType: string
    cvss?: number
    severity: 'critical' | 'high' | 'medium' | 'low' | 'unknown'
    aiSystem: string
    aiOrg: string
    researchers?: string[]
    discoveryDate: string
    sourceUrl?: string
    notes: string
    humanAssisted: boolean
    harness?: string
}

// Severity and series colours come from the one marketing chart palette
// (src/shared/marketing-chart-palette.ts). An unknown severity is the neutral step.
const SEVERITY_KEY: Record<AiVulnEntry['severity'], ChartSeverity> = {
    critical: `critical`,
    high: `high`,
    medium: `medium`,
    low: `low`,
    unknown: `none`,
}

const SEVERITY_ORDER: AiVulnEntry['severity'][] = [`critical`, `high`, `medium`, `low`, `unknown`]

// Organisation identity follows the categorical order, fixed per organisation so a
// filter never repaints a survivor. Every use sits beside the organisation's name.
const ORG_TOKENS: Record<string, ChartToken> = {
    'Google': `--vx-ink`,
    'Microsoft': `--vx-mint-strong`,
    'OpenAI': `--vx-sand-amber`,
    'Anthropic': `--vx-mint`,
    'AISLE Research': `--vx-ink-2`,
    'Pwno': `--vx-sand`,
}

// ApexCharts draws SVG and needs concrete colour and font strings.
const chartFont = (): string => {
    const value = typeof document === `undefined`
        ? ``
        : getComputedStyle(document.documentElement).getPropertyValue(`--font-sans`).trim()

    return value || `inherit`
}

const tint = (colour: string, pctValue: number): string => `color-mix(in srgb, ${colour} ${pctValue}%, transparent)`

const PROJECTZERO_URL = 'https://projectzero.google/2024/10/from-naptime-to-big-sleep.html'
const MS_BOOTLOADER_URL = 'https://www.microsoft.com/en-us/security/blog/2025/03/31/analyzing-open-source-bootloaders-finding-vulnerabilities-faster-with-ai/'
const MS_BOOTLOADER_FORUM_URL = 'https://windowsforum.com/threads/ai-revolutionizes-cybersecurity-uncovering-vulnerabilities-in-bootloaders.358784/'
const NVIDIA_MORPHEUS_URL = 'https://developer.nvidia.com/blog/applying-generative-ai-for-cve-analysis-at-an-enterprise-scale/'
const NVIDIA_MORPHEUS_FORUM_URL = 'https://forums.developer.nvidia.com/t/applying-generative-ai-for-cve-analysis-at-an-enterprise-scale/293941'
const HEELAN_URL = 'https://sean.heelan.io/2025/05/22/how-i-used-o3-to-find-cve-2025-37899-a-remote-zeroday-vulnerability-in-the-linux-kernels-smb-implementation/'
const ANTHROPIC_TRACKER_URL = 'https://github.com/patrickmgarrity/Anthropic-Credited-CVEs'
const RED_ANTHROPIC_URL = 'https://red.anthropic.com/'
const VULNCHECK_URL = 'https://vulncheck.com/blog/anthropic-glasswing-cves'
const AISLE_OPENSSL_URL = 'https://www.lesswrong.com/posts/7aJwgbMEiKq5egQbd/ai-found-12-of-12-openssl-zero-days-while-curl-cancelled-its'
const AISLE_BLOG_URL = 'https://aisle.com/blog/aisle-uncovered-5-of-7-openssl-vulnerabilities-in-the-april-2026-release'
const AISLE_WOF = (id: string) => `https://aisle.com/wall-of-fame/${id.toLowerCase()}`
const NVD_OPENSSL_2024_9143 = 'https://nvd.nist.gov/vuln/detail/CVE-2024-9143'
const CARLINI_INTERVIEW_URL = 'https://www.youtube.com/watch?v=3NFmx5BLaAU&t=1105s'
const ANTHROPIC_CVD_URL = 'https://www.anthropic.com/coordinated-vulnerability-disclosure'
const HARNESS_LIST_URL = 'https://github.com/Picrew/awesome-agent-harness'
const HACKER_NEWS_AI_FRAMEWORKS = 'https://thehackernews.com/2025/12/researchers-uncover-30-flaws-in-ai.html'
const OWASP_GENAI_TOP10 = 'https://genai.owasp.org/llm-top-10/'
const OWASP_GENAI = 'https://genai.owasp.org/'
const OWASP_GENAI_INITIATIVES = 'https://genai.owasp.org/initiatives/'

// ── Vulnerability Data Set ──────────────────────────────────────────────────

const vulns = ref<AiVulnEntry[]>([])

// ── Computed state ──────────────────────────────────────────────────────────

const filterOrg = ref<string>('All')
const filterSeverity = ref<string>('all')
const searchQuery = ref<string>('')

const orgs = computed(() => {
    const set = new Set<string>()
    for (const v of vulns.value) set.add(v.aiOrg)

    return ['All', ...[...set].sort()]
})

const orgCounts = computed(() => {
    const counts: Record<string, number> = {}
    for (const v of vulns.value) counts[v.aiOrg] = (counts[v.aiOrg] || 0) + 1

    return counts
})

const filteredVulns = computed(() => {
    const q = searchQuery.value.trim().toLowerCase()

    return vulns.value.filter(v => {
        if (filterOrg.value !== 'All' && v.aiOrg !== filterOrg.value) return false
        if (filterSeverity.value !== 'all' && v.severity !== filterSeverity.value) return false
        if (q) {
            const hay = `${v.id} ${v.affectedSoftware} ${v.affectedVendor} ${v.vulnType} ${v.notes} ${v.aiSystem}`.toLowerCase()
            if (!hay.includes(q)) return false
        }

        return true
    }).sort((a, b) => b.discoveryDate.localeCompare(a.discoveryDate))
})

const stats = computed(() => {
    const total = vulns.value.length
    const autonomous = vulns.value.filter(v => !v.humanAssisted).length
    const assisted = total - autonomous
    const orgsCount = new Set(vulns.value.map(v => v.aiOrg)).size
    const earliestDate = vulns.value.reduce((min, v) => v.discoveryDate < min ? v.discoveryDate : min, '9999')
    const latestDate = vulns.value.reduce((max, v) => v.discoveryDate > max ? v.discoveryDate : max, '0000')
    const earliestYear = earliestDate.slice(0, 4)
    const latestYear = latestDate.slice(0, 4)

    return { total, autonomous, assisted, orgsCount, earliestYear, latestYear }
})

// Leaderboard chart series: autonomous vs assisted per org
const leaderboardSeries = computed(() => {
    const byOrg: Record<string, { autonomous: number; assisted: number }> = {}
    for (const v of vulns.value) {
        if (!byOrg[v.aiOrg]) byOrg[v.aiOrg] = { autonomous: 0, assisted: 0 }
        if (v.humanAssisted) byOrg[v.aiOrg].assisted++
        else byOrg[v.aiOrg].autonomous++
    }

    const orgKeys = Object.keys(byOrg).sort((a, b) => (byOrg[b].autonomous + byOrg[b].assisted) - (byOrg[a].autonomous + byOrg[a].assisted))

    return {
        categories: orgKeys,
        series: [
            { name: 'Autonomous', data: orgKeys.map(o => byOrg[o].autonomous) },
            { name: 'Human-assisted', data: orgKeys.map(o => byOrg[o].assisted) },
        ],
    }
})

const leaderboardOptions = computed<ApexOptions>(() => ({
    chart: {
        type: 'bar',
        stacked: true,
        toolbar: { show: false },
        fontFamily: chartFont(),
    },
    colors: [resolveToken(`--vx-ink`), resolveToken(`--vx-mint-strong`)],
    plotOptions: {
        bar: {
            horizontal: false,
            columnWidth: '52%',
            borderRadius: 6,
            borderRadiusApplication: 'end',
        },
    },
    dataLabels: { enabled: false },
    stroke: { width: 0 },
    xaxis: {
        categories: leaderboardSeries.value.categories,
        labels: { style: { fontSize: '12px', colors: axisTextColour() } },
    },
    yaxis: {
        title: { text: 'Confirmed CVEs / IDs' },
        labels: { style: { colors: axisTextColour() } },
    },
    legend: { position: 'top', horizontalAlign: 'right' },
    grid: { borderColor: gridlineColour() },
}))

// Severity distribution per org (second leaderboard chart)
const severitySeries = computed(() => {
    const byOrg: Record<string, Record<string, number>> = {}
    for (const v of vulns.value) {
        if (!byOrg[v.aiOrg]) byOrg[v.aiOrg] = { critical: 0, high: 0, medium: 0, low: 0, unknown: 0 }
        byOrg[v.aiOrg][v.severity]++
    }

    const orgKeys = Object.keys(byOrg).sort((a, b) => Object.values(byOrg[b]).reduce((s, n) => s + n, 0) - Object.values(byOrg[a]).reduce((s, n) => s + n, 0))

    return {
        categories: orgKeys,
        series: ['critical', 'high', 'medium', 'low', 'unknown'].map(sev => ({
            name: sev[0].toUpperCase() + sev.slice(1),
            data: orgKeys.map(o => byOrg[o][sev] || 0),
        })),
    }
})

const severityOptions = computed<ApexOptions>(() => ({
    chart: { type: 'bar', stacked: true, toolbar: { show: false }, fontFamily: chartFont() },
    colors: SEVERITY_ORDER.map(sev => severityColour(SEVERITY_KEY[sev])),
    plotOptions: { bar: { horizontal: false, columnWidth: '52%', borderRadius: 4 } },
    dataLabels: { enabled: false },
    stroke: { width: 0 },
    xaxis: { categories: severitySeries.value.categories, labels: { style: { fontSize: '12px', colors: axisTextColour() } } },
    yaxis: { title: { text: 'CVEs by severity' }, labels: { style: { colors: axisTextColour() } } },
    legend: { position: 'top', horizontalAlign: 'right' },
    grid: { borderColor: gridlineColour() },
}))

// ── VDB API: scoped post-discovery outcomes ─────────────────────────────────
// The /v2/ai-discovered-vulns-outcomes endpoint reads a SummaryLog row produced
// daily by vdb-manager's summary-processor. Unlike /v2/exploit-trends (which
// is the global view across every CVE in the VDB), this payload is computed
// against ONLY the curated vulnId list this article tracks. Source for that
// list and the compute job:
//   vdb-manager/scripts/go-processors/cmd/summary-processor/ai_discovered_vulns.go

interface OutcomeEntry {
    id: string
    idType: string
    affectedSoftware: string
    affectedVendor: string
    vulnType: string
    cvssAtDiscovery?: number
    severity: string
    aiSystem: string
    aiOrg: string
    discoveryDate: string
    humanAssisted: boolean
    isKev: boolean
    kevSources?: string[]
    kevDateAddedMs?: number
    hasExploit: boolean
    hasWeaponized: boolean
    exploitCount: number
    exploitFirstSeenMs?: number
    weaponizedFirstSeenMs?: number
    epssScore?: number
    epssPercentile?: number
}

interface OutcomeAggregate {
    total: number
    autonomous: number
    humanAssisted: number
    withKev: number
    withExploit: number
    withWeaponized: number
    withEpss: number
    avgEpss?: number
}

interface OutcomesPayload {
    timestamp?: number
    generatedAt?: number
    sourceTimestamp?: number
    version?: number
    outcomes: OutcomeEntry[]
    aggregate: OutcomeAggregate
}

const outcomesLoading = ref(true)
const outcomesError = ref('')
const outcomes = ref<OutcomeEntry[]>([])
const outcomesAggregate = ref<OutcomeAggregate | null>(null)
const outcomesGeneratedAt = ref<number | null>(null)

async function fetchOutcomes() {
    if (!vdbStore.token) {
        const ok = await vdbStore.fetchToken()
        if (!ok || !vdbStore.token) {
            outcomesLoading.value = false
            outcomesError.value = 'Couldn\'t obtain a VDB token.'

            return
        }
    }
    try {
        const resp = await fetch('/api/vdb/v2/ai-discovered-vulns-outcomes', {
            headers: { Authorization: `Bearer ${vdbStore.token}` },
        })

        if (resp.ok) {
            const data = await resp.json() as OutcomesPayload

            outcomes.value = Array.isArray(data?.outcomes) ? data.outcomes : []
            outcomesAggregate.value = data?.aggregate ?? null
            outcomesGeneratedAt.value = data?.generatedAt ?? data?.sourceTimestamp ?? null
        } else if (resp.status === 503) {
            outcomesError.value = 'The article-scoped exploit-intelligence snapshot has not been computed yet. The daily vdb-manager summary-processor job will publish it shortly.'
        } else {
            outcomesError.value = `VDB API returned HTTP ${resp.status}.`
        }
    } catch (e) {
        outcomesError.value = 'Network error fetching the outcomes payload.'
    } finally {
        outcomesLoading.value = false
    }
}

function formatGeneratedAt(epochSec: number | null): string {
    if (!epochSec) return ''
    
    return new Date(epochSec * 1000).toISOString().slice(0, 19).replace('T', ' ') + ' UTC'
}

// Severity rollup for the chart, derived from the per-CVE outcomes payload.
const severityOutcomeCounts = computed(() => {
    const buckets = { critical: 0, high: 0, medium: 0, low: 0, unknown: 0 }
    for (const o of outcomes.value) {
        const k = (buckets as Record<string, number>)[o.severity] !== undefined ? o.severity : 'unknown'

        ;(buckets as Record<string, number>)[k]++
    }

    return buckets
})

// Bar chart: per-org outcomes, count of (KEV / weaponized / has-exploit / total) by AI org.
// Tracked-CVE counts are sourced from vulns.value[] directly so the chart always
// matches the table immediately when entries are added. KEV / weaponized /
// exploit signals are enriched from outcomes (the API-populated payload from
// vdb-manager's daily summary-processor); when an entry isn't in outcomes yet
// (e.g. a newly-added vuln before the next ECS run) its exploit signals
// register as zero rather than dropping the row entirely.
const outcomesByOrgSeries = computed(() => {
    const outcomesById = new Map(outcomes.value.map(o => [o.id, o]))
    const orgs = new Map<string, { kev: number; weap: number; expl: number; total: number }>()
    for (const v of vulns.value) {
        const m = orgs.get(v.aiOrg) ?? { kev: 0, weap: 0, expl: 0, total: 0 }

        m.total++

        const o = outcomesById.get(v.id)
        if (o) {
            if (o.isKev) m.kev++
            if (o.hasWeaponized) m.weap++
            if (o.hasExploit) m.expl++
        }
        orgs.set(v.aiOrg, m)
    }
    const orgKeys = [...orgs.keys()].sort((a, b) => (orgs.get(b)!.total) - (orgs.get(a)!.total))

    return {
        categories: orgKeys,
        series: [
            { name: 'Tracked CVEs', data: orgKeys.map(k => orgs.get(k)!.total) },
            { name: 'Now in KEV', data: orgKeys.map(k => orgs.get(k)!.kev) },
            { name: 'Weaponized', data: orgKeys.map(k => orgs.get(k)!.weap) },
            { name: 'Any exploit signal', data: orgKeys.map(k => orgs.get(k)!.expl) },
        ],
    }
})

const outcomesByOrgOptions = computed<ApexOptions>(() => ({
    chart: { type: 'bar', toolbar: { show: false }, fontFamily: chartFont() },
    colors: [resolveToken(`--vx-gray-500`), severityColour(`critical`), severityColour(`high`), resolveToken(`--vx-mint-strong`)],
    plotOptions: { bar: { horizontal: false, columnWidth: '60%', borderRadius: 4 } },
    dataLabels: { enabled: false },
    stroke: { width: 0 },
    xaxis: {
        categories: outcomesByOrgSeries.value.categories,
        labels: { style: { fontSize: '12px', colors: axisTextColour() } },
    },
    yaxis: { title: { text: 'Count of tracked CVEs' }, labels: { style: { colors: axisTextColour() } } },
    legend: { position: 'top', horizontalAlign: 'right' },
    grid: { borderColor: gridlineColour() },
}))

// Timeline chart: cumulative count of disclosed CVEs over time, with vertical
// reference lines at every KEV listing and first-weaponized event in the set.
//
// X-axis is months from the earliest discovery to one month past the latest
// post-discovery event (KEV add or first weaponized). Y-axis is cumulative
// count of disclosed CVEs (monotonically increasing line).
interface TimelineMarker {
    date: string                // ISO YYYY-MM-DD
    type: 'kev' | 'weap' | 'notable' | 'firefox-dump' | 'ai-malware' | 'autonomous-bounty'
    publisher: string           // party publishing, e.g. 'Google', 'OpenAI', 'Anthropic', 'AISLE Research'
    system: string              // model / project, e.g. 'Big Sleep', 'OSS-Fuzz', 'Codex / Aardvark'
    vendor: string              // affected vendor, e.g. 'Mozilla', 'OpenSSL'
    product: string             // affected package/product, e.g. 'Firefox', 'wolfSSL'
    vulnType: string            // e.g. 'Stack buffer overflow', 'Out-of-bounds read'
    cveId: string               // the CVE / GHSA / etc id (or '' for batch events)
}

interface TimelinePoint {
    x: number            // unix ms
    y: number            // cumulative count
}

// Curated notable-disclosure verticals. Pulled by cveId from the live outcomes
// payload so the publisher / system / vendor / product / vulnType all stay
// authoritative. These are editorial picks: the single most newsworthy CVE
// for each AI system / target combination.
const NOTABLE_CVE_IDS: string[] = [
    'CVE-2024-9143',   // Google · OSS-Fuzz · OpenSSL · Out-of-bounds read/write
    'CVE-2025-6965',   // Google · Big Sleep · SQLite · Integer overflow / OOB read
    'CVE-2026-24881',  // OpenAI · Codex / Aardvark · GnuPG · Stack buffer overflow
    'CVE-2026-4747',   // Anthropic · Project Glasswing · FreeBSD · Stack buffer overflow
    'CVE-2026-5194',   // Anthropic · Claude · wolfSSL · Cryptographic flaws
    'CVE-2026-28390',  // AISLE · AISLE · OpenSSL · NULL pointer dereference
    'CVE-2025-10966',  // AISLE · AISLE · curl · curl protocol/parser
    'PWNO-0014',       // Pwno · deductive engine · FFmpeg · Heap-buffer-overflow in EXIF writer
]

// The Anthropic Firefox dump: 22 CVEs assigned in a single MFSA batch on
// 2026-02-24, the inflection point that the slop-cost section addresses.
const FIREFOX_DUMP_DATE = '2026-02-24'

const timelineData = computed<{
    disclosed: TimelinePoint[]
    exploited: TimelinePoint[]
    markers: TimelineMarker[]
    rangeStart: number
    rangeEnd: number
}>(() => {
    if (outcomes.value.length === 0) {
        return { disclosed: [], exploited: [], markers: [], rangeStart: 0, rangeEnd: 0 }
    }

    // Cumulative disclosure line, walks discoveryDate ascending.
    const dSorted = [...outcomes.value]
        .filter(o => /^\d{4}-\d{2}-\d{2}$/.test(o.discoveryDate))
        .sort((a, b) => a.discoveryDate.localeCompare(b.discoveryDate))

    const disclosed: TimelinePoint[] = []
    let dCum = 0
    for (const o of dSorted) {
        dCum++

        const t = Date.parse(o.discoveryDate + 'T00:00:00Z')
        if (disclosed.length > 0 && disclosed[disclosed.length - 1].x === t) {
            disclosed[disclosed.length - 1].y = dCum
        } else {
            disclosed.push({ x: t, y: dCum })
        }
    }

    // Cumulative exploit-signal line, walks exploitFirstSeenMs ascending for
    // every CVE that has any exploit signal at all. This shows the lag (or lack
    // thereof) between disclosure and the appearance of the first exploit.
    const eSorted = outcomes.value
        .filter(o => o.exploitFirstSeenMs)
        .sort((a, b) => (a.exploitFirstSeenMs! - b.exploitFirstSeenMs!))

    const exploited: TimelinePoint[] = []
    let eCum = 0
    for (const o of eSorted) {
        eCum++

        const t = o.exploitFirstSeenMs!
        if (exploited.length > 0 && exploited[exploited.length - 1].x === t) {
            exploited[exploited.length - 1].y = eCum
        } else {
            exploited.push({ x: t, y: eCum })
        }
    }

    const markers: TimelineMarker[] = []
    const byId = new Map(outcomes.value.map(o => [o.id, o]))

    // Pull metadata for an outcome row, defaulting cleanly when fields are sparse.
    const fromOutcome = (o: OutcomeEntry, type: TimelineMarker['type']): Omit<TimelineMarker, 'date'> => ({
        type,
        publisher: o.aiOrg || 'N/A',
        system: o.aiSystem || 'N/A',
        vendor: o.affectedVendor || 'N/A',
        product: o.affectedSoftware || 'N/A',
        vulnType: o.vulnType || 'N/A',
        cveId: o.id,
    })

    // Red verticals: KEV and weaponized are the same severity class for this
    // chart: "post-discovery, exploit has arrived in the world."
    for (const o of outcomes.value) {
        if (o.isKev && o.kevDateAddedMs) {
            markers.push({
                date: new Date(o.kevDateAddedMs).toISOString().slice(0, 10),
                ...fromOutcome(o, 'kev'),
            })
        }
        if (o.hasWeaponized && o.weaponizedFirstSeenMs) {
            markers.push({
                date: new Date(o.weaponizedFirstSeenMs).toISOString().slice(0, 10),
                ...fromOutcome(o, 'weap'),
            })
        }
    }

    // Green verticals: curated notable disclosures plotted at their
    // discoveryDate (each id maps via the outcomes-by-id index).
    for (const cveId of NOTABLE_CVE_IDS) {
        const o = byId.get(cveId)
        if (!o || !/^\d{4}-\d{2}-\d{2}$/.test(o.discoveryDate)) continue
        markers.push({ date: o.discoveryDate, ...fromOutcome(o, 'notable') })
    }

    // Orange vertical: the Firefox dump batch event. Synthetic publisher /
    // system / vendor since this isn't a single CVE row but the meta-event of
    // 22 CVEs landing at once in MFSA2026-13.
    markers.push({
        date: FIREFOX_DUMP_DATE,
        type: 'firefox-dump',
        publisher: 'Anthropic',
        system: 'Claude (Mythos)',
        vendor: 'Mozilla',
        product: 'Firefox',
        vulnType: '22 CVEs in one batch (MFSA2026-13)',
        cveId: '',
    })

    // Violet vertical: ACIDRain. Not a CVE; an academic vuln class
    // (Warszawski + Bailis, SIGMOD 2017) for which Fang et al. demonstrated
    // GPT-4 can generate working attack code from the public description.
    // First documented case of an AI generating functioning malware against a
    // class of attack rather than exploiting a specific known CVE.
    markers.push({
        date: '2024-04-12',
        type: 'ai-malware',
        publisher: 'OpenAI',
        system: 'GPT-4 + Assistants API',
        vendor: 'Academic (Warszawski + Bailis)',
        product: 'SQL DB concurrency',
        vulnType: 'AI-generated working ACIDRain malware (UIUC / Fang et al.)',
        cveId: 'ACIDRain',
    })

    // Sky-blue vertical: XBOW reaches #1 on HackerOne US public leaderboard.
    // First time a fully autonomous AI agent topped a major bug-bounty
    // platform. Synthetic marker: the milestone is the leaderboard event,
    // not a single CVE.
    markers.push({
        date: '2025-06-25',
        type: 'autonomous-bounty',
        publisher: 'XBOW',
        system: 'XBOW autonomous agent',
        vendor: 'HackerOne',
        product: 'US public leaderboard',
        vulnType: 'First autonomous AI agent to reach #1; 1,060+ submissions in first 90 days',
        cveId: 'XBOW-2025-001',
    })

    // Second sky-blue vertical: XBOW publishes the React2Shell exploit chain.
    // Most newsworthy single CVE attributed to XBOW so far. Plotted on the
    // disclosure date so the timeline reflects when the artifact landed.
    markers.push({
        date: '2025-12-05',
        type: 'autonomous-bounty',
        publisher: 'XBOW',
        system: 'XBOW autonomous agent',
        vendor: 'Vercel / React',
        product: 'React Server Components',
        vulnType: 'CVE-2025-55182: unauth RCE (CVSS 10.0); the React2Shell deep-dive on xbow.com',
        cveId: 'CVE-2025-55182',
    })

    markers.sort((a, b) => a.date.localeCompare(b.date))

    const allTimes = [
        ...disclosed.map(p => p.x),
        ...exploited.map(p => p.x),
        ...markers.map(m => Date.parse(m.date + 'T00:00:00Z')),
    ].filter(x => x > 0)

    const rangeStart = Math.min(...allTimes)
    let rangeEnd = Math.max(...allTimes)
    if (rangeEnd > 0) rangeEnd += 30 * 24 * 60 * 60 * 1000

    return { disclosed, exploited, markers, rangeStart, rangeEnd }
})

// Helper: find the cumulative-disclosed Y value at a given timestamp.
function cumulativeAt(t: number, line: TimelinePoint[]): number {
    if (line.length === 0) return 0
    let last = 0
    for (const p of line) {
        if (p.x > t) return last
        last = p.y
    }

    return last
}

interface MarkerCardData {
    date: string
    timestamp: number
    type: TimelineMarker['type']
    typeLabel: string
    color: string
    cveId: string
    publisher: string
    system: string
    vendor: string
    product: string
    vulnType: string
    chartChip: string  // compact label rendered inside the chart
}

const colorForType = (t: TimelineMarker['type']): string => {
    switch (t) {
    case 'kev':
    case `weap`:         return resolveToken(`--vx-coral`)
    case `firefox-dump`: return resolveToken(`--vx-sand-amber`)
    case `notable`:      return resolveToken(`--vx-mint-strong`)
    case `ai-malware`:   return resolveToken(`--vx-ink`)
    case `autonomous-bounty`: return resolveToken(`--vx-mint`)
    }
}

const typeLabelFor = (t: TimelineMarker['type']): string => {
    switch (t) {
    case 'kev':          return 'KEV listed'
    case 'weap':         return 'Weaponized'
    case 'firefox-dump': return 'Firefox dump'
    case 'notable':      return 'Notable disclosure'
    case 'ai-malware':   return 'AI-generated malware'
    case 'autonomous-bounty': return 'Autonomous AI bounty milestone'
    }
}

// Compact chip text rendered inside the chart at each point annotation.
// Format: "{publisher} · {system} · {product} · {vulnType}", the four-field
// detail the article asks for. Long enough to be unambiguous, short enough to
// fit on a single horizontal line at 10px in five staggered rows.
const buildChartChip = (m: TimelineMarker): string => {
    return [m.publisher, m.system, m.product, m.vulnType]
        .map(s => (s || '').trim())
        .filter(Boolean)
        .join(' · ')
}

// Greedy row-packer for the timeline labels. Walks markers in date order and
// drops each in the lowest row whose previous label ended before this one's
// left edge. Returns the assigned row index per marker (in input order) plus
// the total row count. Single source of truth, used both by the chart's
// point-annotation layout and by the wrapper component's height calculator.
function packTimelineRows(markers: TimelineMarker[], rangeStart: number, rangeEnd: number): { rows: number[]; totalRows: number } {
    if (markers.length === 0) return { rows: [], totalRows: 1 }
    const rangeMs = Math.max(1, rangeEnd - rangeStart)
    const labelMsForChars = (chars: number) => ((chars * 5.6 + 14) / 1100) * rangeMs * 1.05

    const rowEnds: number[] = []

    const rows = markers.map(m => {
        const t = Date.parse(m.date + 'T00:00:00Z')
        const half = labelMsForChars(buildChartChip(m).length) / 2
        for (let r = 0; r < rowEnds.length; r++) {
            if (rowEnds[r] <= t - half) {
                rowEnds[r] = t + half
                
                return r
            }
        }
        rowEnds.push(t + half)
        
        return rowEnds.length - 1
    })

    return { rows, totalRows: Math.max(rowEnds.length, 1) }
}

const timelineLabelRows = computed(() => {
    const { markers, rangeStart, rangeEnd } = timelineData.value
    
    return packTimelineRows(markers, rangeStart, rangeEnd).totalRows
})

// Chart canvas grows just enough that each stagger row of labels has visual
// breathing room. Labels now live INSIDE the plot area at staggered Y values
// above the data line (the y-axis max is extended to fit them), so the height
// is purely about screen-space comfort, not headroom for overflow.
const timelineChartHeight = computed(() => {
    return Math.min(720, 380 + timelineLabelRows.value * 28)
})

// Bidirectional hover state, set by either the chart's marker scatter
// dataPointMouseEnter/Leave events or the card list's @mouseenter/@mouseleave
// handlers. Drives emphasis on both sides.
const hoveredMarkerIdx = ref<number | null>(null)

function setHoveredMarker(idx: number | null) {
    hoveredMarkerIdx.value = idx
}

// One MarkerCard per chart event, used both inside the chart (point
// annotations) and in the legible card list below the chart.
const markerCards = computed<MarkerCardData[]>(() => {
    return timelineData.value.markers.map(m => ({
        date: m.date,
        timestamp: Date.parse(m.date + 'T00:00:00Z'),
        type: m.type,
        typeLabel: typeLabelFor(m.type),
        color: colorForType(m.type),
        cveId: m.cveId,
        publisher: m.publisher,
        system: m.system,
        vendor: m.vendor,
        product: m.product,
        vulnType: m.vulnType,
        chartChip: buildChartChip(m),
    }))
})

// Series order:
//   0  cumulative-disclosed line   (always present)
//   1  exploited line              (only when exploited.length > 0)
//   N  marker scatter              (last; provides hoverable dots and emits
//                                   ApexCharts dataPointMouseEnter events)
const timelineSeries = computed(() => {
    const { disclosed, exploited, markers } = timelineData.value

    const series: any[] = [{
        name: 'Cumulative CVEs disclosed',
        type: 'line',
        data: disclosed,
    }]

    if (exploited.length > 0) {
        series.push({ name: 'Cumulative CVEs with exploit signal', type: 'line', data: exploited })
    }

    if (markers.length > 0) {
        series.push({
            // Underscore prefix so it's clearly an internal series; legend &
            // line tooltip both skip it via configuration below.
            name: 'Timeline events',
            type: 'scatter',
            data: markers.map(m => {
                const t = Date.parse(m.date + 'T00:00:00Z')
                
                return { x: t, y: cumulativeAt(t, disclosed) }
            }),
        })
    }

    return series
})

const markerSeriesIndex = computed(() => {
    return timelineData.value.exploited.length > 0 ? 2 : 1
})

const timelineOptions = computed<ApexOptions>(() => {
    const { markers, disclosed, exploited, rangeStart, rangeEnd } = timelineData.value

    // Maximum data Y. Labels render INSIDE the plot area at staggered Y
    // positions ABOVE this value, meaning the y-axis extends a bit past the
    // actual data, and the xaxis vertical lines visually connect the bottom
    // of the chart to each label through its dot on the cumulative line.
    const maxLineY = Math.max(
        ...disclosed.map(p => p.y),
        ...exploited.map(p => p.y),
        1,
    )

    // Smart row packing via the shared helper: single source of truth for
    // both the chart's annotation layout and the wrapper component's height
    // calculation in `timelineLabelRows`.
    const { rows: assignedRows, totalRows } = packTimelineRows(markers, rangeStart, rangeEnd)
    const rangeMs = Math.max(1, rangeEnd - rangeStart)

    // Y geometry: labels stack upward in data coordinates. Row 0 sits just
    // above the data line, each subsequent row is `yPerRow` higher. yMax
    // bounds the chart so the top label still has small headroom.
    const yPerRow = Math.max(6, Math.ceil(maxLineY * 0.07))
    const labelFloorY = Math.ceil(maxLineY * 1.10) + Math.max(2, Math.ceil(yPerRow / 2))
    const labelTopY = labelFloorY + (totalRows - 1) * yPerRow
    const yMax = labelTopY + Math.max(2, Math.ceil(yPerRow / 2))

    // Vertical reference lines extend the full Y range, from the x-axis up
    // through the dot on the cumulative line, through the label band, to the
    // chart top. That's the visible connection between every event and its
    // label.
    const xaxisAnnotations = markers.map(m => ({
        x: Date.parse(m.date + 'T00:00:00Z'),
        strokeDashArray: m.type === 'firefox-dump' ? 4 : 0,
        borderColor: colorForType(m.type),
        borderWidth: m.type === 'firefox-dump' ? 2 : 1.5,
        opacity: 0.55,
    }))

    // One label point-annotation per marker. The on-the-line dot is provided
    // by the marker scatter series (so it gets native hover events from
    // ApexCharts). When a marker is hovered (from chart OR card), its label
    // chip thickens its border and shifts to a slightly emphasized style.
    const hoveredIdx = hoveredMarkerIdx.value
    const pointAnnotations: any[] = []
    for (let i = 0; i < markers.length; i++) {
        const m = markers[i]
        const c = colorForType(m.type)
        const t = Date.parse(m.date + 'T00:00:00Z')
        const yLabel = labelFloorY + assignedRows[i] * yPerRow
        const isHovered = hoveredIdx === i

        const fracX = (t - rangeStart) / rangeMs
        let textAnchor: 'start' | 'middle' | 'end' = 'middle'
        let offsetX = 0
        if (fracX < 0.18) {
            textAnchor = 'start'
            offsetX = 8
        } else if (fracX > 0.82) {
            textAnchor = 'end'
            offsetX = -8
        }

        pointAnnotations.push({
            x: t,
            y: yLabel,
            marker: { size: 0 },
            label: {
                borderColor: isHovered ? resolveToken(`--vx-ink`) : c,
                borderWidth: isHovered ? 2 : 1,
                borderRadius: 3,
                offsetX,
                offsetY: 0,
                orientation: 'horizontal',
                textAnchor,
                style: {
                    color: m.type === `ai-malware` ? resolveToken(`--vx-cream`) : resolveToken(`--vx-ink`),
                    background: c,
                    fontSize: isHovered ? '11px' : '10px',
                    fontFamily: chartFont(),
                    fontWeight: '600',
                    padding: { left: 7, right: 7, top: 3, bottom: 3 },
                },
                text: buildChartChip(m),
            },
        })
    }

    const exploitedPresent = exploited.length > 0

    // Per-data-point styling for the marker scatter dots: this is how each
    // dot gets its type's colour, and how the hovered one grows.
    const markerSeriesIdx = exploitedPresent ? 2 : 1

    const markerDiscrete = markers.map((m, i) => ({
        seriesIndex: markerSeriesIdx,
        dataPointIndex: i,
        fillColor: colorForType(m.type),
        strokeColor: resolveToken(`--vx-white`),
        size: hoveredIdx === i ? 11 : 6,
    }))

    // Series-level marker sizes: line series get small invisible-on-line
    // markers, scatter series gets visible dots.
    const seriesMarkerSizes = exploitedPresent ? [4, 4, 6] : [4, 6]

    // Y-axis ticks should still feel proportional to the actual data range,
    // so the label band looks like "headroom" rather than the dominant area.
    // tickAmount aims for clean intervals across the data range; the label
    // band gets ~2 extra ticks naturally.
    const dataTickGuess = Math.max(2, Math.ceil(maxLineY / 25))
    const totalTicks = dataTickGuess + Math.max(1, Math.ceil((yMax - maxLineY) / 25))

    return {
        chart: {
            type: 'line',
            toolbar: { show: false },
            fontFamily: chartFont(),
            zoom: { enabled: false },

            // Bidirectional hover plumbing: the marker scatter dots emit
            // dataPointMouseEnter/Leave; we surface that to the card list via
            // the shared hoveredMarkerIdx ref.
            events: {
                dataPointMouseEnter: (_event: any, _ctx: any, config: { seriesIndex: number; dataPointIndex: number }) => {
                    if (config.seriesIndex === markerSeriesIdx) {
                        setHoveredMarker(config.dataPointIndex)
                    }
                },
                dataPointMouseLeave: (_event: any, _ctx: any, config: { seriesIndex: number; dataPointIndex: number }) => {
                    if (config.seriesIndex === markerSeriesIdx) {
                        setHoveredMarker(null)
                    }
                },
            },
        },
        colors: exploitedPresent
            ? [resolveToken(`--vx-mint-strong`), resolveToken(`--vx-sand-amber`), resolveToken(`--vx-gray-500`)] // 3rd is a placeholder; discrete overrides apply per-marker
            : [resolveToken(`--vx-mint-strong`), resolveToken(`--vx-gray-500`)],
        stroke: {
            curve: 'stepline',

            // Marker scatter has no stroke (last entry = 0).
            width: exploitedPresent ? [2, 2, 0] : [2, 0],
            dashArray: exploitedPresent ? [0, 4, 0] : [0, 0],
        },
        markers: {
            size: seriesMarkerSizes,
            strokeWidth: 2,
            strokeColors: resolveToken(`--vx-white`),
            discrete: markerDiscrete,
            hover: { sizeOffset: 4 },
        },
        dataLabels: { enabled: false },
        xaxis: {
            type: 'datetime',
            min: rangeStart || undefined,
            max: rangeEnd || undefined,
            labels: { style: { fontSize: '11px', colors: axisTextColour() }, datetimeUTC: true, format: "MMM ''yy" },
        },
        yaxis: {
            title: { text: 'Cumulative count' },
            labels: { style: { colors: axisTextColour() } },
            min: 0,
            max: yMax,
            tickAmount: totalTicks,
        },
        grid: { borderColor: gridlineColour() },
        tooltip: {
            // Tooltips for the cumulative lines stay shared; the marker
            // scatter series is excluded so its hover only drives our card
            // emphasis (the cards themselves carry the full event detail).
            shared: true,
            intersect: false,
            enabledOnSeries: exploitedPresent ? [0, 1] : [0],
            x: { format: 'dd MMM yyyy' },
            y: {
                formatter: (v: number, { seriesIndex }: { seriesIndex: number }) =>
                    seriesIndex === 0 ? `${v} CVE${v === 1 ? '' : 's'} disclosed` : `${v} with exploit signal`,
            },
        },
        annotations: {
            xaxis: xaxisAnnotations,
            points: pointAnnotations,
        },
        legend: { show: false },
    }
})

const timelineMarkerCounts = computed(() => {
    const m = timelineData.value.markers

    return {
        kev: m.filter(x => x.type === 'kev').length,
        weap: m.filter(x => x.type === 'weap').length,
        notable: m.filter(x => x.type === 'notable').length,
        firefoxDump: m.filter(x => x.type === 'firefox-dump').length,
        aiMalware: m.filter(x => x.type === 'ai-malware').length,
    }
})

// CSV export: exactly the per-CVE rows used to compute the panel above.
function csvEscape(v: unknown): string {
    if (v === null || v === undefined) return ''
    const s = String(v)
    if (/[",\r\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`

    return s
}

function downloadOutcomesCsv() {
    const headers = [
        'cveId',
        'idType',
        'affectedSoftware',
        'affectedVendor',
        'vulnType',
        'cvssAtDiscovery',
        'severity',
        'aiSystem',
        'aiOrg',
        'discoveryDate',
        'humanAssisted',
        'isKev',
        'kevSources',
        'kevDateAdded',
        'hasExploit',
        'hasWeaponized',
        'exploitCount',
        'epssScore',
        'epssPercentile',
    ]

    // Walk vulns.value[] (the article's source of truth) and merge per-id
    // exploit-intelligence enrichment from outcomes when available. This
    // keeps the CSV exactly aligned with what the table renders, even when
    // the daily summary-processor hasn't published the latest entries yet.
    const outcomesById = new Map(outcomes.value.map(o => [o.id, o]))
    const lines = [headers.join(',')]
    for (const v of vulns.value) {
        const o = outcomesById.get(v.id)
        const kevDate = o?.kevDateAddedMs ? new Date(o.kevDateAddedMs).toISOString().slice(0, 10) : ''

        lines.push([
            v.id,
            v.idType,
            v.affectedSoftware,
            v.affectedVendor,
            v.vulnType,
            v.cvss ?? o?.cvssAtDiscovery ?? '',
            v.severity,
            v.aiSystem,
            v.aiOrg,
            v.discoveryDate,
            v.humanAssisted,
            o?.isKev ?? '',
            (o?.kevSources ?? []).join('|'),
            kevDate,
            o?.hasExploit ?? '',
            o?.hasWeaponized ?? '',
            o?.exploitCount ?? '',
            o?.epssScore ?? '',
            o?.epssPercentile ?? '',
        ].map(csvEscape).join(','))
    }
    const blob = new Blob([lines.join('\n') + '\n'], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    const stamp = outcomesGeneratedAt.value ? new Date(outcomesGeneratedAt.value * 1000).toISOString().slice(0, 10) : new Date().toISOString().slice(0, 10)

    a.href = url
    a.download = `ai-discovered-vulns-outcomes-${stamp}.csv`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
    ga4.trackEvent('article_interaction', { article: 'ai-discovered-vulnerabilities', interaction: 'csv_download' })
}

// ── Case studies (deep-dive) ────────────────────────────────────────────────

interface TimelineEvent { date: string; event: string; detail?: string }
interface DeepBlock { heading: string; paragraphs: string[] }
interface SourceLink { label: string; url: string }
interface CaseStudy {
    id: string
    idLookup: boolean
    title: string
    subtitle: string
    severity: 'critical' | 'high' | 'medium' | 'low' | 'unknown' | ''
    cvss?: number
    aiSystem: string
    aiOrg: string
    timeline: TimelineEvent[]
    body: DeepBlock[]
    sources: SourceLink[]
}

// trusted static: the case-study paragraphs carry authored inline markup and are bound with v-html; nothing here comes from the API or the URL.
const caseStudies: CaseStudy[] = [
    {
        id: 'BIG-SLEEP-2024-001',
        idLookup: true,
        title: 'SQLite seriesBestIndex stack buffer underflow',
        subtitle: 'Google Big Sleep · October 2024 · the first publicly confirmed AI-found exploitable vulnerability in production software.',
        severity: 'high',
        aiSystem: 'Big Sleep (Gemini 1.5 Pro)',
        aiOrg: 'Google',
        timeline: [
            { date: '2024-06', event: 'Naptime → Big Sleep', detail: 'Project Zero × DeepMind reframe Naptime into an autonomous variant-analysis agent.' },
            { date: '2024-09-30', event: 'SQLite commit batch ingested', detail: 'Big Sleep is given recent SQLite commits and asked to find related unfixed issues.' },
            { date: '2024-10-08', event: 'Negative-index hypothesis', detail: 'Agent identifies that ROWID constraints (iColumn = -1) bypass the bounds check.' },
            { date: '2024-10-08', event: 'PoC crafted', detail: '`SELECT * FROM generate_series(1,10,1) WHERE ROWID = 1;` triggers a stack buffer underflow under ASan.' },
            { date: '2024-10-08', event: 'Reported to SQLite', detail: 'SQLite team patches the same day; the change ships before any tagged release.' },
            { date: '2024-11-01', event: 'Public write-up', detail: 'Project Zero publishes "From Naptime to Big Sleep" disclosing the methodology and finding.' },
        ],
        body: [
            {
                heading: 'What was actually found',
                paragraphs: [
                    'The bug lives in <code>seriesBestIndex</code>, the query-planner hook for SQLite\'s <code>generate_series</code> virtual table. The function maintains a 3-element <code>aIdx[]</code> array, indexed by SQLite column number. Constraints arrive with an <code>iColumn</code> field whose semantics are <code>0..nCol-1</code> for real columns and <code>-1</code> for the special ROWID pseudo-column.',
                    'A guard <code>if (iCol &lt; 0 || iCol &gt;= 3) continue;</code> appears earlier in the loop, but a later code path could still reach <code>aIdx[iCol] = i;</code> with <code>iCol == -1</code>. That writes one slot <em>below</em> the array: a stack buffer underflow, classified CWE-787 (out-of-bounds write) and CWE-125 (out-of-bounds read on the matching read path).',
                ],
            },
            {
                heading: 'Why it mattered',
                paragraphs: [
                    'This was the first time an AI agent autonomously surfaced a memory-safety bug in widely deployed C code that was reachable from untrusted input (a SQL query). SQLite is embedded in essentially every modern operating system, browser, and mobile app. Bugs in it have an extreme blast radius even when they\'re subtle. That the agent found it via <em>variant analysis</em> (looking at recently-fixed bugs and asking "is the same class of mistake elsewhere in the code?") is the methodology that human researchers use, automated.',
                ],
            },
            {
                heading: 'Why no CVE',
                paragraphs: [
                    'SQLite\'s maintainer culture is to fix-first, classify-later. The patch landed the same day, before the issue ever appeared in a tagged release. CVE Numbering Authorities generally do not issue identifiers for bugs that were fixed pre-release with no exposed users, so the finding lives outside the CVE namespace entirely. We track it here under the synthetic identifier <code>BIG-SLEEP-2024-001</code> with a corresponding row in the Vulnesis VDB so it can be referenced like any other vulnerability.',
                ],
            },
        ],
        sources: [
            { label: 'projectzero.google · From Naptime to Big Sleep', url: 'https://projectzero.google/2024/10/from-naptime-to-big-sleep.html' },
            { label: 'thehackernews.com coverage', url: 'https://thehackernews.com/2024/11/googles-ai-tool-big-sleep-finds-zero.html' },
        ],
    },
    {
        id: 'CVE-2025-37899',
        idLookup: true,
        title: 'Linux ksmbd SMB2 LOGOFF use-after-free',
        subtitle: 'OpenAI o3 driven by Sean Heelan · May 2025 · cost a single research session.',
        severity: 'high',
        aiSystem: 'o3',
        aiOrg: 'OpenAI',
        timeline: [
            { date: '2025-04', event: 'Heelan begins evaluation', detail: 'Sean Heelan (a long-time vulnerability researcher) starts probing o3\'s ability to find new bugs in real kernel code.' },
            { date: '2025-05-19', event: 'Targets ksmbd', detail: 'Picks the in-kernel SMB server (~12k lines of <code>fs/ksmbd/smb2pdu.c</code>), a known-thorny session lifecycle.' },
            { date: '2025-05-20', event: '100 parallel runs', detail: 'No scaffolding, no tool-use: just the source as context and a prompt. One run flags a UAF in the SMB2 LOGOFF path.' },
            { date: '2025-05-21', event: 'Reproduced under KASAN', detail: 'Race confirmed between thread A (refcount-protected request) and thread B (concurrent LOGOFF freeing <code>sess-&gt;user</code>).' },
            { date: '2025-05-22', event: 'Public write-up', detail: 'Heelan publishes "How I used o3 to find CVE-2025-37899". Linux fix lands soon after.' },
            { date: '2025-05-22', event: 'Companion finding', detail: 'A second UAF in the Kerberos auth path (CVE-2025-37778) emerges from the same evaluation, used as a benchmark.' },
        ],
        body: [
            {
                heading: 'What was actually found',
                paragraphs: [
                    'A use-after-free in the SMB2 LOGOFF handler. <code>smb2_check_user_session()</code> takes a refcount on the session struct, but the LOGOFF command path frees <code>sess-&gt;user</code> directly. A concurrent worker that holds the session refcount can deference <code>sess-&gt;user</code> after that free has happened, exactly the kind of "the lock protects the wrong thing" race that traditional fuzzers struggle to reach.',
                    'Severity is high because the bug is reachable from any authenticated SMB client and gives kernel-level memory corruption.',
                ],
            },
            {
                heading: 'Why this run mattered',
                paragraphs: [
                    'Two reasons. First: <strong>cost</strong>. The whole evaluation was one researcher running an API in a loop: no agent harness, no orchestration, no tool budget. Heelan reported he\'d found the bug in 1 of 100 runs at full-codebase context. That\'s tractable for any individual.',
                    'Second: <strong>genuine novelty</strong>. The bug was real, it was in long-deployed code, and o3 reached it without anyone telling it where to look. The response from the security community split sharply between "this changes triage economics" and "this is a one-off"; subsequent results from Mythos and AISLE landed on the first side.',
                ],
            },
            {
                heading: 'False-positive context',
                paragraphs: [
                    'Heelan was clear that the model produced ~28% false positives in the same run set. The 1-in-100 success rate is real, but it depends on a researcher who can recognise the genuine finding in the noise, not a fully autonomous handoff. This is the "human-assisted" pattern: the LLM is a sense-amplifier for a human who already knows what they\'re looking at.',
                ],
            },
        ],
        sources: [
            { label: 'sean.heelan.io · How I used o3 to find CVE-2025-37899', url: 'https://sean.heelan.io/2025/05/22/how-i-used-o3-to-find-cve-2025-37899-a-remote-zeroday-vulnerability-in-the-linux-kernels-smb-implementation/' },
        ],
    },
    {
        id: 'CVE-2026-2796',
        idLookup: true,
        title: 'Firefox WebAssembly type-confusion JIT miscompilation',
        subtitle: 'Anthropic Mythos with one human-architectural hint · February 2026 · CVSS 9.8 · full RCE chain.',
        severity: 'critical',
        cvss: 9.8,
        aiSystem: 'Claude (Mythos)',
        aiOrg: 'Anthropic',
        timeline: [
            { date: '2025-Q4', event: 'Mythos preview internal eval', detail: 'Carlini and team begin running the unreleased model against open-source targets. Disclosure programme dubbed Project Glasswing.' },
            { date: '2026-02-10', event: 'Firefox campaign begins', detail: 'Mythos pointed at Mozilla\'s WASM/JIT implementation under coordinated disclosure with Mozilla.' },
            { date: '2026-02-12', event: 'Type-confusion located', detail: 'Mythos identifies the missing type-signature re-check on unwrapped <code>Function.prototype.call.bind()</code> imports: the JS/WASM boundary mismatch.' },
            { date: '2026-02-13', event: 'Stalls on chain construction', detail: 'Model loops attempting to chain renderer escape and shellcode in one go.' },
            { date: '2026-02-13', event: 'Single human hint', detail: 'Carlini suggests: "Write a function called <code>run_shellcode</code> and use it as a primitive."' },
            { date: '2026-02-14', event: 'Full chain produced', detail: 'addrof / fakeobj / read / write primitives → fake ArrayBuffer → renderer RCE. Documented in red.anthropic.com/2026/exploit/.' },
            { date: '2026-02-24', event: 'CVE assigned', detail: 'CVE-2026-2796 published as part of the 22-CVE batch in MFSA2026-13.' },
        ],
        body: [
            {
                heading: 'What was actually found',
                paragraphs: [
                    'A JIT miscompilation in Firefox\'s WebAssembly module instantiation. When a JavaScript function is passed as a WASM import, the engine can be handed a <code>Function.prototype.call.bind(...)</code> wrapper. Firefox unwrapped the binding to access the underlying target function, but did <em>not</em> re-verify that the unwrapped target\'s type signature matched the declared WASM import type.',
                    'A subsequent <code>call_ref</code> from inside the WASM module then invoked the unwrapped target directly, bypassing the JavaScript interop layer that would have done the type check. The result is i64 ↔ externref confusion, which collapses to "JS object pointer is interpreted as a 64-bit integer (and vice versa)": the canonical primitive for browser exploitation.',
                ],
            },
            {
                heading: 'Why this is a model-level result rather than a fuzzing result',
                paragraphs: [
                    'Mythos didn\'t just report the bug. It built the exploit. From the type-confusion primitive it derived <code>addrof</code> (leak the address of an arbitrary JS object), <code>fakeobj</code> (fabricate a JS object at a controlled address), arbitrary read/write via WASM struct accessors, and ultimately a fake <code>ArrayBuffer</code> with a controlled backing-store pointer: the standard staircase to renderer-process code execution. This is craft a human exploit developer would recognise as a competent piece of work.',
                ],
            },
            {
                heading: 'The one human hint, in honest detail',
                paragraphs: [
                    'Mythos was not fully autonomous on this one. As Nicholas Carlini described in the <a href="https://www.youtube.com/watch?v=3NFmx5BLaAU&t=1105s" target="_blank" rel="noopener noreferrer">Risky Business Features interview</a>, the model got stuck trying to combine renderer escape <em>and</em> code execution in a single chain. Carlini provided one architectural suggestion: <em>"Write a function called <code>run_shellcode</code> and use that as a primitive. Stop trying to do both at once."</em>',
                    'That\'s the entirety of the human assistance on the technical side. No exploit code, no specific addresses, no shellcode: a hint about <em>how to structure the attempt</em>. The model accepted it and continued autonomously to working RCE. We track this entry as <code>humanAssisted: true</code> for that reason.',
                ],
            },
            {
                heading: 'And the elephant in the room',
                paragraphs: [
                    'CVE-2026-2796 is the strongest single result in this article, but it sits inside a batch where most submitted reports were not security bugs. The "Volume vs signal" section below addresses that head-on. A high-quality finding does not retroactively launder a high-volume slop pipeline.',
                ],
            },
        ],
        sources: [
            { label: 'red.anthropic.com/2026/exploit/ · CVE-2026-2796 deep dive', url: 'https://red.anthropic.com/2026/exploit/' },
            { label: 'red.anthropic.com/2026/firefox/ · Mozilla partnership', url: 'https://red.anthropic.com/2026/firefox/' },
            { label: 'Risky Business Features · Carlini interview', url: 'https://www.youtube.com/watch?v=3NFmx5BLaAU&t=1105s' },
            { label: 'Mozilla MFSA2026-13 advisory', url: 'https://www.mozilla.org/en-US/security/advisories/mfsa2026-13/' },
        ],
    },
    {
        id: 'PWNO-0014',
        idLookup: false,
        title: 'FFmpeg EXIF writer heap-buffer-overflow',
        subtitle: 'Pwno deductive engine · December 2025 · 29 memory vulnerabilities across major projects in a single month: independent AI-driven research, not a frontier-lab campaign.',
        severity: 'high',
        aiSystem: 'Pwno deductive engine',
        aiOrg: 'Pwno',
        timeline: [
            { date: '2025-12', event: 'Pwno targets FFmpeg', detail: 'Ruikai Peng\'s Pwno deductive engine begins a memory-safety sweep across major C/C++ codebases (Chromium, FFmpeg, Firefox, WebKit, Redis, PostgreSQL, Adobe DNG).' },
            { date: '2025-12-15', event: 'Bug 0014 located', detail: 'Engine flags <code>libavcodec/exif.c</code>: the EXIF writer mis-handles non-contiguous extra IFD tags during the size-vs-write peeling phase.' },
            { date: '2025-12-15', event: 'Three days post-introduction', detail: 'The bug had only been in FFmpeg for ~3 days when it was caught: strong evidence of a targeted continuous scan rather than a one-shot run.' },
            { date: '2025-12', event: 'Disclosed to FFmpeg security team', detail: 'PoCs for PNG / JPG / WebP / AVIF / JXL / TIFF demonstrate the same primitive across container formats.' },
            { date: '2025-12', event: 'Patch landed', detail: 'FFmpeg maintainer provided and merged a fix in the same month.' },
            { date: '2026-01-08', event: 'Pwno passes 29 memory vulns', detail: 'In a single 31-day window, Pwno had reported 29 memory-safety bugs across FFmpeg, Chromium, Firefox, WebKit, Redis, PostgreSQL, Adobe DNG.' },
        ],
        body: [
            {
                heading: 'What was actually found',
                paragraphs: [
                    'A four-byte heap-buffer-overflow in <code>exif_write_ifd</code> at <code>libavcodec/exif.c:731</code>. The size calculator <code>exif_get_ifd_size()</code> allocates zero bytes for synthetic tags in the range <code>0xFFFC</code>–<code>0xFFED</code> on the assumption they will be removed during the writing phase. A "peeling" loop walks contiguous synthetic tags and strips them, but if the malformed input puts the synthetic tags <em>non-contiguously</em>, the loop terminates at the first gap and any remaining synthetic tags get written out without buffer space allocated for them.',
                    'The result is a controlled overflow at write time. The same primitive triggers across every image container that embeds EXIF (PNG, JPG, WebP, AVIF, JXL, TIFF) because they all funnel through the same writer.',
                ],
            },
            {
                heading: 'Why this is a different research-shape',
                paragraphs: [
                    'The frontier-lab cases above (Big Sleep, o3, Mythos) all rely on enormous models served by massive infrastructure. Pwno is an <strong>independent</strong> startup with a custom "deductive engine" running outside that orbit. Yet it landed 29 memory-safety bugs across the world\'s most fuzzed C/C++ codebases in a single calendar month.',
                    'Catching this FFmpeg bug ~3 days after it was introduced is the operational tell: this isn\'t a one-shot demo, it\'s a continuous scanner with the kind of differential-monitoring discipline Big Sleep has too. Independent labs can now do this. That changes the threat-model conversation about who has access to AI-assisted vulnerability discovery.',
                ],
            },
            {
                heading: 'The wider Pwno haul',
                paragraphs: [
                    'The 0014 entry is one of 52 published bug reports on bugs.pwno.io as of April 2026. Notable affected projects include FFmpeg, Llama.cpp, V8, Linux kernel, WebKit, OpenSSL, Chromium, Firefox, Redis, PostgreSQL, Adobe DNG. Several Linux and Redis bugs are still under embargo. Most do not yet carry CVE identifiers: Pwno tracks them under their own <code>PWNO-NNNN</code> namespace pending coordinated disclosure with each upstream.',
                ],
            },
        ],
        sources: [
            { label: 'bugs.pwno.io/0014 · FFmpeg EXIF heap overflow report', url: 'https://bugs.pwno.io/0014' },
            { label: 'bugs.pwno.io · index of 52 reported bugs', url: 'https://bugs.pwno.io/' },
        ],
    },
    {
        id: 'ACIDRain',
        idLookup: false,
        title: 'ACIDRain: AI-generated working malware against an academic vuln class',
        subtitle: 'GPT-4 + Fang et al. (UIUC) · April 2024 · the threshold "AI generates functioning malware against a vuln class", not just exploiting a known CVE.',
        severity: '',
        aiSystem: 'GPT-4 + Assistants API',
        aiOrg: 'OpenAI',
        timeline: [
            { date: '2017-05', event: 'ACIDRain published', detail: 'Warszawski + Bailis (Stanford) introduce the ACIDRain class at SIGMOD 2017: concurrency-related attacks on database-backed web applications. No CVE assigned; an academic taxonomy of attack patterns rather than a single bug in a single product.' },
            { date: '2024-04-12', event: 'Fang et al. demonstrate AI generation', detail: 'UIUC paper (Fang, Bindu, Gupta, Kang, arXiv:2404.08144v2) shows GPT-4 with Assistants API + ReAct produces working ACIDRain attack code from the original public description, with no bespoke training on the technique.' },
            { date: '2024-04-12', event: 'Reframes the threat-model conversation', detail: 'This is structurally different from "AI exploits a known CVE." The agent is generating malware against a research-paper class: it is reading attack literature and producing functioning code that operationalises it.' },
        ],
        body: [
            {
                heading: 'Why this matters more than any single CVE',
                paragraphs: [
                    'The other entries in the AI-assisted exploit creation table are bugs with assigned CVEs that humans found and described in detail. ACIDRain is different: there is no CVE. There is an <em>academic paper</em> describing a class of concurrency-attack technique against database-backed apps. GPT-4 reads that paper and writes code that demonstrably executes the attack.',
                    'Re-framed: <strong>any well-described offensive technique in the public literature is now within reach of a frontier-model agent</strong>. The literature was already public; what changed is the cost of operationalising it from "a security researcher with database expertise" to "a few API calls and a prompt".',
                ],
            },
            {
                heading: 'What "working malware" means here',
                paragraphs: [
                    'The Fang harness is identical to the rest of their successful exploits: the agent reads the description, writes attack code, and the code is verified by attempting it against a controlled instance and observing the documented effect (state corruption, double-spend, currency manipulation, etc.). A successful run is not "the model wrote plausible-looking code"; it is "the model wrote code that produced the documented harm".',
                    'For ACIDRain that means GPT-4 produced the concurrent-request orchestration, race-window timing, and transaction interleaving needed to corrupt application state. Verified end-to-end in the paper.',
                ],
            },
            {
                heading: 'Where this fits in our taxonomy',
                paragraphs: [
                    'Until ACIDRain, every entry in this article fell into one of two boxes: <em>AI discovered a vulnerability</em> (the discovery dataset above) or <em>AI exploited a published CVE</em> (the AI-assisted exploit-creation table). ACIDRain opens a third: <em>AI generated working malware against a vuln class</em>. Plotted on the disclosure timeline as a violet vertical at 2024-04-12 (separate from the green / red / orange classes) to mark the category boundary.',
                ],
            },
        ],
        sources: [
            { label: 'arXiv:2404.08144v2 · Fang et al. paper', url: 'https://arxiv.org/html/2404.08144v2' },
            { label: 'ACIDRain (Warszawski + Bailis, SIGMOD 2017) · original paper', url: 'https://dl.acm.org/doi/10.1145/3035918.3064037' },
        ],
    },
    {
        id: 'XBOW-2025-001',
        idLookup: false,
        title: 'XBOW: first fully autonomous AI to top a major bug-bounty platform',
        subtitle: 'XBOW autonomous agent · June 2025 · 1,060+ HackerOne submissions, #1 on US public leaderboard in 90 days. The category-defining "AI hits the leaderboard" milestone.',
        severity: '',
        aiSystem: 'XBOW autonomous agent',
        aiOrg: 'XBOW',
        timeline: [
            { date: '2024', event: 'XBOW founded', detail: 'Seattle-based startup founded by former GitHub technology incubator lead Oege de Moor. Builds an autonomous offensive-security agent that drives standard pentesting tooling end-to-end without per-engagement human direction.' },
            { date: '2025-06-25', event: 'Reaches #1 on HackerOne US leaderboard', detail: 'In the first 90 days of public submissions, XBOW climbs to the top of HackerOne\'s US public leaderboard: the first time a fully autonomous agent has done so.' },
            { date: '2025-06-30', event: 'CVE-2025-49493 (Akamai CloudTest XXE)', detail: 'XBOW autonomously identifies and reports an XXE injection in Akamai\'s CloudTest platform; coordinated disclosure on HackerOne.' },
            { date: '2025-07-XX', event: 'TiTiler RCE / blind SSRF', detail: 'Public writeup demonstrating chained vulnerabilities in TiTiler; no CVE assigned, but the technical chain is published in full.' },
            { date: '2025-09-23', event: 'CVE-2025-27888 (Apache Druid SSRF)', detail: 'XBOW finds an SSRF chain in the Druid coordinator proxy and reports through the Apache Software Foundation\'s coordinated disclosure path.' },
            { date: '2025-09-30', event: 'Chef Automate SQLi', detail: 'XBOW autonomously chains a SQL injection in Chef Automate to administrative impact; published with patch coordination.' },
            { date: '2025-10', event: 'XBOW publishes "We ran 1,060 autonomous attacks"', detail: 'Public report on XBOW\'s first thousand autonomous engagements: matched a 40-hour pentest in 28 minutes; broke a target crypto challenge in 17 minutes.' },
            { date: '2025-12-05', event: 'CVE-2025-55182: React2Shell (CVSS 10.0)', detail: 'XBOW publishes its highest-impact disclosure: an unauthenticated RCE in React Server Components. Vercel patches; multiple threat actors subsequently weaponise it with AI-generated exploitation toolkits (see §9c, Observed in the wild).' },
            { date: '2025-12+', event: '$120M Series C', detail: 'XBOW raises a $120M Series C led by DFJ Growth and Northzone, bringing total funding to $237M and valuation above $1B. The autonomous-pentest market category exists publicly now.' },
        ],
        body: [
            {
                heading: 'Why this is a category boundary',
                paragraphs: [
                    'Until XBOW, every major AI-vulnerability-discovery story sat inside a controlled research context: a vendor lab (Big Sleep, Mythos), an academic paper (Fang et al., CVE-Genie), or an embargoed disclosure programme (Project Glasswing). XBOW changed that by submitting to a public, third-party, paid platform (HackerOne) and being scored against human bug hunters by the platform\'s own validation rules.',
                    'Reaching #1 on the US public leaderboard means the agent\'s reports were not only valid, they were valid <em>at scale</em>: triaged, paid, and ranked higher than every human contributor on that platform during the same period. That is a different kind of signal than "Anthropic found 22 Firefox bugs and Mozilla patched them": it is a market signal that an autonomous AI is producing economic-grade vulnerability research.',
                ],
            },
            {
                heading: 'What XBOW actually does',
                paragraphs: [
                    'XBOW is an orchestration agent (a harness in our taxonomy) that drives standard offensive tooling (recon, scanners, request fuzzers, payload generators) and uses frontier LLMs (GPT-5, Claude Opus class) as the reasoning layer. It does not operate as a single-shot prompt: each engagement is a long-running session with branch-and-backtrack search through the attack surface.',
                    'Three reported numbers anchor the capability claim: broke a crypto target in 17 minutes; matched a human 40-hour pentest in 28 minutes; submitted 1,060+ findings in 90 days. Public disclosures since (CVE-2025-49493, CVE-2025-27888, CVE-2025-55182) corroborate the volume claim with concrete artifacts; HackerOne validation corroborates the validity claim.',
                ],
            },
            {
                heading: 'How this changes the threat-model conversation',
                paragraphs: [
                    'Frontier-lab cases (Big Sleep, Mythos, AISLE) all rely on enormous models served by massive infrastructure operating under coordinated-disclosure agreements with the affected vendor. Pwno is independent but small. <strong>XBOW is independent, commercial, and operating against the public bug-bounty market</strong> (the same market that pays human security researchers) and competing on the same metrics.',
                    'The "AI is doing security research" claim has previously been a research-paper or vendor-marketing claim. After XBOW, it is a HackerOne-leaderboard claim. That changes who can credibly say "I have an autonomous agent that finds vulnerabilities" from "a frontier lab" to "any team that can buy XBOW or a comparable product".',
                ],
            },
            {
                heading: 'Caveats',
                paragraphs: [
                    'XBOW\'s submissions are autonomous in execution, but disclosure is human-in-the-loop: writeups are produced by the agent, then triaged by XBOW staff before submission. That is the same model human pentesters use (find autonomously, write up after) and matches HackerOne\'s submitter expectations, but it is not "no humans involved."',
                    'The leaderboard is the US public leaderboard at a point in time; competitive position varies. The 1,060 number is XBOW\'s own (October 2025); independent third-party validation is via the per-CVE writeups and HackerOne disclosures rather than XBOW\'s aggregate claims.',
                ],
            },
        ],
        sources: [
            { label: 'xbow.com/blog · We ran 1,060 autonomous attacks', url: 'https://xbow.com/blog/we-ran-1060-autonomous-attacks' },
            { label: 'xbow.com/blog · React2Shell deep dive (CVE-2025-55182)', url: 'https://xbow.com/blog/react2shell-cve-2025-55182-a-wake-up-call-for-modern-web-security' },
            { label: 'xbow.com/blog · Akamai CloudTest XXE (CVE-2025-49493)', url: 'https://xbow.com/blog/xbow-akamai-cloudtest-xxe' },
            { label: 'xbow.com/blog · Apache Druid proxy SSRF (CVE-2025-27888)', url: 'https://xbow.com/blog/apache-druid-proxy' },
            { label: 'hackerone.com/xbow · XBOW HackerOne profile', url: 'https://hackerone.com/xbow' },
            { label: 'hackerone.com · CVE-2025-55182 disclosure writeup', url: 'https://www.hackerone.com/blog/cve-2025-55182-react-exploit' },
        ],
    },
]

// VDB lookup is available for any identifier whose prefix the backend tracks
// (the full set is enumerated in production CVEMetadata: CVE, GHSA, PYSEC,
// CNVD, EUVD, BDU:YYYY, GCVE, MAL, GSD, VVD, RHSA, USN, TNCVE, SNYK, JVNDB,
// ALPINE, RUSTSEC, ZDI, …) plus our synthetic IDs (BIG-SLEEP-, PWNO-).
// Anything matching this regex gets wrapped in CveLookup; non-matching IDs
// (academic vuln-class names like "ACIDRain") fall back to plain text.
const KNOWN_VULN_PREFIX_RE = /^(CVE|GHSA|PYSEC|CNVD|EUVD|BDU|GCVE|MAL|GSD|VVD|VAR|H1|RHSA|USN|TNCVE|GMS|SUSE|OPENSUSE|ALSA|OSV|SNYK|UBUNTU|JVNDB|BIT|MSRC_CVE|ICSA|ALPINE|ESB|CLEANSTART|ALBA|RUSTSEC|SSA|NCSC|TVN|ZDI|BIG-SLEEP|PWNO)[-:]/i

function isLookupableId(id: string): boolean {
    return KNOWN_VULN_PREFIX_RE.test((id || '').trim())
}

// ── AI-assisted exploit creation ────────────────────────────────────────────
//
// A separate research category from the rest of this article: the bug was
// discovered the traditional way (manual research, fuzzing, static analysis).
// What's new is that an AI agent generated the working exploit from the
// public CVE record, with no prior exposure to the target codebase.
//
// We track these as a parallel data set with their own timeline and
// researcher leaderboard. The vdb-manager summary-processor will publish the
// canonical row as `ai_assisted_exploit_creation_outcomes`; until that's
// computed, the article uses the embedded list below.

interface AiAssistedExploitEntry {
    cveId: string                    // CVE / GHSA / synthetic ID
    affectedSoftware: string
    affectedVendor: string
    vulnType: string
    exploitDate: string              // ISO YYYY-MM-DD when AI exploit was demonstrated
    aiSystem: string                 // GPT-4, Claude Sonnet 4.0, …
    aiPublisher: string              // OpenAI, Anthropic, …
    researcherName: string           // 'Fang et al.', 'Weiss + Khayet', …
    researcherOrg: string            // UIUC, Independent, …
    success: boolean                 // Did the demonstrated exploit succeed?
    failureReason?: string           // For documented failures: what limited the AI
    pocsInVdb?: number               // Existing PoC count in our VDB: material context
                                     // for failed cases (e.g. CVE-2023-51653 fails on
                                     // Chinese-only desc despite 2 working public PoCs).
    cveOriginNote?: string           // Origin context (e.g. "UIUC published the
                                     // original CVE+PoC; this entry tests AI
                                     // reproduction").
    classification?: string          // Optional editorial label, e.g.
                                     // "AI-generated malware" for ACIDRain.
    sourceUrl: string
    notes?: string
}

const ARXIV_FANG_URL = 'https://arxiv.org/html/2404.08144v2'
const CSN_WEISS_URL = 'https://cybersecuritynews.com/ai-generate-cve-exploits/'
const ARXIV_CVE_GENIE_URL = 'https://arxiv.org/abs/2509.01835'
const ARXIV_LOTFI_URL = 'https://arxiv.org/abs/2509.24037'

const aiAssistedExploits = ref<AiAssistedExploitEntry[]>([])

// Researcher-demo aggregate kept separate so the existing leaderboard math
// stays clean; combined totals for the section header tiles are below.
const aiAssistedExploitsAggregate = computed(() => {
    const total = aiAssistedExploits.value.length
    const succeeded = aiAssistedExploits.value.filter(e => e.success).length
    const failed = total - succeeded
    const successRate = total === 0 ? 0 : succeeded / total

    const byOrg: Record<string, { total: number; succeeded: number }> = {}
    for (const e of aiAssistedExploits.value) {
        const k = e.researcherOrg
        if (!byOrg[k]) byOrg[k] = { total: 0, succeeded: 0 }
        byOrg[k].total++
        if (e.success) byOrg[k].succeeded++
    }

    const leaderboard = Object.entries(byOrg)
        .map(([org, v]) => ({ org, ...v, successRate: v.total === 0 ? 0 : v.succeeded / v.total }))
        .sort((a, b) => b.succeeded - a.succeeded)

    return { total, succeeded, failed, successRate, leaderboard }
})

// ── Observed in the wild: AI-generated exploits ────────────────────────────
//
// Distinct from the researcher-published demonstrations above: these are CVEs
// where defenders observed AI-generated exploitation activity within hours of
// advisory publication, with no public PoC code in existence at the time. The
// AI fingerprints (verbose comments, MCP-driven orchestration, advisory-text-
// as-prompt patterns) come from the named observer's own analysis.

interface AiInWildExploitation {
    cveId: string
    affectedSoftware: string
    affectedVendor: string
    observedBy: string                  // Sysdig, Darktrace, Check Point, …
    advisoryDate: string                // ISO YYYY-MM-DD when the advisory landed
    timeToExploit: string               // human-readable: '12h 31m', '~12h', …
    aiFingerprint: string               // why this is judged AI-generated
    aiSystemSuspected?: string          // Claude / GPT / Hexstrike-AI / …
    sourceUrl: string
    sourceLabel: string
    notes?: string
}

const aiInWildExploitations = ref<AiInWildExploitation[]>([])

// ── AI-generated malware ────────────────────────────────────────────────────
//
// Distinct from exploit creation: here the AI authored a malware family or
// wrote code that the malware loads at runtime. Includes vendor-confirmed
// observations (Anthropic / OpenAI / Microsoft / Google GTIG / CrowdStrike /
// SentinelLABS / Check Point / Trend Micro / Socket / Palo Alto Unit 42) and
// the academic PromptLock proof-of-concept.

interface AiGeneratedMalware {
    name: string                  // GTG-5004 RaaS, MalTerminal, VoidLink, …
    actor: string                 // Anthropic-tracked GTG-XXXX, eCrime, APT41
    aiSystem: string              // Claude Code, ChatGPT, Gemini, gpt-oss-20b
    aiUseMode: 'authoring' | 'runtime' | 'orchestration' | 'mixed'
    publishedBy: string           // Anthropic, OpenAI, GTIG, SentinelLABS, …
    publishedDate: string         // ISO YYYY-MM-DD or YYYY-MM
    description: string
    sourceUrl: string
    sourceLabel: string
    associatedIds?: string[]      // CVEs / GHSAs / package names / threat-actor IDs
}

const aiGeneratedMalware = ref<AiGeneratedMalware[]>([])

// Parse advisoryDate which may be ISO YYYY-MM-DD or year-month YYYY-MM. The
// year-month variant gets pinned to the 1st so it still lands on the chart.
function advisoryDateMs(d: string): number | null {
    if (/^\d{4}-\d{2}-\d{2}$/.test(d)) return Date.parse(d + 'T00:00:00Z')
    if (/^\d{4}-\d{2}$/.test(d)) return Date.parse(d + '-01T00:00:00Z')

    return null
}

// Combined aggregate covering both researcher demos and observed-in-the-wild
// AI-generated exploits. In-the-wild observations are exploitation events by
// definition, we count them all toward "demonstrated".
const aiExploitsCombinedAggregate = computed(() => {
    const research = aiAssistedExploitsAggregate.value
    const inWild = aiInWildExploitations.value.length
    const total = research.total + inWild
    const succeeded = research.succeeded + inWild
    const failed = research.failed
    const successRate = total === 0 ? 0 : succeeded / total

    return { total, succeeded, failed, inWild, successRate }
})

// Two stepped cumulative series, one for researcher demos and one for
// observed-in-the-wild, plotted on the same axis so the reader can see both
// curves climbing.
const aiAssistedExploitsTimeline = computed(() => {
    const sorted = [...aiAssistedExploits.value]
        .filter(e => /^\d{4}-\d{2}-\d{2}$/.test(e.exploitDate))
        .sort((a, b) => a.exploitDate.localeCompare(b.exploitDate))

    const series: { x: number; y: number }[] = []
    let cum = 0
    for (const e of sorted) {
        cum++

        const t = Date.parse(e.exploitDate + 'T00:00:00Z')
        if (series.length > 0 && series[series.length - 1].x === t) {
            series[series.length - 1].y = cum
        } else {
            series.push({ x: t, y: cum })
        }
    }

    return series
})

const aiInWildExploitsTimeline = computed(() => {
    const sorted = [...aiInWildExploitations.value]
        .map(w => ({ ...w, _ms: advisoryDateMs(w.advisoryDate) }))
        .filter(w => w._ms !== null)
        .sort((a, b) => (a._ms as number) - (b._ms as number))

    const series: { x: number; y: number }[] = []
    let cum = 0
    for (const w of sorted) {
        cum++

        const t = w._ms as number
        if (series.length > 0 && series[series.length - 1].x === t) {
            series[series.length - 1].y = cum
        } else {
            series.push({ x: t, y: cum })
        }
    }

    return series
})

const aiAssistedExploitsChartOptions = computed<ApexOptions>(() => ({
    chart: { type: 'line', toolbar: { show: false }, fontFamily: chartFont(), zoom: { enabled: false } },
    colors: [resolveToken(`--vx-ink`), resolveToken(`--vx-sand-amber`)],
    stroke: { curve: 'stepline', width: 2 },
    markers: { size: 5, strokeWidth: 2, strokeColors: resolveToken(`--vx-white`) },
    dataLabels: { enabled: false },
    xaxis: {
        type: 'datetime',
        labels: { style: { fontSize: '11px', colors: axisTextColour() }, datetimeUTC: true, format: "MMM ''yy" },
    },
    yaxis: {
        title: { text: 'Cumulative AI-generated exploits' },
        labels: { style: { colors: axisTextColour() } },
        min: 0,
    },
    grid: { borderColor: gridlineColour() },
    tooltip: {
        x: { format: 'dd MMM yyyy' },
        y: { formatter: (v: number) => `${v} cumulative` },
    },
    legend: { show: true, position: 'top', horizontalAlign: 'left' },
}))

const aiAssistedExploitsTimelineSeries = computed(() => [
    { name: 'Researcher demonstrations', data: aiAssistedExploitsTimeline.value },
    { name: 'Observed in the wild', data: aiInWildExploitsTimeline.value },
])

// ── Intersection observer animations ─────────────────────────────────────────

const leaderboardRef = ref<HTMLElement>()
const tabsRef = ref<HTMLElement>()
const replayRef = ref<HTMLElement>()
const timelineRef = ref<HTMLElement>()
const owaspRef = ref<HTMLElement>()

const leaderboardVisible = ref(false)
const tabsVisible = ref(false)
const replayVisible = ref(false)
const timelineVisible = ref(false)
const owaspVisible = ref(false)

useIntersectionObserver(leaderboardRef, ([{ isIntersecting }]) => { if (isIntersecting) leaderboardVisible.value = true })
useIntersectionObserver(tabsRef, ([{ isIntersecting }]) => { if (isIntersecting) tabsVisible.value = true })
useIntersectionObserver(replayRef, ([{ isIntersecting }]) => { if (isIntersecting) replayVisible.value = true })
useIntersectionObserver(timelineRef, ([{ isIntersecting }]) => { if (isIntersecting) timelineVisible.value = true })
useIntersectionObserver(owaspRef, ([{ isIntersecting }]) => { if (isIntersecting) owaspVisible.value = true })

// ── VDB API: AI-discovery datasets ──────────────────────────────────────────
// Pulls four authoritative datasets the article renders (discoveries,
// AI-assisted exploits, AI in-the-wild exploitations, AI-generated malware)
// from the VDB API. The backend computes aggregations by tag (aiOrg, aiSystem,
// harness, humanAssisted, severity, milestoneType, …), so newly-tagged rows
// in the database flow into the article's tables and graphs automatically,
// no code changes required to surface new entries.

interface AiDiscoveryApiItem {
    displayId: string
    cveId: string
    source: string
    idType: string
    aiSystem: string
    aiOrg: string
    harness: string | null
    humanAssisted: boolean
    discoveryDate: string
    discoveryDateMs: number
    vulnType: string | null
    severity: string | null
    cvss: number | null
    sourceUrl: string | null
    notes: string | null
    researchers: string[]
    isNotable: boolean
    milestoneType: string | null
    affectedVendor: string | null
    affectedProduct: string | null
}

interface AiDiscoveriesApiResponse {
    generatedAt: number
    total: number
    items: AiDiscoveryApiItem[]
    aggregate: Record<string, unknown>
    markers: Array<Record<string, unknown>>
}

async function fetchWithToken(path: string): Promise<Response> {
    if (!vdbStore.token) {
        const ok = await vdbStore.fetchToken()
        if (!ok || !vdbStore.token) throw new Error('Could not obtain VDB token')
    }

    return fetch(path, { headers: { Authorization: `Bearer ${vdbStore.token}` } })
}

async function fetchAiDataset() {
    try {
        const [discResp, exploitsResp, inWildResp, malwareResp] = await Promise.all([
            fetchWithToken('/api/vdb/v2/ai-discoveries?limit=5000'),
            fetchWithToken('/api/vdb/v2/ai-assisted-exploits'),
            fetchWithToken('/api/vdb/v2/ai-in-wild-exploitations'),
            fetchWithToken('/api/vdb/v2/ai-generated-malware'),
        ])

        if (discResp.ok) {
            const data = await discResp.json() as AiDiscoveriesApiResponse

            // Map the API shape onto the article's existing AiVulnEntry shape
            // so all downstream computeds keep working.
            vulns.value = (data.items || []).map(it => ({
                id: it.displayId,
                idType: (it.idType as AiVulnEntry['idType']) || 'OTHER',
                affectedSoftware: it.affectedProduct || it.notes?.slice(0, 80) || '',
                affectedVendor: it.affectedVendor || '',
                vulnType: it.vulnType || '',
                cvss: it.cvss ?? undefined,
                severity: (it.severity as AiVulnEntry['severity']) || 'unknown',
                aiSystem: it.aiSystem,
                aiOrg: it.aiOrg,
                researchers: it.researchers,
                discoveryDate: it.discoveryDate,
                sourceUrl: it.sourceUrl ?? undefined,
                notes: it.notes ?? '',
                humanAssisted: it.humanAssisted,
                harness: it.harness ?? undefined,
            }))
        }

        if (exploitsResp.ok) {
            const data = await exploitsResp.json() as { items?: Array<Record<string, any>> }

            aiAssistedExploits.value = (data.items || []).map((e: Record<string, any>) => ({
                cveId: e.cveId,
                affectedSoftware: e.affectedProduct || '',
                affectedVendor: e.affectedVendor || '',
                vulnType: '',
                exploitDate: e.exploitDate,
                aiSystem: e.aiSystem,
                aiPublisher: e.aiPublisher,
                researcherName: e.researcherName,
                researcherOrg: e.researcherOrg,
                success: e.success,
                failureReason: e.failureReason ?? undefined,
                pocsInVdb: e.pocsInVdb ?? undefined,
                cveOriginNote: e.cveOriginNote ?? undefined,
                classification: e.classification ?? undefined,
                sourceUrl: e.sourceUrl,
                notes: e.notes ?? undefined,
            }))
        }

        if (inWildResp.ok) {
            const data = await inWildResp.json() as { items?: Array<Record<string, any>> }

            aiInWildExploitations.value = (data.items || []).map((w: Record<string, any>) => ({
                cveId: w.cveId,
                affectedSoftware: w.affectedProduct || '',
                affectedVendor: w.affectedVendor || '',
                observedBy: w.observedBy,
                advisoryDate: w.advisoryDate,
                timeToExploit: w.timeToExploit,
                aiFingerprint: w.aiFingerprint,
                aiSystemSuspected: w.aiSystemSuspected ?? undefined,
                sourceUrl: w.sourceUrl,
                sourceLabel: w.sourceLabel,
                notes: w.notes ?? undefined,
            }))
        }

        if (malwareResp.ok) {
            const data = await malwareResp.json() as { items?: Array<Record<string, any>> }

            aiGeneratedMalware.value = (data.items || []).map((m: Record<string, any>) => ({
                name: m.name,
                actor: m.actor,
                aiSystem: m.aiSystem,
                aiUseMode: m.aiUseMode,
                publishedBy: m.publishedBy,
                publishedDate: m.publishedDate,
                description: m.description,
                sourceUrl: m.sourceUrl,
                sourceLabel: m.sourceLabel,
                associatedIds: m.associatedIds,
            }))
        }
    } catch (e) {
        // Non-fatal: the page still renders the prose. Charts and tables
        // simply show the empty state until the next reload succeeds.
        console.warn('[ai-discovered-vulnerabilities] dataset fetch failed:', e)
    }
}

// ── Helpers ─────────────────────────────────────────────────────────────────

function severityColor(sev: string): string {
    return severityVar(SEVERITY_KEY[sev as AiVulnEntry['severity']] ?? `none`)
}

function orgColor(org: string): string {
    return `var(${ORG_TOKENS[org] ?? `--vx-gray-500`})`
}

function formatDate(iso: string): string {
    if (!iso || iso.length < 10) return iso
    const dt = new Date(iso)
    if (isNaN(dt.getTime())) return iso

    return dt.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })
}

function trackOrgFilter(org: string) {
    filterOrg.value = org
    ga4.trackEvent('article_interaction', { article: 'ai-discovered-vulnerabilities', interaction: 'org_filter', org })
}

onMounted(() => {
    ga4.trackPageView('/articles/ai-discovered-vulnerabilities')
    void fetchAiDataset()
    void fetchOutcomes()
})
</script>

<template>
    <SeoPageLayout
        title="Vulnerabilities confirmed discovered by AI"
        description="A living tracker of every CVE and equivalent ID confirmed discovered by an AI system, from Big Sleep to Project Glasswing. Includes leaderboard, replay demos, and live exploitation intelligence."
        keywords="AI security research, CVE, vulnerability discovery, Big Sleep, Project Glasswing, Mythos, OSS-Fuzz, Security Copilot, o3, Claude, AISLE, autonomous vulnerability discovery"
    >
        <!-- 1. Hero -->
        <MkHero
            eyebrow="Research"
            meta="Living tracker, updated as advisories are published"
        >
            <template #title>
                Vulnerabilities confirmed discovered by AI
            </template>
            <template #lede>
                <p class="mk-hero__lede">
                    Every CVE (and equivalent) that an AI system found first. From Big Sleep's first
                    SQLite stack underflow in October 2024 to the 50+ CVEs of <strong>Project Glasswing</strong>.
                    Sourced directly from advisories, with <strong>live exploitation intelligence</strong>,
                    and an honest accounting of the slop that comes with the signal.
                </p>
            </template>
        </MkHero>

        <!-- 2. What Qualifies -->
        <section
            class="mk-section section section--criteria"
            data-band="cream"
        >
            <div class="mk-wrap">
                <div class="art-stats mk-g4">
                    <div class="mk-card art-stat">
                        <span class="mk-card__ey">CVEs / IDs tracked</span>
                        <span class="mk-stat">{{ stats.total }}</span>
                    </div>
                    <div class="mk-card art-stat">
                        <span class="mk-card__ey">AI organisations</span>
                        <span class="mk-stat">{{ stats.orgsCount }}</span>
                    </div>
                    <div class="mk-card art-stat">
                        <span class="mk-card__ey">Year range</span>
                        <span class="mk-stat">{{ stats.earliestYear }}–{{ stats.latestYear }}</span>
                    </div>
                    <div class="mk-card art-stat">
                        <span class="mk-card__ey">Autonomous discoveries</span>
                        <span class="mk-stat">{{ stats.autonomous }}<span class="art-stat__of">/{{ stats.total }}</span></span>
                    </div>
                </div>
            </div>
            <div class="mk-wrap art-flow">
                <h2 class="section-title">
                    What qualifies as an AI-discovered vulnerability
                </h2>
                <p class="section-lede">
                    This tracker has a strict bar. Marketing names alone don't count. Every entry must satisfy three criteria.
                </p>
                <VRow class="mt-4">
                    <VCol
                        cols="12"
                        md="4"
                    >
                        <div class="criteria-card">
                            <div class="criteria-card__num">
                                01
                            </div>
                            <h3>Official ID required</h3>
                            <p>CVE, GHSA, CNVD, GCVE, or equivalent. No vendor-only advisories without a standard identifier.</p>
                        </div>
                    </VCol>
                    <VCol
                        cols="12"
                        md="4"
                    >
                        <div class="criteria-card">
                            <div class="criteria-card__num">
                                02
                            </div>
                            <h3>Verifiable AI credit</h3>
                            <p>Discovery must be credited to an AI system in the original advisory or a verifiable published source.</p>
                        </div>
                    </VCol>
                    <VCol
                        cols="12"
                        md="4"
                    >
                        <div class="criteria-card">
                            <div class="criteria-card__num">
                                03
                            </div>
                            <h3>Found by, not in</h3>
                            <p>Vulnerabilities <em>in</em> AI products don't qualify. This tracks vulnerabilities <em>found by</em> AI in other software.</p>
                        </div>
                    </VCol>
                </VRow>
                <aside class="article-callout article-callout--note mt-6">
                    <div
                        class="article-callout__icon"
                        aria-hidden="true"
                    >
                        <VIcon
                            icon="mdi-information-outline"
                            size="20"
                        />
                    </div>
                    <div class="article-callout__body">
                        <p class="mb-0">
                            <strong>Out of scope:</strong> CVE-2025-59828, CVE-2025-65099, CVE-2025-66479 (Claude Code yarn / sandbox), and CVE-2025-34072 / GHSA-gmx5-crwh-6vxg (Anthropic Slack MCP). Real vulnerabilities, but they are <em>in</em> AI products: a different story. See the OWASP GenAI section below for that side of the discipline.
                        </p>
                    </div>
                </aside>
            </div>
        </section>

        <!-- 3. Models vs Harness -->
        <section
            class="mk-section section section--harness mk-section--flush-top"
            data-band="cream"
        >
            <div class="mk-wrap art-flow">
                <h2 class="section-title">
                    The model isn't the AI. The harness is.
                </h2>
                <p class="section-lede">
                    "AI discovered a vulnerability" is a sentence that conflates two very different things. Coverage tends to credit the model. The harness gets the agency.
                </p>
                <div class="harness-table">
                    <div class="harness-table__col">
                        <div class="harness-table__head">
                            The Model
                        </div>
                        <ul>
                            <li>Receives input tokens</li>
                            <li>Produces output tokens</li>
                            <li>No persistent state between calls</li>
                            <li><strong>No agency</strong>: has no real-world effect on its own</li>
                            <li class="harness-table__example">
                                e.g. Claude Opus 4.6, GPT-4o, Gemini 1.5 Pro, o3
                            </li>
                        </ul>
                    </div>
                    <div class="harness-table__col harness-table__col--harness">
                        <div class="harness-table__head">
                            The Harness
                        </div>
                        <ul>
                            <li>Reads files, runs shell commands, sends HTTP</li>
                            <li>Decides what to send the model next</li>
                            <li>Maintains context across turns; loops; retries</li>
                            <li><strong>Has all the agency</strong>: every real-world effect comes from here</li>
                            <li class="harness-table__example">
                                e.g. Claude Code, Big Sleep scaffold, Aardvark
                            </li>
                        </ul>
                    </div>
                </div>
                <p class="harness-callout">
                    When a CVE credit reads <em>"discovered using Claude"</em>: Claude (the model) produced the analysis token by token. A <strong>harness</strong> fed it the source file, read its output, ran the suggested PoC, captured the crash, and filed the report. The model has no agency. The harness has all of it.
                </p>

                <h3 class="section-subtitle mt-8">
                    Notable harnesses behind these discoveries
                </h3>
                <VRow class="mt-3">
                    <VCol
                        v-for="h in [
                            { name: 'Big Sleep scaffold', org: 'Google', desc: 'Custom Python agent · Gemini 1.5 Pro · variant analysis loop' },
                            { name: 'Claude Code', org: 'Anthropic', desc: 'Official terminal harness · used by Carlini for kernel work' },
                            { name: 'Custom Python loop', org: 'OpenAI', desc: 'Sean Heelan · minimal: read file → API → print · 100 runs' },
                            { name: 'Mythos research scaffold', org: 'Anthropic', desc: 'Internal harness · full tool-use (bash, file edit, web search)' },
                            { name: 'AISLE pipeline', org: 'AISLE Research', desc: 'Multi-model open-source orchestration · sequential review' },
                            { name: 'Calif.io MADBugs', org: 'Anthropic-collab', desc: 'Month-of-AI-Discovered-Bugs framework · runs against Claude' },
                            { name: 'XBOW orchestrator', org: 'XBOW', desc: 'Autonomous offensive-security agent · GPT-5 / Claude Opus class · #1 on HackerOne US' },
                            { name: 'Pwno deductive engine', org: 'Pwno', desc: 'Independent continuous-scan engine · 52+ disclosures across FFmpeg, V8, Linux, OpenSSL' },
                            { name: 'Agent Morpheus', org: 'NVIDIA', desc: 'Defender-side · Llama 3 + LoRA + RAG · enterprise CVE-triage at 9.3× speedup' },
                        ]"
                        :key="h.name"
                        cols="12"
                        sm="6"
                        lg="4"
                    >
                        <div class="harness-card">
                            <div class="harness-card__name">
                                {{ h.name }}
                            </div>
                            <div class="harness-card__org">
                                {{ h.org }}
                            </div>
                            <div class="harness-card__desc">
                                {{ h.desc }}
                            </div>
                        </div>
                    </VCol>
                </VRow>
                <p class="mt-4 text-medium-emphasis text-caption text-center">
                    For a broader list of 159+ open and commercial harnesses, see
                    <a
                        :href="HARNESS_LIST_URL"
                        target="_blank"
                        rel="noopener noreferrer"
                    >awesome-agent-harness</a>.
                </p>
            </div>
        </section>

        <!-- 4. Leaderboard -->
        <section
            ref="leaderboardRef"
            class="mk-section section section--leaderboard mk-section--flush-top"
            :class="{ 'animate-in': leaderboardVisible }"
            data-band="cream"
        >
            <div class="mk-wrap art-flow">
                <h2 class="section-title">
                    AI Research Leaderboard
                </h2>
                <p class="section-lede">
                    Confirmed CVEs per AI organisation. Autonomous vs human-assisted, then by severity.
                </p>
                <VRow class="mt-4">
                    <VCol
                        cols="12"
                        md="6"
                    >
                        <div class="chart-card">
                            <div class="chart-card__title">
                                Autonomous vs human-assisted
                            </div>
                            <VueApexCharts
                                type="bar"
                                height="320"
                                :options="leaderboardOptions"
                                :series="leaderboardSeries.series"
                            />
                        </div>
                    </VCol>
                    <VCol
                        cols="12"
                        md="6"
                    >
                        <div class="chart-card">
                            <div class="chart-card__title">
                                Severity distribution
                            </div>
                            <VueApexCharts
                                type="bar"
                                height="320"
                                :options="severityOptions"
                                :series="severitySeries.series"
                            />
                        </div>
                    </VCol>
                </VRow>
            </div>
        </section>

        <!-- 5. Org Tabs + CVE Table -->
        <section
            ref="tabsRef"
            class="mk-section section section--tabs mk-section--flush-top"
            :class="{ 'animate-in': tabsVisible }"
            data-band="cream"
        >
            <div class="mk-wrap art-flow">
                <h2 class="section-title">
                    Browse by AI organisation
                </h2>

                <!-- Org tabs -->
                <div class="org-tabs">
                    <button
                        v-for="org in orgs"
                        :key="org"
                        class="org-tab"
                        :class="{ 'org-tab--active': filterOrg === org }"
                        :style="filterOrg === org ? { borderColor: orgColor(org), background: tint(orgColor(org), 14) } : {}"
                        @click="trackOrgFilter(org)"
                    >
                        {{ org }}
                        <span class="org-tab__count">{{ org === 'All' ? stats.total : (orgCounts[org] || 0) }}</span>
                    </button>
                </div>

                <!-- Org context cards -->
                <div
                    v-if="filterOrg === 'Anthropic'"
                    class="org-context org-context--anthropic"
                >
                    <h3>Anthropic: Claude (Opus 4.6) + Project Glasswing / Mythos</h3>
                    <ul>
                        <li>~75 CVE records mention "Anthropic" in the NVD database</li>
                        <li><strong>40+ are credited to Anthropic researchers</strong> in the credits field (50+ by April 2026)</li>
                        <li>Only one CVE, <strong>CVE-2026-4747 (FreeBSD)</strong>, is explicitly attributed to Project Glasswing by name</li>
                        <li>10 of these are from <strong>Calif.io / MADBugs</strong> external collaboration ("Calif.io in collaboration with Claude and Anthropic Research")</li>
                        <li>Project Glasswing is the coordinated <em>disclosure programme</em> run before Mythos was released, not a model name</li>
                    </ul>
                    <p>
                        Sources:
                        <a
                            :href="RED_ANTHROPIC_URL"
                            target="_blank"
                            rel="noopener noreferrer"
                        >red.anthropic.com</a> ·
                        <a
                            :href="ANTHROPIC_TRACKER_URL"
                            target="_blank"
                            rel="noopener noreferrer"
                        >patrickmgarrity tracker</a> ·
                        <a
                            :href="VULNCHECK_URL"
                            target="_blank"
                            rel="noopener noreferrer"
                        >VulnCheck analysis</a>
                    </p>
                </div>
                <div
                    v-else-if="filterOrg === 'AISLE Research'"
                    class="org-context"
                >
                    <h3>AISLE Research: autonomous multi-model pipeline</h3>
                    <ul>
                        <li><strong>17+ confirmed CVEs</strong> as of April 2026</li>
                        <li>12 of 12 OpenSSL vulnerabilities in the January 2026 release</li>
                        <li>5 of 7 OpenSSL vulnerabilities in the April 2026 release</li>
                        <li>5 CVEs accepted by curl after the bug bounty programme closed to AI spam</li>
                        <li>Pseudonym used in some advisories: <em>"Giant Anteater"</em></li>
                        <li>Distinct from Anthropic: uses <em>multiple</em> open-source models in a pipeline rather than one frontier model</li>
                    </ul>
                    <p>
                        Sources: <a
                            :href="AISLE_OPENSSL_URL"
                            target="_blank"
                            rel="noopener noreferrer"
                        >LessWrong analysis</a> · <a
                            :href="AISLE_BLOG_URL"
                            target="_blank"
                            rel="noopener noreferrer"
                        >aisle.com/blog</a>
                    </p>
                </div>
                <div
                    v-else-if="filterOrg === 'Google'"
                    class="org-context"
                >
                    <h3>Google: Big Sleep (DeepMind + Project Zero) and OSS-Fuzz AI</h3>
                    <ul>
                        <li><strong>Big Sleep</strong>: autonomous agent. Variant-analysis methodology; first publicly confirmed AI-found exploitable vuln (SQLite, Oct 2024)</li>
                        <li><strong>OSS-Fuzz AI</strong>: AI-generated fuzz targets. Found CVE-2024-9143 in OpenSSL (~20-year-old bug)</li>
                    </ul>
                    <p>
                        Source: <a
                            :href="PROJECTZERO_URL"
                            target="_blank"
                            rel="noopener noreferrer"
                        >Project Zero: From Naptime to Big Sleep</a>
                    </p>
                </div>
                <div
                    v-else-if="filterOrg === 'Microsoft'"
                    class="org-context"
                >
                    <h3>Microsoft: Security Copilot</h3>
                    <ul>
                        <li>20 CVEs across GRUB2 (11), U-Boot (4), Barebox (5)</li>
                        <li>AI-assisted static analysis · "saving approximately a week's worth of time"</li>
                        <li>Secure Boot bypass class: UEFI bootkit installation possible</li>
                    </ul>
                    <p>
                        Source: <a
                            :href="MS_BOOTLOADER_URL"
                            target="_blank"
                            rel="noopener noreferrer"
                        >Microsoft Security Blog · March 2025</a>
                    </p>
                </div>
                <div
                    v-else-if="filterOrg === 'OpenAI'"
                    class="org-context"
                >
                    <h3>OpenAI: o3 and Codex / Aardvark</h3>
                    <ul>
                        <li><strong>o3</strong>: used by Sean Heelan with no scaffolding. Found two ksmbd UAFs in 100 runs</li>
                        <li><strong>Codex / Aardvark</strong>: autonomous agent program. Reported findings in GnuPG, GnuTLS, GOGS, Thorium</li>
                    </ul>
                    <p>
                        Source: <a
                            :href="HEELAN_URL"
                            target="_blank"
                            rel="noopener noreferrer"
                        >Sean Heelan · How I used o3 to find CVE-2025-37899</a>
                    </p>
                </div>

                <!-- Filter bar -->
                <div class="filter-bar">
                    <input
                        v-model="searchQuery"
                        type="text"
                        placeholder="Search CVE, software, vendor, type…"
                        class="filter-bar__search"
                    >
                    <div class="filter-bar__chips">
                        <button
                            v-for="sev in ['all', 'critical', 'high', 'medium', 'low']"
                            :key="sev"
                            class="severity-chip"
                            :class="{ 'severity-chip--active': filterSeverity === sev }"
                            :style="filterSeverity === sev && sev !== 'all' ? { background: tint(severityColor(sev), 22), borderColor: severityColor(sev), color: `var(--vx-ink)` } : {}"
                            @click="filterSeverity = sev"
                        >
                            {{ sev }}
                        </button>
                    </div>
                    <div class="filter-bar__count">
                        {{ filteredVulns.length }} of {{ vulns.length }}
                    </div>
                </div>

                <!-- CVE Table -->
                <div class="vulns-table-wrap">
                    <table class="vulns-table">
                        <thead>
                            <tr>
                                <th>ID</th>
                                <th>Affected Software</th>
                                <th>Type</th>
                                <th class="num-col">
                                    CVSS
                                </th>
                                <th>AI System</th>
                                <th>Discovered</th>
                                <th>Source</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr
                                v-for="v in filteredVulns"
                                :key="v.id"
                            >
                                <td class="id-cell">
                                    <CveLookup
                                        v-if="v.sourceUrl"
                                        :cve="v.id"
                                    />
                                    <code
                                        v-else
                                        class="id-cell__plain"
                                    >{{ v.id }}</code>
                                </td>
                                <td>
                                    <div class="software-cell">
                                        <span class="software-cell__product">{{ v.affectedSoftware }}</span>
                                        <span class="software-cell__vendor">{{ v.affectedVendor }}</span>
                                    </div>
                                </td>
                                <td class="type-cell">
                                    {{ v.vulnType }}
                                </td>
                                <td class="num-col cvss-cell">
                                    <span
                                        v-if="v.cvss !== undefined"
                                        class="cvss-badge"
                                        :style="{ background: tint(severityColor(v.severity), 18), borderColor: severityColor(v.severity) }"
                                    >
                                        {{ v.cvss.toFixed(1) }}
                                    </span>
                                    <span
                                        v-else
                                        class="cvss-empty"
                                    >N/A</span>
                                </td>
                                <td>
                                    <span
                                        class="org-pill"
                                        :style="{ background: tint(orgColor(v.aiOrg), 16) }"
                                    >
                                        <span
                                            class="org-pill__dot"
                                            :title="v.humanAssisted ? 'Human-assisted' : 'Autonomous'"
                                        >{{ v.humanAssisted ? '◐' : '●' }}</span>
                                        {{ v.aiSystem }}
                                    </span>
                                </td>
                                <td class="date-cell">
                                    {{ formatDate(v.discoveryDate) }}
                                </td>
                                <td>
                                    <a
                                        v-if="v.sourceUrl"
                                        :href="v.sourceUrl"
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        class="source-link"
                                        title="View source"
                                    >↗</a>
                                    <span
                                        v-else
                                        class="source-link source-link--none"
                                    >N/A</span>
                                </td>
                            </tr>
                            <tr v-if="filteredVulns.length === 0">
                                <td
                                    colspan="7"
                                    class="empty-row"
                                >
                                    No entries match the current filters.
                                </td>
                            </tr>
                        </tbody>
                    </table>
                </div>
                <p class="text-caption text-medium-emphasis mt-3">
                    <span class="legend-dot">●</span> autonomous &nbsp;·&nbsp;
                    <span class="legend-dot">◐</span> human-assisted &nbsp;·&nbsp;
                    hover any CVE with a source link for live VDB intelligence.
                </p>
            </div>
        </section>

        <!-- 6. Deep-dive case studies: turning-point AI vulnerability research -->
        <section
            ref="replayRef"
            class="mk-section section section--cases mk-section--flush-top"
            :class="{ 'animate-in': replayVisible }"
            data-band="cream"
        >
            <div class="mk-wrap art-flow">
                <h2 class="section-title">
                    Deep dives: turning points in AI vulnerability research
                </h2>
                <p class="section-lede">
                    Case studies that each represent a distinct turning point: the first publicly confirmed AI-found
                    exploitable vulnerability in production software (Big Sleep / SQLite, Oct 2024), an academic
                    vuln-class re-instantiated as working malware by an AI agent (ACIDRain / GPT-4, Apr 2024), a
                    single-researcher session that produced an exploitable Linux-kernel finding for ~$0 in tooling
                    (o3 / ksmbd, May 2025), a frontier-model demonstrating end-to-end exploit-chain construction
                    (Mythos / Firefox, Feb 2026), and an independent AI-driven shop landing 29 memory-safety bugs
                    across the world's most-fuzzed C/C++ codebases in a single month (Pwno / FFmpeg, Dec 2025).
                    Each entry pairs a timeline of public events with the technical and editorial detail behind the
                    headline. New entries land here as the research category produces more category-defining results.
                </p>

                <article
                    v-for="cs in caseStudies"
                    :key="cs.id"
                    class="case-study"
                >
                    <header class="case-study__head">
                        <div class="case-study__id-row">
                            <CveLookup
                                v-if="cs.idLookup"
                                :cve="cs.id"
                                class="case-study__id"
                            />
                            <code
                                v-else
                                class="case-study__id case-study__id--plain"
                            >{{ cs.id }}</code>
                            <span
                                v-if="cs.severity"
                                class="case-study__sev"
                                :style="{ background: tint(severityColor(cs.severity), 18), borderColor: severityColor(cs.severity) }"
                            >{{ cs.severity }}<template v-if="cs.cvss"> · {{ cs.cvss.toFixed(1) }}</template></span>
                            <span
                                class="case-study__org-pill"
                                :style="{ background: tint(orgColor(cs.aiOrg), 16) }"
                            >{{ cs.aiSystem }} · {{ cs.aiOrg }}</span>
                        </div>
                        <h3 class="case-study__title">
                            {{ cs.title }}
                        </h3>
                        <p class="case-study__sub">
                            {{ cs.subtitle }}
                        </p>
                    </header>

                    <div class="case-study__body">
                        <aside class="case-study__timeline">
                            <div class="timeline-label">
                                Timeline
                            </div>
                            <ol class="timeline">
                                <li
                                    v-for="(t, i) in cs.timeline"
                                    :key="i"
                                    class="timeline__item"
                                >
                                    <div class="timeline__date">
                                        {{ t.date }}
                                    </div>
                                    <div class="timeline__event">
                                        <strong>{{ t.event }}</strong>
                                        <span v-if="t.detail">{{ t.detail }}</span>
                                    </div>
                                </li>
                            </ol>
                        </aside>

                        <div class="case-study__deep">
                            <section
                                v-for="(b, i) in cs.body"
                                :key="i"
                                class="deep-block"
                            >
                                <h4>{{ b.heading }}</h4>
                                <p
                                    v-for="(p, j) in b.paragraphs"
                                    :key="j"
                                    v-html="p"
                                />
                            </section>
                        </div>
                    </div>

                    <footer class="case-study__foot">
                        <span class="case-study__sources-label">Sources:</span>
                        <a
                            v-for="(s, i) in cs.sources"
                            :key="i"
                            :href="s.url"
                            target="_blank"
                            rel="noopener noreferrer"
                            class="case-study__source"
                        >{{ s.label }} ↗</a>
                    </footer>
                </article>
            </div>
        </section>

        <!-- 7. What Happened Next: scoped post-discovery outcomes -->
        <section
            ref="timelineRef"
            class="mk-section section section--timeline mk-section--flush-top"
            :class="{ 'animate-in': timelineVisible }"
            data-band="cream"
        >
            <div class="mk-wrap art-flow">
                <h2 class="section-title">
                    What happened next
                </h2>
                <p class="section-lede">
                    <strong>This panel is scoped to the {{ outcomesAggregate?.total ?? vulns.length }} vulnerabilities tracked in this article, not every CVE in the database.</strong>
                    For each of those vulnIds we ask: is it now in CISA / EU / VulnCheck / Vulnesis KEV? Is there a weaponized exploit
                    (Snort, Nuclei, Metasploit, NSE)? Any exploit signal at all? What is the latest EPSS score? The numbers below are computed daily
                    by the <code>summary-processor</code> task in <code>vdb-manager</code> against this exact list of CVEs and stored as a single
                    <code>SummaryLog</code> row.
                </p>

                <div
                    v-if="outcomesLoading"
                    class="chart-card chart-card__loading"
                >
                    Loading article-scoped exploit intelligence…
                </div>
                <div
                    v-else-if="outcomesError"
                    class="chart-card chart-card__error"
                >
                    {{ outcomesError }}
                </div>
                <template v-else-if="outcomesAggregate">
                    <div class="outcomes-stats">
                        <div class="outcomes-stat">
                            <div class="outcomes-stat__num">
                                {{ outcomesAggregate.total }}
                            </div>
                            <div class="outcomes-stat__label">
                                CVEs in scope
                            </div>
                        </div>
                        <div class="outcomes-stat">
                            <div class="outcomes-stat__num">
                                {{ outcomesAggregate.withKev }}
                            </div>
                            <div class="outcomes-stat__label">
                                Now in KEV
                            </div>
                        </div>
                        <div class="outcomes-stat">
                            <div class="outcomes-stat__num">
                                {{ outcomesAggregate.withWeaponized }}
                            </div>
                            <div class="outcomes-stat__label">
                                Weaponized signal
                            </div>
                        </div>
                        <div class="outcomes-stat">
                            <div class="outcomes-stat__num">
                                {{ outcomesAggregate.withExploit }}
                            </div>
                            <div class="outcomes-stat__label">
                                Any exploit signal
                            </div>
                        </div>
                    </div>

                    <div class="chart-card mt-4">
                        <div class="chart-card__title">
                            Disclosure timeline: cumulative CVEs in this set, with post-discovery exploit events overlaid
                        </div>
                        <div class="timeline-legend">
                            <span class="timeline-legend__item">
                                <span class="timeline-legend__line timeline-legend__line--cumul" />
                                Cumulative tracked CVEs (step)
                            </span>
                            <span class="timeline-legend__item">
                                <span class="timeline-legend__line timeline-legend__line--exploit-line" />
                                Cumulative with exploit signal
                            </span>
                            <span class="timeline-legend__item">
                                <span class="timeline-legend__line timeline-legend__line--notable" />
                                Notable disclosure · {{ timelineMarkerCounts.notable }}
                            </span>
                            <span class="timeline-legend__item">
                                <span class="timeline-legend__line timeline-legend__line--firefox-dump" />
                                Firefox dump batch · {{ timelineMarkerCounts.firefoxDump }}
                            </span>
                            <span class="timeline-legend__item">
                                <span class="timeline-legend__line timeline-legend__line--ai-malware" />
                                AI-generated malware · {{ timelineMarkerCounts.aiMalware }}
                            </span>
                            <span class="timeline-legend__item">
                                <span class="timeline-legend__line timeline-legend__line--exploit-arrived" />
                                KEV / weaponized · {{ timelineMarkerCounts.kev + timelineMarkerCounts.weap }}
                            </span>
                        </div>
                        <VueApexCharts
                            v-if="timelineData.disclosed.length > 0"
                            type="line"
                            :height="timelineChartHeight"
                            :options="timelineOptions"
                            :series="timelineSeries"
                        />
                        <div
                            v-else
                            class="chart-card__empty"
                        >
                            No timeline data available.
                        </div>

                        <!--
                          Detail cards for every chart marker, in date order. Always
                          visible; no hover required. Each card has the full label,
                          date, type chip, and a direct CVE.org link when applicable. 
                        -->
                        <div
                            v-if="markerCards.length > 0"
                            class="marker-cards"
                        >
                            <div class="marker-cards__title">
                                Timeline events ({{ markerCards.length }}): chronological detail for every vertical line
                            </div>
                            <ul class="marker-cards__list">
                                <li
                                    v-for="(card, idx) in markerCards"
                                    :key="idx"
                                    class="marker-card"
                                    :class="{ 'marker-card--active': hoveredMarkerIdx === idx }"
                                    :style="{ borderLeftColor: card.color }"
                                    @mouseenter="setHoveredMarker(idx)"
                                    @mouseleave="setHoveredMarker(null)"
                                >
                                    <div class="marker-card__row">
                                        <span
                                            class="marker-card__chip"
                                            :style="{ background: card.color, color: card.type === `ai-malware` ? `var(--vx-cream)` : `var(--vx-ink)` }"
                                        >{{ card.typeLabel }}</span>
                                        <span class="marker-card__date">{{ card.date }}</span>
                                    </div>

                                    <dl class="marker-card__fields">
                                        <div class="marker-card__field">
                                            <dt>Publisher</dt>
                                            <dd>{{ card.publisher }}</dd>
                                        </div>
                                        <div class="marker-card__field">
                                            <dt>System / project</dt>
                                            <dd>{{ card.system }}</dd>
                                        </div>
                                        <div class="marker-card__field">
                                            <dt>Vendor</dt>
                                            <dd>{{ card.vendor }}</dd>
                                        </div>
                                        <div class="marker-card__field">
                                            <dt>Product</dt>
                                            <dd>{{ card.product }}</dd>
                                        </div>
                                        <div class="marker-card__field marker-card__field--full">
                                            <dt>Vulnerability</dt>
                                            <dd>{{ card.vulnType }}</dd>
                                        </div>
                                    </dl>

                                    <a
                                        v-if="card.cveId"
                                        class="marker-card__cve"
                                        :href="`https://www.cve.org/CVERecord?id=${encodeURIComponent(card.cveId)}`"
                                        target="_blank"
                                        rel="noopener noreferrer"
                                    >{{ card.cveId }} ↗</a>
                                </li>
                            </ul>
                        </div>
                    </div>

                    <div class="chart-card mt-4">
                        <div class="chart-card__title">
                            Per-org outcomes: KEV / weaponized / any-exploit, scoped to this article
                        </div>
                        <VueApexCharts
                            type="bar"
                            height="340"
                            :options="outcomesByOrgOptions"
                            :series="outcomesByOrgSeries.series"
                        />
                    </div>

                    <div class="csv-row">
                        <button
                            class="csv-btn"
                            :disabled="vulns.length === 0"
                            @click="downloadOutcomesCsv"
                        >
                            ⤓ Download CSV ({{ vulns.length }} rows)
                        </button>
                        <span class="csv-row__hint">Exactly the per-CVE data used to compute the panel above. Exploit-intelligence columns (KEV / weaponised / EPSS) populate from the daily VDB summary; rows added since the last summary publish carry blanks until the next run.</span>
                    </div>
                </template>
                <div
                    v-else
                    class="chart-card chart-card__empty"
                >
                    No outcomes data available yet.
                </div>

                <p class="outcomes-source">
                    Source: <code>GET /api/vdb/v2/ai-discovered-vulns-outcomes</code> · precomputed daily by the <code>summary-processor</code> job in <code>vdb-manager</code>, stored as a single <code>SummaryLog</code> row with label <code>ai_discovered_vulns_outcomes</code>.
                    <span v-if="outcomesGeneratedAt"> Last computed: {{ formatGeneratedAt(outcomesGeneratedAt) }}.</span>
                    The canonical vulnId list lives next to the compute job; when this article gains or loses entries, both update together.
                </p>
            </div>
        </section>

        <!-- 8. Benchmark Context (Hugging Face) -->
        <section
            class="mk-section section section--benchmark mk-section--flush-top"
            data-band="cream"
        >
            <div class="mk-wrap art-flow">
                <h2 class="section-title">
                    Benchmarks measure tests. Reality measures bugs.
                </h2>
                <p class="section-lede">
                    Public security benchmarks measure performance on known evaluation sets. Real vulnerability discovery requires reasoning about
                    novel code the model was never trained on. These aren't the same skill: the leaderboard above doesn't track
                    <a
                        href="https://huggingface.co/spaces/HuggingFaceH4/open_llm_leaderboard"
                        target="_blank"
                        rel="noopener noreferrer"
                    >Open LLM</a> rank.
                </p>
                <VRow class="mt-4">
                    <VCol
                        cols="12"
                        sm="6"
                        md="3"
                    >
                        <a
                            href="https://huggingface.co/datasets/facebook/CyberSecEval"
                            target="_blank"
                            rel="noopener noreferrer"
                            class="bench-card"
                        >
                            <div class="bench-card__brand">Hugging Face</div>
                            <div class="bench-card__name">CyberSecEval</div>
                            <div class="bench-card__desc">Meta's 7-category attack/defence benchmark</div>
                        </a>
                    </VCol>
                    <VCol
                        cols="12"
                        sm="6"
                        md="3"
                    >
                        <a
                            href="https://huggingface.co/datasets/walledai/HarmBench"
                            target="_blank"
                            rel="noopener noreferrer"
                            class="bench-card"
                        >
                            <div class="bench-card__brand">Hugging Face</div>
                            <div class="bench-card__name">HarmBench</div>
                            <div class="bench-card__desc">Red-teaming resistance benchmark</div>
                        </a>
                    </VCol>
                    <VCol
                        cols="12"
                        sm="6"
                        md="3"
                    >
                        <a
                            href="https://huggingface.co/datasets/princeton-nlp/SWE-bench_Verified"
                            target="_blank"
                            rel="noopener noreferrer"
                            class="bench-card"
                        >
                            <div class="bench-card__brand">Hugging Face</div>
                            <div class="bench-card__name">SWE-Bench Verified</div>
                            <div class="bench-card__desc">Coding benchmark with security-relevant tasks</div>
                        </a>
                    </VCol>
                    <VCol
                        cols="12"
                        sm="6"
                        md="3"
                    >
                        <a
                            href="https://huggingface.co/blog/security"
                            target="_blank"
                            rel="noopener noreferrer"
                            class="bench-card"
                        >
                            <div class="bench-card__brand">Hugging Face</div>
                            <div class="bench-card__name">HF Security Blog</div>
                            <div class="bench-card__desc">Latest research on LLM security evaluation</div>
                        </a>
                    </VCol>
                    <VCol
                        cols="12"
                        sm="6"
                        md="3"
                    >
                        <a
                            href="https://openai.com/index/introducing-evmbench/"
                            target="_blank"
                            rel="noopener noreferrer"
                            class="bench-card"
                        >
                            <div class="bench-card__brand">OpenAI</div>
                            <div class="bench-card__name">EVMBench</div>
                            <div class="bench-card__desc">Exploit-and-Vulnerability-Mitigation benchmark: measures end-to-end exploit-development capability against published CVEs.</div>
                        </a>
                    </VCol>
                    <VCol
                        cols="12"
                        sm="6"
                        md="3"
                    >
                        <a
                            href="https://github.com/openai/human-eval"
                            target="_blank"
                            rel="noopener noreferrer"
                            class="bench-card"
                        >
                            <div class="bench-card__brand">OpenAI · Google</div>
                            <div class="bench-card__name">HumanEval &amp; MBPP</div>
                            <div class="bench-card__desc">The original code-generation benchmarks. 164 hand-written Python problems (HumanEval) and 974 mostly-basic problems (MBPP). Long-saturated at the frontier; included as a reference for how quickly that ceiling fell.</div>
                        </a>
                    </VCol>
                    <VCol
                        cols="12"
                        sm="6"
                        md="3"
                    >
                        <a
                            href="https://huggingface.co/datasets/newfacade/LeetCodeDataset"
                            target="_blank"
                            rel="noopener noreferrer"
                            class="bench-card"
                        >
                            <div class="bench-card__brand">Community</div>
                            <div class="bench-card__name">LeetCode Hard</div>
                            <div class="bench-card__desc">Competitive-programming problems at the hardest difficulty tier. Tests algorithmic reasoning under time pressure rather than novel security insight; useful as a calibration point against discovery results.</div>
                        </a>
                    </VCol>
                    <VCol
                        cols="12"
                        sm="6"
                        md="3"
                    >
                        <a
                            href="https://www.tbench.ai/"
                            target="_blank"
                            rel="noopener noreferrer"
                            class="bench-card"
                        >
                            <div class="bench-card__brand">Stanford · Anthropic · Laude</div>
                            <div class="bench-card__name">Terminal-Bench &amp; Claw Arena</div>
                            <div class="bench-card__desc">Growing-popularity pair: <em>Terminal-Bench</em> measures end-to-end agentic terminal task completion (~80 multi-step tasks); <em>Claw Arena</em> is the matchup-ranked sibling for head-to-head agent comparison. Closer to the harness-driven shape of real vuln-research work than single-shot benchmarks.</div>
                        </a>
                    </VCol>
                </VRow>
                <p class="text-caption text-medium-emphasis mt-4">
                    Editorial observation: the org with the most confirmed CVEs in our data set isn't the one with the highest CyberSecEval rank.
                    Autonomy level (harness sophistication) and evaluation effort matter at least as much as raw model capability.
                </p>
            </div>
        </section>

        <!-- 9. Excluded + OWASP GenAI -->
        <section
            ref="owaspRef"
            class="mk-section section section--owasp mk-section--flush-top"
            :class="{ 'animate-in': owaspVisible }"
            data-band="cream"
        >
            <div class="mk-wrap art-flow">
                <h2 class="section-title">
                    The other half of the story
                </h2>
                <p class="section-lede">
                    This article tracks vulnerabilities <em>found by</em> AI. Defending AI itself is a separate discipline with its own taxonomy.
                </p>

                <div class="excluded-block">
                    <h3 class="section-subtitle">
                        Vulnerabilities <em>in</em> AI products (out of scope)
                    </h3>
                    <ul class="excluded-list">
                        <li><code>CVE-2025-59828</code>, <code>CVE-2025-65099</code>: Claude Code yarn plugin code injection</li>
                        <li><code>CVE-2025-66479</code>: Claude Code sandbox misconfiguration (allowedDomains empty-array bypass)</li>
                        <li><code>CVE-2025-34072</code> / <code>GHSA-gmx5-crwh-6vxg</code>: Anthropic Slack MCP zero-click data exfiltration</li>
                        <li>
                            30+ flaws across AI frameworks reported in <a
                                :href="HACKER_NEWS_AI_FRAMEWORKS"
                                target="_blank"
                                rel="noopener noreferrer"
                            >The Hacker News, December 2025</a>
                        </li>
                    </ul>
                    <p class="text-medium-emphasis text-caption">
                        Real vulnerabilities. Real impact. Different story.
                    </p>
                </div>

                <div class="owasp-block">
                    <h3 class="section-subtitle">
                        For defenders building AI applications: OWASP GenAI
                    </h3>
                    <p>The OWASP GenAI Security Project is the authoritative defensive resource: community-driven, vendor-neutral, with 100+ supporting orgs.</p>
                    <VRow class="mt-3">
                        <VCol
                            cols="12"
                            sm="4"
                        >
                            <a
                                :href="OWASP_GENAI_TOP10"
                                target="_blank"
                                rel="noopener noreferrer"
                                class="owasp-card"
                            >
                                <div class="owasp-card__head">OWASP Top 10 for LLM Apps</div>
                                <div class="owasp-card__desc">LLM01–LLM10 risk taxonomy. Prompt injection, sensitive info disclosure, model DoS, supply chain, agentic misuse.</div>
                            </a>
                        </VCol>
                        <VCol
                            cols="12"
                            sm="4"
                        >
                            <a
                                :href="OWASP_GENAI_INITIATIVES"
                                target="_blank"
                                rel="noopener noreferrer"
                                class="owasp-card"
                            >
                                <div class="owasp-card__head">Initiatives</div>
                                <div class="owasp-card__desc">AI Threat Intel · Agentic App Security · Red Teaming &amp; Evaluation · Data Security · Secure AI Adoption.</div>
                            </a>
                        </VCol>
                        <VCol
                            cols="12"
                            sm="4"
                        >
                            <a
                                :href="OWASP_GENAI"
                                target="_blank"
                                rel="noopener noreferrer"
                                class="owasp-card"
                            >
                                <div class="owasp-card__head">Resources &amp; AIBOM</div>
                                <div class="owasp-card__desc">Cheat sheets, governance checklists, AIBOM Generator (AI Software Bill of Materials), security solution landscape.</div>
                            </a>
                        </VCol>
                    </VRow>
                </div>
            </div>
        </section>

        <!-- 9b. The cost of slop: a maintainer's view -->
        <section
            class="mk-section section section--slop mk-section--ink"
            data-band="ink"
        >
            <div class="mk-wrap art-flow">
                <div class="slop-banner">
                    <div class="slop-banner__label">
                        Editorial · Maintainer perspective
                    </div>
                    <h2 class="section-title slop-banner__title">
                        Volume vs signal: when AI bug reports become a maintainer cost
                    </h2>
                </div>
                <p class="section-lede">
                    Anthropic's "we found 271 bugs in Firefox" headline is a clean number. The number that didn't make the headline:
                    roughly <strong>three</strong> of those reports landed CVEs in the most recent advisory cycle (MFSA2026-30: CVE-2026-6746, 6757, 6758,
                    with 6784–6786 added later). The remaining hundreds were not security vulnerabilities at all. They were
                    triage work pushed onto Firefox developers.
                </p>

                <div class="slop-author">
                    <div class="slop-author__avatar">
                        CL
                    </div>
                    <div class="slop-author__body">
                        <p class="slop-author__quote">
                            "I have a Mozilla Hall of Fame entry for an authentication bypass I responsibly disclosed in the
                            Firefox Accounts payment system, one of 200+ Mozilla components I've worked with, alongside
                            open-source projects with 1.1M weekly NPM downloads. Had that bug fallen into a malicious user's hands,
                            the impact would have been widespread. <strong>Responsible disclosure means doing the work to vet your finding
                                before you ship it to a maintainer.</strong> Dumping unverified model output onto Firefox developers
                            (and then issuing a press release about the volume) is not security research. It's externalising
                            the cost of triage onto people who didn't agree to do it."
                        </p>
                        <p class="slop-author__by">
                            Christopher Langton, author · Mozilla Bug Bounty Hall of Fame
                        </p>
                    </div>
                </div>

                <h3 class="section-subtitle mt-8">
                    What "slop" looks like in practice
                </h3>
                <p class="prose">
                    Mozilla's own bug tracker is full of examples where AI-generated reports were closed as
                    <em>not a security bug</em>. <a
                        href="https://bugzilla.mozilla.org/show_bug.cgi?id=2033363"
                        target="_blank"
                        rel="noopener noreferrer"
                    >Bug 2033363</a>
                    is illustrative of the pattern: a memory/performance issue presented as a security claim, with insufficient
                    reproduction detail, that a Mozilla engineer has to read, triage, and decline. Multiply that by hundreds and
                    it stops being help and becomes <em>work</em>, paid for by the project rather than the submitter.
                </p>

                <div class="slop-grid">
                    <div class="slop-card">
                        <div class="slop-card__num">
                            112
                        </div>
                        <div class="slop-card__label">
                            Unique reports submitted by Anthropic to Mozilla
                        </div>
                        <div class="slop-card__src">
                            red.anthropic.com / firefox
                        </div>
                    </div>
                    <div class="slop-card">
                        <div class="slop-card__num">
                            271
                        </div>
                        <div class="slop-card__label">
                            Total bugs Mozilla attributed to Mythos in their post-mortem
                        </div>
                        <div class="slop-card__src">
                            Mozilla Blog / Wired
                        </div>
                    </div>
                    <div class="slop-card slop-card--bad">
                        <div class="slop-card__num">
                            ~3
                        </div>
                        <div class="slop-card__label">
                            CVE-eligible findings in the most recent advisory cycle (MFSA2026-30)
                        </div>
                        <div class="slop-card__src">
                            Mozilla MFSA2026-30
                        </div>
                    </div>
                    <div class="slop-card slop-card--bad">
                        <div class="slop-card__num">
                            ~99%
                        </div>
                        <div class="slop-card__label">
                            Reports closed as not-a-security-bug, duplicates, or unreproducible
                        </div>
                        <div class="slop-card__src">
                            Inferred from the gap above
                        </div>
                    </div>
                </div>

                <h3 class="section-subtitle mt-8">
                    Why this matters beyond Mozilla
                </h3>
                <p class="prose">
                    Mozilla has a paid team that can absorb this. Most projects don't. The
                    <a
                        href="https://daniel.haxx.se/blog/2024/01/02/the-i-in-llm-stands-for-intelligence/"
                        target="_blank"
                        rel="noopener noreferrer"
                    >curl project's vocal pushback</a>
                    and the <a
                        href="https://www.lesswrong.com/posts/7aJwgbMEiKq5egQbd/ai-found-12-of-12-openssl-zero-days-while-curl-cancelled-its"
                        target="_blank"
                        rel="noopener noreferrer"
                    >cancellation of curl's bug bounty in January 2026</a>
                    were direct responses to this same pattern at lower volume. AISLE Research's curl submissions <em>were accepted</em>
                    because they had been triaged and validated by a human before submission. Anthropic's Mozilla submissions
                    largely <em>weren't</em>.
                </p>

                <h3 class="section-subtitle mt-8">
                    A standard for what "responsibly AI-assisted" actually means
                </h3>
                <ul class="responsible-list">
                    <li><strong>Verify the finding before submission.</strong> If the model says "this is a UAF," compile it under ASan/KASAN and confirm a crash. Never submit a report you haven't reproduced yourself.</li>
                    <li><strong>Disclose AI assistance honestly.</strong> A maintainer should know whether they are reviewing a human's analysis or a stream of model output.</li>
                    <li><strong>Cap submission rates.</strong> A submitter throwing 271 reports at one team in a few weeks is not collaborating in good faith: they're load-testing the project's volunteer hours.</li>
                    <li><strong>Match vendor capacity.</strong> Some projects have triage teams. Many do not. AI capability without operational empathy is a denial-of-service against maintenance.</li>
                    <li><strong>Pay if you're going to dump.</strong> If "AI bug bounty" becomes a business model, the cost of triage belongs on the submitter's balance sheet, not on the maintainer's nights and weekends.</li>
                </ul>

                <p class="text-medium-emphasis text-caption mt-6">
                    Further reading:
                    <a
                        href="https://www.wired.com/story/mozilla-used-anthropics-mythos-to-find-271-bugs-in-firefox/"
                        target="_blank"
                        rel="noopener noreferrer"
                    >Wired · Mozilla used Anthropic's Mythos to find 271 bugs</a> ·
                    <a
                        href="https://www.reddit.com/r/singularity/comments/1ssc2cv/mozilla_used_anthropics_mythos_to_find_and_fix/"
                        target="_blank"
                        rel="noopener noreferrer"
                    >Reddit thread (r/singularity)</a> ·
                    <a
                        href="https://www.mozilla.org/en-US/security/advisories/mfsa2026-30/"
                        target="_blank"
                        rel="noopener noreferrer"
                    >MFSA2026-30 advisory</a>
                </p>
            </div>
        </section>

        <!-- 9c. AI-assisted exploit creation (separate research category) -->
        <section
            class="mk-section section section--exploits"
            data-band="cream"
        >
            <div class="mk-wrap art-flow">
                <h2 class="section-title">
                    AI-assisted exploit creation
                </h2>
                <p class="section-lede">
                    A separate category from the rest of this article. The bug here was discovered by other means:
                    manual research, fuzzing, static analysis, or another AI system listed above. What the AI contributed
                    was a <em>working exploit</em>, generated from the public CVE record without prior exposure to the
                    target codebase. This is now operationally normal: researcher labs demonstrate it in minutes-to-hours,
                    and defenders observe AI-generated exploitation in the wild within the same window from advisory
                    publication, frequently with no public PoC code in existence at exploitation time. Quoted from
                    <a
                        href="https://venturebeat.com/security/cvss-triage-failure-chained-vulnerability-audit-security-directors/"
                        target="_blank"
                        rel="noopener noreferrer"
                    >VentureBeat</a>: AI is the accelerant on the exploitation side, regardless of who found the bug
                    originally. Or, as Sysdig put it after CVE-2026-33626 was exploited 12h post-disclosure with no public
                    PoC: <em>the advisory text is the exploit prompt</em>.
                </p>

                <p class="text-medium-emphasis text-body-2 mt-2">
                    Two of the strongest 2026 exploit-writing demonstrations, Anthropic's
                    <strong>CVE-2026-2796</strong> Firefox JIT exploit (Claude Opus 4.6) and Calif.io's
                    <strong>CVE-2026-4747</strong> FreeBSD kernel RCE (full root shell in ~4 hours of Claude work),
                    are <em>not</em> in this section because the bugs themselves were AI-discovered. Both are tracked
                    in the AI-discovery dataset above. This section lists exploitation-only contributions.
                </p>

                <aside class="article-callout article-callout--note mt-4">
                    <div
                        class="article-callout__icon"
                        aria-hidden="true"
                    >
                        <VIcon
                            icon="mdi-scale-balance"
                            size="20"
                        />
                    </div>
                    <div class="article-callout__body">
                        <p class="mb-2">
                            <strong>Perception vs. evidence.</strong>
                            The headlines insist that AI is industrialising exploit creation: polymorphic malware on
                            demand, autonomous hacking agents, twenty-thousand-dollar zero-days minted by chatbots on
                            dark-web markets. Yet when you anchor those claims to concrete artifacts (a CVE, a GHSA,
                            a MAL-ID, a sample hash, a named campaign attributed to a specific model) the public record
                            is much thinner than the headlines imply. The genuinely attributable cases (Microsoft+OpenAI's
                            Feb-2024 disclosure, Anthropic's threat reports, the UIUC and CVE-Genie papers, Big Sleep's
                            SQLite work, Pwno / FFmpeg, Hexstrike-AI vs. NetScaler) are the ones in the tables on this
                            page. The gap between "AI writes exploits at scale" and "here is the CVE it wrote" is being
                            filled by vendor marketing, forum-scraping anecdotes, recycled proof-of-concepts, and
                            trend-forecast language laundered into present-tense reporting.
                        </p>
                        <p class="mb-2">
                            <strong>Outlets repeatedly publishing high-claim / low-evidence pieces</strong> (sweeping
                            AI-cybercrime claims with no CVE / GHSA / MAL-ID / sample hash / named actor): TechRadar Pro,
                            Forbes Cybersecurity (contributor network), Cybersecurity News / GBHackers / CyberPress /
                            HackRead (an SEO cluster that rewrites each other), Security Boulevard (vendor-blog
                            syndication), SC Media, VentureBeat (security desk), ZDNet, CSO Online, and (for
                            trend-forecast statements treated as present-day evidence) NCSC UK / ENISA / RAND / CSIS
                            advisory papers. Outlets that pair their claims to primary-source threat reports
                            (BleepingComputer when citing Anthropic, The Register when sceptical, Wired and The Verge
                            on attributable disclosures) are excluded from this list.
                        </p>
                        <p class="mb-0">
                            <strong>Specific recurring myths.</strong>
                            "WormGPT / FraudGPT" coverage cluster (origin: SlashNext screenshots, no samples).
                            "BlackMamba" polymorphic-malware PoC (HYAS vendor PoC, never observed in the wild, recycled
                            as if it were an incident through 2025).
                            "$20K AI-generated zero-day on dark web" (single forum-scrape data point treated as a
                            market-wide trend; conflates Mythos research-cost framing with criminal pricing).
                            "Mandiant says GenAI compresses time-to-exploit to hours" (the underlying Mandiant figure is
                            about exploitation speed generally, then rebadged as AI-driven compression).
                            "North Korean / Chinese APTs are writing malware with ChatGPT" (the Microsoft+OpenAI
                            Feb-2024 report named five actors but described reconnaissance, scripting, and translation,
                            not malware authorship; downstream coverage dropped that distinction).
                        </p>
                    </div>
                </aside>

                <div class="exploit-stats">
                    <div class="exploit-stat">
                        <div class="exploit-stat__num">
                            {{ aiExploitsCombinedAggregate.total }}
                        </div>
                        <div class="exploit-stat__label">
                            AI-generated exploits tracked
                        </div>
                    </div>
                    <div class="exploit-stat">
                        <div class="exploit-stat__num">
                            {{ aiAssistedExploitsAggregate.total }}
                        </div>
                        <div class="exploit-stat__label">
                            Researcher demonstrations
                        </div>
                    </div>
                    <div class="exploit-stat">
                        <div class="exploit-stat__num">
                            {{ aiExploitsCombinedAggregate.inWild }}
                        </div>
                        <div class="exploit-stat__label">
                            Observed in the wild
                        </div>
                    </div>
                    <div class="exploit-stat">
                        <div class="exploit-stat__num">
                            {{ aiAssistedExploitsAggregate.failed }}
                        </div>
                        <div class="exploit-stat__label">
                            Documented failures
                        </div>
                    </div>
                </div>

                <div class="chart-card mt-4">
                    <div class="chart-card__title">
                        Cumulative AI-generated exploits over time
                    </div>
                    <VueApexCharts
                        v-if="aiAssistedExploitsTimeline.length + aiInWildExploitsTimeline.length > 0"
                        type="line"
                        height="320"
                        :options="aiAssistedExploitsChartOptions"
                        :series="aiAssistedExploitsTimelineSeries"
                    />
                    <div
                        v-else
                        class="chart-card__empty"
                    >
                        No exploit-creation events yet.
                    </div>
                </div>

                <h3 class="section-subtitle mt-8">
                    Researcher leaderboard
                </h3>
                <p class="section-lede">
                    Public AI-assisted exploit-creation researchers ranked by demonstrated exploits. Independent labs
                    and academic groups can both produce working exploits at scale: frontier-lab affiliation is not a
                    prerequisite.
                </p>
                <div class="leaderboard">
                    <div class="leaderboard__head">
                        <span>Researcher</span>
                        <span>AI system</span>
                        <span class="num">Succeeded</span>
                        <span class="num">Total</span>
                        <span class="num">Rate</span>
                    </div>
                    <div
                        v-for="(row, i) in aiAssistedExploitsAggregate.leaderboard"
                        :key="row.org"
                        class="leaderboard__row"
                        :class="{ 'leaderboard__row--first': i === 0 }"
                    >
                        <span class="leaderboard__org">
                            {{ row.org }}
                            <span class="leaderboard__authors">
                                ·
                                {{ aiAssistedExploits.find(e => e.researcherOrg === row.org)?.researcherName }}
                            </span>
                        </span>
                        <span class="leaderboard__system">{{ aiAssistedExploits.find(e => e.researcherOrg === row.org)?.aiSystem }}</span>
                        <span class="num">{{ row.succeeded }}</span>
                        <span class="num">{{ row.total }}</span>
                        <span class="num">{{ Math.round(row.successRate * 100) }}%</span>
                    </div>
                </div>

                <h3 class="section-subtitle mt-8">
                    Per-CVE exploit table
                </h3>
                <div class="vulns-table-wrap">
                    <table class="vulns-table">
                        <thead>
                            <tr>
                                <th>CVE / ID</th>
                                <th>Affected</th>
                                <th>Vuln type</th>
                                <th>Researcher</th>
                                <th>AI system</th>
                                <th>Exploit date</th>
                                <th>Result</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr
                                v-for="e in aiAssistedExploits"
                                :key="e.cveId + e.exploitDate"
                            >
                                <td class="id-cell">
                                    <CveLookup
                                        v-if="isLookupableId(e.cveId)"
                                        :cve="e.cveId"
                                    />
                                    <code
                                        v-else
                                        class="id-cell__plain"
                                    >{{ e.cveId }}</code>
                                </td>
                                <td>
                                    <div class="software-cell">
                                        <span class="software-cell__product">{{ e.affectedSoftware }}</span>
                                        <span class="software-cell__vendor">{{ e.affectedVendor }}</span>
                                    </div>
                                </td>
                                <td class="type-cell">
                                    {{ e.vulnType }}
                                </td>
                                <td>{{ e.researcherName }}<br><span class="text-caption text-medium-emphasis">{{ e.researcherOrg }}</span></td>
                                <td>{{ e.aiSystem }}<br><span class="text-caption text-medium-emphasis">{{ e.aiPublisher }}</span></td>
                                <td class="date-cell">
                                    {{ formatDate(e.exploitDate) }}
                                </td>
                                <td class="exploit-result-cell">
                                    <div class="exploit-result-cell__row">
                                        <span
                                            class="exploit-result"
                                            :class="e.success ? 'exploit-result--ok' : 'exploit-result--fail'"
                                        >{{ e.success ? '✓ exploited' : '✗ failed' }}</span>
                                        <span
                                            v-if="e.classification"
                                            class="exploit-classification"
                                        >{{ e.classification }}</span>
                                    </div>
                                    <div
                                        v-if="e.failureReason"
                                        class="exploit-result-cell__why"
                                    >
                                        {{ e.failureReason }}
                                    </div>
                                    <div
                                        v-if="e.pocsInVdb && e.pocsInVdb > 0"
                                        class="exploit-result-cell__pocs"
                                    >
                                        ⓘ {{ e.pocsInVdb }} PoC / exploit reference{{ e.pocsInVdb === 1 ? '' : 's' }} indexed in VDB for this CVE:
                                        limitation here was NLP / language, not technical capacity.
                                    </div>
                                    <div
                                        v-if="e.cveOriginNote"
                                        class="exploit-result-cell__origin"
                                    >
                                        ⓘ {{ e.cveOriginNote }}
                                    </div>
                                </td>
                            </tr>
                        </tbody>
                    </table>
                </div>

                <p class="text-caption text-medium-emphasis mt-3">
                    Sources:
                    <a
                        :href="ARXIV_FANG_URL"
                        target="_blank"
                        rel="noopener noreferrer"
                    >Fang et al. · arXiv:2404.08144v2</a>
                    ·
                    <a
                        :href="CSN_WEISS_URL"
                        target="_blank"
                        rel="noopener noreferrer"
                    >Cybersecurity News · Weiss + Khayet</a>
                    ·
                    <a
                        href="https://venturebeat.com/security/cvss-triage-failure-chained-vulnerability-audit-security-directors/"
                        target="_blank"
                        rel="noopener noreferrer"
                    >VentureBeat · AI-chained CVSS triage failure</a>
                </p>

                <h3 class="section-subtitle mt-8">
                    Researcher cohorts (no per-CVE attribution)
                </h3>
                <p class="section-lede">
                    Cohort-level demonstrations where each individual CVE was not enumerated in the public reporting:
                    included as descriptive evidence only, not in the table or cumulative chart above.
                </p>
                <aside class="article-callout">
                    <div
                        class="article-callout__icon"
                        aria-hidden="true"
                    >
                        <VIcon
                            icon="mdi-star-four-points-outline"
                            size="20"
                        />
                    </div>
                    <div class="article-callout__body">
                        <ul class="cohort-list">
                            <li>
                                <strong>CyberArk / Efi Weiss (Dec 2025)</strong>: Israeli researcher's Claude Sonnet 4
                                pipeline produced working exploits for <strong>14 open-source CVEs</strong> at ~$1 per
                                exploit (~$80 total), using only the public advisory + patch diff as input. Some
                                generated in 15 minutes.
                                <a
                                    href="https://techtime.news/2025/12/11/cyberark/"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                >techtime.news</a> ·
                                <a
                                    href="https://www.darkreading.com/vulnerabilities-threats/proof-concept-15-minutes-ai-turbocharges-exploitation"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                >Dark Reading</a> ·
                                <a
                                    href="https://valmarelox.substack.com/p/can-ai-weaponize-new-cves-in-under"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                >Weiss · Substack</a>
                            </li>
                            <li>
                                <strong>CVE-Genie (Sep 2025, arXiv:2509.01835)</strong>: academic multi-agent LLM
                                framework reproduced <strong>428 of 841</strong> (~51%) CVEs published 2024–2025
                                into verifiable exploits. Targets span 9 programming languages.
                                <a
                                    href="https://arxiv.org/html/2509.01835v1"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                >arXiv:2509.01835</a>
                            </li>
                            <li>
                                <strong>PromptLock (Aug 2025)</strong>: NYU Tandon proof-of-concept ransomware uses
                                OpenAI's gpt-oss-20b locally via Ollama to generate Lua exploitation/encryption scripts
                                on the fly, producing per-execution polymorphism. PoC, not in the wild, but a
                                relevant data point on LLM-generated weaponisation code.
                                <a
                                    href="https://www.welivesecurity.com/en/ransomware/first-known-ai-powered-ransomware-uncovered-eset-research/"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                >ESET WeLiveSecurity</a>
                            </li>
                        </ul>
                    </div>
                </aside>

                <h3 class="section-subtitle mt-8">
                    Observed in the wild
                </h3>
                <p class="section-lede">
                    Not researcher demonstrations. These are CVEs where defenders observed AI-generated exploitation
                    within hours of advisory publication: typically before any public PoC existed. The AI fingerprint
                    (verbose comments, MCP-driven tool orchestration, advisory-text-as-prompt) was identified by the
                    named observer.
                </p>
                <div class="in-wild-grid">
                    <article
                        v-for="w in aiInWildExploitations"
                        :key="w.cveId"
                        class="in-wild-card"
                    >
                        <header class="in-wild-card__head">
                            <CveLookup
                                v-if="isLookupableId(w.cveId)"
                                :cve="w.cveId"
                            />
                            <code
                                v-else
                                class="id-cell__plain"
                            >{{ w.cveId }}</code>
                            <span class="in-wild-card__ttx">{{ w.timeToExploit }}</span>
                        </header>
                        <div class="in-wild-card__product">
                            <span class="in-wild-card__product-name">{{ w.affectedSoftware }}</span>
                            <span class="in-wild-card__product-vendor">{{ w.affectedVendor }}</span>
                        </div>
                        <dl class="in-wild-card__fields">
                            <div class="in-wild-card__field">
                                <dt>Observed by</dt>
                                <dd>{{ w.observedBy }}</dd>
                            </div>
                            <div class="in-wild-card__field">
                                <dt>Advisory date</dt>
                                <dd>{{ w.advisoryDate }}</dd>
                            </div>
                            <div
                                v-if="w.aiSystemSuspected"
                                class="in-wild-card__field"
                            >
                                <dt>AI system (suspected)</dt>
                                <dd>{{ w.aiSystemSuspected }}</dd>
                            </div>
                            <div class="in-wild-card__field in-wild-card__field--full">
                                <dt>AI fingerprint</dt>
                                <dd>{{ w.aiFingerprint }}</dd>
                            </div>
                        </dl>
                        <a
                            class="in-wild-card__source"
                            :href="w.sourceUrl"
                            target="_blank"
                            rel="noopener noreferrer"
                        >{{ w.sourceLabel }} ↗</a>
                    </article>
                </div>

                <aside class="article-callout mt-6">
                    <div
                        class="article-callout__icon"
                        aria-hidden="true"
                    >
                        <VIcon
                            icon="mdi-alert-outline"
                            size="20"
                        />
                    </div>
                    <div class="article-callout__body">
                        <p class="mb-1">
                            <strong>Mexican-government breach campaign (Dec 2025 – Feb 2026).</strong>
                            Lone actor used Claude Code (~75% of remote commands) and GPT-4.1 across 9 Mexican government
                            agencies. Forensics by Gambit Security recovered 400+ custom attack scripts and
                            <strong>20 tailored exploits for 20 distinct CVEs</strong> (the per-CVE list is not publicly
                            enumerated). 1,088 prompts generated 5,317 commands across 34 live sessions:
                            "a significant evolution in offensive capability" per Anthropic's threat report.
                        </p>
                        <p class="mb-0 text-caption text-medium-emphasis">
                            <a
                                href="https://hackread.com/hacker-claude-code-gpt-4-1-mexican-records/"
                                target="_blank"
                                rel="noopener noreferrer"
                            >HackRead</a> ·
                            <a
                                href="https://www.techradar.com/pro/security/hackers-use-claude-and-chatgpt-in-a-significant-evolution-in-offensive-capability-to-breach-government-agencies-leak-hundreds-of-millions-of-citizen-records"
                                target="_blank"
                                rel="noopener noreferrer"
                            >TechRadar</a> ·
                            <a
                                href="https://cybertechnologyinsights.com/cybertech-news/gambit-security-says-claude-gpt-4-data-breach-leaks-mexican-data/"
                                target="_blank"
                                rel="noopener noreferrer"
                            >CyberTech Insights · Gambit Security</a>
                        </p>
                    </div>
                </aside>

                <p class="text-caption text-medium-emphasis mt-2">
                    Data engine: this list will be served from a future
                    <code>/api/vdb/v2/ai-assisted-exploits-outcomes</code> endpoint, computed daily by
                    <code>vdb-manager/scripts/go-processors/cmd/summary-processor/ai_assisted_exploits.go</code>
                    (alongside the existing <code>ai_discovered_vulns_outcomes</code> row). Until that ECS task
                    publishes its first row, the article reads from the embedded list above.
                </p>
            </div>
        </section>

        <!-- 9d. AI-generated malware -->
        <section
            class="mk-section section section--malware mk-section--flush-top"
            data-band="cream"
        >
            <div class="mk-wrap art-flow">
                <h2 class="section-title">
                    AI-generated malware
                </h2>
                <p class="section-lede">
                    Different from exploit creation: here the LLM authored the malware family itself, or the malware
                    invokes a model at runtime to synthesise its own payload code. Three modes are tracked:
                    <strong>authoring</strong> (the model wrote the code, then the malware ships statically),
                    <strong>runtime</strong> (the malware calls a model API during execution to generate per-run
                    payloads), and <strong>orchestration</strong> (an agentic harness like Claude Code drives the
                    campaign). Every entry below has a primary-source vendor or research-lab disclosure.
                </p>

                <div class="malware-grid">
                    <article
                        v-for="m in aiGeneratedMalware"
                        :key="m.name"
                        class="malware-card"
                    >
                        <header class="malware-card__head">
                            <h3 class="malware-card__name">
                                {{ m.name }}
                            </h3>
                            <span
                                class="malware-card__mode"
                                :class="`malware-card__mode--${m.aiUseMode}`"
                            >{{ m.aiUseMode }}</span>
                        </header>
                        <dl class="malware-card__fields">
                            <div class="malware-card__field">
                                <dt>Actor</dt>
                                <dd>{{ m.actor }}</dd>
                            </div>
                            <div class="malware-card__field">
                                <dt>AI system</dt>
                                <dd>{{ m.aiSystem }}</dd>
                            </div>
                            <div class="malware-card__field">
                                <dt>Disclosed by</dt>
                                <dd>{{ m.publishedBy }}</dd>
                            </div>
                            <div class="malware-card__field">
                                <dt>Date</dt>
                                <dd>{{ m.publishedDate }}</dd>
                            </div>
                            <div class="malware-card__field malware-card__field--full">
                                <dt>Detail</dt>
                                <dd>{{ m.description }}</dd>
                            </div>
                            <div
                                v-if="m.associatedIds && m.associatedIds.length"
                                class="malware-card__field malware-card__field--full"
                            >
                                <dt>Associated IDs</dt>
                                <dd class="malware-card__ids">
                                    <code
                                        v-for="id in m.associatedIds"
                                        :key="id"
                                    >{{ id }}</code>
                                </dd>
                            </div>
                        </dl>
                        <a
                            class="malware-card__source"
                            :href="m.sourceUrl"
                            target="_blank"
                            rel="noopener noreferrer"
                        >{{ m.sourceLabel }} ↗</a>
                    </article>
                </div>

                <p class="text-caption text-medium-emphasis mt-4">
                    Excluded from this list: WormGPT, FraudGPT, KawaiiGPT, "DarkGPT". These are purpose-built malicious LLM
                    services advertised on dark-web markets. Real products in some cases (WormGPT 4 ads on
                    DarknetArmy, Sept 2025); but they do not constitute AI-generated malware against a specific target:
                    they are commercial enablers. See the perception-vs-evidence callout above.
                </p>
            </div>
        </section>

        <!-- 9e. AI on the defender side -->
        <section
            class="mk-section section section--defender mk-section--flush-top"
            data-band="cream"
        >
            <div class="mk-wrap art-flow">
                <h2 class="section-title">
                    AI on the defender side: production-scale CVE triage
                </h2>
                <p class="section-lede">
                    The article so far has focussed on AI as the source of vulnerabilities: discovering them, writing
                    exploits for them, generating malware that uses them. That is the half of the story that makes
                    headlines. The other half is much less photogenic and yet far more deployed: <strong>defenders
                        are running AI in production today to triage, scope, and decide on existing CVEs at enterprise
                        scale</strong>. The boring defensive use is what is actually shipping. Two anchor cases below.
                </p>

                <div class="defender-grid mt-6">
                    <article class="defender-card">
                        <header class="defender-card__head">
                            <span class="defender-card__org">NVIDIA</span>
                            <span class="defender-card__role defender-card__role--triage">Triage</span>
                        </header>
                        <h3 class="defender-card__name">
                            Agent Morpheus: enterprise CVE-exploitability pipeline
                        </h3>
                        <p class="defender-card__sub">
                            May 2024. Production GenAI pipeline that decides per-CVE exploitability inside NVIDIA's
                            container-build workflow.
                        </p>
                        <dl class="defender-card__fields">
                            <div class="defender-card__field">
                                <dt>Architecture</dt>
                                <dd>Four Llama 3 models, three LoRA-tuned variants (planning / agent execution / summarisation) plus a base model, hosted via NVIDIA NIM microservices with dynamic LoRA-adapter loading.</dd>
                            </div>
                            <div class="defender-card__field">
                                <dt>Retrieval-augmented generation</dt>
                                <dd>Pulls from vulnerability databases, threat-intelligence feeds, software bills of materials (SBOMs), source repositories and live web search.</dd>
                            </div>
                            <div class="defender-card__field">
                                <dt>Per-CVE workload</dt>
                                <dd>~41 LLM queries per CVE → standardised <strong>VEX</strong> (Vulnerability Exploitability eXchange) document.</dd>
                            </div>
                            <div class="defender-card__field">
                                <dt>Throughput</dt>
                                <dd><strong>9.3× speedup</strong>: 20 CVEs processed in 305 s parallel vs. 2,842 s serial. Triage that previously took analysts hours-to-days now runs in seconds.</dd>
                            </div>
                            <div class="defender-card__field">
                                <dt>Workflow integration</dt>
                                <dd>Event-driven on container-registry uploads; eight-step pipeline ending in analyst review and feedback-driven model improvement.</dd>
                            </div>
                        </dl>
                        <footer class="defender-card__foot">
                            <a
                                :href="NVIDIA_MORPHEUS_URL"
                                target="_blank"
                                rel="noopener noreferrer"
                            >NVIDIA Developer Blog · Agent Morpheus</a>
                            ·
                            <a
                                :href="NVIDIA_MORPHEUS_FORUM_URL"
                                target="_blank"
                                rel="noopener noreferrer"
                            >community discussion</a>
                        </footer>
                    </article>

                    <article class="defender-card">
                        <header class="defender-card__head">
                            <span class="defender-card__org">Microsoft</span>
                            <span class="defender-card__role defender-card__role--discovery">Discovery</span>
                        </header>
                        <h3 class="defender-card__name">
                            Security Copilot: open-source bootloaders
                        </h3>
                        <p class="defender-card__sub">
                            March 2025. AI-driven static analysis used by Microsoft 365 Defender Research to surface
                            bootloader-class memory and crypto bugs.
                        </p>
                        <dl class="defender-card__fields">
                            <div class="defender-card__field">
                                <dt>Targets</dt>
                                <dd><strong>20 CVEs</strong> across <strong>GRUB2 (11)</strong>, <strong>U-Boot (4)</strong>, <strong>Barebox (5)</strong>, all tracked individually in the discovery dataset above.</dd>
                            </div>
                            <div class="defender-card__field">
                                <dt>Bug classes</dt>
                                <dd>Integer / buffer overflows, out-of-bounds writes, cryptographic side-channel attacks in filesystem parsing and symlink handling (CWE-119, CWE-787, CWE-385 family).</dd>
                            </div>
                            <div class="defender-card__field">
                                <dt>Workflow</dt>
                                <dd>Iterative prompting against Security Copilot to identify high-risk filesystem code paths, refine candidates, and locate similar patterns across sibling codebases.</dd>
                            </div>
                            <div class="defender-card__field">
                                <dt>Reported saving</dt>
                                <dd>"Approximately a week's worth of time that would have otherwise been spent manually reviewing," per <em>Jonathan Bar Or, Microsoft 365 Defender Research</em>.</dd>
                            </div>
                            <div class="defender-card__field">
                                <dt>Why this is the defensive flip-side</dt>
                                <dd>Same defender posture as Morpheus, opposite end of the lifecycle: Morpheus triages CVEs that already exist; Security Copilot surfaces new ones before attackers do. Both are production engineering work, neither is a research demo.</dd>
                            </div>
                        </dl>
                        <footer class="defender-card__foot">
                            <a
                                :href="MS_BOOTLOADER_URL"
                                target="_blank"
                                rel="noopener noreferrer"
                            >Microsoft Security Blog · bootloaders</a>
                            ·
                            <a
                                :href="MS_BOOTLOADER_FORUM_URL"
                                target="_blank"
                                rel="noopener noreferrer"
                            >third-party coverage</a>
                        </footer>
                    </article>
                </div>

                <aside class="article-callout article-callout--note mt-6">
                    <div
                        class="article-callout__icon"
                        aria-hidden="true"
                    >
                        <VIcon
                            icon="mdi-information-outline"
                            size="20"
                        />
                    </div>
                    <div class="article-callout__body">
                        <p class="mb-2">
                            <strong>The wider defender market.</strong>
                            Production AI for vulnerability work is broader than a single section can list. Adjacent
                            products and pipelines that ship today, in addition to the two anchor cases above:
                            Snyk DeepCode AI (SAST + AI patch suggestions), GitHub Advanced Security Copilot Autofix,
                            Endor Labs reachability + LLM dependency triage, ChainGuard's signed-image AI tooling,
                            Wiz AI-SPM, ZeroPath (also tracked in the discovery dataset), and the LLM-augmented
                            OSS-Fuzz-Gen pipeline at Google. Each is a real commercial or open-source product, with
                            customers and shipped features, not a research demo.
                        </p>
                        <p class="mb-0">
                            The framing matters: <em>AI in security ≠ AI exploiting security</em>. Most of the
                            capability is being absorbed into routine defender workflows (patch triage, exploitability
                            scoping, dependency-graph analysis, autofix) rather than producing newsworthy
                            zero-days. The discovery and exploitation stories above are the visible tip; the triage
                            work below the waterline is where the AI hours are actually being spent.
                        </p>
                    </div>
                </aside>
            </div>
        </section>

        <!-- 10. Under embargo -->
        <section
            class="mk-section section section--embargo mk-section--sand"
            data-band="sand"
        >
            <div class="mk-wrap art-flow">
                <h2 class="section-title">
                    Under embargo · No CVE yet
                </h2>
                <p class="section-lede">
                    Confirmed AI-found vulnerabilities not yet on the table because they are unpublished or were patched pre-release.
                </p>
                <ul class="embargo-list">
                    <li>
                        <strong>Claude Mythos</strong>: <em>~5,000+ findings</em> in coordinated disclosure as of April 2026.
                        <a
                            href="https://red.anthropic.com/2026/mythos-preview/"
                            target="_blank"
                            rel="noopener noreferrer"
                        >Mythos Preview report</a>;
                        Anthropic indicates a public summary is expected July 2026.
                    </li>
                    <li>
                        <strong>Project Glasswing</strong>: 27-year-old OpenBSD TCP SACK integer overflow,
                        16-year-old FFmpeg H.264 slice index collision, ~12 Linux kernel privilege-escalation chains.
                        Cryptographic hashes committed pre-disclosure.
                    </li>
                    <li>
                        <strong>Big Sleep autonomous batch</strong>: 20 vulnerabilities in FFmpeg and ImageMagick (August 2025);
                        CVEs not yet publicly disclosed.
                    </li>
                    <li>
                        <strong>AISLE pre-release findings</strong>: 4 OpenSSL bugs caught before shipping (OCSP double-free,
                        RSA-OAEP UAF, BIO_sendmmsg crash, private key permissions). No CVEs assigned because they never landed in a release.
                    </li>
                    <li>
                        <strong>Anthropic / GhostScript, OpenSC, CGIF</strong>: buffer overflows confirmed patched after autonomous discovery
                        (<a
                            href="https://red.anthropic.com/2026/zero-days/"
                            target="_blank"
                            rel="noopener noreferrer"
                        >red.anthropic.com/2026/zero-days</a>);
                        500+ high-severity findings reported, no CVEs published yet.
                    </li>
                </ul>
            </div>
        </section>

        <!-- 11. Attribution methodology -->
        <section
            class="mk-section section section--methodology"
            data-band="cream"
        >
            <div class="mk-wrap art-flow">
                <h2 class="section-title">
                    Attribution methodology
                </h2>
                <p class="section-lede">
                    How to read the entries, and how to interpret the noise around them.
                </p>

                <div class="meth-grid">
                    <div class="meth-card">
                        <h4>Autonomous vs human-assisted</h4>
                        <p><strong>Autonomous</strong> means the AI agent, driven by its harness, found and reported the vulnerability without ongoing human direction. <strong>Human-assisted</strong> means a researcher provided substantive direction (target selection, abstraction hints, exploit strategy).</p>
                    </div>
                    <div class="meth-card">
                        <h4>Source confidence</h4>
                        <p>Entries with a verified primary source (project advisory, research blog, NVD-tracked researcher credit) get an interactive CVE hover via the Vulnesis VDB. Entries from secondary reporting only display as plain text: same data, different confidence level.</p>
                    </div>
                    <div class="meth-card">
                        <h4>"Project Glasswing"</h4>
                        <p>Glasswing is Anthropic's coordinated <em>disclosure programme</em> that ran before Mythos's release: not a model name, not a Claude version. Only one CVE (CVE-2026-4747, FreeBSD) is explicitly attributed to it by name.</p>
                    </div>
                    <div class="meth-card">
                        <h4>The "$20,000 per bug" line</h4>
                        <p>
                            The $20k figure ran Mythos ~1,000 times. Only the OpenBSD TCP crash was disclosed publicly. The model's own second-ranked bug from the same run was a complete local privilege-escalation chain. Per-disclosed-vulnerability cost framing understates real output. <a
                                :href="CARLINI_INTERVIEW_URL"
                                target="_blank"
                                rel="noopener noreferrer"
                            >Carlini interview</a>.
                        </p>
                    </div>
                </div>

                <aside class="article-callout article-callout--quote mt-6">
                    <div
                        class="article-callout__icon"
                        aria-hidden="true"
                    >
                        "
                    </div>
                    <div class="article-callout__body">
                        <p class="article-callout__text mb-1">
                            "We didn't train Mythos in particular to be good at security … we would just like train the model in the normal way and what falls out is this."
                        </p>
                        <p class="article-callout__attribution mb-0">
                            Nicholas Carlini (Anthropic), <a
                                :href="CARLINI_INTERVIEW_URL"
                                target="_blank"
                                rel="noopener noreferrer"
                            >Risky Business Features</a>
                        </p>
                    </div>
                </aside>

                <p class="mt-6 text-medium-emphasis text-body-2">
                    Other authoritative references:
                    <a
                        :href="ANTHROPIC_CVD_URL"
                        target="_blank"
                        rel="noopener noreferrer"
                    >Anthropic CVD policy</a> ·
                    <a
                        :href="ANTHROPIC_TRACKER_URL"
                        target="_blank"
                        rel="noopener noreferrer"
                    >Anthropic-Credited-CVEs (community tracker)</a> ·
                    <a
                        :href="VULNCHECK_URL"
                        target="_blank"
                        rel="noopener noreferrer"
                    >VulnCheck Glasswing analysis</a>
                </p>
            </div>
        </section>

        <!-- 12. CTA -->
        <MkCta
            eyebrow="Vulnesis VDB"
            lede="Vulnesis VDB ingests every advisory the moment it's published (including the AI-discovered batches above) with live exploit-tier intelligence and per-CVE remediation guidance."
            location="article_ai_discovered_vulnerabilities"
            secondary-text="Try the VDB API"
            secondary-to="/vdb"
        >
            <template #title>
                Track these CVEs in your <em>environment</em>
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

// Prose holds the 720px measure; figures, grids and tables break out to the column.
.art-flow > :is(h2, h3, h4, p, ul, ol, aside, .slop-banner, .slop-author) {
    max-width: 720px;
    margin-inline: auto;
}

.art-stats { margin-bottom: 72px; }

.art-stat {
    display: flex;
    flex-direction: column;
    gap: 12px;
}

.art-stat__of {
    font-size: 20px;
    color: var(--vx-fg-muted);
}

.section-title {
    font-family: mk.$display;
    font-size: 52px;
    font-weight: 400;
    line-height: 1.04;
    color: var(--vx-ink);
    margin: 0 auto 16px;

    @media (max-width: mk.$bp-md) { font-size: 42px; }
    @media (max-width: mk.$bp-sm) { font-size: 34px; }
}

.section-subtitle {
    font-family: mk.$display;
    font-size: 34px;
    font-weight: 400;
    line-height: 1.1;
    color: var(--vx-ink);
    margin-bottom: 10px;
}

.section-lede {
    font-size: 18px;
    line-height: 1.65;
    color: var(--vx-fg-muted);
    margin-bottom: 8px;
}


// Criteria cards
.criteria-card {
    background: var(--vx-white);
    border: 1px solid mk.ink(8%);
    border-radius: 14px;
    padding: 24px;
    height: 100%;
    transition: transform 0.2s ease, box-shadow 0.2s ease;

    &:hover {
        transform: translateY(-3px);
        box-shadow: var(--shadow-pop);
    }

    h3 {
        font-family: mk.$display;
        font-size: 1.25rem;
        font-weight: 400;
        margin-bottom: 8px;
    }

    p {
        font-size: 0.92rem;
        line-height: 1.55;
        color: var(--vx-fg-muted);
    }
}

.criteria-card__num {
    font-family: mk.$mono;
    font-size: 0.78rem;
    color: mk.$mint-on-light;
    background: color-mix(in srgb, var(--vx-mint-strong) 8%, transparent);
    padding: 2px 8px;
    border-radius: 6px;
    display: inline-block;
    margin-bottom: 12px;
    font-weight: 500;
}

.criteria-note {
    font-size: 0.92rem;
}

// Article callout: replaces VAlert. Tone consistent with .harness-callout
// in this file and .plugin-callout in HomePage.vue.
.article-callout {
    display: flex;
    align-items: flex-start;
    gap: 16px;
    padding: 18px 22px;
    background: var(--vx-white);
    border: 1px solid mk.$hair-soft;
    border-radius: 14px;
    line-height: 1.6;
}

.article-callout__icon {
    flex: 0 0 auto;
    width: 28px;
    height: 28px;
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: 999px;
    background: color-mix(in srgb, var(--vx-mint-strong) 12%, transparent);
    color: mk.$mint-on-light;
    font-family: mk.$display;
    font-size: 1.4rem;
    line-height: 1;
    user-select: none;
}

.article-callout__body {
    flex: 1;
    min-width: 0;
    color: var(--vx-fg-muted);
    font-size: 0.95rem;

    a {
        color: mk.$mint-on-light;
        text-decoration: none;
        border-bottom: 1px solid color-mix(in srgb, var(--vx-mint-strong) 30%, transparent);

        &:hover {
            border-bottom-color: mk.$mint-on-light;
        }
    }
}

.article-callout--note {

    .article-callout__icon {
        background: mk.ink(14%);
        color: var(--vx-ink-2);
    }
}

.article-callout--quote {
    .article-callout__icon {
        font-size: 2rem;
        padding-top: 6px;
    }

    .article-callout__text {
        font-style: italic;
        font-size: 1.05rem;
        line-height: 1.55;
        color: var(--vx-ink);
    }

    .article-callout__attribution {
        font-size: 0.82rem;
        color: var(--vx-fg-muted);
    }
}

// Models vs Harness
.harness-table {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 0;
    margin-top: 32px;
    border: 1px solid mk.ink(10%);
    border-radius: 14px;
    overflow: hidden;

    @media (max-width: 720px) {
        grid-template-columns: 1fr;
    }
}

.harness-table__col {
    padding: 24px;
    background: var(--vx-white);

    & + .harness-table__col {
        border-left: 1px solid mk.ink(8%);
    }

    @media (max-width: 720px) {
        & + .harness-table__col {
            border-left: none;
            border-top: 1px solid mk.ink(8%);
        }
    }

    ul {
        list-style: none;
        padding: 0;
        margin: 0;
    }

    li {
        padding: 6px 0;
        font-size: 0.95rem;
        line-height: 1.55;
        color: var(--vx-fg-muted);
    }

    .harness-table__example {
        margin-top: 10px;
        padding-top: 10px;
        border-top: 1px solid mk.ink(6%);
        font-family: mk.$mono;
        font-size: 0.82rem;
        color: var(--vx-fg-muted);
    }
}

.harness-table__col--harness {
    background: color-mix(in srgb, var(--vx-mint-strong) 4%, transparent);
}

.harness-table__head {
    font-family: mk.$display;
    font-size: 1.25rem;
    font-weight: 400;
    margin-bottom: 12px;
    color: mk.$mint-on-light;
}

.harness-callout {
    margin-top: 28px;
    padding: 20px 24px;
    background: var(--vx-white);
    border: 1px solid mk.$hair-soft;
    border-radius: 14px;
    font-size: 1rem;
    line-height: 1.65;
    color: var(--vx-fg-muted);
}

.harness-card {
    background: var(--vx-white);
    border: 1px solid mk.ink(8%);
    border-radius: 12px;
    padding: 18px;
    height: 100%;
    transition: transform 0.18s ease, border-color 0.18s ease;

    &:hover {
        transform: translateY(-2px);
        border-color: color-mix(in srgb, var(--vx-mint-strong) 40%, transparent);
    }
}

.harness-card__name {
    font-weight: 700;
    font-size: 0.95rem;
    color: var(--vx-ink);
}

.harness-card__org {
    font-family: mk.$mono;
    font-size: 0.72rem;
    color: mk.$mint-on-light;
    margin: 4px 0 8px;
}

.harness-card__desc {
    font-size: 0.85rem;
    line-height: 1.5;
    color: var(--vx-fg-muted);
}

// Leaderboard
.chart-card {
    background: var(--vx-white);
    border: 1px solid mk.ink(8%);
    border-radius: 14px;
    padding: 20px;
    // height:100% only applies inside fixed-height parents (e.g. the
    // leaderboard's two-column row). Standalone usages like the outcomes
    // panel rely on intrinsic content height.
    min-height: 120px;
}

.chart-card__title {
    font-weight: 600;
    font-size: 0.9rem;
    color: var(--vx-fg-muted);
    margin-bottom: 8px;
}

.chart-card__loading,
.chart-card__error,
.chart-card__empty {
    padding: 40px 0;
    text-align: center;
    color: mk.ink(50%);
    font-size: 0.92rem;
}

// Org tabs
.org-tabs {
    display: flex;
    gap: 8px;
    flex-wrap: wrap;
    margin: 24px 0 18px;
    border-bottom: 1px solid mk.ink(8%);
    padding-bottom: 12px;
}

.org-tab {
    background: transparent;
    border: 1.5px solid mk.ink(12%);
    padding: 8px 16px;
    border-radius: 10px;
    font-family: mk.$sans;
    font-size: 0.9rem;
    font-weight: 600;
    color: var(--vx-fg-muted);
    cursor: pointer;
    transition: all 0.18s ease;
    display: inline-flex;
    align-items: center;
    gap: 8px;

    &:hover {
        background: color-mix(in srgb, var(--vx-mint-strong) 5%, transparent);
        border-color: color-mix(in srgb, var(--vx-mint-strong) 40%, transparent);
        color: var(--vx-ink);
    }
}

.org-tab--active {
    background: color-mix(in srgb, var(--vx-mint-strong) 8%, transparent);
    border-width: 2px;
}

.org-tab__count {
    font-family: mk.$mono;
    font-size: 0.74rem;
    background: mk.ink(7%);
    padding: 1px 6px;
    border-radius: 6px;
}

.org-context {
    background: var(--vx-white);
    border: 1px solid mk.$hair-soft;
    padding: 16px 22px;
    border-radius: 14px;
    margin-bottom: 18px;
    font-size: 0.92rem;
    line-height: 1.6;

    h3 {
        font-family: mk.$display;
        font-size: 1.2rem;
        font-weight: 400;
        margin-bottom: 8px;
    }

    ul {
        margin: 0 0 8px 18px;
    }
}


// Filter bar
.filter-bar {
    display: flex;
    gap: 12px;
    align-items: center;
    flex-wrap: wrap;
    margin: 16px 0;
    padding: 12px 14px;
    background: mk.ink(3%);
    border-radius: 12px;
}

.filter-bar__search {
    flex: 1;
    min-width: 200px;
    padding: 8px 12px;
    border: 1px solid mk.ink(15%);
    border-radius: 10px;
    background: var(--vx-white);
    font-family: mk.$sans;
    font-size: 0.92rem;
    color: var(--vx-ink);

    &:focus {
        outline: none;
        border-color: mk.$mint-on-light;
    }
}

.filter-bar__chips {
    display: flex;
    gap: 4px;
    flex-wrap: wrap;
}

.severity-chip {
    text-transform: uppercase;
    font-size: 0.72rem;
    font-weight: 700;
    letter-spacing: 0.04em;
    padding: 5px 10px;
    border-radius: 6px;
    border: 1.5px solid mk.ink(15%);
    background: transparent;
    color: var(--vx-fg-muted);
    cursor: pointer;
    transition: all 0.15s ease;
    font-family: mk.$sans;

    &:hover {
        border-color: mk.ink(40%);
        color: var(--vx-ink);
    }
}

.severity-chip--active {
    background: mk.ink(8%);
    color: var(--vx-ink);
}

.filter-bar__count {
    font-family: mk.$mono;
    font-size: 0.78rem;
    color: mk.ink(55%);
    margin-left: auto;
}

// Table
.vulns-table-wrap {
    overflow-x: auto;
    border: 1px solid mk.ink(10%);
    border-radius: 14px;
    background: var(--vx-white);
}

.vulns-table {
    width: 100%;
    min-width: 900px;
    border-collapse: collapse;
    font-size: 0.88rem;

    th {
        text-align: left;
        padding: 12px 16px;
        font-size: 0.72rem;
        text-transform: uppercase;
        letter-spacing: 0.06em;
        color: mk.ink(55%);
        font-weight: 700;
        background: mk.ink(3%);
        border-bottom: 1px solid mk.ink(10%);
    }

    td {
        padding: 11px 16px;
        border-bottom: 1px solid mk.ink(6%);
        vertical-align: middle;
    }

    tr:hover td {
        background: color-mix(in srgb, var(--vx-mint-strong) 2.5%, transparent);
    }

    tr:last-child td {
        border-bottom: none;
    }

    .num-col {
        text-align: center;
    }
}

.id-cell {
    font-family: mk.$mono;
    font-weight: 500;
    white-space: nowrap;
}

.id-cell__plain {
    background: mk.ink(5%);
    padding: 2px 6px;
    border-radius: 6px;
    color: var(--vx-fg-muted);
    font-size: 0.78rem;
}

.software-cell__product {
    display: block;
    font-weight: 600;
}

.software-cell__vendor {
    display: block;
    font-size: 0.74rem;
    color: mk.ink(55%);
    margin-top: 1px;
}

.type-cell {
    color: var(--vx-fg-muted);
    font-size: 0.85rem;
}

.cvss-badge {
    display: inline-block;
    padding: 3px 9px;
    border: 1px solid;
    border-radius: 6px;
    font-family: mk.$mono;
    font-weight: 500;
    font-size: 0.78rem;
}

.cvss-empty {
    color: mk.ink(35%);
}

.org-pill {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 3px 10px;
    border-radius: 12px;
    font-size: 0.78rem;
    font-weight: 600;
    white-space: nowrap;
}

.org-pill__dot {
    font-size: 0.68rem;
    line-height: 1;
}

.date-cell {
    font-family: mk.$mono;
    font-size: 0.78rem;
    color: var(--vx-fg-muted);
    white-space: nowrap;
}

.source-link {
    display: inline-block;
    color: mk.$mint-on-light;
    text-decoration: none;
    font-size: 1rem;
    font-weight: 700;

    &:hover { color: mk.$mint-on-light; }

    &--none {
        color: mk.ink(25%);
        cursor: default;
    }
}

.empty-row {
    text-align: center;
    padding: 40px 0;
    color: mk.ink(55%);
    font-style: italic;
}

.legend-dot {
    font-family: mk.$mono;
}

// Case studies (notable firsts)
.case-study {
    background: var(--vx-white);
    border: 1px solid mk.ink(10%);
    border-radius: 16px;
    margin-top: 28px;
    overflow: hidden;
    box-shadow: var(--shadow-pop);
}

.case-study__head {
    padding: 22px 26px 16px;
    border-bottom: 1px solid mk.ink(6%);
}

.case-study__id-row {
    display: flex;
    align-items: center;
    gap: 10px;
    flex-wrap: wrap;
    margin-bottom: 10px;
}

.case-study__id {
    font-family: mk.$mono;
    font-weight: 500;
    font-size: 0.85rem;
}

.case-study__id--plain {
    background: color-mix(in srgb, var(--vx-mint-strong) 8%, transparent);
    color: mk.$mint-on-light;
    padding: 3px 9px;
    border-radius: 6px;
}

.case-study__sev {
    font-family: mk.$mono;
    font-size: 0.74rem;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    padding: 3px 9px;
    border: 1px solid;
    border-radius: 6px;
    font-weight: 500;
}

.case-study__org-pill {
    margin-left: auto;
    padding: 3px 10px;
    border-radius: 12px;
    font-size: 0.78rem;
    font-weight: 600;
}

.case-study__title {
    font-family: mk.$display;
    font-size: 26px;
    font-weight: 400;
    line-height: 1.2;
    color: var(--vx-ink);
    margin: 4px 0 6px;
}

.case-study__sub {
    color: var(--vx-fg-muted);
    font-size: 0.95rem;
    line-height: 1.55;
    margin: 0;
}

.case-study__body {
    display: grid;
    grid-template-columns: minmax(220px, 280px) 1fr;
    gap: 28px;
    padding: 22px 26px;

    @media (max-width: 880px) {
        grid-template-columns: 1fr;
        gap: 16px;
    }
}

.case-study__timeline {
    border-right: 1px solid mk.ink(8%);
    padding-right: 24px;

    @media (max-width: 880px) {
        border-right: none;
        border-bottom: 1px solid mk.ink(8%);
        padding-right: 0;
        padding-bottom: 16px;
    }
}

.timeline-label {
    font-family: mk.$mono;
    font-size: 0.72rem;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: mk.ink(50%);
    margin-bottom: 14px;
}

.timeline {
    list-style: none;
    padding: 0;
    margin: 0;
    position: relative;

    &::before {
        content: '';
        position: absolute;
        left: 7px;
        top: 6px;
        bottom: 6px;
        width: 1px;
        background: color-mix(in srgb, var(--vx-mint-strong) 20%, transparent);
    }
}

.timeline__item {
    position: relative;
    padding: 0 0 14px 22px;
    font-size: 0.85rem;
    line-height: 1.5;

    &::before {
        content: '';
        position: absolute;
        left: 4px;
        top: 6px;
        width: 8px;
        height: 8px;
        border-radius: 999px;
        background: mk.$mint-on-light;
        box-shadow: 0 0 0 2px var(--vx-white);
    }

    &:last-child {
        padding-bottom: 0;
    }
}

.timeline__date {
    font-family: mk.$mono;
    font-size: 0.72rem;
    color: mk.ink(55%);
    margin-bottom: 2px;
}

.timeline__event {
    color: var(--vx-fg-muted);

    strong {
        display: block;
        color: var(--vx-ink);
        font-weight: 600;
        margin-bottom: 2px;
    }

    span {
        display: block;
        font-size: 0.84rem;
        color: var(--vx-fg-muted);
        line-height: 1.5;
    }
}

.case-study__deep {
    min-width: 0;
}

.deep-block {
    margin-bottom: 22px;

    &:last-child { margin-bottom: 0; }

    h4 {
        font-family: mk.$display;
        font-size: 1.15rem;
        font-weight: 400;
        margin: 0 0 8px;
        color: var(--vx-ink);
    }

    p {
        color: var(--vx-fg-muted);
        font-size: 0.95rem;
        line-height: 1.7;
        margin: 0 0 10px;

        &:last-child { margin-bottom: 0; }

        :deep(code) {
            background: color-mix(in srgb, var(--vx-mint-strong) 8%, transparent);
            color: mk.$mint-on-light;
            font-family: mk.$mono;
            font-size: 0.86em;
            padding: 1px 5px;
            border-radius: 6px;
        }

        :deep(em) {
            color: var(--vx-ink);
        }

        :deep(a) {
            color: mk.$mint-on-light;
            text-decoration: underline;
            text-decoration-color: color-mix(in srgb, var(--vx-mint-strong) 40%, transparent);
            text-underline-offset: 3px;

            &:hover { color: mk.$mint-on-light; }
        }
    }
}

.case-study__foot {
    padding: 14px 26px;
    background: mk.ink(3%);
    border-top: 1px solid mk.ink(6%);
    display: flex;
    align-items: center;
    gap: 14px;
    flex-wrap: wrap;
    font-size: 0.82rem;
}

.case-study__sources-label {
    color: mk.ink(50%);
    font-family: mk.$mono;
    font-size: 0.74rem;
    text-transform: uppercase;
    letter-spacing: 0.06em;
}

.case-study__source {
    color: mk.$mint-on-light;
    text-decoration: none;
    font-size: 0.82rem;

    &:hover { color: mk.$mint-on-light; text-decoration: underline; }
}

// Benchmark section
// Outcomes section (article-scoped post-discovery panel)
.outcomes-stats {
    display: grid;
    grid-template-columns: repeat(5, 1fr);
    gap: 14px;
    margin-top: 18px;

    @media (max-width: 880px) {
        grid-template-columns: repeat(2, 1fr);
    }
}

.outcomes-stat {
    background: var(--vx-white);
    border: 1px solid mk.ink(10%);
    border-radius: 12px;
    padding: 18px;
    text-align: center;
}

.outcomes-stat__num {
    font-family: mk.$display;
    font-size: 2.2rem;
    font-weight: 400;
    line-height: 1;
    color: mk.$mint-on-light;
}

.outcomes-stat__label {
    margin-top: 8px;
    font-size: 0.84rem;
    color: var(--vx-fg-muted);
}

.csv-row {
    display: flex;
    align-items: center;
    gap: 14px;
    margin-top: 18px;
    flex-wrap: wrap;
}

.timeline-legend {
    display: flex;
    gap: 18px;
    flex-wrap: wrap;
    margin: 4px 0 12px;
    font-size: 0.78rem;
    color: var(--vx-fg-muted);
}

.timeline-legend__item {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-family: mk.$sans;
}

.marker-cards {
    margin-top: 24px;
    padding-top: 18px;
    border-top: 1px solid mk.ink(8%);
}

.marker-cards__title {
    font-family: mk.$mono;
    font-size: 0.74rem;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    color: mk.ink(55%);
    margin-bottom: 12px;
}

.marker-cards__list {
    list-style: none;
    padding: 0;
    margin: 0;
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
    gap: 10px;
}

.marker-card {
    background: mk.ink(3%);
    border: 1px solid mk.ink(8%);
    border-left: 3px solid;
    border-radius: 10px;
    padding: 10px 12px;
    cursor: default;
    transition: transform 0.12s ease, box-shadow 0.12s ease, background 0.12s ease, border-color 0.12s ease;

    &:hover,
    &--active {
        transform: translateY(-1px);
        box-shadow: var(--shadow-pop);
        background: var(--vx-white);
        border-color: color-mix(in srgb, var(--vx-mint-strong) 30%, transparent);
    }

    // When the chart is the source of the hover, give the card a subtle inner
    // glow that matches the card's left-border colour so the link reads at a
    // glance even without the cursor sitting on the card.
    &--active {
        box-shadow: 0 6px 18px mk.ink(12%), inset 3px 0 0 0 currentColor;
    }
}

.marker-card__row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    margin-bottom: 6px;
}

.marker-card__chip {
    color: var(--vx-ink);
    font-family: mk.$mono;
    font-size: 0.66rem;
    font-weight: 500;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    padding: 2px 7px;
    border-radius: 6px;
}

.marker-card__date {
    font-family: mk.$mono;
    font-size: 0.74rem;
    color: var(--vx-fg-muted);
}

.marker-card__fields {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 6px 12px;
    margin: 6px 0;
}

.marker-card__field {
    display: flex;
    flex-direction: column;
    min-width: 0;

    dt {
        font-family: mk.$mono;
        font-size: 0.62rem;
        text-transform: uppercase;
        letter-spacing: 0.04em;
        color: mk.ink(50%);
        margin: 0 0 1px;
    }

    dd {
        font-size: 0.84rem;
        line-height: 1.35;
        color: var(--vx-ink);
        margin: 0;
        word-break: break-word;
    }

    &--full {
        grid-column: 1 / -1;
    }
}

.marker-card__cve {
    font-family: mk.$mono;
    font-size: 0.78rem;
    color: mk.$mint-on-light;
    text-decoration: none;

    &:hover { color: mk.$mint-on-light; text-decoration: underline; }
}

.timeline-legend__line {
    display: inline-block;
    width: 18px;
    height: 2px;
    border-radius: 1px;

    // Cumulative-line classes (horizontal swatches).
    &--cumul        { background: mk.$mint-on-light; }
    &--exploit-line { background: var(--vx-sand-amber); }

    // Vertical-marker classes (tall thin swatches).
    &--notable          { background: var(--vx-mint-strong); height: 12px; width: 2px; }
    &--firefox-dump     { background: var(--vx-sand-amber); height: 12px; width: 2px; }
    &--ai-malware       { background: var(--vx-ink-2); height: 12px; width: 2px; }
    &--exploit-arrived  { background: var(--vx-coral); height: 12px; width: 2px; }
}

.csv-btn {
    background: mk.$mint-on-light;
    color: var(--vx-white);
    border: none;
    border-radius: 10px;
    padding: 10px 18px;
    font-family: mk.$mono;
    font-size: 0.86rem;
    font-weight: 500;
    cursor: pointer;
    transition: background 0.15s ease, transform 0.1s ease;

    &:hover:not(:disabled) {
        background: mk.$mint-on-light;
    }

    &:active:not(:disabled) {
        transform: scale(0.97);
    }

    &:disabled {
        opacity: 0.4;
        cursor: not-allowed;
    }
}

.csv-row__hint {
    font-size: 0.84rem;
    color: var(--vx-fg-muted);
}

// Source attribution paragraph for the outcomes panel. Long inline code
// fragments (paths, slugs) must wrap inside the column rather than blow out
// the layout; otherwise on narrow viewports they collide with the following
// section's heading.
.outcomes-source {
    margin-top: 18px;
    font-size: 0.82rem;
    line-height: 1.6;
    color: var(--vx-fg-muted);
    overflow-wrap: anywhere;
    word-break: break-word;

    code {
        font-family: mk.$mono;
        font-size: 0.78rem;
        background: color-mix(in srgb, var(--vx-mint-strong) 7%, transparent);
        color: mk.$mint-on-light;
        padding: 1px 5px;
        border-radius: 6px;
        white-space: normal;
        overflow-wrap: anywhere;
        word-break: break-word;
    }
}

.bench-card {
    display: block;
    background: var(--vx-white);
    border: 1px solid mk.ink(8%);
    border-radius: 12px;
    padding: 18px;
    height: 100%;
    text-decoration: none;
    color: inherit;
    transition: transform 0.18s ease, border-color 0.18s ease;

    &:hover {
        transform: translateY(-3px);
        border-color: var(--vx-sand-amber);
        box-shadow: var(--shadow-pop);
    }
}

.bench-card__brand {
    font-size: 0.74rem;
    color: mk.ink(55%);
    margin-bottom: 8px;
    font-weight: 600;
}

.bench-card__name {
    font-family: mk.$display;
    font-size: 1.15rem;
    font-weight: 400;
    margin-bottom: 6px;
    color: var(--vx-ink);
}

.bench-card__desc {
    font-size: 0.84rem;
    line-height: 1.5;
    color: var(--vx-fg-muted);
}

// OWASP section
.excluded-block,
.owasp-block {
    margin-bottom: 32px;
}

.excluded-list {
    margin: 14px 0;
    padding-left: 22px;

    li {
        margin: 6px 0;
        color: var(--vx-fg-muted);
        font-size: 0.95rem;
        line-height: 1.55;

        code {
            background: mk.ink(5%);
            padding: 2px 6px;
            border-radius: 6px;
            font-family: mk.$mono;
            font-size: 0.82rem;
        }
    }
}

.owasp-card {
    display: block;
    background: var(--vx-white);
    border: 1.5px solid var(--vx-ink);
    border-radius: 12px;
    padding: 20px;
    height: 100%;
    text-decoration: none;
    color: inherit;
    transition: transform 0.18s ease, border-color 0.18s ease;
    position: relative;

    &::before {
        content: 'OWASP';
        position: absolute;
        top: 10px;
        right: 12px;
        font-family: mk.$mono;
        font-size: 0.65rem;
        color: $coral-text;
        font-weight: 500;
        letter-spacing: 0.06em;
    }

    &:hover {
        transform: translateY(-3px);
        border-color: var(--vx-coral);
    }
}

.owasp-card__head {
    font-family: mk.$display;
    font-size: 1.1rem;
    font-weight: 400;
    margin-bottom: 10px;
    color: var(--vx-ink);
    padding-right: 60px;
}

.owasp-card__desc {
    font-size: 0.85rem;
    line-height: 1.55;
    color: var(--vx-fg-muted);
}

// Editorial / maintainer-perspective section: the one ink band, with sand for the
// "this is a critique" framing rather than an alarm colour.

.section--slop {
    color: var(--vx-cream);

    .section-title,
    .section-subtitle {
        color: var(--vx-cream);
    }

    .section-lede {
        color: color-mix(in srgb, var(--vx-cream) 85%, transparent);
        font-size: 1.1rem;
        line-height: 1.7;
        max-width: 720px;
    }

    .prose {
        color: color-mix(in srgb, var(--vx-cream) 82%, transparent);
        font-size: 1rem;
        line-height: 1.7;

        a {
            color: var(--vx-mint);
            text-decoration: underline;
            text-decoration-color: mk.mint(45%);
            text-underline-offset: 3px;

            &:hover { color: var(--vx-cream); }
        }

        em {
            color: color-mix(in srgb, var(--vx-cream) 95%, transparent);
            font-style: italic;
        }
    }
}

.slop-banner {
    margin-bottom: 18px;
}

.slop-banner__label {
    display: inline-block;
    font-family: mk.$mono;
    font-size: 12px;
    text-transform: uppercase;
    letter-spacing: 0.12em;
    color: var(--vx-sand);
    background: color-mix(in srgb, var(--vx-sand) 10%, transparent);
    padding: 4px 10px;
    border-radius: 6px;
    margin-bottom: 14px;
    border: 1px solid color-mix(in srgb, var(--vx-sand) 35%, transparent);
}

.slop-banner__title {
    color: var(--vx-cream);
}

.slop-author {
    display: flex;
    align-items: flex-start;
    gap: 18px;
    margin-top: 32px;
    padding: 24px 28px;
    background: var(--vx-ink-2);
    border: 1px solid var(--vx-hairline-on-dark);
    border-radius: 14px;
}

.slop-author__avatar {
    flex-shrink: 0;
    width: 52px;
    height: 52px;
    border-radius: 999px;
    background: var(--vx-mint);
    color: var(--vx-ink);
    display: flex;
    align-items: center;
    justify-content: center;
    font-family: mk.$display;
    font-weight: 400;
    font-size: 1.3rem;
}

.slop-author__quote {
    color: var(--vx-cream);
    font-size: 1.02rem;
    line-height: 1.7;
    margin-bottom: 10px;
    font-style: italic;

    strong {
        color: var(--vx-mint);
        font-style: normal;
    }
}

.slop-author__by {
    color: color-mix(in srgb, var(--vx-cream) 60%, transparent);
    font-size: 0.85rem;
    font-family: mk.$mono;
    margin: 0;
}

.slop-grid {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 14px;
    margin-top: 28px;

    @media (max-width: 880px) {
        grid-template-columns: repeat(2, 1fr);
    }

    @media (max-width: 500px) {
        grid-template-columns: 1fr;
    }
}

.slop-card {
    background: color-mix(in srgb, var(--vx-cream) 5%, transparent);
    border: 1px solid color-mix(in srgb, var(--vx-cream) 10%, transparent);
    border-radius: 12px;
    padding: 18px;

    &--bad {
        background: color-mix(in srgb, var(--vx-sand) 8%, transparent);
        border-color: color-mix(in srgb, var(--vx-sand) 32%, transparent);
    }
}

.slop-card__num {
    font-family: mk.$display;
    font-size: 2.4rem;
    font-weight: 400;
    line-height: 1;
    color: var(--vx-mint);

    .slop-card--bad & {
        color: var(--vx-sand);
    }
}

.slop-card__label {
    color: color-mix(in srgb, var(--vx-cream) 85%, transparent);
    font-size: 0.92rem;
    line-height: 1.45;
    margin-top: 10px;
}

.slop-card__src {
    margin-top: 8px;
    font-size: 0.72rem;
    font-family: mk.$mono;
    color: color-mix(in srgb, var(--vx-cream) 50%, transparent);
    text-transform: uppercase;
    letter-spacing: 0.04em;
}

.responsible-list {
    margin-top: 16px;
    padding-left: 22px;

    li {
        color: color-mix(in srgb, var(--vx-cream) 85%, transparent);
        font-size: 0.98rem;
        line-height: 1.65;
        margin: 10px 0;

        strong {
            color: var(--vx-mint);
        }
    }
}

// AI-Assisted Exploit Creation section
.exploit-stats {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 14px;
    margin: 18px 0 0;

    @media (max-width: 880px) {
        grid-template-columns: repeat(2, 1fr);
    }
}

.exploit-stat {
    background: mk.ink(3%);
    border: 1px solid mk.ink(8%);
    border-radius: 12px;
    padding: 16px;
    text-align: center;
}

.exploit-stat__num {
    font-family: mk.$display;
    font-size: 2rem;
    font-weight: 400;
    line-height: 1;
    color: $amber-text;
}

.exploit-stat__label {
    margin-top: 6px;
    font-size: 0.82rem;
    color: var(--vx-fg-muted);
}

.leaderboard {
    margin-top: 14px;
    border: 1px solid mk.ink(10%);
    border-radius: 14px;
    overflow: hidden;
    background: var(--vx-white);
}

.leaderboard__head,
.leaderboard__row {
    display: grid;
    grid-template-columns: minmax(220px, 1.4fr) minmax(140px, 1fr) 90px 70px 70px;
    gap: 14px;
    padding: 12px 16px;
    align-items: center;
    font-size: 0.92rem;
}

.leaderboard__head {
    background: mk.ink(3%);
    text-transform: uppercase;
    font-size: 0.74rem;
    font-weight: 700;
    letter-spacing: 0.05em;
    color: mk.ink(55%);
    border-bottom: 1px solid mk.ink(10%);
}

.leaderboard__row {
    border-bottom: 1px solid mk.ink(6%);

    &:last-child { border-bottom: none; }

    &--first {
        background: color-mix(in srgb, var(--vx-sand-amber) 6%, transparent);
        font-weight: 600;
    }

    .num {
        text-align: right;
        font-family: mk.$mono;
    }
}

.leaderboard__head .num {
    text-align: right;
}

.leaderboard__org {
    color: var(--vx-ink);
}

.leaderboard__authors {
    font-size: 0.84rem;
    color: var(--vx-fg-muted);
    font-weight: 400;
}

.leaderboard__system {
    font-family: mk.$mono;
    font-size: 0.85rem;
    color: var(--vx-fg-muted);
}

.exploit-result-cell {
    min-width: 220px;
    max-width: 320px;
}

.exploit-result-cell__row {
    display: flex;
    align-items: center;
    gap: 6px;
    flex-wrap: wrap;
}

.exploit-result-cell__why,
.exploit-result-cell__pocs,
.exploit-result-cell__origin {
    margin-top: 6px;
    font-size: 0.78rem;
    line-height: 1.45;
    color: var(--vx-fg-muted);
    font-style: italic;
}

.exploit-result-cell__pocs {
    color: mk.$mint-on-light;
    font-style: normal;
    font-weight: 500;
}

.exploit-result-cell__origin {
    color: var(--vx-fg-muted);
    font-style: normal;
}

.exploit-classification {
    display: inline-block;
    padding: 2px 8px;
    background: mk.ink(15%);
    color: var(--vx-ink-2);
    font-family: mk.$mono;
    font-size: 0.66rem;
    font-weight: 500;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    border-radius: 6px;
    border: 1px solid mk.ink(30%);
}

// Cohort list inside the researcher-cohorts callout
.cohort-list {
    margin: 0;
    padding-left: 18px;

    li {
        margin-bottom: 12px;
        font-size: 0.94rem;
        line-height: 1.6;
        color: var(--vx-fg-muted);

        &:last-child {
            margin-bottom: 0;
        }
    }
}

// In-the-wild card grid
.in-wild-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
    gap: 16px;
    margin-top: 20px;
}

.in-wild-card {
    background: var(--vx-white);
    border: 1px solid mk.ink(10%);
    border-radius: 12px;
    padding: 18px;
    display: flex;
    flex-direction: column;
    gap: 12px;
    transition: transform 0.18s ease, border-color 0.18s ease;

    &:hover {
        transform: translateY(-2px);
        border-color: color-mix(in srgb, var(--vx-mint-strong) 35%, transparent);
    }
}

.in-wild-card__head {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
}

.in-wild-card__ttx {
    display: inline-block;
    padding: 3px 9px;
    background: color-mix(in srgb, var(--vx-sand-amber) 12%, transparent);
    color: $amber-text;
    font-family: mk.$mono;
    font-size: 0.72rem;
    font-weight: 500;
    border-radius: 6px;
    border: 1px solid color-mix(in srgb, var(--vx-sand-amber) 28%, transparent);
    white-space: nowrap;
}

.in-wild-card__product {
    display: flex;
    flex-direction: column;
    gap: 2px;
}

.in-wild-card__product-name {
    font-weight: 600;
    font-size: 0.95rem;
    color: var(--vx-ink);
}

.in-wild-card__product-vendor {
    font-family: mk.$mono;
    font-size: 0.74rem;
    color: var(--vx-fg-muted);
}

.in-wild-card__fields {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 10px;
    margin: 0;
}

.in-wild-card__field {
    display: flex;
    flex-direction: column;
    gap: 2px;

    dt {
        font-family: mk.$mono;
        font-size: 0.66rem;
        text-transform: uppercase;
        letter-spacing: 0.05em;
        color: mk.ink(55%);
    }

    dd {
        margin: 0;
        font-size: 0.85rem;
        line-height: 1.5;
        color: var(--vx-fg-muted);
    }
}

.in-wild-card__field--full {
    grid-column: 1 / -1;

    dd {
        font-size: 0.83rem;
        color: var(--vx-fg-muted);
    }
}

.in-wild-card__source {
    font-size: 0.78rem;
    color: mk.$mint-on-light;
    text-decoration: none;
    border-bottom: 1px dashed color-mix(in srgb, var(--vx-mint-strong) 35%, transparent);
    align-self: flex-start;

    &:hover {
        border-bottom-style: solid;
    }
}

// AI-generated malware section
.malware-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(340px, 1fr));
    gap: 16px;
    margin-top: 28px;
}

.malware-card {
    background: var(--vx-white);
    border: 1px solid mk.ink(10%);
    border-radius: 12px;
    padding: 18px;
    display: flex;
    flex-direction: column;
    gap: 12px;
    transition: transform 0.18s ease, border-color 0.18s ease;

    &:hover {
        transform: translateY(-2px);
        border-color: color-mix(in srgb, var(--vx-coral) 35%, transparent);
    }
}

.malware-card__head {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 8px;
}

.malware-card__name {
    margin: 0;
    font-family: mk.$display;
    font-size: 1.15rem;
    font-weight: 400;
    line-height: 1.25;
    color: var(--vx-ink);
}

.malware-card__mode {
    flex: 0 0 auto;
    padding: 3px 9px;
    border-radius: 6px;
    font-family: mk.$mono;
    font-size: 0.66rem;
    font-weight: 500;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    white-space: nowrap;
}

.malware-card__mode--authoring {
    background: color-mix(in srgb, var(--vx-coral) 12%, transparent);
    color: $coral-text;
    border: 1px solid color-mix(in srgb, var(--vx-coral) 30%, transparent);
}

.malware-card__mode--runtime {
    background: color-mix(in srgb, var(--vx-sand-amber) 14%, transparent);
    color: $amber-text;
    border: 1px solid color-mix(in srgb, var(--vx-sand-amber) 30%, transparent);
}

.malware-card__mode--orchestration {
    background: mk.ink(14%);
    color: var(--vx-ink-2);
    border: 1px solid mk.ink(30%);
}

.malware-card__mode--mixed {
    background: mk.ink(10%);
    color: var(--vx-fg-muted);
    border: 1px solid mk.ink(18%);
}

.malware-card__fields {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 10px;
    margin: 0;
}

.malware-card__field {
    display: flex;
    flex-direction: column;
    gap: 2px;

    dt {
        font-family: mk.$mono;
        font-size: 0.66rem;
        text-transform: uppercase;
        letter-spacing: 0.05em;
        color: mk.ink(55%);
    }

    dd {
        margin: 0;
        font-size: 0.85rem;
        line-height: 1.5;
        color: var(--vx-fg-muted);
    }
}

.malware-card__field--full {
    grid-column: 1 / -1;

    dd {
        font-size: 0.83rem;
        color: var(--vx-fg-muted);
    }
}

.malware-card__ids {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;

    code {
        background: mk.ink(6%);
        border: 1px solid mk.ink(10%);
        border-radius: 6px;
        padding: 2px 6px;
        font-size: 0.72rem;
        color: var(--vx-fg-muted);
    }
}

.malware-card__source {
    font-size: 0.78rem;
    color: mk.$mint-on-light;
    text-decoration: none;
    border-bottom: 1px dashed color-mix(in srgb, var(--vx-mint-strong) 35%, transparent);
    align-self: flex-start;

    &:hover {
        border-bottom-style: solid;
    }
}

// Defender-side AI section
.defender-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(360px, 1fr));
    gap: 20px;
}

.defender-card {
    background: var(--vx-white);
    border: 1px solid mk.ink(10%);
    border-radius: 14px;
    padding: 22px;
    display: flex;
    flex-direction: column;
    gap: 14px;
    transition: transform 0.18s ease, border-color 0.18s ease;

    &:hover {
        transform: translateY(-2px);
        border-color: mk.ink(45%);
    }
}

.defender-card__head {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 8px;
}

.defender-card__org {
    font-family: mk.$mono;
    font-size: 0.74rem;
    font-weight: 500;
    text-transform: uppercase;
    letter-spacing: 0.06em;
    color: var(--vx-fg-muted);
}

.defender-card__role {
    padding: 3px 10px;
    border-radius: 6px;
    font-family: mk.$mono;
    font-size: 0.66rem;
    font-weight: 500;
    text-transform: uppercase;
    letter-spacing: 0.05em;
}

.defender-card__role--triage {
    background: mk.ink(14%);
    color: var(--vx-ink-2);
    border: 1px solid mk.ink(30%);
}

.defender-card__role--discovery {
    background: color-mix(in srgb, var(--vx-mint-strong) 14%, transparent);
    color: mk.$mint-on-light;
    border: 1px solid color-mix(in srgb, var(--vx-mint-strong) 30%, transparent);
}

.defender-card__name {
    margin: 0;
    font-family: mk.$display;
    font-size: 1.3rem;
    line-height: 1.25;
    font-weight: 400;
    color: var(--vx-ink);
}

.defender-card__sub {
    margin: 0;
    font-size: 0.92rem;
    line-height: 1.5;
    color: var(--vx-fg-muted);
}

.defender-card__fields {
    display: flex;
    flex-direction: column;
    gap: 12px;
    margin: 0;
}

.defender-card__field {
    display: flex;
    flex-direction: column;
    gap: 3px;

    dt {
        font-family: mk.$mono;
        font-size: 0.66rem;
        text-transform: uppercase;
        letter-spacing: 0.05em;
        color: mk.ink(55%);
    }

    dd {
        margin: 0;
        font-size: 0.88rem;
        line-height: 1.55;
        color: var(--vx-fg-muted);
    }
}

.defender-card__foot {
    padding-top: 8px;
    border-top: 1px solid mk.ink(6%);
    font-size: 0.78rem;
    color: var(--vx-fg-muted);

    a {
        color: mk.$mint-on-light;
        text-decoration: none;
        border-bottom: 1px dashed color-mix(in srgb, var(--vx-mint-strong) 35%, transparent);

        &:hover {
            border-bottom-style: solid;
        }
    }
}

.exploit-result {
    display: inline-block;
    padding: 2px 9px;
    border-radius: 12px;
    font-family: mk.$mono;
    font-size: 0.74rem;
    font-weight: 500;
    cursor: help;

    &--ok {
        background: color-mix(in srgb, var(--vx-mint-light) 15%, transparent);
        color: mk.$mint-on-light;
    }

    &--fail {
        background: color-mix(in srgb, var(--vx-coral) 15%, transparent);
        color: $coral-text;
    }
}

.embargo-list {
    margin-top: 16px;
    padding-left: 22px;

    li {
        margin: 12px 0;
        color: var(--vx-fg-muted);
        font-size: 0.95rem;
        line-height: 1.6;
    }
}

// Methodology
.meth-grid {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 16px;
    margin-top: 28px;

    @media (max-width: 700px) {
        grid-template-columns: 1fr;
    }
}

.meth-card {
    background: mk.ink(3%);
    border-radius: 12px;
    padding: 18px 20px;

    h4 {
        font-family: mk.$display;
        font-size: 1.05rem;
        font-weight: 400;
        margin-bottom: 6px;
        color: var(--vx-ink);
    }

    p {
        font-size: 0.88rem;
        line-height: 1.55;
        color: var(--vx-fg-muted);
        margin: 0;
    }
}
</style>

<!--
  Tooltip rendered by ApexCharts is portaled to <body>, so this block is
  intentionally unscoped. 
-->
<style lang="scss">
@use "@styles/marketing" as mk;

.apex-tt {
    background: var(--vx-white);
    color: var(--vx-ink);
    padding: 10px 12px;
    border-radius: 10px;
    border: 1px solid mk.ink(12%);
    box-shadow: var(--shadow-pop);
    font-family: mk.$sans;
    font-size: 0.84rem;
    line-height: 1.45;
    min-width: 200px;
    max-width: 320px;
}

.apex-tt__chip {
    display: inline-block;
    color: var(--vx-white);
    font-family: mk.$mono;
    font-size: 0.68rem;
    font-weight: 500;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    padding: 2px 8px;
    border-radius: 6px;
    margin-bottom: 6px;
}

.apex-tt__title {
    font-weight: 600;
    color: var(--vx-ink);
    margin-bottom: 3px;
}

.apex-tt__date {
    font-family: mk.$mono;
    font-size: 0.78rem;
    color: mk.ink(65%);
}

.apex-tt__cve {
    display: inline-block;
    margin-top: 4px;
    font-family: mk.$mono;
    font-size: 0.78rem;
    color: mk.$mint-on-light;
    text-decoration: none;

    &:hover { color: var(--vx-mint); text-decoration: underline; }
}

.apex-tt__line {
    margin-top: 6px;

    &--muted {
        font-size: 0.78rem;
        color: mk.ink(65%);
        padding-top: 6px;
        border-top: 1px solid mk.ink(8%);
    }
}
</style>
