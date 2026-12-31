<script setup lang="ts">
// The Resolve Platform overview: the loop, a tour of real console
// screens grouped by stage, the architecture, and trust and plans. The SSR copy
// of this page is in src/ssr/pages.ts (platform) and must say the same things.
// The hero loop is SMIL inside the inline SVG, and the orbiting dot is hidden
// under prefers-reduced-motion.
import SeoPageLayout from '@/components/SeoPageLayout.vue'
import GetDemoButton from '@/components/marketing/GetDemoButton.vue'
import { useGA4 } from '@shared/ga4-client'
import { DOCUMENTED_TOOL_COUNT } from '@shared/integrations-page'
import { PLATFORM_REMEDIATE } from '@shared/sf-stage-copy'
import { onMounted, onUnmounted } from 'vue'
import { VDB_SOURCES } from '@shared/marketing-counts'

interface ModuleLink {
    label: string
    to: string
}

interface LoopStage {
    step: string
    title: string
    body: string
    modules: ModuleLink[]
    dark?: boolean
}

interface Tile {
    kind: 'tile'
    to: string
    span: number
    src: string
    alt: string
    title: string
    body: string
    url?: string
    go?: string
    small?: boolean
    wide?: boolean
}

interface TileStack {
    kind: 'stack'
    span: number
    tiles: Tile[]
}

interface TourGroup {
    stage: string
    items: (Tile | TileStack)[]
}

const LD_ID = 'platform-ld'
const SHOTS = 'https://vulnes.is/marketing/images'

const ga4 = useGA4()

const stats = [
    { n: VDB_SOURCES, label: 'vulnerability sources, reconciled' },
    { n: String(DOCUMENTED_TOOL_COUNT), label: 'security tools ingested, each documented' },
    { n: '10', label: 'exec-ready reports from the daily work' },
    { n: '15 min', label: 'from GitHub org to first data', accent: true },
]

const loop: LoopStage[] = [
    {
        step: '01 · Discover',
        title: 'Everything you ship, in one inventory',
        body: 'Your own scanners plus the Vulnesis CLI, tied to repositories, owners and assets.',
        modules: [
            { label: 'SCA', to: '/features/sca' },
            { label: 'SAST', to: '/features/sast' },
            { label: 'Secrets', to: '/features/secrets-scanning' },
            { label: 'IaC', to: '/features/iac-scanning' },
            { label: 'Containers', to: '/features/container-scanning' },
            { label: 'Licences', to: '/features/license-compliance' },
            { label: 'Malware', to: '/features/malscan' },
            { label: 'AI-BOM', to: '/features/ai-bom' },
            { label: 'CBOM', to: '/features/cbom' },
            { label: `${DOCUMENTED_TOOL_COUNT} tools`, to: '/integrations' },
        ],
    },
    {
        step: '02 · Prioritise',
        title: 'Your order, not a vendor score',
        body: 'Fifteen signals in a strategy you own, from malware and four KEV lists to reachability and your own scores.',
        modules: [
            { label: 'Risk strategy', to: '/features/risk-prioritization' },
            { label: 'KEV Watch', to: '/resolve/kev' },
            { label: 'Reachability', to: '/features/sca#reachability' },
            { label: 'Policies', to: '/features/policies' },
            { label: 'Threat model', to: '/features/threat-model' },
        ],
    },
    {
        step: PLATFORM_REMEDIATE.step,
        title: PLATFORM_REMEDIATE.title,
        body: PLATFORM_REMEDIATE.body,
        modules: PLATFORM_REMEDIATE.modules,
    },
    {
        step: '04 · Prove',
        title: 'Evidence as a by-product',
        body: 'Reports, gates and attestations assembled from decisions your team already recorded.',
        dark: true,
        modules: [
            { label: '10 reports', to: '/features/reports' },
            { label: 'Release jails', to: '/features/jails' },
            { label: 'Quality gate', to: '/features/quality-gate' },
            { label: 'TEA', to: '/features/transparency-exchange' },
        ],
    },
]

const tour: TourGroup[] = [
    {
        stage: 'Discover',
        items: [
            {
                kind: 'tile',
                to: '/features/risk-prioritization',
                span: 4,
                url: 'resolve.vulnes.is/findings',
                src: `${SHOTS}/findings-spot-light.webp`,
                alt: 'The What to fix first page: tiles counting open findings by reachable, fixable, unfixable, exploitable, malware, end of life and aged, with a weekly histogram',
                title: 'Org-wide Findings Analytics',
                body: 'One live view of reachability, fixability, exploitability and aging across every repository, with time-series trends and exposure breakdowns.',
                go: 'What to fix first',
            },
            {
                kind: 'stack',
                span: 2,
                tiles: [
                    {
                        kind: 'tile',
                        to: '/features/ai-bom',
                        span: 2,
                        small: true,
                        src: `${SHOTS}/ai-inventory-detail-spot-v2-light.webp`,
                        alt: 'An AI inventory snapshot for one repository',
                        title: 'AI Bill of Materials',
                        body: 'Every model and dataset your applications load, catalogued in one AIBOM with provenance, licensing and supply-chain risk attached.',
                    },
                    {
                        kind: 'tile',
                        to: '/features/cbom',
                        span: 2,
                        small: true,
                        src: `${SHOTS}/crypto-inventory-detail-spot-v2-light.webp`,
                        alt: 'A cryptography inventory with post-quantum readiness',
                        title: 'Cryptography Bill of Materials',
                        body: 'Algorithms, certificates, key lengths and crypto libraries, scored for post-quantum readiness against nine national compliance lenses.',
                    },
                ],
            },
        ],
    },
    {
        stage: 'Prioritise',
        items: [
            {
                kind: 'tile',
                to: '/features/risk-prioritization',
                span: 3,
                url: 'resolve.vulnes.is/settings/risk-prioritization',
                src: `${SHOTS}/risk-strategy-manage-spot-light.webp`,
                alt: 'The Risk Prioritization rules editor open on the Exploit driven strategy',
                title: 'Your Prioritisation, Not Ours',
                body: 'An ordered rule strategy you write and reorder yourself. Impact, exploitation prediction and your own recast scores decide the priority tier, and the ladder that produced it is on the page.',
            },
            {
                kind: 'tile',
                to: '/features/threat-model',
                span: 3,
                url: 'resolve.vulnes.is/threat-model',
                src: `${SHOTS}/threat-model-path-spot-light.webp`,
                alt: 'The Threat Model page with attack paths and a generated diagram',
                title: 'Threat Modelling from your evidence',
                body: 'A data-flow diagram built from what your scans actually found: trust zones, entry points, the third parties your code reaches, and the threats on each, decorated with STRIDE, LINDDUN, DREAD, PASTA or OCTAVE without rearranging the diagram.',
            },
        ],
    },
    {
        stage: 'Remediate',
        items: [
            {
                kind: 'tile',
                to: '/features/safe-patching',
                span: 2,
                small: true,
                src: `${SHOTS}/safe-harbour-axios-table-light.webp`,
                alt: 'The version-safety matrix for npm axios with the Safe Harbour version highlighted',
                title: 'Safe Harbour',
                body: 'Start from a hardened base: each image compared with hardened equivalents and a migration plan written for it, and every dependency moved to the closest clean version.',
            },
            {
                kind: 'tile',
                to: '/features/campaigns',
                span: 2,
                small: true,
                src: `${SHOTS}/campaign-detail-spot-v2-light.webp`,
                alt: 'A campaign named Blitz with verified closures',
                title: 'Remediation Campaigns',
                body: 'Freeze the set, say what done means, and burn it down against a denominator that cannot move. Progress and proof stay two numbers.',
            },
            {
                kind: 'tile',
                to: '/features/campaigns',
                span: 2,
                small: true,
                src: `${SHOTS}/campaign-context-spot-v2-light.webp`,
                alt: 'The Context tab of a campaign with question cards',
                title: 'The Questions Before The Sprint',
                body: 'Is a patch even possible, how far the version has to move, will a bump break a peer, who is still here to do the work.',
            },
            {
                kind: 'tile',
                to: '/features/virtual-patching',
                span: 3,
                url: 'resolve.vulnes.is/virtual-patching',
                src: `${SHOTS}/virtual-patching-spot-v2-light.webp`,
                alt: 'The Virtual Patching page with a list of blocking rules and one Suricata rule open',
                title: 'Detection Rulesets',
                body: 'Snort, Suricata, YARA and Nuclei rules matched to the CVEs in your stack, ready to deploy on your IDS and IPS.',
            },
            {
                kind: 'tile',
                to: '/features/browser-plugin',
                span: 3,
                url: 'msrc.microsoft.com/update-guide',
                src: `${SHOTS}/browser-plugin-sca-screenshot.png`,
                alt: 'The Vulnesis browser sidebar on a Microsoft advisory page',
                title: 'Intelligence Where You Read Advisories',
                body: 'The browser extension reads the CVEs on whatever advisory page you are already on and sorts them KEV first, with exploitation status and your own exposure attached.',
            },
        ],
    },
    {
        stage: 'Prove',
        items: [
            {
                kind: 'tile',
                to: '/features/reports',
                span: 2,
                small: true,
                src: `${SHOTS}/eu-cra-overview-spot-light.webp`,
                alt: 'The EU Cyber Resilience Act report',
                title: 'Exec-ready Compliance Reports',
                body: 'Built from your findings and SBOMs rather than a questionnaire. Exportable as PDF, OSCAL and an evidence bundle.',
            },
            {
                kind: 'tile',
                to: '/features/reports',
                span: 2,
                small: true,
                src: `${SHOTS}/exposure-report-screenshot.png`,
                alt: 'An exposure and remediation performance report',
                title: 'Exposure and Remediation Performance',
                body: 'Mean time to remediate against your triage policy, KEV and aging pressure, firewall blocks, and findings mapped to MITRE ATT&CK.',
            },
            {
                kind: 'tile',
                to: '/features/jails',
                span: 2,
                small: true,
                src: `${SHOTS}/jail-spot-v2-light.webp`,
                alt: 'Release jail policy settings',
                title: 'Release Jails',
                body: 'Evidence older than the window you set, or missing entirely, fails rather than passing quietly.',
            },
            {
                kind: 'tile',
                to: '/features/transparency-exchange',
                span: 6,
                wide: true,
                src: `${SHOTS}/tea-insights-spot-v3-light.webp`,
                alt: 'The TEA Explorer insights',
                title: 'Transparency Exchange',
                body: 'A TEA provider you can query rather than a folder of SBOMs. Every insight tile is labelled with the CEL predicate that produced its number, so the count is auditable rather than asserted.',
                go: 'Transparency exchange',
            },
        ],
    },
]

const architecture = [
    { title: 'Asset-first design', body: 'Every vulnerability arrives already tied to an asset, an owner and its business context.' },
    { title: 'Contextual prioritisation', body: 'AI and decision trees that learn from your environment and past decisions.' },
    { title: 'Unified vuln control', body: 'One platform for all vulnerability data, regardless of source or tool.' },
    { title: 'Flexible data orchestration', body: 'Connect any tool that exports a standard format such as SARIF, SPDX or CycloneDX.' },
    { title: 'The scan does not end with the pipeline', body: 'Vulnesis keeps re-scoring the dependencies already in your SBOM. You hear about it the day a package you shipped last quarter turns exploitable.' },
    { title: 'Enterprise-ready architecture', body: 'Runs on Cloudflare\'s edge network. Data residency and latency are handled before you ask.' },
    { title: 'Low-friction adoption', body: 'Start in 15 minutes with no agents to install and no infrastructure to change.' },
]

const standards = ['CycloneDX 1.7', 'SPDX 2.3', 'SARIF', 'OpenVEX', 'CSAF', 'OSCAL', 'STIX 2.1', 'TEA']

const trust: { tag: string, title: string, body: string, link?: { to: string, text: string } }[] = [
    { tag: 'Identity', title: 'Sign in the way your organisation does', body: 'SSO and passkeys on every plan, with enforced SSO and company-domain provisioning on Business and Enterprise.', link: { to: '/features/access-broker', text: 'Put a sign-in in front of your own apps' } },
    { tag: 'Deployment', title: 'SaaS on the edge, or yours', body: 'Cloudflare-native SaaS by default. Enterprise runs on your premises or fully air-gapped with a custom SLA.' },
]

const plans = [
    { name: 'Community', price: 'free' },
    { name: 'Pro', price: '$20 a month' },
    { name: 'Business', price: '$450 a month' },
    { name: 'Enterprise', price: 'custom' },
]

// Lazy-load the WebP captures; the two large PNGs load eagerly because they
// failed to appear when lazy-loaded on an earlier page.
const loadingFor = (src: string): 'lazy' | 'eager' => (src.endsWith('.png') ? 'eager' : 'lazy')

const trackCta = (location: string, action: string): void => {
    ga4.trackEvent('cta_click', { button_location: location, action, page: 'platform' })
}

const trackLink = (target: string): void => {
    ga4.trackEvent('feature_interaction', { feature_name: target, page: 'platform' })
}

onMounted(() => {
    ga4.trackPageView('/platform')

    const script = document.createElement('script')

    script.type = 'application/ld+json'
    script.id = LD_ID
    script.textContent = JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'WebPage',
        '@id': 'https://www.vulnes.is/platform#webpage',
        name: 'Vulnesis Resolve Platform',
        description: `The Resolve Platform takes the scanners you already run and ${VDB_SOURCES} vulnerability sources, ranks what matters in your environment, puts the fix in front of the person who can make it, and keeps the evidence your auditors ask for.`,
        url: 'https://www.vulnes.is/platform',
        isPartOf: { '@id': 'https://www.vulnes.is/#website' },
        about: ['Application security posture management', 'Vulnerability prioritisation', 'Software composition analysis', 'SBOM', 'Compliance reporting'],
    })
    document.head.appendChild(script)
})

onUnmounted(() => {
    document.getElementById(LD_ID)?.remove()
})
</script>

<template>
    <SeoPageLayout
        title="Resolve Platform: from raw advisory to merged fix"
        :description="`The Resolve Platform takes the scanners you already run and ${VDB_SOURCES} vulnerability sources, ranks what matters in your environment, puts the fix in front of the person who can make it, and keeps the evidence your auditors ask for.`"
        keywords="AppSec operations platform, application security posture management, ASPM, vulnerability management platform, risk prioritization, reachability analysis, safe harbour upgrades, remediation campaigns, compliance reports, SBOM, CycloneDX, SPDX, SARIF, OpenVEX, TEA"
    >
        <div class="pf-page">
            <!-- Hero -->
            <section class="pf-hero">
                <div class="pf-wrap pf-split">
                    <div class="pf-hero__copy">
                        <div class="pf-ey pf-ey--mint">
                            Resolve Platform · AppSec operations
                        </div>
                        <h1 class="pf-h1">
                            One platform from raw advisory to <span class="pf-em">merged fix</span>
                        </h1>
                        <p class="pf-hero__lede">
                            Resolve takes the scanners you already run and the {{ VDB_SOURCES }} sources behind the Vulnesis database, ranks what matters in your environment, puts the fix in front of the person who can make it, and keeps the evidence your auditors ask for.
                        </p>
                        <div class="pf-actions">
                            <GetDemoButton location="platform_hero" />
                            <RouterLink
                                to="/features/community"
                                class="pf-link-mint"
                                @click="trackCta('hero', 'free_tier')"
                            >
                                Start on the free tier
                            </RouterLink>
                        </div>
                    </div>
                    <div class="pf-hero__visual">
                        <svg
                            class="pf-loop"
                            viewBox="0 0 420 420"
                            role="img"
                            aria-label="The Resolve loop: discover, prioritise, remediate and prove, each feeding the next"
                        >
                            <circle
                                class="pf-loop__ring"
                                cx="210"
                                cy="210"
                                r="150"
                            >
                                <animate
                                    attributeName="stroke-dashoffset"
                                    from="0"
                                    to="-64"
                                    dur="3s"
                                    repeatCount="indefinite"
                                />
                            </circle>
                            <circle
                                class="pf-loop__dot"
                                r="7"
                            >
                                <animateMotion
                                    path="M210 60 A150 150 0 1 1 209.9 60"
                                    dur="12s"
                                    repeatCount="indefinite"
                                />
                            </circle>
                            <g
                                class="pf-loop__nodes"
                                font-size="13"
                                text-anchor="middle"
                            >
                                <rect
                                    x="150"
                                    y="38"
                                    width="120"
                                    height="44"
                                    rx="22"
                                />
                                <text
                                    x="210"
                                    y="65"
                                >Discover</text>
                                <rect
                                    x="300"
                                    y="188"
                                    width="116"
                                    height="44"
                                    rx="22"
                                />
                                <text
                                    x="358"
                                    y="215"
                                >Prioritise</text>
                                <rect
                                    x="150"
                                    y="338"
                                    width="120"
                                    height="44"
                                    rx="22"
                                />
                                <text
                                    x="210"
                                    y="365"
                                >Remediate</text>
                                <rect
                                    class="pf-loop__prove"
                                    x="4"
                                    y="188"
                                    width="116"
                                    height="44"
                                    rx="22"
                                />
                                <text
                                    class="pf-loop__prove"
                                    x="62"
                                    y="215"
                                >Prove</text>
                            </g>
                            <text
                                class="pf-loop__monitor"
                                x="210"
                                y="204"
                                font-size="12"
                                text-anchor="middle"
                            >the monitor</text>
                            <text
                                class="pf-loop__daily"
                                x="210"
                                y="224"
                                font-size="12"
                                text-anchor="middle"
                            >re-scores daily</text>
                        </svg>
                    </div>
                </div>
                <div class="pf-wrap pf-g4 pf-stats">
                    <div
                        v-for="s in stats"
                        :key="s.n"
                    >
                        <div
                            class="pf-stats__n"
                            :class="{ 'pf-stats__n--accent': s.accent }"
                        >
                            {{ s.n }}
                        </div>
                        <div class="pf-stats__label">
                            {{ s.label }}
                        </div>
                    </div>
                </div>
            </section>

            <!-- The loop -->
            <section
                id="loop"
                class="pf-loop-section"
            >
                <div class="pf-wrap">
                    <div class="pf-ey pf-ey--strong">
                        The loop
                    </div>
                    <h2 class="pf-h2">
                        Four jobs, one platform, one record of every decision.
                    </h2>
                    <div class="pf-g4 pf-stages">
                        <div
                            v-for="st in loop"
                            :key="st.step"
                            class="pf-stage"
                            :class="{ 'pf-stage--dark': st.dark }"
                        >
                            <div class="pf-ey">
                                {{ st.step }}
                            </div>
                            <h3 class="pf-h3 pf-stage__title">
                                {{ st.title }}
                            </h3>
                            <p class="pf-stage__body">
                                {{ st.body }}
                            </p>
                            <div class="pf-mods">
                                <RouterLink
                                    v-for="m in st.modules"
                                    :key="m.label"
                                    :to="m.to"
                                    @click="trackLink(m.to)"
                                >
                                    {{ m.label }}
                                </RouterLink>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            <!-- Tour -->
            <section
                id="tour"
                class="pf-tour"
            >
                <div class="pf-wrap">
                    <div class="pf-tour__head">
                        <div>
                            <div class="pf-ey pf-ey--strong">
                                Resolve Platform · The platform
                            </div>
                            <h2 class="pf-h2">
                                See the platform in action
                            </h2>
                        </div>
                        <p class="pf-tour__intro">
                            Real screens from the Resolve Platform, grouped by the job they do. Each one links to the page that covers it in depth.
                        </p>
                    </div>

                    <template
                        v-for="(group, gi) in tour"
                        :key="group.stage"
                    >
                        <div
                            class="pf-ey pf-ey--strong pf-tour__stage"
                            :class="{ 'pf-tour__stage--first': gi === 0 }"
                        >
                            {{ group.stage }}
                        </div>
                        <div class="pf-bento">
                            <template
                                v-for="item in group.items"
                                :key="item.kind === 'tile' ? item.title : item.tiles[0].title"
                            >
                                <div
                                    v-if="item.kind === 'stack'"
                                    class="pf-stack"
                                    :style="{ gridColumn: `span ${item.span}` }"
                                >
                                    <RouterLink
                                        v-for="t in item.tiles"
                                        :key="t.title"
                                        :to="t.to"
                                        class="pf-tile"
                                        @click="trackLink(t.to)"
                                    >
                                        <div class="pf-frame">
                                            <img
                                                :src="t.src"
                                                :alt="t.alt"
                                                :loading="loadingFor(t.src)"
                                                decoding="async"
                                            >
                                        </div>
                                        <h3 class="pf-h3 pf-h3--sm">
                                            {{ t.title }}
                                        </h3>
                                        <p>{{ t.body }}</p>
                                    </RouterLink>
                                </div>
                                <RouterLink
                                    v-else
                                    :to="item.to"
                                    class="pf-tile"
                                    :class="{ 'pf-tile--wide': item.wide }"
                                    :style="{ gridColumn: `span ${item.span}` }"
                                    @click="trackLink(item.to)"
                                >
                                    <div class="pf-frame">
                                        <div
                                            v-if="item.url"
                                            class="pf-frame__bar"
                                            aria-hidden="true"
                                        >
                                            <i /><i /><i />
                                            <span class="pf-frame__url">{{ item.url }}</span>
                                        </div>
                                        <img
                                            :src="item.src"
                                            :alt="item.alt"
                                            :loading="loadingFor(item.src)"
                                            decoding="async"
                                        >
                                    </div>
                                    <div
                                        v-if="item.wide"
                                        class="pf-tile__text"
                                    >
                                        <h3 class="pf-h3">
                                            {{ item.title }}
                                        </h3>
                                        <p>{{ item.body }}</p>
                                        <span
                                            v-if="item.go"
                                            class="pf-tile__go"
                                        >{{ item.go }}</span>
                                    </div>
                                    <template v-else>
                                        <h3
                                            class="pf-h3"
                                            :class="{ 'pf-h3--sm': item.small }"
                                        >
                                            {{ item.title }}
                                        </h3>
                                        <p>{{ item.body }}</p>
                                        <span
                                            v-if="item.go"
                                            class="pf-tile__go"
                                        >{{ item.go }}</span>
                                    </template>
                                </RouterLink>
                            </template>
                        </div>
                    </template>
                </div>
            </section>

            <!-- Architecture -->
            <section
                id="architecture"
                class="pf-arch"
            >
                <div class="pf-wrap">
                    <div class="pf-ey pf-ey--mint">
                        Resolve Platform · Architecture
                    </div>
                    <h2 class="pf-h2 pf-h2--light">
                        Built to survive an enterprise estate
                    </h2>
                    <div class="pf-g4 pf-arch__grid">
                        <div
                            v-for="a in architecture"
                            :key="a.title"
                            class="pf-arch__cell"
                        >
                            <div class="pf-arch__title">
                                {{ a.title }}
                            </div>
                            <div class="pf-arch__body">
                                {{ a.body }}
                            </div>
                        </div>
                        <div class="pf-arch__cell">
                            <div class="pf-arch__title">
                                Same rules as the CLI
                            </div>
                            <div class="pf-arch__body">
                                Resolve consumes the same OPA rules used by the open-source Vulnesis/cli.
                            </div>
                            <div class="pf-arch__links">
                                <RouterLink
                                    to="/rules-registry"
                                    @click="trackLink('/rules-registry')"
                                >
                                    Browse the registry
                                </RouterLink>
                                <RouterLink
                                    to="/features/quality-gate"
                                    @click="trackLink('/features/quality-gate')"
                                >
                                    Quality gate policies
                                </RouterLink>
                            </div>
                        </div>
                    </div>
                    <div class="pf-standards">
                        <span class="pf-ey pf-ey--sand">Standards in, standards out</span>
                        <span
                            v-for="s in standards"
                            :key="s"
                            class="pf-standards__pill"
                        >{{ s }}</span>
                    </div>
                </div>
            </section>

            <!-- Trust and plans -->
            <section
                id="trust"
                class="pf-trust"
            >
                <div class="pf-wrap">
                    <div class="pf-g3">
                        <div
                            v-for="t in trust"
                            :key="t.tag"
                            class="pf-stage"
                        >
                            <div class="pf-ey pf-ey--strong">
                                {{ t.tag }}
                            </div>
                            <h3 class="pf-h3 pf-stage__title">
                                {{ t.title }}
                            </h3>
                            <p class="pf-stage__body pf-stage__body--lg">
                                {{ t.body }}
                                <RouterLink
                                    v-if="t.link"
                                    :to="t.link.to"
                                    @click="trackLink(t.link.to)"
                                >
                                    {{ t.link.text }}
                                </RouterLink>
                            </p>
                        </div>
                        <div class="pf-stage">
                            <div class="pf-ey pf-ey--strong">
                                Disclosure
                            </div>
                            <h3 class="pf-h3 pf-stage__title">
                                A GCVE Numbering Authority
                            </h3>
                            <p class="pf-stage__body pf-stage__body--lg">
                                As GCVE GNA 110 we run coordinated disclosure and publish every record in public.
                                <RouterLink
                                    to="/vdp"
                                    @click="trackLink('/vdp')"
                                >
                                    Disclosure programme
                                </RouterLink>
                                ·
                                <RouterLink
                                    to="/security"
                                    @click="trackLink('/security')"
                                >
                                    Security at Vulnesis
                                </RouterLink>
                            </p>
                        </div>
                    </div>
                    <div class="pf-plans">
                        <div class="pf-plans__list">
                            <span class="pf-ey">Plans</span>
                            <span
                                v-for="p in plans"
                                :key="p.name"
                            ><b>{{ p.name }}</b> {{ p.price }}</span>
                        </div>
                        <RouterLink
                            to="/pricing"
                            class="pf-plans__cta"
                            @click="trackCta('plans', 'pricing')"
                        >
                            Compare plans
                        </RouterLink>
                    </div>
                </div>
            </section>

            <!-- Closing CTA -->
            <section class="pf-close">
                <div class="pf-wrap pf-close__inner">
                    <h2 class="pf-h2 pf-h2--light">
                        <span class="pf-em">Ready to make AppSec work</span> the way it should?
                    </h2>
                    <p class="pf-close__lede">
                        Each team adopts the piece built for it, on its own timeline.
                    </p>
                    <div class="pf-close__cta">
                        <GetDemoButton location="platform_footer" />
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

.pf-page {
    font-family: $sans;
    color: var(--vx-ink);
    background: var(--vx-cream);
    overflow-x: hidden;

    a {
        color: var(--vx-mint-strong);

        &:hover { color: var(--vx-ink); }
    }
}

.pf-wrap {
    max-width: 1360px;
    margin: 0 auto;
    padding: 0 40px;
}

.pf-ey {
    font-family: $mono;
    font-size: 12px;
    letter-spacing: 0.12em;
    text-transform: uppercase;

    &--mint { color: var(--vx-mint); }
    &--strong { color: var(--vx-mint-strong); }
    &--sand { color: var(--vx-sand); margin-right: 8px; }
}

.pf-h1 {
    font-family: $serif;
    font-weight: 400;
    font-size: 74px;
    line-height: 1;
    margin: 18px 0 0;
    color: var(--vx-cream);
}

.pf-h2 {
    font-family: $serif;
    font-weight: 400;
    font-size: 50px;
    line-height: 1.05;
    margin: 14px 0 0;

    &--light { color: var(--vx-cream); }
}

.pf-h3 {
    font-family: $serif;
    font-weight: 400;
    font-size: 28px;
    line-height: 1.12;
    margin: 0;

    &--sm { font-size: 22px; }
}

.pf-em {
    font-style: italic;
    color: var(--vx-mint);
}

.pf-g4 {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 20px;
}

.pf-g3 {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 20px;
}

.pf-split {
    display: flex;
    gap: 56px;
    align-items: center;
}

// ── Hero ──────────────────────────────────────────────────────────────────
.pf-hero {
    background: var(--grad-card-dark);
    color: var(--vx-bone);
    padding: 96px 0 88px;

    &__copy {
        flex: 1.1 1 0;
        min-width: 0;
    }

    &__visual {
        flex: 0 1 420px;
        min-width: 0;
    }

    &__lede {
        font-size: 19px;
        line-height: 1.6;
        margin: 22px 0 0;
        max-width: 580px;
        color: var(--vx-bone-75);
    }
}

.pf-actions {
    display: flex;
    gap: 16px;
    align-items: center;
    margin-top: 32px;
    flex-wrap: wrap;
}

.pf-page .pf-link-mint {
    color: var(--vx-mint);
    font-weight: 600;
    text-decoration: none;

    &:hover { color: var(--vx-cream); }
}

.pf-loop {
    width: 100%;
    height: auto;
    font-family: $mono;

    &__ring {
        fill: none;
        stroke: var(--vx-mint-30);
        stroke-width: 2;
        stroke-dasharray: 6 10;
    }

    &__dot { fill: var(--vx-mint); }

    &__nodes {
        rect {
            fill: var(--vx-ink-2);
            stroke: var(--vx-mint);
        }

        text { fill: var(--vx-cream); }

        rect.pf-loop__prove { stroke: var(--vx-sand); }
        text.pf-loop__prove { fill: var(--vx-sand); }
    }

    &__monitor { fill: var(--vx-mint); }
    &__daily { fill: var(--vx-bone-75); }
}

@media (prefers-reduced-motion: reduce) {
    .pf-loop__dot { display: none; }
}

.pf-stats {
    margin-top: 48px;
    border-top: 1px solid var(--vx-mint-20);
    padding-top: 28px;

    &__n {
        font-family: $serif;
        font-size: 44px;
        color: var(--vx-cream);

        &--accent { color: var(--vx-mint); }
    }

    &__label {
        font-size: 14px;
        color: var(--vx-bone-75);
    }
}

// ── The loop ──────────────────────────────────────────────────────────────
.pf-loop-section { padding: 96px 0 72px; }

.pf-stages { margin-top: 40px; }

.pf-stage {
    background: var(--vx-white);
    border: 1px solid $hairline-soft;
    border-radius: 18px;
    padding: 26px;

    .pf-ey { color: var(--vx-mint-strong); }

    &__title { margin-top: 10px; }

    &__body {
        color: var(--vx-fg-muted);
        font-size: 14px;
        line-height: 1.6;
        margin: 10px 0 0;

        &--lg { font-size: 15px; }
    }

    &--dark {
        background: var(--vx-ink);
        border-color: var(--vx-ink);
        color: var(--vx-bone);

        .pf-ey { color: var(--vx-sand); }
        .pf-stage__title { color: var(--vx-cream); }
        .pf-stage__body { color: var(--vx-bone-75); }

        .pf-mods a {
            background: var(--vx-ink-2);
            color: var(--vx-mint);
            border-color: var(--vx-ink-2);
        }
    }
}

.pf-mods {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin-top: 12px;

    a {
        font-size: 13px;
        padding: 6px 11px;
        border-radius: 999px;
        background: var(--vx-white);
        border: 1px solid $hairline;
        color: var(--vx-ink);
        text-decoration: none;

        &:hover { border-color: var(--vx-mint-strong); }
    }
}

// ── Tour ──────────────────────────────────────────────────────────────────
.pf-tour {
    padding: 24px 0 96px;

    &__head {
        display: flex;
        justify-content: space-between;
        align-items: flex-end;
        gap: 20px;
        flex-wrap: wrap;
    }

    &__intro {
        max-width: 460px;
        margin: 0;
        font-size: 15px;
        line-height: 1.6;
        color: var(--vx-fg-muted);
    }

    &__stage {
        margin: 56px 0 16px;

        &--first { margin-top: 48px; }
    }
}

.pf-bento {
    display: grid;
    grid-template-columns: repeat(6, minmax(0, 1fr));
    gap: 20px;
}

.pf-stack {
    display: flex;
    flex-direction: column;
    gap: 20px;
}

.pf-page .pf-tile {
    display: flex;
    flex-direction: column;
    gap: 12px;
    text-decoration: none;
    color: var(--vx-ink);

    p {
        margin: 0;
        font-size: 15px;
        line-height: 1.6;
        color: var(--vx-fg-muted);
    }

    &:hover {
        color: var(--vx-ink);

        .pf-frame { box-shadow: 0 26px 56px rgba(5, 8, 13, 0.22); }
    }

    &--wide {
        flex-direction: row;
        align-items: center;
        gap: 32px;

        .pf-frame {
            flex: 1.3 1 0;
            min-width: 0;
        }
    }
}

.pf-tile__text {
    flex: 1 1 0;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 12px;
}

.pf-tile__go {
    font-weight: 600;
    font-size: 14px;
    color: var(--vx-mint-strong);
}

.pf-frame {
    border-radius: 12px;
    overflow: hidden;
    background: var(--vx-white);
    border: 1px solid $hairline;
    box-shadow: 0 22px 50px rgba(5, 8, 13, 0.16);
    transition: box-shadow var(--motion-base) var(--ease-brand);

    img {
        display: block;
        width: 100%;
        height: auto;
    }

    &__bar {
        display: flex;
        align-items: center;
        gap: 6px;
        height: 28px;
        padding: 0 12px;
        background: var(--vx-ink-05);

        i {
            display: block;
            width: 8px;
            height: 8px;
            border-radius: 50%;
            background: var(--vx-ink-20);
        }
    }

    &__url {
        margin-left: 8px;
        font-family: $mono;
        font-size: 11px;
        color: var(--vx-fg-muted);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
    }
}

// ── Architecture ──────────────────────────────────────────────────────────
.pf-arch {
    background: var(--vx-ink);
    color: var(--vx-bone);
    padding: 96px 0;

    &__grid {
        margin-top: 40px;
        gap: 0;
    }

    &__cell {
        padding: 22px;
        border-top: 1px solid var(--vx-mint-20);

        &:nth-child(4n + 1) { padding-left: 0; }
        &:nth-child(4n) { padding-right: 0; }
    }

    &__title {
        font-weight: 600;
        color: var(--vx-cream);
    }

    &__body {
        font-size: 14px;
        line-height: 1.55;
        margin-top: 6px;
        color: var(--vx-bone-75);
    }

    &__links {
        display: flex;
        gap: 14px;
        margin-top: 8px;
        font-size: 13px;

        a { color: var(--vx-mint); }
        a:hover { color: var(--vx-cream); }
    }
}

.pf-standards {
    margin-top: 48px;
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
    align-items: center;

    &__pill {
        font-family: $mono;
        font-size: 12px;
        padding: 6px 12px;
        border-radius: 999px;
        border: 1px solid var(--vx-mint-40);
        color: var(--vx-mint);
    }
}

// ── Trust and plans ───────────────────────────────────────────────────────
.pf-trust { padding: 96px 0; }

.pf-plans {
    margin-top: 32px;
    background: var(--vx-sand);
    border-radius: 18px;
    padding: 28px 32px;
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 24px;
    flex-wrap: wrap;

    &__list {
        display: flex;
        gap: 28px;
        flex-wrap: wrap;
        align-items: baseline;
    }
}

.pf-page .pf-plans__cta {
    font-weight: 600;
    color: var(--vx-ink);
}

// ── Closing CTA ───────────────────────────────────────────────────────────
.pf-close {
    background: var(--grad-card-dark);
    color: var(--vx-bone);
    padding: 96px 0;

    &__inner { text-align: center; }

    &__lede {
        font-size: 18px;
        line-height: 1.6;
        margin: 18px auto 0;
        max-width: 620px;
        color: var(--vx-bone-75);
    }

    &__cta { margin-top: 28px; }
}

// ── Responsive ────────────────────────────────────────────────────────────
@media (max-width: 980px) {
    .pf-split {
        flex-direction: column;
        align-items: stretch;
    }

    .pf-g4,
    .pf-g3 { grid-template-columns: repeat(2, minmax(0, 1fr)); }

    .pf-bento { grid-template-columns: repeat(2, minmax(0, 1fr)); }

    .pf-bento > * { grid-column: span 2 !important; }

    .pf-page .pf-tile--wide { flex-direction: column; align-items: stretch; }

    .pf-arch__cell,
    .pf-arch__cell:nth-child(4n + 1),
    .pf-arch__cell:nth-child(4n) { padding: 22px 22px 22px 0; }

    .pf-h1 { font-size: 54px; }
}

@media (max-width: 640px) {
    .pf-wrap { padding: 0 16px; }

    .pf-g4,
    .pf-g3 { grid-template-columns: minmax(0, 1fr); }

    .pf-h1 { font-size: 42px; }
    .pf-h2 { font-size: 34px; }
}
</style>
