<script setup lang="ts">
import type { AlpineArchiveDetail, AlpineAdvisory } from '@/components/articles/AlpineMonthlyHistory.vue'
import AlpineMonthlyHistory from '@/components/articles/AlpineMonthlyHistory.vue'
import { computed, ref } from 'vue'

const props = defineProps<{
    detail: AlpineArchiveDetail
}>()

type TabKey = 'all' | 'aports' | 'container'

const activeTab = ref<TabKey>('all')

function partition(advisories: AlpineAdvisory[]): { aports: AlpineAdvisory[], container: AlpineAdvisory[] } {
    const aports: AlpineAdvisory[] = []
    const container: AlpineAdvisory[] = []
    for (const a of advisories) {
        if (a.kind === 'aports') aports.push(a)
        else container.push(a)
    }

    return { aports, container }
}

const partitioned = computed(() => partition(props.detail.advisories))

const detailForActive = computed<AlpineArchiveDetail>(() => {
    if (activeTab.value === 'all') return props.detail

    const advisories = activeTab.value === 'aports'
        ? partitioned.value.aports
        : partitioned.value.container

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

const counts = computed(() => ({
    all: props.detail.advisories.length,
    aports: partitioned.value.aports.length,
    container: partitioned.value.container.length,
}))
</script>

<template>
    <section class="alpine-svc">
        <header class="alpine-svc__intro">
            <span class="alpine-svc__eyebrow">Source vs container</span>
            <h3 class="alpine-svc__headline">
                <span class="alpine-svc__accent">aports</span> source packages vs
                container-shipped advisories
            </h3>
            <p class="alpine-svc__sub">
                aports rows are upstream Alpine source-package advisories, the canonical
                Alpine secdb feed. Container rows attribute the same upstream package as
                shipped through a specific registry (Docker Hub, Chainguard, Wolfi, or
                Red Hat hardened). The same upstream CVE can appear in both panes.
            </p>
        </header>

        <div class="alpine-svc__tabs">
            <button
                type="button"
                class="alpine-svc__tab"
                :class="{ 'alpine-svc__tab--active': activeTab === 'all' }"
                @click="activeTab = 'all'"
            >
                All
                <span class="alpine-svc__tab-count">{{ counts.all }}</span>
            </button>
            <button
                type="button"
                class="alpine-svc__tab"
                :class="{ 'alpine-svc__tab--active': activeTab === 'aports' }"
                @click="activeTab = 'aports'"
            >
                aports (source packages)
                <span class="alpine-svc__tab-count">{{ counts.aports }}</span>
            </button>
            <button
                type="button"
                class="alpine-svc__tab"
                :class="{ 'alpine-svc__tab--active': activeTab === 'container' }"
                @click="activeTab = 'container'"
            >
                container images
                <span class="alpine-svc__tab-count">{{ counts.container }}</span>
            </button>
        </div>

        <AlpineMonthlyHistory :detail="detailForActive" />
    </section>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;

.alpine-svc {
    &__intro {
        text-align: center;
        max-width: 720px;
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
