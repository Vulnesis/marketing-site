<script setup lang="ts">
import MalwareIocChart from '@/components/vdb-console/MalwareIocChart.vue'
import ScoreHistoryChart from '@/components/vulnerability/ScoreHistoryChart.vue'
import { useVdbConsoleStore } from '@/stores/vdb-console'
import { computed, onMounted, ref } from 'vue'
import { VDB_SOURCES } from '@shared/marketing-counts'

const store = useVdbConsoleStore()

interface SummaryData {
    database: {
        totalRows: number
        distinctCveIds: number
        totalExploits: number
        maliciousPackages: number
        totalKev: number
        cvesWithExploits: number
        totalReferences: number
        distinctReferenceUrls: number
        ghsaTotal: number
        ghsaNoCve: number
        nonCveTotal: number
        vulnetixEnriched: number
    }
    severity: {
        critical: number
        high: number
        medium: number
        low: number
        none: number
    }
    coverage: {
        withCvss: number
        withEpss: number
        withCess: number
        withCwe: number
        withCapec: number
        withSsvc: number
        epssCves?: number
        highEpss: number
        cvssV2Count?: number
        cvssV3Count?: number
        cvssV4Count?: number
    }
    enrichment?: {
        snortRules: number
        enrichedIDS: number
        patchableAll: number
        patchableCve: number
        enrichedCPE: number
        enrichedPURL: number
        enrichedPatchable: number
        enrichedCRIT: number
    }
    topCWEs: { cweId: string; count: number }[]
    topVendors: { vendor: string; count: number }[]
}

const data = ref<SummaryData | null>(null)
const loading = ref(true)

async function fetchSummary(): Promise<void> {
    if (!store.token) {
        const ok = await store.fetchToken()
        if (!ok || !store.token) {
            loading.value = false

            return
        }
    }
    try {
        const resp = await fetch('/api/vdb/v1/summary', {
            headers: { Authorization: `Bearer ${store.token}` },
        })

        if (resp.ok) {
            data.value = await resp.json() as SummaryData
        }
    }
    catch {
        // best-effort
    }
    finally {
        loading.value = false
    }
}

// ── Global package catalog stats (precomputed) ───────────────────────────────
interface PkgEcosystem { ecosystem: string; packages: number; versions: number }
interface MalwareEcosystem { ecosystem: string; iocs: number }
interface MalwareMonthly { month: string; ecosystem: string; count: number }
interface PkgStats {
    totalPackages: number
    totalVersions: number
    totalMalicious: number
    ecosystems: PkgEcosystem[]
    publishHistogram: { week: string; count: number }[]
    malware?: {
        ecosystems: MalwareEcosystem[]
        monthlyHistogram: MalwareMonthly[]
    }
}
const pkgStats = ref<PkgStats | null>(null)

async function fetchPackageStats(): Promise<void> {
    if (!store.token) {
        const ok = await store.fetchToken()
        if (!ok || !store.token) return
    }
    try {
        // 5-minute cache bucket: bypasses any stale CDN entry from before the
        // stats were populated, while still allowing short-lived CDN caching.
        const bucket = Math.floor(Date.now() / 300000)

        const resp = await fetch(`/api/vdb/v2/packages/stats?t=${bucket}`, {
            headers: { Authorization: `Bearer ${store.token}` },
        })

        if (resp.ok) pkgStats.value = await resp.json() as PkgStats
    }
    catch {
        // best-effort
    }
}

const pkgEcosystems = computed(() => (pkgStats.value?.ecosystems ?? []).slice(0, 8))
const maxPkgEcoCount = computed(() => pkgEcosystems.value[0]?.packages ?? 1)

const pkgHistogram = computed(() =>
    (pkgStats.value?.publishHistogram ?? []).map(p => ({
        dateString: String(p.week).slice(0, 10),
        score: Number(p.count ?? 0),
    })),
)

// ── Malware IOC stats (precomputed) ──────────────────────────────────────────
const malwareEcosystems = computed(() => pkgStats.value?.malware?.ecosystems ?? [])
const malwareMonthly = computed(() => pkgStats.value?.malware?.monthlyHistogram ?? [])
const malwareTopEcosystems = computed(() => malwareEcosystems.value.slice(0, 8))
const maxMalwareEcoCount = computed(() => malwareTopEcosystems.value[0]?.iocs ?? 1)
const totalMalwareIocs = computed(() =>
    malwareEcosystems.value.reduce((a, e) => a + Number(e.iocs ?? 0), 0),
)

function fmt(n: number): string {
    if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`
    if (n >= 1_000) return `${(n / 1_000).toFixed(0)}K`

    return String(n)
}

function fmtHero(n: number): string {
    if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, '')}M+`
    if (n >= 1_000) return `${Math.floor(n / 1_000)}K+`

    return `${n}+`
}

function pct(n: number, of: number): number {
    if (!of) return 0

    return Math.min(Math.round((n / of) * 100), 100)
}

// Severity
const sevTotal = computed(() => {
    if (!data.value) return 1
    const s = data.value.severity

    return s.critical + s.high + s.medium + s.low + s.none || 1
})

const sevSegments = computed(() => {
    if (!data.value) return []
    const s = data.value.severity
    const tot = sevTotal.value

    return [
        { label: 'Critical', count: s.critical, color: 'var(--vx-coral)', pct: pct(s.critical, tot) },
        { label: 'High',     count: s.high,     color: 'var(--vx-sand-amber)', pct: pct(s.high, tot) },
        { label: 'Medium',   count: s.medium,   color: 'var(--vx-mint)', pct: pct(s.medium, tot) },
        { label: 'Low',      count: s.low,      color: 'var(--vx-blue)', pct: pct(s.low, tot) },
        { label: 'None',     count: s.none,     color: 'rgba(255,255,255,0.18)', pct: pct(s.none, tot) },
    ]
})

// Coverage
const coverageItems = computed(() => {
    if (!data.value) return []
    const c = data.value.coverage
    const base = data.value.database.distinctCveIds

    return [
        { label: 'CVSS Score',     count: c.withCvss,  pct: base > 0 ? pct(c.withCvss,  base) : 0 },
        { label: '  CVSS v2',      count: c.cvssV2Count ?? 0, pct: base > 0 ? pct(c.cvssV2Count ?? 0, base) : 0 },
        { label: '  CVSS v3',      count: c.cvssV3Count ?? 0, pct: base > 0 ? pct(c.cvssV3Count ?? 0, base) : 0 },
        { label: '  CVSS v4',      count: c.cvssV4Count ?? 0, pct: base > 0 ? pct(c.cvssV4Count ?? 0, base) : 0 },
        { label: 'EPSS Score',     count: c.withEpss,  pct: base > 0 ? pct(c.withEpss,  base) : 0 },
        { label: 'CESS Score',     count: c.withCess,  pct: base > 0 ? pct(c.withCess,  base) : 0 },
        { label: 'CWE Mapping',    count: c.withCwe,   pct: base > 0 ? pct(c.withCwe,   base) : 0 },
        { label: 'CAPEC Patterns', count: c.withCapec, pct: base > 0 ? pct(c.withCapec, base) : 0 },
        { label: 'SSVC Decision',  count: c.withSsvc,  pct: base > 0 ? pct(c.withSsvc,  base) : 0 },
    ]
})


// Enrichment
const enrichmentItems = computed(() => {
    if (!data.value?.enrichment) return []
    const e = data.value.enrichment
    const base = data.value.database.distinctCveIds

    return [
        { label: 'Snort IDS Rules',      count: e.snortRules,        pct: 0,                                      raw: true },
        { label: 'IDS-Enriched Vulns',    count: e.enrichedIDS,       pct: base > 0 ? pct(e.enrichedIDS, base) : 0, raw: false },
        { label: 'Patchable (All)',       count: e.patchableAll,      pct: base > 0 ? pct(e.patchableAll, base) : 0, raw: false },
        { label: 'Patchable (CVE)',       count: e.patchableCve,      pct: base > 0 ? pct(e.patchableCve, base) : 0, raw: false },
        { label: 'Enriched CPE',          count: e.enrichedCPE,       pct: base > 0 ? pct(e.enrichedCPE, base) : 0,  raw: false },
        { label: 'Enriched PURL',         count: e.enrichedPURL,      pct: base > 0 ? pct(e.enrichedPURL, base) : 0, raw: false },
        { label: 'Enriched Patchable',    count: e.enrichedPatchable, pct: base > 0 ? pct(e.enrichedPatchable, base) : 0, raw: false },
        { label: 'CRIT Records',          count: e.enrichedCRIT,      pct: 0,                                      raw: true },
    ]
})

// Top CWEs / Vendors: cap at 8
const topCWEs    = computed(() => (data.value?.topCWEs    ?? []).slice(0, 8))
const topVendors = computed(() => (data.value?.topVendors ?? []).slice(0, 8))

const maxCweCount    = computed(() => topCWEs.value[0]?.count    ?? 1)
const maxVendorCount = computed(() => topVendors.value[0]?.count ?? 1)

// EPSS: prefer new `epssCves` field, fall back to legacy `highEpss`
// for seamless API rollout
const epssCvesCount = computed(() => {
    if (!data.value) return 0
    const c = data.value.coverage
    
    return (c.epssCves ?? c.highEpss ?? 0)
})

onMounted(() => { fetchSummary(); fetchPackageStats() })
</script>

<template>
    <section
        id="stats"
        class="vdb-stats"
    >
        <VContainer>
            <p class="vdb-stats__label">
                Vulnesis | Vulnerability Database
            </p>
            <h2 class="vdb-stats__heading">
                What's inside the database, as of the last hour.
            </h2>

            <!-- Prominent hero metrics row -->
            <div class="vdb-stats__primary">
                <template v-if="loading">
                    <div
                        v-for="i in 4"
                        :key="i"
                        class="vdb-stats__primary-item"
                    >
                        <span
                            class="vdb-stats__skeleton"
                            style="width:110px;height:3rem;border-radius:8px"
                        />
                        <span
                            class="vdb-stats__skeleton"
                            style="width:130px;height:0.75rem;margin-top:8px"
                        />
                    </div>
                </template>
                <template v-else-if="data">
                    <div class="vdb-stats__primary-item">
                        <span class="vdb-stats__primary-number">{{ VDB_SOURCES }}</span>
                        <span class="vdb-stats__primary-label">Data Sources</span>
                    </div>
                    <div class="vdb-stats__primary-item">
                        <span class="vdb-stats__primary-number">{{ fmtHero(data.database.totalRows) }}</span>
                        <span class="vdb-stats__primary-label">Vulnerabilities Tracked</span>
                    </div>
                    <div class="vdb-stats__primary-item">
                        <span class="vdb-stats__primary-number">{{ fmtHero(data.database.totalExploits) }}</span>
                        <span class="vdb-stats__primary-label">Exploits Mapped</span>
                    </div>
                    <div class="vdb-stats__primary-item">
                        <span class="vdb-stats__primary-number">{{ fmtHero(data.database.maliciousPackages) }}</span>
                        <span class="vdb-stats__primary-label">Malware Packages Indexed</span>
                    </div>
                </template>
            </div>

            <!-- Key highlights row -->
            <div class="vdb-stats__highlights">
                <template v-if="loading">
                    <div
                        v-for="i in 8"
                        :key="i"
                        class="vdb-stats__highlight"
                    >
                        <span class="vdb-stats__skeleton vdb-stats__skeleton--lg" />
                        <span class="vdb-stats__skeleton vdb-stats__skeleton--sm" />
                    </div>
                </template>
                <template v-else-if="data">
                    <div class="vdb-stats__highlight">
                        <span class="vdb-stats__hi-number">{{ data.database.totalKev }}</span>
                        <span class="vdb-stats__hi-label">Known Exploited Vulnerabilities</span>
                    </div>
                    <div class="vdb-stats__highlight">
                        <span class="vdb-stats__hi-number">{{ data.database.cvesWithExploits }}</span>
                        <span class="vdb-stats__hi-label">Exploit Intellegence</span>
                    </div>
                    <div class="vdb-stats__highlight">
                        <span class="vdb-stats__hi-number">{{ fmt(data.database.totalReferences) }}</span>
                        <span class="vdb-stats__hi-label">References Indexed</span>
                    </div>
                    <div class="vdb-stats__highlight">
                        <span class="vdb-stats__hi-number">{{ data?.coverage?.highEpss }}</span>
                        <span class="vdb-stats__hi-label">High EPSS (≥0.7)</span>
                    </div>
                    <div class="vdb-stats__highlight">
                        <span class="vdb-stats__hi-number">{{ fmt(data.database.ghsaTotal) }}</span>
                        <span class="vdb-stats__hi-label">GHSA Advisories</span>
                    </div>
                    <div class="vdb-stats__highlight">
                        <span class="vdb-stats__hi-number">{{ fmt(data.database.ghsaNoCve) }}</span>
                        <span class="vdb-stats__hi-label">GHSA without CVE</span>
                    </div>
                    <div class="vdb-stats__highlight">
                        <span class="vdb-stats__hi-number">{{ fmt(data.database.nonCveTotal) }}</span>
                        <span class="vdb-stats__hi-label">Non-CVE Identifiers</span>
                    </div>
                    <div class="vdb-stats__highlight">
                        <span class="vdb-stats__hi-number">{{ fmt(data.database.vulnetixEnriched) }}</span>
                        <span class="vdb-stats__hi-label">Vulnesis Issuance</span>
                    </div>
                </template>
            </div>

            <!-- Global package catalog: full width -->
            <div
                v-if="pkgStats"
                class="vdb-stats__pkg-wide"
            >
                <div class="vdb-stats__card vdb-stats__pkg-card">
                    <div class="vdb-stats__pkg-summary">
                        <h3 class="vdb-stats__card-title">
                            Package Catalog
                        </h3>
                        <div class="vdb-stats__pkg-nums">
                            <div class="vdb-stats__pkg-num">
                                <span class="vdb-stats__hi-number">{{ fmt(pkgStats.totalPackages) }}</span>
                                <span class="vdb-stats__hi-label">Packages</span>
                            </div>
                            <div class="vdb-stats__pkg-num">
                                <span class="vdb-stats__hi-number">{{ fmt(pkgStats.totalVersions) }}</span>
                                <span class="vdb-stats__hi-label">Versions</span>
                            </div>
                        </div>
                        <div class="vdb-stats__pkg-ranks">
                            <div
                                v-for="e in pkgEcosystems"
                                :key="e.ecosystem"
                                class="vdb-stats__rank-row"
                            >
                                <span class="vdb-stats__rank-name">{{ e.ecosystem }}</span>
                                <div class="vdb-stats__rank-track">
                                    <div
                                        class="vdb-stats__rank-fill"
                                        :style="{ width: `${pct(e.packages, maxPkgEcoCount)}%` }"
                                    />
                                </div>
                                <span class="vdb-stats__rank-count">{{ fmt(e.packages) }}</span>
                            </div>
                        </div>
                    </div>
                    <div class="vdb-stats__pkg-chart">
                        <h3 class="vdb-stats__card-title">
                            Packages Published: 52 Weeks
                        </h3>
                        <ScoreHistoryChart
                            title=""
                            :points="pkgHistogram"
                            color="var(--vx-mint)"
                            axis-color="rgba(255,255,255,0.72)"
                            grid-color="rgba(255,255,255,0.12)"
                            :decimals="0"
                            :height="220"
                        />
                    </div>
                </div>
            </div>

            <!-- Malware IOC intelligence: full width -->
            <div
                v-if="pkgStats && malwareEcosystems.length"
                class="vdb-stats__pkg-wide"
            >
                <div class="vdb-stats__card vdb-stats__pkg-card">
                    <div class="vdb-stats__pkg-summary">
                        <h3 class="vdb-stats__card-title">
                            Malware Indicators
                        </h3>
                        <div class="vdb-stats__pkg-nums">
                            <div class="vdb-stats__pkg-num">
                                <span class="vdb-stats__hi-number">{{ fmt(totalMalwareIocs) }}</span>
                                <span class="vdb-stats__hi-label">IOCs (by ecosystem)</span>
                            </div>
                            <div class="vdb-stats__pkg-num">
                                <span class="vdb-stats__hi-number">{{ fmt(pkgStats.totalMalicious) }}</span>
                                <span class="vdb-stats__hi-label">Malicious Packages</span>
                            </div>
                        </div>
                        <div class="vdb-stats__pkg-ranks">
                            <div
                                v-for="e in malwareTopEcosystems"
                                :key="e.ecosystem"
                                class="vdb-stats__rank-row"
                            >
                                <span class="vdb-stats__rank-name">{{ e.ecosystem }}</span>
                                <div class="vdb-stats__rank-track">
                                    <div
                                        class="vdb-stats__rank-fill vdb-stats__rank-fill--malware"
                                        :style="{ width: `${pct(e.iocs, maxMalwareEcoCount)}%` }"
                                    />
                                </div>
                                <span class="vdb-stats__rank-count">{{ fmt(e.iocs) }}</span>
                            </div>
                        </div>
                    </div>
                    <div class="vdb-stats__pkg-chart">
                        <h3 class="vdb-stats__card-title">
                            Malware IOCs Published: 24 Months
                        </h3>
                        <MalwareIocChart
                            :monthly="malwareMonthly"
                            :ecosystems="malwareEcosystems"
                            :height="220"
                        />
                    </div>
                </div>
            </div>

            <!-- Enrichment + Scoring Coverage -->
            <div class="vdb-stats__row">
                <!-- Enrichment -->
                <div class="vdb-stats__card">
                    <h3 class="vdb-stats__card-title">
                        Data Enrichment
                    </h3>

                    <template v-if="loading">
                        <div
                            v-for="i in 8"
                            :key="i"
                            class="vdb-stats__cov-row"
                        >
                            <span
                                class="vdb-stats__skeleton"
                                style="width:130px;height:13px"
                            />
                            <span
                                class="vdb-stats__skeleton"
                                style="flex:1;height:8px;border-radius:4px"
                            />
                            <span
                                class="vdb-stats__skeleton"
                                style="width:36px;height:13px"
                            />
                        </div>
                    </template>
                    <template v-else>
                        <div
                            v-for="item in enrichmentItems"
                            :key="item.label"
                            class="vdb-stats__cov-row"
                        >
                            <span class="vdb-stats__cov-label">{{ item.label }}</span>
                            <div class="vdb-stats__cov-track">
                                <div
                                    class="vdb-stats__cov-fill vdb-stats__cov-fill--enrichment"
                                    :style="{ width: item.raw ? '0%' : `${item.pct > 0 && item.pct <= 100 ? item.pct : 0}%` }"
                                />
                            </div>
                            <span class="vdb-stats__cov-pct">{{ item.raw ? fmt(item.count) : item.pct > 0 && item.pct <= 100 ? `${item.pct}%` : item.count > 0 ? fmt(item.count) : '0%' }}</span>
                        </div>
                    </template>
                </div>

                <!-- Scoring coverage -->
                <div class="vdb-stats__card">
                    <h3 class="vdb-stats__card-title">
                        Scoring Coverage
                    </h3>

                    <template v-if="loading">
                        <div
                            v-for="i in 6"
                            :key="i"
                            class="vdb-stats__cov-row"
                        >
                            <span
                                class="vdb-stats__skeleton"
                                style="width:100px;height:13px"
                            />
                            <span
                                class="vdb-stats__skeleton"
                                style="flex:1;height:8px;border-radius:4px"
                            />
                            <span
                                class="vdb-stats__skeleton"
                                style="width:36px;height:13px"
                            />
                        </div>
                    </template>
                    <template v-else>
                        <div
                            v-for="item in coverageItems"
                            :key="item.label"
                            class="vdb-stats__cov-row"
                        >
                            <span class="vdb-stats__cov-label">{{ item.label }}</span>
                            <div class="vdb-stats__cov-track">
                                <div
                                    class="vdb-stats__cov-fill"
                                    :style="{ width: `${item.pct > 0 && item.pct <= 100 ? item.pct : 0}%` }"
                                />
                            </div>
                            <span class="vdb-stats__cov-pct">{{ item.pct > 0 && item.pct <= 100 ? `${item.pct}%` : item.count > 0 ? fmt(item.count) : '0%' }}</span>
                        </div>
                    </template>
                </div>
            </div>

            <!-- Top CWEs + Top Vendors -->
            <div class="vdb-stats__row">
                <!-- Top CWEs -->
                <div class="vdb-stats__card">
                    <h3 class="vdb-stats__card-title">
                        Top Weaknesses (CWE)
                    </h3>

                    <template v-if="loading">
                        <div
                            v-for="i in 6"
                            :key="i"
                            class="vdb-stats__rank-row"
                        >
                            <span
                                class="vdb-stats__skeleton"
                                style="width:90px;height:13px"
                            />
                            <span
                                class="vdb-stats__skeleton"
                                style="flex:1;height:8px;border-radius:4px"
                            />
                            <span
                                class="vdb-stats__skeleton"
                                style="width:36px;height:13px"
                            />
                        </div>
                    </template>
                    <template v-else>
                        <div
                            v-for="cwe in topCWEs"
                            :key="cwe.cweId"
                            class="vdb-stats__rank-row"
                        >
                            <span class="vdb-stats__rank-name">{{ cwe.cweId }}</span>
                            <div class="vdb-stats__rank-track">
                                <div
                                    class="vdb-stats__rank-fill"
                                    :style="{ width: `${pct(cwe.count, maxCweCount)}%` }"
                                />
                            </div>
                            <span class="vdb-stats__rank-count">{{ fmt(cwe.count) }}</span>
                        </div>
                    </template>
                </div>

                <!-- Top Vendors -->
                <div class="vdb-stats__card">
                    <h3 class="vdb-stats__card-title">
                        Top Affected Vendors
                    </h3>

                    <template v-if="loading">
                        <div
                            v-for="i in 6"
                            :key="i"
                            class="vdb-stats__rank-row"
                        >
                            <span
                                class="vdb-stats__skeleton"
                                style="width:90px;height:13px"
                            />
                            <span
                                class="vdb-stats__skeleton"
                                style="flex:1;height:8px;border-radius:4px"
                            />
                            <span
                                class="vdb-stats__skeleton"
                                style="width:36px;height:13px"
                            />
                        </div>
                    </template>
                    <template v-else>
                        <div
                            v-for="vendor in topVendors"
                            :key="vendor.vendor"
                            class="vdb-stats__rank-row"
                        >
                            <span class="vdb-stats__rank-name">{{ vendor.vendor }}</span>
                            <div class="vdb-stats__rank-track">
                                <div
                                    class="vdb-stats__rank-fill"
                                    :style="{ width: `${pct(vendor.count, maxVendorCount)}%` }"
                                />
                            </div>
                            <span class="vdb-stats__rank-count">{{ fmt(vendor.count) }}</span>
                        </div>
                    </template>
                </div>
            </div>

            <!-- Severity Distribution: full width slim -->
            <div class="vdb-stats__severity-wide">
                <div class="vdb-stats__card">
                    <h3 class="vdb-stats__card-title">
                        Severity Distribution
                    </h3>

                    <template v-if="loading">
                        <div class="vdb-stats__sev-inline">
                            <span
                                class="vdb-stats__skeleton"
                                style="flex:1;height:14px;border-radius:7px"
                            />
                        </div>
                    </template>
                    <template v-else>
                        <div class="vdb-stats__sev-bar-stacked">
                            <div
                                v-for="seg in sevSegments"
                                :key="seg.label"
                                class="vdb-stats__sev-segment"
                                :style="{ width: `${seg.pct}%`, background: seg.color }"
                                :title="`${seg.label}: ${fmt(seg.count)} (${seg.pct}%)`"
                            />
                        </div>
                        <div class="vdb-stats__sev-legend">
                            <span
                                v-for="seg in sevSegments"
                                :key="seg.label"
                                class="vdb-stats__sev-legend-item"
                            >
                                <span
                                    class="vdb-stats__sev-dot"
                                    :style="{ background: seg.color }"
                                />
                                {{ seg.label }} {{ fmt(seg.count) }} ({{ seg.pct }}%)
                            </span>
                        </div>
                    </template>
                </div>
            </div>
        </VContainer>
    </section>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;

// The stats section is an ink band in both themes, so it uses the non-flipping brand tokens.
$dark: var(--vx-ink-2);
$cyan: var(--vx-mint);

// ── Section ────────────────────────────────────────────────────────────────────

.vdb-stats {
    background: $dark;
    padding: 80px 0 96px;
    color: var(--vx-white);
}

.vdb-stats__label {
    font-size: 0.9rem;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.14em;
    color: $cyan;
    margin: 0 0 16px;
}

.vdb-stats__heading {
    font-family: mk.$display;
    font-size: clamp(1.8rem, 3vw, 2.5rem);
    font-weight: 700;
    color: var(--vx-white);
    line-height: 1.15;
    margin: 0 0 48px;
}

// ── Prominent hero metrics row ────────────────────────────────────────────────

.vdb-stats__primary {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 0;
    margin-bottom: 16px;
    border-bottom: 1px solid rgba(255, 255, 255, 0.1);
    padding-bottom: 40px;

    @media (max-width: 600px) {
        grid-template-columns: repeat(2, 1fr);
    }
}

.vdb-stats__primary-item {
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 0 16px 0;
    gap: 8px;
    text-align: center;

    & + & {
        border-left: 1px solid rgba(255, 255, 255, 0.1);
    }
}

.vdb-stats__primary-number {
    font-size: clamp(2.2rem, 3.5vw, 3rem);
    font-weight: 700;
    color: $cyan;
    line-height: 1;
}

.vdb-stats__primary-label {
    font-size: 0.75rem;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: rgba(255, 255, 255, 0.45);
}

// ── Key highlights row ─────────────────────────────────────────────────────────

.vdb-stats__highlights {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 1px;
    background: rgba(255, 255, 255, 0.08);
    border: 1px solid rgba(255, 255, 255, 0.08);
    border-radius: 14px;
    overflow: hidden;
    margin-bottom: 24px;

    @media (max-width: 900px) {
        grid-template-columns: repeat(3, 1fr);
    }

    @media (max-width: 600px) {
        grid-template-columns: repeat(2, 1fr);
    }
}

.vdb-stats__highlight {
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 28px 16px;
    gap: 6px;
    background: rgba(0, 0, 0, 0.2);
}

.vdb-stats__hi-number {
    font-size: 2rem;
    font-weight: 700;
    color: $cyan;
    line-height: 1;
}

.vdb-stats__hi-label {
    font-size: 0.75rem;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: rgba(255, 255, 255, 0.5);
    text-align: center;
}

// ── Two-column row ─────────────────────────────────────────────────────────────

.vdb-stats__row {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 16px;
    margin-top: 16px;

    @media (max-width: 768px) {
        grid-template-columns: 1fr;
    }
}

// ── Card ───────────────────────────────────────────────────────────────────────

.vdb-stats__card {
    background: rgba(255, 255, 255, 0.05);
    border: 1px solid rgba(255, 255, 255, 0.08);
    border-radius: 14px;
    padding: 28px;
    display: flex;
    flex-direction: column;
    gap: 20px;
}

.vdb-stats__card-title {
    font-size: 0.75rem;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.1em;
    color: rgba(255, 255, 255, 0.5);
    margin: 0;
}

// ── Package catalog: full-width merged card ────────────────────────────────────

.vdb-stats__pkg-wide {
    margin-top: 16px;
}

.vdb-stats__pkg-card {
    display: grid;
    grid-template-columns: minmax(260px, 340px) 1fr;
    gap: 40px;
    align-items: stretch;

    @media (max-width: 768px) {
        grid-template-columns: 1fr;
        gap: 28px;
    }
}

.vdb-stats__pkg-summary {
    display: flex;
    flex-direction: column;
    gap: 20px;
    border-right: 1px solid rgba(255, 255, 255, 0.08);
    padding-right: 40px;

    @media (max-width: 768px) {
        border-right: none;
        border-bottom: 1px solid rgba(255, 255, 255, 0.08);
        padding-right: 0;
        padding-bottom: 28px;
    }
}

.vdb-stats__pkg-ranks {
    display: flex;
    flex-direction: column;
    gap: 12px;
}

.vdb-stats__pkg-chart {
    display: flex;
    flex-direction: column;
    gap: 20px;
    min-width: 0;
    justify-content: flex-start;
}

// ── Package catalog numbers ────────────────────────────────────────────────────

.vdb-stats__pkg-nums {
    display: flex;
    gap: 40px;
}

.vdb-stats__pkg-num {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 6px;
}

// ── Severity rows ───────────────────────────────────────────────────────────────

.vdb-stats__sev-row {
    display: flex;
    align-items: center;
    gap: 12px;
}

.vdb-stats__sev-name {
    font-size: 0.875rem;
    color: rgba(255, 255, 255, 0.7);
    width: 70px;
    flex-shrink: 0;
}

.vdb-stats__sev-track {
    flex: 1;
    height: 8px;
    background: rgba(255, 255, 255, 0.1);
    border-radius: 4px;
    overflow: hidden;
}

.vdb-stats__sev-fill {
    height: 100%;
    border-radius: 4px;
    transition: width 0.6s ease;
}

.vdb-stats__sev-pct {
    font-size: 0.8rem;
    font-weight: 600;
    color: rgba(255, 255, 255, 0.5);
    width: 34px;
    text-align: right;
    flex-shrink: 0;
}

.vdb-stats__sev-count {
    font-size: 0.8rem;
    font-weight: 600;
    color: var(--vx-white);
    width: 42px;
    text-align: right;
    flex-shrink: 0;
}

// ── Coverage bars ──────────────────────────────────────────────────────────────

.vdb-stats__cov-row {
    display: flex;
    align-items: center;
    gap: 12px;
}

.vdb-stats__cov-label {
    font-size: 0.875rem;
    color: rgba(255, 255, 255, 0.7);
    width: 130px;
    flex-shrink: 0;
}

.vdb-stats__cov-track {
    flex: 1;
    height: 6px;
    background: rgba(255, 255, 255, 0.1);
    border-radius: 3px;
    overflow: hidden;
}

.vdb-stats__cov-fill {
    height: 100%;
    background: $cyan;
    border-radius: 3px;
    transition: width 0.6s ease;

    &--enrichment {
        background: var(--vx-violet);
    }
}

.vdb-stats__cov-pct {
    font-size: 0.875rem;
    font-weight: 600;
    color: $cyan;
    width: 52px;
    text-align: right;
    flex-shrink: 0;
}

// ── Rank rows (CWEs + Vendors) ─────────────────────────────────────────────────

.vdb-stats__rank-row {
    display: flex;
    align-items: center;
    gap: 12px;
}

.vdb-stats__rank-name {
    font-size: 0.875rem;
    color: rgba(255, 255, 255, 0.85);
    width: 140px;
    flex-shrink: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.vdb-stats__rank-track {
    flex: 1;
    height: 6px;
    background: rgba(255, 255, 255, 0.1);
    border-radius: 3px;
    overflow: hidden;
}

.vdb-stats__rank-fill {
    height: 100%;
    background: rgba(255, 196, 0, 0.6);
    border-radius: 3px;
    transition: width 0.6s ease;
}

.vdb-stats__rank-fill--malware {
    background: rgba(229, 57, 53, 0.65);
}

.vdb-stats__rank-count {
    font-size: 0.875rem;
    font-weight: 600;
    color: rgba(255, 255, 255, 0.6);
    width: 36px;
    text-align: right;
    flex-shrink: 0;
}

// ── Full-width severity bar ────────────────────────────────────────────────

.vdb-stats__severity-wide {
    margin-top: 16px;
}

.vdb-stats__sev-bar-stacked {
    display: flex;
    height: 14px;
    border-radius: 7px;
    overflow: hidden;
    gap: 2px;
}

.vdb-stats__sev-segment {
    height: 100%;
    transition: width 0.6s ease;
    min-width: 2px;
}

.vdb-stats__sev-legend {
    display: flex;
    flex-wrap: wrap;
    gap: 16px;
    margin-top: 12px;
}

.vdb-stats__sev-legend-item {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 0.8rem;
    color: rgba(255, 255, 255, 0.6);
}

.vdb-stats__sev-dot {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    flex-shrink: 0;
}

// ── Skeleton loaders ───────────────────────────────────────────────────────────

@keyframes vdb-shimmer {
    0%, 100% { opacity: 0.15; }
    50% { opacity: 0.35; }
}

.vdb-stats__skeleton {
    display: inline-block;
    background: rgba(255, 255, 255, 0.2);
    border-radius: 4px;
    animation: vdb-shimmer 1.4s ease-in-out infinite;
}

.vdb-stats__skeleton--lg {
    width: 80px;
    height: 2rem;
    border-radius: 6px;
}

.vdb-stats__skeleton--sm {
    width: 100px;
    height: 0.75rem;
    margin-top: 4px;
}
</style>
