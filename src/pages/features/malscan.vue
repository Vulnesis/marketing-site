<script setup lang="ts">
// Public marketing page for `vulnesis malscan`. The page keeps its copy, the
// curation capture, the live STIX downloads and the Package Firewall spotlight,
// and draws the mechanism: the manifest against the bytes on disk, a belt of
// detectors, a verdict scale for the three signal classes, and the taint edge
// that separates a benign primitive from a malicious one.
// Copy and rules: src/shared/malscan-verdict.ts and .repo/malscan-marketing.md.
import MalscanStixDownloads from '@/components/MalscanStixDownloads.vue'
import PackageFirewallSpotlight from '@/components/PackageFirewallSpotlight.vue'
import SeoPageLayout from '@/components/SeoPageLayout.vue'
import MalscanBytesHero from '@/components/malscan/malscan-bytes-hero.vue'
import MalscanDetectorBelt from '@/components/malscan/malscan-detector-belt.vue'
import MalscanStixFanout from '@/components/malscan/malscan-stix-fanout.vue'
import MalscanTaintFlow from '@/components/malscan/malscan-taint-flow.vue'
import MalscanVerdictScale from '@/components/malscan/malscan-verdict-scale.vue'
import MarketingShowcase, { type ShowcaseShot } from '@/components/marketing/marketing-showcase.vue'
import MkBand from '@/components/marketing/mk-band.vue'
import MkCta from '@/components/marketing/mk-cta.vue'
import MkHero from '@/components/marketing/mk-hero.vue'
import { useRevealOnScroll } from '@/composables/useRevealOnScroll'
import { useGA4 } from '@shared/ga4-client'
import { onMounted, onUnmounted, ref } from 'vue'
import { DOCS } from '@/shared/docs-links'

const malscanShots: ShowcaseShot[] = [
    { name: 'malware-curation-spot', width: 2400, height: 1688, alt: 'The Malware Curation page in the Resolve Platform. Three scope options set whether decisions apply to all customers, all customers with escalation, or only your organisation. A table below lists detections such as package versions, indicators and threat actors, with your decision and its reach for each.' },
    { name: 'malware-threat-spot', width: 2400, height: 1688, alt: 'A malware threat case file in the Resolve Platform for a malicious PyPI package. Counts show the repositories exposed, installed versions, indicators and threat actors, above a diagram linking the package to the repositories that use it, and a table of where it was detected.' },
]

const ga4 = useGA4()
useRevealOnScroll()

const trackCrossLink = (target: string): void => {
    ga4.trackInteraction('cross_link_click', 'navigation', target)
}

const trackCta = (target: string): void => {
    ga4.trackInteraction('cta_click', 'engagement', target)
}

const trackFeature = (featureName: string): void => {
    ga4.trackEvent('feature_interaction', {
        feature_name: featureName,
        page_location: window.location.href,
        page_title: document.title,
    })
}

const onDetector = (cap: string): void => trackFeature(`malscan_detector_${cap}`)
const onVerdict = (malicious: boolean): void => trackFeature(`malscan_verdict_${malicious ? 'malicious' : 'none'}`)

const onTaint = (behaviour: string, malicious: boolean): void =>
    trackFeature(`malscan_taint_${behaviour.toLowerCase().replace(/\s+/g, '_')}_${malicious ? 'malicious' : 'benign'}`)

interface StixDownloadPayload {
    ecosystem: string
    kind: 'dns' | 'urls'
    url: string
}

const trackStixDownload = (payload: StixDownloadPayload): void => {
    ga4.trackEvent('file_download', {
        file_extension: 'json',
        file_name: `${payload.ecosystem}-${payload.kind}.stix.json`,
        link_url: payload.url,
        button_location: 'malscan-stix-cta',
        page: 'malscan',
    })
}

onMounted(() => {
    ga4.trackPageView('/features/malscan')

    const script = document.createElement('script')

    script.type = 'application/ld+json'
    script.textContent = JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'SoftwareApplication',
        '@id': 'https://www.vulnes.is/features/malscan#software',
        name: 'Vulnesis Malware Scanning',
        applicationCategory: 'SecurityApplication',
        operatingSystem: 'Cross-platform',
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD', description: 'Free tier available' },
        featureList: [
            'STIX indicator matching over installed dependencies',
            'Install script and shell obfuscation detection',
            'Indicator of compromise extraction',
            'Known bad artefact hash blocklist',
            'Registry native behaviour detection',
            'SARIF output with code samples and evidence context',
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
        title="Malware scanning: read the installed bytes, not the package name"
        description="Vulnesis malware scanning runs a detection engine in process over the dependencies already on disk. STIX indicator matching, install script and obfuscation analysis, indicator extraction and a known bad hash set, with a three class model that keeps a suspicious signal from becoming a false accusation."
        keywords="malware scanning, malicious packages, supply chain attack, typosquatting, dependency confusion, install script malware, STIX indicators, npm malware, PyPI malware, vulnesis malscan"
    >
        <div class="msc-page">
            <MkHero eyebrow="Malware scanning">
                <template #title>
                    Scan the installed bytes,<br>
                    <span class="text-accent">not the name in the manifest.</span>
                </template>
                <template #lede>
                    <p class="mk-hero__lede hero-sub">
                        A package name tells you what was requested. The files on disk tell you what arrived.
                        The engine runs in process over your resolved dependencies, so
                        <strong>a compromised version is caught before anything else runs it</strong>.
                    </p>
                    <pre class="hero-cmd"><code><span class="t-prompt">$</span> vulnesis malscan <span class="t-flag">--include-home</span></code></pre>
                </template>
                <template #actions>
                    <a
                        :href="DOCS.malwareFlags"
                        target="_blank"
                        rel="noopener noreferrer"
                        class="mk-hero-btn mk-hero-btn--sand"
                        @click="trackCrossLink('docs_malscan')"
                    >
                        Read the command reference
                    </a>
                    <RouterLink
                        to="/features/package-firewall"
                        class="mk-hero-btn mk-hero-btn--mint"
                        @click="trackCrossLink('/features/package-firewall')"
                    >
                        Block it at install time instead
                    </RouterLink>
                </template>
            </MkHero>

            <!-- The manifest against the bytes on disk: the drawing is 1200 wide, so it takes the full column -->

            <MkBand
                id="bytes"
                short
            >
                <MalscanBytesHero />
            </MkBand>

            <!-- Product screenshots -->
            <MarketingShowcase
                id="in-the-console"
                :shots="malscanShots"
                eyebrow="In the Resolve Platform"
                headline="Every decision about a detection, and how far it reaches"
                lede="Mark a detection as a false positive, confirm it or flag it, and choose whether the decision applies only to your organisation or to every customer."
                tone="sand"
            />

            <!-- Detectors -->
            <MkBand
                id="detectors"
                tone="ink"
            >
                <div class="sf-head">
                    <p class="eyebrow eyebrow--light reveal-on-scroll">
                        Detector families
                    </p>
                    <h2 class="section-headline section-headline--light reveal-on-scroll">
                        Four detectors over every resolved target
                    </h2>
                    <p class="section-sub section-sub--light reveal-on-scroll">
                        Scan targets are resolved per ecosystem: the project local install directories by
                        default, and the shared home caches when you ask for them. Every file passes under all
                        four.
                    </p>
                </div>
                <MalscanDetectorBelt @select="onDetector" />
            </MkBand>

            <!-- Detection model -->
            <MkBand id="model">
                <div class="sf-head">
                    <p class="eyebrow reveal-on-scroll">
                        Detection model
                    </p>
                    <h2 class="section-headline reveal-on-scroll">
                        No fuzzy trust score, three factual classes
                    </h2>
                    <p class="section-sub reveal-on-scroll">
                        Calling a maintainer's package malicious is a serious accusation. A signal only mints a
                        verdict when it is the kind of signal that can, and the rest are recorded so a reviewer
                        can see the whole picture. Add the page's own examples and watch the verdict.
                    </p>
                </div>
                <MalscanVerdictScale @change="onVerdict" />
            </MkBand>

            <!-- Intent -->
            <MkBand
                id="intent"
                flush
            >
                <div class="sf-head">
                    <p class="eyebrow reveal-on-scroll">
                        Intent, not keywords
                    </p>
                    <h2 class="section-headline reveal-on-scroll">
                        The same primitive is benign or malicious depending on what it reaches
                    </h2>
                    <p class="section-sub reveal-on-scroll">
                        Every finding records the differentiator, so the verdict is explainable rather than
                        asserted. Four axes decide it: where the code runs, whether it is obfuscated, where it
                        sends or fetches from, and the reputation around it. The taint edge settles most cases:
                        does a decoded or fetched payload actually reach an executor?
                    </p>
                </div>
                <MalscanTaintFlow @select="onTaint" />
                <div class="sf-limits msc-limits reveal-on-scroll">
                    <p class="sf-limits__title">
                        False positive controls
                    </p>
                    <ul class="sf-limits__list">
                        <li>Reserved and placeholder addresses, and well known registry, CDN, standards and documentation domains, are allowlisted, so a link in a README or a loopback address in a test fixture never mints a finding.</li>
                        <li>Dual use commands are evidence only on a surface that runs without user action, such as an install hook.</li>
                        <li>Minified bundles are recognised by their source map and licence banner before obfuscation is considered.</li>
                        <li>The typosquat check requires a compounding signal rather than name distance alone.</li>
                    </ul>
                </div>
            </MkBand>

            <!-- STIX downloads -->
            <MkBand id="intelligence">
                <div class="sf-head">
                    <p class="eyebrow reveal-on-scroll">
                        Intelligence
                    </p>
                    <h2 class="section-headline reveal-on-scroll">
                        Take the indicators with you
                    </h2>
                    <p class="section-sub reveal-on-scroll">
                        The indicator feeds behind the scan are published as STIX, per ecosystem, so your own
                        detection stack can use them without going through Vulnesis at all.
                    </p>
                </div>
                <div class="mk-split">
                    <div class="mk-split__text">
                        <MalscanStixFanout />
                    </div>
                    <div class="mk-split__media mk-split__media--wide">
                        <MalscanStixDownloads
                            variant="marketing"
                            :show-how-to="false"
                            @download="trackStixDownload"
                        />
                    </div>
                </div>
            </MkBand>

            <!-- Package firewall crossover -->
            <PackageFirewallSpotlight
                context="scanner"
                data-band="ink"
            />

            <!-- Related -->
            <MkBand>
                <p class="sf-related reveal-on-scroll">
                    Malware scanning runs inside a full
                    <RouterLink
                        to="/features/code-scanner"
                        class="sf-inline-link"
                        @click="trackCrossLink('/features/code-scanner')"
                    >
                        code scan
                    </RouterLink>
                    by default, and can be turned on for a
                    <RouterLink
                        to="/features/sca"
                        class="sf-inline-link"
                        @click="trackCrossLink('/features/sca')"
                    >
                        dependency scan
                    </RouterLink>
                    with a gate flag. It also owns the malware verdict raised against binaries found by
                    <RouterLink
                        to="/features/container-scanning"
                        class="sf-inline-link"
                        @click="trackCrossLink('/features/container-scanning')"
                    >
                        container scanning
                    </RouterLink>, so one finding has one owner. Background on the campaigns behind these
                    packages is in
                    <RouterLink
                        to="/articles/malware-intelligence"
                        class="sf-inline-link"
                        @click="trackCrossLink('/articles/malware-intelligence')"
                    >
                        malware intelligence
                    </RouterLink>. How malware spreads through GitHub itself, from moved action tags to
                    worms that plant workflows, is mapped on
                    <RouterLink
                        to="/features/github-scanning"
                        class="sf-inline-link"
                        @click="trackCrossLink('/features/github-scanning')"
                    >
                        GitHub scanning
                    </RouterLink>.
                </p>
            </MkBand>

            <MkCta
                eyebrow="Malware scanning"
                lede="Findings are written as SARIF with the offending code sample attached, so a responder sees the line, not just the package."
                location="malscan_bottom"
            >
                <template #title>
                    Scan what is <em>already installed</em>
                </template>
                <template #actions>
                    <RouterLink
                        to="/resolve/register"
                        class="mk-cta__btn mk-cta__btn--sand"
                        @click="trackCta('malscan_bottom')"
                    >
                        Get a free API key
                    </RouterLink>
                    <RouterLink
                        to="/articles/announcing-malscan"
                        class="mk-cta__btn mk-cta__btn--ghost"
                        @click="trackCrossLink('/articles/announcing-malscan')"
                    >
                        Read the announcement
                    </RouterLink>
                    <a
                        :href="DOCS.malwareFlags"
                        target="_blank"
                        rel="noopener noreferrer"
                        class="sf-docs-link"
                        @click="trackCrossLink('docs_malscan_footer')"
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

.msc-page {
    @include sf.scanner-feature-page;

    .msc-limits { margin-top: 40px; }
}
</style>
