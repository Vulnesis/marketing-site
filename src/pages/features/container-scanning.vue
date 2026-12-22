<script setup lang="ts">
// Public marketing page for `vulnesis containers`. The page keeps its copy and
// the console capture, and draws the mechanism: one image read from four
// places, the rule-kind lock, where a compiled binary names its dependencies,
// and the three things the binary inventory refuses to guess.
// Copy and rules: src/shared/container-scanning-readers.ts and
// .repo/container-scanning-marketing.md.
import SeoPageLayout from '@/components/SeoPageLayout.vue'
import ContainerBinaryAnatomy from '@/components/container-scanning/container-binary-anatomy.vue'
import ContainerReadersDiagram from '@/components/container-scanning/container-readers-diagram.vue'
import ContainerRestraintFacts from '@/components/container-scanning/container-restraint-facts.vue'
import ContainerRuleLock from '@/components/container-scanning/container-rule-lock.vue'
import MarketingShowcase, { type ShowcaseShot } from '@/components/marketing/marketing-showcase.vue'
import MkBand from '@/components/marketing/mk-band.vue'
import MkCta from '@/components/marketing/mk-cta.vue'
import MkHero from '@/components/marketing/mk-hero.vue'
import { useRevealOnScroll } from '@/composables/useRevealOnScroll'
import type { ReaderKey, RecoveryLang } from '@shared/container-scanning-readers'
import { useGA4 } from '@shared/ga4-client'
import { onMounted, onUnmounted, ref } from 'vue'
import { DOCS } from '@/shared/docs-links'

const containerShots: ShowcaseShot[] = [
    { name: 'containers', alt: 'The Containers page in the Resolve Platform. Summary tiles count container issues in total and by severity. Below, a table lists each issue with its severity, the rule that raised it, the CVE, the repository and the file.' },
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

const onReader = (key: ReaderKey): void => trackFeature(`container_reader_${key}`)
const onLanguage = (lang: RecoveryLang): void => trackFeature(`container_binary_${lang.toLowerCase()}`)

onMounted(() => {
    ga4.trackPageView('/features/container-scanning')

    const script = document.createElement('script')

    script.type = 'application/ld+json'
    script.textContent = JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'SoftwareApplication',
        '@id': 'https://www.vulnes.is/features/container-scanning#software',
        name: 'Vulnesis Container Scanning',
        applicationCategory: 'SecurityApplication',
        operatingSystem: 'Cross-platform',
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD', description: 'Free tier available' },
        featureList: [
            'Dockerfile and Containerfile misconfiguration rules',
            'Container image extraction from Compose, Kubernetes and Helm',
            'Root filesystem and image archive inspection without a daemon',
            'dpkg, apk and pacman package database reading',
            'ELF binary hardening and capability analysis',
            'Package recovery from Go, Rust and JVM binaries',
            'CIRCL hashlookup provenance correlation',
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
        title="Container Scanning: the build file, the manifest, the image and the binaries"
        description="Vulnesis container scanning covers Dockerfile misconfiguration rules, image extraction from Compose, Kubernetes and Helm, root filesystem and tar inspection with no Docker daemon, dpkg, apk and pacman package databases, and an ELF binary inventory with hardening, capability and overlay analysis."
        keywords="container scanning, container security, Dockerfile scanning, container image scanning, rootfs scanning, OCI image analysis, ELF binary analysis, container SBOM, Kubernetes image scanning, Helm chart scanning, dpkg apk pacman, vulnesis containers"
    >
        <div class="cts-page">
            <MkHero eyebrow="Container scanning">
                <template #title>
                    Four ways to look at a container.<br>
                    <span class="text-accent">One command runs all of them.</span>
                </template>
                <template #lede>
                    <p class="mk-hero__lede hero-sub">
                        Most container scanners read a base image tag and stop. Vulnesis reads the build file,
                        the deployment manifests, the image itself and every binary inside it, and it does the
                        last two <strong>without a registry pull or a container daemon</strong>.
                    </p>
                    <pre class="hero-cmd"><code><span class="t-prompt">$</span> vulnesis containers <span class="t-flag">--container-archive</span> image.tar</code></pre>
                </template>
                <template #actions>
                    <a
                        :href="DOCS.containers"
                        target="_blank"
                        rel="noopener noreferrer"
                        class="mk-hero-btn mk-hero-btn--sand"
                        @click="trackCrossLink('docs_containers')"
                    >
                        Read the command reference
                    </a>
                    <RouterLink
                        to="/features/code-scanner"
                        class="mk-hero-btn mk-hero-btn--mint"
                        @click="trackCrossLink('/features/code-scanner')"
                    >
                        See every scanner category
                    </RouterLink>
                </template>
            </MkHero>

            <!-- One image read from four places: the drawing is 1200 wide, so it takes the full column -->

            <MkBand
                id="angles"
                short
            >
                <h2 class="cts-visually-hidden">
                    A container is four different things to scan
                </h2>
                <ContainerReadersDiagram @select="onReader" />
            </MkBand>

            <!-- Product screenshots -->
            <MarketingShowcase
                id="in-the-console"
                :shots="containerShots"
                eyebrow="In the Resolve Platform"
                headline="Container issues ranked with the rest of your findings"
                lede="Image and Dockerfile findings show the rule, the CVE where there is one, the repository and the file, so the fix goes to the right Dockerfile."
                tone="sand"
            />

            <!-- Rule kind lock -->
            <MkBand
                id="rule-scope"
                tone="ink"
            >
                <div class="sf-head">
                    <p class="eyebrow eyebrow--light reveal-on-scroll">
                        Scope you can prove
                    </p>
                    <h2 class="section-headline section-headline--light reveal-on-scroll">
                        A container scan stays a container scan
                    </h2>
                    <p class="section-sub section-sub--light reveal-on-scroll">
                        <code>vulnesis containers</code> locks the engine to container rule kinds. The lock
                        applies to rule packs you import with <code>--rule</code> as well, so bringing your own
                        rules cannot quietly turn a container check into a full source scan on a build that
                        budgeted for one.
                    </p>
                </div>
                <ContainerRuleLock />
                <div class="sf-terminal reveal-on-scroll">
                    <div class="sf-terminal__bar">
                        <span class="dot" />
                        <span class="dot" />
                        <span class="dot" />
                    </div>
                    <pre class="sf-terminal__body"><code><span class="t-prompt">$</span> <span class="t-cmd">vulnesis containers</span> <span class="t-flag">--container-rootfs</span> ./rootfs

<span class="t-dim">Container files</span>   Dockerfile, compose.yaml, k8s/deployment.yaml, charts/api/Chart.yaml
<span class="t-dim">Rule kinds</span>       oci, container <span class="t-dim">(locked)</span>
<span class="t-dim">Packages</span>         <span class="t-num">412</span> from dpkg <span class="t-dim">·</span> <span class="t-num">18</span> from RUN instructions <span class="t-dim">·</span> <span class="t-num">7</span> images
<span class="t-dim">Binaries</span>         <span class="t-num">96</span> ELF <span class="t-dim">·</span> <span class="t-num">3</span> not claimed by any OS package

<span class="t-crit">CRITICAL</span> Dockerfile:14  container started with --privileged
<span class="t-warn">MEDIUM</span>   Dockerfile:1   base image is not pinned to a digest
<span class="t-high">HIGH</span>     /usr/local/bin/agent  setuid, no-pie, overlay-data

<span class="t-ok">SARIF</span> .vulnetix/containers.sarif <span class="t-dim">·</span> <span class="t-ok">SBOM</span> .vulnetix/sbom.cdx.json</code></pre>
                </div>
            </MkBand>

            <!-- Package recovery from binaries -->
            <MkBand id="binary-packages">
                <div class="sf-head">
                    <p class="eyebrow reveal-on-scroll">
                        Compiled artefacts
                    </p>
                    <h2 class="section-headline reveal-on-scroll">
                        A statically linked binary still has a dependency list
                    </h2>
                    <p class="section-sub reveal-on-scroll">
                        A Go service copied into a scratch image has no manifest, no lockfile and no package
                        database. It does have build metadata, and that metadata names every module that went
                        into it. Vulnesis reads it, turns it into real package identifiers, and matches those
                        on the normal analysis path. Pick a language to see where it is read.
                    </p>
                </div>
                <ContainerBinaryAnatomy @select="onLanguage" />
                <p class="sf-related sf-related--after reveal-on-scroll">
                    Nothing here executes the artefact or reads a byte of its payload. Only the metadata
                    sections are parsed, so this works offline, in an air-gapped runner, and on an image
                    you would never willingly run.
                </p>
            </MkBand>

            <!-- Provenance and restraint -->
            <MkBand
                id="restraint"
                tone="ink"
            >
                <div class="sf-head">
                    <p class="eyebrow eyebrow--light reveal-on-scroll">
                        Signal, not noise
                    </p>
                    <h2 class="section-headline section-headline--light reveal-on-scroll">
                        The binary inventory refuses to guess
                    </h2>
                    <p class="section-sub section-sub--light reveal-on-scroll">
                        Every binary hash is correlated against the CIRCL hashlookup corpus, which answers a
                        narrow and useful question: is this a known distribution artefact, and which one. That
                        is provenance corroboration. It is not a vulnerability lookup, and the inventory does
                        not pretend otherwise.
                    </p>
                </div>
                <ContainerRestraintFacts @crosslink="trackCrossLink" />
            </MkBand>

            <!-- Boundaries -->
            <MkBand id="boundaries">
                <div class="sf-head">
                    <p class="eyebrow reveal-on-scroll">
                        Boundaries
                    </p>
                    <h2 class="section-headline reveal-on-scroll">
                        What this command does not do
                    </h2>
                    <p class="section-sub reveal-on-scroll">
                        Worth knowing before you wire it into a pipeline, because absence of a finding is not
                        verified absence of risk.
                    </p>
                </div>
                <div class="sf-limits reveal-on-scroll">
                    <p class="sf-limits__title">
                        Deliberate omissions
                    </p>
                    <ul class="sf-limits__list">
                        <li>It does not pull from a registry and does not talk to a Docker or Podman daemon. Hand it a rootfs or a tar you already have.</li>
                        <li>Compose, Kubernetes and Helm files are parsed for components, not for misconfiguration. There are no Kubernetes security rules in the built-in set.</li>
                        <li>Build arguments and Helm template placeholders in an image reference are dropped, never guessed. A malformed digest is dropped rather than turned into a version.</li>
                        <li>Linux file capabilities are read through <code>getcap</code>. Without it on the runner, the capability weaknesses cannot fire.</li>
                        <li>Image signature verification is a separate command. Signature, attestation and transparency log sidecars are discovered during inventory generation with <code>vulnesis cdx</code>.</li>
                        <li>Malware scanning, AI inventory and cryptography inventory are their own commands. <code>vulnesis scan</code> runs the container rules but not the binary inventory pass.</li>
                    </ul>
                </div>
            </MkBand>

            <!-- Related -->
            <MkBand flush>
                <p class="sf-related reveal-on-scroll">
                    Container images that carry an inference server are also AI assets, and
                    <RouterLink
                        to="/features/ai-bom"
                        class="sf-inline-link"
                        @click="trackCrossLink('/features/ai-bom')"
                    >
                        the AI bill of materials
                    </RouterLink>
                    recognises them by image and by GPU resource request. The packages a container installs
                    are graded by
                    <RouterLink
                        to="/features/sca"
                        class="sf-inline-link"
                        @click="trackCrossLink('/features/sca')"
                    >
                        software composition analysis
                    </RouterLink>, its Terraform and cloud configuration by
                    <RouterLink
                        to="/features/iac-scanning"
                        class="sf-inline-link"
                        @click="trackCrossLink('/features/iac-scanning')"
                    >
                        infrastructure as code scanning
                    </RouterLink>, and credentials baked into a layer by
                    <RouterLink
                        to="/features/secrets-scanning"
                        class="sf-inline-link"
                        @click="trackCrossLink('/features/secrets-scanning')"
                    >
                        secrets scanning
                    </RouterLink>.
                </p>
                <p class="sf-related reveal-on-scroll">
                    On Pro, <code>vulnesis image</code> records an image's packages layer by layer, and Container
                    curation compares the base it was built FROM with the equivalent images Docker Hardened Images,
                    Chainguard, Red Hat UBI and other registries publish. It writes the migration: a Dockerfile with
                    your own packages pinned to versions the new release ships, under parity, safest, latest, stable
                    or rolling picks.
                </p>
            </MkBand>

            <MkCta
                eyebrow="Container scanning"
                lede="No daemon, no registry credentials, no agent on the host. Save the image to a tar and point the CLI at it."
                location="container_scanning_bottom"
            >
                <template #title>
                    Scan an image <em>you already have</em>
                </template>
                <template #actions>
                    <RouterLink
                        to="/resolve/register"
                        class="mk-cta__btn mk-cta__btn--sand"
                        @click="trackCta('container_scanning_bottom')"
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
                        :href="DOCS.containers"
                        target="_blank"
                        rel="noopener noreferrer"
                        class="sf-docs-link"
                        @click="trackCrossLink('docs_containers_footer')"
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

.cts-page {
    @include sf.scanner-feature-page;
}

.cts-visually-hidden {
    position: absolute;
    width: 1px;
    height: 1px;
    padding: 0;
    margin: -1px;
    overflow: hidden;
    clip: rect(0, 0, 0, 0);
    white-space: nowrap;
    border: 0;
}
</style>
