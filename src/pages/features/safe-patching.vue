<script setup lang="ts">
// /features/safe-patching: vulnerability avoidance with Safe Harbour. A hardened base image and a
// written migration plan first, clean package versions second, then the Package Firewall and
// vendor aware advice that keep it clean. The copy is in @shared/safe-harbour-marketing, which
// the crawler entry in src/ssr/pages.ts renders from too. Notes: .repo/safe-harbour-marketing.md.
import FirewallCompareSection from '@/components/firewall/FirewallCompareSection.vue'
import GetDemoButton from '@/components/marketing/GetDemoButton.vue'
import MkBand from '@/components/marketing/mk-band.vue'
import MkCta from '@/components/marketing/mk-cta.vue'
import MkFaq from '@/components/marketing/mk-faq.vue'
import MkHero from '@/components/marketing/mk-hero.vue'
import PackageFirewallSpotlight from '@/components/PackageFirewallSpotlight.vue'
import SeoPageLayout from '@/components/SeoPageLayout.vue'
import ShShot from '@/components/safe-patching/sh-shot.vue'
import VersionSafetyMatrix from '@/components/safe-patching/VersionSafetyMatrix.vue'
import { useGA4 } from '@shared/ga4-client'
import type { PolicyId } from '@shared/safe-harbour-policies'
import {
    SP_DESCRIPTION,
    SP_EVIDENCE,
    SP_FAQ,
    SP_HERO,
    SP_MATCHES,
    SP_PATH,
    SP_PILLARS,
    SP_PIX,
    SP_PIX_INTRO,
    SP_PLAN_INPUTS,
    SP_PLAN_STEPS,
    SP_POLICIES,
    SP_PROFILES,
    SP_SCORE_PARTS,
    SP_SUMMARY,
    SP_TITLE,
    SP_TRUST,
    SP_WRITTEN,
} from '@shared/safe-harbour-marketing'
import { SAFETY_BAND_LEGEND } from '@shared/container-safety'
import { nextTick, onMounted, onUnmounted } from 'vue'
import { DOCS } from '@/shared/docs-links'
import { VDB_SOURCES } from '@shared/marketing-counts'

const LD_ID = 'safe-patching-ld'
const SITE = 'https://www.vulnes.is'

const ga4 = useGA4()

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
    ga4.trackPageView(SP_PATH)
    nextTick(() => observeReveal())

    document.getElementById(LD_ID)?.remove()

    const script = document.createElement('script')

    script.id = LD_ID
    script.type = 'application/ld+json'
    script.textContent = JSON.stringify({
        '@context': 'https://schema.org',
        '@graph': [
            {
                '@type': 'Service',
                '@id': `${SITE}${SP_PATH}#service`,
                name: 'Vulnesis Safe Harbour',
                description: SP_DESCRIPTION,
                provider: { '@type': 'Organization', name: 'Vulnesis', url: SITE },
                serviceType: 'Vulnerability avoidance',
                areaServed: 'Worldwide',
                hasOfferCatalog: {
                    '@type': 'OfferCatalog',
                    name: 'Safe Harbour',
                    itemListElement: SP_PILLARS.map(p => ({ '@type': 'Offer', itemOffered: { '@type': 'Service', name: p.title, description: p.blurb } })),
                },
            },
            {
                '@type': 'SoftwareApplication',
                '@id': `${SITE}${SP_PATH}#software`,
                name: 'Vulnesis Safe Harbour',
                applicationCategory: 'SecurityApplication',
                operatingSystem: 'Cross-platform',
                description: SP_DESCRIPTION,
                featureList: [
                    'Hardened base image comparison',
                    'Container migration plans from SBOM, Dockerfile and deployment data',
                    ...SP_POLICIES.map(p => `${p.label} version policy`),
                    'Package Firewall',
                    'Vendor aware patch advice',
                ],
            },
            {
                '@type': 'Article',
                '@id': `${SITE}${SP_PATH}#article`,
                headline: SP_TITLE,
                description: SP_DESCRIPTION,
                url: `${SITE}${SP_PATH}`,
                publisher: { '@type': 'Organization', name: 'Vulnesis', url: SITE },
            },
            {
                '@type': 'FAQPage',
                '@id': `${SITE}${SP_PATH}#faq`,
                mainEntity: SP_FAQ.map(f => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
            },
        ],
    })
    document.head.appendChild(script)
})

onUnmounted(() => {
    document.getElementById(LD_ID)?.remove()
})

const trackCta = (action: string): void => {
    ga4.trackEvent('cta_click', { button_location: 'safe_patching', action })
}

const trackReveal = (pillar: string): void => {
    ga4.trackInteraction('technical_deep_dive_opened', 'engagement', pillar)
}

const trackCrossLink = (target: string): void => {
    ga4.trackInteraction('cross_link_click', 'navigation', target)
}

const POLICY_ICONS: Record<PolicyId, string> = {
    safest: 'mdi-shield-lock-outline',
    stable: 'mdi-pillar',
    latest: 'mdi-rocket-launch-outline',
    rolling: 'mdi-sync',
}

// Live Safe Harbour explorer examples, each chosen to show a different axis:
// django (PyPI) is heavy on end-of-life release lines with no clean release left,
// celery (PyPI) shows the closest-safe pick, axios (npm) carries malware-flagged
// releases, k8s.io/kubernetes (Go) is CVE-rich, and curl (Homebrew bottle) shows
// the closest-safe bump. The matrix refreshes live from the registry on load.
const matrixPackages = [
    { sampleKey: 'django', name: 'django', ecosystem: 'pypi', displayName: 'django' },
    { sampleKey: 'celery', name: 'celery', ecosystem: 'pypi', displayName: 'celery' },
    { sampleKey: 'axios', name: 'axios', ecosystem: 'npm', displayName: 'axios' },
    { sampleKey: 'kubernetes', name: 'k8s.io/kubernetes', ecosystem: 'go', displayName: 'k8s.io/kubernetes' },
    { sampleKey: 'curl', name: 'curl', ecosystem: 'homebrew', displayName: 'curl' },
]
</script>

<template>
    <SeoPageLayout
        :title="SP_TITLE"
        :description="SP_DESCRIPTION"
        keywords="vulnerability avoidance, hardened base image, hardened container images, container migration plan, Safe Harbour, safe patching, SBOM, Dockerfile, base image migration, Chainguard alternative, Docker Hardened Images, distroless, Wolfi, safest version, autofix, package firewall, vendor patch advice, Strix, Vulnesis"
    >
        <div class="sp">
            <MkHero
                :eyebrow="SP_HERO.eyebrow"
                :docs-href="DOCS.scaAutofixStrategies"
                docs-label="Safe Harbour docs"
                docs-track="docs_safe_patching"
            >
                <template #title>
                    {{ SP_HERO.h1 }}<br>
                    <em>{{ SP_HERO.h1Em }}</em>
                </template>
                <template #lede>
                    <p class="mk-hero__lede">
                        {{ SP_HERO.lede }}
                    </p>
                </template>
                <template #actions>
                    <GetDemoButton location="safe_patching_hero" />
                    <RouterLink
                        :to="SP_HERO.workspace.to"
                        class="mk-hero-btn mk-hero-btn--mint"
                        @click="trackCta('hero_workspace'); trackCrossLink(SP_HERO.workspace.to)"
                    >
                        {{ SP_HERO.workspace.text }}
                    </RouterLink>
                </template>
            </MkHero>

            <!-- The Containers lens, the first thing a visitor sees in the console -->
            <MkBand
                id="in-the-console"
                tone="sand"
            >
                <ShShot stem="sh-containers-v2" />
            </MkBand>

            <!-- Executive summary + pillar overview -->
            <MkBand id="overview">
                <p class="mk-lede sp__summary">
                    {{ SP_SUMMARY }}
                </p>
                <div class="mk-g3 sp__pillars">
                    <a
                        v-for="p in SP_PILLARS"
                        :key="p.id"
                        :href="p.anchor"
                        class="mk-card sp-pillar-card reveal-on-scroll"
                    >
                        <VIcon
                            :icon="p.icon"
                            size="24"
                            class="sp-pillar-card__icon"
                        />
                        <span class="mk-card__ey">{{ p.eyebrow }}</span>
                        <h3 class="mk-card__title">{{ p.title }}</h3>
                        <p class="mk-card__desc">{{ p.blurb }}</p>
                        <span class="sp-pillar-card__more">
                            See how <VIcon
                                size="15"
                                class="ms-1"
                            >mdi-arrow-down</VIcon>
                        </span>
                    </a>
                </div>
            </MkBand>

            <!-- Pillar 1: a hardened base image -->
            <MkBand
                id="pillar-base-image"
                flush
            >
                <div class="sp__col">
                    <span class="mk-ey">01 · Start hardened</span>
                    <h2 class="mk-h2">
                        Move the base, not the findings
                    </h2>
                    <p class="mk-body mk-body--lead">
                        Most of what a container scan reports came with the base image. Safe Harbour
                        compares each image's base with the equivalents hardened registries publish,
                        scores every candidate itself, and shows what a move would change before you
                        make it.
                    </p>
                </div>

                <h3 class="mk-h3 sp__sub">
                    Where the candidates come from
                </h3>
                <div class="mk-g4 sp-facts">
                    <div
                        v-for="item in SP_PROFILES"
                        :key="item.title"
                        class="mk-card sp-fact reveal-on-scroll"
                    >
                        <h4 class="sp-fact__title">
                            {{ item.title }}
                        </h4>
                        <p class="sp-fact__body">
                            {{ item.body }}
                        </p>
                    </div>
                </div>

                <div class="sp-split">
                    <div class="sp-split__text">
                        <h3 class="mk-h3 sp__sub">
                            Scored by Vulnesis, not taken on trust
                        </h3>
                        <p class="mk-body">
                            Each image gets a score out of 100 from
                            {{ SP_SCORE_PARTS.join(', ').toLowerCase() }}. {{ SAFETY_BAND_LEGEND }}
                            A candidate must run the same runtime, libc and architecture and score at
                            least as well as the base you run.
                        </p>
                        <ul class="sp-list">
                            <li
                                v-for="item in SP_TRUST"
                                :key="item.title"
                            >
                                <strong>{{ item.title }}.</strong> {{ item.body }}
                            </li>
                        </ul>
                        <h3 class="mk-h3 sp__sub">
                            How close the match is
                        </h3>
                        <ul class="sp-list">
                            <li
                                v-for="item in SP_MATCHES"
                                :key="item.title"
                            >
                                <strong>{{ item.title }}.</strong> {{ item.body }}
                            </li>
                        </ul>
                    </div>
                    <div class="sp-split__media">
                        <ShShot stem="sh-image-verdict-v2" />
                    </div>
                </div>
            </MkBand>

            <!-- The migration plan, from the SBOM, the build and the deployment -->
            <MkBand
                id="migration-plan"
                tone="sand"
            >
                <div class="sp__col">
                    <span class="mk-ey">The migration plan</span>
                    <h2 class="mk-h2">
                        A plan written from what you build and what you run
                    </h2>
                    <p class="mk-body mk-body--lead">
                        A recommendation is only useful once someone makes the change. The plan reads
                        three things you already have and writes the change for you, so a better base
                        is a review and a merge rather than a project.
                    </p>
                </div>

                <div class="mk-g3 sp-inputs">
                    <div
                        v-for="item in SP_PLAN_INPUTS"
                        :key="item.title"
                        class="mk-card sp-fact reveal-on-scroll"
                    >
                        <h3 class="sp-fact__title">
                            {{ item.title }}
                        </h3>
                        <p class="sp-fact__body">
                            {{ item.body }}
                        </p>
                    </div>
                </div>

                <div class="sp-split">
                    <ol class="sp-steps sp-split__text">
                        <li
                            v-for="(step, i) in SP_PLAN_STEPS"
                            :key="step.title"
                        >
                            <span class="sp-steps__n">{{ String(i + 1).padStart(2, '0') }}</span>
                            <div>
                                <h3 class="sp-steps__title">
                                    {{ step.title }}
                                </h3>
                                <p class="sp-steps__body">
                                    {{ step.body }}
                                </p>
                            </div>
                        </li>
                    </ol>
                    <div class="sp-split__media sp-split__media--stack">
                        <ShShot stem="sh-migrate-plan-v2" />
                        <ShShot stem="sh-built-runs" />
                    </div>
                </div>

                <h3 class="mk-h3 sp__sub">
                    What is written for you
                </h3>
                <div class="mk-g3 sp-written">
                    <div
                        v-for="item in SP_WRITTEN"
                        :key="item.title"
                        class="sp-written__item"
                    >
                        <strong>{{ item.title }}</strong>
                        <span>{{ item.desc }}</span>
                    </div>
                </div>

                <h3 class="mk-h3 sp__sub">
                    The evidence behind each move
                </h3>
                <div class="mk-g3 sp-written">
                    <div
                        v-for="item in SP_EVIDENCE"
                        :key="item.title"
                        class="sp-written__item"
                    >
                        <strong>{{ item.title }}</strong>
                        <span>{{ item.desc }}</span>
                    </div>
                </div>

                <RouterLink
                    to="/articles/vulnerability-reduction"
                    class="mk-lk mk-lk--spaced"
                    @click="trackCrossLink('/articles/vulnerability-reduction')"
                >
                    How two changes take most findings out of a scan &rarr;
                </RouterLink>
            </MkBand>

            <!-- Pillar 2: Safe Harbour versions, pin clean -->
            <MkBand id="pillar-safe-harbour">
                <div class="sp__col">
                    <span class="mk-ey">02 · Pin clean</span>
                    <h2 class="mk-h2">
                        Safe Harbour: upgrade to the closest clean version
                    </h2>
                    <p class="mk-body mk-body--lead">
                        When you do need to move, the question isn't "what's newest". It's
                        "what's safe, and how little do I have to change to get there?" Safe
                        Harbour answers both with one version policy you apply across every manifest. Let the
                        <strong>autofix CLI</strong> apply it automatically, or run a
                        <strong>full version analysis</strong> that surfaces every safe version
                        and recommends the one closest to your current version with the fewest
                        problems, available from the <strong>CLI, API, and the Resolve Platform</strong>.
                    </p>
                    <RouterLink
                        to="/articles/announcing-safe-harbour"
                        class="mk-lk mk-lk--spaced"
                        @click="trackCrossLink('/articles/announcing-safe-harbour')"
                    >
                        Read the Safe Harbour announcement &rarr;
                    </RouterLink>
                </div>

                <div class="mk-g2 sp-presets">
                    <div
                        v-for="policy in SP_POLICIES"
                        :key="policy.id"
                        class="mk-card sp-preset reveal-on-scroll"
                    >
                        <div class="sp-preset__head">
                            <VIcon
                                :icon="POLICY_ICONS[policy.id]"
                                size="22"
                                class="sp-preset__icon"
                            />
                            <h3 class="sp-preset__name">
                                {{ policy.label }}
                            </h3>
                        </div>
                        <p class="sp-preset__tagline">
                            {{ policy.summary }}
                        </p>
                        <p class="sp-preset__body">
                            {{ policy.detail }}
                        </p>
                    </div>
                </div>

                <div class="sp__shot">
                    <ShShot stem="sh-packages" />
                </div>

                <p class="mk-body mk-body--lead sp__matrix-lead">
                    Apply a policy to a whole manifest, fix problems deep in the resolved tree and
                    open a pull request with the
                    <RouterLink
                        to="/features/manifest-curator"
                        class="mk-lk"
                    >
                        dependency curator
                    </RouterLink>.
                </p>

                <!-- Live Safe Harbour explorer -->
                <h3 class="mk-h3">
                    See it on real packages
                </h3>
                <p class="mk-body mk-body--lead sp__matrix-lead">
                    Every published version of five packages, scored live against the
                    Vulnesis VDB, each showing a different axis: <strong>django</strong>
                    (PyPI, dense with end-of-life lines and no clean release left),
                    <strong>celery</strong> (PyPI, with a clean closest-safe pick),
                    <strong>axios</strong> (npm, malware-flagged releases),
                    <strong>k8s.io/kubernetes</strong> (Go, CVE-rich), and a
                    <strong>curl</strong> Homebrew bottle. Green is <strong>Safe
                        Harbour</strong>: clean of vulnerabilities, exploits, malware and
                    end-of-life. Pick your current version to see the closest
                    <em>Stable</em> upgrade.
                </p>
                <div class="sp-matrix__grid">
                    <VersionSafetyMatrix
                        v-for="p in matrixPackages"
                        :key="p.sampleKey"
                        :sample-key="p.sampleKey"
                        :name="p.name"
                        :ecosystem="p.ecosystem"
                        :display-name="p.displayName"
                    />
                </div>

                <div class="sp__col">
                    <VExpansionPanels
                        variant="accordion"
                        class="sp-deepdive"
                    >
                        <VExpansionPanel>
                            <VExpansionPanelTitle
                                class="sp-deepdive__title"
                                @click="trackReveal('safe-harbour')"
                            >
                                <VIcon
                                    icon="mdi-tune-variant"
                                    size="18"
                                    class="me-2"
                                />
                                Technical deep dive: how Safe Harbour picks a version
                            </VExpansionPanelTitle>
                            <VExpansionPanelText>
                                <div class="sp-tech">
                                    <h4>API-level, no source upload</h4>
                                    <p>
                                        Safe Harbour resolves against package and version metadata, so it
                                        works without access to your source code. Point it at a dependency
                                        and a current version and it returns the safe set. That makes it equally
                                        usable from a developer's terminal, a CI job, or the Resolve Platform.
                                    </p>
                                    <h4>"Closest safe" is the whole point</h4>
                                    <p>
                                        Rather than always jumping to the newest release, the recommendation
                                        walks the available versions, eliminates any with known problems, and
                                        ranks what remains by <strong>distance from where you are</strong>,
                                        preferring the smallest move (ideally a patch or minor bump) that
                                        clears the vulnerability. The presets are just policy over that ranking:
                                        <code>safest</code> takes the highest stable release with a clean
                                        record, <code>latest</code> the highest stable release,
                                        <code>stable</code> the stable release closest to yours, and
                                        <code>rolling</code> the version closest to yours from the most
                                        recent release day. Developers can pull the same logic into their workflow via
                                        the <code>dependency-choice</code> skill in their AI coding agent, or
                                        the dependency guard, which applies the same ranking unprompted.
                                    </p>
                                    <p>
                                        Because every candidate is checked against the same intelligence the
                                        firewall enforces, the version Safe Harbour recommends is one the
                                        firewall would also let through: remediation and prevention agree.
                                    </p>
                                </div>
                            </VExpansionPanelText>
                        </VExpansionPanel>
                    </VExpansionPanels>
                </div>
            </MkBand>

            <!-- Where Strix investigates and supports -->
            <MkBand id="pix">
                <div class="sp-split">
                    <div class="sp-split__text">
                        <span class="mk-ey">With Strix</span>
                        <h2 class="mk-h2">
                            Strix investigates, Safe Harbour decides what to move to
                        </h2>
                        <p class="mk-body mk-body--lead">
                            {{ SP_PIX_INTRO }}
                        </p>
                        <ul class="sp-pix">
                            <li
                                v-for="item in SP_PIX"
                                :key="item.title"
                                class="sp-pix__item"
                            >
                                <span class="sp-pix__where">{{ item.where }}</span>
                                <h3 class="sp-pix__title">
                                    {{ item.title }}
                                </h3>
                                <p class="sp-pix__body">
                                    {{ item.body }}
                                </p>
                            </li>
                        </ul>
                        <div class="sp-links">
                            <RouterLink
                                to="/features/ai"
                                class="mk-lk"
                                @click="trackCrossLink('/features/ai')"
                            >
                                What else Strix does &rarr;
                            </RouterLink>
                            <RouterLink
                                to="/features/software-factory"
                                class="mk-lk"
                                @click="trackCrossLink('/features/software-factory')"
                            >
                                Safe Harbour work in the Software Factory &rarr;
                            </RouterLink>
                        </div>
                    </div>
                    <div class="sp-split__media sp-split__media--stack">
                        <ShShot stem="sh-strix-checks" />
                        <ShShot stem="sh-strix-checks-session" />
                    </div>
                </div>
            </MkBand>

            <!-- Pillar 3: Package Firewall, keep it clean -->
            <MkBand id="pillar-firewall">
                <div class="sp__col">
                    <span class="mk-ey">03 · Keep it clean</span>
                    <h2 class="mk-h2">
                        Never install what you would have to patch
                    </h2>
                    <p class="mk-body mk-body--lead">
                        Once the base and the versions are clean, keep them that way. The
                        <strong>Package Firewall</strong> sits in front of the registries your
                        developers and pipelines already pull from and enforces one organisation
                        policy on every request, so risky, malicious or untested versions are turned
                        away before they reach a build.
                    </p>
                    <p class="mk-body mk-body--lead">
                        Want control without a proxy? The same checks ship as
                        <strong>free tools built into the CLI</strong>. Run them in your CI/CD
                        and inside your AI coding agents to gate dependencies as they're added.
                        <RouterLink
                            to="/features/ai"
                            class="mk-lk"
                            @click="trackCrossLink('/features/ai')"
                        >
                            See the free AI &amp; CLI tooling &rarr;
                        </RouterLink>
                    </p>
                    <VExpansionPanels
                        variant="accordion"
                        class="sp-deepdive"
                    >
                        <VExpansionPanel>
                            <VExpansionPanelTitle
                                class="sp-deepdive__title"
                                @click="trackReveal('firewall')"
                            >
                                <VIcon
                                    icon="mdi-tune-variant"
                                    size="18"
                                    class="me-2"
                                />
                                Technical deep dive: how the firewall works
                            </VExpansionPanelTitle>
                            <VExpansionPanelText>
                                <div class="sp-tech">
                                    <h4>A transparent proxy in front of the real registries</h4>
                                    <p>
                                        Point your package manager at <code>packages.vulnes.is</code>
                                        and it transparently fronts the upstream you already use:
                                        <code>proxy.golang.org</code>, <code>sum.golang.org</code> and
                                        <code>index.golang.org</code> plus the pkg.go.dev API,
                                        <code>registry.npmjs.org</code>, the
                                        <code>pypi.org</code> Simple API, <code>index.crates.io</code> /
                                        <code>static.crates.io</code>, <code>rubygems.org</code>,
                                        <code>repo.hex.pm</code>, <code>pub.dev</code>,
                                        <code>formulae.brew.sh</code> with <code>ghcr.io</code> bottles,
                                        the OCI <code>/v2</code> protocol on <code>registry-1.docker.io</code>,
                                        Maven Central, NuGet, Conda, Helm, and the Debian / Alpine / RPM /
                                        Arch / AUR worlds. One endpoint, one policy, every ecosystem.
                                    </p>

                                    <h4>Two enforcement paradigms</h4>
                                    <ul>
                                        <li>
                                            <strong>Metadata version-filtering.</strong> For registries that
                                            publish a version list, the firewall rewrites that listing so the
                                            resolver never even sees a blocked version, and repoints the
                                            "latest" tag when it pointed at a version that was removed. The
                                            install simply resolves to a safe version with no errors to debug.
                                        </li>
                                        <li>
                                            <strong>Artifact gating.</strong> For signed or digest-addressed
                                            registries (OCI, Homebrew bottles), the metadata is served
                                            untouched so signatures stay valid, and the gate is applied to the
                                            artifact download itself.
                                        </li>
                                    </ul>

                                    <h4>What the policy checks, per version</h4>
                                    <p>
                                        Around a dozen controls evaluated for each version: CVSS, EPSS and
                                        Coalition ESS thresholds; CISA KEV and VulnCheck KEV; weaponised
                                        exploitation; active in-the-wild sightings; public PoC; and
                                        malware / bad-actor reputation. Two supply-chain-specific defences
                                        round it out: a <strong>cooldown window</strong> that holds
                                        brand-new releases for a configurable period (the window in which a
                                        hijacked release is most dangerous), and a
                                        <strong>known-bad artifact-hash</strong> gate that rejects any
                                        download whose advertised digest matches a known-malicious file,
                                        even if it's been renamed or republished.
                                    </p>

                                    <h4>It speaks each protocol natively</h4>
                                    <p>
                                        Blocks come back as protocol-correct, semantic responses so the native
                                        client behaves sensibly rather than hanging or erroring opaquely, and
                                        the edge cases each ecosystem throws are handled: scoped npm names
                                        (<code>@scope%2fname</code>), tarball pass-through, gzip metadata
                                        decode-and-reframe, the AUR unified <code>/rpc</code> POST path used by
                                        paru, Go's <code>@latest</code> / <code>@v/list</code> /
                                        <code>.info</code> / <code>.mod</code> / <code>.zip</code> endpoints,
                                        Dart pub bearer auth, and OCI <code>sha256:</code> blob and manifest
                                        paths.
                                    </p>

                                    <h4>Built to stay out of the critical path</h4>
                                    <p>
                                        Performance comes from paradigm, not luck. Each version's verdict is
                                        <strong>materialised ahead of time</strong> and served from a hot
                                        in-process cache, so the common request is a single fast lookup. A
                                        <strong>fast-path with source-of-truth fallback</strong> keeps rare
                                        cache misses correct, recomputing in a
                                        <strong>non-blocking background refresh</strong> rather than on the request. Decision
                                        logging is <strong>batched and written asynchronously</strong> off the
                                        response path, and data access is pooled and pipelined to suit a
                                        transaction-pooled database, so enforcement adds negligible latency to
                                        an install.
                                    </p>
                                </div>
                            </VExpansionPanelText>
                        </VExpansionPanel>
                    </VExpansionPanels>
                </div>
            </MkBand>

            <!-- The firewall release, as the page's one ink band -->
            <PackageFirewallSpotlight context="firewall" />

            <!-- Pillar 3: Vendor-aware patch advice -->
            <MkBand id="pillar-vendor">
                <div class="sp__col">
                    <span class="mk-ey">04 · Advise</span>
                    <h2 class="mk-h2">
                        Vendor-aware patch advice
                    </h2>
                    <p class="mk-body mk-body--lead">
                        What cannot move yet still needs a patch, and real vendors do not ship fixes
                        the way a package registry does: Red Hat <em>backports</em> a fix into an older
                        release, Ubuntu ships a USN for a specific LTS, CISA puts a hard
                        <em>due date</em> on a KEV entry. Vulnesis sources that guidance from the
                        <strong>VDB</strong>, so the patches you are left with match how your vendor
                        actually ships the fix.
                    </p>
                    <RouterLink
                        to="/articles/vendor-patching-archives"
                        class="mk-lk mk-lk--spaced"
                        @click="trackCrossLink('/articles/vendor-patching-archives')"
                    >
                        Browse the vendor patching archives &rarr;
                    </RouterLink>
                    <VExpansionPanels
                        variant="accordion"
                        class="sp-deepdive"
                    >
                        <VExpansionPanel>
                            <VExpansionPanelTitle
                                class="sp-deepdive__title"
                                @click="trackReveal('vendor')"
                            >
                                <VIcon
                                    icon="mdi-tune-variant"
                                    size="18"
                                    class="me-2"
                                />
                                Technical deep dive: where the patch data comes from
                            </VExpansionPanelTitle>
                            <VExpansionPanelText>
                                <div class="sp-tech">
                                    <h4>{{ VDB_SOURCES }} sources, normalised into one model</h4>
                                    <p>
                                        The VDB aggregates {{ VDB_SOURCES }} upstream authorities and normalises each
                                        vendor's own advisory dialect (Microsoft Patch Tuesday, Red Hat RHSA,
                                        Canonical USN, Broadcom/VMware VMSA, Amazon Linux ALAS, Cisco
                                        <code>cisco-sa</code>, Google Project Zero, and more) into a single,
                                        cross-referenced model. So a fix expressed as a distro erratum lines up
                                        with the same CVE expressed as a GHSA or an OSV record.
                                    </p>
                                    <h4>Enriched for action, signed where possible</h4>
                                    <p>
                                        Every entry carries the cross-vendor signals that decide urgency (CISA
                                        / VulnCheck KEV listing, EPSS percentile, PoC and exploit maturity,
                                        ransomware overlap, EOL cycles), and ships downloadable CSAF / VEX
                                        wherever the upstream publishes it. Container builds get the extra
                                        dimension that matters in practice: the
                                        <strong>same package has a different vulnerability footprint per registry variant</strong>
                                        (e.g. Docker Hub vs Chainguard vs Wolfi), and the advice reflects it.
                                    </p>
                                    <p>
                                        This is the same data that powers the firewall's block decisions and
                                        Safe Harbour's recommendations: one source of truth across prevent,
                                        remediate, and advise.
                                    </p>
                                </div>
                            </VExpansionPanelText>
                        </VExpansionPanel>
                    </VExpansionPanels>
                </div>
            </MkBand>

            <!-- How they fit together -->
            <MkBand
                id="loop"
                tone="sand"
            >
                <span class="mk-ey">Start hardened · Pin clean · Keep it clean</span>
                <h2 class="mk-h2">
                    Avoid first, patch what is left
                </h2>
                <p class="mk-lede">
                    The parts work as one loop, backed by one body of intelligence:
                </p>
                <div class="sp-loop__steps">
                    <div class="mk-card sp-loop__step">
                        <VIcon
                            icon="mdi-layers-triple-outline"
                            size="22"
                        />
                        <strong>Start hardened</strong>
                        <span>A hardened base removes the findings that came with the image.</span>
                    </div>
                    <VIcon
                        icon="mdi-arrow-right"
                        size="18"
                        class="sp-loop__arrow"
                    />
                    <div class="mk-card sp-loop__step">
                        <VIcon
                            icon="mdi-anchor"
                            size="22"
                        />
                        <strong>Pin clean</strong>
                        <span>Safe Harbour pins every package to a version with no known vulnerability, exploit or malware report.</span>
                    </div>
                    <VIcon
                        icon="mdi-arrow-right"
                        size="18"
                        class="sp-loop__arrow"
                    />
                    <div class="mk-card sp-loop__step">
                        <VIcon
                            icon="mdi-shield-check-outline"
                            size="22"
                        />
                        <strong>Keep it clean</strong>
                        <span>The firewall keeps risky versions out, and vendor aware advice covers what cannot move yet.</span>
                    </div>
                </div>
            </MkBand>

            <!-- Competitor comparison (parity with SSR renderFirewallCompare) -->
            <FirewallCompareSection heading="Safe Patching vs other supply-chain tools" />

            <MkFaq
                :items="SP_FAQ"
                title="Safe Harbour: questions people ask"
            />

            <MkCta
                location="safe_patching_footer"
                lede="See a hardened base, a written migration plan and clean package versions on your own images and repositories."
                secondary-text="See pricing"
                secondary-to="/pricing"
                :docs-href="DOCS.scaAutofixStrategies"
                docs-label="Safe Harbour documentation"
                docs-track="docs_safe_patching_footer"
            >
                <template #title>
                    Start from a <em>hardened base</em>.
                </template>
            </MkCta>
        </div>
    </SeoPageLayout>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;

.sp {
    @include mk.root;
    @include mk.all;
    @include mk.reveal;
}

.sp__summary { margin: 0 0 40px; }

.sp__col { max-width: 860px; }

.sp__sub { margin: 40px 0 16px; }

.sp__shot { margin: 32px 0; }

.sp-facts, .sp-inputs { margin-top: 8px; }

.sp-fact {
    &__title { font-size: 16px; font-weight: 600; color: var(--vx-ink); margin: 0 0 8px; }
    &__body { font-size: 14px; line-height: 1.6; color: var(--vx-fg-muted); margin: 0; }
}

.sp-split {
    display: flex;
    gap: 48px;
    align-items: flex-start;
    margin-top: 16px;

    &__text { flex: 1 1 0; min-width: 0; }
    &__media { flex: 1.2 1 0; min-width: 0; margin-top: 40px; }
    &__media--stack { display: flex; flex-direction: column; gap: 24px; }
}

@media (max-width: 960px) {
    .sp-split { flex-direction: column; }
    .sp-split__media { width: 100%; margin-top: 0; }
}

.sp-list {
    margin: 16px 0 0;
    padding-left: 20px;
    font-size: 15px;
    line-height: 1.6;
    color: var(--vx-fg-muted);

    li { margin-bottom: 8px; }
    strong { color: var(--vx-ink); }
}

.sp-steps {
    list-style: none;
    margin: 40px 0 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 18px;

    li { display: flex; gap: 14px; padding-top: 14px; border-top: 1px solid mk.$hair; }

    &__n { font-family: mk.$mono; font-size: 13px; color: mk.$mint-on-light; padding-top: 2px; }
    &__title { font-size: 16px; font-weight: 600; color: var(--vx-ink); margin: 0 0 4px; }
    &__body { font-size: 15px; line-height: 1.55; color: var(--vx-fg-muted); margin: 0; }
}

.sp-written {
    &__item {
        display: flex;
        flex-direction: column;
        gap: 6px;
        padding-top: 14px;
        border-top: 1px solid mk.$hair;

        strong { font-size: 15px; color: var(--vx-ink); }
        span { font-size: 14px; line-height: 1.55; color: var(--vx-fg-muted); }
    }
}

.sp-pix {
    list-style: none;
    margin: 24px 0 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 16px;

    &__item { padding-top: 14px; border-top: 1px solid mk.$hair; }
    &__where { font-family: mk.$mono; font-size: 11px; letter-spacing: 0.12em; text-transform: uppercase; color: mk.$mint-on-light; }
    &__title { font-size: 16px; font-weight: 600; color: var(--vx-ink); margin: 4px 0; }
    &__body { font-size: 15px; line-height: 1.55; color: var(--vx-fg-muted); margin: 0; }
}

.sp-links { display: flex; flex-wrap: wrap; gap: 12px 28px; margin-top: 24px; }


.sp-pillar-card {
    display: flex;
    flex-direction: column;
    height: 100%;

    &__icon { color: var(--vx-mint-strong); margin-bottom: 14px; }

    .mk-card__title { margin-top: 6px; }
    .mk-card__desc { font-size: 14px; margin: 8px 0 16px; }

    &__more {
        margin-top: auto;
        display: inline-flex;
        align-items: center;
        font-weight: 600;
        font-size: 14px;
        color: mk.$mint-on-light;
    }
}

.sp .mk-card.sp-pillar-card:hover { transform: translateY(-2px); box-shadow: var(--shadow-pop); }

.sp-presets { margin: 40px 0; }

.sp-preset {
    &__head {
        display: flex;
        align-items: center;
        gap: 10px;
        margin-bottom: 10px;
    }

    &__icon { color: var(--vx-mint-strong); }

    &__name {
        font-size: 17px;
        font-weight: 600;
        color: var(--vx-ink);
        margin: 0;
    }

    &__tagline {
        font-size: 15px;
        font-weight: 600;
        color: mk.$mint-on-light;
        margin: 0 0 8px;
    }

    &__body {
        font-size: 15px;
        line-height: 1.6;
        color: var(--vx-fg-muted);
        margin: 0 0 14px;
    }

    &__bestfor {
        font-size: 14px;
        line-height: 1.5;
        color: var(--vx-fg-muted);
        margin: 0;

        span {
            display: block;
            font-family: mk.$mono;
            font-size: 11px;
            letter-spacing: 0.12em;
            text-transform: uppercase;
            color: var(--vx-ink);
        }
    }
}

.sp__matrix-lead { max-width: 860px; margin: 0 0 24px; }

.sp-matrix__grid {
    display: flex;
    flex-direction: column;
    gap: 24px;
}

.sp-deepdive {
    margin-top: 28px;
    border-radius: 12px;
    overflow: hidden;
    border: 1px solid mk.$hair;

    &__title {
        font-weight: 600;
        color: var(--vx-ink);
    }
}

.sp-tech {
    font-size: 15px;
    line-height: 1.7;
    color: var(--vx-fg-muted);

    h4 {
        font-size: 16px;
        font-weight: 600;
        color: var(--vx-ink);
        margin: 20px 0 8px;

        &:first-child { margin-top: 4px; }
    }

    p { margin: 0 0 14px; }

    ul {
        margin: 0 0 14px;
        padding-left: 20px;
    }

    li { margin-bottom: 8px; }

    strong { color: var(--vx-ink); }

    code {
        font-family: mk.$mono;
        font-size: 0.85em;
        background: var(--vx-ink-05);
        color: var(--vx-ink);
        padding: 1px 6px;
        border-radius: 6px;
    }
}

.sp-loop__steps {
    display: flex;
    align-items: stretch;
    gap: 16px;
    flex-wrap: wrap;
    margin-top: 40px;
}

.sp-loop__step {
    flex: 1 1 220px;
    display: flex;
    flex-direction: column;
    gap: 6px;

    .v-icon { color: var(--vx-mint-strong); }

    strong {
        font-size: 17px;
        font-weight: 600;
        color: var(--vx-ink);
    }

    span {
        font-size: 14px;
        line-height: 1.55;
        color: var(--vx-fg-muted);
    }
}

.sp-loop__arrow {
    align-self: center;
    color: var(--vx-mint-strong);
}

@media (max-width: 760px) {
    .sp-loop__arrow { transform: rotate(90deg); }
}
</style>
