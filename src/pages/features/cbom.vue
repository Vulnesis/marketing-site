<script setup lang="ts">
import SeoPageLayout from '@/components/SeoPageLayout.vue'
import { useGA4 } from '@shared/ga4-client'
import { nextTick, onMounted, onUnmounted, ref } from 'vue'
import MarketingShowcase, { type ShowcaseShot } from '@/components/marketing/marketing-showcase.vue'
import MkBand from '@/components/marketing/mk-band.vue'
import MkCta from '@/components/marketing/mk-cta.vue'
import MkHero from '@/components/marketing/mk-hero.vue'
import { DOCS } from '@/shared/docs-links'

const cbomShots: ShowcaseShot[] = [
    { name: 'crypto-inventory-v2', alt: 'The Crypto Inventory page in the Resolve Platform. Repositories are listed with their latest snapshot, counts of algorithms, certificates and libraries, red quantum-vulnerable and amber deprecated badges, and a post-quantum readiness bar.' },
    { name: 'crypto-inventory-detail-spot-v2', width: 2400, height: 1688, alt: 'A cryptography inventory snapshot for one repository in the Resolve Platform. A post-quantum readiness bar sits above counts of quantum-vulnerable, deprecated, hybrid and quantum-safe assets and a row of national compliance lenses, with the detected algorithms listed below.' },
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
        cap: 'Source',
        title: 'Cryptographic calls in the code',
        desc: 'Per language crypto API usage, plus generic call extractors that catch an algorithm named as an argument to a function the catalogue has never seen.',
    },
    {
        cap: 'Config',
        title: 'The settings that decide what is negotiated',
        desc: 'TLS cipher suites and protocol versions, SSH ciphers, key exchange algorithms and message authentication codes, JWT algorithms, OpenSSL configuration and IPsec proposals. Most real cryptographic posture is decided here, not in code.',
    },
    {
        cap: 'Certificates',
        title: 'X.509 material on disk',
        desc: 'Certificates and keys found in the tree are parsed for their algorithm, key size and validity. Metadata only. Key bytes are never read, never stored and never transmitted.',
    },
    {
        cap: 'Dependencies',
        title: 'Declared cryptographic libraries',
        desc: 'The crypto libraries a project pulls in, which tells you what it can do even where no call site was found.',
    },
]

interface Status {
    key: string
    desc: string
}

const statuses: Status[] = [
    { key: 'Quantum safe', desc: 'Believed to resist an attack by a cryptographically relevant quantum computer, and standardised for that purpose.' },
    { key: 'Quantum vulnerable', desc: 'Broken by a known quantum algorithm. Anything you encrypt with it today is subject to harvest now, decrypt later.' },
    { key: 'Deprecated', desc: 'Already withdrawn or discouraged on classical grounds, independently of any quantum question.' },
    { key: 'Hybrid', desc: 'A classical and a post-quantum algorithm combined, so the result is no weaker than the stronger of the two.' },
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
    ga4.trackPageView('/features/cbom')
    nextTick(() => observeReveal())

    const script = document.createElement('script')

    script.type = 'application/ld+json'
    script.textContent = JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'SoftwareApplication',
        '@id': 'https://www.vulnes.is/features/cbom#software',
        name: 'Vulnesis Cryptography Bill of Materials',
        applicationCategory: 'SecurityApplication',
        operatingSystem: 'Cross-platform',
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD', description: 'Free tier available' },
        featureList: [
            'Cryptographic algorithm discovery in source and configuration',
            'X.509 certificate and key metadata inventory',
            'Post quantum classification with NIST security levels',
            'Per country algorithm approval matrix',
            'CycloneDX cryptographic asset output',
            'Opt in CI gate on post quantum status',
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
        title="Cryptography Bill of Materials: know what breaks when the maths does"
        description="Vulnesis discovers cryptographic algorithms in source, configuration, certificates and dependencies, then classifies each one for post quantum posture with a NIST security level and a per country approval matrix. Output is CycloneDX cryptographic assets."
        keywords="CBOM, cryptography bill of materials, post quantum cryptography, PQC readiness, quantum vulnerable algorithms, CycloneDX cryptographic asset, TLS cipher inventory, X.509 inventory, harvest now decrypt later, vulnesis cbom"
    >
        <div class="cbm-page">
            <MkHero eyebrow="Cryptography bill of materials">
                <template #title>
                    The migration starts with<br>
                    <span class="text-accent">knowing what you use.</span>
                </template>
                <template #lede>
                    <p class="mk-hero__lede hero-sub">
                        Every post-quantum migration plan begins with the same question, and almost nobody can
                        answer it: which algorithms are actually in this estate, and where.
                        <strong>That is a scan, not a survey.</strong>
                    </p>
                    <pre class="hero-cmd"><code><span class="t-prompt">$</span> vulnesis cbom</code></pre>
                </template>
                <template #actions>
                    <a
                        :href="DOCS.cbom"
                        target="_blank"
                        rel="noopener noreferrer"
                        class="mk-hero-btn mk-hero-btn--sand"
                        @click="trackCrossLink('docs_cbom')"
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
                :shots="cbomShots"
                eyebrow="In the Resolve Platform"
                headline="Post-quantum posture per repository"
                lede="Each repository shows its latest cryptography snapshot: algorithms, certificates and libraries, with the quantum-vulnerable and deprecated ones flagged and a readiness bar for the whole snapshot."
                tone="sand"
            />

            <!-- Passes -->
            <MkBand id="passes">
                <div class="sf-head">
                    <p class="eyebrow reveal-on-scroll">
                        Discovery
                    </p>
                    <h2 class="section-headline reveal-on-scroll">
                        Four passes over four kinds of evidence
                    </h2>
                    <p class="section-sub reveal-on-scroll">
                        Cryptography hides in more places than a code search will find, and the configuration
                        file usually matters more than the call site.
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
                <p class="sf-related sf-related--after reveal-on-scroll">
                    Spellings are normalised before anything is recorded, so
                    <code>SHA256</code>, <code>Sha256</code> and <code>SHA_256</code> collapse into one
                    asset under the canonical name instead of appearing as three findings that inflate
                    every count downstream.
                </p>
            </MkBand>

            <!-- Classification -->
            <MkBand
                id="classification"
                tone="ink"
            >
                <div class="sf-head">
                    <p class="eyebrow eyebrow--light reveal-on-scroll">
                        Classification
                    </p>
                    <h2 class="section-headline section-headline--light reveal-on-scroll">
                        Four postures, and a security level to go with them
                    </h2>
                    <p class="section-sub section-sub--light reveal-on-scroll">
                        Each asset carries its NIST quantum security level where one applies, and a per country
                        approval matrix, because the algorithm your regulator accepts is not the same
                        everywhere you operate.
                    </p>
                </div>
                <ul class="sf-facts reveal-on-scroll">
                    <li
                        v-for="status in statuses"
                        :key="status.key"
                        class="sf-fact"
                    >
                        <span class="sf-fact__key">{{ status.key }}</span>
                        <p class="sf-fact__val">
                            {{ status.desc }}
                        </p>
                    </li>
                </ul>
            </MkBand>

            <!-- Gate -->
            <MkBand id="gate">
                <div class="sf-head">
                    <p class="eyebrow reveal-on-scroll">
                        In a pipeline
                    </p>
                    <h2 class="section-headline reveal-on-scroll">
                        Inventory first, gate when you are ready
                    </h2>
                    <p class="section-sub reveal-on-scroll">
                        The gate is opt in and the default exits zero, because a migration that fails every
                        build on day one is a migration nobody finishes. Take the inventory, agree the target,
                        then turn the gate on for the posture you have decided to stop accepting.
                    </p>
                </div>
                <div class="sf-terminal reveal-on-scroll">
                    <div class="sf-terminal__bar">
                        <span class="dot" />
                        <span class="dot" />
                        <span class="dot" />
                    </div>
                    <pre class="sf-terminal__body"><code><span class="t-prompt">$</span> <span class="t-cmd">vulnesis cbom</span> <span class="t-flag">--fail-on</span> quantum-vulnerable

<span class="t-dim">Source</span>   crypto/sign.go, internal/tls/config.go
<span class="t-dim">Config</span>   nginx.conf, sshd_config, values.yaml
<span class="t-dim">Certs</span>    deploy/tls/server.crt

<span class="t-crit">QUANTUM VULNERABLE</span>  RSA-2048     <span class="t-file">deploy/tls/server.crt</span>
<span class="t-crit">QUANTUM VULNERABLE</span>  ECDSA-P256   <span class="t-file">crypto/sign.go</span>:<span class="t-num">44</span>
<span class="t-warn">DEPRECATED</span>          SHA-1        <span class="t-file">sshd_config</span>:<span class="t-num">31</span>
<span class="t-ok">QUANTUM SAFE</span>        ML-KEM-768   <span class="t-file">internal/tls/config.go</span>:<span class="t-num">18</span>

<span class="t-ok">CBOM</span> .vulnesis/cbom.cdx.json <span class="t-dim">·</span> exit <span class="t-num">1</span></code></pre>
                </div>
            </MkBand>

            <!-- Related -->
            <MkBand flush>
                <p class="sf-related reveal-on-scroll">
                    Cryptographic assets land in the same CycloneDX document as your dependencies, so one
                    run answers a
                    <RouterLink
                        to="/features/sca"
                        class="sf-inline-link"
                        @click="trackCrossLink('/features/sca')"
                    >
                        composition
                    </RouterLink>
                    question and a cryptography question. The AI equivalent is
                    <RouterLink
                        to="/features/ai-bom"
                        class="sf-inline-link"
                        @click="trackCrossLink('/features/ai-bom')"
                    >
                        the AI bill of materials
                    </RouterLink>, and the evidence feeds the framework reports in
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
                eyebrow="Cryptography bill of materials"
                lede="One command produces a CycloneDX cryptography bill of materials you can hand to whoever asked for the plan."
                location="cbom_bottom"
            >
                <template #title>
                    Take the inventory <em>before you plan the migration</em>
                </template>
                <template #actions>
                    <RouterLink
                        to="/resolve/register"
                        class="mk-cta__btn mk-cta__btn--sand"
                        @click="trackCta('cbom_bottom')"
                    >
                        Get a free API key
                    </RouterLink>
                    <RouterLink
                        to="/articles/announcing-cbom"
                        class="mk-cta__btn mk-cta__btn--ghost"
                        @click="trackCrossLink('/articles/announcing-cbom')"
                    >
                        Read the announcement
                    </RouterLink>
                    <a
                        :href="DOCS.cbom"
                        target="_blank"
                        rel="noopener noreferrer"
                        class="sf-docs-link"
                        @click="trackCrossLink('docs_cbom_footer')"
                    >
                        Algorithm catalogue and flag reference
                    </a>
                </template>
            </MkCta>
        </div>
    </SeoPageLayout>
</template>

<style lang="scss" scoped>
@use "@styles/scanner-feature" as sf;

.cbm-page {
    @include sf.scanner-feature-page;
}
</style>
