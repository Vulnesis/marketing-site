<script setup lang="ts">
import MkInk from '@/components/marketing/mk-ink.vue'
import { severityVar } from '@shared/marketing-chart-palette'
import CveLookup from '@/components/CveLookup.vue'
import ArchiveShowMore from '@/components/articles/ArchiveShowMore.vue'
import SafeHarbourBadge from '@/components/articles/SafeHarbourBadge.vue'
import VulnPriorityControls from '@/components/articles/VulnPriorityControls.vue'
import {
    DEFAULT_ORDERING_STRATEGY,
    matchedRuleLabel,
    orderAdvisories,
    type AdvisoryRisk,
    type OrderableAdvisory,
    type OrderingStrategy,
} from '@/shared/vendor-risk-ordering'
import { useSteppedAdvisories } from '@/shared/stepped-list'
import { useVdbConsoleStore } from '@/stores/vdb-console'
import { computed, ref, watch } from 'vue'

export type BroadcomKind = 'vmsa' | 'bitnami' | 'cloudfoundry-tanzu'

export interface BroadcomProduct {
    productName: string
    status: string
    vendor?: string | null
    packageName?: string | null
    ecosystem?: string | null
}

export interface BroadcomAdvisory {
    advisoryId: string
    kind: BroadcomKind
    title?: string | null
    severity?: string | null
    datePublished: number
    dateUpdated?: number | null
    cveAliases: string[]
    isExploited: boolean
    advisoryUrl: string
    csafUrl?: string | null
    vexUrl?: string | null
    risk?: AdvisoryRisk
    products: BroadcomProduct[]
}

export interface BroadcomArchiveDetail {
    month: string
    title: string
    advisoryCount: number
    cveCount: number
    exploitedCount: number
    severityCounts: Record<string, number>
    sourceBreakdown: Record<string, number>
    advisories: BroadcomAdvisory[]
}

const props = defineProps<{
    detail: BroadcomArchiveDetail
}>()

// ─── Ordering ──────────────────────────────────────────────────────────────
// The default lens is the Vulnesis risk strategy; the other three re-sort the
// same advisories client-side from the `risk` block the API attached.
const orderStrategy = ref<OrderingStrategy>(DEFAULT_ORDERING_STRATEGY)

const orderAccessor = (a: BroadcomAdvisory): OrderableAdvisory => ({
    risk: a.risk,
    severity: a.severity,
    date: a.datePublished,
    id: a.advisoryId,
})

const orderedAdvisories = computed(
    () => orderAdvisories(props.detail.advisories, orderAccessor, orderStrategy.value),
)

const { shown: shownAdvisories, left, next, more, products, cves } = useSteppedAdvisories(
    orderedAdvisories, a => advisoryAnchor(a.advisoryId), () => [orderStrategy.value, props.detail.month],
)

const SEVERITY_ORDER = ['Critical', 'High', 'Medium', 'Low', 'Unrated']

const SEVERITY_COLORS: Record<string, string> = {
    Critical: severityVar(`critical`),
    High: severityVar(`high`),
    Medium: severityVar(`medium`),
    Low: severityVar(`low`),
    Unrated: severityVar(`none`),
}

function normaliseSeverity(sev: string | null | undefined): string {
    if (!sev) return 'Unrated'
    const s = sev.toLowerCase()
    if (s.includes('critical')) return 'Critical'
    if (s.includes('high') || s.includes('important')) return 'High'
    if (s.includes('medium') || s.includes('moderate')) return 'Medium'
    if (s.includes('low')) return 'Low'

    return 'Unrated'
}

function severityColor(sev: string | null | undefined): string {
    if (!sev) return 'grey'
    const s = sev.toLowerCase()
    if (s.includes('critical')) return 'error'
    if (s.includes('high') || s.includes('important')) return 'warning'
    if (s.includes('medium') || s.includes('moderate')) return 'amber-darken-2'

    return 'primary'
}

interface SeveritySegment {
    label: string
    count: number
    color: string
    percent: number
}

const severitySegments = computed<SeveritySegment[]>(() => {
    const counts: Record<string, number> = {}

    const fromServer = props.detail.severityCounts ?? {}
    const hasServer = Object.values(fromServer).some(v => (v ?? 0) > 0)

    if (hasServer) {
        for (const [k, v] of Object.entries(fromServer)) {
            counts[normaliseSeverity(k)] = (counts[normaliseSeverity(k)] ?? 0) + (v ?? 0)
        }
    }
    else {
        for (const adv of props.detail.advisories) {
            const k = normaliseSeverity(adv.severity)

            counts[k] = (counts[k] ?? 0) + 1
        }
    }

    const total = Object.values(counts).reduce((s, v) => s + v, 0) || 1

    return SEVERITY_ORDER
        .filter(l => counts[l])
        .map(l => ({
            label: l,
            count: counts[l],
            color: SEVERITY_COLORS[l],
            percent: (counts[l] / total) * 100,
        }))
})

const criticalCount = computed(
    () => severitySegments.value.find(s => s.label === 'Critical')?.count ?? 0,
)

const highCount = computed(
    () => severitySegments.value.find(s => s.label === 'High')?.count ?? 0,
)

const maxSeverityCount = computed(
    () => Math.max(1, ...severitySegments.value.map(s => s.count)),
)

const exploitedAdvisories = computed(
    () => props.detail.advisories.filter(a => a.isExploited),
)

const exploitedCves = computed(() => [...new Set(exploitedAdvisories.value.flatMap(a => a.cveAliases))])

// Distinct affected packages for an exploited advisory, which drives the per-item
// Safe Harbour check. Deduped by ecosystem+name; items without a package name
// are skipped (no version-based safe-harbour lookup is possible).
function shPackages(adv: { products: Array<{ packageName?: string | null; ecosystem?: string | null }> }): { name: string; ecosystem: string }[] {
    const seen = new Set<string>()
    const out: { name: string; ecosystem: string }[] = []
    for (const prod of adv.products) {
        const name = (prod.packageName || '').trim()
        if (!name) continue
        const ecosystem = (prod.ecosystem || '').trim()
        const key = `${ecosystem.toLowerCase()}|${name.toLowerCase()}`
        if (seen.has(key)) continue
        seen.add(key)
        out.push({ name, ecosystem })
    }

    return out
}

const monthLabel = computed(() => {
    const d = new Date(`${props.detail.month}-01T00:00:00Z`)
    if (Number.isNaN(d.getTime())) return props.detail.month

    return d.toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' })
})

const latestPublished = computed(() => {
    let max = 0
    for (const a of props.detail.advisories) {
        if (a.datePublished > max) max = a.datePublished
    }

    return max
})

const latestPublishedLabel = computed(() => {
    if (!latestPublished.value) return ''
    const d = new Date(latestPublished.value)
    if (Number.isNaN(d.getTime())) return ''

    return d.toLocaleDateString('en-US', {
        day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC',
    })
})

function formatDate(ms: number | null | undefined): string {
    if (!ms) return ''
    const d = new Date(ms)
    if (Number.isNaN(d.getTime())) return ''

    return d.toLocaleDateString('en-US', {
        day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC',
    })
}

const KIND_LABEL: Record<BroadcomKind, string> = {
    'vmsa': 'VMSA',
    'bitnami': 'Bitnami',
    'cloudfoundry-tanzu': 'Cloud Foundry / Tanzu',
}

function kindLabel(k: BroadcomKind): string {
    return KIND_LABEL[k] ?? k
}

// ─── EOL Calendar (Broadcom ecosystem bucketing) ──────────────────────────

export type EolType = 'eol' | 'eoas' | 'eoes' | 'discontinued'

export interface EolCalendarEntry {
    product: string
    productLabel: string
    category: string
    linkIcon?: string | null
    linkHtml?: string | null
    releaseName: string
    releaseLabel: string
    releaseDate?: string | null
    isLts: boolean
    latestVersion?: string | null
    eolType: EolType
    eolDate: string
    isMicrosoft: boolean
}

interface EolCalendarResponse {
    month: string
    microsoft: EolCalendarEntry[]
    other: EolCalendarEntry[]
}

const vdbStore = useVdbConsoleStore()
const eolBroadcom = ref<EolCalendarEntry[]>([])
const eolOther = ref<EolCalendarEntry[]>([])

const monthKey = computed(() => props.detail.month)

const BROADCOM_FAMILY_RE = /(vmware|esxi|vsphere|vcenter|tanzu|cloud[\s_-]?foundry|bitnami|spring[\s_-]?boot|nginx[\s_-]?ingress|aria[\s_-]?automation|bosh)/i

async function fetchEolCalendar(month: string): Promise<void> {
    if (!vdbStore.token) {
        const ok = await vdbStore.fetchToken()

        if (!ok || !vdbStore.token) return
    }
    try {
        const resp = await fetch(`/api/vdb/v1/eol/calendar/${encodeURIComponent(month)}`, {
            headers: { Authorization: `Bearer ${vdbStore.token}` },
        })

        if (!resp.ok) return
        const data = await resp.json() as EolCalendarResponse

        const other = Array.isArray(data.other) ? data.other : []
        const broadcom: EolCalendarEntry[] = []
        const rest: EolCalendarEntry[] = []
        for (const e of other) {
            const hay = `${e.product ?? ''} ${e.productLabel ?? ''}`
            if (BROADCOM_FAMILY_RE.test(hay)) broadcom.push(e)
            else rest.push(e)
        }
        eolBroadcom.value = broadcom
        eolOther.value = rest
    }
    catch {
        eolBroadcom.value = []
        eolOther.value = []
    }
}

watch(monthKey, m => { if (m) void fetchEolCalendar(m) }, { immediate: true })

const eolSectionVisible = computed(
    () => eolBroadcom.value.length > 0 || eolOther.value.length > 0,
)

const EOL_TYPE_LABEL: Record<EolType, string> = {
    eol: 'EOL',
    eoas: 'EOAS',
    eoes: 'EOES',
    discontinued: 'Discontinued',
}

function daysUntil(dateStr: string): number {
    const target = new Date(`${dateStr}T00:00:00Z`).getTime()
    if (Number.isNaN(target)) return Number.NaN
    const today = new Date()
    const todayMs = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate())

    return Math.round((target - todayMs) / 86_400_000)
}

function whenLabel(dateStr: string): string {
    const d = daysUntil(dateStr)
    if (Number.isNaN(d)) return ''
    if (d < 0) return `Past EOL · ${Math.abs(d)} day${Math.abs(d) === 1 ? '' : 's'} ago`
    if (d === 0) return 'EOL today'
    if (d === 1) return 'in 1 day'

    return `in ${d} days`
}

function whenClass(dateStr: string): string {
    const d = daysUntil(dateStr)
    if (Number.isNaN(d)) return ''
    if (d <= 0) return 'pt-eol__when--urgent'
    if (d <= 7) return 'pt-eol__when--soon'

    return ''
}

function advisoryAnchor(id: string): string {
    return id.replace(/[^A-Za-z0-9_-]/g, '_')
}
</script>

<template>
    <div class="broadcom-archive-detail">
        <MkInk
            tag="section"
            class="pt-hero"
        >
            <div class="pt-hero__mesh" />
            <VContainer class="pt-hero__content">
                <header class="pt-release-strip">
                    <div class="pt-release-strip__col">
                        <span class="pt-release-strip__label">Month</span>
                        <span class="pt-release-strip__value-1">{{ monthLabel }}</span>
                        <span class="pt-release-strip__value-2">{{ detail.month }}</span>
                    </div>
                    <div class="pt-release-strip__divider" />
                    <div class="pt-release-strip__col">
                        <span class="pt-release-strip__label">Most recent advisory</span>
                        <span class="pt-release-strip__value-1">{{ latestPublishedLabel || '—' }}</span>
                        <span class="pt-release-strip__value-2">
                            {{ detail.advisoryCount }} advisor{{ detail.advisoryCount === 1 ? 'y' : 'ies' }}
                        </span>
                    </div>
                    <div class="pt-release-strip__divider" />
                    <div class="pt-release-strip__col pt-release-strip__col--status">
                        <span class="pt-release-strip__label">Sources</span>
                        <span class="pt-source-mix">
                            <span
                                v-for="(count, key) in detail.sourceBreakdown"
                                v-show="count > 0"
                                :key="key"
                                class="pt-source-mix__pill"
                                :class="`pt-source-mix__pill--${key}`"
                            >
                                <span class="pt-source-mix__count">{{ count }}</span>
                                {{ kindLabel(key as BroadcomKind) }}
                            </span>
                        </span>
                    </div>
                </header>

                <VRow align="center">
                    <VCol
                        cols="12"
                        lg="7"
                    >
                        <span class="pt-hero__eyebrow">Broadcom Security Advisories · {{ monthLabel }}</span>
                        <h2 class="pt-hero__headline">
                            {{ monthLabel }}
                            <span class="pt-hero__accent">at a glance</span>
                        </h2>
                        <p class="pt-hero__subheadline">
                            Broadcom shipped <strong>{{ detail.advisoryCount }}</strong>
                            advisor{{ detail.advisoryCount === 1 ? 'y' : 'ies' }} this month,
                            VMSA bulletins for vSphere / vCenter / ESXi / Aria, Bitnami packaged-software
                            CVEs, and Cloud Foundry / Tanzu errata, covering
                            <strong>{{ detail.cveCount }}</strong> CVE{{ detail.cveCount === 1 ? '' : 's' }}.
                            <template v-if="detail.exploitedCount">
                                <strong class="pt-hero__danger">{{ detail.exploitedCount }}</strong>
                                {{ detail.exploitedCount === 1 ? 'is' : 'are' }} already weaponised in the wild.
                            </template>
                        </p>
                        <div class="pt-hero__actions">
                            <VBtn
                                href="https://support.broadcom.com/web/ecx/security-advisory"
                                color="primary"
                                variant="flat"
                                size="large"
                                prepend-icon="mdi-open-in-new"
                                target="_blank"
                                rel="noopener noreferrer"
                            >
                                Broadcom security portal
                            </VBtn>
                            <VBtn
                                href="/resolve/lookup"
                                variant="outlined"
                                size="large"
                                prepend-icon="mdi-console"
                                class="pt-hero__btn-outline"
                            >
                                Look up in the Resolve Platform
                            </VBtn>
                        </div>
                    </VCol>
                    <VCol
                        cols="12"
                        lg="5"
                    >
                        <div class="pt-stat-grid">
                            <div
                                class="pt-stat-card"
                                :class="{ 'pt-stat-card--danger': detail.exploitedCount > 0 }"
                            >
                                <div class="pt-stat-card__value">
                                    {{ detail.exploitedCount }}
                                </div>
                                <div class="pt-stat-card__label">
                                    Exploited in the wild
                                </div>
                            </div>
                            <div class="pt-stat-card">
                                <div class="pt-stat-card__value">
                                    {{ criticalCount }}
                                </div>
                                <div class="pt-stat-card__label">
                                    Critical severity
                                </div>
                            </div>
                            <div class="pt-stat-card">
                                <div class="pt-stat-card__value">
                                    {{ highCount }}
                                </div>
                                <div class="pt-stat-card__label">
                                    High severity
                                </div>
                            </div>
                            <div class="pt-stat-card">
                                <div class="pt-stat-card__value">
                                    {{ detail.advisoryCount }}
                                </div>
                                <div class="pt-stat-card__label">
                                    Advisories published
                                </div>
                            </div>
                            <div class="pt-stat-card pt-stat-card--wide">
                                <div class="pt-stat-card__value">
                                    {{ detail.cveCount }}
                                </div>
                                <div class="pt-stat-card__label">
                                    CVEs addressed
                                </div>
                            </div>
                        </div>
                    </VCol>
                </VRow>
            </VContainer>
        </MkInk>

        <section
            v-if="severitySegments.length"
            class="pt-deep-dive"
        >
            <div class="pt-deep-dive__intro">
                <span class="pt-deep-dive__eyebrow">Deep dive</span>
                <h3 class="pt-deep-dive__headline">
                    Severity <span class="pt-deep-dive__accent">at a glance</span>
                </h3>
                <p class="pt-deep-dive__sub">
                    Every CVE patched this month, ranked by Broadcom's severity rating.
                </p>
            </div>

            <div class="pt-card pt-severity">
                <div
                    class="pt-severity__bar"
                    role="img"
                    aria-label="Severity distribution"
                >
                    <div
                        v-for="seg in severitySegments"
                        :key="seg.label"
                        class="pt-severity__segment"
                        :style="{ flexGrow: seg.count, background: seg.color }"
                        :title="`${seg.label}: ${seg.count}`"
                    >
                        <span
                            v-if="seg.percent >= 6"
                            class="pt-severity__segment-label"
                        >
                            {{ Math.round(seg.percent) }}%
                        </span>
                    </div>
                </div>

                <ul class="pt-severity__rows">
                    <li
                        v-for="seg in severitySegments"
                        :key="`row-${seg.label}`"
                        class="pt-severity__row"
                    >
                        <span
                            class="pt-severity__swatch"
                            :style="{ background: seg.color }"
                        />
                        <span class="pt-severity__label">{{ seg.label }}</span>
                        <span class="pt-severity__track">
                            <span
                                class="pt-severity__fill"
                                :style="{
                                    width: `${(seg.count / maxSeverityCount) * 100}%`,
                                    background: seg.color,
                                }"
                            />
                        </span>
                        <span class="pt-severity__count">{{ seg.count }}</span>
                        <span class="pt-severity__percent">{{ Math.round(seg.percent) }}%</span>
                    </li>
                </ul>
            </div>
        </section>

        <div
            v-if="exploitedAdvisories.length"
            class="pt-exploited"
        >
            <h3 class="pt-section-title">
                <VIcon
                    size="20"
                    color="error"
                >
                    mdi-alert
                </VIcon>
                Exploited in the wild
            </h3>
            <p class="pt-exploited__sub">
                {{ exploitedAdvisories.length }} advisor{{ exploitedAdvisories.length === 1 ? 'y' : 'ies' }}
                this month {{ exploitedAdvisories.length === 1 ? 'covers' : 'cover' }} CVEs that are listed in
                CISA KEV, EU KEV, or VulnCheck KEV. Hover any chip for live exploit intelligence.
            </p>
            <div class="pt-exploited__chips">
                <CveLookup
                    v-for="cveId in cves.cut('exploited', exploitedCves)"
                    :key="`exp-${cveId}`"
                    :cve="cveId"
                />
                <VBtn
                    v-if="cves.hidden('exploited', exploitedCves)"
                    size="small"
                    variant="text"
                    @click="cves.showAll('exploited')"
                >
                    Show all {{ exploitedCves.length }}
                </VBtn>
            </div>
        </div>

        <section
            v-if="eolSectionVisible"
            class="pt-eol pt-deep-dive"
        >
            <div class="pt-deep-dive__intro">
                <span class="pt-deep-dive__eyebrow">EOL Calendar · {{ monthLabel }}</span>
                <h3 class="pt-deep-dive__headline">
                    What loses support <span class="pt-deep-dive__accent">this month</span>
                </h3>
                <p class="pt-deep-dive__sub">
                    Broadcom-family and adjacent ecosystem releases reaching end-of-life,
                    end-of-active-support, end-of-extended-security, or discontinuation in {{ monthLabel }}.
                </p>
            </div>

            <div class="pt-card pt-eol__card">
                <h4 class="pt-eol__heading">
                    Broadcom ecosystem
                </h4>
                <ul
                    v-if="eolBroadcom.length"
                    class="pt-eol__list"
                >
                    <li
                        v-for="entry in eolBroadcom"
                        :key="`bc-${entry.product}-${entry.releaseName}-${entry.eolType}`"
                        class="pt-eol__row"
                    >
                        <img
                            v-if="entry.linkIcon"
                            :src="entry.linkIcon"
                            :alt="entry.productLabel"
                            class="pt-eol__icon"
                            loading="lazy"
                            decoding="async"
                        >
                        <VIcon
                            v-else
                            size="24"
                            class="pt-eol__icon-fallback"
                        >
                            mdi-package-variant-closed
                        </VIcon>

                        <div class="pt-eol__label">
                            <span class="pt-eol__release">
                                <span class="pt-eol__product">{{ entry.productLabel }}</span>
                                <span class="pt-eol__release-version">{{ entry.releaseLabel }}</span>
                            </span>
                            <span
                                v-if="entry.latestVersion"
                                class="pt-eol__latest pt-mono"
                            >
                                latest {{ entry.latestVersion }}
                            </span>
                        </div>

                        <span
                            class="pt-eol__type"
                            :class="`pt-eol__type--${entry.eolType}`"
                        >
                            {{ EOL_TYPE_LABEL[entry.eolType] }}
                        </span>

                        <span class="pt-eol__date pt-mono">{{ entry.eolDate }}</span>

                        <span
                            class="pt-eol__when"
                            :class="whenClass(entry.eolDate)"
                        >
                            {{ whenLabel(entry.eolDate) }}
                        </span>

                        <VChip
                            v-if="entry.isLts"
                            size="x-small"
                            variant="tonal"
                            color="primary"
                            prepend-icon="mdi-shield-star"
                            class="pt-eol__lts"
                        >
                            LTS
                        </VChip>

                        <a
                            v-if="entry.linkHtml"
                            :href="entry.linkHtml"
                            class="pt-eol__source"
                            target="_blank"
                            rel="noopener noreferrer"
                        >
                            endoflife.date
                            <VIcon size="14">mdi-open-in-new</VIcon>
                        </a>
                    </li>
                </ul>
                <p
                    v-else
                    class="pt-eol__empty"
                >
                    No Broadcom-family releases reach end-of-life in {{ monthLabel }}.
                </p>

                <VExpansionPanels
                    v-if="eolOther.length"
                    variant="accordion"
                    class="pt-eol__other"
                >
                    <VExpansionPanel>
                        <VExpansionPanelTitle>
                            <span class="pt-eol__other-title">
                                Other releases reaching EOL this month
                                <span class="pt-eol__other-count">{{ eolOther.length }}</span>
                            </span>
                        </VExpansionPanelTitle>
                        <VExpansionPanelText>
                            <ul class="pt-eol__list">
                                <li
                                    v-for="entry in eolOther"
                                    :key="`o-${entry.product}-${entry.releaseName}-${entry.eolType}`"
                                    class="pt-eol__row"
                                >
                                    <img
                                        v-if="entry.linkIcon"
                                        :src="entry.linkIcon"
                                        :alt="entry.productLabel"
                                        class="pt-eol__icon"
                                        loading="lazy"
                                        decoding="async"
                                    >
                                    <VIcon
                                        v-else
                                        size="24"
                                        class="pt-eol__icon-fallback"
                                    >
                                        mdi-package-variant-closed
                                    </VIcon>

                                    <div class="pt-eol__label">
                                        <span class="pt-eol__release">
                                            <span class="pt-eol__product">{{ entry.productLabel }}</span>
                                            <span class="pt-eol__release-version">{{ entry.releaseLabel }}</span>
                                        </span>
                                        <span
                                            v-if="entry.latestVersion"
                                            class="pt-eol__latest pt-mono"
                                        >
                                            latest {{ entry.latestVersion }}
                                        </span>
                                    </div>

                                    <span
                                        class="pt-eol__type"
                                        :class="`pt-eol__type--${entry.eolType}`"
                                    >
                                        {{ EOL_TYPE_LABEL[entry.eolType] }}
                                    </span>

                                    <span class="pt-eol__date pt-mono">{{ entry.eolDate }}</span>

                                    <span
                                        class="pt-eol__when"
                                        :class="whenClass(entry.eolDate)"
                                    >
                                        {{ whenLabel(entry.eolDate) }}
                                    </span>

                                    <a
                                        v-if="entry.linkHtml"
                                        :href="entry.linkHtml"
                                        class="pt-eol__source"
                                        target="_blank"
                                        rel="noopener noreferrer"
                                    >
                                        endoflife.date
                                        <VIcon size="14">mdi-open-in-new</VIcon>
                                    </a>
                                </li>
                            </ul>
                        </VExpansionPanelText>
                    </VExpansionPanel>
                </VExpansionPanels>
            </div>
        </section>

        <VulnPriorityControls
            v-model:strategy="orderStrategy"
            :items="detail.advisories"
            :accessor="orderAccessor"
        />

        <div class="pt-advisories">
            <article
                v-for="adv in shownAdvisories"
                :id="advisoryAnchor(adv.advisoryId)"
                :key="adv.advisoryId"
                class="pt-advisory"
                :class="{ 'pt-advisory--exploited': adv.isExploited }"
            >
                <header class="pt-advisory__header">
                    <div class="pt-advisory__headline">
                        <a
                            :href="adv.advisoryUrl"
                            target="_blank"
                            rel="noopener noreferrer"
                            class="rh-advisory__id"
                        >{{ adv.advisoryId }}</a>
                        <VChip
                            size="x-small"
                            variant="tonal"
                            :color="adv.kind === 'vmsa' ? 'primary' : adv.kind === 'bitnami' ? 'secondary' : 'amber-darken-2'"
                            class="bc-kind-chip"
                        >
                            {{ kindLabel(adv.kind) }}
                        </VChip>
                        <span
                            v-if="orderStrategy === 'vulnetix' && matchedRuleLabel(adv.risk)"
                            class="pt-why"
                            title="The Vulnesis strategy rule that placed this advisory"
                        >{{ matchedRuleLabel(adv.risk) }}</span>
                        <VChip
                            v-if="adv.severity"
                            :color="severityColor(adv.severity)"
                            size="small"
                            variant="tonal"
                        >
                            {{ adv.severity }}
                        </VChip>
                        <VChip
                            v-if="adv.isExploited"
                            color="error"
                            size="small"
                            variant="flat"
                            prepend-icon="mdi-alert"
                        >
                            Exploited
                        </VChip>
                        <VChip
                            v-if="adv.datePublished"
                            size="small"
                            variant="outlined"
                        >
                            {{ formatDate(adv.datePublished) }}
                        </VChip>
                        <VChip
                            v-if="adv.dateUpdated && adv.dateUpdated !== adv.datePublished"
                            size="small"
                            variant="outlined"
                            color="primary"
                        >
                            updated {{ formatDate(adv.dateUpdated) }}
                        </VChip>
                    </div>
                    <div
                        v-if="adv.title"
                        class="rh-advisory__title"
                    >
                        {{ adv.title }}
                    </div>
                </header>

                <div
                    v-if="adv.cveAliases.length"
                    class="rh-advisory__cves"
                >
                    <span class="rh-advisory__cves-label">CVEs:</span>
                    <CveLookup
                        v-for="cveId in cves.cut(adv.advisoryId, adv.cveAliases)"
                        :key="`${adv.advisoryId}-${cveId}`"
                        :cve="cveId"
                    />
                    <VBtn
                        v-if="cves.hidden(adv.advisoryId, adv.cveAliases)"
                        size="small"
                        variant="text"
                        @click="cves.showAll(adv.advisoryId)"
                    >
                        Show all {{ adv.cveAliases.length }} CVEs
                    </VBtn>
                </div>

                <div
                    v-if="adv.isExploited && shPackages(adv).length"
                    style="display:flex;align-items:center;flex-wrap:wrap;gap:.4rem;margin:.35rem 0 .5rem"
                >
                    <span style="font-size:.78rem;font-weight:600;color:var(--vx-fg-muted)">Safe Harbour:</span>
                    <SafeHarbourBadge
                        v-for="p in products.cut(`sh-${adv.advisoryId}`, shPackages(adv))"
                        :key="`${adv.advisoryId}-sh-${p.ecosystem}-${p.name}`"
                        :package-name="p.name"
                        :ecosystem="p.ecosystem"
                    />
                    <VBtn
                        v-if="products.hidden(`sh-${adv.advisoryId}`, shPackages(adv))"
                        size="small"
                        variant="text"
                        @click="products.showAll(`sh-${adv.advisoryId}`)"
                    >
                        Show all {{ shPackages(adv).length }}
                    </VBtn>
                </div>

                <div
                    v-if="adv.products.length"
                    class="pt-family"
                >
                    <h4 class="pt-family__name">
                        Affected products
                    </h4>
                    <table class="pt-family__table">
                        <thead>
                            <tr>
                                <th>Product</th>
                                <th>Status</th>
                                <th>Vendor</th>
                                <th>Package</th>
                                <th>Ecosystem</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr
                                v-for="(prod, i) in products.cut(adv.advisoryId, adv.products)"
                                :key="`${adv.advisoryId}-${i}-${prod.productName}`"
                            >
                                <td>{{ prod.productName }}</td>
                                <td>
                                    <VChip
                                        size="x-small"
                                        variant="tonal"
                                    >
                                        {{ prod.status }}
                                    </VChip>
                                </td>
                                <td>{{ prod.vendor || '—' }}</td>
                                <td class="pt-mono">
                                    {{ prod.packageName || '—' }}
                                </td>
                                <td class="pt-mono">
                                    {{ prod.ecosystem || '—' }}
                                </td>
                            </tr>
                        </tbody>
                    </table>
                    <VBtn
                        v-if="products.hidden(adv.advisoryId, adv.products)"
                        size="small"
                        variant="text"
                        class="mt-2"
                        @click="products.showAll(adv.advisoryId)"
                    >
                        Show all {{ adv.products.length }} products
                    </VBtn>
                </div>

                <footer class="pt-advisory__downloads">
                    <VBtn
                        v-if="adv.csafUrl"
                        :href="adv.csafUrl"
                        size="small"
                        variant="outlined"
                        prepend-icon="mdi-file-document-outline"
                        rel="noopener"
                        download
                    >
                        CSAF
                    </VBtn>
                    <VBtn
                        v-if="adv.vexUrl"
                        :href="adv.vexUrl"
                        size="small"
                        variant="outlined"
                        prepend-icon="mdi-shield-check-outline"
                        rel="noopener"
                        download
                    >
                        VEX
                    </VBtn>
                    <VBtn
                        :href="adv.advisoryUrl"
                        size="small"
                        variant="text"
                        append-icon="mdi-open-in-new"
                        target="_blank"
                        rel="noopener noreferrer"
                    >
                        Upstream advisory
                    </VBtn>
                </footer>
            </article>
        </div>

        <ArchiveShowMore
            :next="next"
            :left="left"
            :total="detail.advisories.length"
            @more="more"
        />
    </div>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;

.broadcom-archive-detail {
    display: flex;
    flex-direction: column;
    gap: 2.5rem;
}


.pt-release-strip {
    display: grid;
    grid-template-columns: 1fr 1px 1fr 1px 1fr;
    align-items: stretch;
    gap: 0;
    padding: 1.1rem 0 1.75rem;
    margin-bottom: 1.5rem;
    border-bottom: 1px solid color-mix(in srgb, var(--vx-white) 6%, transparent);

    @media (max-width: 720px) {
        grid-template-columns: 1fr;
        gap: 1rem;
    }

    &__col {
        display: flex;
        flex-direction: column;
        gap: .2rem;
        padding: 0 1.5rem;

        @media (max-width: 720px) {
            padding: 0;
        }

        &:first-child {
            padding-left: 0;
        }

        &:last-child {
            padding-right: 0;
        }

        &--status {
            justify-content: flex-start;
        }
    }

    &__divider {
        background: color-mix(in srgb, var(--vx-white) 8%, transparent);

        @media (max-width: 720px) {
            display: none;
        }
    }

    &__label {
        font-family: mk.$mono;
        font-size: 12px;
        letter-spacing: .12em;
        text-transform: uppercase;
        color: color-mix(in srgb, var(--vx-white) 55%, transparent);
        margin-bottom: .55rem;
    }

    &__value-1 {
        font-family: mk.$display;
        font-size: 1.4rem;
        line-height: 1.1;
        color: var(--vx-white);
    }

    &__value-2 {
        font-size: 1.05rem;
        font-weight: 500;
        color: color-mix(in srgb, var(--vx-white) 82%, transparent);
    }
}

.pt-source-mix {
    display: flex;
    flex-direction: column;
    gap: .25rem;

    &__pill {
        display: inline-flex;
        align-items: baseline;
        gap: .4rem;
        font-size: .82rem;
        color: color-mix(in srgb, var(--vx-white) 85%, transparent);
    }

    &__count {
        font-family: mk.$display;
        color: var(--vx-mint);
        color: var(--vx-mint);
        font-size: 1.15rem;
        line-height: 1;
    }
}

.pt-hero {
    position: relative;
    background: var(--vx-ink);
    color: var(--vx-white);
    border-radius: 16px;
    overflow: hidden;
    padding: 3rem 0;

    &__mesh {
        position: absolute;
        inset: 0;
        background:
            radial-gradient(ellipse 80% 60% at 20% 40%, mk.mint(14%) 0%, transparent 60%),
            radial-gradient(ellipse 60% 50% at 80% 60%, mk.mint(8%) 0%, transparent 50%),
            radial-gradient(ellipse 40% 40% at 50% 80%, mk.mint(6%) 0%, transparent 40%);
        pointer-events: none;
    }

    &__content {
        position: relative;
        z-index: 1;
    }

    &__eyebrow {
        display: inline-block;
        font-family: mk.$mono;
        font-size: 12px;
        letter-spacing: .12em;
        text-transform: uppercase;
        color: var(--vx-mint);
        margin-bottom: 1rem;
    }

    &__headline {
        font-family: mk.$display;
        font-size: 52px;

        @media (max-width: mk.$bp-md) { font-size: 42px; }
        @media (max-width: mk.$bp-sm) { font-size: 34px; }
        font-weight: 400;
        line-height: 1.1;
        color: var(--vx-white);
        margin-bottom: 1.25rem;
    }

    &__accent {
        color: var(--vx-mint);
    }

    &__subheadline {
        font-size: 18px;
        color: color-mix(in srgb, var(--vx-white) 72%, transparent);
        line-height: 1.65;
        max-width: 580px;
        margin-bottom: 2rem;

        strong {
            color: var(--vx-white);
            font-weight: 600;
        }
    }

    &__danger {
        color: var(--vx-coral) !important;
    }

    &__actions {
        display: flex;
        gap: .75rem;
        flex-wrap: wrap;
    }

    &__btn-outline {
        color: var(--vx-white) !important;
        border-color: color-mix(in srgb, var(--vx-white) 35%, transparent) !important;
    }
}

.pt-stat-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: .85rem;
}

.pt-stat-card {
    background: color-mix(in srgb, var(--vx-white) 4%, transparent);
    border: 1px solid color-mix(in srgb, var(--vx-white) 8%, transparent);
    border-radius: 14px;
    padding: 1.1rem 1.25rem;
    transition: background .2s ease, border-color .2s ease;

    &:hover {
        background: color-mix(in srgb, var(--vx-white) 6%, transparent);
        border-color: mk.mint(25%);
    }

    &--wide {
        grid-column: 1 / -1;
    }

    &--danger {
        background: color-mix(in srgb, var(--vx-coral) 12%, transparent);
        border-color: color-mix(in srgb, var(--vx-coral) 35%, transparent);

        .pt-stat-card__value {
            color: var(--vx-coral);
        }
    }

    &__value {
        font-family: mk.$display;
        font-size: 2.4rem;
        line-height: 1;
        color: var(--vx-white);
    }

    &__label {
        font-size: .72rem;
        color: color-mix(in srgb, var(--vx-white) 60%, transparent);
        text-transform: uppercase;
        letter-spacing: .08em;
        margin-top: .4rem;
    }
}

.pt-deep-dive {
    &__intro {
        text-align: center;
        max-width: 720px;
        margin: 0 auto 2rem;
    }

    &__eyebrow {
        display: inline-block;
        font-family: mk.$mono;
        font-size: 12px;
        letter-spacing: .12em;
        text-transform: uppercase;
        color: mk.$mint-on-light;
        margin-bottom: .75rem;
    }

    &__headline {
        font-family: mk.$display;
        font-size: 34px;
        font-weight: 400;
        line-height: 1.15;
        color: var(--vx-ink);
        margin-bottom: .75rem;
    }

    &__accent {
        color: mk.$mint-on-light;
    }

    &__sub {
        color: var(--vx-fg-muted);
        font-size: 1rem;
        line-height: 1.6;
    }
}

.pt-card {
    background: var(--vx-white);
    border: 1px solid mk.$hair-soft;
    border-radius: 16px;
    padding: 1.75rem;
    box-shadow: none;
}

.pt-severity {
    &__bar {
        display: flex;
        height: 28px;
        border-radius: 999px;
        overflow: hidden;
        background: var(--vx-ink-05);
        margin-bottom: 1.5rem;
    }

    &__segment {
        display: flex;
        align-items: center;
        justify-content: center;
        min-width: 0;
        transition: filter .2s ease;

        &:hover {
            filter: brightness(1.08);
        }
    }

    &__segment-label {
        font-size: .72rem;
        font-weight: 700;
        color: var(--vx-ink);
        letter-spacing: .04em;
        white-space: nowrap;
        padding: 0 .5rem;
    }

    &__rows {
        list-style: none;
        padding: 0;
        margin: 0;
        display: flex;
        flex-direction: column;
        gap: .65rem;
    }

    &__row {
        display: grid;
        grid-template-columns: 14px 110px 1fr 56px 52px;
        align-items: center;
        gap: .75rem;
        font-size: .9rem;

        @media (max-width: 600px) {
            grid-template-columns: 14px 90px 1fr 44px;

            .pt-severity__percent {
                display: none;
            }
        }
    }

    &__swatch {
        width: 14px;
        height: 14px;
        border-radius: 6px;
    }

    &__label {
        font-weight: 600;
        color: var(--vx-ink);
    }

    &__track {
        position: relative;
        height: 8px;
        background: var(--vx-ink-05);
        border-radius: 999px;
        overflow: hidden;
    }

    &__fill {
        position: absolute;
        inset: 0 auto 0 0;
        border-radius: 999px;
        transition: width .4s cubic-bezier(.2, .8, .2, 1);
    }

    &__count {
        font-family: mk.$display;
        font-size: 1.4rem;
        line-height: 1;
        color: var(--vx-ink);
        text-align: right;
    }

    &__percent {
        font-size: .82rem;
        color: var(--vx-fg-muted);
        text-align: right;
    }
}

.pt-exploited {
    background: color-mix(in srgb, var(--vx-coral) 8%, var(--vx-white));
    border: 1px solid var(--vx-coral-30);
    border-radius: 14px;
    padding: 1.25rem 1.5rem;

    &__sub {
        margin: .35rem 0 0;
        font-size: .9rem;
        color: var(--vx-fg-muted);
        line-height: 1.55;
    }

    &__chips {
        display: flex;
        gap: .5rem;
        flex-wrap: wrap;
        margin-top: .75rem;
    }
}

.pt-section-title {
    display: flex;
    align-items: center;
    gap: .5rem;
    font-size: 1rem;
    font-weight: 600;
    margin: 0;
}

.pt-advisories {
    display: flex;
    flex-direction: column;
    gap: 1.25rem;
}

// The rule that placed this advisory under the Vulnesis lens, so the order is
// legible rather than mysterious. Only rendered while that lens is active.
.pt-why {
    padding: 2px 8px;
    border: 1px solid mk.mint(35%);
    border-radius: 999px;
    background: mk.mint(8%);
    color: mk.$mint-on-light;
    font-size: .68rem;
    font-weight: 700;
    letter-spacing: .04em;
    text-transform: uppercase;
    white-space: nowrap;
}

.pt-advisory {
    border: 1px solid mk.$hair-soft;
    border-radius: 14px;
    padding: 1.5rem;
    background: var(--vx-white);

    &--exploited {
        border-color: var(--vx-coral-30);
    }

    &__header {
        display: flex;
        flex-direction: column;
        gap: .35rem;
        margin-bottom: 1rem;
    }

    &__headline {
        display: flex;
        flex-wrap: wrap;
        gap: .5rem;
        align-items: center;
    }

    &__downloads {
        display: flex;
        gap: .5rem;
        flex-wrap: wrap;
        margin-top: 1rem;
    }
}

.bc-kind-chip {
    font-weight: 600;
    letter-spacing: .03em;
}

.rh-advisory__id {
    font-family: mk.$mono;
    font-size: 1.05rem;
    font-weight: 600;
    color: var(--vx-ink);
    text-decoration: none;
    border-bottom: 1px dashed mk.ink(30%);
    padding-bottom: 1px;

    &:hover {
        color: mk.$mint-on-light;
        border-bottom-color: mk.$mint-on-light;
    }
}

.rh-advisory__title {
    color: var(--vx-fg-muted);
    font-size: .92rem;
    line-height: 1.45;
}

.rh-advisory__cves {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: .4rem;
    margin: 0 0 1rem;
    padding: .75rem 0;
    border-top: 1px solid mk.$hair-soft;
    border-bottom: 1px solid mk.$hair-soft;

    &-label {
        font-size: .72rem;
        font-weight: 700;
        letter-spacing: .08em;
        text-transform: uppercase;
        color: var(--vx-fg-muted);
        margin-right: .25rem;
    }
}

.pt-family {
    margin-top: 1rem;
    overflow-x: auto;

    &__name {
        font-size: .9rem;
        font-weight: 600;
        margin-bottom: .5rem;
        color: var(--vx-ink);
    }

    &__table {
        width: 100%;
        border-collapse: collapse;
        font-size: .85rem;

        th {
            text-align: left;
            padding: .4rem .6rem;
            background: var(--vx-cream);
            font-size: .72rem;
            font-weight: 700;
            text-transform: uppercase;
            letter-spacing: .06em;
            color: var(--vx-fg-muted);
            border-bottom: 1px solid mk.$hair-soft;
        }

        td {
            padding: .5rem .6rem;
            border-bottom: 1px solid mk.$hair-soft;
            vertical-align: top;
        }

        // Image digests have no spaces, so names must break or the page scrolls sideways.
        td:first-child,
        td.pt-mono {
            min-width: 11rem;
            overflow-wrap: anywhere;
        }
    }
}

.pt-mono {
    font-family: mk.$mono;
    font-size: .82rem;
}

.pt-eol {
    &__card {
        padding-top: 1.25rem;
    }

    &__heading {
        font-family: mk.$display;
        font-size: 1.3rem;
        font-weight: 400;
        color: var(--vx-ink);
        margin: 0 0 .85rem;
    }

    &__list {
        list-style: none;
        padding: 0;
        margin: 0;
    }

    &__row {
        display: grid;
        grid-template-columns: 32px minmax(180px, 1.4fr) auto auto auto auto auto;
        gap: .75rem;
        align-items: center;
        padding: .65rem 0;
        border-bottom: 1px solid mk.$hair-soft;
        font-size: .9rem;

        &:last-child {
            border-bottom: none;
        }

        @media (max-width: 720px) {
            grid-template-columns: 28px 1fr auto;
            row-gap: .35rem;

            .pt-eol__date,
            .pt-eol__when,
            .pt-eol__lts,
            .pt-eol__source {
                grid-column: 2 / -1;
            }
        }
    }

    &__icon {
        width: 24px;
        height: 24px;
        border-radius: 6px;
        object-fit: contain;
        background: var(--vx-cream);
    }

    &__icon-fallback {
        color: mk.ink(45%);
    }

    &__label {
        display: flex;
        flex-direction: column;
        min-width: 0;
        gap: .15rem;
    }

    &__release {
        display: inline-flex;
        align-items: baseline;
        gap: .45rem;
        min-width: 0;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
    }

    &__product {
        font-weight: 600;
        color: var(--vx-ink);
    }

    &__release-version {
        font-weight: 400;
        color: var(--vx-fg-muted);
        font-family: mk.$mono;
        font-size: .85rem;
    }

    &__latest,
    &__product-hint {
        font-size: .76rem;
        color: var(--vx-fg-muted);
    }

    &__type {
        font-size: .68rem;
        font-weight: 700;
        letter-spacing: .08em;
        text-transform: uppercase;
        padding: 3px 7px;
        border-radius: 6px;
        white-space: nowrap;

        &--eol,
        &--eoes {
            color: var(--vx-coral);
            background: color-mix(in srgb, var(--vx-coral) 10%, transparent);
        }

        &--eoas {
            color: color-mix(in srgb, var(--vx-sand-amber) 50%, var(--vx-ink));
            background: color-mix(in srgb, var(--vx-sand-amber) 12%, transparent);
        }

        &--discontinued {
            color: var(--vx-fg-muted);
            background: mk.ink(14%);
        }
    }

    &__date {
        font-size: .8rem;
        color: var(--vx-ink);
        white-space: nowrap;
    }

    &__when {
        font-size: .82rem;
        color: var(--vx-fg-muted);
        white-space: nowrap;

        &--urgent {
            color: var(--vx-coral);
            font-weight: 700;
        }

        &--soon {
            color: color-mix(in srgb, var(--vx-sand-amber) 50%, var(--vx-ink));
            font-weight: 600;
        }
    }

    &__source {
        display: inline-flex;
        align-items: center;
        gap: .25rem;
        font-size: .78rem;
        color: mk.$mint-on-light;
        text-decoration: none;
        white-space: nowrap;

        &:hover {
            text-decoration: underline;
        }
    }

    &__empty {
        color: var(--vx-fg-muted);
        font-size: .9rem;
        margin: .25rem 0 0;
    }

    &__other {
        margin-top: 1rem;
        box-shadow: none !important;
    }

    &__other-title {
        font-weight: 600;
        color: var(--vx-ink);
    }

    &__other-count {
        display: inline-block;
        margin-left: .5rem;
        padding: 1px 7px;
        font-size: .72rem;
        font-weight: 700;
        background: var(--vx-ink-05);
        border-radius: 999px;
        color: var(--vx-fg-muted);
    }
}
</style>
