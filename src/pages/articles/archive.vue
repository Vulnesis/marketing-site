<script setup lang="ts">
import MkBand from '@/components/marketing/mk-band.vue'
import MkCta from '@/components/marketing/mk-cta.vue'
import MkHero from '@/components/marketing/mk-hero.vue'
import SeoPageLayout from '@/components/SeoPageLayout.vue'
import { articles } from '@shared/articles'
import { computed, ref } from 'vue'

const selectedTag = ref<string | null>(null)
const search = ref('')

const blogArticles = computed(() => articles.filter(a => a.type === 'Articles'))

const tagCounts = computed<Record<string, number>>(() => {
    const counts: Record<string, number> = {}
    for (const a of blogArticles.value) {
        for (const t of a.tags) {
            counts[t] = (counts[t] ?? 0) + 1
        }
    }

    return counts
})

const tags = computed<string[]>(() => {
    const seen = new Set<string>()
    for (const a of blogArticles.value) {
        for (const t of a.tags) seen.add(t)
    }

    return [...seen].sort((a, b) => a.localeCompare(b))
})

const filteredArticles = computed(() => {
    const q = search.value.trim().toLowerCase()

    const filtered = blogArticles.value.filter(a => {
        if (selectedTag.value) {
            const tagsLower = a.tags.map(t => t.toLowerCase())
            if (!tagsLower.includes(selectedTag.value.toLowerCase())) return false
        }
        if (q) {
            const hay = `${a.title} ${a.description} ${a.tags.join(' ')} ${a.keywords}`.toLowerCase()
            if (!hay.includes(q)) return false
        }

        return true
    })

    return [...filtered].sort((a, b) => {
        if (a.featured !== b.featured) return a.featured ? -1 : 1

        return b.publishDate.localeCompare(a.publishDate)
    })
})

function toggleTag(tag: string): void {
    selectedTag.value = selectedTag.value === tag ? null : tag
}

function formatDate(d: string): string {
    try {
        return new Date(d).toLocaleDateString('en-GB', {
            year: 'numeric', month: 'long', day: 'numeric',
        })
    } catch {
        return d
    }
}
</script>

<template>
    <SeoPageLayout
        title="Blog Archive"
        description="The full Vulnesis blog archive: articles on vulnerability intelligence, exploit signals, SBOM, AI coding agents, and the future of AppSec."
        keywords="Vulnesis blog, vulnerability management, exploit intelligence, SBOM, AppSec, supply chain security, AI coding agents, KEV, EPSS, CVE"
    >
        <MkHero eyebrow="Archive">
            <template #title>
                Blog archive
            </template>
        </MkHero>

        <MkBand id="filters">
            <div class="blog-filters__row">
                <VTextField
                    v-model="search"
                    prepend-inner-icon="mdi-magnify"
                    placeholder="Search posts"
                    variant="outlined"
                    density="comfortable"
                    hide-details
                    clearable
                    class="blog-filters__search"
                />
            </div>
            <div
                v-if="tags.length"
                class="blog-filters__tags"
            >
                <button
                    v-for="tag in tags"
                    :key="tag"
                    type="button"
                    class="mk-pill blog-filters__tag"
                    :class="{ 'mk-pill--ink': selectedTag === tag }"
                    :aria-pressed="selectedTag === tag"
                    @click="toggleTag(tag)"
                >
                    {{ tag }}
                    <span class="blog-filters__count">{{ tagCounts[tag] }}</span>
                </button>
            </div>
        </MkBand>

        <MkBand
            id="posts"
            short
        >
            <p
                v-if="filteredArticles.length === 0"
                class="blog-list__empty"
            >
                No posts match that filter.
            </p>
            <div
                v-else
                class="mk-g2"
            >
                <RouterLink
                    v-for="article in filteredArticles"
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
                        <span class="mk-pill mk-pill--ink">Featured</span>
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
                            class="mk-pill blog-card__tag"
                            @click.prevent.stop="toggleTag(t)"
                        >{{ t }}</span>
                    </div>
                    <span class="mk-lk hub-card__cta">
                        Read post
                        <VIcon size="16">
                            mdi-arrow-right
                        </VIcon>
                    </span>
                </RouterLink>
            </div>
        </MkBand>

        <MkCta
            eyebrow="Vulnesis VDB"
            location="blog_archive_cta"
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

.blog-filters {
    &__row {
        display: flex;
        justify-content: center;
        margin-bottom: 20px;
    }

    &__search {
        max-width: 520px;
        width: 100%;
    }

    &__tags {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
        justify-content: center;
    }

    &__tag {
        border: 0;
        cursor: pointer;

        &:focus-visible {
            outline: 2px solid var(--vx-mint-strong);
            outline-offset: 2px;
        }
    }

    &__count {
        margin-left: 6px;
        opacity: .65;
        font-variant-numeric: tabular-nums;
    }
}

.blog-list__empty {
    text-align: center;
    color: var(--vx-fg-muted);
    padding: 40px 0;
}

.blog-card__tag {
    cursor: pointer;

    &:hover {
        background: var(--vx-mint-20);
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
