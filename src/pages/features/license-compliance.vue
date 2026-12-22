<script setup lang="ts">
import SeoPageLayout from '@/components/SeoPageLayout.vue'
import { useGA4 } from '@shared/ga4-client'
import { nextTick, onMounted, onUnmounted, ref } from 'vue'
import MarketingShowcase, { type ShowcaseShot } from '@/components/marketing/marketing-showcase.vue'
import MkBand from '@/components/marketing/mk-band.vue'
import MkCta from '@/components/marketing/mk-cta.vue'
import MkHero from '@/components/marketing/mk-hero.vue'
import { DOCS } from '@/shared/docs-links'

const licenseShots: ShowcaseShot[] = [
    { name: 'licenses', alt: 'The Licenses page in the Resolve Platform. A tile counts open licence findings, a weekly chart shows how many were discovered, and a table lists each package with its licence, the repository using it and its triage state.' },
]

const ga4 = useGA4()
const trackCrossLink = (target: string): void => {
    ga4.trackInteraction('cross_link_click', 'navigation', target)
}

const trackCta = (target: string): void => {
    ga4.trackInteraction('cta_click', 'engagement', target)
}

interface Step {
    order: string
    title: string
    desc: string
}

// The resolution cascade, in the order it is tried. Each step is cheaper and
// more authoritative than the one after it.
const cascade: Step[] = [
    { order: '1', title: 'The manifest', desc: 'The licence field the publisher declared, read straight out of package.json, composer.json, Cargo.toml, pyproject.toml and their equivalents.' },
    { order: '2', title: 'The embedded SPDX database', desc: 'Identifiers shipped inside the binary, with OSI approval and FSF free status attached. No network call, and the same answer on an air-gapped runner.' },
    { order: '3', title: 'deps.dev', desc: 'Google\'s open source insights, for packages whose manifest says nothing useful.' },
    { order: '4', title: 'GitHub and the registry API', desc: 'The repository licence and the registry record, which often disagree with each other and are worth reconciling.' },
    { order: '5', title: 'The files on disk', desc: 'LICENSE, COPYING and their variants in the installed package directory, which is the only source when a package declares nothing at all.' },
]

interface Governance {
    cap: string
    title: string
    desc: string
}

const governance: Governance[] = [
    {
        cap: 'Policy',
        title: 'A policy file, not a flag list',
        desc: 'Category assignments, severity per category, and per project overrides live in .vulnetix/license-policy.yaml. The built-in default reproduces the behaviour you had before policies existed, so adopting one never turns a build red for a decision nobody made.',
    },
    {
        cap: 'Exceptions',
        title: 'Exceptions that expire and explain themselves',
        desc: 'An approved exception in .vulnetix/license-exceptions.yaml records who approved it, why, and until when. An expired exception stops applying and says so, rather than quietly becoming permanent.',
    },
    {
        cap: 'Matching',
        title: 'Anchored, so an exception cannot overreach',
        desc: 'Exception names match at path segment boundaries, so an exception for gpl-lib cannot silently cover agpl-lib, which is a stricter licence. Package identifiers are matched with the version stripped, so an exception survives a dependency bump instead of failing open on the next release.',
    },
    {
        cap: 'Reporting',
        title: 'Exempted findings are still findings',
        desc: 'An exempted finding is retained, badged and counted separately. Only the gate ignores it. The report still shows an auditor everything you decided to accept.',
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
    ga4.trackPageView('/features/license-compliance')
    nextTick(() => observeReveal())

    const script = document.createElement('script')

    script.type = 'application/ld+json'
    script.textContent = JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'SoftwareApplication',
        '@id': 'https://www.vulnes.is/features/license-compliance#software',
        name: 'Vulnesis License Compliance',
        applicationCategory: 'SecurityApplication',
        operatingSystem: 'Cross-platform',
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD', description: 'Free tier available' },
        featureList: [
            'SPDX identifier resolution with an embedded licence database',
            'Copyleft and proprietary classification',
            'Declarative licence policy with per project overrides',
            'Auditable, expiring exceptions',
            'Container image, Terraform provider and Nix flake licence resolution',
            'SPDX and CycloneDX output',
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
        title="License Compliance: a policy your legal team can read"
        description="Vulnesis resolves SPDX licences through a five step cascade, classifies copyleft and proprietary terms, and enforces a declarative policy with expiring, auditable exceptions. It also resolves container image, Terraform provider and Nix flake licences."
        keywords="license compliance, SPDX, open source licensing, copyleft, GPL AGPL detection, license policy, license exceptions, SBOM licenses, container image license, vulnesis license"
    >
        <div class="lic-page">
            <MkHero eyebrow="Licence compliance">
                <template #title>
                    Licence findings are a legal question.<br>
                    <span class="text-accent">Answer them like one.</span>
                </template>
                <template #lede>
                    <p class="mk-hero__lede hero-sub">
                        A scanner that prints "GPL detected" has moved the problem, not solved it. Vulnesis
                        resolves the actual identifier, classifies it against
                        <strong>your policy</strong>, and records the exceptions you approved with a date they
                        run out.
                    </p>
                    <pre class="hero-cmd"><code><span class="t-prompt">$</span> vulnesis license <span class="t-flag">--severity</span> high</code></pre>
                </template>
                <template #actions>
                    <a
                        :href="DOCS.license"
                        target="_blank"
                        rel="noopener noreferrer"
                        class="mk-hero-btn mk-hero-btn--sand"
                        @click="trackCrossLink('docs_license')"
                    >
                        Read the command reference
                    </a>
                    <RouterLink
                        to="/features/reports"
                        class="mk-hero-btn mk-hero-btn--mint"
                        @click="trackCrossLink('/features/reports')"
                    >
                        See the compliance reports
                    </RouterLink>
                </template>
            </MkHero>

            <!-- Product screenshots -->
            <MarketingShowcase
                id="in-the-console"
                :shots="licenseShots"
                eyebrow="In the Resolve Platform"
                headline="Licence findings with the package and repository behind them"
                lede="Each finding names the licence, the package that carries it and the repository that ships it, so a review starts from the evidence."
                tone="sand"
            />

            <!-- Resolution -->
            <MkBand id="resolution">
                <div class="sf-head">
                    <p class="eyebrow reveal-on-scroll">
                        Resolution
                    </p>
                    <h2 class="section-headline reveal-on-scroll">
                        Most packages do not tell you their licence properly
                    </h2>
                    <p class="section-sub reveal-on-scroll">
                        A missing field, a free text string, a licence file that disagrees with the manifest.
                        Vulnesis works down a cascade and records which step produced the answer, so a
                        surprising result can be traced rather than argued about.
                    </p>
                </div>
                <ul class="sf-facts reveal-on-scroll">
                    <li
                        v-for="step in cascade"
                        :key="step.order"
                        class="sf-fact"
                    >
                        <span class="sf-fact__key">Step {{ step.order }}</span>
                        <p class="sf-fact__val">
                            <strong>{{ step.title }}.</strong> {{ step.desc }}
                        </p>
                    </li>
                </ul>
            </MkBand>

            <!-- Governance -->
            <MkBand
                id="governance"
                tone="ink"
            >
                <div class="sf-head">
                    <p class="eyebrow eyebrow--light reveal-on-scroll">
                        Governance
                    </p>
                    <h2 class="section-headline section-headline--light reveal-on-scroll">
                        The exception list is the product
                    </h2>
                    <p class="section-sub section-sub--light reveal-on-scroll">
                        Every organisation ends up allowing something. What matters is whether the allowance is
                        written down, attributed, and reviewed before it expires.
                    </p>
                </div>
                <div class="mk-g2">
                    <div
                        v-for="item in governance"
                        :key="item.cap"
                        class="sf-card sf-card--dark reveal-on-scroll"
                    >
                        <p class="sf-card__cap">
                            {{ item.cap }}
                        </p>
                        <h3 class="sf-card__title">
                            {{ item.title }}
                        </h3>
                        <p class="sf-card__desc">
                            {{ item.desc }}
                        </p>
                    </div>
                </div>
            </MkBand>

            <!-- Beyond packages -->
            <MkBand id="beyond-packages">
                <div class="sf-head">
                    <p class="eyebrow reveal-on-scroll">
                        Beyond packages
                    </p>
                    <h2 class="section-headline reveal-on-scroll">
                        Images, providers and flakes have licences too
                    </h2>
                    <p class="section-sub reveal-on-scroll">
                        A base image with a restrictive licence is as much of a distribution question as a
                        library, and it is the one nobody checks.
                    </p>
                </div>
                <ul class="sf-facts reveal-on-scroll">
                    <li class="sf-fact">
                        <span class="sf-fact__key">Container images</span>
                        <p class="sf-fact__val">
                            Read from the image labels through a local Podman or Docker inspect, then from
                            the registry API when the labels say nothing.
                        </p>
                    </li>
                    <li class="sf-fact">
                        <span class="sf-fact__key">Terraform providers</span>
                        <p class="sf-fact__val">
                            Resolved through the provider registry, then through the source repository the
                            registry points at.
                        </p>
                    </li>
                    <li class="sf-fact">
                        <span class="sf-fact__key">Nix flakes</span>
                        <p class="sf-fact__val">
                            Resolved through the Nix CLI when it is available on the machine running the
                            scan.
                        </p>
                    </li>
                </ul>
                <p class="sf-related sf-related--after reveal-on-scroll">
                    Output is written as SPDX and as CycloneDX, so the same run answers a licence question
                    and feeds an
                    <RouterLink
                        to="/features/transparency-exchange"
                        class="sf-inline-link"
                        @click="trackCrossLink('/features/transparency-exchange')"
                    >
                        exchange
                    </RouterLink>
                    request without a second scan.
                </p>
            </MkBand>

            <!-- Related -->
            <MkBand flush>
                <p class="sf-related reveal-on-scroll">
                    Licence analysis runs over the same package list produced by
                    <RouterLink
                        to="/features/sca"
                        class="sf-inline-link"
                        @click="trackCrossLink('/features/sca')"
                    >
                        software composition analysis
                    </RouterLink>, including packages found inside an image by
                    <RouterLink
                        to="/features/container-scanning"
                        class="sf-inline-link"
                        @click="trackCrossLink('/features/container-scanning')"
                    >
                        container scanning
                    </RouterLink>. The findings feed the framework reports in
                    <RouterLink
                        to="/features/reports"
                        class="sf-inline-link"
                        @click="trackCrossLink('/features/reports')"
                    >
                        compliance reporting
                    </RouterLink>.
                </p>
            </MkBand>

            <MkCta
                eyebrow="Licence compliance"
                lede="Generate a recommended policy, adjust the categories your organisation disagrees with, and commit it next to the code it governs."
                location="license_bottom"
            >
                <template #title>
                    Write the policy <em>once</em>
                </template>
                <template #actions>
                    <RouterLink
                        to="/resolve/register"
                        class="mk-cta__btn mk-cta__btn--sand"
                        @click="trackCta('license_bottom')"
                    >
                        Get a free API key
                    </RouterLink>
                    <RouterLink
                        to="/features/code-scanner"
                        class="mk-cta__btn mk-cta__btn--ghost"
                        @click="trackCrossLink('/features/code-scanner')"
                    >
                        See every scanner category
                    </RouterLink>
                    <a
                        :href="DOCS.license"
                        target="_blank"
                        rel="noopener noreferrer"
                        class="sf-docs-link"
                        @click="trackCrossLink('docs_license_footer')"
                    >
                        Policy and exception file reference
                    </a>
                </template>
            </MkCta>
        </div>
    </SeoPageLayout>
</template>

<style lang="scss" scoped>
@use "@styles/scanner-feature" as sf;

.lic-page {
    @include sf.scanner-feature-page;
}
</style>
