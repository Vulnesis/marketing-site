<script setup lang="ts">
import type { GoogleArchiveDetail, GoogleAdvisory, GoogleKind } from '@/components/articles/GoogleMonthlyHistory.vue'
import GoogleMonthlyHistory from '@/components/articles/GoogleMonthlyHistory.vue'
import { computed, ref } from 'vue'

const props = defineProps<{
    detail: GoogleArchiveDetail
}>()

type TabKey = 'all' | 'gcve' | 'cloud-chrome-android' | 'project-zero' | 'oss-vendor'

const activeTab = ref<TabKey>('all')

const KINDS_FOR_TAB: Record<Exclude<TabKey, 'all'>, GoogleKind[]> = {
    'gcve': ['gcve'],
    'cloud-chrome-android': ['google-cloud', 'chrome', 'android'],
    'project-zero': ['project-zero'],
    'oss-vendor': ['google-oss', 'google-vendor'],
}

function partition(advisories: GoogleAdvisory[], kinds: GoogleKind[]): GoogleAdvisory[] {
    const set = new Set(kinds)

    return advisories.filter(a => set.has(a.kind))
}

const counts = computed(() => {
    const out: Record<TabKey, number> = {
        'all': props.detail.advisories.length,
        'gcve': 0,
        'cloud-chrome-android': 0,
        'project-zero': 0,
        'oss-vendor': 0,
    }

    for (const a of props.detail.advisories) {
        for (const [tab, kinds] of Object.entries(KINDS_FOR_TAB) as [Exclude<TabKey, 'all'>, GoogleKind[]][]) {
            if (kinds.includes(a.kind)) {
                out[tab]++
                break
            }
        }
    }

    return out
})

const detailForActive = computed<GoogleArchiveDetail>(() => {
    if (activeTab.value === 'all') return props.detail

    const kinds = KINDS_FOR_TAB[activeTab.value]
    const advisories = partition(props.detail.advisories, kinds)
    const cveSet = new Set<string>()
    for (const a of advisories) {
        for (const c of a.cveAliases) cveSet.add(c)
    }

    return {
        ...props.detail,
        advisoryCount: advisories.length,
        cveCount: cveSet.size,
        exploitedCount: advisories.filter(a => a.isExploited).length,
        advisories,
    }
})
</script>

<template>
    <section class="google-svc">
        <header class="google-svc__intro">
            <span class="google-svc__eyebrow">Programme tabs</span>
            <h3 class="google-svc__headline">
                Filter by <span class="google-svc__accent">programme</span>
            </h3>
            <p class="google-svc__sub">
                The same CVE may appear under more than one programme (e.g. a Chrome
                stable advisory is also a GCVE issuance). The "All" tab is deduplicated;
                programme tabs scope to that programme's bucket.
            </p>
        </header>

        <div class="google-svc__tabs">
            <button
                type="button"
                class="google-svc__tab"
                :class="{ 'google-svc__tab--active': activeTab === 'all' }"
                @click="activeTab = 'all'"
            >
                All
                <span class="google-svc__tab-count">{{ counts.all }}</span>
            </button>
            <button
                type="button"
                class="google-svc__tab"
                :class="{ 'google-svc__tab--active': activeTab === 'gcve' }"
                @click="activeTab = 'gcve'"
            >
                GCVE
                <span class="google-svc__tab-count">{{ counts.gcve }}</span>
            </button>
            <button
                type="button"
                class="google-svc__tab"
                :class="{ 'google-svc__tab--active': activeTab === 'cloud-chrome-android' }"
                @click="activeTab = 'cloud-chrome-android'"
            >
                Cloud / Chrome / Android
                <span class="google-svc__tab-count">{{ counts['cloud-chrome-android'] }}</span>
            </button>
            <button
                type="button"
                class="google-svc__tab"
                :class="{ 'google-svc__tab--active': activeTab === 'project-zero' }"
                @click="activeTab = 'project-zero'"
            >
                Project Zero
                <span class="google-svc__tab-count">{{ counts['project-zero'] }}</span>
            </button>
            <button
                type="button"
                class="google-svc__tab"
                :class="{ 'google-svc__tab--active': activeTab === 'oss-vendor' }"
                @click="activeTab = 'oss-vendor'"
            >
                Open Source · Vendor
                <span class="google-svc__tab-count">{{ counts['oss-vendor'] }}</span>
            </button>
        </div>

        <GoogleMonthlyHistory :detail="detailForActive" />
    </section>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;

.google-svc {
    &__intro {
        text-align: center;
        max-width: 760px;
        margin: 0 auto 1.5rem;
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

    &__accent { color: mk.$mint-on-light; }

    &__sub {
        color: var(--vx-fg-muted);
        font-size: 1rem;
        line-height: 1.6;
    }

    &__tabs {
        display: flex;
        gap: .5rem;
        flex-wrap: wrap;
        padding: 0;
        margin: 0 0 1.5rem;
        border-bottom: 1px solid mk.$hair-soft;
    }

    &__tab {
        position: relative;
        background: transparent;
        border: 0;
        padding: .65rem 1rem;
        font-size: .92rem;
        font-weight: 500;
        color: var(--vx-fg-muted);
        cursor: pointer;
        border-bottom: 2px solid transparent;
        margin-bottom: -1px;
        transition: color .15s ease, border-color .15s ease;

        &:hover { color: var(--vx-ink); }

        &--active {
            color: mk.$mint-on-light;
            border-bottom-color: var(--vx-mint-strong);
        }
    }

    &__tab-count {
        display: inline-block;
        margin-left: .4rem;
        padding: 1px 7px;
        background: var(--vx-ink-05);
        border-radius: 999px;
        font-size: .72rem;
        font-weight: 700;
        color: var(--vx-fg-muted);
    }
}
</style>
