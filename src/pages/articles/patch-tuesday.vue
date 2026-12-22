<script setup lang="ts">
import type { PatchTuesdayDetail } from '@/components/articles/PatchTuesdayHistory.vue'
import PatchTuesdayHistory from '@/components/articles/PatchTuesdayHistory.vue'
import PatchTuesdayHistoryChart from '@/components/articles/PatchTuesdayHistoryChart.vue'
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

type PatchTuesdayStatus = 'Upcoming' | 'Published'

interface PatchTuesdaySummary {
    id: string
    releaseDate: number
    dateSlug: string
    title: string
    cveCount: number
    exploitedCount?: number
    kbCount?: number
    patchedCount?: number
    noPatchCount?: number
    manifestUrl: string | null
    status?: PatchTuesdayStatus
    isPreparation?: boolean
}

const summaries = ref<PatchTuesdaySummary[]>([])
const listLoading = ref(true)
const listErrored = ref(false)

const detailCache = new Map<string, PatchTuesdayDetail>()
const activeDetail = ref<PatchTuesdayDetail | null>(null)
const detailLoading = ref(false)
const detailErrored = ref(false)

const preparationDetail = ref<PatchTuesdayDetail | null>(null)
const preparationSlug = computed<string | null>(() => preparationDetail.value?.dateSlug ?? null)

const searchQuery = ref('')

const activeDate = computed<string | null>(() => {
    const d = route.params.date
    
    return typeof d === 'string' && d.length ? d : null
})

const filteredSummaries = computed<PatchTuesdaySummary[]>(() => {
    const q = searchQuery.value.trim().toLowerCase()
    if (!q) return summaries.value
    
    return summaries.value.filter(s =>
        s.title.toLowerCase().includes(q) || s.dateSlug.includes(q),
    )
})

const activeIndex = computed<number>(() => {
    if (!activeDate.value) return -1
    
    return summaries.value.findIndex(s => s.dateSlug === activeDate.value)
})

const previousSummary = computed<PatchTuesdaySummary | null>(() => {
    const i = activeIndex.value

    // summaries are sorted DESC (most recent first); "previous release" (older) = next index
    return i >= 0 && i + 1 < summaries.value.length ? summaries.value[i + 1] : null
})

const nextSummary = computed<PatchTuesdaySummary | null>(() => {
    const i = activeIndex.value

    // "next release" (newer) = previous index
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
        const resp = await fetch('/api/vdb/v1/msrc/patch-tuesdays', {
            headers: { Authorization: `Bearer ${vdbStore.token}` },
        })

        if (!resp.ok) {
            listErrored.value = true
            
            return
        }
        const data = await resp.json() as { patchTuesdays: PatchTuesdaySummary[] }

        summaries.value = Array.isArray(data.patchTuesdays) ? data.patchTuesdays : []
    }
    catch {
        listErrored.value = true
    }
    finally {
        listLoading.value = false
    }
}

async function fetchDetail(dateSlug: string): Promise<void> {
    if (preparationSlug.value && dateSlug === preparationSlug.value && preparationDetail.value) {
        activeDetail.value = preparationDetail.value
        detailLoading.value = false
        detailErrored.value = false

        return
    }
    const cached = detailCache.get(dateSlug)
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
        const resp = await fetch(`/api/vdb/v1/msrc/patch-tuesday/${encodeURIComponent(dateSlug)}`, {
            headers: { Authorization: `Bearer ${vdbStore.token}` },
        })

        if (!resp.ok) {
            detailErrored.value = true
            activeDetail.value = null

            return
        }
        const detail = await resp.json() as PatchTuesdayDetail

        detailCache.set(dateSlug, detail)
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

async function fetchPreparation(): Promise<void> {
    if (!(await ensureToken())) return
    try {
        const resp = await fetch('/api/vdb/v1/msrc/patch-tuesday-preparation', {
            headers: { Authorization: `Bearer ${vdbStore.token}` },
        })

        if (!resp.ok) return
        const data = await resp.json() as { preparation: PatchTuesdayDetail | null }

        if (!data.preparation) {
            preparationDetail.value = null

            return
        }
        preparationDetail.value = data.preparation

        const prep = data.preparation

        const synthetic: PatchTuesdaySummary = {
            id: prep.id,
            releaseDate: prep.releaseDate,
            dateSlug: prep.dateSlug,
            title: prep.title,
            cveCount: prep.cveCount,
            exploitedCount: prep.exploitedCount,
            kbCount: prep.kbCount,
            patchedCount: prep.patchedCount,
            noPatchCount: prep.noPatchCount,
            manifestUrl: prep.manifestUrl,
            status: 'Upcoming',
            isPreparation: true,
        }

        // Prepend (preparation is always the most recent / future entry).
        const without = summaries.value.filter(s => s.dateSlug !== prep.dateSlug)

        summaries.value = [synthetic, ...without]
    }
    catch {
        // Preparation is non-fatal, silent fallback to no upcoming view.
    }
}

function goToDate(dateSlug: string): void {
    router.push(`/articles/patch-tuesday/${dateSlug}`)
}

watch(activeDate, async dateSlug => {
    if (!dateSlug) {
        activeDetail.value = null
        
        return
    }
    await fetchDetail(dateSlug)
}, { immediate: false })

onMounted(async () => {
    ga4.trackPageView(window.location.pathname)
    await fetchList()
    await fetchPreparation()

    if (activeDate.value) {
        await fetchDetail(activeDate.value)
    }
    else if (summaries.value.length) {
        // Land on preparation if present, otherwise the most recent Tuesday.
        router.replace(`/articles/patch-tuesday/${summaries.value[0].dateSlug}`)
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
        title="Patch Tuesday archive"
        description="Every Microsoft Patch Tuesday release, CVE-by-CVE, with downloadable CSAF + VEX documents and live exploit intelligence from the Vulnesis VDB. Navigate the full history or deep-link to any month."
        keywords="Patch Tuesday, MSRC, Microsoft Security Response Center, CVE, CSAF, VEX, Windows patches, KB articles, vulnerability advisories, Microsoft vulnerabilities, exploitability index"
    >
        <MkHero eyebrow="Microsoft">
            <template #title>
                Microsoft Patch Tuesday index
            </template>
            <template #lede>
                <p class="mk-hero__lede">
                    A complete history of Microsoft's monthly security releases, enriched with
                    <strong>live exploit intelligence</strong> from the Vulnesis VDB. Every CVE
                    is a hover away from its CVSS, EPSS, KEV, and PoC maturity. Download the raw
                    <strong>CSAF</strong> or <strong>VEX</strong> for any advisory with one click.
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
                <PatchTuesdayHistoryChart
                    :summaries="summaries"
                    :active-date="activeDate"
                    @select="goToDate"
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
                            placeholder="Search by month or date (e.g. 2026-04 or April)"
                            prepend-inner-icon="mdi-magnify"
                            clearable
                            class="pt-nav__search"
                        />
                        <VSelect
                            :model-value="activeDate"
                            :items="filteredSummaries.map(s => ({ title: `${s.title} · ${s.cveCount} CVEs`, value: s.dateSlug }))"
                            density="compact"
                            hide-details
                            variant="outlined"
                            placeholder="Pick a release"
                            :loading="listLoading"
                            class="pt-nav__select"
                            @update:model-value="(val: string | null) => val && goToDate(val)"
                        />
                        <div class="pt-nav__buttons">
                            <VBtn
                                :disabled="!previousSummary"
                                variant="outlined"
                                size="small"
                                prepend-icon="mdi-arrow-left"
                                @click="previousSummary && goToDate(previousSummary.dateSlug)"
                            >
                                <span class="d-none d-sm-inline">Previous</span>
                            </VBtn>
                            <VBtn
                                :disabled="!nextSummary"
                                variant="outlined"
                                size="small"
                                append-icon="mdi-arrow-right"
                                @click="nextSummary && goToDate(nextSummary.dateSlug)"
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
                    <p>We couldn't load this Patch Tuesday. Try another release or come back in a moment.</p>
                </div>
                <PatchTuesdayHistory
                    v-else-if="activeDetail"
                    :detail="activeDetail"
                />
                <div
                    v-else-if="listErrored && vdbStore.signInRequired"
                    class="pt-empty"
                >
                    <p>Sign in with a free account to read the Patch Tuesday archive.</p>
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
                    <p>The Patch Tuesday archive is currently unreachable.</p>
                </div>
                <div
                    v-else-if="!listLoading && !summaries.length"
                    class="pt-empty"
                >
                    <p>No Patch Tuesday releases have been ingested yet.</p>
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
            location="patch_tuesday_archive_cta"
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
