<script setup lang="ts">
import SeoPageLayout from '@/components/SeoPageLayout.vue'
import { useGA4 } from '@shared/ga4-client'
import { nextTick, onMounted, onUnmounted, ref } from 'vue'
import MarketingShowcase, { type ShowcaseShot } from '@/components/marketing/marketing-showcase.vue'
import MkBand from '@/components/marketing/mk-band.vue'
import MkCta from '@/components/marketing/mk-cta.vue'
import MkHero from '@/components/marketing/mk-hero.vue'
import { DOCS } from '@/shared/docs-links'

const iacShots: ShowcaseShot[] = [
    { name: 'iac', alt: 'The Infrastructure page in the Resolve Platform. Summary tiles show the open count, how many are fixable and how many are aged. A weekly chart of infrastructure findings discovered sits above a table of misconfiguration rules with severity, resource, region and state.' },
]

const ga4 = useGA4()
const trackCrossLink = (target: string): void => {
    ga4.trackInteraction('cross_link_click', 'navigation', target)
}

const trackCta = (target: string): void => {
    ga4.trackInteraction('cta_click', 'engagement', target)
}

interface Check {
    id: string
    title: string
    desc: string
}

const checks: Check[] = [
    { id: 'Public storage', title: 'Buckets readable by anyone', desc: 'An access control setting that makes object storage public, which is the single most reported cloud data exposure.' },
    { id: 'Open ingress', title: 'Security groups open to the internet', desc: 'Ingress from 0.0.0.0/0, on a port that was only ever meant to be reachable from inside the network.' },
    { id: 'Public database', title: 'Databases with a public endpoint', desc: 'A managed database instance reachable from outside the network boundary it was supposed to sit behind.' },
    { id: 'Wildcard IAM', title: 'Policies granting everything', desc: 'A policy with a wildcard action or resource, which turns a scoped role into an unscoped one.' },
    { id: 'Unencrypted disk', title: 'Volumes without encryption at rest', desc: 'Block storage created without encryption, which is a control most compliance frameworks ask about directly.' },
    { id: 'Legacy metadata', title: 'Instance metadata v1 still allowed', desc: 'The metadata service version that a server side request forgery can read credentials from.' },
    { id: 'Public control plane', title: 'Cluster API endpoints exposed', desc: 'A managed Kubernetes API server reachable from the public internet.' },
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
    ga4.trackPageView('/features/iac-scanning')
    nextTick(() => observeReveal())

    const script = document.createElement('script')

    script.type = 'application/ld+json'
    script.textContent = JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'SoftwareApplication',
        '@id': 'https://www.vulnes.is/features/iac-scanning#software',
        name: 'Vulnesis Infrastructure as Code Scanning',
        applicationCategory: 'SecurityApplication',
        operatingSystem: 'Cross-platform',
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD', description: 'Free tier available' },
        featureList: [
            'Terraform misconfiguration rules',
            'Open Policy Agent rule packs from any Git repository',
            'SARIF 2.1.0 output',
            'Nix flake dependency extraction',
            'Quality gate integration',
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
        title="Infrastructure as Code Scanning: Terraform checks, plus the packs you already trust"
        description="Vulnesis scans Terraform for the misconfigurations that cause real exposure, and loads ported Open Policy Agent rule packs such as Regula, KICS and Trivy through the same engine into the same SARIF. One binary, one report, one exit code."
        keywords="IaC scanning, infrastructure as code security, Terraform security, misconfiguration detection, Open Policy Agent, Rego, Regula, KICS, Trivy, SARIF, vulnesis iac"
    >
        <div class="iac-page">
            <MkHero eyebrow="Infrastructure as code">
                <template #title>
                    Catch the exposure in the plan,<br>
                    <span class="text-accent">not in the incident.</span>
                </template>
                <template #lede>
                    <p class="mk-hero__lede hero-sub">
                        A public bucket and an open security group are decisions somebody wrote down before
                        they were mistakes anybody lived through. Vulnesis reads the Terraform and
                        <strong>loads the rule packs you already trust</strong> through the same engine.
                    </p>
                    <pre class="hero-cmd"><code><span class="t-prompt">$</span> vulnesis iac <span class="t-flag">--rule</span> fugue/regula <span class="t-flag">--severity</span> high</code></pre>
                </template>
                <template #actions>
                    <RouterLink
                        to="/rules-registry"
                        class="mk-hero-btn mk-hero-btn--sand"
                        @click="trackCrossLink('/rules-registry')"
                    >
                        Browse the rule registry
                    </RouterLink>
                    <a
                        :href="DOCS.iacFlags"
                        target="_blank"
                        rel="noopener noreferrer"
                        class="mk-hero-btn mk-hero-btn--mint"
                        @click="trackCrossLink('docs_iac')"
                    >
                        Read the command reference
                    </a>
                </template>
            </MkHero>

            <!-- Product screenshots -->
            <MarketingShowcase
                id="in-the-console"
                :shots="iacShots"
                eyebrow="In the Resolve Platform"
                headline="Infrastructure findings in one queue"
                lede="Misconfigurations from every IaC scanner land in the same table as your other findings, with the weekly discovery trend above it."
                tone="sand"
            />

            <!-- Built in checks -->
            <MkBand id="checks">
                <div class="sf-head">
                    <p class="eyebrow reveal-on-scroll">
                        Built in
                    </p>
                    <h2 class="section-headline reveal-on-scroll">
                        The Terraform checks that map to real incidents
                    </h2>
                    <p class="section-sub reveal-on-scroll">
                        The built-in set is deliberately small and targets AWS Terraform. Each rule is a Rego
                        module you can open, and each finding carries its weakness classification.
                    </p>
                </div>
                <div class="mk-g3">
                    <div
                        v-for="check in checks"
                        :key="check.id"
                        class="sf-card reveal-on-scroll"
                    >
                        <p class="sf-card__cap">
                            {{ check.id }}
                        </p>
                        <h3 class="sf-card__title">
                            {{ check.title }}
                        </h3>
                        <p class="sf-card__desc">
                            {{ check.desc }}
                        </p>
                    </div>
                </div>
            </MkBand>

            <!-- Rule packs -->
            <MkBand
                id="packs"
                tone="ink"
            >
                <div class="sf-head">
                    <p class="eyebrow eyebrow--light reveal-on-scroll">
                        Breadth on demand
                    </p>
                    <h2 class="section-headline section-headline--light reveal-on-scroll">
                        Bring the coverage you already trust
                    </h2>
                    <p class="section-sub section-sub--light reveal-on-scroll">
                        Regula, KICS, Trivy and other Open Policy Agent rule sets are available through the
                        registry, and load with one flag. They run in the same engine, produce the same SARIF,
                        and answer to the same quality gate as everything else in the scan.
                    </p>
                </div>
                <div class="sf-terminal reveal-on-scroll">
                    <div class="sf-terminal__bar">
                        <span class="dot" />
                        <span class="dot" />
                        <span class="dot" />
                    </div>
                    <pre class="sf-terminal__body"><code><span class="t-prompt">$</span> <span class="t-cmd">vulnesis iac</span> <span class="t-flag">--rule</span> fugue/regula <span class="t-flag">--rule</span> checkmarx/kics

<span class="t-dim">Rule packs</span>  fugue/regula, checkmarx/kics <span class="t-dim">(kind: iac)</span>
<span class="t-dim">Files</span>       infra/*.tf, modules/**/*.tf

<span class="t-crit">HIGH</span>  <span class="t-file">infra/network.tf</span>:<span class="t-num">41</span>   ingress from 0.0.0.0/0 on port 22
<span class="t-high">HIGH</span>  <span class="t-file">infra/iam.tf</span>:<span class="t-num">18</span>       policy grants Action "*" on Resource "*"
<span class="t-warn">MED</span>   <span class="t-file">infra/data.tf</span>:<span class="t-num">7</span>       EBS volume created without encryption

<span class="t-ok">SARIF</span> .vulnetix/sast.sarif</code></pre>
                </div>
            </MkBand>

            <!-- Boundaries -->
            <MkBand id="boundaries">
                <div class="sf-head">
                    <p class="eyebrow reveal-on-scroll">
                        Boundaries
                    </p>
                    <h2 class="section-headline reveal-on-scroll">
                        What is in the built-in set, and what is not
                    </h2>
                </div>
                <div class="sf-limits reveal-on-scroll">
                    <p class="sf-limits__title">
                        Worth knowing before you rely on it
                    </p>
                    <ul class="sf-limits__list">
                        <li>The built-in rules target AWS Terraform. Azure, Google Cloud, CloudFormation, Pulumi, Bicep and Ansible coverage comes from the rule packs, not from the binary.</li>
                        <li>Nix flakes contribute dependency extraction rather than misconfiguration rules. The inputs become components, and are graded as dependencies.</li>
                        <li>Kubernetes and Helm files are parsed for the images they reference, which are analysed by container scanning. There are no built-in Kubernetes security rules.</li>
                        <li>Absence of a finding is not verified absence of risk. Detection is conservative on purpose.</li>
                    </ul>
                </div>
                <p class="sf-related sf-related--after reveal-on-scroll">
                    Kubernetes manifests, Helm charts and container build files are covered by
                    <RouterLink
                        to="/features/container-scanning"
                        class="sf-inline-link"
                        @click="trackCrossLink('/features/container-scanning')"
                    >
                        container scanning
                    </RouterLink>, credentials committed into a variables file by
                    <RouterLink
                        to="/features/secrets-scanning"
                        class="sf-inline-link"
                        @click="trackCrossLink('/features/secrets-scanning')"
                    >
                        secrets scanning
                    </RouterLink>, and provider licences by
                    <RouterLink
                        to="/features/license-compliance"
                        class="sf-inline-link"
                        @click="trackCrossLink('/features/license-compliance')"
                    >
                        licence compliance
                    </RouterLink>. GitHub Actions workflows are read here as configuration;
                    <RouterLink
                        to="/features/github-scanning"
                        class="sf-inline-link"
                        @click="trackCrossLink('/features/github-scanning')"
                    >
                        GitHub scanning
                    </RouterLink>
                    resolves what each action reference points at and audits the live repository and org settings.
                </p>
            </MkBand>

            <MkCta
                eyebrow="Infrastructure as code"
                lede="One binary covers the application and the infrastructure that runs it, and reports both through the same gate."
                location="iac_bottom"
            >
                <template #title>
                    Scan the infrastructure <em>in the same run as the code</em>
                </template>
                <template #actions>
                    <RouterLink
                        to="/resolve/register"
                        class="mk-cta__btn mk-cta__btn--sand"
                        @click="trackCta('iac_bottom')"
                    >
                        Get a free API key
                    </RouterLink>
                    <RouterLink
                        to="/features/quality-gate"
                        class="mk-cta__btn mk-cta__btn--ghost"
                        @click="trackCrossLink('/features/quality-gate')"
                    >
                        Gate the build on it
                    </RouterLink>
                    <a
                        :href="DOCS.iacFlags"
                        target="_blank"
                        rel="noopener noreferrer"
                        class="sf-docs-link"
                        @click="trackCrossLink('docs_iac_footer')"
                    >
                        Full flag reference and exit codes
                    </a>
                </template>
            </MkCta>
        </div>
    </SeoPageLayout>
</template>

<style lang="scss" scoped>
@use "@styles/scanner-feature" as sf;

.iac-page {
    @include sf.scanner-feature-page;
}
</style>
