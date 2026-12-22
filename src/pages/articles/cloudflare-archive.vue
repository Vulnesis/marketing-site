<script setup lang="ts">
import type { CloudflareArchiveDetail } from '@/components/articles/CloudflareMonthlyHistory.vue'
import CloudflareMonthlyHistory from '@/components/articles/CloudflareMonthlyHistory.vue'
import CloudflareMonthlyHistoryChart from '@/components/articles/CloudflareMonthlyHistoryChart.vue'
import MkCta from '@/components/marketing/mk-cta.vue'
import MkHero from '@/components/marketing/mk-hero.vue'
import SeoPageLayout from '@/components/SeoPageLayout.vue'
import { useVdbConsoleStore } from '@/stores/vdb-console'
import { useGA4 } from '@shared/ga4-client'
import { useIntersectionObserver } from '@vueuse/core'
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'

const ga4 = useGA4()
const route = useRoute()
const router = useRouter()
const vdbStore = useVdbConsoleStore()

interface CloudflareArchiveSummary {
    month: string
    title: string
    advisoryCount: number
    cveCount: number
    exploitedCount: number
    sourceBreakdown: Record<string, number>
    latestDate: number
}

const summaries = ref<CloudflareArchiveSummary[]>([])
const listLoading = ref(true)
const listErrored = ref(false)

const detailCache = new Map<string, CloudflareArchiveDetail>()
const activeDetail = ref<CloudflareArchiveDetail | null>(null)
const detailLoading = ref(false)
const detailErrored = ref(false)

const searchQuery = ref('')

const activeMonth = computed<string | null>(() => {
    const m = route.params.month

    return typeof m === 'string' && m.length ? m : null
})

const filteredSummaries = computed<CloudflareArchiveSummary[]>(() => {
    const q = searchQuery.value.trim().toLowerCase()
    if (!q) return summaries.value

    return summaries.value.filter(s =>
        s.title.toLowerCase().includes(q) || s.month.includes(q),
    )
})

const activeIndex = computed<number>(() => {
    if (!activeMonth.value) return -1

    return summaries.value.findIndex(s => s.month === activeMonth.value)
})

const previousSummary = computed<CloudflareArchiveSummary | null>(() => {
    const i = activeIndex.value

    return i >= 0 && i + 1 < summaries.value.length ? summaries.value[i + 1] : null
})

const nextSummary = computed<CloudflareArchiveSummary | null>(() => {
    const i = activeIndex.value

    return i > 0 ? summaries.value[i - 1] : null
})

async function ensureToken(): Promise<boolean> {
    if (vdbStore.token) return true
    const ok = await vdbStore.fetchToken()

    return ok && !!vdbStore.token
}

async function fetchList(): Promise<void> {
    listLoading.value = true
    listErrored.value = false
    if (!(await ensureToken())) {
        listLoading.value = false
        listErrored.value = true

        return
    }
    try {
        const resp = await fetch('/api/vdb/v1/cloudflare/archives', {
            headers: { Authorization: `Bearer ${vdbStore.token}` },
        })

        if (!resp.ok) {
            listErrored.value = true

            return
        }
        const data = await resp.json() as { archives: CloudflareArchiveSummary[] }
        const list = Array.isArray(data.archives) ? data.archives : []

        summaries.value = [...list].sort((a, b) => b.month.localeCompare(a.month))
    }
    catch {
        listErrored.value = true
    }
    finally {
        listLoading.value = false
    }
}

async function fetchDetail(month: string): Promise<void> {
    const cached = detailCache.get(month)
    if (cached) {
        activeDetail.value = cached

        return
    }
    detailLoading.value = true
    detailErrored.value = false
    if (!(await ensureToken())) {
        detailLoading.value = false
        detailErrored.value = true

        return
    }
    try {
        const resp = await fetch(`/api/vdb/v1/cloudflare/archive/${encodeURIComponent(month)}`, {
            headers: { Authorization: `Bearer ${vdbStore.token}` },
        })

        if (!resp.ok) {
            detailErrored.value = true
            activeDetail.value = null

            return
        }
        const detail = await resp.json() as CloudflareArchiveDetail

        detailCache.set(month, detail)
        activeDetail.value = detail
    }
    catch {
        detailErrored.value = true
        activeDetail.value = null
    }
    finally {
        detailLoading.value = false
    }
}

function goToMonth(month: string): void {
    router.push(`/articles/cloudflare-archive/${month}`)
}

watch(activeMonth, async month => {
    if (!month) {
        activeDetail.value = null

        return
    }
    await fetchDetail(month)
}, { immediate: false })

onMounted(async () => {
    ga4.trackPageView(window.location.pathname)
    await fetchList()

    if (activeMonth.value) {
        await fetchDetail(activeMonth.value)
    }
    else if (summaries.value.length) {
        router.replace(`/articles/cloudflare-archive/${summaries.value[0].month}`)
    }
})

const navRef = ref<HTMLElement>()
const chartRef = ref<HTMLElement>()
const detailRef = ref<HTMLElement>()
const navVisible = ref(false)
const chartVisible = ref(false)
const detailVisible = ref(false)

useIntersectionObserver(navRef, ([{ isIntersecting }]) => { navVisible.value = isIntersecting })
useIntersectionObserver(chartRef, ([{ isIntersecting }]) => { chartVisible.value = isIntersecting })
useIntersectionObserver(detailRef, ([{ isIntersecting }]) => { detailVisible.value = isIntersecting })
</script>

<template>
    <SeoPageLayout
        vdb-data
        title="Cloudflare security advisory archive"
        description="Every Cloudflare security advisory: CNA GHSA entries from the cloudflare/advisories repo, blog disclosures from blog.cloudflare.com/tag/cve, and changelog notices from developers.cloudflare.com/changelog, covering Workers, Pages, R2, D1, Access, Tunnel, WAF, DNS, Magic Transit, and the rest of the portfolio. Month by month, enriched with live KEV / EPSS / PoC maturity from the Vulnesis VDB."
        keywords="Cloudflare, Cloudflare CNA, cloudflare/advisories, GHSA, Cloudflare Workers, Cloudflare Pages, Cloudflare R2, Cloudflare D1, Cloudflare Access, Cloudflare Tunnel, cloudflared, WARP, Wrangler, Miniflare, Magic Transit, Magic WAN, Cloudflare WAF, Cloudflare DNS, CVE, vulnerability advisories"
    >
        <MkHero eyebrow="Cloudflare">
            <template #title>
                Cloudflare monthly archive
            </template>
            <template #lede>
                <p class="mk-hero__lede">
                    A complete history of Cloudflare-ecosystem security advisories
                    from the three Cloudflare CNA feeds: <strong>GHSA entries</strong>
                    in <code>cloudflare/advisories</code>, <strong>blog
                        disclosures</strong> from <code>blog.cloudflare.com/tag/cve</code>,
                    and <strong>changelog notices</strong> from
                    <code>developers.cloudflare.com/changelog</code> covering
                    Workers, Pages, R2, D1, Access, Tunnel, WAF, DNS, Magic
                    Transit, WARP, and the rest of the portfolio. Enriched with
                    <strong>live exploit intelligence</strong> from the Vulnesis
                    VDB. Every CVE is a hover away from its CVSS, EPSS, KEV, and
                    PoC maturity.
                </p>
            </template>
        </MkHero>

        <section
            v-if="summaries.length > 1"
            ref="chartRef"
            class="chart-section mk-section reveal-band"
            data-band="cream"
            :class="{ 'animate-in': chartVisible }"
        >
            <div class="mk-wrap">
                <CloudflareMonthlyHistoryChart
                    :summaries="summaries"
                    :active-month="activeMonth"
                    @select="goToMonth"
                />
            </div>
        </section>

        <section
            ref="navRef"
            class="nav-section mk-section reveal-band"
            data-band="cream"
            :class="{ 'animate-in': navVisible, 'mk-section--short-top': summaries.length > 1 }"
        >
            <div class="mk-wrap">
                <VCard
                    variant="flat"
                    class="pt-nav-card"
                >
                    <div class="pt-nav">
                        <VTextField
                            v-model="searchQuery"
                            density="compact"
                            hide-details
                            variant="outlined"
                            placeholder="Search by month (e.g. 2026-04 or April)"
                            prepend-inner-icon="mdi-magnify"
                            clearable
                            class="pt-nav__search"
                        />
                        <VSelect
                            :model-value="activeMonth"
                            :items="filteredSummaries.map(s => ({ title: `${s.title} · ${s.advisoryCount} advisories`, value: s.month }))"
                            density="compact"
                            hide-details
                            variant="outlined"
                            placeholder="Pick a month"
                            :loading="listLoading"
                            class="pt-nav__select"
                            @update:model-value="(val: string | null) => val && goToMonth(val)"
                        />
                        <div class="pt-nav__buttons">
                            <VBtn
                                :disabled="!previousSummary"
                                variant="outlined"
                                size="small"
                                prepend-icon="mdi-arrow-left"
                                @click="previousSummary && goToMonth(previousSummary.month)"
                            >
                                <span class="d-none d-sm-inline">Previous</span>
                            </VBtn>
                            <VBtn
                                :disabled="!nextSummary"
                                variant="outlined"
                                size="small"
                                append-icon="mdi-arrow-right"
                                @click="nextSummary && goToMonth(nextSummary.month)"
                            >
                                <span class="d-none d-sm-inline">Next</span>
                            </VBtn>
                        </div>
                    </div>
                </VCard>
            </div>
        </section>

        <section
            ref="detailRef"
            class="detail-section mk-section mk-section--short-top reveal-band"
            data-band="cream"
            :class="{ 'animate-in': detailVisible }"
        >
            <div class="mk-wrap">
                <div
                    v-if="detailLoading"
                    class="pt-loading"
                >
                    <VProgressCircular
                        indeterminate
                        color="primary"
                        size="40"
                    />
                    <p>Loading advisories…</p>
                </div>
                <div
                    v-else-if="detailErrored"
                    class="pt-error"
                >
                    <VIcon
                        size="32"
                        color="error"
                    >
                        mdi-alert-circle-outline
                    </VIcon>
                    <p>We couldn't load this month. Try another month or come back in a moment.</p>
                </div>
                <CloudflareMonthlyHistory
                    v-else-if="activeDetail"
                    :detail="activeDetail"
                />
                <div
                    v-else-if="listErrored && vdbStore.signInRequired"
                    class="pt-empty"
                >
                    <p>Sign in with a free account to read the Cloudflare advisory archive.</p>
                </div>
                <div
                    v-else-if="listErrored"
                    class="pt-error"
                >
                    <VIcon
                        size="32"
                        color="error"
                    >
                        mdi-alert-circle-outline
                    </VIcon>
                    <p>The Cloudflare advisory archive is currently unreachable.</p>
                </div>
                <div
                    v-else-if="!listLoading && !summaries.length"
                    class="pt-empty"
                >
                    <p>No Cloudflare advisories have been ingested yet.</p>
                </div>
                <div
                    v-else
                    class="pt-loading"
                >
                    <VProgressCircular
                        indeterminate
                        color="primary"
                        size="40"
                    />
                    <p>Loading archive…</p>
                </div>
            </div>
        </section>

        <MkCta
            eyebrow="Vulnesis VDB"
            location="cloudflare_archive_cta"
        >
            <template #title>
                Match these advisories to <em>your own code</em>
            </template>
        </MkCta>
    </SeoPageLayout>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;

@include mk.section;
@include mk.wrap;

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

.pt-nav-card {
    background: var(--vx-white);
    border: 1px solid mk.$hair-soft;
    border-radius: 14px;
    padding: 22px;
    color: var(--vx-ink);
}

.pt-nav {
    display: grid;
    grid-template-columns: minmax(220px, 1fr) minmax(220px, 1fr) auto;
    gap: .75rem;
    align-items: center;

    @media (max-width: 720px) {
        grid-template-columns: 1fr;
    }

    &__buttons {
        display: flex;
        gap: .5rem;
        justify-content: flex-end;

        @media (max-width: 720px) {
            justify-content: stretch;

            > * {
                flex: 1;
            }
        }
    }
}

.pt-loading,
.pt-error,
.pt-empty {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 1rem;
    padding: 4rem 1rem;
    color: var(--vx-fg-muted);
    text-align: center;
}
</style>
