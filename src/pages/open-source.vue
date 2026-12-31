<script setup lang="ts">
// Vulnesis open source: the flagship projects, the standards and public data we
// write, the Rego rule packs, the libraries underneath, and every install
// channel. The SSR copy of this page is in src/ssr/pages.ts (openSource) and
// must say the same things.
import SeoPageLayout from '@/components/SeoPageLayout.vue'
import { useGA4 } from '@shared/ga4-client'
import { onMounted, onUnmounted } from 'vue'
import { DOCS } from '@/shared/docs-links'

interface RepoLink {
    label: string
    href?: string
    to?: string
}

interface ProjectCard {
    title: string
    body: string
    links: RepoLink[]
    licence?: string
    licenceTone?: 'ink' | 'sand'
    osi?: boolean
}

interface RulePack {
    name: string
    body: string
    licence?: string
    href?: string
}

const LD_ID = 'open-source-ld'
const OSI_LOGO = '/icons/logo/osi.png'

const ga4 = useGA4()

const stats = [
    { n: '25', label: 'public repositories' },
    { n: '3,861', label: 'Rego rules in the registry' },
    { n: 'GNA 110', label: 'GCVE numbering authority', accent: true },
]

const cliChips = ['OPA', 'CycloneDX SBOM', 'SARIF', 'Reachability', 'Malware', 'AI-BOM', 'CBOM', 'VEX']

const cliLinks: RepoLink[] = [
    { label: 'View repository', href: 'https://github.com/Vulnesis/cli' },
    { label: 'Scanner docs', href: DOCS.cli },
    { label: 'Code scanner', to: '/features/code-scanner' },
]

const flagships = [
    {
        title: 'Belai',
        licence: 'Apache-2.0',
        body: 'A safer LLM coding harness. Sealed delimiters with a nonce and SHA-256 hash, a security classifier on every untrusted tool result, and fail-closed posture gates, built into the harness. Agents, crews and a shared kanban run on your own machines with no telemetry.',
        install: 'brew install vulnesis/tap/belai',
        links: [
            { label: 'Vulnesis/belai', href: 'https://github.com/Vulnesis/belai' },
            { label: 'belai.vulnes.is', href: 'https://belai.vulnes.is/' },
        ],
    },
    {
        title: 'Strix AI Coding Skill',
        licence: 'Apache-2.0',
        body: 'Adds VDB lookups and remediation hints to Claude Code, Cursor, Windsurf, Codex, Gemini CLI and anything else that reads SKILLS.md. Eighteen skills, five subagents and three guard hooks, installed into ten coding agents with one command.',
        install: 'vulnesis agent install',
        links: [
            { label: 'Vulnesis/strix-ai-coding-assistant', href: 'https://github.com/Vulnesis/strix-ai-coding-assistant' },
            { label: 'Strix docs', href: DOCS.pix },
        ],
    },
]

const standards: ProjectCard[] = [
    {
        title: 'IETF CRIT spec',
        licence: 'IETF draft',
        licenceTone: 'sand',
        body: 'Cloud Resource Identifier Templates, an active IETF draft (draft-vulnetix-crit-02) for telling tools which AWS, Azure, GCP, Cloudflare or Oracle resources a CVE actually affects. Parameterised over ARNs and Resource IDs, with fix-propagation and exposure-window metadata.',
        links: [
            { label: 'Vulnesis/ietf-crit-spec', href: 'https://github.com/Vulnesis/ietf-crit-spec' },
            { label: 'datatracker', href: 'https://datatracker.ietf.org/doc/draft-vulnetix-crit/' },
        ],
    },
    {
        title: 'GCVE advisory database',
        licence: 'CC-BY-4.0',
        body: 'Every vulnerability Vulnesis finds is issued as GCVE GNA 110 and committed here first, in CVE JSON 5, OSV and Vulnesis formats, so the original source of our own records is something you can clone.',
        links: [
            { label: 'Vulnesis/advisory-database', href: 'https://github.com/Vulnesis/advisory-database' },
            { label: 'Open feed', href: 'https://gcve.vulnes.is/' },
        ],
    },
    {
        title: 'Transparency Exchange API',
        licence: 'OWASP · CycloneDX',
        licenceTone: 'sand',
        body: 'The TEA 1.0 server Vulnesis built and donated to OWASP. It answers discovery from a product identifier and passes 213 of 213 conformance cases.',
        links: [{ label: 'CycloneDX/transparency-exchange-api', href: 'https://github.com/CycloneDX/transparency-exchange-api' }],
    },
    {
        title: 'Python SSVC SDK',
        licence: 'MIT',
        osi: true,
        body: 'Stakeholder-Specific Vulnerability Categorization in Python. Drop-in scoring with no service call.',
        links: [{ label: 'Vulnesis/python-ssvc', href: 'https://github.com/Vulnesis/python-ssvc' }],
    },
    {
        title: 'TypeScript SSVC SDK',
        licence: 'MIT',
        osi: true,
        body: 'Same SSVC scoring, idiomatic TypeScript. Zero deps.',
        links: [{ label: 'Vulnesis/typescript-ssvc', href: 'https://github.com/Vulnesis/typescript-ssvc' }],
    },
    {
        title: 'Breach Notes',
        licence: 'MIT',
        osi: true,
        body: 'Curated post-mortems of public breaches, in plain English. Subscribe via RSS or read the source on GitHub.',
        links: [
            { label: 'Vulnesis/breach-notes', href: 'https://github.com/Vulnesis/breach-notes' },
            { label: 'RSS feed', href: 'https://breachnotes.vulnes.is/index.xml' },
        ],
    },
]

const rulePacks: RulePack[] = [
    { name: 'community-rules', body: 'community Rego SAST rules', href: 'https://github.com/Vulnesis/community-rules' },
    { name: 'sast-rule-evals', body: 'test cases for the built-in SAST rules', licence: 'Apache-2.0' },
    { name: 'opa-aquasecurity-trivy', body: 'Trivy checks as Rego', licence: 'Apache-2.0' },
    { name: 'opa-checkmarx-kics', body: 'KICS intent rules', licence: 'Apache-2.0' },
    { name: 'opa-fugue-regula', body: 'Regula IaC rules', licence: 'Apache-2.0' },
    { name: 'opa-snyk-labs-iac', body: 'IaC rules', licence: 'Apache-2.0' },
    { name: 'opa-cds-aws-tf', body: 'AWS Terraform rules', licence: 'Apache-2.0' },
    { name: 'opa-cigna-tf', body: 'Terraform rules', licence: 'Apache-2.0' },
    { name: 'opa-gosec', body: 'gosec rules as Rego', href: 'https://github.com/Vulnesis/opa-gosec' },
    { name: 'opa-py-ruff', body: 'Ruff rules as Rego', href: 'https://github.com/Vulnesis/opa-py-ruff' },
]

const libraries: ProjectCard[] = [
    {
        title: 'malscan-engine',
        body: 'The Go module behind malscan: four detector families that read installed dependency bytes and return explainable verdicts.',
        links: [{ label: 'Vulnesis/malscan-engine', href: 'https://github.com/Vulnesis/malscan-engine' }],
    },
    {
        title: 'vdb-cyclonedx',
        body: 'A Go parser and builder for CycloneDX 1.2 to 1.7, used wherever Vulnesis reads or writes an SBOM, CBOM or AI-BOM.',
        links: [{ label: 'Vulnesis/vdb-cyclonedx', href: 'https://github.com/Vulnesis/vdb-cyclonedx' }],
    },
    {
        title: 'tea-insights',
        body: 'The data layer behind TEA Insights, where every count is labelled with the CEL predicate that produced it.',
        links: [{ label: 'Vulnesis/tea-insights', href: 'https://github.com/Vulnesis/tea-insights' }],
    },
    {
        title: 'sca-manifest-fixtures',
        body: 'Real manifests and lockfiles for more than 30 package managers, the fixtures the SCA scanner is tested against.',
        links: [{ label: 'Vulnesis/sca-manifest-fixtures', href: 'https://github.com/Vulnesis/sca-manifest-fixtures' }],
    },
    {
        title: 'Malware STIX feeds',
        body: 'Per-ecosystem STIX 2.1 indicators of malicious domains and URLs, refreshed every 15 minutes with sha256 sidecars.',
        links: [{ label: 'vulnes.is/malscan-stix', to: '/integrations/stix' }],
    },
    {
        title: 'homebrew-tap and scoop-bucket',
        licence: 'AGPL-3.0',
        body: 'The install channels for macOS, Linux and Windows, with every formula and manifest public.',
        links: [
            { label: 'homebrew-tap', href: 'https://github.com/Vulnesis/homebrew-tap' },
            { label: 'scoop-bucket', href: 'https://github.com/Vulnesis/scoop-bucket' },
        ],
    },
]

const installs = [
    { channel: 'Homebrew', prompt: '$', cmd: 'brew install vulnesis/tap/vulnesis' },
    { channel: 'Scoop', prompt: '$', cmd: 'scoop install vulnesis' },
    { channel: 'Nix', prompt: '$', cmd: 'nix profile install github:Vulnesis/cli' },
    { channel: 'Go', prompt: '$', cmd: 'go install github.com/vulnesis/cli@latest' },
    { channel: 'GitHub Actions', prompt: 'uses:', cmd: 'Vulnesis/cli@v0' },
    { channel: 'Editors and browsers', prompt: '', cmd: 'Open VSX · Chrome · Firefox' },
]

const trackCta = (location: string, action: string): void => {
    ga4.trackEvent('cta_click', { button_location: location, action, page: 'open_source' })
}

const trackLink = (target: string): void => {
    ga4.trackEvent('feature_interaction', { feature_name: target, page: 'open_source' })
}

onMounted(() => {
    ga4.trackPageView('/open-source')

    const script = document.createElement('script')

    script.type = 'application/ld+json'
    script.id = LD_ID
    script.textContent = JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        '@id': 'https://www.vulnes.is/open-source#webpage',
        name: 'Vulnesis open source',
        description: 'The binaries and specifications Vulnesis runs in production, open source under OSI-approved licences: the Vulnesis CLI, Belai, the Strix AI coding skill, the IETF CRIT draft, the GCVE advisory database, Rego rule packs and the libraries underneath.',
        url: 'https://www.vulnes.is/open-source',
        isPartOf: { '@id': 'https://www.vulnes.is/#website' },
        about: ['Open source security tooling', 'Software composition analysis', 'OPA Rego rules', 'GCVE', 'CycloneDX'],
    })
    document.head.appendChild(script)
})

onUnmounted(() => {
    document.getElementById(LD_ID)?.remove()
})
</script>

<template>
    <SeoPageLayout
        title="Vulnesis Open Source, tools we use ourselves"
        description="The binaries and specifications Vulnesis runs in production, open source under OSI-approved licences: the Vulnesis CLI, Belai, the Strix AI coding skill, the IETF CRIT draft, the GCVE advisory database, Rego rule packs and the libraries underneath."
        keywords="open source security tools, open source SCA scanner, AGPL security scanner, Vulnesis CLI, Belai, OPA Rego rules, IETF CRIT, GCVE advisory database, SSVC SDK, CycloneDX library, Transparency Exchange API, malscan, STIX feeds"
    >
        <div class="os-page">
            <!-- Hero -->
            <section class="os-hero">
                <div class="os-wrap os-split os-hero__inner">
                    <div class="os-hero__copy">
                        <div class="os-ey os-ey--mint">
                            Open source
                        </div>
                        <h1 class="os-h1">
                            Tools we use ourselves
                        </h1>
                        <p class="os-hero__lede">
                            These are the same binaries and specifications Vulnesis runs in production, and you can inspect, fork or run any of them without an account. The standards we write are public, and so is every vulnerability record we publish.
                        </p>
                    </div>
                    <div class="os-stats">
                        <div
                            v-for="s in stats"
                            :key="s.n"
                        >
                            <div
                                class="os-stats__n"
                                :class="{ 'os-stats__n--accent': s.accent }"
                            >
                                {{ s.n }}
                            </div>
                            <div class="os-stats__label">
                                {{ s.label }}
                            </div>
                        </div>
                        <div class="os-stats__osi">
                            <img
                                :src="OSI_LOGO"
                                alt="Open Source Initiative"
                                width="44"
                                height="44"
                            >
                            <div class="os-stats__label">
                                OSI-approved<br>licences
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            <!-- Flagships -->
            <section
                id="flagships"
                class="os-section os-section--first"
            >
                <div class="os-wrap">
                    <div class="os-ey os-ey--strong">
                        Flagships
                    </div>
                    <h2 class="os-h2">
                        Three projects that carry the platform
                    </h2>
                    <div class="os-split os-cli">
                        <div class="os-cli__copy">
                            <div class="os-cli__tags">
                                <span class="os-ey os-cli__flag">Flagship repo</span>
                                <span class="os-lic os-lic--deep">AGPL-3.0</span>
                            </div>
                            <h3 class="os-h3 os-cli__title">
                                Code Scanner CLI
                            </h3>
                            <p class="os-cli__body">
                                One AGPL-3.0 binary covering SCA, SAST, secrets, IaC, containers and licences. It shows where your code uses the vulnerable function, runs malscan over your installed dependency bytes, enforces quality gates, detects suppression drift, imports Dependabot alerts, scans compiled binaries, and emits an AI-BOM and a post-quantum CBOM. Drop it into a pre-commit hook or a CI step.
                            </p>
                            <div class="os-cli__chips">
                                <span
                                    v-for="c in cliChips"
                                    :key="c"
                                    class="os-chip"
                                >{{ c }}</span>
                            </div>
                            <div class="os-cli__links">
                                <template
                                    v-for="l in cliLinks"
                                    :key="l.label"
                                >
                                    <RouterLink
                                        v-if="l.to"
                                        :to="l.to"
                                        @click="trackLink(l.to)"
                                    >
                                        {{ l.label }}
                                    </RouterLink>
                                    <a
                                        v-else
                                        :href="l.href"
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        @click="trackLink(l.href ?? '')"
                                    >{{ l.label }}</a>
                                </template>
                            </div>
                        </div>
                        <div class="os-term os-cli__term">
                            <div class="os-term__label">
                                local scanner
                            </div>
                            <div><b>$</b> curl -fsSL https://cli.vulnes.is/install.sh | sh</div>
                            <div><b>$</b> vulnesis scan --severity high --block-malware --exploits active</div>
                        </div>
                    </div>
                    <div class="os-g2 os-flagships">
                        <div
                            v-for="f in flagships"
                            :key="f.title"
                            class="os-card os-card--lg"
                        >
                            <div class="os-card__head">
                                <span class="os-lic">{{ f.licence }}</span>
                                <img
                                    :src="OSI_LOGO"
                                    alt="OSI approved licence"
                                    width="26"
                                    height="26"
                                >
                            </div>
                            <h3 class="os-h3">
                                {{ f.title }}
                            </h3>
                            <p class="os-card__body--lg">
                                {{ f.body }}
                            </p>
                            <div class="os-term os-term--sm">
                                <b>$</b> {{ f.install }}
                            </div>
                            <div class="os-card__links">
                                <a
                                    v-for="l in f.links"
                                    :key="l.label"
                                    :href="l.href"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    @click="trackLink(l.href ?? '')"
                                >{{ l.label }}</a>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            <!-- Standards and public data -->
            <section
                id="standards"
                class="os-section"
            >
                <div class="os-wrap">
                    <div class="os-ey os-ey--strong">
                        Standards and public data
                    </div>
                    <h2 class="os-h2">
                        We write the specifications we depend on
                    </h2>
                    <div class="os-g3 os-grid">
                        <div
                            v-for="c in standards"
                            :key="c.title"
                            class="os-card"
                        >
                            <div
                                v-if="c.osi"
                                class="os-card__head"
                            >
                                <span class="os-lic">{{ c.licence }}</span>
                                <img
                                    :src="OSI_LOGO"
                                    alt="OSI approved licence"
                                    width="24"
                                    height="24"
                                >
                            </div>
                            <span
                                v-else
                                class="os-lic os-lic--start"
                                :class="{ 'os-lic--sand': c.licenceTone === 'sand' }"
                            >{{ c.licence }}</span>
                            <h4>{{ c.title }}</h4>
                            <p>{{ c.body }}</p>
                            <div class="os-card__rp">
                                <a
                                    v-for="l in c.links"
                                    :key="l.label"
                                    :href="l.href"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    @click="trackLink(l.href ?? '')"
                                >{{ l.label }}</a>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            <!-- Detection rules -->
            <section
                id="rules"
                class="os-section"
            >
                <div class="os-wrap os-split os-rules">
                    <div class="os-rules__intro">
                        <div class="os-ey os-ey--strong">
                            Detection rules
                        </div>
                        <h2 class="os-h2">
                            Rules you can read, test and fork
                        </h2>
                        <p class="os-rules__lede">
                            Every SAST, secrets and IaC rule in the CLI is OPA Rego. The community packs below load straight from Git with one flag, and a public test suite keeps the built-in rules honest.
                        </p>
                        <div class="os-term os-term--code">
                            <b>$</b> vulnesis scan --rule vulnesis/opa-aquasecurity-trivy
                        </div>
                        <RouterLink
                            to="/rules-registry"
                            class="os-rules__cta"
                            @click="trackCta('rules', 'rules_registry')"
                        >
                            Browse the Rules Registry
                        </RouterLink>
                    </div>
                    <div class="os-rules__list">
                        <div
                            v-for="r in rulePacks"
                            :key="r.name"
                            class="os-row"
                        >
                            <div><b>{{ r.name }}</b><span class="os-row__body"> · {{ r.body }}</span></div>
                            <a
                                v-if="r.href"
                                :href="r.href"
                                class="os-row__repo"
                                target="_blank"
                                rel="noopener noreferrer"
                                @click="trackLink(r.href)"
                            >repo</a>
                            <span
                                v-else
                                class="os-lic"
                            >{{ r.licence }}</span>
                        </div>
                    </div>
                </div>
            </section>

            <!-- Libraries and data -->
            <section
                id="libraries"
                class="os-section"
            >
                <div class="os-wrap">
                    <div class="os-ey os-ey--strong">
                        Libraries and data
                    </div>
                    <h2 class="os-h2">
                        The building blocks underneath
                    </h2>
                    <div class="os-g3 os-grid">
                        <div
                            v-for="c in libraries"
                            :key="c.title"
                            class="os-card"
                        >
                            <h4>{{ c.title }}</h4>
                            <p>{{ c.body }}</p>
                            <div
                                v-if="c.licence"
                                class="os-card__lics"
                            >
                                <span class="os-lic">{{ c.licence }}</span>
                            </div>
                            <div class="os-card__rp">
                                <template
                                    v-for="l in c.links"
                                    :key="l.label"
                                >
                                    <RouterLink
                                        v-if="l.to"
                                        :to="l.to"
                                        @click="trackLink(l.to)"
                                    >
                                        {{ l.label }}
                                    </RouterLink>
                                    <a
                                        v-else
                                        :href="l.href"
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        @click="trackLink(l.href ?? '')"
                                    >{{ l.label }}</a>
                                </template>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            <!-- Install -->
            <section
                id="install"
                class="os-section os-section--last"
            >
                <div class="os-wrap">
                    <div class="os-install">
                        <div class="os-split os-install__split">
                            <div class="os-install__intro">
                                <div class="os-ey os-ey--mint">
                                    Install anywhere
                                </div>
                                <h2 class="os-h2 os-h2--light">
                                    Every channel is public too.
                                </h2>
                                <p class="os-install__lede">
                                    PRs welcome across the Vulnesis GitHub org. Found a vulnerability in one of our projects? Report it through the
                                    <RouterLink
                                        to="/vdp"
                                        @click="trackLink('/vdp')"
                                    >
                                        disclosure programme
                                    </RouterLink>.
                                </p>
                            </div>
                            <div class="os-install__grid">
                                <div
                                    v-for="i in installs"
                                    :key="i.channel"
                                    class="os-term os-term--code"
                                >
                                    <div class="os-term__label">
                                        {{ i.channel }}
                                    </div>
                                    <template v-if="i.prompt">
                                        <b>{{ i.prompt }}</b> {{ i.cmd }}
                                    </template>
                                    <template v-else>
                                        {{ i.cmd }}
                                    </template>
                                </div>
                            </div>
                        </div>
                        <div class="os-install__links">
                            <a
                                href="https://github.com/Vulnesis"
                                target="_blank"
                                rel="noopener noreferrer"
                                @click="trackCta('install', 'github_org')"
                            >github.com/Vulnesis</a>
                            <RouterLink
                                to="/features/community"
                                @click="trackCta('install', 'free_tier')"
                            >
                                Everything on the free tier
                            </RouterLink>
                        </div>
                    </div>
                </div>
            </section>
        </div>
    </SeoPageLayout>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;

// The approved design, mapped onto the --vx-* brand tokens and the marketing
// partial's families.
$serif: mk.$display;
$sans: mk.$sans;
$mono: mk.$mono;
$hairline: rgba(5, 8, 13, 0.12);
$hairline-soft: rgba(5, 8, 13, 0.1);

.os-page {
    font-family: $sans;
    color: var(--vx-ink);
    background: var(--vx-cream);
    overflow-x: hidden;

    a {
        color: var(--vx-mint-strong);

        &:hover { color: var(--vx-ink); }
    }
}

.os-wrap {
    max-width: 1360px;
    margin: 0 auto;
    padding: 0 40px;
}

.os-ey {
    font-family: $mono;
    font-size: 12px;
    letter-spacing: 0.12em;
    text-transform: uppercase;

    &--mint { color: var(--vx-mint); }
    &--strong { color: var(--vx-mint-strong); }
}

.os-h1 {
    font-family: $serif;
    font-weight: 400;
    font-size: 74px;
    line-height: 1;
    margin: 18px 0 0;
    color: var(--vx-cream);
}

.os-h2 {
    font-family: $serif;
    font-weight: 400;
    font-size: 50px;
    line-height: 1.05;
    margin: 14px 0 0;

    &--light {
        color: var(--vx-cream);
        font-size: 42px;
    }
}

.os-h3 {
    font-family: $serif;
    font-weight: 400;
    font-size: 30px;
    line-height: 1.1;
    margin: 0;
}

.os-split {
    display: flex;
    gap: 48px;
    align-items: center;
}

.os-g3 {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 20px;
}

.os-g2 {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 20px;
}

.os-lic {
    font-family: $mono;
    font-size: 11px;
    padding: 4px 10px;
    border-radius: 999px;
    background: var(--vx-ink);
    color: var(--vx-mint);
    white-space: nowrap;

    &--deep { background: var(--vx-ink-2); }

    &--sand {
        background: var(--vx-sand-30);
        color: var(--vx-ink);
    }

    &--start { align-self: flex-start; }
}

.os-chip {
    font-family: $mono;
    font-size: 11px;
    padding: 4px 9px;
    border-radius: 999px;
    background: var(--vx-ink-2);
    color: var(--vx-mint);
}

.os-term {
    background: var(--vx-ink-3);
    border: 1px solid var(--vx-mint-20);
    border-radius: 12px;
    padding: 16px 18px;
    font-family: $mono;
    font-size: 13px;
    line-height: 1.8;
    color: var(--vx-bone);
    overflow-wrap: anywhere;

    b {
        color: var(--vx-mint);
        font-weight: 400;
    }

    &__label {
        font-size: 11px;
        color: var(--vx-bone-75);
    }

    &--sm {
        padding: 10px 14px;
        font-size: 12px;
    }

    &--code { font-size: 12px; }
}

// ── Hero ──────────────────────────────────────────────────────────────────
.os-hero {
    background: var(--grad-card-dark);
    color: var(--vx-bone);
    padding: 96px 0 80px;

    &__inner { align-items: flex-end; }

    &__copy {
        flex: 1 1 0;
        min-width: 0;
    }

    &__lede {
        font-size: 19px;
        line-height: 1.6;
        margin: 22px 0 0;
        max-width: 640px;
        color: var(--vx-bone-75);
    }
}

.os-stats {
    flex: 0 0 auto;
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 24px 36px;

    &__n {
        font-family: $serif;
        font-size: 48px;
        line-height: 1;
        color: var(--vx-cream);

        &--accent { color: var(--vx-mint); }
    }

    &__label {
        font-size: 13px;
        line-height: 1.4;
        color: var(--vx-bone-75);
    }

    &__osi {
        display: flex;
        align-items: center;
        gap: 10px;

        img {
            width: 44px;
            height: 44px;
        }
    }
}

// ── Sections ──────────────────────────────────────────────────────────────
.os-section {
    padding: 48px 0;

    &--first { padding-top: 88px; }
    &--last { padding-bottom: 96px; }
}

.os-grid { margin-top: 32px; }

// ── Flagships ─────────────────────────────────────────────────────────────
.os-cli {
    margin-top: 36px;
    background: var(--vx-ink);
    color: var(--vx-bone);
    border-radius: 22px;
    padding: 40px;
    align-items: stretch;

    &__copy {
        flex: 1.1 1 0;
        min-width: 0;
        display: flex;
        flex-direction: column;
        gap: 14px;
    }

    &__tags {
        display: flex;
        gap: 10px;
        flex-wrap: wrap;
    }

    &__flag {
        font-size: 11px;
        padding: 4px 10px;
        border-radius: 999px;
        background: var(--vx-mint);
        color: var(--vx-ink);
    }

    &__title {
        font-size: 42px;
        color: var(--vx-cream);
    }

    &__body {
        margin: 0;
        font-size: 16px;
        line-height: 1.65;
        color: var(--vx-bone-75);
    }

    &__chips {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
    }

    &__links {
        display: flex;
        gap: 18px;
        flex-wrap: wrap;
        margin-top: 4px;
        font-weight: 600;
    }

    &__term {
        flex: 1 1 0;
        min-width: 0;
        align-self: center;

        .os-term__label { margin-bottom: 6px; }
    }
}

.os-page .os-cli__links a,
.os-page .os-install__links a,
.os-page .os-install__lede a {
    color: var(--vx-mint);

    &:hover { color: var(--vx-cream); }
}

.os-flagships { margin-top: 20px; }

.os-card {
    background: var(--vx-white);
    border: 1px solid $hairline-soft;
    border-radius: 16px;
    padding: 24px;
    display: flex;
    flex-direction: column;
    gap: 10px;

    &--lg { padding: 32px; }

    h4 {
        font-size: 18px;
        margin: 0;
    }

    p {
        margin: 0;
        font-size: 14px;
        line-height: 1.6;
        color: var(--vx-fg-muted);
    }

    p.os-card__body--lg { font-size: 15px; }

    &__head {
        display: flex;
        justify-content: space-between;
        align-items: center;

        img { display: block; }
    }

    &__links {
        display: flex;
        gap: 16px;
        flex-wrap: wrap;
        font-weight: 600;
        font-size: 14px;
    }

    &__lics {
        display: flex;
        gap: 8px;
    }

    &__rp {
        font-family: $mono;
        font-size: 12px;
        margin-top: auto;
        display: flex;
        gap: 14px;
        flex-wrap: wrap;
    }
}

// ── Rules ─────────────────────────────────────────────────────────────────
.os-rules {
    align-items: flex-start;

    &__intro {
        flex: 0 1 400px;
        min-width: 0;

        .os-term { margin-top: 20px; }
    }

    &__lede {
        font-size: 16px;
        line-height: 1.65;
        margin: 16px 0 0;
        color: var(--vx-fg-muted);
    }

    &__list {
        flex: 1 1 0;
        min-width: 0;
    }
}

.os-page .os-rules__cta {
    display: inline-block;
    margin-top: 18px;
    font-weight: 600;
}

.os-row {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    gap: 16px;
    align-items: center;
    padding: 14px 0;
    border-top: 1px solid $hairline;

    &:last-child { border-bottom: 1px solid $hairline; }

    &__body {
        font-size: 14px;
        color: var(--vx-fg-muted);
    }

    &__repo {
        font-family: $mono;
        font-size: 12px;
    }
}

// ── Install ───────────────────────────────────────────────────────────────
.os-install {
    background: var(--vx-ink);
    color: var(--vx-bone);
    border-radius: 22px;
    padding: 44px;

    &__split { align-items: flex-start; }

    &__intro {
        flex: 0 1 380px;
        min-width: 0;
    }

    &__lede {
        font-size: 15px;
        line-height: 1.6;
        margin: 14px 0 0;
        color: var(--vx-bone-75);
    }

    &__grid {
        flex: 1 1 0;
        min-width: 0;
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 10px;
    }

    &__links {
        display: flex;
        gap: 18px;
        margin-top: 28px;
        flex-wrap: wrap;
        font-weight: 600;
    }
}

// ── Responsive ────────────────────────────────────────────────────────────
@media (max-width: 980px) {
    .os-split {
        flex-direction: column;
        align-items: stretch;
    }

    .os-g3 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}

@media (max-width: 640px) {
    .os-wrap { padding: 0 16px; }

    .os-g3,
    .os-g2,
    .os-install__grid { grid-template-columns: minmax(0, 1fr); }

    .os-h1 { font-size: 48px; }
    .os-h2 { font-size: 34px; }

    .os-cli,
    .os-install { padding: 28px 20px; }
}
</style>
