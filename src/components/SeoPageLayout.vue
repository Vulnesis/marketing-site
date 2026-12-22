<script setup lang="ts">
import NavigationHeader from '@/components/NavigationHeader.vue'
import { useScrollDepth } from '@/composables/useScrollDepth'
import SiteFooter from '@/components/SiteFooter.vue'
import VdbSignInPrompt from '@/components/vdb-console/VdbSignInPrompt.vue'
import { useVdbConsoleStore } from '@/stores/vdb-console'
import { articles } from '@shared/articles'
import { useGA4 } from '@shared/ga4-client'
import { computed, inject } from 'vue'
import { routeLocationKey } from 'vue-router'

interface Props {
    title: string
    description: string
    keywords?: string

    /**
     * The page reads live data from the Vulnesis VDB in the browser. Those reads
     * need a signed-in account, so a signed-out reader is shown VdbSignInPrompt at
     * the top; the crawler copy (src/ssr/pages.ts) is rendered by the Worker.
     */
    vdbData?: boolean
}

const props = withDefaults(defineProps<Props>(), {
    keywords: 'vulnerability management, security scanning, SARIF, SPDX, CycloneDX, compliance, cybersecurity',
    vdbData: false,
})

// Only a page that reads VDB data touches the store, so the rest need no Pinia.
const showVdbPrompt = computed(() => props.vdbData && useVdbConsoleStore().signInRequired)

// Set page title and meta tags
document.title = `${props.title} | Vulnesis`

// Update meta description
const setMetaDescription = (description: string): void => {
    let metaDescription = document.querySelector('meta[name="description"]')
    if (!metaDescription) {
        metaDescription = document.createElement('meta')
        metaDescription.setAttribute('name', 'description')
        document.head.appendChild(metaDescription)
    }
    metaDescription.setAttribute('content', description)
}

// Update meta keywords
const setMetaKeywords = (keywords: string): void => {
    let metaKeywords = document.querySelector('meta[name="keywords"]')
    if (!metaKeywords) {
        metaKeywords = document.createElement('meta')
        metaKeywords.setAttribute('name', 'keywords')
        document.head.appendChild(metaKeywords)
    }
    metaKeywords.setAttribute('content', keywords)
}

setMetaDescription(props.description)
setMetaKeywords(props.keywords)

// An article about a product ends with that product's docs (ArticleMeta.docs).
// The route is injected with a default so a page mounted without a router renders.
const route = inject(routeLocationKey, null)
const articleDocs = computed(() => articles.find(a => a.path === route?.path)?.docs ?? [])
const ga4 = useGA4()

// Every feature page reports scroll depth from here (AGENTS.md GA4 events).
useScrollDepth(() => route?.path?.startsWith('/features/') ?? false)

const trackDocs = (href: string): void => {
    ga4.trackInteraction('cross_link_click', 'navigation', href)
}
</script>

<template>
    <div class="seo-page-layout">
        <NavigationHeader />

        <main class="page-content">
            <div
                v-if="showVdbPrompt"
                class="seo-page-layout__signin"
            >
                <VdbSignInPrompt action="see the live exploit intelligence on this page" />
            </div>
            <slot />
            <aside
                v-if="articleDocs.length"
                class="article-docs"
                aria-labelledby="article-docs-title"
            >
                <h2
                    id="article-docs-title"
                    class="article-docs__title"
                >
                    Documentation
                </h2>
                <ul class="article-docs__list">
                    <li
                        v-for="d in articleDocs"
                        :key="d.href"
                    >
                        <a
                            :href="d.href"
                            target="_blank"
                            rel="noopener noreferrer"
                            @click="trackDocs(d.href)"
                        >{{ d.label }}</a>
                    </li>
                </ul>
            </aside>
        </main>

        <SiteFooter />
    </div>
</template>

<style lang="scss" scoped>
@use "@styles/marketing" as mk;

.seo-page-layout__signin {
    max-width: 1080px;
    margin: 24px auto 0;
    padding: 0 16px;
}

.seo-page-layout {
    min-height: 100vh;
    display: flex;
    flex-direction: column;
    
    .page-content {
        flex: 1;
    }
}

.article-docs {
    max-width: 820px;
    margin: 0 auto;
    padding: 40px 16px 56px;
    border-top: 1px solid color-mix(in srgb, currentColor 15%, transparent);

    &__title {
        margin: 0 0 12px;
        font-size: 1.25rem;
        font-weight: 600;
    }

    &__list {
        display: flex;
        flex-wrap: wrap;
        gap: 8px 24px;
        margin: 0;
        padding: 0;
        list-style: none;

        a {
            font-weight: 600;
            color: mk.$mint-on-light;
            text-decoration: none;

            &:hover { text-decoration: underline; }
        }
    }
}
</style>