<script setup lang="ts">
import MkBand from '@/components/marketing/mk-band.vue'
import MkCta from '@/components/marketing/mk-cta.vue'
import MkHero from '@/components/marketing/mk-hero.vue'
import SeoPageLayout from '@/components/SeoPageLayout.vue'
import { useGA4 } from '@/shared/ga4-client'
import { articles } from '@shared/articles'
import { computed } from 'vue'

const ga4 = useGA4()

const researchArticles = computed(() =>
    [...articles]
        .filter(a => a.type === 'Research Lab')
        .sort((a, b) => b.publishDate.localeCompare(a.publishDate)),
)

function formatDate(d: string): string {
    try {
        return new Date(d).toLocaleDateString('en-GB', {
            year: 'numeric', month: 'long', day: 'numeric',
        })
    } catch {
        return d
    }
}

function trackBlogArchive(): void {
    ga4.trackInteraction('research_hub_blog_cta_click', 'navigation', 'blog_archive')
}
</script>

<template>
    <SeoPageLayout
        title="Research Lab"
        description="The Vulnesis Research Lab: live data on exploit intelligence, vendor disclosure trends, cloud vulnerability correlation, and Patch Tuesday, sourced direct from the Vulnesis VDB."
        keywords="Vulnesis Research Lab, vulnerability research, exploit intelligence, KEV, EPSS, CESS, vendor advisories, GHSA, CVE trends, cloud vulnerabilities, Patch Tuesday, VDB"
    >
        <MkHero eyebrow="Archive">
            <template #title>
                Vulnesis Research Lab
            </template>
        </MkHero>

        <MkBand id="blog">
            <RouterLink
                to="/articles/archive"
                class="mk-card research-cta"
                @click="trackBlogArchive"
            >
                <VIcon
                    size="32"
                    class="research-cta__icon"
                    aria-hidden="true"
                >
                    mdi-book-open-variant
                </VIcon>
                <div class="research-cta__copy">
                    <h2 class="research-cta__title">
                        Looking for the blog?
                    </h2>
                    <p class="research-cta__text">
                        Long-form articles on vulnerability management, supply chain, and AI coding agents live in the Blog Archive.
                    </p>
                </div>
                <span class="research-cta__btn">
                    Read the blog
                    <VIcon size="18">
                        mdi-arrow-right
                    </VIcon>
                </span>
            </RouterLink>
        </MkBand>

        <MkBand
            id="research"
            short
        >
            <div class="mk-g2">
                <RouterLink
                    v-for="article in researchArticles"
                    :key="article.slug"
                    :to="article.path"
                    class="mk-card hub-card"
                    :class="{ 'hub-card--featured': article.featured }"
                >
                    <VIcon
                        v-if="article.featured"
                        class="hub-card__star"
                        size="20"
                        aria-hidden="true"
                    >
                        mdi-star
                    </VIcon>
                    <div v-if="article.featured">
                        <span class="mk-pill mk-pill--ink">Live data</span>
                    </div>
                    <div class="hub-card__meta">
                        <span>{{ article.category }}</span>
                        <span class="hub-card__dot">·</span>
                        <time
                            class="hub-card__date"
                            :datetime="article.publishDate"
                        >
                            {{ formatDate(article.publishDate) }}
                        </time>
                    </div>
                    <h2 class="hub-card__title">
                        {{ article.title }}
                    </h2>
                    <p class="hub-card__excerpt">
                        {{ article.description }}
                    </p>
                    <div class="hub-card__tags">
                        <span
                            v-for="t in article.tags"
                            :key="t"
                            class="mk-pill"
                        >{{ t }}</span>
                    </div>
                    <span class="mk-lk hub-card__cta">
                        Open research
                        <VIcon size="16">
                            mdi-arrow-right
                        </VIcon>
                    </span>
                </RouterLink>
            </div>
        </MkBand>

        <MkCta
            eyebrow="Vulnesis VDB"
            location="research_lab_cta"
        >
            <template #title>
                Put this research to work on <em>your own code</em>
            </template>
        </MkCta>
    </SeoPageLayout>
</template>

<style lang="scss" scoped>
@use "@styles/marketing" as mk;

@include mk.type;
@include mk.card;
@include mk.pill;
@include mk.layout;

.research-cta {
    display: flex;
    align-items: center;
    gap: 20px;
    flex-wrap: wrap;

    &:focus-visible {
        outline: 2px solid var(--vx-mint-strong);
        outline-offset: 3px;
    }

    &__icon {
        flex: 0 0 auto;
        color: var(--vx-mint-strong);
    }

    &__copy {
        flex: 1 1 320px;
        min-width: 0;
    }

    &__title {
        font-family: mk.$display;
        font-weight: 400;
        font-size: 30px;
        line-height: 1.1;
        color: var(--vx-ink);
        margin: 0 0 6px;
    }

    &__text {
        color: var(--vx-fg-muted);
        font-size: 15px;
        line-height: 1.6;
        margin: 0;
    }

    &__btn {
        flex: 0 0 auto;
        display: inline-flex;
        align-items: center;
        gap: 6px;
        min-height: 46px;
        padding: 0 22px;
        border-radius: 10px;
        background: var(--vx-ink);
        color: var(--vx-cream);
        font-size: 15px;
        font-weight: 600;
    }
}

// Post cards: white on cream, flat at rest, a lift and the pop shadow on hover.
.hub-card {
    position: relative;
    display: flex;
    flex-direction: column;
    gap: 12px;
    height: 100%;

    &:focus-visible {
        outline: 2px solid var(--vx-mint-strong);
        outline-offset: 3px;
    }

    &--featured {
        border-color: var(--vx-mint-strong);
    }

    &__star {
        position: absolute;
        top: 16px;
        right: 16px;
        color: var(--vx-mint-strong);
    }

    &__meta {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 6px;
        font-family: mk.$mono;
        font-size: 12px;
        letter-spacing: .12em;
        text-transform: uppercase;
        color: mk.$mint-on-light;
    }

    &__dot,
    &__date {
        color: var(--vx-fg-muted);
    }

    &__title {
        font-family: mk.$display;
        font-weight: 400;
        font-size: 30px;
        line-height: 1.1;
        color: var(--vx-ink);
        margin: 0;
    }

    &__excerpt {
        color: var(--vx-fg-muted);
        font-size: 15px;
        line-height: 1.6;
        margin: 0;
    }

    &__tags {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
    }

    &__cta {
        margin-top: auto;
    }
}
</style>
