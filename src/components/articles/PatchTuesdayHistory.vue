<script setup lang="ts">
import MkInk from '@/components/marketing/mk-ink.vue'
import { severityVar } from '@shared/marketing-chart-palette'
import CveLookup from '@/components/CveLookup.vue'
import ArchiveShowMore from '@/components/articles/ArchiveShowMore.vue'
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

export interface AffectedVersion {
    versionString?: string | null
    fixedBuild?: string | null
    kbArticleId?: string | null
    kbArticleUrl?: string | null
    downloadUrl?: string | null
    remediationCategory?: string | null
    remediationDetails?: string | null
}

export interface AffectedProduct {
    productName: string
    status: string
    csafProductId: string
    versions: AffectedVersion[]
}

export interface ProductFamily {
    familyName: string
    products: AffectedProduct[]
}

export interface Advisory {
    cveId: string
    trackingId: string
    advisoryUrl: string
    severity?: string | null
    exploitabilityIndex?: string | null
    isExploited: boolean
    currentReleaseDate: number
    initialReleaseDate?: number
    revisionVersion?: string | null
    csafSha256?: string | null
    csafUrl?: string | null
    vexUrl?: string | null
    risk?: AdvisoryRisk
    productFamilies: ProductFamily[]
}

export type PatchTuesdayStatus = 'Upcoming' | 'Published'

export interface PatchTuesdayDetail {
    id: string
    releaseDate: number
    dateSlug: string
    title: string
    cveCount: number
    exploitedCount: number
    kbCount?: number
    patchedCount?: number
    noPatchCount?: number
    manifestUrl: string | null
    status: PatchTuesdayStatus
    isPreparation: boolean
    advisories: Advisory[]
}

const props = defineProps<{
    detail: PatchTuesdayDetail
}>()

const exploitedAdvisories = computed(
    () => props.detail.advisories.filter(a => a.isExploited),
)

// ─── Ordering ──────────────────────────────────────────────────────────────
// MSRC ships one advisory per CVE and rates them Critical / Important /
// Moderate / Low, so all four lenses have something to work with. The default
// is the Vulnesis strategy; switching is a re-sort of data already loaded.
const orderStrategy = ref<OrderingStrategy>(DEFAULT_ORDERING_STRATEGY)

const orderAccessor = (a: Advisory): OrderableAdvisory => ({
    risk: a.risk,
    severity: a.severity,
    date: a.currentReleaseDate,
    id: a.cveId,
})

const orderedAdvisories = computed(
    () => orderAdvisories(props.detail.advisories, orderAccessor, orderStrategy.value),
)

const { shown: shownAdvisories, left, next, more, products, cves } = useSteppedAdvisories(
    orderedAdvisories, a => a.cveId, () => [orderStrategy.value, props.detail.dateSlug],
)

function severityColor(sev: string | null | undefined): string {
    if (!sev) return 'grey'
    const s = sev.toLowerCase()
    if (s.includes('critical')) return 'error'
    if (s.includes('important') || s.includes('high')) return 'warning'
    if (s.includes('moderate') || s.includes('medium')) return 'amber-darken-2'

    return 'primary'
}

function normaliseSeverity(sev: string | null | undefined): string {
    if (!sev) return 'Unrated'
    const s = sev.toLowerCase()
    if (s.includes('critical')) return 'Critical'
    if (s.includes('important') || s.includes('high')) return 'Important'
    if (s.includes('moderate') || s.includes('medium')) return 'Moderate'
    if (s.includes('low')) return 'Low'

    return 'Unrated'
}

const SEVERITY_ORDER = ['Critical', 'Important', 'Moderate', 'Low', 'Unrated']

const SEVERITY_COLORS: Record<string, string> = {
    Critical: severityVar(`critical`),
    Important: severityVar(`high`),
    Moderate: severityVar(`medium`),
    Low: severityVar(`low`),
    Unrated: severityVar(`none`),
}

interface SeveritySegment {
    label: string
    count: number
    color: string
    percent: number
}

const severitySegments = computed<SeveritySegment[]>(() => {
    const counts: Record<string, number> = {}
    for (const adv of props.detail.advisories) {
        const k = normaliseSeverity(adv.severity)

        counts[k] = (counts[k] ?? 0) + 1
    }
    const total = props.detail.advisories.length || 1

    return SEVERITY_ORDER
        .filter(l => counts[l])
        .map(l => ({
            label: l,
            count: counts[l],
            color: SEVERITY_COLORS[l],
            percent: (counts[l] / total) * 100,
        }))
})

// Does this advisory actually ship a patch?
//
// MSRC is the only archive in the estate that publishes a per-CVE remediation
// signal, so this is the one place the question can be answered honestly (the
// generic CVEAffectedVersion fix predicate returns nothing for OS-vendor CVEs,
// and Safe Harbour is a version ranker, not a fix-existence oracle). Everything
// needed is already in the detail payload, no extra API call, and it works for
// Community tokens.
//
// A CVE with no vendor_fix / fixed build / KB article anywhere in its product
// tree is one Microsoft disclosed without a patch.
function advisoryHasFix(adv: Advisory): boolean {
    for (const fam of adv.productFamilies) {
        for (const prod of fam.products) {
            for (const v of prod.versions) {
                if (v.remediationCategory === 'vendor_fix' || v.fixedBuild || v.kbArticleId) {
                    return true
                }
            }
        }
    }

    return false
}

const kbArticleCount = computed(() => {
    const set = new Set<string>()
    for (const adv of props.detail.advisories) {
        for (const fam of adv.productFamilies) {
            for (const prod of fam.products) {
                for (const v of prod.versions) {
                    if (v.kbArticleId) set.add(v.kbArticleId)
                }
            }
        }
    }

    return set.size
})

const criticalCount = computed(
    () => severitySegments.value.find(s => s.label === 'Critical')?.count ?? 0,
)

const importantCount = computed(
    () => severitySegments.value.find(s => s.label === 'Important')?.count ?? 0,
)

const maxSeverityCount = computed(
    () => Math.max(1, ...severitySegments.value.map(s => s.count)),
)

const formattedReleaseDate = computed(() => {
    const d = new Date(props.detail.releaseDate)
    if (Number.isNaN(d.getTime())) return props.detail.dateSlug

    return d.toLocaleDateString('en-US', {
        month: 'long',
        day: 'numeric',
        year: 'numeric',
        timeZone: 'UTC',
    })
})

const releaseWeekday = computed(() => {
    const d = new Date(props.detail.releaseDate)
    if (Number.isNaN(d.getTime())) return ''

    return d.toLocaleDateString('en-US', { weekday: 'long', timeZone: 'UTC' })
})

const isPreparation = computed(() => props.detail.isPreparation === true)
const statusLabel = computed(() => props.detail.status ?? (isPreparation.value ? 'Upcoming' : 'Published'))

// Canonical MSRC release window: surfaced on every detail view per spec.
const RELEASE_TIME_ROWS: { time: string, tz: string }[] = [
    { time: '10:00 AM', tz: 'PST' },
    { time: '01:00 PM', tz: 'EST' },
    { time: '06:00 PM', tz: 'UTC' },
]

// ─── EOL Calendar ──────────────────────────────────────────────────────────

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
const eolMicrosoft = ref<EolCalendarEntry[]>([])
const eolOther = ref<EolCalendarEntry[]>([])

const monthKey = computed<string>(() => {
    const d = new Date(props.detail.releaseDate)
    if (Number.isNaN(d.getTime())) return props.detail.dateSlug.slice(0, 7)
    const y = d.getUTCFullYear()
    const m = String(d.getUTCMonth() + 1).padStart(2, '0')

    return `${y}-${m}`
})

const monthLabel = computed(() => {
    const d = new Date(`${monthKey.value}-01T00:00:00Z`)
    if (Number.isNaN(d.getTime())) return monthKey.value

    return d.toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' })
})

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

        eolMicrosoft.value = Array.isArray(data.microsoft) ? data.microsoft : []
        eolOther.value = Array.isArray(data.other) ? data.other : []
    }
    catch {
        eolMicrosoft.value = []
        eolOther.value = []
    }
}

watch(monthKey, m => { if (m) void fetchEolCalendar(m) }, { immediate: true })

const eolSectionVisible = computed(
    () => eolMicrosoft.value.length > 0 || eolOther.value.length > 0,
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
</script>

<template>
    <div
        class="patch-tuesday-detail"
        :class="{ 'patch-tuesday-detail--preparation': isPreparation }"
    >
        <MkInk
            tag="section"
            class="pt-hero"
            :class="{ 'pt-hero--preparation': isPreparation }"
        >
            <div class="pt-hero__mesh" />
            <VContainer class="pt-hero__content">
                <div
                    v-if="isPreparation"
                    class="pt-prep-eyebrow"
                >
                    <span class="pt-prep-eyebrow__dot" />
                    <span>Preparation</span>
                    <span class="pt-prep-eyebrow__sep">·</span>
                    <span>Analysis of MSRC CSAF advisories published since the previous Patch Tuesday</span>
                    <span class="pt-prep-eyebrow__rule" />
                </div>

                <header class="pt-release-strip">
                    <div class="pt-release-strip__col">
                        <span class="pt-release-strip__label">Release Date</span>
                        <span class="pt-release-strip__value-1">{{ releaseWeekday }}</span>
                        <span class="pt-release-strip__value-2">{{ formattedReleaseDate }}</span>
                    </div>
                    <div class="pt-release-strip__divider" />
                    <div class="pt-release-strip__col">
                        <span class="pt-release-strip__label">Release Time</span>
                        <span
                            v-for="row in RELEASE_TIME_ROWS"
                            :key="row.tz"
                            class="pt-release-strip__time"
                        >
                            <span class="pt-release-strip__time-clock">{{ row.time }}</span>
                            <span class="pt-release-strip__time-tz">{{ row.tz }}</span>
                        </span>
                    </div>
                    <div class="pt-release-strip__divider" />
                    <div class="pt-release-strip__col pt-release-strip__col--status">
                        <span class="pt-release-strip__label">Status</span>
                        <span
                            class="pt-status"
                            :class="`pt-status--${statusLabel.toLowerCase()}`"
                        >
                            <span class="pt-status__dot" />
                            <span class="pt-status__label">{{ statusLabel }}</span>
                        </span>
                    </div>
                </header>

                <VRow align="center">
                    <VCol
                        cols="12"
                        lg="7"
                    >
                        <span class="pt-hero__eyebrow">Patch Tuesday · {{ formattedReleaseDate }}</span>
                        <h2 class="pt-hero__headline">
                            {{ detail.title.replace(/Patch Tuesday\s*[—-]\s*/i, '').replace(/\s*\(Preparation\)\s*$/i, '') || detail.title }}
                            <span
                                v-if="isPreparation"
                                class="pt-hero__suffix"
                            >(preparation)</span>
                            <span
                                v-else
                                class="pt-hero__accent"
                            >at a glance</span>
                        </h2>
                        <p
                            v-if="isPreparation"
                            class="pt-hero__subheadline"
                        >
                            Microsoft has not released the {{ detail.title.replace(/\s*\(Preparation\)\s*$/i, '') }} Patch Tuesday bundle yet.
                            The CVEs below are advisories already published by MSRC since the previous bundle,
                            <strong>they may be revised, withdrawn, or grouped differently when the bundle ships</strong>.
                        </p>
                        <p
                            v-else
                            class="pt-hero__subheadline"
                        >
                            Microsoft shipped <strong>{{ detail.cveCount }}</strong> CVE fixes this release.
                            <template v-if="detail.exploitedCount">
                                <strong class="pt-hero__danger">{{ detail.exploitedCount }}</strong>
                                {{ detail.exploitedCount === 1 ? 'is' : 'are' }} already weaponised in the wild.
                            </template>
                            <template v-else>
                                None are known to be exploited in the wild. Yet.
                            </template>
                        </p>
                        <div class="pt-hero__actions">
                            <VBtn
                                v-if="!isPreparation && detail.manifestUrl"
                                :href="detail.manifestUrl"
                                color="primary"
                                variant="flat"
                                size="large"
                                prepend-icon="mdi-download"
                                rel="noopener"
                                download
                            >
                                Download manifest
                            </VBtn>
                            <VBtn
                                href="/resolve/lookup"
                                :variant="isPreparation ? 'flat' : 'outlined'"
                                :color="isPreparation ? 'primary' : undefined"
                                size="large"
                                prepend-icon="mdi-console"
                                :class="isPreparation ? '' : 'pt-hero__btn-outline'"
                            >
                                Look up in the Resolve Platform
                            </VBtn>
                            <a
                                v-if="isPreparation"
                                href="/resolve/lookup"
                                class="pt-hero__textlink"
                            >
                                Subscribe to be notified when {{ detail.title.replace(/\s*\(Preparation\)\s*$/i, '') }} ships →
                            </a>
                        </div>
                    </VCol>
                    <VCol
                        cols="12"
                        lg="5"
                    >
                        <div class="pt-stat-grid">
                            <div class="pt-stat-card">
                                <div class="pt-stat-card__value">
                                    {{ detail.cveCount }}
                                </div>
                                <div class="pt-stat-card__label">
                                    CVEs addressed
                                </div>
                            </div>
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
                                    {{ importantCount }}
                                </div>
                                <div class="pt-stat-card__label">
                                    Important severity
                                </div>
                            </div>
                            <div class="pt-stat-card pt-stat-card--wide">
                                <div class="pt-stat-card__value">
                                    {{ kbArticleCount }}
                                </div>
                                <div class="pt-stat-card__label">
                                    Unique KB articles referenced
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
                    Every CVE in this release, ranked by Microsoft's severity classification.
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
                    Microsoft products reaching end-of-life, end-of-active-support,
                    end-of-extended-security, or discontinuation in {{ monthLabel }}.
                </p>
            </div>

            <div class="pt-card pt-eol__card">
                <h4 class="pt-eol__heading">
                    Microsoft
                </h4>
                <ul
                    v-if="eolMicrosoft.length"
                    class="pt-eol__list"
                >
                    <li
                        v-for="entry in eolMicrosoft"
                        :key="`ms-${entry.product}-${entry.releaseName}-${entry.eolType}`"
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
                    No Microsoft products reach end-of-life in {{ monthLabel }}.
                </p>

                <VExpansionPanels
                    v-if="eolOther.length"
                    variant="accordion"
                    class="pt-eol__other"
                >
                    <VExpansionPanel>
                        <VExpansionPanelTitle>
                            <span class="pt-eol__other-title">
                                Other vendors reaching EOL this month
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
            <div class="pt-exploited__chips">
                <CveLookup
                    v-for="adv in cves.cut('exploited', exploitedAdvisories)"
                    :key="`exp-${adv.cveId}`"
                    :cve="adv.cveId"
                />
                <VBtn
                    v-if="cves.hidden('exploited', exploitedAdvisories)"
                    size="small"
                    variant="text"
                    @click="cves.showAll('exploited')"
                >
                    Show all {{ exploitedAdvisories.length }}
                </VBtn>
            </div>
        </div>

        <VulnPriorityControls
            v-model:strategy="orderStrategy"
            :items="detail.advisories"
            :accessor="orderAccessor"
        />

        <div class="pt-advisories">
            <article
                v-for="adv in shownAdvisories"
                :id="adv.cveId"
                :key="adv.cveId"
                class="pt-advisory"
                :class="{ 'pt-advisory--exploited': adv.isExploited }"
            >
                <header class="pt-advisory__header">
                    <div class="pt-advisory__headline">
                        <CveLookup :cve="adv.cveId" />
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
                            v-if="adv.exploitabilityIndex"
                            size="small"
                            variant="outlined"
                        >
                            {{ adv.exploitabilityIndex }}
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
                            v-if="advisoryHasFix(adv)"
                            color="success"
                            size="small"
                            variant="tonal"
                            prepend-icon="mdi-shield-check"
                            title="Microsoft shipped a vendor fix (KB article / fixed build) for this CVE"
                        >
                            Fix available
                        </VChip>
                        <VChip
                            v-else
                            color="warning"
                            size="small"
                            variant="flat"
                            prepend-icon="mdi-shield-alert-outline"
                            title="No vendor fix, KB article or fixed build is published for this CVE"
                        >
                            No patch
                        </VChip>
                    </div>
                    <div class="pt-advisory__tracking">
                        <code>{{ adv.trackingId }}</code>
                        <span v-if="adv.revisionVersion"> &middot; revision {{ adv.revisionVersion }}</span>
                    </div>
                </header>

                <div
                    v-for="family in adv.productFamilies"
                    :key="`${adv.cveId}-${family.familyName}`"
                    class="pt-family"
                >
                    <h4 class="pt-family__name">
                        {{ family.familyName }}
                    </h4>
                    <table class="pt-family__table">
                        <thead>
                            <tr>
                                <th>Product</th>
                                <th>Status</th>
                                <th>Fixed in</th>
                                <th>KB</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr
                                v-for="prod in products.cut(`${adv.cveId}-${family.familyName}`, family.products)"
                                :key="prod.csafProductId"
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
                                <td class="pt-mono">
                                    {{
                                        prod.versions[0]?.fixedBuild
                                            ?? prod.versions[0]?.versionString
                                            ?? '—'
                                    }}
                                </td>
                                <td>
                                    <a
                                        v-if="prod.versions[0]?.kbArticleUrl"
                                        :href="prod.versions[0].kbArticleUrl"
                                        target="_blank"
                                        rel="noopener noreferrer"
                                    >{{ prod.versions[0]?.kbArticleId ?? 'KB' }}</a>
                                    <span v-else-if="prod.versions[0]?.kbArticleId">{{ prod.versions[0].kbArticleId }}</span>
                                    <span v-else>—</span>
                                </td>
                            </tr>
                        </tbody>
                    </table>
                    <VBtn
                        v-if="products.hidden(`${adv.cveId}-${family.familyName}`, family.products)"
                        size="small"
                        variant="text"
                        class="mt-2"
                        @click="products.showAll(`${adv.cveId}-${family.familyName}`)"
                    >
                        Show all {{ family.products.length }} products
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
                        MSRC advisory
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

.patch-tuesday-detail {
    display: flex;
    flex-direction: column;
    gap: 2.5rem;
}


@keyframes pt-status-pulse {
    0%, 100% { box-shadow: 0 0 0 0 color-mix(in srgb, var(--vx-sand-amber) 55%, transparent); }
    50%      { box-shadow: 0 0 0 7px color-mix(in srgb, var(--vx-sand-amber) 0%, transparent); }
}

.pt-hero--preparation {
    background: var(--vx-ink) !important;

    .pt-hero__mesh {
        background:
            radial-gradient(ellipse 80% 60% at 20% 40%, color-mix(in srgb, var(--vx-sand-amber) 14%, transparent) 0%, transparent 60%),
            radial-gradient(ellipse 60% 50% at 80% 60%, color-mix(in srgb, var(--vx-sand-amber) 8%, transparent) 0%, transparent 50%),
            radial-gradient(ellipse 40% 40% at 50% 80%, color-mix(in srgb, var(--vx-sand-amber) 6%, transparent) 0%, transparent 40%) !important;
    }

    .pt-hero__eyebrow,
    .pt-hero__accent {
        color: var(--vx-sand);
    }

    .pt-stat-card:hover {
        border-color: color-mix(in srgb, var(--vx-sand-amber) 35%, transparent);
    }
}

.pt-prep-eyebrow {
    display: flex;
    align-items: center;
    gap: .55rem;
    font-family: mk.$mono;
    font-size: .68rem;
    letter-spacing: .14em;
    text-transform: uppercase;
    color: var(--vx-sand);
    margin-bottom: 1.5rem;
    line-height: 1.4;
    flex-wrap: wrap;

    &__dot {
        width: 7px;
        height: 7px;
        border-radius: 50%;
        background: var(--vx-sand);
        flex-shrink: 0;
        animation: pt-status-pulse 2.4s ease-in-out infinite;
    }

    &__sep {
        opacity: .55;
    }

    &__rule {
        flex: 1;
        min-width: 40px;
        height: 1px;
        background: linear-gradient(to right, color-mix(in srgb, var(--vx-sand-amber) 35%, transparent), transparent);
    }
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

    &__time {
        display: flex;
        align-items: baseline;
        gap: .6rem;
        font-size: 1.02rem;
        font-weight: 500;
        color: var(--vx-white);
        line-height: 1.35;
    }

    &__time-clock {
        font-variant-numeric: tabular-nums;
        font-family: mk.$mono;
    }

    &__time-tz {
        font-size: .72rem;
        letter-spacing: .08em;
        color: color-mix(in srgb, var(--vx-white) 55%, transparent);
    }
}

.pt-status {
    display: inline-flex;
    align-items: center;
    gap: .55rem;
    font-size: 1.02rem;
    font-weight: 600;

    &__dot {
        width: 10px;
        height: 10px;
        border-radius: 50%;
        flex-shrink: 0;
    }

    &--upcoming {
        color: var(--vx-sand);

        .pt-status__dot {
            background: var(--vx-sand);
            animation: pt-status-pulse 2.4s ease-in-out infinite;
        }
    }

    &--published {
        color: var(--vx-mint);

        .pt-status__dot {
            background: var(--vx-mint);
        }
    }
}

.pt-hero__suffix {
    color: color-mix(in srgb, var(--vx-white) 55%, transparent);
    font-weight: 300;
    font-style: italic;
    margin-left: .35rem;
}

.pt-hero__textlink {
    align-self: center;
    color: var(--vx-sand) !important;
    font-size: .92rem;
    text-decoration: none;
    border-bottom: 1px solid transparent;
    padding-bottom: 2px;
    transition: border-color .2s ease;

    &:hover {
        border-bottom-color: var(--vx-sand);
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
        max-width: 540px;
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

    &__tracking {
        color: var(--vx-fg-muted);
        font-size: .82rem;

        code {
            background: var(--vx-ink-05);
            padding: .05em .4em;
            border-radius: 6px;
        }
    }

    &__downloads {
        display: flex;
        gap: .5rem;
        flex-wrap: wrap;
        margin-top: 1rem;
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
