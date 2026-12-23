<script setup lang="ts">
// eslint-disable-next-line lines-around-comment
// Public SEO page: asset-centric security intelligence platform
import SeoPageLayout from '@/components/SeoPageLayout.vue'
import { ASSETS_PAGE } from '@shared/legacy-feature-pages'
import { useGA4 } from '@shared/ga4-client'
import { nextTick, onBeforeUnmount, onMounted } from 'vue'
import GetDemoButton from '@/components/marketing/GetDemoButton.vue'
import MarketingShowcase, { type ShowcaseShot } from '@/components/marketing/marketing-showcase.vue'
import MkBand from '@/components/marketing/mk-band.vue'
import MkCta from '@/components/marketing/mk-cta.vue'
import MkFaq, { type FaqItem } from '@/components/marketing/mk-faq.vue'
import MkHero from '@/components/marketing/mk-hero.vue'
import { DOCS } from '@/shared/docs-links'

const assetsShots: ShowcaseShot[] = [
    { name: 'graph-v2', alt: 'The Tech Stack Graph page in the Resolve Platform. A node graph links a repository to what its scans found, with node type filters and organisation metrics across the top and a detail panel open on the repository showing its branch, commit and what the graph holds for it.' },
    { name: 'repositories-inspector-spot-v2', width: 2400, height: 1688, alt: 'The Repositories page in the Resolve Platform. The summary counts the repositories in the estate, how many are scanned, how many have findings but no scan, and how many have malware, above a weekly chart of scans. Below it, a list searched for one repository shows its open findings and which scanners have run, with that repository open in an inspector.' },
]

const ga4 = useGA4()

let observer: IntersectionObserver | null = null

const observeReveal = (): void => {
    observer = new IntersectionObserver(entries => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add(`revealed`)
                observer?.unobserve(entry.target)
            }
        })
    }, { threshold: 0.12, rootMargin: `0px 0px -40px 0px` })

    document.querySelectorAll(`.as-page .reveal-on-scroll`).forEach(el => observer?.observe(el))
}

onMounted(() => {
    ga4.trackPageView(window.location.pathname)
    nextTick(() => observeReveal())
})

onBeforeUnmount(() => {
    observer?.disconnect()
})

const slug = (s: string): string => s.toLowerCase().replace(/\s+/g, `_`)

interface HeroNode {
    key: string
    label: string
    icon: string
}

// The hub sits in the centre; the four satellites sit on the panel's diagonals.
const heroNodes: HeroNode[] = [
    { key: `repo`, label: `Repos`, icon: `mdi-source-repository` },
    { key: `container`, label: `Containers`, icon: `mdi-docker` },
    { key: `service`, label: `Services`, icon: `mdi-api` },
    { key: `infra`, label: `Infrastructure`, icon: `mdi-server` },
]

const spokeEnds: [number, number][] = [[22, 22], [78, 22], [22, 78], [78, 78]]

// Asset categories data
const assetCategories = [
    {
        title: 'Repositories',
        icon: 'mdi-source-repository',
        platforms: ['GitHub', 'GitLab', 'Bitbucket', 'Azure DevOps'],
        description: 'Track code repositories with branch monitoring, commit history, and developer activity.',
        features: ['Branch protection', 'Commit scanning', 'PR analysis', 'Code quality metrics'],
    },
    {
        title: 'Services and APIs',
        icon: 'mdi-api',
        platforms: ['REST APIs', 'GraphQL', 'Microservices', 'Serverless'],
        description: 'Monitor running services with health checks, performance metrics, and dependency tracking.',
        features: ['Health monitoring', 'API versioning', 'Performance tracking', 'Dependency mapping'],
    },
    {
        title: 'Containers',
        icon: 'mdi-docker',
        platforms: ['Docker', 'Kubernetes', 'Podman', 'Containerd'],
        description: 'Secure container images and runtime environments with vulnerability scanning.',
        features: ['Image scanning', 'Runtime monitoring', 'Compliance checking', 'Registry integration'],
    },
    {
        title: 'Infrastructure',
        icon: 'mdi-server',
        platforms: ['AWS', 'GCP', 'Azure', 'On-premise'],
        description: 'Monitor cloud and on-premise infrastructure with configuration management.',
        features: ['Resource monitoring', 'Config drift detection', 'Cost optimization', 'Access control'],
    },
    {
        title: 'Packages and libraries',
        icon: 'mdi-package-variant',
        platforms: ['NPM', 'PyPI', 'Maven', 'NuGet'],
        description: 'Track dependencies and libraries with vulnerability and license analysis.',
        features: ['Dependency scanning', 'License compliance', 'Version tracking', 'Security advisories'],
    },
    {
        title: 'Cloud resources',
        icon: 'mdi-cloud',
        platforms: ['S3', 'Lambda', 'Cloud Run', 'Functions'],
        description: 'Manage cloud-native resources with security posture and compliance monitoring.',
        features: ['Security policies', 'Access monitoring', 'Compliance scanning', 'Cost tracking'],
    },
]

// Discovery methods data
const discoveryMethods = [
    {
        title: 'Automated discovery',
        description: 'Continuously scan your infrastructure for new assets and changes',
        features: ['Network scanning', 'Cloud API integration', 'CI/CD hooks', 'Real-time updates'],
        icon: 'mdi-radar',
    },
    {
        title: 'Integration-based',
        description: 'Use the tools and platforms you already run to discover and track assets',
        features: ['GitHub App', 'Cloud connectors', 'SIEM integration', 'Webhook endpoints'],
        icon: 'mdi-puzzle-outline',
    },
    {
        title: 'Manual registration',
        description: 'Register custom assets and legacy systems not covered by automation',
        features: ['Bulk import', 'CSV upload', 'REST API', 'Custom metadata'],
        icon: 'mdi-pencil-plus',
    },
    {
        title: 'Dependency mapping',
        description: 'Discover assets through their relationships and dependencies',
        features: ['Service mesh', 'Package analysis', 'Call graph', 'Data flow mapping'],
        icon: 'mdi-graph-outline',
    },
]

// Intelligence features data
const intelligenceFeatures = [
    {
        title: 'Risk scoring',
        description: 'Dynamic risk assessment based on vulnerabilities, exposure, and business impact',
        metrics: ['CVSS integration', 'EPSS scoring', 'Business criticality', 'Exposure analysis'],
        icon: 'mdi-speedometer',
    },
    {
        title: 'Vulnerability correlation',
        description: 'Link vulnerabilities across assets to understand blast radius and impact',
        metrics: ['Cross-asset analysis', 'Exploit chains', 'Impact propagation', 'Remediation planning'],
        icon: 'mdi-link-variant',
    },
    {
        title: 'Business impact',
        description: 'Assess security findings in the context of business operations and priorities',
        metrics: ['Revenue impact', 'User exposure', 'Compliance risk', 'Operational criticality'],
        icon: 'mdi-chart-line',
    },
    {
        title: 'Compliance mapping',
        description: 'Automatically map assets to compliance frameworks and requirements',
        metrics: ['PCI DSS', 'SOC 2', 'HIPAA', 'ISO 27001'],
        icon: 'mdi-shield-check',
    },
]

const lifecycleSteps = [
    'Automatic discovery and registration',
    'Real-time monitoring and updates',
    'Security analysis and risk assessment',
    'Compliance mapping and reporting',
    'Lifecycle tracking and deprecation',
]

const timelineEvents = [
    { time: '2h ago', event: 'New container discovered' },
    { time: '1d ago', event: 'Vulnerability scan completed' },
    { time: '3d ago', event: 'Compliance check passed' },
    { time: '1w ago', event: 'Asset registered' },
]

// FAQ data
const faqs: FaqItem[] = ASSETS_PAGE.faq
</script>

<template>
    <SeoPageLayout
        :title="ASSETS_PAGE.title"
        :description="ASSETS_PAGE.description"
        :keywords="ASSETS_PAGE.keywords"
    >
        <div class="as-page assets-public">
            <MkHero
                eyebrow="Asset intelligence"
                :lede="ASSETS_PAGE.lede"
                :docs-href="DOCS.assets"
                docs-label="Asset relationship docs"
                docs-track="docs_assets"
            >
                <template #title>
                    Asset-centric security <em>intelligence platform</em>
                </template>
                <template #actions>
                    <GetDemoButton location="assets_hero" />
                    <RouterLink
                        to="/resolve/register"
                        class="mk-hero-btn mk-hero-btn--sand"
                        @click="ga4.trackEvent('cta_click', { button_location: 'hero', button_text: 'Start Free Trial', page: 'assets' })"
                    >
                        Start free trial
                    </RouterLink>
                </template>
                <template #visual>
                    <div class="as-hero-panel">
                        <div
                            class="as-net"
                            role="img"
                            aria-label="An asset hub linked to repositories, containers, services and infrastructure"
                        >
                            <svg
                                class="as-net__lines"
                                viewBox="0 0 100 100"
                                preserveAspectRatio="none"
                                aria-hidden="true"
                            >
                                <line
                                    v-for="end in spokeEnds"
                                    :key="end.join()"
                                    x1="50"
                                    y1="50"
                                    :x2="end[0]"
                                    :y2="end[1]"
                                />
                            </svg>
                            <div class="as-net__node as-net__node--central">
                                <VIcon size="40">
                                    mdi-database
                                </VIcon>
                                <span>Assets</span>
                            </div>
                            <div
                                v-for="node in heroNodes"
                                :key="node.key"
                                class="as-net__node"
                                :class="`as-net__node--${node.key}`"
                            >
                                <VIcon size="26">
                                    {{ node.icon }}
                                </VIcon>
                                <span>{{ node.label }}</span>
                            </div>
                        </div>
                    </div>
                </template>
            </MkHero>

            <!-- Product screenshots -->
            <MarketingShowcase
                id="in-the-console"
                :shots="assetsShots"
                eyebrow="In the Resolve Platform"
                headline="Every repository, package and finding on one graph"
                lede="The tech stack graph links repositories to the packages, services and findings they connect to. Open a node to see its evidence and neighbours."
                tone="sand"
            />

            <!-- Asset categories -->
            <MkBand id="coverage">
                <header class="mk-head reveal-on-scroll">
                    <span class="mk-ey">Asset coverage</span>
                    <h2 class="mk-h2">
                        Comprehensive asset coverage
                    </h2>
                    <p class="mk-lede">
                        Track and secure every type of digital asset across your technology stack
                    </p>
                </header>

                <div class="mk-g3">
                    <div
                        v-for="category in assetCategories"
                        :key="category.title"
                        class="mk-card as-card asset-category-card reveal-on-scroll"
                        @click="ga4.trackEvent('feature_card_click', {
                            feature_name: slug(category.title),
                            section: 'asset_categories',
                            page: 'assets'
                        })"
                    >
                        <span class="as-card__top">
                            <VIcon
                                :icon="category.icon"
                                size="28"
                                class="as-card__icon"
                            />
                        </span>
                        <h3 class="mk-card__title">
                            {{ category.title }}
                        </h3>
                        <span class="mk-card__desc">{{ category.description }}</span>

                        <span class="as-card__label">Supported platforms</span>
                        <span class="as-card__pills">
                            <span
                                v-for="platform in category.platforms"
                                :key="platform"
                                class="as-tag"
                            >{{ platform }}</span>
                        </span>

                        <span class="as-card__label">Key features</span>
                        <ul class="as-list">
                            <li
                                v-for="feature in category.features"
                                :key="feature"
                            >
                                {{ feature }}
                            </li>
                        </ul>
                    </div>
                </div>
            </MkBand>

            <!-- Asset discovery -->
            <MkBand id="discovery">
                <header class="mk-head reveal-on-scroll">
                    <span class="mk-ey">Discovery</span>
                    <h2 class="mk-h2">
                        Intelligent asset discovery
                    </h2>
                    <p class="mk-lede">
                        Automatically discover and track assets across your entire infrastructure
                    </p>
                </header>

                <div class="mk-g2">
                    <div
                        v-for="method in discoveryMethods"
                        :key="method.title"
                        class="mk-card as-card discovery-method-card reveal-on-scroll"
                        @click="ga4.trackEvent('feature_card_click', {
                            feature_name: slug(method.title),
                            section: 'discovery_methods',
                            page: 'assets'
                        })"
                    >
                        <VIcon
                            :icon="method.icon"
                            size="28"
                            class="as-card__icon"
                        />
                        <h3 class="mk-card__title">
                            {{ method.title }}
                        </h3>
                        <span class="mk-card__desc">{{ method.description }}</span>
                        <ul class="as-list">
                            <li
                                v-for="feature in method.features"
                                :key="feature"
                            >
                                {{ feature }}
                            </li>
                        </ul>
                    </div>
                </div>
            </MkBand>

            <!-- Asset intelligence -->
            <MkBand
                id="intelligence"
                tone="ink"
            >
                <header class="mk-head reveal-on-scroll">
                    <span class="mk-ey mk-ey--mint">Intelligence</span>
                    <h2 class="mk-h2 mk-h2--on-dark">
                        Asset security intelligence
                    </h2>
                    <p class="mk-lede mk-lede--on-dark">
                        Advanced analytics and insights for comprehensive asset security management
                    </p>
                </header>

                <div class="mk-g4">
                    <div
                        v-for="intelligence in intelligenceFeatures"
                        :key="intelligence.title"
                        class="mk-card mk-card--dark as-card intelligence-card reveal-on-scroll"
                        @click="ga4.trackEvent('feature_card_click', {
                            feature_name: slug(intelligence.title),
                            section: 'intelligence_features',
                            page: 'assets'
                        })"
                    >
                        <VIcon
                            :icon="intelligence.icon"
                            size="28"
                            class="as-card__icon as-card__icon--dark"
                        />
                        <h3 class="mk-card__title">
                            {{ intelligence.title }}
                        </h3>
                        <span class="mk-card__desc">{{ intelligence.description }}</span>
                        <span class="as-card__label as-card__label--dark">Key metrics</span>
                        <span class="as-card__pills">
                            <span
                                v-for="metric in intelligence.metrics"
                                :key="metric"
                                class="mk-pill mk-pill--line"
                            >{{ metric }}</span>
                        </span>
                    </div>
                </div>
            </MkBand>

            <!-- Asset lifecycle -->
            <MkBand id="lifecycle">
                <div class="mk-split">
                    <div class="mk-split__text reveal-on-scroll">
                        <span class="mk-ey">Lifecycle</span>
                        <h2 class="mk-h2">
                            Complete asset lifecycle management
                        </h2>
                        <ol class="as-steps">
                            <li
                                v-for="(step, index) in lifecycleSteps"
                                :key="step"
                                class="as-steps__item"
                            >
                                <span class="as-steps__n">{{ index + 1 }}</span>
                                <span class="mk-body">{{ step }}</span>
                            </li>
                        </ol>

                        <div class="mk-actions">
                            <RouterLink
                                to="/resolve/register"
                                class="mk-btn mk-btn--ink"
                                @click="ga4.trackEvent('cta_click', { button_location: 'lifecycle_section', button_text: 'Start Asset Discovery', page: 'assets' })"
                            >
                                Start asset discovery
                            </RouterLink>
                            <RouterLink
                                to="/inventory"
                                class="mk-btn mk-btn--line"
                                @click="ga4.trackEvent('cta_click', { button_location: 'lifecycle_section', button_text: 'View Asset Inventory', page: 'assets' })"
                            >
                                View asset inventory
                            </RouterLink>
                        </div>
                    </div>
                    <div class="mk-split__media reveal-on-scroll">
                        <div class="mk-panel as-timeline lifecycle-visualization">
                            <div class="as-timeline__head">
                                <VIcon
                                    size="28"
                                    class="as-card__icon"
                                >
                                    mdi-timeline-clock
                                </VIcon>
                                <h3 class="mk-h3 mk-h3--card">
                                    Asset timeline
                                </h3>
                            </div>
                            <ol class="as-timeline__items">
                                <li
                                    v-for="event in timelineEvents"
                                    :key="event.event"
                                    class="as-timeline__item"
                                >
                                    <span class="as-timeline__time">{{ event.time }}</span>
                                    <span class="as-timeline__event">{{ event.event }}</span>
                                </li>
                            </ol>
                        </div>
                    </div>
                </div>
            </MkBand>

            <MkFaq
                :items="faqs"
                eyebrow="Asset discovery and management"
                title="Frequently asked questions"
            />

            <MkCta
                eyebrow="Asset intelligence"
                lede="Start your comprehensive asset inventory today and gain complete visibility into your digital infrastructure."
                location="assets_bottom"
                :docs-href="DOCS.assets"
                docs-label="Asset relationship documentation"
                docs-track="docs_assets_footer"
            >
                <template #title>
                    Ready to discover <em>your assets?</em>
                </template>
                <template #actions>
                    <RouterLink
                        to="/resolve/register"
                        class="mk-cta__btn mk-cta__btn--sand"
                        @click="ga4.trackEvent('cta_click', { button_location: 'bottom_section', button_text: 'Start Asset Discovery', page: 'assets' })"
                    >
                        Start asset discovery
                    </RouterLink>
                    <RouterLink
                        to="/inventory"
                        class="mk-cta__btn mk-cta__btn--ghost"
                        @click="ga4.trackEvent('cta_click', { button_location: 'bottom_section', button_text: 'View Demo Inventory', page: 'assets' })"
                    >
                        View demo inventory
                    </RouterLink>
                </template>
            </MkCta>
        </div>
    </SeoPageLayout>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;

.as-page {
    @include mk.root;
    @include mk.all;
    @include mk.reveal;
}

// ── Hero visual ───────────────────────────────────────────────────────────────
.as-hero-panel {
    padding: 24px;
    border-radius: 16px;
    background: color-mix(in srgb, var(--vx-white) 3%, transparent);
    border: 1px solid color-mix(in srgb, var(--vx-white) 8%, transparent);
    box-shadow: mk.$frame-shadow;
}

.as-net {
    position: relative;
    width: 100%;
    max-width: 400px;
    aspect-ratio: 1;
    margin: 0 auto;
    color: var(--vx-mint);
}

.as-net__lines {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;

    line {
        stroke: currentColor;
        stroke-opacity: 0.4;
        stroke-width: 0.5;
        stroke-dasharray: 2 2;
        vector-effect: non-scaling-stroke;
    }
}

.as-net__node {
    position: absolute;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 6px;
    padding: 12px 14px;
    transform: translate(-50%, -50%);
    border-radius: 12px;
    background: var(--vx-ink-3);
    border: 1px solid var(--vx-mint-30);
    color: var(--vx-mint);
    animation: as-float 4s ease-in-out infinite;

    span {
        font-family: mk.$mono;
        font-size: 11px;
        letter-spacing: 0.12em;
        text-transform: uppercase;
        color: var(--vx-bone);
    }

    &--central {
        top: 50%;
        left: 50%;
        z-index: 2;
        padding: 18px 20px;
        border-color: var(--vx-mint-80);
        animation: none;
    }

    &--repo { top: 22%; left: 22%; }
    &--container { top: 22%; left: 78%; animation-delay: 1s; }
    &--service { top: 78%; left: 22%; animation-delay: 2s; }
    &--infra { top: 78%; left: 78%; animation-delay: 3s; }

    @media (prefers-reduced-motion: reduce) { animation: none; }
}

@keyframes as-float {
    0%, 100% { margin-top: 0; }
    50% { margin-top: -8px; }
}

// ── Cards ─────────────────────────────────────────────────────────────────────
.as-card {
    width: 100%;
    font: inherit;
    text-align: left;
    cursor: pointer;
    transition: transform 0.2s ease, box-shadow 0.2s ease;

    &:hover { transform: translateY(-2px); box-shadow: var(--shadow-pop); }

    @media (prefers-reduced-motion: reduce) {
        transition: none;

        &:hover { transform: none; }
    }

    .mk-card__title { margin-top: 14px; }
}

.as-card__top {
    display: flex;
    align-items: center;
    justify-content: space-between;
}

.as-card__icon {
    color: var(--vx-mint-strong);

    &--dark { color: var(--vx-mint); }
}

.as-card__label {
    display: block;
    margin: 18px 0 8px;
    font-family: mk.$mono;
    font-size: 11px;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: var(--vx-fg-muted);

    &--dark { color: mk.$on-dark-faint; }
}

.as-card__pills {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
}

// Platform names keep their case.
.as-tag {
    display: inline-block;
    padding: 3px 10px;
    border-radius: 999px;
    border: 1px solid mk.$hair;
    font-family: mk.$mono;
    font-size: 12px;
    color: var(--vx-ink);
}

.as-list {
    list-style: none;
    margin: 14px 0 0;
    padding: 0;

    li {
        position: relative;
        padding-left: 16px;
        margin-bottom: 4px;
        font-size: 14px;
        line-height: 1.5;
        color: var(--vx-fg-muted);

        &::before {
            content: '';
            position: absolute;
            left: 0;
            top: 0.6em;
            width: 6px;
            height: 6px;
            border-radius: 999px;
            background: var(--vx-mint-strong);
        }
    }
}

// ── Lifecycle ─────────────────────────────────────────────────────────────────
.as-steps {
    list-style: none;
    margin: 28px 0 0;
    padding: 0;
}

.as-steps__item {
    display: flex;
    align-items: center;
    gap: 14px;
    padding: 12px 0;
    border-bottom: 1px solid mk.$hair-soft;
}

.as-steps__n {
    flex-shrink: 0;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 32px;
    height: 32px;
    border-radius: 999px;
    border: 1px solid mk.$hair;
    font-family: mk.$mono;
    font-size: 13px;
    color: mk.$mint-on-light;
}

.as-timeline__head {
    display: flex;
    align-items: center;
    gap: 12px;
    margin-bottom: 24px;
}

.as-timeline__items {
    position: relative;
    list-style: none;
    margin: 0;
    padding: 0 0 0 24px;

    &::before {
        content: '';
        position: absolute;
        left: 5px;
        top: 6px;
        bottom: 6px;
        width: 2px;
        background: mk.$hair;
    }
}

.as-timeline__item {
    position: relative;
    display: flex;
    flex-direction: column;
    gap: 2px;
    margin-bottom: 22px;

    &:last-child { margin-bottom: 0; }

    &::before {
        content: '';
        position: absolute;
        left: -24px;
        top: 4px;
        width: 12px;
        height: 12px;
        border-radius: 999px;
        background: var(--vx-mint-strong);
        border: 2px solid var(--vx-white);
    }
}

.as-timeline__time {
    font-family: mk.$mono;
    font-size: 12px;
    color: var(--vx-fg-muted);
}

.as-timeline__event {
    font-size: 15px;
    color: var(--vx-ink);
}
</style>
