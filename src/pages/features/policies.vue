<script setup lang="ts">
// eslint-disable-next-line lines-around-comment
// Public SEO page: contextual prioritisation policy engine
import SeoPageLayout from '@/components/SeoPageLayout.vue'
import { POLICIES_PAGE } from '@shared/legacy-feature-pages'
import { nextTick, onBeforeUnmount, onMounted } from 'vue'
import MarketingShowcase, { type ShowcaseShot } from '@/components/marketing/marketing-showcase.vue'
import MkBand from '@/components/marketing/mk-band.vue'
import MkCta from '@/components/marketing/mk-cta.vue'
import MkFaq, { type FaqItem } from '@/components/marketing/mk-faq.vue'
import MkHero from '@/components/marketing/mk-hero.vue'
import { DOCS } from '@/shared/docs-links'

const policiesShots: ShowcaseShot[] = [
    { name: 'triage-policy-spot-v2', width: 2400, height: 1688, alt: 'The Remediation Policy page in the Resolve Platform. It shows the standard in force and cards for published standards such as a baseline CVSS policy, CISA BOD 19-02, Essential Eight and FedRAMP, each with days to remediate by severity and an adopt button.' },
    { name: 'suppression-policies-spot-v2', width: 2400, height: 1688, alt: 'The Suppression Policies page in the Resolve Platform. A chart shows when rules expire by month, beside a panel of what the rules cover. Below it, filters for active, expiring in 14 days, expired and inactive rules sit above a table of rules grouped by repository.' },
]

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

    document.querySelectorAll(`.pol-page .reveal-on-scroll`).forEach(el => observer?.observe(el))
}

onMounted(() => {
    nextTick(() => observeReveal())
})

onBeforeUnmount(() => {
    observer?.disconnect()
})

// Policy types data: business-outcome focused
const policyTypes = [
    {
        title: 'Risk-based decisions',
        icon: 'mdi-shield-alert',
        description: 'Turns raw findings into ranked, business-aware actions using SSVC, EPSS and real-world exploit signals.',
        rules: ['Outcome first, not scores', 'Exploit intelligence aware', 'Asset criticality and data class', 'Noise removal at scale'],
        useCase: 'Teams work the few items that move enterprise risk',
    },
    {
        title: 'Prioritization presets',
        icon: 'mdi-format-list-numbered',
        description: 'One-click adoption of proven playbooks: Baseline CVSS, NIST SP 800-40, FedRAMP, Essential 8, CISA BOD 19-02.',
        rules: ['Selectable policy packs', 'Consistent decisions across orgs', 'Audit-ready defaults', 'Easy tailoring per portfolio'],
        useCase: 'Rapid standardization without months of process design',
    },
    {
        title: 'SLAs and risk windows',
        icon: 'mdi-clock-alert',
        description: 'Time commitments adapt to likelihood, impact and exposure. Windows shorten automatically as risk increases.',
        rules: ['Dynamic due dates', 'Service tier awareness', 'Graceful exceptions', 'Auto re-evaluation'],
        useCase: 'Reliable delivery against policy without manual chasing',
    },
    {
        title: 'Queue orchestration',
        icon: 'mdi-clipboard-text-clock',
        description: 'Smart queues group, deduplicate and route work to the right backlog with clear next steps.',
        rules: ['Bulk triage', 'Duplicate suppression', 'Ownership routing', 'Change tracking'],
        useCase: 'Backlogs shrink; focus shifts to resolution not sorting',
    },
    {
        title: 'Exception governance',
        icon: 'mdi-shield-off',
        description: 'Measured risk acceptance with expiry, review cycles and automatic re-validation as context changes.',
        rules: ['Timed waivers', 'Reason codes', 'Evidence attached', 'Renewal workflows'],
        useCase: 'Transparency for every deferral without spreadsheet sprawl',
    },
    {
        title: 'Explainable outcomes',
        icon: 'mdi-text-box-check',
        description: 'Every decision carries a plain-language "why", the data used, and an auditable trail for reporting.',
        rules: ['Decision evidence', 'Consistent narratives', 'Regulatory reporting ready', 'Non-repudiation'],
        useCase: 'Confidence in automation with zero black boxes',
    },
]

// Decision engine features: why it's different
const engineFeatures = [
    {
        title: 'Evidence mapping',
        description: 'Connects findings to organizational context: repositories, services, data classes and asset criticality, not just scores.',
        capabilities: ['Context-aware ranking', 'Ownership discovery', 'Crown-jewel awareness', 'Signal fusion (CVSS, EPSS, KEV)'],
        icon: 'mdi-family-tree',
    },
    {
        title: 'Field matching studio',
        description: 'Point-and-click mapping for any source format; define matching rules and defaults without pipelines or scripts.',
        capabilities: ['Drag-to-map fields', 'Rule-based matching', 'Defaults and fallbacks', 'Reusable mappings'],
        icon: 'mdi-tune-variant',
    },
    {
        title: 'Explainable automation',
        description: 'Every decision includes the rationale, inputs and policy path taken, so stakeholders see precisely why it matters.',
        capabilities: ['Plain-language reason', 'Policy path trace', 'Change history', 'One-click export for reports'],
        icon: 'mdi-text-box-search',
    },
    {
        title: 'AI/LLM triage',
        description: 'Language models evaluate ambiguous findings and summarize recommended actions under guardrails you control.',
        capabilities: ['Structured prompts', 'Bounded outputs', 'Bias controls', 'Human-review when required'],
        icon: 'mdi-robot-outline',
    },
]

// Policy templates: aligned to what ships in the app
const policyTemplates = [
    {
        name: 'AI/LLM Triage',
        description: 'Stakeholder-specific vulnerability categorization powered by language models under strict controls.',
        framework: 'SSVC',
        rules: 10,
        icon: 'mdi-robot-outline',
    },
    {
        name: 'CISA SSVC',
        description: 'Decision model aligned to CISA guidance for consistent, risk-based outcomes.',
        framework: 'SSVC',
        rules: 10,
        icon: 'mdi-shield-alert',
    },
    {
        name: 'Coordinator Triage',
        description: 'CERT/CC coordinator decision methodology for multi-party coordination.',
        framework: 'SSVC',
        rules: 10,
        icon: 'mdi-account-group',
    },
    {
        name: 'Deployer',
        description: 'Deployment-focused model for remediation actions based on reachability and impact.',
        framework: 'SSVC',
        rules: 10,
        icon: 'mdi-rocket-launch',
    },
    {
        name: 'Supplier',
        description: 'Supplier-centric model for upstream package and component decisions.',
        framework: 'SSVC',
        rules: 10,
        icon: 'mdi-cube-outline',
    },
    {
        name: 'NIST SP 800-40',
        description: 'Actionable prioritization aligned with NIST guidance and enterprise remediation cadence.',
        framework: 'Prioritization',
        rules: 8,
        icon: 'mdi-file-certificate',
    },
]

// FAQ data: framed around outcomes
const faqs: FaqItem[] = POLICIES_PAGE.faq
</script>

<template>
    <SeoPageLayout
        :title="POLICIES_PAGE.title"
        :description="POLICIES_PAGE.description"
        :keywords="POLICIES_PAGE.keywords"
    >
        <div class="pol-page policies-public">
            <MkHero
                eyebrow="Contextual prioritisation"
                :lede="POLICIES_PAGE.lede"
                :docs-href="DOCS.remediationPolicy"
                docs-label="Remediation policy docs"
                docs-track="docs_policies"
            >
                <template #title>
                    Apply your business context <em>and GRC frameworks</em>
                </template>
                <template #actions>
                    <RouterLink
                        to="/resolve/register"
                        class="mk-hero-btn mk-hero-btn--sand"
                    >
                        Start policy builder
                    </RouterLink>
                    <RouterLink
                        to="/account/policies"
                        class="mk-hero-btn mk-hero-btn--mint"
                    >
                        View templates
                    </RouterLink>
                </template>
                <template #visual>
                    <div class="pol-hero-panel">
                        <svg
                            class="pol-tree"
                            viewBox="0 0 400 250"
                            role="img"
                            aria-label="A policy decision: CVSS at or above 9.0 is critical; otherwise the next question is whether EPSS is above 0.7"
                        >
                            <path
                                class="pol-tree__edge"
                                d="M200 82 C200 120 100 120 100 158"
                            />
                            <path
                                class="pol-tree__edge"
                                d="M200 82 C200 120 300 120 300 158"
                            />
                            <text
                                class="pol-tree__edge-label"
                                x="128"
                                y="124"
                            >yes</text>
                            <text
                                class="pol-tree__edge-label"
                                x="258"
                                y="124"
                            >no</text>

                            <rect
                                class="pol-tree__node pol-tree__node--root"
                                x="120"
                                y="22"
                                width="160"
                                height="60"
                                rx="12"
                            />
                            <text
                                class="pol-tree__text"
                                x="200"
                                y="58"
                            >CVSS ≥ 9.0?</text>

                            <rect
                                class="pol-tree__node pol-tree__node--crit"
                                x="30"
                                y="158"
                                width="140"
                                height="60"
                                rx="12"
                            />
                            <text
                                class="pol-tree__text pol-tree__text--crit"
                                x="100"
                                y="194"
                            >▲ Critical</text>

                            <rect
                                class="pol-tree__node pol-tree__node--next"
                                x="230"
                                y="158"
                                width="140"
                                height="60"
                                rx="12"
                            />
                            <text
                                class="pol-tree__text pol-tree__text--next"
                                x="300"
                                y="194"
                            >EPSS &gt; 0.7?</text>
                        </svg>
                    </div>
                </template>
            </MkHero>

            <!-- Product screenshots -->
            <MarketingShowcase
                id="in-the-console"
                :shots="policiesShots"
                eyebrow="In the Resolve Platform"
                headline="Standards you can adopt, and suppressions that expire"
                lede="Adopt a published remediation standard as your triage policy, then keep exceptions honest: every suppression rule shows when it expires and what it covers."
                tone="sand"
            />

            <!-- Policy types -->
            <MkBand id="coverage">
                <div
                    itemscope
                    itemtype="https://schema.org/ItemList"
                >
                    <header class="mk-head reveal-on-scroll">
                        <span class="mk-ey">Policy coverage</span>
                        <h2
                            class="mk-h2"
                            itemprop="name"
                        >
                            Comprehensive policy coverage
                        </h2>
                        <p
                            class="mk-lede"
                            itemprop="description"
                        >
                            Policies that reduce risk, protect delivery timelines and eliminate rework
                        </p>
                    </header>

                    <div class="mk-g3">
                        <article
                            v-for="(policyType, index) in policyTypes"
                            :key="policyType.title"
                            class="mk-card pol-card policy-type-card reveal-on-scroll"
                            itemprop="itemListElement"
                            itemscope
                            itemtype="https://schema.org/ListItem"
                        >
                            <meta
                                itemprop="position"
                                :content="String(index + 1)"
                            >
                            <VIcon
                                :icon="policyType.icon"
                                size="28"
                                class="pol-card__icon"
                            />
                            <h3
                                class="mk-card__title"
                                itemprop="name"
                            >
                                {{ policyType.title }}
                            </h3>
                            <p
                                class="mk-card__desc"
                                itemprop="description"
                            >
                                {{ policyType.description }}
                            </p>

                            <span class="pol-card__label">Rule types</span>
                            <ul class="pol-list">
                                <li
                                    v-for="rule in policyType.rules"
                                    :key="rule"
                                >
                                    {{ rule }}
                                </li>
                            </ul>

                            <span class="pol-card__label">Example</span>
                            <p class="pol-card__example">
                                {{ policyType.useCase }}
                            </p>
                        </article>
                    </div>
                </div>
            </MkBand>

            <!-- Decision engine -->
            <MkBand
                id="engine"
                tone="ink"
            >
                <header class="mk-head reveal-on-scroll">
                    <span class="mk-ey mk-ey--mint">Decision engine</span>
                    <h2 class="mk-h2 mk-h2--on-dark">
                        Advanced decision engine
                    </h2>
                    <p class="mk-lede mk-lede--on-dark">
                        Powerful tools for building sophisticated security automation logic
                    </p>
                </header>

                <div class="mk-g2">
                    <article
                        v-for="feature in engineFeatures"
                        :key="feature.title"
                        class="mk-card mk-card--dark pol-card engine-feature-card reveal-on-scroll"
                    >
                        <VIcon
                            :icon="feature.icon"
                            size="28"
                            class="pol-card__icon pol-card__icon--dark"
                        />
                        <h3 class="mk-card__title">
                            {{ feature.title }}
                        </h3>
                        <p class="mk-card__desc">
                            {{ feature.description }}
                        </p>
                        <span class="pol-card__label pol-card__label--dark">Capabilities</span>
                        <ul class="pol-list pol-list--dark">
                            <li
                                v-for="capability in feature.capabilities"
                                :key="capability"
                            >
                                {{ capability }}
                            </li>
                        </ul>
                    </article>
                </div>
            </MkBand>

            <!-- Policy templates -->
            <MkBand id="templates">
                <header class="mk-head reveal-on-scroll">
                    <span class="mk-ey">Templates</span>
                    <h2 class="mk-h2">
                        Decision models and presets
                    </h2>
                    <p class="mk-lede">
                        Start with proven models, then tailor to your environment
                    </p>
                </header>

                <div class="mk-g3">
                    <article
                        v-for="template in policyTemplates"
                        :key="template.name"
                        class="mk-card pol-card template-card reveal-on-scroll"
                    >
                        <div class="pol-card__top">
                            <VIcon
                                :icon="template.icon"
                                size="28"
                                class="pol-card__icon"
                            />
                            <span class="mk-pill">{{ template.rules }} rules</span>
                        </div>
                        <h3 class="mk-card__title">
                            {{ template.name }}
                        </h3>
                        <p class="mk-card__desc">
                            {{ template.description }}
                        </p>
                        <span class="pol-tag">{{ template.framework }}</span>
                    </article>
                </div>
            </MkBand>

            <MkFaq
                :items="faqs"
                eyebrow="Security policy automation"
                title="Frequently asked questions"
            />

            <MkCta
                eyebrow="Contextual prioritisation"
                lede="Start with a preset, tailor with the mapping studio, and ship decisions your organization can trust."
                location="policies_bottom"
                :docs-href="DOCS.remediationPolicy"
                docs-label="Remediation policy documentation"
                docs-track="docs_policies_footer"
            >
                <template #title>
                    Ready to transform <em>vulnerability triage?</em>
                </template>
                <template #actions>
                    <RouterLink
                        to="/resolve/register"
                        class="mk-cta__btn mk-cta__btn--sand"
                    >
                        Start policy builder
                    </RouterLink>
                    <RouterLink
                        to="/account/policies"
                        class="mk-cta__btn mk-cta__btn--ghost"
                    >
                        View templates
                    </RouterLink>
                </template>
            </MkCta>
        </div>
    </SeoPageLayout>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;

.pol-page {
    @include mk.root;
    @include mk.all;
    @include mk.reveal;
}

// ── Hero visual ───────────────────────────────────────────────────────────────
.pol-hero-panel {
    padding: 24px;
    border-radius: 16px;
    background: color-mix(in srgb, var(--vx-white) 3%, transparent);
    border: 1px solid color-mix(in srgb, var(--vx-white) 8%, transparent);
    box-shadow: mk.$frame-shadow;
}

.pol-tree {
    display: block;
    width: 100%;
    height: auto;
}

.pol-tree__edge {
    fill: none;
    stroke: var(--vx-mint);
    stroke-opacity: 0.5;
    stroke-width: 1.5;
    stroke-dasharray: 4 4;
}

.pol-tree__edge-label {
    font-family: mk.$mono;
    font-size: 11px;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    fill: mk.$on-dark-faint;
}

.pol-tree__node {
    fill: var(--vx-ink-3);
    stroke: var(--vx-mint-30);
    stroke-width: 1;

    &--root { stroke: var(--vx-mint-80); }
    &--crit { stroke: var(--vx-coral); }
    &--next { stroke: var(--vx-sand-amber); }
}

.pol-tree__text {
    font-family: mk.$mono;
    font-size: 14px;
    text-anchor: middle;
    fill: var(--vx-cream);

    &--crit { fill: var(--vx-coral); }
    &--next { fill: var(--vx-sand-amber); }
}

// ── Cards ─────────────────────────────────────────────────────────────────────
.pol-card {
    .mk-card__title { margin-top: 14px; }
    .mk-card__desc { margin-bottom: 0; }
}

.pol-card__top {
    display: flex;
    align-items: center;
    justify-content: space-between;
}

.pol-card__icon {
    color: var(--vx-mint-strong);

    &--dark { color: var(--vx-mint); }
}

.pol-card__label {
    display: block;
    margin: 18px 0 8px;
    font-family: mk.$mono;
    font-size: 11px;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: var(--vx-fg-muted);

    &--dark { color: mk.$on-dark-faint; }
}

.pol-card__example {
    margin: 0;
    font-size: 14px;
    line-height: 1.55;
    font-style: italic;
    color: var(--vx-fg-muted);
}

// Framework names keep their case.
.pol-tag {
    display: inline-block;
    margin-top: 14px;
    padding: 3px 10px;
    border-radius: 999px;
    border: 1px solid mk.$hair;
    font-family: mk.$mono;
    font-size: 12px;
    color: var(--vx-ink);
}

.pol-list {
    list-style: none;
    margin: 0;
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

    &--dark li {
        color: var(--vx-fg-on-dark-soft);

        &::before { background: var(--vx-mint); }
    }
}
</style>
