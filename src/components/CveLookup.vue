<script setup lang="ts">
import { useVdbApi } from '@/composables/useVdbApi'
import { useVdbConsoleStore } from '@/stores/vdb-console'
import VdbSignInPrompt from '@/components/vdb-console/VdbSignInPrompt.vue'
import { computed, onBeforeUnmount, ref } from 'vue'

interface Props {

    /**
     * Vulnerability identifier to look up. Accepts any prefix the VDB tracks,
     * CVE-, GHSA-, PYSEC-, CNVD-, EUVD-, BDU-, GCVE-, plus synthetic IDs that
     * exist in CVEMetadata (e.g. BIG-SLEEP-2024-001). The backend's
     * `shared.NormalizeVulnIdentifier` handles prefix casing and
     * `shared.ResolveVulnAlias` follows alias mappings, so passing any known
     * form is safe. Defaults to the slot text if omitted.
     */
    cve?: string

    /**
     * Color variant for the dotted underline:
     *   - 'auto' (default): teal-like primary, contrasts with light backgrounds
     *   - 'on-dark': cream-like, contrasts with dark teal backgrounds
     */
    variant?: 'auto' | 'on-dark'
}

const props = withDefaults(defineProps<Props>(), {
    cve: '',
    variant: 'auto',
})

interface NormalizedSummary {
    id: string
    title: string
    severity: string
    severityColor: string
    primaryScore: { label: string; value: string; sub?: string } | null
    affected: { vendor: string; product: string; version?: string; ecosystem?: string } | null
    publishedISO: string | null
    ageLabel: string | null
    isKev: boolean
    isRansomware: boolean
    exploitMaturity: string | null
    pocCount: number
    isMalware: boolean
    error?: string
}

const cveId = computed(() => (props.cve || '').trim().toUpperCase())

// ── Module-level coordination ───────────────────────────────────────────────
// In-flight fetch dedup (resets on page reload).
const inflight = new Map<string, Promise<NormalizedSummary>>()

// Reactive id of the currently-open tooltip, so only one shows at a time.
const activeId = ref<symbol | null>(null)
let _instanceCounter = 0
const instanceId = Symbol(`cve-lookup-${++_instanceCounter}`)

// Daily localStorage cache (survives page refresh, ~24h TTL).
const CACHE_PREFIX = 'vdb:cve-lookup:'
const CACHE_TTL_MS = 24 * 60 * 60 * 1000

function readCache(id: string): NormalizedSummary | null {
    try {
        const raw = localStorage.getItem(CACHE_PREFIX + id)
        if (!raw) return null
        const entry = JSON.parse(raw) as { ts: number; summary: NormalizedSummary }
        if (typeof entry?.ts !== 'number' || (Date.now() - entry.ts) > CACHE_TTL_MS) {
            localStorage.removeItem(CACHE_PREFIX + id)

            return null
        }

        return entry.summary
    }
    catch {
        return null
    }
}

function writeCache(id: string, s: NormalizedSummary): void {
    if (s.error) return // don't persist errors; retry next time
    try {
        localStorage.setItem(CACHE_PREFIX + id, JSON.stringify({ ts: Date.now(), summary: s }))
    }
    catch {
        // QuotaExceeded / private mode: ignore
    }
}

const api = useVdbApi()
const store = useVdbConsoleStore()

const loading = ref(false)
const summary = ref<NormalizedSummary | null>(null)
const fetched = ref(false)

// ── Open/close coordination (sticky + single-open) ──────────────────────────
const isOpen = computed({
    get: () => activeId.value === instanceId,
    set: v => {
        if (v) activeId.value = instanceId
        else if (activeId.value === instanceId) activeId.value = null
    },
})

const OPEN_DELAY = 120
const CLOSE_DELAY = 220
let openTimer: ReturnType<typeof setTimeout> | null = null
let closeTimer: ReturnType<typeof setTimeout> | null = null

function clearTimers() {
    if (openTimer) { clearTimeout(openTimer); openTimer = null }
    if (closeTimer) { clearTimeout(closeTimer); closeTimer = null }
}

function scheduleOpen() {
    if (closeTimer) { clearTimeout(closeTimer); closeTimer = null }
    if (isOpen.value) return
    if (openTimer) return
    openTimer = setTimeout(() => {
        openTimer = null

        // Closes any other open tooltip via the shared activeId.
        isOpen.value = true
        void onTriggerEnter()
    }, OPEN_DELAY)
}

function scheduleClose() {
    if (openTimer) { clearTimeout(openTimer); openTimer = null }
    if (closeTimer) return
    closeTimer = setTimeout(() => {
        closeTimer = null
        isOpen.value = false
    }, CLOSE_DELAY)
}

function cancelClose() {
    if (closeTimer) { clearTimeout(closeTimer); closeTimer = null }
}

onBeforeUnmount(() => {
    clearTimers()
    if (activeId.value === instanceId) activeId.value = null
})

const consoleHref = computed(() => `/resolve/lookup?q=${encodeURIComponent(`vuln ${cveId.value}`).replace(/%20/g, '+')}`)

async function ensureToken(): Promise<boolean> {
    if (store.token && !store.isExpired) return true

    return await store.fetchToken()
}

function normalize(data: unknown, status: number): NormalizedSummary {
    const id = cveId.value

    const empty: NormalizedSummary = {
        id,
        title: '',
        severity: '',
        severityColor: 'grey',
        primaryScore: null,
        affected: null,
        publishedISO: null,
        ageLabel: null,
        isKev: false,
        isRansomware: false,
        exploitMaturity: null,
        pocCount: 0,
        isMalware: false,
    }

    if (status >= 400) {
        return { ...empty, error: status === 404 ? 'Not found in VDB' : `VDB error (HTTP ${status})` }
    }

    const items = Array.isArray(data) ? (data as any[]) : []
    if (items.length === 0 || !items[0]?.cveMetadata) {
        // Flat fallback
        const flat = data as any
        if (flat && typeof flat === 'object') {
            return { ...empty, title: String(flat.title || flat.id || id) }
        }
        
        return { ...empty, error: 'No data available' }
    }

    let title = ''
    let publishedISO: string | null = null
    let isMalware = false
    let isKev = false
    let isRansomware = false
    let exploitMaturity: string | null = null
    let pocCount = 0
    let bestCvss: { score: number; severity: string; version: string } | null = null
    let epssScore: number | null = null
    let firstAffected: { vendor: string; product: string; version?: string; ecosystem?: string } | null = null

    const TITLE_PRIORITY = ['github', 'ghsa', 'cve.org', 'nist-nvd', 'vulncheck', 'cisa-adp', 'euvd']
    const candidateTitles: { src: string; text: string }[] = []
    const candidateDescs: { src: string; text: string }[] = []

    for (const item of items) {
        const meta = item.cveMetadata || {}
        const cna = item.containers?.cna || {}
        const adps: any[] = item.containers?.adp || []
        const itemSrc = String(meta.assignerShortName || cna.providerMetadata?.shortName || '').toLowerCase()

        if (!publishedISO && meta.datePublished) publishedISO = String(meta.datePublished)

        // Titles
        if (cna.title) {
            if (Array.isArray(cna.title)) {
                const en = cna.title.find((t: any) => t?.lang === 'en') || cna.title[0]
                if (en?.value) candidateTitles.push({ src: itemSrc, text: String(en.value) })
            } else if (typeof cna.title === 'string' && cna.title !== meta.cveId) {
                candidateTitles.push({ src: itemSrc, text: cna.title })
            }
        }

        // Descriptions as title fallback
        if (Array.isArray(cna.descriptions)) {
            const en = cna.descriptions.find((d: any) => d?.lang === 'en') || cna.descriptions[0]
            if (en?.value) candidateDescs.push({ src: itemSrc, text: String(en.value) })
        }

        // CVSS metrics
        const collectMetrics = (metrics: any) => {
            if (!Array.isArray(metrics)) return
            for (const m of metrics) {
                for (const key of ['cvssV4_0', 'cvssV3_1', 'cvssV3_0', 'cvssV2_0']) {
                    const c = m[key]
                    if (c && typeof c.baseScore === 'number') {
                        const version = key.replace('cvssV', '').replace('_', '.')
                        if (!bestCvss || parseFloat(version) > parseFloat(bestCvss.version) || (version === bestCvss.version && c.baseScore > bestCvss.score)) {
                            bestCvss = { score: c.baseScore, severity: String(c.baseSeverity || '').toUpperCase(), version }
                        }
                    }
                }
            }
        }

        collectMetrics(cna.metrics)

        // Affected (CVE format: vendor/product/versions, OSV format: package/ecosystem)
        if (!firstAffected && Array.isArray(cna.affected) && cna.affected.length > 0) {
            const a = cna.affected[0]
            const vendor = String(a.vendor || '').trim()
            const product = String(a.product || a.packageName || a.package || '').trim()
            const ecosystem = String(a.collectionURL ? '' : (a.ecosystem || '')).trim()

            const firstVersion = Array.isArray(a.versions) && a.versions[0]
                ? String(a.versions[0].version || a.versions[0].lessThan || a.versions[0].lessThanOrEqual || '').trim()
                : ''

            if (vendor || product) {
                firstAffected = {
                    vendor: vendor || (ecosystem ? ecosystem.toLowerCase() : ''),
                    product: product || vendor,
                    version: firstVersion || undefined,
                    ecosystem: ecosystem || undefined,
                }
            }
        }

        // PoC/exploit references
        if (Array.isArray(cna.references)) {
            for (const r of cna.references) {
                if (Array.isArray(r?.tags) && r.tags.some((t: string) => ['exploit', 'poc'].includes(String(t).toLowerCase()))) {
                    pocCount++
                }
            }
        }

        for (const adp of adps) {
            collectMetrics(adp.metrics)
            if (adp.x_kev) {
                isKev = true
                if (adp.x_kev.knownRansomwareCampaignUse && String(adp.x_kev.knownRansomwareCampaignUse).toLowerCase() === 'known') {
                    isRansomware = true
                }
            }
            if (!exploitMaturity && adp.x_exploitationMaturity) {
                exploitMaturity = String(adp.x_exploitationMaturity.maturity || adp.x_exploitationMaturity.level || adp.x_exploitationMaturity)
            }
            if (!epssScore && adp.x_epss) {
                const e = Array.isArray(adp.x_epss) ? adp.x_epss[0] : adp.x_epss
                const s = e?.epss ?? e?.score
                if (typeof s === 'number') epssScore = s
            }
            if (Array.isArray(adp.references)) {
                for (const r of adp.references) {
                    if (Array.isArray(r?.tags) && r.tags.some((t: string) => ['exploit', 'poc'].includes(String(t).toLowerCase()))) {
                        pocCount++
                    }
                }
            }
            const ds = adp.x_dataSource || adp.providerMetadata?.x_dataSource
            const dsStr = ds ? String(ds).toLowerCase() : ''
            if (['oss-malicious-packages', 'osm', 'open-source-malware'].includes(dsStr)) isMalware = true
        }
        const cnaDs = cna.x_dataSource || cna.providerMetadata?.x_dataSource || item.x_dataSource
        const cnaDsStr = cnaDs ? String(cnaDs).toLowerCase() : ''
        if (['oss-malicious-packages', 'osm', 'open-source-malware'].includes(cnaDsStr)) isMalware = true
    }

    // Pick best title; fall back to first description (truncated)
    const sortBySrc = (a: { src: string }, b: { src: string }) => {
        const ai = TITLE_PRIORITY.indexOf(a.src); const bi = TITLE_PRIORITY.indexOf(b.src)
        
        return (ai < 0 ? 99 : ai) - (bi < 0 ? 99 : bi)
    }

    candidateTitles.sort(sortBySrc)
    candidateDescs.sort(sortBySrc)
    if (candidateTitles[0]) {
        title = candidateTitles[0].text
    } else if (candidateDescs[0]) {
        title = candidateDescs[0].text.length > 140 ? candidateDescs[0].text.slice(0, 140) + '…' : candidateDescs[0].text
    }

    // Primary score: CVSS preferred, else EPSS
    let primaryScore: NormalizedSummary['primaryScore'] = null
    let severity = ''
    let severityColor = 'grey'
    if (bestCvss) {
        const sev = bestCvss.severity || severityFromScore(bestCvss.score)

        severity = sev
        severityColor = colorForSeverity(sev)
        primaryScore = {
            label: `CVSS ${bestCvss.version}`,
            value: bestCvss.score.toFixed(1),
            sub: sev,
        }
    } else if (epssScore != null) {
        const pct = (epssScore * 100)

        primaryScore = {
            label: 'EPSS',
            value: pct >= 1 ? `${pct.toFixed(1)}%` : `${pct.toFixed(2)}%`,
            sub: 'exploit prediction',
        }
        severityColor = pct >= 50 ? 'error' : pct >= 10 ? 'warning' : 'info'
    }

    // Age
    let ageLabel: string | null = null
    if (publishedISO) {
        const dt = new Date(publishedISO)
        if (!isNaN(dt.getTime())) {
            const days = Math.floor((Date.now() - dt.getTime()) / (1000 * 60 * 60 * 24))
            if (days < 1) ageLabel = 'today'
            else if (days < 30) ageLabel = `${days}d old`
            else if (days < 365) ageLabel = `${Math.floor(days / 30)}mo old`
            else ageLabel = `${(days / 365).toFixed(1)}y old`
        }
    }

    return {
        id: cveId.value,
        title: title || cveId.value,
        severity,
        severityColor,
        primaryScore,
        affected: firstAffected,
        publishedISO,
        ageLabel,
        isKev,
        isRansomware,
        exploitMaturity,
        pocCount,
        isMalware,
    }
}

function severityFromScore(s: number): string {
    if (s >= 9) return 'CRITICAL'
    if (s >= 7) return 'HIGH'
    if (s >= 4) return 'MEDIUM'
    if (s > 0) return 'LOW'
    
    return 'NONE'
}

function colorForSeverity(sev: string): string {
    switch (sev.toUpperCase()) {
    case 'CRITICAL': return 'error'
    case 'HIGH': return 'error'
    case 'MEDIUM': return 'warning'
    case 'LOW': return 'info'
    default: return 'grey'
    }
}

async function lookup(): Promise<NormalizedSummary> {
    if (!cveId.value) {
        return { id: '', title: '', severity: '', severityColor: 'grey', primaryScore: null, affected: null, publishedISO: null, ageLabel: null, isKev: false, isRansomware: false, exploitMaturity: null, pocCount: 0, isMalware: false, error: 'No CVE ID' }
    }

    // Daily cache hit (survives refresh)
    const persisted = readCache(cveId.value)
    if (persisted) return persisted

    // De-dupe in-flight requests across instances
    const pending = inflight.get(cveId.value)
    if (pending) return pending

    const promise = (async () => {
        const ok = await ensureToken()

        const result = ok
            ? await api.lookupVuln(cveId.value)
            : null

        const s = result
            ? normalize(result.response.data, result.response.meta.status)
            : normalize(null, 401)

        writeCache(cveId.value, s)

        return s
    })()
        .finally(() => {
            inflight.delete(cveId.value)
        })

    inflight.set(cveId.value, promise)

    return promise
}

async function onTriggerEnter() {
    if (fetched.value || loading.value) return

    // Try synchronous cache first to skip the loading flicker entirely.
    const persisted = readCache(cveId.value)
    if (persisted) {
        summary.value = persisted
        fetched.value = true

        return
    }
    loading.value = true
    try {
        summary.value = await lookup()
    }
    finally {
        loading.value = false
        fetched.value = true
    }
}
</script>

<template>
    <span
        class="cve-lookup"
        :class="[`cve-lookup--${variant}`]"
        tabindex="0"
        @mouseenter="scheduleOpen"
        @mouseleave="scheduleClose"
        @focus="scheduleOpen"
        @blur="scheduleClose"
    >
        <span class="cve-lookup__text">
            <slot>{{ cveId }}</slot>
        </span>
        <VTooltip
            v-model="isOpen"
            activator="parent"
            location="top"
            :open-on-hover="false"
            :open-on-focus="false"
            :open-on-click="false"
            :close-on-content-click="false"
            content-class="cve-lookup__tip"
            max-width="380"
            scroll-strategy="reposition"
        >
            <div
                class="cve-card"
                @mouseenter="cancelClose"
                @mouseleave="scheduleClose"
            >
                <!-- Header: ID + KEV/Malware chips -->
                <div class="cve-card__head">
                    <code class="cve-card__id">{{ cveId }}</code>
                    <div class="cve-card__badges">
                        <VChip
                            v-if="summary?.isMalware"
                            size="x-small"
                            color="purple-darken-2"
                            variant="flat"
                            class="font-weight-bold"
                            prepend-icon="mdi-bug-outline"
                        >
                            Malware
                        </VChip>
                        <VChip
                            v-else-if="summary?.isKev"
                            size="x-small"
                            color="error"
                            variant="flat"
                            class="font-weight-bold"
                            :prepend-icon="summary.isRansomware ? 'mdi-lock-alert' : 'mdi-fire'"
                        >
                            {{ summary.isRansomware ? 'KEV · Ransomware' : 'KEV' }}
                        </VChip>
                    </div>
                </div>

                <!-- Loading state -->
                <div
                    v-if="loading && !summary"
                    class="cve-card__loading"
                >
                    <VProgressLinear
                        indeterminate
                        color="secondary"
                        rounded
                        height="3"
                        class="mb-2"
                    />
                    <span class="text-caption text-medium-emphasis">Looking up VDB…</span>
                </div>

                <VdbSignInPrompt
                    v-else-if="store.signInRequired"
                    action="look up this vulnerability"
                    dense
                />

                <!-- Error -->
                <div
                    v-else-if="summary?.error"
                    class="cve-card__error"
                >
                    <VIcon
                        icon="mdi-alert-circle-outline"
                        size="16"
                        class="me-1"
                    />
                    {{ summary.error }}
                </div>

                <!-- Loaded -->
                <template v-else-if="summary">
                    <p
                        v-if="summary.title && summary.title !== summary.id"
                        class="cve-card__title"
                    >
                        {{ summary.title }}
                    </p>

                    <div class="cve-card__row">
                        <div
                            v-if="summary.primaryScore"
                            class="cve-card__score"
                        >
                            <VChip
                                :color="summary.severityColor"
                                size="small"
                                variant="flat"
                                class="font-weight-bold"
                            >
                                {{ summary.primaryScore.value }}
                            </VChip>
                            <span class="cve-card__score-label">
                                {{ summary.primaryScore.label }}<span v-if="summary.primaryScore.sub"> · {{ summary.primaryScore.sub }}</span>
                            </span>
                        </div>
                        <div
                            v-if="summary.ageLabel"
                            class="cve-card__age"
                        >
                            <VIcon
                                icon="mdi-clock-outline"
                                size="14"
                            />
                            {{ summary.ageLabel }}
                        </div>
                    </div>

                    <div
                        v-if="summary.affected"
                        class="cve-card__affected"
                    >
                        <VIcon
                            icon="mdi-package-variant"
                            size="14"
                            class="me-1"
                        />
                        <span class="cve-card__affected-vendor">{{ summary.affected.vendor || '—' }}</span>
                        <span
                            v-if="summary.affected.product"
                            class="cve-card__affected-sep"
                        >/</span>
                        <span
                            v-if="summary.affected.product"
                            class="cve-card__affected-product"
                        >{{ summary.affected.product }}</span>
                        <span
                            v-if="summary.affected.version"
                            class="cve-card__affected-version"
                        >@ {{ summary.affected.version }}</span>
                        <span
                            v-if="summary.affected.ecosystem"
                            class="cve-card__affected-eco"
                        >({{ summary.affected.ecosystem }})</span>
                    </div>

                    <div
                        v-if="summary.exploitMaturity || summary.pocCount > 0"
                        class="cve-card__exploits"
                    >
                        <VIcon
                            icon="mdi-target"
                            size="14"
                            class="me-1"
                        />
                        <span v-if="summary.exploitMaturity">{{ summary.exploitMaturity }}</span>
                        <span v-if="summary.exploitMaturity && summary.pocCount > 0"> · </span>
                        <span v-if="summary.pocCount > 0">{{ summary.pocCount }} PoC ref{{ summary.pocCount === 1 ? '' : 's' }}</span>
                    </div>

                    <a
                        :href="consoleHref"
                        target="_blank"
                        rel="noopener noreferrer"
                        class="cve-card__link"
                    >
                        Look up in the Resolve Platform
                        <VIcon
                            icon="mdi-open-in-new"
                            size="12"
                            class="ms-1"
                        />
                    </a>
                </template>
            </div>
        </VTooltip>
    </span>
</template>

<style lang="scss" scoped>
@use "@styles/marketing" as mk;

.cve-lookup {
    cursor: help;
    font-family: var(--font-mono);
    font-weight: 500;
    transition: color 0.15s ease, text-decoration-color 0.15s ease;
    text-decoration-line: underline;
    text-decoration-style: dotted;
    text-decoration-thickness: 1.5px;
    text-underline-offset: 3px;
}

// Inline in both marketing prose and Resolve Platform pages, so it follows the
// theme through the kit's role tokens (gold text on light, canary on dark).
.cve-lookup--auto {
    color: var(--vx-accent-fg);
    text-decoration-color: color-mix(in srgb, var(--vx-accent-fg) 55%, transparent);
}
.cve-lookup--auto:hover,
.cve-lookup--auto:focus {
    color: var(--vx-text);
    text-decoration-color: var(--vx-text);
}

.cve-lookup--on-dark {
    color: var(--vx-bone);
    text-decoration-color: mk.bone(55%);
}
.cve-lookup--on-dark:hover,
.cve-lookup--on-dark:focus {
    color: var(--vx-cream);
    text-decoration-color: var(--vx-cream);
}

.cve-lookup__text {
    text-decoration: inherit;
}
</style>

<style lang="scss">
@use "@styles/marketing" as mk;

// Vuetify tooltip content lives in a portal: global styles only.
// Use the highest-specificity selector to beat Vuetify's default tooltip
// styling (which paints the surface dark teal via --v-tooltip-background).
.v-overlay__content.cve-lookup__tip,
.cve-lookup__tip {
    background: var(--vx-white) !important;
    background-color: var(--vx-white) !important;
    color: var(--vx-ink) !important;
    padding: 0 !important;
    border: 1px solid mk.ink(12%) !important;
    border-radius: 10px !important;
    box-shadow: var(--shadow-pop) !important;
    pointer-events: auto !important;
    opacity: 1 !important;
    backdrop-filter: none !important;
}

.cve-lookup__tip * {
    // Reset any inherited tooltip text color so our nested colors win.
    text-shadow: none;
}

.cve-card {
    padding: 14px 16px;
    min-width: 280px;
    max-width: 380px;
    font-family: var(--font-sans);
    font-size: 0.82rem;
    line-height: 1.4;
    display: flex;
    flex-direction: column;
    gap: 8px;
}

.cve-card__head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
}

.cve-card__id {
    font-family: var(--font-mono);
    font-weight: 700;
    font-size: 0.78rem;
    color: mk.$mint-on-light;
    background: color-mix(in srgb, mk.$mint-on-light 7%, transparent);
    padding: 2px 6px;
    border-radius: 4px;
}

.cve-card__badges {
    display: flex;
    gap: 4px;
    flex-wrap: wrap;
}

.cve-card__loading {
    padding: 4px 0 2px;
}

.cve-card__error {
    display: flex;
    align-items: center;
    color: color-mix(in srgb, var(--vx-sand-amber) 75%, var(--vx-ink));
    font-size: 0.78rem;
}

.cve-card__title {
    margin: 0;
    font-weight: 600;
    color: var(--vx-ink);
    font-size: 0.85rem;
    line-height: 1.35;
}

.cve-card__row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    flex-wrap: wrap;
}

.cve-card__score {
    display: flex;
    align-items: center;
    gap: 6px;
}

.cve-card__score-label {
    font-size: 0.72rem;
    color: mk.ink(65%);
}

.cve-card__age {
    display: flex;
    align-items: center;
    gap: 3px;
    font-size: 0.72rem;
    color: mk.ink(60%);
}

.cve-card__affected {
    display: flex;
    align-items: center;
    gap: 3px;
    flex-wrap: wrap;
    font-size: 0.78rem;
    color: mk.ink(85%);
    padding: 6px 8px;
    background: mk.mint(6%);
    border-radius: 6px;
}

.cve-card__affected-vendor {
    font-weight: 600;
}

.cve-card__affected-product {
    font-weight: 500;
}

.cve-card__affected-sep {
    color: mk.ink(35%);
}

.cve-card__affected-version {
    font-family: var(--font-mono);
    color: mk.ink(55%);
    font-size: 0.72rem;
}

.cve-card__affected-eco {
    font-size: 0.7rem;
    color: mk.ink(50%);
}

.cve-card__exploits {
    display: flex;
    align-items: center;
    gap: 3px;
    flex-wrap: wrap;
    font-size: 0.74rem;
    color: color-mix(in srgb, var(--vx-sand-amber) 75%, var(--vx-ink));
}

.cve-card__link {
    display: inline-flex;
    align-items: center;
    margin-top: 4px;
    font-size: 0.74rem;
    font-weight: 500;
    color: mk.$mint-on-light;
    text-decoration: none;
    border-top: 1px solid mk.ink(8%);
    padding-top: 8px;
}
.cve-card__link:hover {
    color: var(--vx-ink);
    text-decoration: underline;
}
</style>
