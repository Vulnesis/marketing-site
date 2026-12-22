<script setup lang="ts">
import type { AlpineArchiveDetail } from '@/components/articles/AlpineMonthlyHistory.vue'
import AlpineCliBlock from '@/components/articles/AlpineCliBlock.vue'
import AlpineMonthlyHistoryChart from '@/components/articles/AlpineMonthlyHistoryChart.vue'
import AlpineRegistryMatrix from '@/components/articles/AlpineRegistryMatrix.vue'
import AlpineReleaseTimeline from '@/components/articles/AlpineReleaseTimeline.vue'
import AlpineSourceVsContainerTabs from '@/components/articles/AlpineSourceVsContainerTabs.vue'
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

interface AlpineArchiveSummary {
    month: string
    title: string
    advisoryCount: number
    cveCount: number
    exploitedCount: number
    sourceBreakdown: Record<string, number>
    latestDate: number
}

const summaries = ref<AlpineArchiveSummary[]>([])
const listLoading = ref(true)
const listErrored = ref(false)

const detailCache = new Map<string, AlpineArchiveDetail>()
const activeDetail = ref<AlpineArchiveDetail | null>(null)
const detailLoading = ref(false)
const detailErrored = ref(false)

const searchQuery = ref('')

const activeMonth = computed<string | null>(() => {
    const m = route.params.month

    return typeof m === 'string' && m.length ? m : null
})

const filteredSummaries = computed<AlpineArchiveSummary[]>(() => {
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

const previousSummary = computed<AlpineArchiveSummary | null>(() => {
    const i = activeIndex.value

    return i >= 0 && i + 1 < summaries.value.length ? summaries.value[i + 1] : null
})

const nextSummary = computed<AlpineArchiveSummary | null>(() => {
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
        const resp = await fetch('/api/vdb/v1/alpine/archives', {
            headers: { Authorization: `Bearer ${vdbStore.token}` },
        })

        if (!resp.ok) {
            listErrored.value = true

            return
        }
        const data = await resp.json() as { archives: AlpineArchiveSummary[] }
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
        const resp = await fetch(`/api/vdb/v1/alpine/archive/${encodeURIComponent(month)}`, {
            headers: { Authorization: `Bearer ${vdbStore.token}` },
        })

        if (!resp.ok) {
            detailErrored.value = true
            activeDetail.value = null

            return
        }
        const detail = await resp.json() as AlpineArchiveDetail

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
    router.push(`/articles/alpine-archive/${month}`)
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
        router.replace(`/articles/alpine-archive/${summaries.value[0].month}`)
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
        title="Alpine Linux security advisory archive"
        description="Every Alpine Linux security advisory across Alpine 3.18 / 3.19 / 3.20 / 3.21 / edge: aports source packages from the Alpine secdb feed, plus the same package as it ships in Docker Hub's Official Alpine image, Chainguard hardened images, Wolfi undistro, and Red Hat hardened registry. Month by month, enriched with live KEV / EPSS / PoC maturity from the Vulnesis VDB."
        keywords="Alpine Linux, Alpine secdb, aports, alpine:3.18, alpine:3.19, alpine:3.20, alpine:3.21, alpine edge, apk, musl, Docker Hub Alpine, Chainguard images, Wolfi, Red Hat hardened registry, distroless, base image, container registry, CVE, vulnerability advisories"
    >
        <MkHero eyebrow="Alpine">
            <template #title>
                Alpine monthly archive
            </template>
            <template #lede>
                <p class="mk-hero__lede">
                    Every advisory from the Alpine secdb feed, covering the
                    <strong>aports</strong> source-package world for Alpine
                    <strong>3.18 / 3.19 / 3.20 / 3.21 / edge</strong>, and the
                    <strong>same packages shipped across four container
                        registries</strong>:
                    Docker Hub's Official Alpine, Chainguard's hardened images,
                    the Wolfi undistro, and the Red Hat hardened registry. Same
                    upstream package, different vulnerability footprint per
                    registry. Enriched with
                    <strong>live exploit intelligence</strong> from the Vulnesis
                    VDB.
                </p>
            </template>
        </MkHero>

        <section
            class="matrix-section mk-section"
            data-band="cream"
        >
            <div class="mk-wrap">
                <AlpineRegistryMatrix />
                <p class="apk-callout">
                    The same musl-based aports source package shipped four different
                    ways. Try pulling each:
                </p>
                <div class="apk-callout__grid">
                    <AlpineCliBlock
                        command="docker pull docker.io/library/alpine:3.21"
                        caption="docker hub"
                    />
                    <AlpineCliBlock
                        command="docker pull cgr.dev/chainguard/wolfi-base"
                        caption="chainguard"
                    />
                    <AlpineCliBlock
                        command="apk add --no-cache curl"
                        caption="inside the container"
                    />
                </div>
            </div>
        </section>

        <section
            class="timeline-section mk-section mk-section--sand"
            data-band="sand"
        >
            <div class="mk-wrap">
                <AlpineReleaseTimeline />
            </div>
        </section>

        <section
            v-if="summaries.length > 1"
            ref="chartRef"
            class="chart-section mk-section reveal-band"
            data-band="cream"
            :class="{ 'animate-in': chartVisible }"
        >
            <div class="mk-wrap">
                <AlpineMonthlyHistoryChart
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
                <AlpineSourceVsContainerTabs
                    v-else-if="activeDetail"
                    :detail="activeDetail"
                />
                <div
                    v-else-if="listErrored && vdbStore.signInRequired"
                    class="pt-empty"
                >
                    <p>Sign in with a free account to read the Alpine advisory archive.</p>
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
                    <p>The Alpine advisory archive is currently unreachable.</p>
                </div>
                <div
                    v-else-if="!listLoading && !summaries.length"
                    class="pt-empty"
                >
                    <p>No Alpine advisories have been ingested yet.</p>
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
            location="alpine_archive_cta"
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

.apk-callout {
    text-align: center;
    margin: 2rem auto .75rem;
    max-width: 720px;
    color: var(--vx-fg-muted);
    font-size: 15px;
    line-height: 1.6;
}

.apk-callout__grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
    gap: .75rem;
    max-width: 920px;
    margin: 0 auto;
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
