<script setup lang="ts">
import SeoPageLayout from '@/components/SeoPageLayout.vue'
import { useGA4 } from '@shared/ga4-client'
import { nextTick, onMounted, onUnmounted, ref } from 'vue'
import MarketingShowcase, { type ShowcaseShot } from '@/components/marketing/marketing-showcase.vue'
import MkBand from '@/components/marketing/mk-band.vue'
import MkCta from '@/components/marketing/mk-cta.vue'
import MkHero from '@/components/marketing/mk-hero.vue'
import { DOCS } from '@/shared/docs-links'

const aiBomShots: ShowcaseShot[] = [
    { name: 'ai-inventory-v2', alt: 'The AI Inventory page in the Resolve Platform. A summary row counts repositories, tools, MCP servers and models, and tabs switch between declared, observed and compliance views. Below it, each repository lists the tools, SDKs and models found in its latest snapshot.' },
    { name: 'ai-inventory-detail-spot-v2', width: 2400, height: 1688, alt: 'An AI inventory snapshot for one repository in the Resolve Platform. Tiles count components, AI agents, SDKs, models and evidence. Below, filters show what the AI Firewall allows, denies and leaves ungoverned, then the AI coding agents found with their publisher and file evidence, and the AI SDKs and frameworks, such as the Vercel AI SDK.' },
]

const ga4 = useGA4()
const trackCrossLink = (target: string): void => {
    ga4.trackInteraction('cross_link_click', 'navigation', target)
}

const trackCta = (target: string): void => {
    ga4.trackInteraction('cta_click', 'engagement', target)
}

interface Pass {
    cap: string
    title: string
    desc: string
}

const passes: Pass[] = [
    {
        cap: 'Environment',
        title: 'Which providers this machine is configured for',
        desc: 'Provider and tool environment variable names are recorded. The values are never read, so an inventory can be produced on a developer laptop or a build runner without touching a single credential.',
    },
    {
        cap: 'Filesystem',
        title: 'The agent configuration nobody thinks of as code',
        desc: 'Tool configuration directories, instruction files, ignore files, skills, hooks, plugins, steering files, memory, prompts, agent definitions, custom commands and marketplace manifests. This is where an agent gets its permissions, and it is usually committed.',
    },
    {
        cap: 'Source',
        title: 'SDK calls and the models they name',
        desc: 'Model names are extracted by anchoring on the SDK parameter rather than matching a list of known models, so a model released after your scanner was built is still captured.',
    },
    {
        cap: 'Commits',
        title: 'Agents that leave no trace in the working tree',
        desc: 'Commit history is matched against author and committer identity and message conventions: co-author trailers, session markers and agent bot accounts. It is the only pass that finds an agent which touched the repository and left nothing behind.',
    },
    {
        cap: 'Infrastructure',
        title: 'The servers and services that run models',
        desc: 'Kubernetes manifests, compose files, Dockerfiles and Terraform are read for serving runtimes, vector databases, training frameworks, GPU requests and managed AI services.',
    },
]

const observeReveal = (): void => {
    const observer = new IntersectionObserver(entries => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('revealed')
                observer.unobserve(entry.target)
            }
        })
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' })

    document.querySelectorAll('.reveal-on-scroll').forEach(el => observer.observe(el))
}

onMounted(() => {
    ga4.trackPageView('/features/ai-bom')
    nextTick(() => observeReveal())

    const script = document.createElement('script')

    script.type = 'application/ld+json'
    script.textContent = JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'SoftwareApplication',
        '@id': 'https://www.vulnes.is/features/ai-bom#software',
        name: 'Vulnesis AI Bill of Materials',
        applicationCategory: 'SecurityApplication',
        operatingSystem: 'Cross-platform',
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD', description: 'Free tier available' },
        featureList: [
            'AI coding agent and assistant discovery',
            'AI SDK and library detection',
            'Model name extraction from source',
            'Commit history agent attribution',
            'Inference infrastructure detection in container and Kubernetes manifests',
            'CycloneDX AI bill of materials output',
        ],
    })
    document.head.appendChild(script)
})

onUnmounted(() => {
    const script = document.head.querySelector('script[type="application/ld+json"]')

    if (script) script.remove()
})
</script>

<template>
    <SeoPageLayout
        title="AI Bill of Materials: an inventory of the AI already in your codebase"
        description="Vulnesis discovers AI coding agents, assistants, SDKs, models and inference infrastructure across five evidence passes, and emits a CycloneDX AI bill of materials. Environment variable names only, never values."
        keywords="AI BOM, AI bill of materials, CycloneDX AIBOM, AI inventory, AI coding agents, LLM SDK detection, model inventory, EU AI Act, ISO 42001, NIST AI RMF, vulnesis aibom"
    >
        <div class="aib-page">
            <MkHero eyebrow="AI bill of materials">
                <template #title>
                    You already ship an SBOM.<br>
                    <span class="text-accent">Now do the same for the AI.</span>
                </template>
                <template #lede>
                    <p class="mk-hero__lede hero-sub">
                        Agents, assistants, SDKs and models arrived in your repository without a procurement
                        process. <code>vulnesis aibom</code> produces the inventory that an
                        <strong>EU AI Act, ISO 42001 or NIST AI RMF question actually asks for</strong>.
                    </p>
                    <pre class="hero-cmd"><code><span class="t-prompt">$</span> vulnesis aibom</code></pre>
                </template>
                <template #actions>
                    <a
                        :href="DOCS.aibom"
                        target="_blank"
                        rel="noopener noreferrer"
                        class="mk-hero-btn mk-hero-btn--sand"
                        @click="trackCrossLink('docs_aibom')"
                    >
                        Read the catalogue
                    </a>
                    <RouterLink
                        to="/compare/sbom-cbom-aibom"
                        class="mk-hero-btn mk-hero-btn--mint"
                        @click="trackCrossLink('/compare/sbom-cbom-aibom')"
                    >
                        Compare SBOM, CBOM and AI-BOM
                    </RouterLink>
                </template>
            </MkHero>

            <!-- Product screenshots -->
            <MarketingShowcase
                id="in-the-console"
                :shots="aiBomShots"
                eyebrow="In the Resolve Platform"
                headline="The inventory, next to everything else you triage"
                lede="The same AI inventory renders in Resolve: declared tools and SDKs per repository, what scans observed, and the compliance lens for the report you owe."
                tone="sand"
            />

            <!-- Passes -->
            <MkBand id="passes">
                <div class="sf-head">
                    <p class="eyebrow reveal-on-scroll">
                        Evidence passes
                    </p>
                    <h2 class="section-headline reveal-on-scroll">
                        Five passes, because one is never enough
                    </h2>
                    <p class="section-sub reveal-on-scroll">
                        A dependency scan finds the SDK and stops. It misses the agent configured through a
                        dotfile, the model named in a string literal, and the agent that pushed a commit and
                        left nothing else behind.
                    </p>
                </div>
                <div class="mk-g2">
                    <div
                        v-for="pass in passes"
                        :key="pass.cap"
                        class="sf-card reveal-on-scroll"
                    >
                        <p class="sf-card__cap">
                            {{ pass.cap }}
                        </p>
                        <h3 class="sf-card__title">
                            {{ pass.title }}
                        </h3>
                        <p class="sf-card__desc">
                            {{ pass.desc }}
                        </p>
                    </div>
                </div>
            </MkBand>

            <!-- Infrastructure -->
            <MkBand
                id="infrastructure"
                tone="ink"
            >
                <div class="sf-head">
                    <p class="eyebrow eyebrow--light reveal-on-scroll">
                        Infrastructure
                    </p>
                    <h2 class="section-headline section-headline--light reveal-on-scroll">
                        An inference server is an AI asset
                    </h2>
                    <p class="section-sub section-sub--light reveal-on-scroll">
                        The AI in an estate is not only the code that calls an API. Vulnesis reads container,
                        Compose, Kubernetes and Helm manifests for the things that serve models.
                    </p>
                </div>
                <ul class="sf-facts reveal-on-scroll">
                    <li class="sf-fact">
                        <span class="sf-fact__key">Serving images</span>
                        <p class="sf-fact__val">
                            Inference and serving images recognised by reference, covering the widely
                            deployed servers, gateways and orchestrators as well as the local runtimes
                            developers install without telling anyone.
                        </p>
                    </li>
                    <li class="sf-fact">
                        <span class="sf-fact__key">Custom resources</span>
                        <p class="sf-fact__val">
                            Kubernetes custom resources that embed a pod template, so a model served by an
                            operator is not invisible just because it does not look like a Deployment.
                        </p>
                    </li>
                    <li class="sf-fact">
                        <span class="sf-fact__key">Accelerators</span>
                        <p class="sf-fact__val">
                            GPU and accelerator resource requests, which are a reliable signal that a
                            workload is doing inference or training whatever its name suggests.
                        </p>
                    </li>
                    <li class="sf-fact">
                        <span class="sf-fact__key">Data sources</span>
                        <p class="sf-fact__val">
                            Volume mounts classified by what they carry, so the inventory records where a
                            model gets its weights and its context from.
                        </p>
                    </li>
                </ul>
            </MkBand>

            <!-- Output and privacy -->
            <MkBand id="output">
                <div class="sf-head">
                    <p class="eyebrow reveal-on-scroll">
                        Output
                    </p>
                    <h2 class="section-headline reveal-on-scroll">
                        CycloneDX, validated against the schema
                    </h2>
                    <p class="section-sub reveal-on-scroll">
                        Tools become applications, SDKs become libraries, and models become machine learning
                        model components with a model card. It is a standard document, so it goes wherever your
                        SBOM already goes.
                    </p>
                </div>
                <div class="sf-limits reveal-on-scroll">
                    <p class="sf-limits__title">
                        What it does not collect
                    </p>
                    <ul class="sf-limits__list">
                        <li>Environment variable values are never read. Only the names are recorded, because the name is what tells you a provider is configured.</li>
                        <li>Prompts, conversations and completions are not collected. This is a static inventory of what exists, not a record of what anyone asked.</li>
                        <li>The catalogue that drives detection is embedded and can be replaced or extended at runtime, so a tool your organisation built in house can be recognised too.</li>
                    </ul>
                </div>
            </MkBand>

            <!-- Related -->
            <MkBand flush>
                <p class="sf-related reveal-on-scroll">
                    A static inventory pairs with runtime observation:
                    <RouterLink
                        to="/features/ai-firewall"
                        class="sf-inline-link"
                        @click="trackCrossLink('/features/ai-firewall')"
                    >
                        the AI firewall
                    </RouterLink>
                    records the models an estate is actually configured to reach. Inference images inside a
                    deployment are also read by
                    <RouterLink
                        to="/features/container-scanning"
                        class="sf-inline-link"
                        @click="trackCrossLink('/features/container-scanning')"
                    >
                        container scanning
                    </RouterLink>, and the cryptography beside them by
                    <RouterLink
                        to="/features/cbom"
                        class="sf-inline-link"
                        @click="trackCrossLink('/features/cbom')"
                    >
                        the cryptography bill of materials
                    </RouterLink>.
                </p>
            </MkBand>

            <MkCta
                eyebrow="AI bill of materials"
                lede="One command, no configuration, and a CycloneDX document at the end of it."
                location="ai_bom_bottom"
            >
                <template #title>
                    Find out what AI is <em>already in the repository</em>
                </template>
                <template #actions>
                    <RouterLink
                        to="/resolve/register"
                        class="mk-cta__btn mk-cta__btn--sand"
                        @click="trackCta('ai_bom_bottom')"
                    >
                        Get a free API key
                    </RouterLink>
                    <RouterLink
                        to="/articles/announcing-ai-bom"
                        class="mk-cta__btn mk-cta__btn--ghost"
                        @click="trackCrossLink('/articles/announcing-ai-bom')"
                    >
                        Read the announcement
                    </RouterLink>
                    <a
                        :href="DOCS.aibom"
                        target="_blank"
                        rel="noopener noreferrer"
                        class="sf-docs-link"
                        @click="trackCrossLink('docs_aibom_footer')"
                    >
                        Detection catalogue and flag reference
                    </a>
                </template>
            </MkCta>
        </div>
    </SeoPageLayout>
</template>

<style lang="scss" scoped>
@use "@styles/scanner-feature" as sf;

.aib-page {
    @include sf.scanner-feature-page;
}
</style>
