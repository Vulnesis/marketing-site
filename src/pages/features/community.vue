<script setup lang="ts">
// Vulnesis Community, the free tier. The SSR copy of this page is in
// src/ssr/pages.ts (community) and must say the same things. The animations
// are SMIL inside the inline SVGs plus CSS keyframes, and the CSS ones stop
// under prefers-reduced-motion, as the approved design specifies.
import MkBand from '@/components/marketing/mk-band.vue'
import MkCta from '@/components/marketing/mk-cta.vue'
import MkHero from '@/components/marketing/mk-hero.vue'
import SeoPageLayout from '@/components/SeoPageLayout.vue'
import { MCP_SURFACE } from '@shared/agent-surface'
import { BELAI_AGENT_COUNT_TEXT, BELAI_CREW_COUNT_TEXT } from '@shared/belai-builtins'
import { DOCUMENTED_TOOL_COUNT } from '@shared/integrations-page'
import { useGA4 } from '@shared/ga4-client'
import { onMounted, onUnmounted } from 'vue'
import { DOCS } from '@/shared/docs-links'
import { CICD_PLATFORM_COUNT, VDB_SOURCES } from '@shared/marketing-counts'

interface PageLink {
    title: string
    body: string
    to?: string
    href?: string
}

interface LicensedTool extends PageLink {
    licence: 'AGPL-3.0' | 'Apache-2.0' | 'MIT'
}

interface ScreenShot {
    url: string
    src: string
    alt: string
}

const LD_ID = 'community-ld'
const OSI_LOGO = '/icons/logo/osi.png'
const ga4 = useGA4()

const stats = [
    { n: VDB_SOURCES, label: 'named vulnerability sources' },
    { n: '50', label: 'VDB queries a day, and the CLI needs no key' },
    { n: `${MCP_SURFACE.tools}`, label: 'MCP tools for any AI coding agent' },
    { n: '$0', label: 'with no card and no sales call', accent: true },
]

const marqueeShots: ScreenShot[] = [
    { url: 'vulnes.is/resolve/kev', src: '/images/screens/kev-watch.webp', alt: 'KEV Watch: 6,783 known-exploited CVEs across CISA, ENISA, Vulnesis and VulnCheck' },
    { url: 'vulnes.is/resolve/bug-bounty', src: '/images/screens/bug-bounty.webp', alt: 'Bug Bounty Intelligence: 26,310 bug bounty reports on record' },
    { url: 'vulnes.is/articles/redhat-archive', src: 'https://vulnes.is/marketing/images/redhat-archive-chart-v2-light.webp', alt: 'Red Hat archive: 307 months of RHSA history with exploited CVEs charted' },
    { url: 'docs.vulnes.is/vdb-api/sources/overview', src: 'https://vulnes.is/marketing/images/vdb-sources-v2-dark.webp', alt: `Intelligence Sources: ${VDB_SOURCES} sources across seven categories` },
    { url: 'vulnes.is/rules-registry', src: 'https://vulnes.is/marketing/images/rules-registry-v2-light.webp', alt: 'Rules Registry of community Rego rulesets' },
]

const comparison = [
    { row: 'Price', them: 'Per seat, on a multi-year enterprise contract', us: 'Free, with no contract and no card' },
    { row: 'Coverage', them: 'The CVE Program and NVD, plus a feed you cannot inspect', us: `${VDB_SOURCES} named sources, with our own advisories public on GitHub` },
    { row: 'Record quality', them: 'Inherits whatever NVD has not enriched yet', us: 'Reconciled across sources, each one cited' },
    { row: 'Detection logic', them: 'Closed rules you cannot read', us: 'Rego you can read, fork and test' },
    { row: 'A wrong finding', them: 'Closed as a configuration issue on your side', us: 'Our defect, and we fix the record' },
    { row: 'Leaving', them: 'A proprietary export, if any', us: 'Open formats your next tool already reads' },
]

const openSource: LicensedTool[] = [
    { licence: 'AGPL-3.0', title: 'Vulnesis CLI', href: 'https://github.com/Vulnesis/cli', body: 'SCA, SAST, secrets, IaC, containers, licences, malware, SBOM, VEX, CBOM and AI-BOM in one binary. Every SAST rule is Rego you can open.' },
    { licence: 'Apache-2.0', title: 'Belai', href: 'https://github.com/Vulnesis/belai', body: 'A coding harness that seals its context, ships a classifier inside the binary and sends no telemetry. Agents and crews run on your own machines.' },
    { licence: 'Apache-2.0', title: 'Strix skills, agents and hooks', href: 'https://github.com/Vulnesis/strix-ai-coding-assistant', body: '18 skills, 5 subagents and 3 guard hooks for Claude Code, Codex, Cursor, Copilot, Gemini CLI and five more agents.' },
    { licence: 'Apache-2.0', title: 'Rego rule packs', to: '/rules-registry', body: 'Trivy, KICS, Regula, gosec, Ruff and more, ported to Rego and loaded straight from Git with one flag.' },
    { licence: 'MIT', title: 'SSVC for Python and TypeScript', href: 'https://github.com/Vulnesis/python-ssvc', body: 'The decision logic behind our triage, as libraries you can put in your own tooling.' },
    { licence: 'AGPL-3.0', title: 'Homebrew and Scoop', href: 'https://github.com/Vulnesis/homebrew-tap', body: 'Install channels for macOS, Linux and Windows, with every formula and manifest public.' },
]

const licenceClass = (licence: LicensedTool['licence']): string =>
    licence === 'AGPL-3.0' ? `cm-lic--agpl` : licence === 'MIT' ? `cm-lic--mit` : `cm-lic--apache`

const sourceCards = [
    { title: `${VDB_SOURCES} sources, all named`, body: 'The full list is public, and every record keeps its upstream identifiers so you can check our work against the original.', href: 'https://docs.vulnes.is/vdb-api/sources/overview/', cta: 'See the sources', warm: false },
    { title: 'New records go to GitHub', body: 'As GCVE GNA 110 we publish in CVE JSON 5, OSV and Vulnesis formats under CC-BY-4.0. You can clone, mirror and cite the repository.', href: 'https://github.com/Vulnesis/advisory-database', cta: 'Open the repository', warm: true },
    { title: 'Specs written in public', body: 'CRIT, our format for cloud vulnerability records, is an IETF draft. We donated our Transparency Exchange server to OWASP.', href: 'https://datatracker.ietf.org/doc/draft-vulnetix-crit/', cta: 'Read the CRIT draft', warm: false },
]

const sovereignty = [
    { tag: 'CLI · IDE', body: 'Every scanner runs locally. The VS Code extension uses the same engine, so source never leaves the machine.' },
    { tag: 'browser', body: 'The extension finds identifiers inside the page. It sends no page content, URLs or telemetry.' },
    { tag: 'agents', body: 'Belai sends no telemetry, and its classifier runs in the binary with no API key. A local decision model can answer every judgement offline.' },
    { tag: 'AI keys', body: 'Provider keys are stored KMS-encrypted in a vault you control, and the AI Firewall gateway does not store your prompts.' },
    { tag: 'air gap', body: 'Enterprise runs on your premises or fully air-gapped.' },
]

const formats = [
    { name: 'CycloneDX 1.7', body: 'SBOM, CBOM and AI-BOM' },
    { name: 'SPDX 2.3', body: 'SBOMs with resolved licences' },
    { name: 'SARIF', body: 'findings from any scanner' },
    { name: 'OpenVEX · CSAF', body: 'exploitability statements' },
    { name: 'STIX 2.1', body: 'free malware threat feeds' },
    { name: 'CVE JSON 5 · OSV', body: 'the advisories we publish' },
    { name: 'TEA 1.0', body: 'transparency exchange, readable without an account' },
    { name: 'in-toto · Sigstore', body: 'signed attestations you can verify' },
]

const includes: PageLink[] = [
    { title: 'Code scanner', href: DOCS.cli, body: 'SCA across 36 ecosystems, 790+ SAST rules, 1,000+ secret rules, IaC, containers, licences and malware.' },
    { title: 'Vulnerability database API', href: DOCS.vdbCli, body: `${VDB_SOURCES} sources, fixes, KEV, EPSS, exploit counts and trends. Responses keep the same shape when you upgrade.` },
    { title: 'MCP server', href: MCP_SURFACE.docs, body: `${MCP_SURFACE.tools} tools and ${MCP_SURFACE.prompts} workflows for twelve MCP clients, connected with one URL and one header.` },
    { title: 'Agent skills and hooks', href: DOCS.pix, body: 'A dependency guard at the tool call in ten coding agents, from one install command.' },
    { title: 'Belai, agents and crews', href: 'https://belai.vulnes.is/', body: `The coding harness with ${BELAI_AGENT_COUNT_TEXT} and ${BELAI_CREW_COUNT_TEXT}, and always-on agents on your own hardware.` },
    { title: 'Package Firewall for pkg.go.dev and AUR', href: DOCS.packageFirewallGo, body: 'Malware, KEV and policy blocking at install time for the pkg.go.dev API and AUR, free on every plan. Every other registry is the Package Firewall add-on.' },
    { title: 'AI Firewall gateway', href: DOCS.aiFirewall, body: '13 LLM providers behind one gateway, with BYOK keys in a vault and an inventory of the MCP servers your agents use.' },
    { title: 'Research Lab', to: '/articles', body: 'Twelve vendor patching archives with EPSS, KEV, EOL and a prioritisation you can switch, plus Vulnesis KEV.' },
    { title: 'Malware STIX feeds', to: '/integrations/stix', body: 'Per-ecosystem STIX 2.1 indicators every 15 minutes, with guides for twelve SIEM, SOAR and edge tools.' },
    { title: 'The Resolve Platform', to: '/resolve/lookup', body: 'Every page opens on a free account, including findings, risk prioritization, quality gates, Release Jails and inventories.' },
    { title: `${CICD_PLATFORM_COUNT} CI/CD platforms`, href: DOCS.ciCd, body: `Results from ${DOCUMENTED_TOOL_COUNT} documented scanners land in the same queue.` },
    { title: 'Editor and browser', href: DOCS.vscode, body: 'The VS Code extension in 13 editors, and the browser extension for Chrome and Firefox.' },
]

// ─── Animation geometry, lifted from the approved design ────────────────────
// Twelve seats, seven on the first row, each appearing a little later.
const seatBoxes = Array.from({ length: 12 }, (_, k) => {
    const x = 44 + (k % 7) * 28
    const y = k < 7 ? 98 : 128

    return k === 0
        ? { key: k, x, y, values: `0;1;1;0`, keyTimes: `0;0.05;0.95;1` }
        : { key: k, x, y, values: `0;0;1;1;0`, keyTimes: `0;${(0.08 + 0.05 * (k - 1)).toFixed(2)};${(0.1 + 0.05 * (k - 1)).toFixed(2)};0.95;1` }
})

const upstreams = ['NVD · CVE 5', 'GHSA · OSV', 'vendor CSAF', 'CISA · ENISA KEV', 'EPSS · exploits', '+ 150 more']

// KEV is critical (coral) and exploit sources high (amber); the rest are plain feeds.
const upstreamDot = ['cm-f-mint', 'cm-f-mint', 'cm-f-mint', 'cm-f-coral', 'cm-f-amber', 'cm-f-mint']

const upstreamPath = (i: number): string => {
    const y = 58 + i * 56

    return `M190 ${y} C 330 ${y}, 360 210, 464 210`
}

const gcveRecords = [
    { label: 'cvelistv5', keyTimes: '0;0.3;0.32;0.95;1' },
    { label: 'osv', keyTimes: '0;0.36;0.38;0.95;1' },
    { label: 'vulnetix', keyTimes: '0;0.42;0.44;0.95;1' },
]

const blockedFiles = [
    { name: 'src/auth.go', y: 90, begin: '0s' },
    { name: '.env', y: 230, begin: '1.4s' },
]

const destinations = [
    { name: 'Dependency-Track', reads: 'reads CycloneDX', x: 40, y: 36, tick: 0.13 },
    { name: 'GitHub code scanning', reads: 'reads SARIF', x: 40, y: 186, tick: 0.29 },
    { name: 'OpenCTI · your SIEM', reads: 'reads STIX 2.1', x: 40, y: 336, tick: 0.45 },
    { name: 'any SBOM registry', reads: 'reads SPDX 2.3', x: 810, y: 36, tick: 0.21 },
    { name: 'your auditors', reads: 'read OpenVEX · CSAF', x: 810, y: 186, tick: 0.37 },
    { name: 'any OSV consumer', reads: 'reads OSV · CVE JSON 5', x: 810, y: 336, tick: 0.53 },
]

const formatPills = [
    { label: 'CycloneDX', w: 104, start: 0.04, path: 'M550 220 L470 220 C 380 220, 380 70, 290 70' },
    { label: 'SPDX', w: 80, start: 0.12, path: 'M550 220 L630 220 C 720 220, 720 70, 810 70' },
    { label: 'SARIF', w: 80, start: 0.2, path: 'M550 220 L470 220 L290 220' },
    { label: 'OpenVEX', w: 92, start: 0.28, path: 'M550 220 L630 220 L810 220' },
    { label: 'STIX', w: 80, start: 0.36, path: 'M550 220 L470 220 C 380 220, 380 370, 290 370' },
    { label: 'OSV', w: 72, start: 0.44, path: 'M550 220 L630 220 C 720 220, 720 370, 810 370' },
]

const trackCta = (location: string, action: string): void => {
    ga4.trackEvent('cta_click', { button_location: location, action, page: 'community' })
}

const trackLink = (target: string): void => {
    ga4.trackEvent('feature_interaction', { feature_name: target, page: 'community' })
}

onMounted(() => {
    ga4.trackPageView('/features/community')

    const script = document.createElement('script')

    script.type = 'application/ld+json'
    script.id = LD_ID
    script.textContent = JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'WebPage',
        '@id': 'https://www.vulnes.is/features/community#webpage',
        name: 'Vulnesis Community, the free tier',
        description: 'The Vulnesis Community tier is free, rate-limited and has no time limit or card. Open source tools, open data formats, and every record linked to its original source.',
        url: 'https://www.vulnes.is/features/community',
        isPartOf: { '@id': 'https://www.vulnes.is/#website' },
        about: ['Free vulnerability database API', 'Open source security tooling', 'Software composition analysis', 'SBOM', 'GCVE'],
    })
    document.head.appendChild(script)
})

onUnmounted(() => {
    document.getElementById(LD_ID)?.remove()
})
</script>

<template>
    <SeoPageLayout
        title="Vulnesis Community, free security tooling you can read"
        :description="`The Vulnesis Community tier is free, rate-limited and has no time limit or card. Open source tools, open data formats, ${VDB_SOURCES} named sources and every record linked to its original source.`"
        keywords="free vulnerability database, free SCA scanner, free security tools, open source security scanner, free vulnerability API, GCVE, CVE JSON 5, OSV, CycloneDX, SPDX, SARIF, OpenVEX, STIX, Rego rules, MCP server, data sovereignty"
    >
        <div class="cm-page">
            <!-- Hero -->
            <MkHero
                eyebrow="Vulnesis Community"
                lede="The Community tier is rate-limited and has no time limit or card. The tools are open source, the data comes in formats other tools already read, and every record links to its original source, including the records we publish ourselves."
            >
                <template #title>
                    Security tooling the industry charges for, <em>free and open source.</em>
                </template>
                <template #actions>
                    <RouterLink
                        to="/resolve/register"
                        class="mk-hero-btn mk-hero-btn--sand"
                        @click="trackCta('hero', 'register')"
                    >
                        Get a free API key
                    </RouterLink>
                    <a
                        :href="DOCS.cliInstall"
                        target="_blank"
                        rel="noopener noreferrer"
                        class="mk-hero-btn mk-hero-btn--mint cm-hero-cmd"
                        @click="trackCta('hero', 'install')"
                    >brew install vulnesis/tap/vulnesis</a>
                </template>
                <template #visual>
                    <div
                        class="cm-deck"
                        role="img"
                        aria-label="Animation: three repository cards fan out, for the Vulnesis CLI under AGPL-3.0, Belai under Apache-2.0 and the SSVC libraries under MIT. Their licence files fill in and each card is stamped with the Open Source Initiative mark."
                    >
                        <div class="cm-lcard cm-lcard--l">
                            <div class="cm-lcard__repo">
                                Vulnesis/python-ssvc
                            </div>
                            <div class="cm-lcard__file">
                                LICENSE
                            </div>
                            <div class="cm-lcard__lic cm-lcard__lic--mit">
                                MIT
                            </div>
                            <div
                                class="cm-line d1"
                                style="--w: 190px"
                            />
                            <div
                                class="cm-line d2"
                                style="--w: 150px"
                            />
                            <div
                                class="cm-line d3"
                                style="--w: 170px"
                            />
                            <div
                                class="cm-line d2"
                                style="--w: 110px"
                            />
                            <div
                                class="cm-stamp-ink"
                                style="animation-delay: 0.2s"
                            />
                            <img
                                class="cm-stamp"
                                :src="OSI_LOGO"
                                alt=""
                                style="animation-delay: 0.2s"
                            >
                        </div>
                        <div class="cm-lcard cm-lcard--r">
                            <div class="cm-lcard__repo">
                                Vulnesis/belai
                            </div>
                            <div class="cm-lcard__file">
                                LICENSE
                            </div>
                            <div class="cm-lcard__lic cm-lcard__lic--apache">
                                Apache-2.0
                            </div>
                            <div
                                class="cm-line d1"
                                style="--w: 170px"
                            />
                            <div
                                class="cm-line d3"
                                style="--w: 196px"
                            />
                            <div
                                class="cm-line d2"
                                style="--w: 130px"
                            />
                            <div
                                class="cm-line d1"
                                style="--w: 160px"
                            />
                            <div
                                class="cm-stamp-ink"
                                style="animation-delay: 0.45s"
                            />
                            <img
                                class="cm-stamp"
                                :src="OSI_LOGO"
                                alt=""
                                style="animation-delay: 0.45s"
                            >
                        </div>
                        <div class="cm-lcard cm-lcard--c">
                            <div class="cm-lcard__repo">
                                Vulnesis/cli
                            </div>
                            <div class="cm-lcard__file">
                                LICENSE
                            </div>
                            <div class="cm-lcard__lic cm-lcard__lic--agpl">
                                AGPL-3.0
                            </div>
                            <div
                                class="cm-line d2"
                                style="--w: 196px"
                            />
                            <div
                                class="cm-line d1"
                                style="--w: 160px"
                            />
                            <div
                                class="cm-line d3"
                                style="--w: 180px"
                            />
                            <div
                                class="cm-line d1"
                                style="--w: 120px"
                            />
                            <div class="cm-stamp-ink" />
                            <img
                                class="cm-stamp"
                                :src="OSI_LOGO"
                                alt=""
                            >
                        </div>
                    </div>
                </template>
            </MkHero>

            <!-- The free tier in numbers, then the live screens marquee -->
            <MkBand
                class="cm-live"
                :wrap="false"
            >
                <div class="mk-wrap">
                    <div class="mk-g4 cm-stats">
                        <div
                            v-for="s in stats"
                            :key="s.label"
                        >
                            <div
                                class="cm-stats__n"
                                :class="{ 'cm-stats__n--accent': s.accent }"
                            >
                                {{ s.n }}
                            </div>
                            <div class="cm-stats__label">
                                {{ s.label }}
                            </div>
                        </div>
                    </div>
                    <div class="cm-live__head">
                        <div class="mk-ey">
                            Live right now · no account needed
                        </div>
                        <div class="cm-live__note">
                            Screens captured from vulnes.is and GitHub
                        </div>
                    </div>
                </div>
                <div class="cm-live__track">
                    <div class="cm-marquee">
                        <div
                            v-for="shot in marqueeShots"
                            :key="shot.src"
                            class="mk-frame cm-marquee__item"
                        >
                            <div class="mk-frame__bar">
                                <i /><i /><i />
                                <div class="mk-frame__url">
                                    {{ shot.url }}
                                </div>
                            </div>
                            <img
                                class="cm-frame__shot"
                                :src="shot.src"
                                :alt="shot.alt"
                                loading="lazy"
                            >
                        </div>
                        <div
                            v-for="shot in marqueeShots"
                            :key="`dup-${shot.src}`"
                            class="mk-frame cm-marquee__item"
                            aria-hidden="true"
                        >
                            <div class="mk-frame__bar">
                                <i /><i /><i />
                                <div class="mk-frame__url">
                                    {{ shot.url }}
                                </div>
                            </div>
                            <img
                                class="cm-frame__shot"
                                :src="shot.src"
                                alt=""
                                loading="lazy"
                            >
                        </div>
                    </div>
                </div>
            </MkBand>

            <!-- The industry standard -->
            <MkBand
                class="cm-industry"
                :wrap="false"
            >
                <div class="mk-wrap">
                    <div class="mk-ey">
                        The industry standard
                    </div>
                    <h2 class="mk-h2 cm-industry__title">
                        Per-seat pricing, three-year contracts, and the blame lands on you. <em>Not with Vulnesis, not even on the Community tier.</em>
                    </h2>
                    <p class="cm-industry__lede">
                        Most security vendors charge per seat, ask for multi-year enterprise contracts, and cover little more than the CVE Program and NVD, whose enrichment has fallen behind since February 2024. When a detection is wrong or a fix they handed you does not land, the support ticket comes back saying you configured it badly.
                    </p>

                    <!-- Left: a vendor contract on a sand panel. Right: the Community tier on ink. -->
                    <svg
                        viewBox="0 0 1100 360"
                        role="img"
                        aria-label="Animation, left: a per-seat contract. Seats fill month by month over 36 months, the invoice meter climbs, and a support ticket about a wrong detection is sent back to the customer marked configuration issue. Right: Vulnesis Community. The price stays at zero, the source count rises to 160, and a wrong finding is marked as a Vulnesis defect and fixed."
                        class="cm-svg cm-svg--mono"
                    >
                        <rect
                            class="cm-f-sand30"
                            x="0"
                            y="0"
                            width="530"
                            height="360"
                            rx="18"
                        />
                        <text
                            class="cm-f-ink"
                            x="28"
                            y="40"
                            font-size="13"
                        >a typical proprietary vendor</text>
                        <g>
                            <rect
                                class="cm-f-cream"
                                x="28"
                                y="62"
                                width="230"
                                height="150"
                                rx="10"
                            />
                            <text
                                class="cm-f-muted"
                                x="44"
                                y="86"
                                font-size="11"
                            >seats</text>
                            <g class="cm-f-coral">
                                <rect
                                    v-for="seat in seatBoxes"
                                    :key="seat.key"
                                    :x="seat.x"
                                    :y="seat.y"
                                    width="22"
                                    height="22"
                                    rx="5"
                                    opacity="0"
                                ><animate
                                    attributeName="opacity"
                                    :values="seat.values"
                                    :keyTimes="seat.keyTimes"
                                    dur="10s"
                                    repeatCount="indefinite"
                                /></rect>
                            </g>
                            <text
                                class="cm-f-muted"
                                x="44"
                                y="182"
                                font-size="11"
                            >term</text>
                            <rect
                                class="cm-f-coral18"
                                x="44"
                                y="190"
                                width="198"
                                height="8"
                                rx="4"
                            />
                            <rect
                                class="cm-f-coral"
                                x="44"
                                y="190"
                                width="198"
                                height="8"
                                rx="4"
                            ><animate
                                attributeName="width"
                                values="0;198;198"
                                keyTimes="0;0.9;1"
                                dur="10s"
                                repeatCount="indefinite"
                            /></rect>
                            <text
                                class="cm-f-muted"
                                x="242"
                                y="182"
                                font-size="11"
                                text-anchor="end"
                            >36 months</text>
                        </g>
                        <g>
                            <rect
                                class="cm-f-cream"
                                x="276"
                                y="62"
                                width="226"
                                height="150"
                                rx="10"
                            />
                            <text
                                class="cm-f-muted"
                                x="292"
                                y="86"
                                font-size="11"
                            >invoice</text>
                            <rect
                                class="cm-f-coral18"
                                x="292"
                                y="100"
                                width="22"
                                height="96"
                                rx="4"
                            />
                            <rect
                                class="cm-f-coral"
                                x="292"
                                y="100"
                                width="22"
                                height="96"
                                rx="4"
                                transform="rotate(180 303 148)"
                            ><animate
                                attributeName="height"
                                values="0;96;96"
                                keyTimes="0;0.9;1"
                                dur="10s"
                                repeatCount="indefinite"
                            /></rect>
                            <text
                                class="cm-f-ink"
                                x="330"
                                y="126"
                                font-size="12"
                            >per seat</text>
                            <text
                                class="cm-f-ink"
                                x="330"
                                y="148"
                                font-size="12"
                            >× every seat</text>
                            <text
                                class="cm-f-ink"
                                x="330"
                                y="170"
                                font-size="12"
                            >× 36 months</text>
                            <text
                                class="cm-f-muted"
                                x="330"
                                y="192"
                                font-size="11"
                            >paid up front</text>
                        </g>
                        <g>
                            <rect
                                class="cm-f-cream"
                                x="28"
                                y="232"
                                width="474"
                                height="100"
                                rx="10"
                            />
                            <text
                                class="cm-f-muted"
                                x="44"
                                y="256"
                                font-size="11"
                            >your ticket: "this detection is wrong"</text>
                            <rect
                                class="cm-f-ink"
                                x="44"
                                y="296"
                                width="80"
                                height="22"
                                rx="6"
                            />
                            <text
                                class="cm-f-cream"
                                x="84"
                                y="311"
                                font-size="11"
                                text-anchor="middle"
                            >you</text>
                            <rect
                                class="cm-f-coral"
                                x="398"
                                y="296"
                                width="88"
                                height="22"
                                rx="6"
                            />
                            <text
                                class="cm-f-cream"
                                x="442"
                                y="311"
                                font-size="11"
                                text-anchor="middle"
                            >vendor</text>
                            <g class="cm-mover">
                                <rect
                                    class="cm-f-sand"
                                    x="-60"
                                    y="-11"
                                    width="120"
                                    height="22"
                                    rx="11"
                                />
                                <text
                                    class="cm-f-ink"
                                    x="0"
                                    y="4"
                                    font-size="11"
                                    text-anchor="middle"
                                >ticket &#35;4471</text>
                                <animateMotion
                                    path="M190 280 L330 280"
                                    dur="6s"
                                    keyPoints="0;1;1;0;0"
                                    keyTimes="0;0.3;0.45;0.75;1"
                                    calcMode="linear"
                                    repeatCount="indefinite"
                                />
                            </g>
                            <g opacity="0">
                                <rect
                                    class="cm-f-coral"
                                    x="150"
                                    y="300"
                                    width="232"
                                    height="22"
                                    rx="11"
                                />
                                <text
                                    class="cm-f-cream"
                                    x="266"
                                    y="315"
                                    font-size="11"
                                    text-anchor="middle"
                                >closed: configuration issue</text>
                                <animate
                                    attributeName="opacity"
                                    values="0;0;1;1;0"
                                    keyTimes="0;0.45;0.5;0.95;1"
                                    dur="6s"
                                    repeatCount="indefinite"
                                />
                            </g>
                        </g>

                        <rect
                            class="cm-f-ink"
                            x="570"
                            y="0"
                            width="530"
                            height="360"
                            rx="18"
                        />
                        <text
                            class="cm-f-mint"
                            x="598"
                            y="40"
                            font-size="13"
                        >vulnesis community</text>
                        <g>
                            <rect
                                class="cm-f-ink3"
                                x="598"
                                y="62"
                                width="230"
                                height="150"
                                rx="10"
                            />
                            <text
                                class="cm-f-bone60"
                                x="614"
                                y="86"
                                font-size="11"
                            >price</text>
                            <text
                                class="cm-f-cream cm-ff-display"
                                x="614"
                                y="150"
                                font-size="56"
                            >$0</text>
                            <text
                                class="cm-f-bone60"
                                x="614"
                                y="186"
                                font-size="11"
                            >no seats · no contract · no card</text>
                        </g>
                        <g>
                            <rect
                                class="cm-f-ink3"
                                x="846"
                                y="62"
                                width="226"
                                height="150"
                                rx="10"
                            />
                            <text
                                class="cm-f-bone60"
                                x="862"
                                y="86"
                                font-size="11"
                            >sources</text>
                            <g
                                class="cm-f-mint cm-ff-display"
                                font-size="56"
                            >
                                <text
                                    x="862"
                                    y="150"
                                    opacity="1"
                                >2<animate
                                    attributeName="opacity"
                                    values="1;0;0"
                                    keyTimes="0;0.15;1"
                                    calcMode="discrete"
                                    dur="10s"
                                    repeatCount="indefinite"
                                /></text>
                                <text
                                    x="862"
                                    y="150"
                                    opacity="0"
                                >40<animate
                                    attributeName="opacity"
                                    values="0;1;0;0"
                                    keyTimes="0;0.15;0.3;1"
                                    calcMode="discrete"
                                    dur="10s"
                                    repeatCount="indefinite"
                                /></text>
                                <text
                                    x="862"
                                    y="150"
                                    opacity="0"
                                >95<animate
                                    attributeName="opacity"
                                    values="0;1;0;0"
                                    keyTimes="0;0.3;0.45;1"
                                    calcMode="discrete"
                                    dur="10s"
                                    repeatCount="indefinite"
                                /></text>
                                <text
                                    x="862"
                                    y="150"
                                    opacity="0"
                                >{{ VDB_SOURCES }}<animate
                                    attributeName="opacity"
                                    values="0;1;1"
                                    keyTimes="0;0.45;1"
                                    calcMode="discrete"
                                    dur="10s"
                                    repeatCount="indefinite"
                                /></text>
                            </g>
                            <text
                                class="cm-f-bone60"
                                x="862"
                                y="186"
                                font-size="11"
                            >CVE + NVD is where we start</text>
                        </g>
                        <g>
                            <rect
                                class="cm-f-ink3"
                                x="598"
                                y="232"
                                width="474"
                                height="100"
                                rx="10"
                            />
                            <text
                                class="cm-f-bone60"
                                x="614"
                                y="256"
                                font-size="11"
                            >your report: "this finding is wrong"</text>
                            <rect
                                class="cm-f-cream"
                                x="614"
                                y="296"
                                width="80"
                                height="22"
                                rx="6"
                            />
                            <text
                                class="cm-f-ink"
                                x="654"
                                y="311"
                                font-size="11"
                                text-anchor="middle"
                            >you</text>
                            <rect
                                class="cm-f-mint"
                                x="968"
                                y="296"
                                width="88"
                                height="22"
                                rx="6"
                            />
                            <text
                                class="cm-f-ink"
                                x="1012"
                                y="311"
                                font-size="11"
                                text-anchor="middle"
                            >vulnesis</text>
                            <g class="cm-mover">
                                <rect
                                    class="cm-f-sand"
                                    x="-56"
                                    y="-11"
                                    width="112"
                                    height="22"
                                    rx="11"
                                />
                                <text
                                    class="cm-f-ink"
                                    x="0"
                                    y="4"
                                    font-size="11"
                                    text-anchor="middle"
                                >report</text>
                                <animateMotion
                                    path="M760 280 L900 280"
                                    dur="6s"
                                    keyPoints="0;1;1"
                                    keyTimes="0;0.3;1"
                                    calcMode="linear"
                                    repeatCount="indefinite"
                                />
                                <animate
                                    attributeName="opacity"
                                    values="1;1;0;0"
                                    keyTimes="0;0.3;0.34;1"
                                    dur="6s"
                                    repeatCount="indefinite"
                                />
                            </g>
                            <g opacity="0">
                                <rect
                                    class="cm-f-mintlight"
                                    x="720"
                                    y="300"
                                    width="226"
                                    height="22"
                                    rx="11"
                                />
                                <text
                                    class="cm-f-ink"
                                    x="833"
                                    y="315"
                                    font-size="11"
                                    text-anchor="middle"
                                >our defect: record fixed</text>
                                <animate
                                    attributeName="opacity"
                                    values="0;0;1;1;0"
                                    keyTimes="0;0.36;0.42;0.95;1"
                                    dur="6s"
                                    repeatCount="indefinite"
                                />
                            </g>
                        </g>
                    </svg>

                    <div class="cm-table">
                        <div class="cm-table__scroll">
                            <table>
                                <thead>
                                    <tr>
                                        <th><span class="cm-sr">Compared on</span></th>
                                        <th class="cm-table__them-h">
                                            A typical proprietary vendor
                                        </th>
                                        <th class="cm-table__us-h">
                                            Vulnesis, Community tier
                                        </th>
                                    </tr>
                                </thead>
                                <tbody>
                                    <tr
                                        v-for="r in comparison"
                                        :key="r.row"
                                    >
                                        <td class="cm-table__row">
                                            {{ r.row }}
                                        </td>
                                        <td class="cm-table__them">
                                            {{ r.them }}
                                        </td>
                                        <td class="cm-table__us">
                                            {{ r.us }}
                                        </td>
                                    </tr>
                                </tbody>
                            </table>
                        </div>
                    </div>

                    <p class="cm-industry__close">
                        Never accept exorbitant prices or user blame again. The Community tier shows what good looks like, and any vendor still charging per seat for CVE-only coverage will have to explain why.
                    </p>
                    <p class="cm-industry__more">
                        <RouterLink
                            to="/articles/just-patch"
                            class="mk-lk"
                            @click="trackLink('just-patch')"
                        >
                            Read why CVE and NVD coverage alone falls short
                        </RouterLink>
                    </p>
                </div>
            </MkBand>

            <!-- Open source -->
            <MkBand :wrap="false">
                <div class="mk-wrap">
                    <div class="mk-ey">
                        Open source
                    </div>
                    <h2 class="mk-h2 mk-h2--narrow">
                        The tools that touch your code are open source.
                    </h2>
                    <p class="mk-lede cm-lede">
                        The scanner, the coding harness and the agent plugin are published under OSI-approved licences. You can fork them, audit them and run them without a Vulnesis account.
                    </p>
                    <div class="mk-g3">
                        <template
                            v-for="tool in openSource"
                            :key="tool.title"
                        >
                            <RouterLink
                                v-if="tool.to"
                                :to="tool.to"
                                class="cm-oss"
                                @click="trackLink(tool.title)"
                            >
                                <div class="cm-oss__top">
                                    <span
                                        class="cm-lic"
                                        :class="licenceClass(tool.licence)"
                                    >{{ tool.licence }}</span>
                                    <img
                                        :src="OSI_LOGO"
                                        alt="OSI approved licence"
                                        class="cm-oss__osi"
                                    >
                                </div>
                                <h3 class="cm-oss__title">
                                    {{ tool.title }}
                                </h3>
                                <p class="cm-oss__body">
                                    {{ tool.body }}
                                </p>
                            </RouterLink>
                            <a
                                v-else
                                :href="tool.href"
                                target="_blank"
                                rel="noopener noreferrer"
                                class="cm-oss"
                                @click="trackLink(tool.title)"
                            >
                                <div class="cm-oss__top">
                                    <span
                                        class="cm-lic"
                                        :class="licenceClass(tool.licence)"
                                    >{{ tool.licence }}</span>
                                    <img
                                        :src="OSI_LOGO"
                                        alt="OSI approved licence"
                                        class="cm-oss__osi"
                                    >
                                </div>
                                <h3 class="cm-oss__title">
                                    {{ tool.title }}
                                </h3>
                                <p class="cm-oss__body">
                                    {{ tool.body }}
                                </p>
                            </a>
                        </template>
                    </div>
                    <div class="cm-fadeb cm-tilt">
                        <div class="mk-frame cm-tilt__frame">
                            <div class="mk-frame__bar">
                                <i /><i /><i />
                                <div class="mk-frame__url">
                                    vulnes.is/rules-registry
                                </div>
                            </div>
                            <img
                                class="cm-frame__shot"
                                src="https://vulnes.is/marketing/images/rules-registry-v2-light.webp"
                                alt="The Rules Registry listing community Rego rulesets you load with vulnesis scan --rule"
                                loading="lazy"
                            >
                        </div>
                    </div>
                    <p class="cm-trademark">
                        The OSI logo marks licences approved by the Open Source Initiative. It is a trademark of the Open Source Initiative.
                    </p>
                </div>
            </MkBand>

            <!-- Original sources -->
            <MkBand
                tone="ink"
                class="cm-sources"
                :wrap="false"
            >
                <div class="mk-wrap">
                    <div class="mk-ey mk-ey--mint">
                        Original sources
                    </div>
                    <h2 class="mk-h2 mk-h2--on-dark cm-sources__title">
                        Every record links to where it came from, <em>including the ones we write.</em>
                    </h2>
                    <p class="mk-lede mk-lede--on-dark cm-lede cm-sources__lede">
                        We reconcile {{ VDB_SOURCES }} named upstream sources and keep the upstream ID on every record. When Vulnesis finds a vulnerability nobody has published, we issue it as GCVE GNA 110 and commit it to a public GitHub repository, so you can clone the original source of our own records too.
                    </p>

                    <svg
                        viewBox="0 0 1100 420"
                        role="img"
                        aria-label="Animation: records from NVD, GHSA, OSV, vendor CSAF, KEV catalogues and exploit sources flow into the Vulnesis VDB. A new GCVE-110 record is committed to the public advisory-database repository, and cited records flow out to your tools."
                        class="cm-svg"
                    >
                        <g
                            class="cm-ff-mono"
                            font-size="13"
                        >
                            <template
                                v-for="(src, i) in upstreams"
                                :key="src"
                            >
                                <rect
                                    class="cm-f-ink3 cm-s-mint35"
                                    x="20"
                                    :y="40 + i * 56"
                                    width="170"
                                    height="36"
                                    rx="8"
                                />
                                <text
                                    x="105"
                                    :y="63 + i * 56"
                                    :class="i === upstreams.length - 1 ? 'cm-f-bone60' : 'cm-f-bone'"
                                    text-anchor="middle"
                                >{{ src }}</text>
                            </template>
                        </g>
                        <g
                            class="cm-s-mint22"
                            stroke-width="1.5"
                            fill="none"
                        >
                            <path
                                v-for="(src, i) in upstreams"
                                :key="`p-${src}`"
                                :d="upstreamPath(i)"
                            />
                        </g>
                        <g class="cm-mover">
                            <circle
                                v-for="(src, i) in upstreams"
                                :key="`c-${src}`"
                                r="4"
                                :class="upstreamDot[i]"
                            ><animateMotion
                                :path="upstreamPath(i)"
                                dur="3s"
                                :begin="`${i * 0.5}s`"
                                repeatCount="indefinite"
                            /></circle>
                        </g>
                        <circle
                            class="cm-f-ink3 cm-s-mint"
                            cx="550"
                            cy="210"
                            r="86"
                            stroke-width="2"
                        />
                        <circle
                            class="cm-s-mint"
                            cx="550"
                            cy="210"
                            r="86"
                            fill="none"
                            stroke-width="2"
                        ><animate
                            attributeName="r"
                            values="86;112"
                            dur="1.5s"
                            repeatCount="indefinite"
                        /><animate
                            attributeName="opacity"
                            values="0.5;0"
                            dur="1.5s"
                            repeatCount="indefinite"
                        /></circle>
                        <text
                            class="cm-f-cream cm-ff-display"
                            x="550"
                            y="204"
                            font-size="32"
                            text-anchor="middle"
                        >VDB</text>
                        <text
                            class="cm-f-mint cm-ff-mono"
                            x="550"
                            y="230"
                            font-size="12"
                            text-anchor="middle"
                        >reconciled · cited</text>

                        <path
                            class="cm-s-sand40"
                            d="M636 210 C 720 210, 760 110, 852 110"
                            stroke-width="2"
                            fill="none"
                        />
                        <path
                            class="cm-s-mint30"
                            d="M636 210 C 720 210, 760 310, 852 310"
                            stroke-width="2"
                            fill="none"
                        />
                        <g class="cm-mover">
                            <circle
                                class="cm-f-mint"
                                r="4"
                            ><animateMotion
                                path="M636 210 C 720 210, 760 310, 852 310"
                                dur="2s"
                                begin="0.3s"
                                repeatCount="indefinite"
                            /></circle>
                            <circle
                                class="cm-f-mint"
                                r="4"
                            ><animateMotion
                                path="M636 210 C 720 210, 760 310, 852 310"
                                dur="2s"
                                begin="1.3s"
                                repeatCount="indefinite"
                            /></circle>
                        </g>

                        <g class="cm-ff-mono">
                            <rect
                                class="cm-f-ink3 cm-s-sand"
                                x="852"
                                y="40"
                                width="228"
                                height="156"
                                rx="12"
                            />
                            <text
                                class="cm-f-sand"
                                x="870"
                                y="66"
                                font-size="13"
                            >Vulnesis/advisory-database</text>
                            <text
                                class="cm-f-bone50"
                                x="870"
                                y="84"
                                font-size="11"
                            >public · CC-BY-4.0</text>
                            <g
                                v-for="(rec, i) in gcveRecords"
                                :key="rec.label"
                                opacity="0"
                            >
                                <rect
                                    class="cm-f-sand15"
                                    x="870"
                                    :y="98 + i * 30"
                                    width="192"
                                    height="24"
                                    rx="6"
                                />
                                <text
                                    class="cm-f-sand"
                                    x="880"
                                    :y="115 + i * 30"
                                    font-size="12"
                                >GCVE-110-… {{ rec.label }}</text>
                                <animate
                                    attributeName="opacity"
                                    dur="9s"
                                    values="0;0;1;1;0"
                                    :keyTimes="rec.keyTimes"
                                    repeatCount="indefinite"
                                />
                            </g>
                            <g
                                class="cm-mover"
                                opacity="0"
                            >
                                <rect
                                    class="cm-f-sand"
                                    x="-46"
                                    y="-13"
                                    width="92"
                                    height="26"
                                    rx="13"
                                />
                                <text
                                    class="cm-f-ink"
                                    x="0"
                                    y="5"
                                    font-size="12"
                                    text-anchor="middle"
                                >new GCVE</text>
                                <animateMotion
                                    path="M550 210 C 720 210, 760 110, 852 110"
                                    dur="9s"
                                    keyPoints="0;0;1;1"
                                    keyTimes="0;0.06;0.3;1"
                                    calcMode="linear"
                                    repeatCount="indefinite"
                                />
                                <animate
                                    attributeName="opacity"
                                    dur="9s"
                                    values="0;0;1;1;0;0"
                                    keyTimes="0;0.06;0.08;0.28;0.31;1"
                                    repeatCount="indefinite"
                                />
                            </g>
                            <rect
                                class="cm-f-ink3 cm-s-mint50"
                                x="852"
                                y="252"
                                width="228"
                                height="116"
                                rx="12"
                            />
                            <text
                                class="cm-f-mint"
                                x="870"
                                y="280"
                                font-size="13"
                            >your tools</text>
                            <text
                                class="cm-f-bone65"
                                x="870"
                                y="304"
                                font-size="12"
                            >API · CLI · MCP · feeds</text>
                            <text
                                class="cm-f-bone65"
                                x="870"
                                y="326"
                                font-size="12"
                            >upstream ID on every record</text>
                        </g>
                    </svg>

                    <div class="mk-split mk-split--top cm-sources__frames">
                        <div class="cm-sources__gh">
                            <div class="mk-frame mk-frame--dark">
                                <div class="mk-frame__bar">
                                    <i /><i /><i />
                                    <div class="mk-frame__url">
                                        github.com/Vulnesis/advisory-database
                                    </div>
                                </div>
                                <img
                                    class="cm-frame__shot"
                                    src="https://vulnes.is/marketing/images/advisory-database-github-v2-dark.webp"
                                    alt="The public Vulnesis advisory-database repository on GitHub, GCVE GNA 110 records in cvelistv5, OSV and Vulnesis formats"
                                    loading="lazy"
                                >
                            </div>
                            <div class="cm-lens">
                                <img
                                    src="https://vulnes.is/marketing/images/advisory-database-github-v2-dark.webp"
                                    alt=""
                                    loading="lazy"
                                >
                            </div>
                        </div>
                        <div class="cm-sources__side">
                            <div class="mk-frame cm-sources__tilt">
                                <div class="mk-frame__bar">
                                    <i /><i /><i />
                                    <div class="mk-frame__url">
                                        docs.vulnes.is/vdb-api/sources/overview
                                    </div>
                                </div>
                                <img
                                    class="cm-frame__shot"
                                    src="https://vulnes.is/marketing/images/vdb-sources-v2-dark.webp"
                                    alt="The public list of Vulnesis intelligence sources grouped into seven categories"
                                    loading="lazy"
                                >
                            </div>
                            <div class="cm-cap">
                                Every source named · every new record committed in public
                            </div>
                        </div>
                    </div>

                    <div class="mk-g3 cm-sources__cards">
                        <div
                            v-for="c in sourceCards"
                            :key="c.title"
                            class="cm-scard"
                            :class="{ 'cm-scard--warm': c.warm }"
                        >
                            <h3 class="cm-scard__title">
                                {{ c.title }}
                            </h3>
                            <p class="cm-scard__body">
                                {{ c.body }}
                            </p>
                            <a
                                :href="c.href"
                                target="_blank"
                                rel="noopener noreferrer"
                                class="cm-scard__link"
                                @click="trackLink(c.cta)"
                            >{{ c.cta }}</a>
                        </div>
                    </div>
                </div>
            </MkBand>

            <!-- Data sovereignty -->
            <MkBand :wrap="false">
                <div class="mk-wrap mk-split mk-split--top cm-sov">
                    <div class="cm-sov__left">
                        <div class="mk-ey">
                            Data sovereignty
                        </div>
                        <h2 class="mk-h2 cm-sov__title">
                            Your source code stays on your machine.
                        </h2>
                        <p class="cm-sov__lede">
                            Scanning runs locally. The only thing that crosses the network is a package name and version or an identifier, and you decide whether that leaves too.
                        </p>
                        <svg
                            viewBox="0 0 520 300"
                            role="img"
                            aria-label="Animation: source files inside your machine reach the boundary and stay inside. Only a package name and version crosses to the vulnerability database, and an advisory comes back."
                            class="cm-svg cm-svg--mono"
                        >
                            <rect
                                class="cm-f-white cm-s-ink"
                                x="10"
                                y="20"
                                width="270"
                                height="260"
                                rx="16"
                                stroke-width="2"
                            />
                            <text
                                class="cm-f-ink"
                                x="30"
                                y="50"
                                font-size="13"
                            >your machine</text>
                            <line
                                class="cm-s-mintstrong"
                                x1="280"
                                y1="10"
                                x2="280"
                                y2="290"
                                stroke-width="3"
                                stroke-dasharray="8 8"
                            />
                            <rect
                                class="cm-f-ink"
                                x="380"
                                y="110"
                                width="130"
                                height="80"
                                rx="14"
                            />
                            <text
                                class="cm-f-cream"
                                x="445"
                                y="146"
                                font-size="13"
                                text-anchor="middle"
                            >VDB</text>
                            <text
                                class="cm-f-mint"
                                x="445"
                                y="166"
                                font-size="11"
                                text-anchor="middle"
                            >api.vdb</text>
                            <g
                                v-for="f in blockedFiles"
                                :key="f.name"
                                class="cm-mover"
                            >
                                <rect
                                    class="cm-f-sand30 cm-s-ink20"
                                    x="-44"
                                    y="-12"
                                    width="88"
                                    height="24"
                                    rx="6"
                                />
                                <text
                                    class="cm-f-muted"
                                    x="0"
                                    y="5"
                                    font-size="11"
                                    text-anchor="middle"
                                >{{ f.name }}</text>
                                <animateMotion
                                    :path="`M90 ${f.y} L226 ${f.y}`"
                                    dur="5s"
                                    :begin="f.begin"
                                    keyPoints="0;1;0.85;0"
                                    keyTimes="0;0.4;0.5;1"
                                    calcMode="linear"
                                    repeatCount="indefinite"
                                />
                            </g>
                            <g
                                v-for="f in blockedFiles"
                                :key="`wall-${f.name}`"
                            >
                                <rect
                                    class="cm-f-coral"
                                    x="234"
                                    :y="f.y - 20"
                                    width="10"
                                    height="40"
                                    rx="3"
                                    opacity="0"
                                ><animate
                                    attributeName="opacity"
                                    :begin="f.begin"
                                    dur="5s"
                                    values="0;0;0.9;0;0"
                                    keyTimes="0;0.38;0.42;0.55;1"
                                    repeatCount="indefinite"
                                /></rect>
                            </g>
                            <g class="cm-mover">
                                <rect
                                    class="cm-f-mint"
                                    x="-56"
                                    y="-13"
                                    width="112"
                                    height="26"
                                    rx="13"
                                />
                                <text
                                    class="cm-f-ink"
                                    x="0"
                                    y="5"
                                    font-size="12"
                                    text-anchor="middle"
                                >pkg@1.2.3</text>
                                <animateMotion
                                    path="M150 160 L380 160"
                                    dur="5s"
                                    begin="0.7s"
                                    keyPoints="0;0;1;1"
                                    keyTimes="0;0.1;0.45;1"
                                    calcMode="linear"
                                    repeatCount="indefinite"
                                />
                                <animate
                                    attributeName="opacity"
                                    begin="0.7s"
                                    dur="5s"
                                    values="0;1;1;0;0"
                                    keyTimes="0;0.1;0.45;0.48;1"
                                    repeatCount="indefinite"
                                />
                            </g>
                            <g
                                class="cm-mover"
                                opacity="0"
                            >
                                <rect
                                    class="cm-f-sand"
                                    x="-52"
                                    y="-13"
                                    width="104"
                                    height="26"
                                    rx="13"
                                />
                                <text
                                    class="cm-f-ink"
                                    x="0"
                                    y="5"
                                    font-size="12"
                                    text-anchor="middle"
                                >advisory</text>
                                <animateMotion
                                    path="M380 190 L150 190"
                                    dur="5s"
                                    begin="0.7s"
                                    keyPoints="0;0;1;1"
                                    keyTimes="0;0.52;0.85;1"
                                    calcMode="linear"
                                    repeatCount="indefinite"
                                />
                                <animate
                                    attributeName="opacity"
                                    begin="0.7s"
                                    dur="5s"
                                    values="0;0;1;1;0;0"
                                    keyTimes="0;0.5;0.52;0.85;0.9;1"
                                    repeatCount="indefinite"
                                />
                            </g>
                        </svg>
                    </div>
                    <div class="cm-sov__list">
                        <div
                            v-for="row in sovereignty"
                            :key="row.tag"
                            class="cm-sov__row"
                        >
                            <div class="cm-sov__tag">
                                {{ row.tag }}
                            </div>
                            <div class="cm-sov__body">
                                {{ row.body }}
                            </div>
                        </div>
                    </div>
                </div>
            </MkBand>

            <!-- Portable formats -->
            <MkBand
                tone="sand"
                class="cm-formats"
                :wrap="false"
            >
                <div class="mk-wrap">
                    <div class="mk-ey">
                        Portable formats
                    </div>
                    <h2 class="mk-h2 mk-h2--narrow">
                        Leave whenever you like, with all of your data.
                    </h2>
                    <p class="mk-lede cm-lede cm-formats__lede">
                        Every export is an open standard that the tools you already run can read. Moving to another product means pointing it at the same files.
                    </p>

                    <svg
                        viewBox="0 0 1100 440"
                        role="img"
                        aria-label="Animation: one set of findings is written out as CycloneDX, SPDX, SARIF, OpenVEX, STIX and OSV. Each format travels to a tool that reads it: Dependency-Track, an SBOM registry, GitHub code scanning, your auditors, OpenCTI or a SIEM, and any OSV consumer. Each destination ticks when its file arrives."
                        class="cm-svg cm-svg--mono"
                    >
                        <g
                            class="cm-s-ink18"
                            stroke-width="2"
                            fill="none"
                            stroke-dasharray="4 8"
                        >
                            <path d="M470 220 C 380 220, 380 70, 290 70" />
                            <path d="M470 220 L 290 220" />
                            <path d="M470 220 C 380 220, 380 370, 290 370" />
                            <path d="M630 220 C 720 220, 720 70, 810 70" />
                            <path d="M630 220 L 810 220" />
                            <path d="M630 220 C 720 220, 720 370, 810 370" />
                        </g>

                        <g>
                            <rect
                                class="cm-f-ink"
                                x="470"
                                y="110"
                                width="160"
                                height="220"
                                rx="14"
                            />
                            <path
                                class="cm-f-sand"
                                d="M600 110 L630 140 L600 140 Z"
                            />
                            <text
                                class="cm-f-cream"
                                x="550"
                                y="160"
                                font-size="14"
                                text-anchor="middle"
                            >your findings</text>
                            <rect
                                v-for="(w, i) in [112, 90, 104, 70, 96]"
                                :key="`doc-${i}`"
                                class="cm-f-bone25"
                                x="494"
                                :y="182 + i * 18"
                                :width="w"
                                height="7"
                                rx="3"
                            />
                            <text
                                class="cm-f-mint"
                                x="550"
                                y="304"
                                font-size="12"
                                text-anchor="middle"
                            >one source of truth</text>
                        </g>

                        <g font-size="13">
                            <g
                                v-for="d in destinations"
                                :key="d.name"
                            >
                                <rect
                                    class="cm-f-cream cm-s-ink"
                                    :x="d.x"
                                    :y="d.y"
                                    width="250"
                                    height="68"
                                    rx="12"
                                    stroke-width="1.5"
                                />
                                <text
                                    class="cm-f-ink"
                                    :x="d.x + 20"
                                    :y="d.y + 28"
                                >{{ d.name }}</text>
                                <text
                                    class="cm-f-muted"
                                    :x="d.x + 20"
                                    :y="d.y + 50"
                                    font-size="11"
                                >{{ d.reads }}</text>
                                <circle
                                    class="cm-f-mintlight"
                                    :cx="d.x + 222"
                                    :cy="d.y + 34"
                                    r="12"
                                    opacity="0"
                                ><animate
                                    attributeName="opacity"
                                    dur="12s"
                                    values="0;0;1;1;0"
                                    :keyTimes="`0;${d.tick};${(d.tick + 0.01).toFixed(2)};0.9;1`"
                                    repeatCount="indefinite"
                                /></circle>
                            </g>
                        </g>

                        <g
                            font-size="12"
                            text-anchor="middle"
                        >
                            <g
                                v-for="p in formatPills"
                                :key="p.label"
                                class="cm-mover"
                                opacity="0"
                            >
                                <rect
                                    class="cm-f-ink"
                                    :x="-p.w / 2"
                                    y="-14"
                                    :width="p.w"
                                    height="28"
                                    rx="14"
                                />
                                <text
                                    class="cm-f-mint"
                                    x="0"
                                    y="5"
                                >{{ p.label }}</text>
                                <animateMotion
                                    :path="p.path"
                                    dur="12s"
                                    keyPoints="0;0;1;1"
                                    :keyTimes="`0;${p.start};${(p.start + 0.1).toFixed(2)};1`"
                                    calcMode="linear"
                                    repeatCount="indefinite"
                                />
                                <animate
                                    attributeName="opacity"
                                    dur="12s"
                                    values="0;0;1;1;0;0"
                                    :keyTimes="`0;${p.start};${(p.start + 0.01).toFixed(2)};${(p.start + 0.1).toFixed(2)};${(p.start + 0.12).toFixed(2)};1`"
                                    repeatCount="indefinite"
                                />
                            </g>
                        </g>
                    </svg>

                    <div class="mk-g4 cm-formats__grid">
                        <div
                            v-for="f in formats"
                            :key="f.name"
                            class="cm-fmt"
                        >
                            <div class="cm-fmt__name">
                                {{ f.name }}
                            </div>
                            <div class="cm-fmt__body">
                                {{ f.body }}
                            </div>
                        </div>
                    </div>
                </div>
            </MkBand>

            <!-- Research Lab -->
            <MkBand
                class="cm-lab"
                :wrap="false"
            >
                <div class="mk-wrap mk-split cm-lab__inner">
                    <div class="cm-lab__copy">
                        <div class="mk-ey">
                            Research Lab · free to read
                        </div>
                        <h3 class="mk-h3 cm-lab__title">
                            Twelve vendor archives, ranked the way you choose.
                        </h3>
                        <p class="cm-lab__body">
                            Every month of every vendor's advisories with EPSS, KEV and proof-of-concept data, an end-of-life calendar, and four ways to order the list: Vulnesis priority, vendor rating, CVSS or EPSS.
                        </p>
                        <RouterLink
                            to="/articles/vendor-patching-archives"
                            class="mk-lk cm-lab__link"
                            @click="trackLink('vendor-patching-archives')"
                        >
                            Browse the archives
                        </RouterLink>
                    </div>
                    <div class="cm-stack">
                        <div class="mk-frame cm-stack__back">
                            <div class="mk-frame__bar">
                                <i /><i /><i />
                                <div class="mk-frame__url">
                                    vulnes.is/articles/redhat-archive
                                </div>
                            </div>
                            <img
                                class="cm-frame__shot"
                                src="https://vulnes.is/marketing/images/redhat-archive-chart-v2-light.webp"
                                alt="Red Hat archive chart of monthly RHSA counts and exploited CVEs"
                                loading="lazy"
                            >
                        </div>
                        <div class="mk-frame cm-stack__front cm-floaty">
                            <div class="mk-frame__bar">
                                <i /><i /><i />
                                <div class="mk-frame__url">
                                    vulnes.is/articles/redhat-archive/2026-05
                                </div>
                            </div>
                            <img
                                class="cm-frame__shot"
                                src="https://vulnes.is/marketing/images/redhat-archive-lens-v2-light.webp"
                                alt="The Red Hat archive's end-of-life list for May 2026 and the four ways to order a month: Vulnesis priority, vendor rating, CVSS and EPSS"
                                loading="lazy"
                            >
                        </div>
                    </div>
                </div>
            </MkBand>

            <!-- What the Community tier includes -->
            <MkBand
                short
                :wrap="false"
            >
                <div class="mk-wrap">
                    <div class="mk-ey">
                        On the free tier
                    </div>
                    <h2 class="mk-h2 mk-h2--narrow cm-includes__title">
                        What the Community tier includes
                    </h2>
                    <div class="mk-g3">
                        <template
                            v-for="item in includes"
                            :key="item.title"
                        >
                            <RouterLink
                                v-if="item.to"
                                :to="item.to"
                                class="cm-inc"
                                @click="trackLink(item.title)"
                            >
                                <h3 class="cm-inc__title">
                                    {{ item.title }}
                                </h3>
                                <p class="cm-inc__body">
                                    {{ item.body }}
                                </p>
                            </RouterLink>
                            <a
                                v-else
                                :href="item.href"
                                target="_blank"
                                rel="noopener noreferrer"
                                class="cm-inc"
                                @click="trackLink(item.title)"
                            >
                                <h3 class="cm-inc__title">
                                    {{ item.title }}
                                </h3>
                                <p class="cm-inc__body">
                                    {{ item.body }}
                                </p>
                            </a>
                        </template>
                    </div>
                </div>
            </MkBand>

            <!-- Closing call to action -->
            <MkCta
                eyebrow="Vulnesis Community"
                lede="Paid plans add enrichment, defence rules and more keys to the same responses you already use."
                location="community_closing"
                :docs-href="DOCS.home"
                docs-label="Vulnesis documentation"
                docs-track="docs_community_footer"
            >
                <template #title>
                    Start on the free tier and <em>stay as long as you like.</em>
                </template>
                <template #actions>
                    <RouterLink
                        to="/resolve/register"
                        class="mk-cta__btn mk-cta__btn--sand"
                        @click="trackCta('closing', 'register')"
                    >
                        Get a free API key
                    </RouterLink>
                    <RouterLink
                        to="/pricing"
                        class="mk-cta__btn mk-cta__btn--ghost"
                        @click="trackCta('closing', 'pricing')"
                    >
                        Compare plans
                    </RouterLink>
                </template>
            </MkCta>
        </div>
    </SeoPageLayout>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;

.cm-page {
    @include mk.root;
    @include mk.all;
}

.cm-sr {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip: rect(0 0 0 0);
    white-space: nowrap;
}

.cm-lede { margin-bottom: 48px; }

.cm-cap {
    font-family: mk.$mono;
    font-size: 12px;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: mk.$on-dark-faint;
}

.cm-svg {
    width: 100%;
    height: auto;
    display: block;

    &--mono { font-family: mk.$mono; }
}

// ─── SVG paint, bound to tokens ─────────────────────────────────────────────
.cm-ff-display { font-family: mk.$display; }
.cm-ff-mono { font-family: mk.$mono; }

.cm-f-ink { fill: var(--vx-ink); }
.cm-f-ink3 { fill: var(--vx-ink-3); }
.cm-f-cream { fill: var(--vx-cream); }
.cm-f-white { fill: var(--vx-white); }
.cm-f-sand { fill: var(--vx-sand); }
.cm-f-sand15 { fill: color-mix(in srgb, var(--vx-sand) 15%, transparent); }
.cm-f-sand30 { fill: var(--vx-sand-30); }
.cm-f-mint { fill: var(--vx-mint); }
.cm-f-mintlight { fill: var(--vx-mint-light); }
.cm-f-coral { fill: var(--vx-coral); }
.cm-f-coral18 { fill: color-mix(in srgb, var(--vx-coral) 18%, transparent); }
.cm-f-amber { fill: var(--vx-sand-amber); }
.cm-f-muted { fill: var(--vx-fg-muted); }
.cm-f-bone { fill: var(--vx-bone); }
.cm-f-bone25 { fill: mk.bone(25%); }
.cm-f-bone50 { fill: mk.bone(50%); }
.cm-f-bone60 { fill: mk.bone(60%); }
.cm-f-bone65 { fill: mk.bone(65%); }

.cm-s-ink { stroke: var(--vx-ink); }
.cm-s-ink18 { stroke: mk.ink(18%); }
.cm-s-ink20 { stroke: mk.ink(20%); }
.cm-s-mint { stroke: var(--vx-mint); }
.cm-s-mint22 { stroke: mk.mint(22%); }
.cm-s-mint30 { stroke: mk.mint(30%); }
.cm-s-mint35 { stroke: mk.mint(35%); }
.cm-s-mint50 { stroke: mk.mint(50%); }
.cm-s-mintstrong { stroke: var(--vx-mint-strong); }
.cm-s-sand { stroke: var(--vx-sand); }
.cm-s-sand40 { stroke: color-mix(in srgb, var(--vx-sand) 40%, transparent); }

// ─── Hero ───────────────────────────────────────────────────────────────────
.cm-page .cm-hero-cmd {
    font-family: mk.$mono;
    font-size: 15px;
}

// Licence cards that fan out and take the OSI stamp.
.cm-deck {
    position: relative;
    width: 440px;
    max-width: 100%;
    height: 330px;
    margin: 0 auto;
}

.cm-lcard {
    position: absolute;
    left: 50%;
    top: 0;
    width: 250px;
    margin-left: -125px;
    border-radius: 14px;
    background: var(--vx-ink-2);
    border: 1px solid mk.mint(30%);
    box-shadow: 0 18px 40px color-mix(in srgb, var(--vx-black) 35%, transparent);
    padding: 18px 18px 22px;
    box-sizing: border-box;
    font-family: mk.$mono;

    &--l { animation: cm-fan-l 9s ease-in-out infinite; }
    &--r { animation: cm-fan-r 9s ease-in-out infinite; }
    &--c { animation: cm-lift 9s ease-in-out infinite; z-index: 2; }

    &__repo { font-size: 12px; color: mk.bone(60%); }
    &__file { font-size: 13px; color: var(--vx-cream); margin-top: 10px; }

    &__lic {
        font-size: 20px;
        margin-top: 4px;

        &--mit { color: var(--vx-mint-light); }
        &--apache { color: var(--vx-sand); }
        &--agpl { color: var(--vx-mint); }
    }
}

.cm-line {
    height: 7px;
    border-radius: 999px;
    background: mk.bone(22%);
    margin-top: 9px;
    animation: cm-type 9s steps(14) infinite;

    &.d1 { animation-delay: 0s; }
    &.d2 { animation-delay: 0.35s; }
    &.d3 { animation-delay: 0.7s; }
}

.cm-stamp {
    position: absolute;
    right: 14px;
    bottom: 14px;
    width: 58px;
    height: 58px;
    animation: cm-stamp 9s ease-out infinite;
}

.cm-stamp-ink {
    position: absolute;
    right: 8px;
    bottom: 8px;
    width: 70px;
    height: 70px;
    border-radius: 999px;
    background: var(--vx-mint-light);
    animation: cm-ink 9s ease-out infinite;
}

@keyframes cm-fan-l {
    0%, 8% { transform: translate(0, 0) rotate(0deg); }
    24%, 88% { transform: translate(-118px, 26px) rotate(-9deg); }
    100% { transform: translate(0, 0) rotate(0deg); }
}

@keyframes cm-fan-r {
    0%, 8% { transform: translate(0, 0) rotate(0deg); }
    24%, 88% { transform: translate(118px, 26px) rotate(9deg); }
    100% { transform: translate(0, 0) rotate(0deg); }
}

@keyframes cm-lift {
    0%, 8% { transform: translateY(0); }
    24%, 88% { transform: translateY(-18px); }
    100% { transform: translateY(0); }
}

@keyframes cm-type {
    0%, 26% { width: 0; }
    40%, 92% { width: var(--w); }
    100% { width: 0; }
}

@keyframes cm-stamp {
    0%, 40% { opacity: 0; transform: scale(2) rotate(-14deg); }
    45% { opacity: 1; transform: scale(0.9) rotate(-8deg); }
    48%, 90% { opacity: 1; transform: scale(1) rotate(-8deg); }
    100% { opacity: 0; transform: scale(1) rotate(-8deg); }
}

@keyframes cm-ink {
    0%, 44% { opacity: 0; transform: scale(0.6); }
    46% { opacity: 0.5; transform: scale(1); }
    60%, 100% { opacity: 0; transform: scale(1.6); }
}

// ─── Numbers and live screens ───────────────────────────────────────────────
.cm-stats {
    padding-bottom: 48px;
    border-bottom: 1px solid mk.$hair-soft;

    &__n {
        font-family: mk.$display;
        font-weight: 400;
        font-size: 48px;
        line-height: 1.1;
        color: var(--vx-ink);

        &--accent { color: mk.$mint-on-light; }
    }

    &__label {
        margin-top: 4px;
        font-size: 14px;
        line-height: 1.5;
        color: var(--vx-fg-muted);
    }
}

.cm-live {
    overflow: hidden;

    &__head {
        display: flex;
        justify-content: space-between;
        align-items: baseline;
        gap: 16px;
        flex-wrap: wrap;
        padding: 48px 0 24px;
    }

    &__note {
        font-size: 14px;
        color: var(--vx-fg-muted);
    }

    &__track {
        overflow: hidden;

        // Room for the frame shadow inside the clipped track.
        padding: 8px 0 48px;
    }
}

.cm-marquee {
    display: flex;
    gap: 24px;
    width: max-content;
    animation: cm-marquee 60s linear infinite;

    &__item {
        width: 520px;
        flex: 0 0 auto;
    }
}

@keyframes cm-marquee {
    to { transform: translateX(-50%); }
}

// ─── The industry standard ──────────────────────────────────────────────────
.cm-industry {
    &__title { max-width: 1000px; }

    &__lede {
        font-size: 18px;
        line-height: 1.65;
        max-width: 64ch;
        margin: 20px 0 48px;
        color: var(--vx-fg-muted);
    }

    &__close {
        font-family: mk.$display;
        font-weight: 400;
        font-size: 34px;
        line-height: 1.15;
        margin: 56px 0 0;
        max-width: 980px;
    }

    &__more { margin: 20px 0 0; }
}

.cm-table {
    margin-top: 48px;
    border-radius: 16px;
    overflow: hidden;
    border: 1px solid mk.$hair;

    &__scroll { overflow-x: auto; }

    table {
        width: 100%;
        min-width: 720px;
        border-collapse: collapse;
        font-size: 16px;
        background: var(--vx-white);
    }

    th {
        text-align: left;
        padding: 18px 22px;
        font-weight: 600;
        background: var(--vx-sand-30);
    }

    tbody tr { border-top: 1px solid mk.$hair-soft; }

    td { padding: 16px 22px; }

    &__them-h { color: var(--vx-ink); }

    th.cm-table__us-h {
        background: var(--vx-ink);
        color: var(--vx-mint);
    }

    &__row { font-weight: 600; }
    &__them { color: var(--vx-fg-muted); }

    &__us {
        color: mk.$mint-on-light;
        font-weight: 600;
    }
}

// ─── Open source ────────────────────────────────────────────────────────────
.cm-page .cm-oss {
    display: flex;
    flex-direction: column;
    gap: 14px;
    text-decoration: none;
    color: var(--vx-ink);
    background: var(--vx-white);
    border: 1px solid mk.$hair-soft;
    border-radius: 14px;
    padding: 22px;
    transition: box-shadow 0.2s ease, transform 0.2s ease;

    &:hover {
        box-shadow: var(--shadow-pop);
        transform: translateY(-2px);
    }

    &:focus-visible { outline: 2px solid mk.$mint-on-light; outline-offset: 2px; }

    @media (prefers-reduced-motion: reduce) {
        transition: none;

        &:hover { transform: none; }
    }
}

.cm-oss {
    &__top {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
    }

    &__osi { width: 28px; height: 28px; }
    &__title { font-size: 20px; font-weight: 600; margin: 0; }

    &__body {
        margin: 0;
        font-size: 15px;
        line-height: 1.6;
        color: var(--vx-fg-muted);
    }
}

.cm-lic {
    font-family: mk.$mono;
    font-size: 12px;
    padding: 4px 10px;
    border-radius: 999px;
    color: var(--vx-ink);

    &--agpl { background: mk.mint(30%); }
    &--apache { background: var(--vx-sand); }
    &--mit { background: color-mix(in srgb, var(--vx-mint-light) 30%, transparent); }
}

.cm-fadeb {
    mask-image: linear-gradient(to bottom, var(--vx-black) 60%, transparent);
    -webkit-mask-image: linear-gradient(to bottom, var(--vx-black) 60%, transparent);
}

.cm-tilt {
    margin-top: 40px;
    height: 360px;
    overflow: hidden;

    &__frame {
        transform: perspective(1800px) rotateX(10deg);
        transform-origin: top center;
    }
}

.cm-trademark {
    margin: 24px 0 0;
    font-size: 13px;
    color: var(--vx-fg-muted);
}

// ─── Original sources (the ink band) ────────────────────────────────────────
.cm-sources {
    &__title { max-width: 940px; }
    &__lede { margin-bottom: 40px; }

    &__frames { gap: 32px; margin-top: 48px; }

    &__gh {
        flex: 1.25 1 0;
        min-width: 0;
        position: relative;
        padding-bottom: 60px;
    }

    &__side {
        flex: 1 1 0;
        min-width: 0;
        display: flex;
        flex-direction: column;
        gap: 14px;
    }

    &__tilt { transform: perspective(1400px) rotateY(-8deg); }
    &__cards { margin-top: 40px; }
}

// The pill magnifier over the advisory-database screenshot.
.cm-lens {
    position: absolute;
    left: 24px;
    bottom: 0;
    width: 440px;
    max-width: calc(100% - 48px);
    height: 110px;
    border-radius: 999px;
    overflow: hidden;
    border: 4px solid var(--vx-sand);
    box-shadow: 0 24px 60px color-mix(in srgb, var(--vx-black) 40%, transparent);
    background: var(--vx-ink-3);

    img {
        position: absolute;
        max-width: none;
        width: 1800px;
        left: -150px;
        top: -370px;
    }
}

.cm-scard {
    background: var(--vx-ink-3);
    border: 1px solid mk.mint(18%);
    border-radius: 14px;
    padding: 22px;

    &--warm { border-color: color-mix(in srgb, var(--vx-sand) 35%, transparent); }

    &__title {
        font-size: 18px;
        font-weight: 600;
        margin: 0 0 8px;
        color: var(--vx-cream);
    }

    &__body {
        margin: 0;
        font-size: 15px;
        line-height: 1.6;
        color: mk.$on-dark-body;
    }
}

.cm-page .cm-scard__link {
    display: inline-block;
    margin-top: 12px;
    font-weight: 600;
    font-size: 15px;
    color: var(--vx-mint);

    &:hover { color: var(--vx-cream); }
}

.cm-page .cm-scard--warm .cm-scard__link { color: var(--vx-sand); }

// ─── Data sovereignty ───────────────────────────────────────────────────────
.cm-sov {
    &__left { flex: 1 1 0; min-width: 0; }

    &__title { margin-bottom: 20px; }

    &__lede {
        font-size: 18px;
        line-height: 1.65;
        margin: 0 0 28px;
        color: var(--vx-fg-muted);
    }

    &__list {
        flex: 1.2 1 0;
        min-width: 0;
        display: flex;
        flex-direction: column;
        gap: 2px;
    }

    &__row {
        display: flex;
        gap: 20px;
        padding: 20px 0;
        border-bottom: 1px solid mk.$hair;
    }

    &__tag {
        font-family: mk.$mono;
        font-size: 13px;
        color: mk.$mint-on-light;
        flex: 0 0 120px;
    }

    &__body {
        font-size: 16px;
        line-height: 1.55;
    }
}

// ─── Portable formats ───────────────────────────────────────────────────────
.cm-formats {
    &__lede { margin-bottom: 40px; }
    &__grid { margin-top: 32px; }
}

.cm-fmt {
    background: var(--vx-white);
    border: 1px solid mk.$hair-soft;
    border-radius: 14px;
    padding: 20px;

    &__name {
        font-family: mk.$mono;
        font-weight: 500;
        font-size: 16px;
    }

    &__body {
        font-size: 14px;
        line-height: 1.55;
        margin-top: 6px;
        color: var(--vx-fg-muted);
    }
}

// ─── Research Lab ───────────────────────────────────────────────────────────
.cm-lab {
    overflow: hidden;

    &__copy {
        flex: 0 1 380px;
        min-width: 0;
    }

    &__body {
        font-size: 16px;
        line-height: 1.65;
        margin: 0;
        color: var(--vx-fg-muted);
    }

    &__link { margin-top: 16px; }
}

.cm-stack {
    position: relative;
    flex: 1 1 0;
    min-width: 0;
    height: 520px;
    perspective: 1800px;

    .mk-frame {
        position: absolute;
        width: 78%;
    }

    &__back {
        left: 0;
        top: 0;
        transform: rotateY(12deg) rotateX(3deg);
    }

    &__front {
        right: 0;
        top: 180px;
        z-index: 2;
    }
}

.cm-floaty { animation: cm-floaty 6s ease-in-out infinite; }

@keyframes cm-floaty {
    0%, 100% { transform: translateY(0); }
    50% { transform: translateY(-10px); }
}

// ─── Includes ───────────────────────────────────────────────────────────────
.cm-includes__title { margin-bottom: 48px; }

.cm-page .cm-inc {
    display: block;
    text-decoration: none;
    color: var(--vx-ink);
    border-top: 2px solid var(--vx-ink);
    padding-top: 18px;

    &:hover { border-top-color: var(--vx-mint-strong); }
    &:focus-visible { outline: 2px solid mk.$mint-on-light; outline-offset: 4px; }
}

.cm-inc {
    &__title { font-size: 18px; font-weight: 600; margin: 0 0 8px; }

    &__body {
        margin: 0;
        font-size: 15px;
        line-height: 1.6;
        color: var(--vx-fg-muted);
    }
}

// ─── Responsive ─────────────────────────────────────────────────────────────
@media (max-width: mk.$bp-md) {
    .cm-sources__gh,
    .cm-sources__side,
    .cm-sov__left,
    .cm-sov__list,
    .cm-lab__copy,
    .cm-stack { flex: 0 0 auto; width: 100%; }

    .cm-stack {
        height: auto;
        display: flex;
        flex-direction: column;
        gap: 20px;
        perspective: none;

        .mk-frame {
            position: static;
            width: 100%;
            transform: none !important;
        }
    }

    .cm-lens { display: none; }
    .cm-sources__gh { padding-bottom: 0; }
}

@media (max-width: mk.$bp-sm) {
    .cm-deck {
        transform: scale(0.8);
        transform-origin: top center;
        height: 290px;
    }

    .cm-stats__n { font-size: 40px; }
    .cm-marquee__item { width: 320px; }
    .cm-industry__close { font-size: 28px; }
    .cm-sov__row { flex-direction: column; gap: 6px; }
    .cm-sov__tag { flex: 0 0 auto; }
    .cm-tilt { height: 240px; }
}

@media (prefers-reduced-motion: reduce) {
    .cm-floaty,
    .cm-marquee,
    .cm-lcard--l,
    .cm-lcard--r,
    .cm-lcard--c,
    .cm-line,
    .cm-stamp,
    .cm-stamp-ink { animation: none !important; }

    .cm-lcard--l { transform: translate(-118px, 26px) rotate(-9deg); }
    .cm-lcard--r { transform: translate(118px, 26px) rotate(9deg); }
    .cm-line { width: var(--w); }
    .cm-stamp { transform: rotate(-8deg); }
    .cm-stamp-ink { display: none; }
    .cm-mover { display: none; }
}
</style>
