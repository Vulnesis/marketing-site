<script setup lang="ts">
// /features/attack-surface: the attack surface (AESM) marketing page. It tells
// the feature as correlation: Vulnesis already maps your code, infrastructure
// and findings, and this joins them into one answer to "what of mine is
// reachable from outside, and is any of it exploitable". Copy is inline and
// on-voice; the mechanism is drawn as SVG, not bordered boxes. The page is
// rendered light by app-theme and uses the marketing design system.
import GetDemoButton from '@/components/marketing/GetDemoButton.vue'
import MkBand from '@/components/marketing/mk-band.vue'
import MkCta from '@/components/marketing/mk-cta.vue'
import MkFaq from '@/components/marketing/mk-faq.vue'
import MkHero from '@/components/marketing/mk-hero.vue'
import SeoPageLayout from '@/components/SeoPageLayout.vue'
import { ATTACK_SURFACE_PAGE } from '@shared/legacy-feature-pages'
import { useGA4 } from '@shared/ga4-client'
import { onMounted } from 'vue'
import { DOCS } from '@/shared/docs-links'

const PATH = '/features/attack-surface'
const SITE = 'https://www.vulnes.is'
const ga4 = useGA4()

const CAPABILITIES = [
    {
        eyebrow: 'Inventory',
        title: 'Every API, from the code you already scan',
        blurb: 'Vulnesis reads the OpenAPI and Swagger descriptions in your repositories and the routes in your code. One version-coherent record, whether a spec is written as Swagger 2.0 or OpenAPI 3.1.',
        icon: 'mdi-api',
    },
    {
        eyebrow: 'Correlation',
        title: 'Which routes are reachable, and why',
        blurb: 'Your cloud exposure paths, load balancers and DNS join your code routes and findings. Each verdict carries the basis it was reached on, and the chain from the internet to the handler.',
        icon: 'mdi-spider-web',
    },
    {
        eyebrow: 'Exposure',
        title: 'Public and exploitable, first',
        blurb: 'A route reachable from outside with no authentication, on code with a weaponised or reachable vulnerability, is the one that matters. The server ranks it; you act on it.',
        icon: 'mdi-shield-alert-outline',
    },
]

const FAQ = ATTACK_SURFACE_PAGE.faq

onMounted(() => {
    ga4.trackPageView(PATH)
    document.getElementById('attack-surface-ld')?.remove()
    const script = document.createElement('script')
    script.id = 'attack-surface-ld'
    script.type = 'application/ld+json'
    script.textContent = JSON.stringify({
        '@context': 'https://schema.org',
        '@graph': [
            {
                '@type': 'Service',
                '@id': `${SITE}${PATH}#service`,
                name: 'Vulnesis Attack Surface',
                description: 'Know which of your routes, APIs, hosts and cloud resources are reachable from outside, correlated with your findings.',
                provider: { '@type': 'Organization', name: 'Vulnesis', url: SITE },
                serviceType: 'External attack surface management',
                areaServed: 'Worldwide',
            },
            {
                '@type': 'FAQPage',
                '@id': `${SITE}${PATH}#faq`,
                mainEntity: FAQ.map(f => ({
                    '@type': 'Question',
                    name: f.q,
                    acceptedAnswer: { '@type': 'Answer', text: f.a },
                })),
            },
        ],
    })
    document.head.appendChild(script)
})

const trackCta = (location: string): void => ga4.trackEvent('feature_interaction', { feature_name: 'attack_surface', location })
</script>

<template>
    <SeoPageLayout
        :title="ATTACK_SURFACE_PAGE.title"
        :description="ATTACK_SURFACE_PAGE.description"
        :keywords="ATTACK_SURFACE_PAGE.keywords"
    >
        <div class="as">
            <MkHero
                eyebrow="Attack surface"
                :docs-href="DOCS.attackSurface"
                docs-label="Attack surface docs"
                docs-track="docs_attack_surface"
            >
                <template #title>
                    Know what of yours is<br>
                    <em>reachable from outside</em>
                </template>
                <template #lede>
                    <p class="mk-hero__lede">
                        Vulnesis already maps your code, your infrastructure and your findings. Attack surface joins them into one answer: which routes, APIs, hosts and cloud resources are reachable from outside, and whether any of it is exploitable.
                    </p>
                </template>
                <template #actions>
                    <GetDemoButton location="attack_surface_hero" />
                    <RouterLink
                        to="/resolve/attack-surface"
                        class="mk-hero-btn mk-hero-btn--mint"
                        @click="trackCta('hero_open')"
                    >
                        Open the workbench
                    </RouterLink>
                </template>
            </MkHero>

            <MkBand
                id="mechanism"
                tone="sand"
            >
                <span class="mk-ey">The chain</span>
                <h2 class="mk-h2">
                    From the internet to the vulnerable line
                </h2>
                <p class="mk-lede as__lede">
                    A finding on its own is a line in a file. The surface says whether the internet can reach that line, and by what path, so you fix the reachable ones first.
                </p>
                <svg
                    class="as__diagram"
                    viewBox="0 0 920 140"
                    role="img"
                    aria-label="The internet reaches a public host, through an edge and a load balancer rule to a service, to the route that serves a vulnerable finding."
                >
                    <g class="as__flow">
                        <line x1="70" y1="70" x2="850" y2="70" />
                        <g
                            v-for="(node, i) in ['Internet', 'Host', 'Edge and WAF', 'Service', 'Route', 'Finding']"
                            :key="node"
                            :transform="`translate(${70 + i * 156}, 70)`"
                        >
                            <circle r="26" :class="{ 'as__node--end': i === 5, 'as__node--start': i === 0 }" />
                            <text y="48" text-anchor="middle">{{ node }}</text>
                        </g>
                    </g>
                </svg>
            </MkBand>

            <MkBand id="capabilities">
                <span class="mk-ey">What it does</span>
                <h2 class="mk-h2">
                    Inventory, correlation, exposure
                </h2>
                <div class="mk-g3 as__cards">
                    <div
                        v-for="c in CAPABILITIES"
                        :key="c.eyebrow"
                        class="mk-card as__card"
                    >
                        <VIcon
                            :icon="c.icon"
                            size="24"
                            class="as__card-icon"
                        />
                        <span class="mk-card__ey">{{ c.eyebrow }}</span>
                        <h3 class="mk-card__title">{{ c.title }}</h3>
                        <p class="mk-card__desc">{{ c.blurb }}</p>
                    </div>
                </div>
            </MkBand>

            <MkBand
                id="passive"
                tone="ink"
            >
                <h2 class="mk-h2">
                    Built from what you already have
                </h2>
                <p class="mk-lede as__lede">
                    The inventory needs nothing new to deploy. It reads the graph from vulnesis analyze, the specs in your repositories, your cloud sweep and your findings. The one active check is a liveness probe of hosts you own, and it sends no attack traffic.
                </p>
            </MkBand>

            <MkFaq
                id="faq"
                :items="FAQ"
                title="Questions"
            />

            <MkCta
                id="cta"
                eyebrow="Attack surface"
                lede="Open the workbench, or ask for a walkthrough of your own estate."
                location="attack_surface_cta"
                :docs-href="DOCS.attackSurface"
                docs-label="Attack surface documentation"
                docs-track="docs_attack_surface_footer"
            >
                <template #title>
                    See what of yours is <em>exposed</em>.
                </template>
            </MkCta>
        </div>
    </SeoPageLayout>
</template>

<style scoped lang="scss">
.as {
    &__lede {
        max-width: 60ch;
    }

    &__diagram {
        width: 100%;
        max-width: 60rem;
        height: auto;
        margin-top: 1.5rem;
        color: var(--vx-ink);

        line {
            stroke: currentColor;
            stroke-width: 2;
            opacity: 0.4;
        }

        circle {
            fill: var(--vx-cream);
            stroke: currentColor;
            stroke-width: 2;
        }

        .as__node--start {
            fill: var(--vx-sand);
        }

        .as__node--end {
            fill: var(--vx-mint);
        }

        text {
            fill: currentColor;
            font-size: 0.8rem;
        }
    }

    &__cards {
        margin-top: 1.5rem;
    }

    &__card-icon {
        color: var(--vx-mint-strong);
    }
}
</style>
