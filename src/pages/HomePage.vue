<script setup lang="ts">
import EmbeddedCTAForm from '@/components/EmbeddedCTAForm.vue'
import GetDemoButton from '@/components/marketing/GetDemoButton.vue'
import HomeFirewallDiagram from '@/components/HomeFirewallDiagram.vue'
import NavigationHeader from '@/components/NavigationHeader.vue'
import SfHeroLine from '@/components/software-factory/sf-hero-line.vue'
import SfShots from '@/components/software-factory/sf-shots.vue'
import ShShot from '@/components/safe-patching/sh-shot.vue'
import SiteFooter from '@/components/SiteFooter.vue'
import { CLI_AGENT_SURFACE, EDITOR_SURFACE, MCP_SURFACE, PIX_SURFACE } from '@shared/agent-surface'
import { AI_FIREWALL_PROVIDERS } from '@shared/ai-features-copy'
import { DOCS } from '@shared/docs-links'
import { BELAI_BUILTIN_COUNTS } from '@shared/belai-builtins'
import { useGA4 } from '@shared/ga4-client'
import { packageFirewallEcosystems } from '@/shared/package-firewall-config'
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { DOCUMENTED_TOOL_COUNT } from '@shared/integrations-page'
import { HOME_SH, HOME_SH_STEPS } from '@shared/safe-harbour-marketing'
import {
    HOME_AI,
    HOME_CALL,
    HOME_CTA,
    HOME_FAQ_PRODUCT,
    HOME_FAQ_SETUP,
    HOME_FAQ_SF,
    HOME_HERO,
    HOME_MONITORING_STEP3,
    HOME_SF,
    HOME_SF_STEPS,
    HOME_SURFACE_AGENTS,
    HOME_TOGETHER,
    homeFaqDifferent,
    homeFleetItems,
    homeHeroH1,
} from '@shared/home-software-factory'

// Hero pipeline - cycling pools live in src/lib/heroPipeline.ts. One shared
// tick drives all three systems; context/captions advance every second tick
// so the card feels alive but not chaotic. The section is aria-hidden as a
// decorative diagram.
import {
    heroActionPool,
    heroContextCaptions,
    heroContextChips,
    heroIntelCaptions,
    heroIntelChips,
    rotateWindow,
} from '@/lib/heroPipeline'
import { BROWSER_ID_SCHEME_COUNT, CICD_PLATFORM_COUNT, VDB_SOURCES } from '@shared/marketing-counts'

// The home page is the index: each band states the claim once and links to the
// page that carries the detail. The full carousel, the VDB console, the open
// source showcase, reachability, the ecosystem wall and the AI bands now live on
// /platform, /vdb, /open-source, /features/sca, /integrations and /features/ai.
const shot = (file: string): string => `https://vulnes.is/marketing/images/${file}`

const riskStrategyScreenshot = shot('risk-strategy-spot-v2-light.webp')
const euCraReportScreenshot = shot('eu-cra-overview-spot-light.webp')
const scannerCoverageScreenshot = shot('coverage-overview-spot-light.webp')
const accessBrokerScreenshot = shot('access-broker-my-apps-spot-light.webp')

const heroTick = ref(0)
const heroTimer = ref<ReturnType<typeof setInterval> | null>(null)
const intelChips = computed(() => rotateWindow(heroIntelChips, heroTick.value, 4))
const contextChips = computed(() => rotateWindow(heroContextChips, Math.floor(heroTick.value / 2), 3))
const actionRows = computed(() => rotateWindow(heroActionPool, heroTick.value, 4))
const intelCaption = computed(() => heroIntelCaptions[Math.floor(heroTick.value / 2) % heroIntelCaptions.length])
const contextCaption = computed(() => heroContextCaptions[(Math.floor(heroTick.value / 2) + 1) % heroContextCaptions.length])

const route = useRoute()
const router = useRouter()
const ga4 = useGA4()
const showDemoDialog = ref<boolean>(false)

const closeDemoDialog = (): void => {
    ga4.trackInteraction('demo_dialog_closed', 'engagement', 'homepage')
    showDemoDialog.value = false
    if (route.hash === '#demo') {
        router.replace({ hash: '' })
    }
}

const navigateToDemo = (): void => {
    router.push('/request-a-demo')
    ga4.trackInteraction('demo_page_navigated', 'engagement', 'homepage_cta')
}

const trackLink = (label: string, section: string): void => {
    ga4.trackInteraction('home_link_click', 'navigation', `${section}:${label}`)
}

// A phone's caption shows only once its capture has loaded, so a missing file leaves no orphan caption.
const phonesShown = ref<string[]>([])

const onPhoneShown = (stems: string[]): void => {
    phonesShown.value = [...phonesShown.value, ...stems]
}

// Ecosystem count for every Package Firewall mention on this page. Source of truth is
// `packageFirewallEcosystems` in src/shared/package-firewall-config.ts, so the number here
// can never drift from the one the firewall actually serves. `go-dev` is the pkg.go.dev
// metadata API rather than a package registry, and is counted separately site-wide.
const firewallEcosystemCount = packageFirewallEcosystems.filter(e => e.id !== 'go-dev').length

// The tool count is the length of `sastTools` in src/components/sast-tools/tools.ts,
// which also renders every /tools/<slug> page. `tools.ts` is deliberately not imported
// here: it is a large data module and this page only needs the count.
const documentedToolCount = DOCUMENTED_TOOL_COUNT

// The hero h1 names the Resolve Platform with one figure, the documented tool count; the crawler copy reads the same function.
const heroH1 = homeHeroH1(DOCUMENTED_TOOL_COUNT)

// AppSec category glossary. Kept in content parity with the "One platform, every
// AppSec category" band in the home SSR page (src/ssr/pages.ts, APPSEC_CATEGORIES):
// every acronym is stated AND expanded so both forms read for humans and index for
// crawlers. Serving bots category copy humans never see would be cloaking.
interface AppSecCategory {
    abbr: string
    full: string
    description: string
}

const appSecCategories: AppSecCategory[] = [
    {
        abbr: 'ASPM',
        full: 'Application Security Posture Management',
        description: 'One live view of application security posture across every repository, scanner and environment, with an owner and business context attached to each finding.',
    },
    {
        abbr: 'UVM',
        full: 'Unified Vulnerability Management',
        description: 'Every finding from every source deduplicated and normalised into one prioritised queue, instead of a separate backlog per tool.',
    },
    {
        abbr: 'ASOC',
        full: 'Application Security Orchestration and Correlation',
        description: `SARIF, SPDX and CycloneDX from ${DOCUMENTED_TOOL_COUNT} documented security tools, normalised against one schema. Overlapping results from four scanners collapse into a single decision with one owner.`,
    },
    {
        abbr: 'CTEM',
        full: 'Continuous Threat Exposure Management',
        description: 'Exposure is scoped and scored against reachability and live exploit intelligence, then re-validated as the intelligence moves. Remediation is tracked against your SLA.',
    },
    {
        abbr: 'RBVM',
        full: 'Risk-Based Vulnerability Management',
        description: 'Rank open findings against an ordered risk strategy your organisation owns: malware, KEV, EPSS, Coalition ESS, CVSS, CWSS and custom scores.',
    },
]

interface MonitoringStep {
    step: string
    title: string
    headline: string
    description: string
    link?: { text: string; to: string }
}

const monitoringSteps: MonitoringStep[] = [
    {
        step: '1',
        title: 'Unify',
        headline: 'Bring your tools, workflows and data sources onto one platform',
        description: 'Connect the scanners and data sources you already run. Nothing gets ripped out, and nobody has to change how they work.',
    },
    {
        step: '2',
        title: 'Prioritise',
        headline: 'Apply your business context and GRC frameworks',
        description: 'Set policies that reflect how your environment is actually built and what your auditors ask for.',
    },
    {
        step: '3',
        title: 'Automate',
        headline: 'Take the grind out of the queue',
        description: HOME_MONITORING_STEP3.description,
        link: HOME_MONITORING_STEP3.link,
    },
    {
        step: '4',
        title: 'Report & assure',
        headline: 'Track performance, decisions and compliance',
        description: 'Board reporting and assessor evidence are byproducts of the daily work. Nothing is reconstructed at quarter end.',
    },
]

interface TitledText {
    title: string
    description: string
}

const aiFleetItems: TitledText[] = homeFleetItems()

interface LinkCard {
    eyebrow: string
    title: string
    description: string
    to: string
    external?: boolean
    dark?: boolean
}

const aiCards: LinkCard[] = [
    { eyebrow: 'Software Factory', title: `${BELAI_BUILTIN_COUNTS.profiles} built-in agents in ${BELAI_BUILTIN_COUNTS.crews} crews`, description: 'Findings in, verified pull requests out, with people approving.', to: '/features/software-factory', dark: true },
    { eyebrow: 'AI Firewall', title: 'One gateway for every model call', description: 'Set model policy, redact personal data and list the tools your agents carry.', to: '/features/ai-firewall' },
    { eyebrow: 'MCP server', title: `${MCP_SURFACE.tools} tools in any coding agent`, description: 'One URL and one header, with live KEV, EPSS and exploit data.', to: '/features/mcp-server' },
    { eyebrow: 'All AI features', title: 'AI-BOM, AI inventory and governance', description: 'See the models your code declares and the tools your agents carry.', to: '/features/ai' },
]

interface SurfaceCount {
    count: string
    label: string
    description: string
    to: string

    /** The product's page on docs.vulnes.is. */
    docs: string
}

const surfaceCounts: SurfaceCount[] = [
    { count: `${CICD_PLATFORM_COUNT}`, label: 'CI/CD platforms', description: 'GitHub Actions to Tekton, with SARIF out and one exit code.', to: '/integrations', docs: DOCS.ciCd },
    { count: `${CLI_AGENT_SURFACE.hosts}`, label: 'Coding agent add-ons', description: 'A dependency guard at the tool call, plus skills and MCP.', to: '/agents', docs: PIX_SURFACE.docs },
    { count: `${EDITOR_SURFACE.editors}`, label: 'Editors with the VS Code extension', description: 'Findings on the line that causes them, scanned locally.', to: '/features/vscode-plugin', docs: EDITOR_SURFACE.docs },
    { count: `${BROWSER_ID_SCHEME_COUNT}`, label: 'Identifier schemes in the browser', description: 'Every CVE on any advisory page, sorted KEV first.', to: '/features/browser-plugin', docs: DOCS.browserExtension },
    { ...HOME_SURFACE_AGENTS, docs: DOCS.softwareFactory },
]

interface AudienceValue {
    tag: string
    title: string
    description: string
}

const audienceValues: AudienceValue[] = [
    {
        tag: 'CISO and leadership',
        title: 'Exec-ready clarity',
        description: 'Give CISOs and leadership a live read on AppSec posture without waiting for a slide deck.',
    },
    {
        tag: 'AppSec and engineering',
        title: 'Stop re-checking the advisory',
        description: 'Most triage time is spent verifying whether the record is even correct: the affected range, the fix version, whether a patch exists at all. Vulnesis settles that before the ticket opens.',
    },
    {
        tag: 'GRC and audit',
        title: 'Live GRC visibility',
        description: 'Compliance status is tracked while the work happens. Audit season stops being an archaeology exercise.',
    },
]

// The ten exec-ready reports (the ComplianceFramework set). Each links to its
// live report page; the section CTA links to the Reports feature page.
interface ExecReport {
    title: string
    standard: string
    route: string
}

const execReports: ExecReport[] = [
    { title: 'EU AI Act', standard: 'Regulation (EU) 2024/1689', route: '/resolve/eu-ai-act' },
    { title: 'EU Cyber Resilience Act', standard: 'Regulation (EU) 2024/2847', route: '/resolve/eu-cra' },
    { title: 'NIST AI RMF', standard: 'NIST AI RMF 1.0', route: '/resolve/nist-ai-rmf' },
    { title: 'ISO 27001', standard: 'ISO/IEC 27001:2022 (SoA)', route: '/resolve/iso-27001' },
    { title: 'ISO/IEC 42001', standard: 'ISO/IEC 42001:2023', route: '/resolve/iso-42001' },
    { title: 'OWASP DSOMM', standard: 'DevSecOps Maturity Model', route: '/resolve/owasp-dsomm' },
    { title: 'OWASP Top 10', standard: 'OWASP Top 10:2025', route: '/resolve/owasp-top-10' },
    { title: 'Scan Coverage', standard: 'Vulnesis Scan Coverage', route: '/resolve/coverage' },
    { title: 'PCI DSS', standard: 'PCI DSS v4.0.1 (ROC)', route: '/resolve/pci-dss' },
    { title: 'Exposure & Remediation', standard: 'CTEM-aligned', route: '/resolve/exposure' },
]

// The four sentences, each pointing at the band on this page that answers it.
interface WhyNowQuote {
    tag: string
    text: string
    anchor: string
    arrow: string
}

const whyNowQuotes: WhyNowQuote[] = [
    { tag: '01 · unified visibility', text: 'We can\'t keep pace with vulnerabilities across multiple tools and environments.', anchor: '#categories', arrow: '↑' },
    { tag: '02 · contextual prioritisation', text: 'Every tool has its own priority scores, but none account for our business context.', anchor: '#categories', arrow: '↑' },
    { tag: '03 · manual effort', text: 'We spend more time wrangling data than actually fixing issues.', anchor: '#monitoring', arrow: '↑' },
    { tag: '04 · reporting', text: 'Leadership needs clear metrics, but our data is scattered across systems.', anchor: '#reports', arrow: '↑' },
]

// The core of the platform: a checkpoint on every way in and out. `proof` is the answer the
// caller gets when it is refused, or what is left of a value that was held back.
interface Gate extends TitledText {
    key: string
    line: string
    proof: string
    route: string
    docs: string
    priced: boolean
}

const gates: Gate[] = [
    {
        key: 'package_firewall',
        title: 'Package Firewall',
        line: 'Prevention, not another finding',
        description: `A scanner tells you the malicious package is installed. Package Firewall means it never was, across ${firewallEcosystemCount} registries and the pkg.go.dev API. That API and AUR are free on every plan; every other registry is an add-on.`,
        proof: 'npm error 428 Precondition Required',
        route: '/features/package-firewall',
        docs: DOCS.packageFirewall,
        priced: true,
    },
    {
        key: 'ai_firewall',
        title: 'AI Firewall',
        line: 'One gateway for every model you call',
        description: `Your apps and agents carry one Vulnesis key, and your provider keys stay in the vault. The gateway and the vault are free on every plan, across ${AI_FIREWALL_PROVIDERS} providers. Policy comes with Pro, and guardrails with Business.`,
        proof: '403 policy_violation: Private key material',
        route: '/features/ai-firewall',
        docs: DOCS.aiFirewall,
        priced: true,
    },
    {
        key: 'access_broker',
        title: 'Access Broker',
        line: 'One check in front of the apps you run',
        description: 'People, scripts and services connect to one name. Access Broker finds out who is calling, checks each request, then adds the app\'s secret from the vault. Whoever is refused can ask an owner for access.',
        proof: '403 Access denied. Reference 25c3b149…',
        route: '/features/access-broker',
        docs: DOCS.accessBroker,
        // On when the pricing page lists it.
        priced: false,
    },
]

interface AgentGate extends TitledText {
    key: string
    product: string
    proof: string
    docs: string
}

const agentGates: AgentGate[] = [
    { key: 'sealed_context', product: 'Belai + AI Firewall', title: 'Context that cannot be forged', description: 'Belai seals its context blocks with a signed nonce and a hash. AI Firewall strips a block that fails the check, so text in a file cannot pose as the harness.', proof: 'forged block → stripped', docs: DOCS.aiFirewallNonces },
    { key: 'vault_secrets', product: 'Belai in Keleustes Sandbox', title: 'Secrets the agent never sees', description: 'The vault gives a secret to the command that needs it, not to the agent. If the value shows up in the output, the model reads only its name.', proof: '$DB_PASSWORD → [vault:DB_PASSWORD]', docs: DOCS.pixSandboxes },
    { key: 'sandbox_egress', product: 'Keleustes Sandbox', title: 'Every way out is decided', description: 'The machine starts with the internet off. Each web request is decided by hostname: log it while you learn, then refuse what you did not allow.', proof: 'metrics.sdk-vendor.io → refused', docs: DOCS.sandboxEgress },
    { key: 'onprem_sandbox', product: 'Vulnesis On-Prem', title: 'Untrusted code, sealed off', description: 'The optional sandbox in your own cluster holds no credentials and cannot reach your database. Its one way out is a proxy with your list of hosts.', proof: 'unlisted host → refused before DNS', docs: DOCS.onpremSandbox },
]

// One request on its way through Access Broker.
const brokerChecks = [
    { label: 'Address', value: 'On no deny list' },
    { label: 'Caller', value: 'Jo, signed in with OpenID Connect' },
    { label: 'Authorisation', value: 'wiki-readers allows it' },
]

const brokerPoints: TitledText[] = [
    { title: 'Sign in the way you already do', description: 'OpenID Connect, SAML, Tailscale or an SSH key. People and programs both get a name.' },
    { title: 'Refused? Ask on the same page', description: 'An owner sees the request and every check behind it, then approves for a time or for good.' },
    { title: 'Each decision is in the log', description: 'Who asked, what was checked, which authorisation decided and which secret was attached. Never the secret itself.' },
]

// Malscan, part by part. `route` is a page of this site, `docs` a page of the docs.
interface MalscanPart extends TitledText {
    route?: string
    docs?: string
}

const malscanParts: MalscanPart[] = [
    { title: 'Scan what is installed', description: 'On a laptop or in CI, over the install directories of eleven ecosystems. No sign-in needed.', docs: DOCS.malwareQuickstart },
    { title: 'Submit a file', description: 'An attachment, a vendor\'s install script, or a package you have not installed yet.', docs: DOCS.malwareSubmitFile },
    { title: 'Deeper analysis', description: 'An add-on that runs a submitted file away from your systems and lists what it did.', route: '/pricing' },
    { title: 'Verdicts', description: 'Confirm a detection or mark it a false positive, and see how far your decision reaches.', docs: DOCS.malwareVerdicts },
    { title: 'Hunt', description: 'Look for one package, checksum, address or actor everywhere there is data for you.', route: '/features/malscan' },
    { title: 'Exposed and removals', description: 'Which repositories and hosts still hold it, and what a later scan shows as gone.', route: '/features/malscan' },
]

interface SocCapability extends TitledText {
    route: string
}

const socCapabilities: SocCapability[] = [
    { title: 'No-patch detection rules', description: 'YARA plus Suricata/Snort rules for vulnerable software that cannot be patched today.', route: '/features/countermeasures' },
    { title: 'Exploit payload validation', description: 'Verify IDS, IPS, WAF, EDR and detection-control effectiveness with mapped payloads.', route: '/resolve/exploit-database' },
    { title: 'End-of-life visibility', description: 'Unsupported runtimes and software surfaced as their own queue.', route: '/resolve/eol-software' },
]

const onpremFacts: TitledText[] = [
    { title: 'Two ways to install', description: 'Fork our single-host reference deployment, or run the images with your own tooling.' },
    { title: 'Included in Enterprise', description: 'The Self-hosted licence comes with Enterprise. On another plan, ask for a quote.' },
    { title: 'What stays hosted', description: 'The Resolve web app, Software Factory and Guardian are not part of On-Prem.' },
]

const onpremOptions: TitledText[] = [
    { title: 'Package Firewall', description: 'Optional. Managed by command or policy file.' },
    { title: 'AI Firewall', description: 'Optional. Managed by command or policy file.' },
    { title: 'Sandbox', description: 'Optional. Untrusted code runs in a pod of its own.' },
    { title: 'Your own AI endpoints', description: 'Optional. AI features stay off without them.' },
]

const enterprisePillars: TitledText[] = [
    { title: 'Asset-first design', description: 'Every vulnerability arrives already tied to an asset, an owner and its business context.' },
    { title: 'The scan does not end with the pipeline', description: 'Shipped SBOMs are re-scored daily, so you hear the day an old package turns exploitable.' },
    { title: 'Edge architecture', description: 'Runs on Cloudflare\'s edge network, with data residency and latency handled before you ask.' },
]

// One screenshot per destination page, a teaser for the full tour on /platform.
interface PlatformShot {
    title: string
    to: string
    image: string
    alt: string
}

const platformShots: PlatformShot[] = [
    { title: 'Detection rulesets', to: '/features/virtual-patching', image: shot('virtual-patching-spot-v2-light.webp'), alt: 'Virtual Patching rules with one open' },
    { title: 'Remediation campaigns', to: '/features/campaigns', image: shot('campaign-detail-spot-v2-light.webp'), alt: 'A remediation campaign with verified closures' },
    { title: 'AI bill of materials', to: '/features/ai-bom', image: shot('ai-inventory-detail-spot-v2-light.webp'), alt: 'AI inventory snapshot for one repository' },
    { title: 'Cryptography BOM', to: '/features/cbom', image: shot('crypto-inventory-detail-spot-v2-light.webp'), alt: 'Cryptography inventory with post-quantum readiness' },
    { title: 'Release jails', to: '/features/jails', image: shot('jail-spot-v2-light.webp'), alt: 'Release jail policy settings' },
    { title: 'Threat modelling', to: '/features/threat-model', image: shot('threat-model-path-spot-light.webp'), alt: 'Threat model with attack paths' },
    { title: 'Transparency exchange', to: '/features/transparency-exchange', image: shot('tea-insights-spot-v3-light.webp'), alt: 'TEA Explorer insights' },
    { title: 'Exposure reporting', to: '/features/reports', image: shot('exposure-report-screenshot.png'), alt: 'Exposure and remediation performance report' },
]

interface OssChip {
    label: string
    tone: 'mint' | 'sand' | 'green' | 'plain'
}

const ossChips: OssChip[] = [
    { label: 'CLI · AGPL-3.0', tone: 'mint' },
    { label: 'Belai · Apache-2.0', tone: 'sand' },
    { label: 'Strix skills · Apache-2.0', tone: 'sand' },
    { label: 'SSVC SDKs · MIT', tone: 'green' },
    { label: 'IETF CRIT draft', tone: 'plain' },
]

interface Faq {
    question: string
    answer: string

    /** A trailing "Browse them at <link>." sentence, rendered as a router link. */
    link?: { to: string; lead: string }
}

const faqs: Faq[] = [
    {
        question: 'Which Vulnesis product is right for me?',
        answer: HOME_FAQ_PRODUCT,
    },
    {
        question: HOME_FAQ_SF.question,
        answer: HOME_FAQ_SF.answer,
    },
    {
        question: 'Who\'s the team behind it?',
        answer: 'Vulnesis was founded by Christopher Langton (CISO/CTO) and Sean Marshall (CEO). Chris has spent 20+ years in enterprise security and holds a NSW Government Innovation Award. Sean is an exited founder who has been building products for just as long. Before starting Vulnesis, they built internal versions of it for 4 enterprise companies and government organisations.',
    },
    {
        question: 'How is Vulnesis different from other AppSec platforms?',
        answer: homeFaqDifferent(documentedToolCount),
        link: { to: '/integrations', lead: 'Browse them at' },
    },
    {
        question: 'How long does it take to set up?',
        answer: HOME_FAQ_SETUP,
    },
]

// Lifecycle hooks
const handleHashChange = (): void => {
    if (window.location.hash === '#demo') {
        showDemoDialog.value = true
        ga4.trackInteraction('demo_dialog_opened', 'engagement', 'url_hash')
    }
}

watch(() => route.hash, newHash => {
    if (newHash === '#demo') {
        showDemoDialog.value = true
    }
}, { immediate: true })

// Scroll reveal with IntersectionObserver
let revealObserver: IntersectionObserver | null = null

const observeReveal = (): void => {
    revealObserver = new IntersectionObserver(entries => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('revealed')
                revealObserver?.unobserve(entry.target)
            }
        })
    }, { threshold: 0.1, rootMargin: '0px 0px -50px 0px' })

    document.querySelectorAll('.reveal-on-scroll').forEach(el => revealObserver?.observe(el))
}

onMounted(() => {
    handleHashChange()
    window.addEventListener('hashchange', handleHashChange)

    nextTick(() => observeReveal())

    // Hero pipeline cycling - never start under reduced motion; first paint
    // stays the deterministic tick-0 slice for SSR/hydration parity.
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        heroTimer.value = setInterval(() => { heroTick.value++ }, 2200)
    }
})

onUnmounted(() => {
    window.removeEventListener('hashchange', handleHashChange)
    revealObserver?.disconnect()
    if (heroTimer.value) clearInterval(heroTimer.value)
})
</script>

<template>
    <div class="homepage">
        <NavigationHeader />

        <!-- 1. Hero - Full-bleed dark cinematic -->
        <section id="hero" class="hero-section">
            <div class="hero-gradient-mesh"></div>
            <VContainer class="hero-content">
                <VRow align="center">
                    <VCol cols="12" lg="7" class="hero-text-col">
                        <span class="vx-eyebrow vx-eyebrow--mint hero-eyebrow reveal-on-scroll">{{ HOME_HERO.eyebrow }}</span>
                        <h1 class="hero-headline reveal-on-scroll">
                            <span class="text-accent">{{ heroH1.accent }}</span>
                            {{ heroH1.rest }}
                        </h1>
                        <p class="hero-subheadline reveal-on-scroll">
                            {{ HOME_HERO.lines[0] }}
                            {{ HOME_HERO.lines[1] }}
                        </p>
                        <div class="hero-actions">
                            <GetDemoButton class="reveal-on-scroll" location="homepage_hero" />
                            <RouterLink
                                to="/features/community"
                                class="hero-btn hero-btn--sand reveal-on-scroll"
                                @click="trackLink('start_free', 'hero')"
                            >Start free</RouterLink>
                            <RouterLink
                                :to="HOME_HERO.link.to"
                                class="hero-btn hero-btn--mint reveal-on-scroll"
                                @click="trackLink('software_factory', 'hero')"
                            >
                                {{ HOME_HERO.link.text }}
                                <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" /></svg>
                            </RouterLink>
                        </div>
                    </VCol>
                    <VCol cols="12" lg="5" class="hero-visual-col d-none d-lg-block">
                        <!--
                          Pipeline: intel + context converge into Resolve, emitting the right
                          actions. Decorative diagram, aria-hidden; cycling starts on mount.
                        -->
                        <div class="hero-pipeline reveal-on-scroll" aria-hidden="true">
                            <div class="hp-grid">
                                <div class="hp-panel">
                                    <span class="hp-eyebrow">Intel</span>
                                    <div class="hp-chips">
                                        <TransitionGroup name="hp-swap">
                                            <span
                                                v-for="c in intelChips"
                                                :key="c.key"
                                                class="hp-chip"
                                            >
                                                <img v-if="c.kind === 'tool'" :src="`/icons/tools/${c.slug}.svg`" :alt="c.label" loading="lazy">
                                                <VIcon v-else size="20" class="hp-chip-icon">{{ c.icon }}</VIcon>
                                            </span>
                                        </TransitionGroup>
                                    </div>
                                    <span class="hp-caption-slot">
                                        <Transition name="hp-swap" mode="out-in">
                                            <span :key="intelCaption" class="hp-caption">{{ intelCaption }}</span>
                                        </Transition>
                                    </span>
                                </div>

                                <div class="hp-panel">
                                    <span class="hp-eyebrow">Context</span>
                                    <div class="hp-pills">
                                        <TransitionGroup name="hp-swap">
                                            <span
                                                v-for="c in contextChips"
                                                :key="c.label"
                                                class="hp-pill"
                                            >
                                                <VIcon size="14">{{ c.icon }}</VIcon>{{ c.label }}
                                            </span>
                                        </TransitionGroup>
                                    </div>
                                    <span class="hp-caption-slot">
                                        <Transition name="hp-swap" mode="out-in">
                                            <span :key="contextCaption" class="hp-caption">{{ contextCaption }}</span>
                                        </Transition>
                                    </span>
                                </div>
                            </div>

                            <div class="hp-funnel">
                                <svg
                                    class="hp-funnel-svg"
                                    viewBox="0 0 320 96"
                                    preserveAspectRatio="none"
                                >
                                    <path d="M28 2 L160 94" />
                                    <path d="M76 2 L160 94" />
                                    <path d="M124 2 L160 94" />
                                    <path d="M196 2 L160 94" />
                                    <path d="M244 2 L160 94" />
                                    <path d="M292 2 L160 94" />
                                </svg>
                                <span class="hp-core">
                                    <span class="hp-core-ring"></span>
                                    <span class="hp-core-logo"></span>
                                </span>
                            </div>

                            <div class="hp-output">
                                <span class="hp-eyebrow hp-eyebrow--out">The right actions</span>
                                <TransitionGroup name="hp-row" tag="div" class="hp-rows">
                                    <div
                                        v-for="a in actionRows"
                                        :key="a.subject"
                                        class="hp-action"
                                        :class="`hp-action--${a.accent}`"
                                    >
                                        <span class="hp-tier">{{ a.tier }}</span>
                                        <span class="hp-action-body">
                                            <span class="hp-action-subject">{{ a.subject }}</span>
                                            <span class="hp-action-label">{{ a.label }}</span>
                                        </span>
                                    </div>
                                </TransitionGroup>
                            </div>
                        </div>
                    </VCol>
                </VRow>
            </VContainer>
        </section>

        <!--
          2. Software Factory: the loop from findings to verified pull requests. The picture is the
          same SVG the feature page opens with; the copy is in @shared/home-software-factory.
        -->
        <section :id="HOME_SF.id" class="hm-section hm-section--sand">
            <div class="hm-sf">
                <div class="hm-sf__main">
                    <div class="hm-sf__intro">
                        <span class="hm-ey hm-ey--strong reveal-on-scroll">{{ HOME_SF.eyebrow }}</span>
                        <h2 class="hm-h2 reveal-on-scroll">{{ HOME_SF.h2 }}</h2>
                        <p class="hm-lede reveal-on-scroll">{{ HOME_SF.lede }}</p>
                    </div>
                    <div class="hm-sf-figure reveal-on-scroll">
                        <SfHeroLine />
                        <p class="hm-sf-figure__note">{{ HOME_SF.figureNote }}</p>
                    </div>
                    <ol class="hm-sf-steps reveal-on-scroll">
                        <li v-for="step in HOME_SF_STEPS" :key="step.n">
                            <span class="hm-sf-steps__n">{{ step.n }}</span>
                            <h3 class="hm-sf-steps__title">{{ step.title }}</h3>
                            <p class="hm-sf-steps__body">{{ step.body }}</p>
                        </li>
                    </ol>
                    <div class="hm-actions reveal-on-scroll">
                        <RouterLink :to="HOME_SF.start.free.to" class="hm-btn hm-btn--ink" data-test="sf-start-free" @click="trackLink('start_free', 'software_factory')">{{ HOME_SF.start.free.text }}</RouterLink>
                        <RouterLink :to="HOME_SF.start.sandbox.to" class="hm-lk" @click="trackLink('pix_sandbox', 'software_factory')">{{ HOME_SF.start.sandbox.text }}</RouterLink>
                        <RouterLink :to="HOME_SF.start.demo.to" class="hm-lk" @click="trackLink('demo', 'software_factory')">{{ HOME_SF.start.demo.text }}</RouterLink>
                        <RouterLink :to="HOME_SF.links[0].to" class="hm-lk" @click="trackLink('software_factory', 'software_factory')">{{ HOME_SF.links[0].text }}</RouterLink>
                        <RouterLink :to="HOME_SF.links[1].to" class="hm-lk" @click="trackLink('sf_announcement', 'software_factory')">{{ HOME_SF.links[1].text }}</RouterLink>
                    </div>
                    <p class="hm-sf-start reveal-on-scroll">{{ HOME_SF.start.note }}</p>
                </div>
                <!-- The phones flank the line on a wide screen and sit side by side under it below 1200px. -->
                <figure
                    v-for="(phone, i) in HOME_SF.phones"
                    :key="phone.stem"
                    class="hm-sf__phone reveal-on-scroll"
                    :class="i === 0 ? 'hm-sf__phone--left' : 'hm-sf__phone--right'"
                >
                    <SfShots :stems="[phone.stem]" @shown="onPhoneShown" />
                    <figcaption v-if="phonesShown.includes(phone.stem)" class="hm-sf__caption">
                        <strong>{{ phone.lead }}</strong> {{ phone.caption }}
                    </figcaption>
                </figure>
            </div>
        </section>

        <!--
          3. Safe Harbour: avoidance before patching. A hardened base and clean pinned versions, with
          the copy in @shared/safe-harbour-marketing and one workspace capture.
        -->
        <section :id="HOME_SH.id" class="hm-section">
            <div class="hm-wrap hm-split">
                <div class="hm-split__text">
                    <span class="hm-ey hm-ey--strong reveal-on-scroll">{{ HOME_SH.eyebrow }}</span>
                    <h2 class="hm-h2 reveal-on-scroll">{{ HOME_SH.h2 }}</h2>
                    <p class="hm-lede reveal-on-scroll">{{ HOME_SH.lede }}</p>
                    <ol class="hm-numbered reveal-on-scroll">
                        <li v-for="step in HOME_SH_STEPS" :key="step.n">
                            <span class="hm-numbered__n">{{ step.n }}</span>
                            <span><strong>{{ step.title }}.</strong> {{ step.body }}</span>
                        </li>
                    </ol>
                    <p class="hm-sh-pix reveal-on-scroll">
                        <VIcon icon="mdi-robot-outline" size="18" class="hm-sh-pix__icon" />
                        <span>{{ HOME_SH.pix }}</span>
                    </p>
                    <div class="hm-actions reveal-on-scroll">
                        <RouterLink :to="HOME_SH.links[0].to" class="hm-btn hm-btn--ink" @click="trackLink('safe_patching', 'safe_harbour')">{{ HOME_SH.links[0].text }}</RouterLink>
                        <RouterLink :to="HOME_SH.links[1].to" class="hm-lk" @click="trackLink('vulnerability_reduction', 'safe_harbour')">{{ HOME_SH.links[1].text }}</RouterLink>
                        <button type="button" class="hm-lk hm-lk--button" @click="navigateToDemo">Request a demo</button>
                    </div>
                </div>
                <div class="hm-split__media hm-split__media--wide hm-badge-anchor reveal-on-scroll">
                    <ShShot :stem="HOME_SH.shot" theme="light" />
                    <div class="hm-float-badge">
                        <span class="hm-ey hm-ey--mint hm-ey--sm">{{ HOME_SH.badge.label }}</span>
                        <span class="hm-float-badge__version">{{ HOME_SH.badge.value }}</span>
                        <span class="hm-float-badge__note">{{ HOME_SH.badge.note }}</span>
                    </div>
                </div>
            </div>
        </section>

        <!-- 3. Both firewalls, and the free Package Firewall, in one band -->
        <section id="firewalls" class="hm-section hm-section--flush-top">
            <div class="hm-wrap">
                <div class="hm-fw-panel reveal-on-scroll">
                    <div class="hm-fw-panel__head">
                        <span class="hm-ey hm-ey--mint">Package Firewall · AI Firewall · Access Broker</span>
                        <h2 class="hm-h2 hm-h2--on-dark">Governed before it ever gets through</h2>
                        <p class="hm-lede hm-lede--on-dark">
                            Every package, prompt and request passes one Vulnesis checkpoint. It checks first, adds the
                            secret itself, and refuses there and then, not in a report written afterwards.
                        </p>
                    </div>
                    <HomeFirewallDiagram />
                    <div class="hm-g3 hm-gates">
                        <div v-for="g in gates" :key="g.title" class="hm-gate">
                            <h3 class="hm-h3 hm-h3--lg hm-h3--on-dark">{{ g.title }}</h3>
                            <p class="hm-gate__line">{{ g.line }}</p>
                            <p class="hm-body hm-body--on-dark">{{ g.description }}</p>
                            <code class="hm-gate__proof">{{ g.proof }}</code>
                            <div class="hm-gate__links">
                                <RouterLink :to="g.route" class="hm-lk hm-lk--mint" @click="trackLink(g.key, 'firewalls')">Explore {{ g.title }}</RouterLink>
                                <RouterLink v-if="g.priced" to="/pricing" class="hm-lk hm-lk--mint" @click="trackLink('pricing', 'firewalls')">Pricing</RouterLink>
                                <a :href="g.docs" target="_blank" rel="noopener noreferrer" class="hm-lk hm-lk--mint" :aria-label="`${g.title} docs`" @click="trackLink(`docs_${g.key}`, 'firewalls')">Docs</a>
                            </div>
                        </div>
                    </div>
                    <div class="hm-agents">
                        <h3 class="hm-h3 hm-h3--on-dark">The same rule around every agent</h3>
                        <p class="hm-body hm-body--on-dark">An agent works with what it is given. So decide what reaches it, and what leaves.</p>
                        <div class="hm-g4 hm-agents__grid">
                            <a
                                v-for="g in agentGates"
                                :key="g.title"
                                :href="g.docs"
                                target="_blank"
                                rel="noopener noreferrer"
                                class="hm-agents__item"
                                @click="trackLink(g.key, 'firewalls')"
                            >
                                <span class="hm-agents__product">{{ g.product }}</span>
                                <span class="hm-item-title hm-item-title--on-dark">{{ g.title }}</span>
                                <span class="hm-item-desc hm-item-desc--on-dark">{{ g.description }}</span>
                                <code class="hm-gate__proof">{{ g.proof }}</code>
                            </a>
                        </div>
                    </div>
                </div>
            </div>
        </section>

        <!-- Access Broker -->
        <section id="access-broker" class="hm-section hm-section--flush-top">
            <div class="hm-wrap">
                <span class="hm-ey hm-ey--strong reveal-on-scroll">Access Broker</span>
                <h2 class="hm-h2 hm-h2--broker reveal-on-scroll">Let callers in without giving them the secret</h2>
                <p class="hm-lede reveal-on-scroll">
                    Put Access Broker in front of a web app or an API. It finds out who is calling, checks that they may
                    make this request, and attaches the app's secret on the way through. There is nothing to install on
                    the client.
                </p>
                <div class="hm-actions reveal-on-scroll">
                    <RouterLink to="/features/access-broker" class="hm-btn hm-btn--ink" @click="trackLink('access_broker', 'access_broker')">Explore Access Broker</RouterLink>
                    <a :href="DOCS.accessBroker" target="_blank" rel="noopener noreferrer" class="hm-lk" aria-label="Access Broker docs" @click="trackLink('docs_access_broker', 'access_broker')">Docs</a>
                </div>
                <div class="hm-flow reveal-on-scroll" role="group" aria-label="One request through Access Broker">
                    <div class="hm-flow__box">
                        <h3 class="hm-item-title">The caller sends</h3>
                        <code class="hm-flow__code">GET wiki-acme.vulnesis.com/pages/1</code>
                        <span class="hm-item-desc">Without the app's secret</span>
                    </div>
                    <svg class="hm-flow__arrow" viewBox="0 0 28 20" aria-hidden="true"><path d="M1 10H26M18 3l8 7-8 7" /></svg>
                    <div class="hm-flow__box hm-flow__box--ink">
                        <h3 class="hm-item-title hm-flow__title">Access Broker checks</h3>
                        <dl class="hm-flow__checks">
                            <div v-for="c in brokerChecks" :key="c.label">
                                <dt>{{ c.label }}</dt>
                                <dd>{{ c.value }}</dd>
                            </div>
                        </dl>
                    </div>
                    <svg class="hm-flow__arrow" viewBox="0 0 28 20" aria-hidden="true"><path d="M1 10H26M18 3l8 7-8 7" /></svg>
                    <div class="hm-flow__box">
                        <h3 class="hm-item-title">Your app gets</h3>
                        <code class="hm-flow__code">GET wiki.example.com/pages/1</code>
                        <code class="hm-flow__code hm-flow__code--added">Authorization: Bearer ••••••••</code>
                        <span class="hm-item-desc">Attached from your secrets vault</span>
                    </div>
                </div>
                <div class="hm-split hm-broker">
                    <div class="hm-frame hm-broker__shot reveal-on-scroll">
                        <div class="hm-frame__bar" aria-hidden="true"><i /><i /><i /><span class="hm-frame__url">access-broker.vulnes.is</span></div>
                        <img v-zoom-image :src="accessBrokerScreenshot" alt="My apps in Access Broker: five apps that are ready to open, a connection check, and three more apps the person can ask for" loading="lazy" width="2400" height="1692">
                    </div>
                    <div class="hm-broker__points reveal-on-scroll">
                        <div v-for="p in brokerPoints" :key="p.title" class="hm-ruled">
                            <h3 class="hm-item-title">{{ p.title }}</h3>
                            <p class="hm-item-desc">{{ p.description }}</p>
                        </div>
                    </div>
                </div>
            </div>
        </section>

        <!-- 4. The AppSec category set Resolve spans (SEO + clarity, parity with SSR) -->
        <section id="categories" class="hm-section hm-section--short-top">
            <div class="hm-wrap">
                <div class="hm-split hm-split--top hm-split--wide-gap">
                    <div class="hm-categories__intro">
                        <span class="hm-ey hm-ey--strong reveal-on-scroll">One platform, every AppSec category</span>
                        <h2 class="hm-h2 reveal-on-scroll">Retire the point tools and their dashboards</h2>
                        <p class="hm-lede reveal-on-scroll">
                            The Resolve Platform is an Application Security Posture Management (ASPM) platform that also
                            delivers Unified Vulnerability Management (UVM), Application Security Orchestration and
                            Correlation (ASOC), Continuous Threat Exposure Management (CTEM) and Risk-Based Vulnerability
                            Management (RBVM) in one place, on top of the DevSecOps scanning (SCA, SAST, secrets, IaC and
                            container) you already run.
                        </p>
                    </div>
                    <dl class="hm-categories reveal-on-scroll">
                        <div
                            v-for="cat in appSecCategories"
                            :key="cat.abbr"
                            class="hm-categories__row"
                        >
                            <dt class="hm-categories__abbr" :class="{ 'hm-categories__abbr--accent': cat.abbr === 'RBVM' }">{{ cat.abbr }}</dt>
                            <dd class="hm-categories__body">
                                <h3 class="hm-categories__full">{{ cat.full }}</h3>
                                <p class="hm-categories__desc">{{ cat.description }}</p>
                                <RouterLink
                                    v-if="cat.abbr === 'RBVM'"
                                    to="/features/risk-prioritization"
                                    class="hm-lk"
                                    @click="trackLink('risk_prioritization', 'categories')"
                                >How risk prioritization works</RouterLink>
                            </dd>
                        </div>
                    </dl>
                </div>
                <div class="hm-split hm-categories__proof">
                    <div class="hm-frame hm-categories__shot reveal-on-scroll">
                        <div class="hm-frame__bar" aria-hidden="true"><i /><i /><i /><span class="hm-frame__url">resolve.vulnes.is/settings/risk-prioritization</span></div>
                        <img v-zoom-image :src="riskStrategyScreenshot" alt="The Risk Prioritization page: the same findings ranked by vendor CVSS, by EPSS and by the organisation's own Exploit driven strategy, with lines joining each finding across the columns" loading="lazy" width="2400" height="1688">
                    </div>
                    <p class="hm-pullquote reveal-on-scroll">Drag a rule above another and every open finding re-tiers against it, in the order your organisation decides.</p>
                </div>
            </div>
        </section>

        <!-- 5. Live monitoring: the four steps as a rail -->
        <section id="monitoring" class="hm-section hm-section--ink">
            <div class="hm-wrap">
                <span class="hm-ey hm-ey--mint reveal-on-scroll">Resolve Platform</span>
                <h2 class="hm-h2 hm-h2--on-dark hm-h2--narrow reveal-on-scroll">Your existing stack, turned into a live monitoring system</h2>
                <div class="hm-rail reveal-on-scroll">
                    <div class="hm-rail__line" aria-hidden="true" />
                    <ol class="hm-rail__steps">
                        <li
                            v-for="(step, i) in monitoringSteps"
                            :key="step.step"
                            class="hm-rail__step"
                        >
                            <span class="hm-rail__dot" :class="{ 'hm-rail__dot--first': i === 0 }" aria-hidden="true">{{ step.step }}</span>
                            <span class="hm-ey hm-ey--mint hm-rail__title">{{ step.title }}</span>
                            <h3 class="hm-rail__headline">{{ step.headline }}</h3>
                            <p class="hm-rail__desc">{{ step.description }}</p>
                            <RouterLink
                                v-if="step.link"
                                :to="step.link.to"
                                class="hm-lk hm-lk--mint"
                                @click="trackLink('software_factory', 'monitoring')"
                            >{{ step.link.text }}</RouterLink>
                            <a
                                v-if="i === monitoringSteps.length - 1"
                                href="#reports"
                                class="hm-lk hm-lk--mint"
                                @click="trackLink('reports_anchor', 'monitoring')"
                            >See the ten reports it produces</a>
                        </li>
                    </ol>
                </div>
            </div>
        </section>

        <!-- 7. The agent fleet and Strix Call; the detail lives on /features/software-factory and /features/ai -->
        <section id="ai" class="hm-section">
            <div class="hm-wrap">
                <div class="hm-split hm-split--top">
                    <div class="hm-split__text">
                        <span class="hm-ey hm-ey--strong reveal-on-scroll">{{ HOME_AI.eyebrow }}</span>
                        <h2 class="hm-h2 reveal-on-scroll">{{ HOME_AI.h2 }}</h2>
                        <p class="hm-lede reveal-on-scroll">{{ HOME_AI.lede }}</p>
                        <div class="hm-g2 hm-pix-features reveal-on-scroll">
                            <div v-for="feat in aiFleetItems" :key="feat.title">
                                <h3 class="hm-item-title">{{ feat.title }}</h3>
                                <p class="hm-item-desc">{{ feat.description }}</p>
                            </div>
                        </div>
                        <RouterLink :to="HOME_AI.link.to" class="hm-lk hm-lk--spaced reveal-on-scroll" @click="trackLink('ai_triage', 'ai')">{{ HOME_AI.link.text }}</RouterLink>
                        <a :href="HOME_AI.belai.href" target="_blank" rel="noopener noreferrer" class="hm-lk hm-lk--spaced reveal-on-scroll" @click="trackLink('belai', 'ai')">{{ HOME_AI.belai.text }}</a>
                    </div>
                    <div class="hm-split__media hm-split__media--wide reveal-on-scroll">
                        <SfShots :stems="HOME_AI.stems" />
                    </div>
                </div>
                <div class="hm-split hm-split--top hm-call reveal-on-scroll">
                    <div class="hm-split__text">
                        <span class="hm-ey hm-ey--strong">{{ HOME_CALL.eyebrow }}</span>
                        <h3 class="hm-h2 hm-h2--sm">{{ HOME_CALL.h3 }}</h3>
                        <p class="hm-lede">{{ HOME_CALL.lede }}</p>
                        <ul class="hm-call__items">
                            <li v-for="item in HOME_CALL.items" :key="item.title">
                                <h4 class="hm-item-title">{{ item.title }}</h4>
                                <p class="hm-item-desc">{{ item.body }}</p>
                            </li>
                        </ul>
                        <RouterLink :to="HOME_CALL.link.to" class="hm-lk hm-lk--spaced" @click="trackLink('call_detail', 'ai')">{{ HOME_CALL.link.text }}</RouterLink>
                        <RouterLink :to="HOME_CALL.article.to" class="hm-lk hm-lk--spaced" @click="trackLink('call_article', 'ai')">{{ HOME_CALL.article.text }}</RouterLink>
                    </div>
                    <div class="hm-call__media">
                        <SfShots :stems="HOME_CALL.stems" />
                    </div>
                </div>
                <div class="hm-g4 hm-ai-cards reveal-on-scroll">
                    <template v-for="card in aiCards" :key="card.title">
                        <a
                            v-if="card.external"
                            :href="card.to"
                            target="_blank"
                            rel="noopener noreferrer"
                            class="hm-card"
                            :class="{ 'hm-card--dark': card.dark }"
                            @click="trackLink(card.eyebrow, 'ai_cards')"
                        >
                            <span class="hm-ey hm-ey--sm hm-card__ey">{{ card.eyebrow }}</span>
                            <span class="hm-card__title">{{ card.title }}</span>
                            <span class="hm-card__desc">{{ card.description }}</span>
                        </a>
                        <RouterLink
                            v-else
                            :to="card.to"
                            class="hm-card"
                            :class="{ 'hm-card--dark': card.dark }"
                            @click="trackLink(card.eyebrow, 'ai_cards')"
                        >
                            <span class="hm-ey hm-ey--sm hm-card__ey">{{ card.eyebrow }}</span>
                            <span class="hm-card__title">{{ card.title }}</span>
                            <span class="hm-card__desc">{{ card.description }}</span>
                        </RouterLink>
                    </template>
                </div>
            </div>
        </section>

        <!-- 7. Where your teams already work -->
        <section id="surfaces" class="hm-section hm-section--flush-top">
            <div class="hm-wrap">
                <div class="hm-sand-panel reveal-on-scroll">
                    <div class="hm-split hm-split--bottom">
                        <div class="hm-split__text">
                            <span class="hm-ey hm-ey--ink">Where your teams already work</span>
                            <h2 class="hm-h2 hm-h2--sm">Pipelines, agents, editors, browsers and the phone.</h2>
                        </div>
                        <div class="hm-install">
                            <code class="hm-install__cmd">$ vulnesis agent install</code>
                            <span class="hm-install__hint">Detects the agents you have and wires each one.</span>
                        </div>
                    </div>
                    <div class="hm-g4 hm-surfaces hm-surfaces--5">
                        <div
                            v-for="s in surfaceCounts"
                            :key="s.label"
                            class="hm-surface"
                        >
                            <RouterLink
                                :to="s.to"
                                class="hm-card hm-card--cream"
                                @click="trackLink(s.label, 'surfaces')"
                            >
                                <span class="hm-stat">{{ s.count }}</span>
                                <span class="hm-card__title">{{ s.label }}</span>
                                <span class="hm-card__desc">{{ s.description }}</span>
                            </RouterLink>
                            <a
                                :href="s.docs"
                                target="_blank"
                                rel="noopener noreferrer"
                                class="hm-lk hm-surface__docs"
                                @click="trackLink(`docs:${s.label}`, 'surfaces')"
                            >Docs</a>
                        </div>
                    </div>
                </div>
            </div>
        </section>

        <!-- 8. For every team -->
        <section id="audience" class="hm-section hm-section--flush-top">
            <div class="hm-wrap">
                <span class="hm-ey hm-ey--strong reveal-on-scroll">Resolve Platform · For every team</span>
                <div class="hm-audience reveal-on-scroll">
                    <div
                        v-for="value in audienceValues"
                        :key="value.title"
                        class="hm-audience__col"
                    >
                        <span class="hm-pill hm-pill--ink">{{ value.tag }}</span>
                        <h3 class="hm-h3">{{ value.title }}</h3>
                        <p class="hm-body">{{ value.description }}</p>
                    </div>
                </div>
            </div>
        </section>

        <!-- 9. Exec-ready reports, the ten ComplianceFramework reports -->
        <section id="reports" class="hm-section hm-section--sand">
            <div class="hm-wrap">
                <div class="hm-split hm-split--top">
                    <div class="hm-split__text">
                        <span class="hm-ey hm-ey--strong reveal-on-scroll">Exec-ready reports</span>
                        <h2 class="hm-h2 reveal-on-scroll">Ten reports, produced from the daily work</h2>
                        <p class="hm-body hm-body--lead reveal-on-scroll">
                            Nothing here is filled in by hand. Each report is assembled from findings, SBOMs, firewall
                            telemetry and the triage decisions your team already recorded, including the VEX statements
                            Vulnesis mints when someone marks a finding not affected. Period-scoped, org-wide or per
                            repository, exportable as PDF, OSCAL and evidence bundles.
                        </p>
                        <div class="hm-actions reveal-on-scroll">
                            <RouterLink to="/features/reports" class="hm-btn hm-btn--ink" @click="trackLink('reports_feature', 'reports')">Explore reporting</RouterLink>
                            <RouterLink to="/articles/announcing-reports" class="hm-lk" @click="trackLink('reports_article', 'reports')">Read the announcement</RouterLink>
                            <a :href="DOCS.compliance" target="_blank" rel="noopener noreferrer" class="hm-lk" @click="trackLink('docs', 'reports')">Compliance report docs</a>
                        </div>
                    </div>
                    <div class="hm-frame hm-split__media hm-split__media--wide reveal-on-scroll">
                        <div class="hm-frame__bar" aria-hidden="true"><i /><i /><i /><span class="hm-frame__url">resolve.vulnes.is/reports/eu-cra</span></div>
                        <img v-zoom-image :src="euCraReportScreenshot" alt="The EU Cyber Resilience Act report with a statutory countdown, readiness bars for each annex section and a requirements queue" loading="lazy" width="2400" height="1688">
                    </div>
                </div>
                <div class="hm-reports reveal-on-scroll">
                    <RouterLink
                        v-for="report in execReports"
                        :key="report.title"
                        :to="report.route"
                        class="hm-reports__row"
                        @click="ga4.trackInteraction('report_click', 'navigation', report.title)"
                    >
                        <span class="hm-reports__title">{{ report.title }}</span>
                        <span class="hm-reports__std">{{ report.standard }} →</span>
                    </RouterLink>
                </div>
            </div>
        </section>

        <!-- 10. The four sentences, each answered further up the page -->
        <section id="why-now" class="hm-section hm-section--ink">
            <div class="hm-wrap">
                <span class="hm-ey hm-ey--mint reveal-on-scroll">Resolve Platform · Why now</span>
                <h2 class="hm-h2 hm-h2--on-dark reveal-on-scroll">The four sentences we hear on every first call</h2>
                <div class="hm-quotes reveal-on-scroll">
                    <a
                        v-for="q in whyNowQuotes"
                        :key="q.tag"
                        :href="q.anchor"
                        class="hm-quotes__item"
                    >
                        <span class="hm-quotes__tag">{{ q.tag }}</span>
                        <p class="hm-quotes__text">&ldquo;{{ q.text }}&rdquo;</p>
                        <span class="hm-quotes__answer">How Resolve answers it {{ q.arrow }}</span>
                    </a>
                </div>
            </div>
        </section>

        <!-- 11. Malscan, the whole product -->
        <section id="malscan" class="hm-section">
            <div class="hm-wrap">
                <div class="hm-split">
                    <div class="hm-split__text">
                        <span class="hm-ey hm-ey--strong reveal-on-scroll">Malscan</span>
                        <h2 class="hm-h2 hm-h2--balance reveal-on-scroll">Find the malware that is already installed</h2>
                        <p class="hm-lede reveal-on-scroll">
                            A package name says what you asked for. The files on disk say what arrived. Malscan reads
                            those files for hostile install scripts, known-bad hosts and known-bad hashes, and fails the
                            build when a package is malicious.
                        </p>
                        <div class="hm-actions reveal-on-scroll">
                            <RouterLink to="/features/malscan" class="hm-btn hm-btn--ink" @click="trackLink('malscan', 'malscan')">Explore Malscan</RouterLink>
                            <RouterLink to="/pricing" class="hm-lk" @click="trackLink('pricing', 'malscan')">Pricing</RouterLink>
                            <a :href="DOCS.malware" target="_blank" rel="noopener noreferrer" class="hm-lk" aria-label="Malscan docs" @click="trackLink('docs_malscan', 'malscan')">Docs</a>
                        </div>
                    </div>
                    <pre class="hm-term hm-split__text reveal-on-scroll" aria-label="A Malscan report that names one malicious npm package"><code><span class="hm-term__prompt">$</span> vulnesis malscan

<span class="hm-term__err">✖ MALWARE in 1 package</span>
  1 malicious · 1 suspicious · 1,246 clean

<span class="hm-term__err">◆ CRITICAL</span>  npm  event-stream-helper
  runs code on install
    <span class="hm-term__dim">package.json:8</span>   "postinstall": "node lib/setup.js"
  contacts a known-bad host
    <span class="hm-term__dim">lib/setup.js:41</span>  fetch('https://cdn-update[.]top/s')

<span class="hm-term__dim"># Exit status 1: the build stops here.</span></code></pre>
                </div>
                <div class="hm-g3 hm-ruled-grid reveal-on-scroll">
                    <component
                        :is="part.docs ? 'a' : 'RouterLink'"
                        v-for="part in malscanParts"
                        :key="part.title"
                        v-bind="part.docs ? { href: part.docs, target: '_blank', rel: 'noopener noreferrer' } : { to: part.route }"
                        class="hm-ruled-link"
                        @click="trackLink(part.title, 'malscan')"
                    >
                        <span class="hm-item-title">{{ part.title }}</span>
                        <span class="hm-item-desc">{{ part.description }}</span>
                    </component>
                </div>
                <div class="hm-malscan-feeds reveal-on-scroll">
                    <p>
                        Use the same intelligence elsewhere: as STIX 2.1 feeds in your SIEM, EDR and network controls, or in
                        Package Firewall, which refuses the package before it installs.
                    </p>
                    <div class="hm-malscan-feeds__links">
                        <RouterLink to="/integrations/stix" @click="trackLink('stix_feeds', 'malscan')">Malware STIX feeds</RouterLink>
                        <RouterLink to="/features/package-firewall" @click="trackLink('package_firewall', 'malscan')">Package Firewall</RouterLink>
                    </div>
                </div>
            </div>
        </section>

        <!-- SOC operations: what the vulnerability data gives analysts besides malware -->
        <section id="soc" class="hm-section hm-section--flush-top">
            <div class="hm-wrap">
                <span class="hm-ey hm-ey--strong reveal-on-scroll">SOC operations</span>
                <h2 class="hm-h2 hm-h2--sm hm-h2--narrow reveal-on-scroll">Something to deploy when there is no patch</h2>
                <div class="hm-g3 hm-ruled-grid reveal-on-scroll">
                    <RouterLink
                        v-for="cap in socCapabilities"
                        :key="cap.title"
                        :to="cap.route"
                        class="hm-ruled-link"
                        @click="ga4.trackInteraction('soc_capability_click', 'navigation', cap.title)"
                    >
                        <span class="hm-item-title">{{ cap.title }}</span>
                        <span class="hm-item-desc">{{ cap.description }}</span>
                    </RouterLink>
                </div>
            </div>
        </section>

        <!-- 12. Enterprise ready: architecture, change management and the platform tour teaser -->
        <section id="enterprise" class="hm-section hm-section--ink hm-dark">
            <div class="hm-wrap">
                <span class="hm-ey hm-ey--mint reveal-on-scroll">Resolve Platform · Enterprise ready</span>
                <h2 class="hm-h2 hm-h2--on-dark hm-h2--narrow reveal-on-scroll">Built to survive an enterprise estate</h2>
                <div class="hm-pillars reveal-on-scroll">
                    <div v-for="p in enterprisePillars" :key="p.title" class="hm-pillars__item">
                        <h3 class="hm-item-title hm-item-title--on-dark">{{ p.title }}</h3>
                        <p class="hm-item-desc hm-item-desc--on-dark">{{ p.description }}</p>
                    </div>
                    <div class="hm-pillars__item">
                        <h3 class="hm-item-title hm-item-title--on-dark">Same rules as the CLI</h3>
                        <p class="hm-item-desc hm-item-desc--on-dark">
                            Resolve consumes the same OPA rules as the open source CLI.
                            <RouterLink to="/rules-registry" @click="trackLink('rules_registry', 'enterprise')">Browse the registry</RouterLink>
                        </p>
                    </div>
                </div>

                <div class="hm-split hm-enterprise__change">
                    <div class="hm-split__text">
                        <span class="hm-ey hm-ey--sand reveal-on-scroll">Integrations · change management</span>
                        <h3 class="hm-h3 hm-h3--lg hm-h3--on-dark reveal-on-scroll">Slots into the workflows you already run.</h3>
                        <p class="hm-body hm-body--lead hm-body--on-dark reveal-on-scroll">
                            Each source connects with one click, and the coverage report shows which are active, stale
                            or missing. Teams keep working the way they do today, so the evidence Vulnesis collects is a
                            side effect of practices already in place rather than a new process to roll out or a
                            business intelligence project to staff.
                        </p>
                        <div class="hm-figures reveal-on-scroll">
                            <div><span class="hm-stat hm-stat--mint">1 click</span><span class="hm-figures__label">per source</span></div>
                            <div><span class="hm-stat hm-stat--cream">{{ documentedToolCount }}</span><span class="hm-figures__label">documented tools</span></div>
                            <div><span class="hm-stat hm-stat--cream">15 min</span><span class="hm-figures__label">to first data</span></div>
                        </div>
                        <RouterLink to="/integrations#ecosystem" class="hm-lk hm-lk--mint hm-lk--spaced reveal-on-scroll" @click="trackLink('integrations_ecosystem', 'enterprise')">See every integration and ecosystem</RouterLink>
                    </div>
                    <div class="hm-frame hm-split__media hm-split__media--wide reveal-on-scroll">
                        <div class="hm-frame__bar" aria-hidden="true"><i /><i /><i /><span class="hm-frame__url">resolve.vulnes.is/reports/coverage</span></div>
                        <img v-zoom-image :src="scannerCoverageScreenshot" alt="The scan coverage report with a heatmap of volume, reach and recency for each scanner category, each with an active, stale or no coverage status" loading="lazy" width="2400" height="1688">
                    </div>
                </div>

                <div class="hm-tour">
                    <div class="hm-tour__head reveal-on-scroll">
                        <span class="hm-ey hm-ey--mint">The platform in action</span>
                        <RouterLink to="/platform" class="hm-lk hm-lk--mint" @click="trackLink('platform_tour', 'enterprise')">Take the full platform tour</RouterLink>
                    </div>
                    <div class="hm-g4 hm-tour__grid reveal-on-scroll">
                        <RouterLink
                            v-for="s in platformShots"
                            :key="s.title"
                            :to="s.to"
                            class="hm-tour__item"
                            @click="trackLink(s.title, 'platform_shots')"
                        >
                            <span class="hm-frame">
                                <img :src="s.image" :alt="s.alt" loading="lazy">
                            </span>
                            <span class="hm-tour__label">{{ s.title }} →</span>
                        </RouterLink>
                    </div>
                </div>
            </div>
        </section>

        <!-- 13-15. VDB, open source and reachability, condensed to one row of cards -->
        <section id="vdb" class="hm-section hm-section--trio">
            <div class="hm-wrap">
                <div class="hm-g3 hm-trio">
                    <div class="hm-trio__card reveal-on-scroll">
                        <span class="hm-ey hm-ey--strong">Vulnerability database</span>
                        <h3 class="hm-h3 hm-h3--card">{{ VDB_SOURCES }} sources behind one API</h3>
                        <p class="hm-trio__desc">Aggregated, normalised and enriched. Query it from the CLI or your coding agent while the decision is still open.</p>
                        <code class="hm-trio__cmd">$ vulnesis vdb vuln CVE-2021-44228</code>
                        <div class="hm-trio__links">
                            <RouterLink to="/vdb" class="hm-lk" @click="trackLink('vdb', 'vdb_card')">Explore the VDB</RouterLink>
                            <RouterLink to="/articles/vulnesis-kev" class="hm-lk" @click="trackLink('vulnetix_kev', 'vdb_card')">Vulnesis KEV</RouterLink>
                            <a :href="DOCS.vdbApi" target="_blank" rel="noopener noreferrer" class="hm-lk" @click="trackLink('docs', 'vdb_card')">VDB API docs</a>
                        </div>
                    </div>
                    <div id="oss" class="hm-trio__card reveal-on-scroll">
                        <div class="hm-trio__head">
                            <span class="hm-ey hm-ey--strong">Open source</span>
                            <img src="/icons/logo/osi.png" alt="OSI approved licences" width="28" height="28" loading="lazy">
                        </div>
                        <h3 class="hm-h3 hm-h3--card">Tools we use ourselves</h3>
                        <p class="hm-trio__desc">The same binaries and specifications Vulnesis runs in production, ready to inspect, fork or run without an account.</p>
                        <div class="hm-trio__chips">
                            <span
                                v-for="chip in ossChips"
                                :key="chip.label"
                                class="hm-chip"
                                :class="`hm-chip--${chip.tone}`"
                            >{{ chip.label }}</span>
                        </div>
                        <div class="hm-trio__links">
                            <RouterLink to="/open-source" class="hm-lk" @click="trackLink('open_source', 'oss_card')">Every open source project</RouterLink>
                            <RouterLink to="/features/community" class="hm-lk" @click="trackLink('community', 'oss_card')">What is free</RouterLink>
                            <a :href="DOCS.cli" target="_blank" rel="noopener noreferrer" class="hm-lk" @click="trackLink('docs', 'oss_card')">CLI docs</a>
                        </div>
                    </div>
                    <div id="reachability" class="hm-trio__card hm-trio__card--dark reveal-on-scroll">
                        <span class="hm-ey hm-ey--mint">Vulnesis CLI · Reachability</span>
                        <h3 class="hm-h3 hm-h3--card hm-h3--on-dark">Is the vulnerable function ever called?</h3>
                        <p class="hm-trio__desc hm-trio__desc--on-dark">See where your code uses the function that the advisory names, with the file and line of each match.</p>
                        <div class="hm-trio__links">
                            <RouterLink to="/features/sca#reachability" class="hm-lk hm-lk--mint" @click="trackLink('reachability', 'reachability_card')">How reachability is computed</RouterLink>
                            <a :href="DOCS.reachability" target="_blank" rel="noopener noreferrer" class="hm-lk hm-lk--mint" @click="trackLink('docs', 'reachability_card')">Reachability docs</a>
                        </div>
                    </div>
                </div>
            </div>
        </section>

        <!--
          Force multiplier. Each product above stands alone; this band is the only place the
          page says what happens when they run together.
        -->
        <section id="together" class="hm-section hm-section--together">
            <div class="hm-wrap hm-together">
                <h2 class="hm-h2 reveal-on-scroll">Each piece is useful alone. Together they close the loop.</h2>
                <p v-for="para in HOME_TOGETHER" :key="para" class="hm-lede reveal-on-scroll">{{ para }}</p>
                <RouterLink
                    to="/mission"
                    class="hm-lk hm-lk--spaced reveal-on-scroll"
                    @click="ga4.trackInteraction('mission_link_click', 'navigation', 'homepage_together')"
                >Why we build it this way</RouterLink>
            </div>
        </section>

        <!-- On-Prem: the data platform on the customer's own Kubernetes -->
        <section id="on-prem" class="hm-section hm-section--ink hm-dark">
            <div class="hm-wrap">
                <span class="hm-ey hm-ey--mint reveal-on-scroll">Vulnesis On-Prem</span>
                <h2 class="hm-h2 hm-h2--on-dark hm-h2--onprem reveal-on-scroll">Our vulnerability database, on your own Kubernetes</h2>
                <p class="hm-lede hm-lede--on-dark reveal-on-scroll">
                    Run the data platform behind Vulnesis inside your network. It collects from the publishers directly,
                    stores everything on your disks, and answers on your domain with keys you issue. Nothing at runtime
                    calls a Vulnesis service.
                </p>
                <div class="hm-actions reveal-on-scroll">
                    <RouterLink to="/pricing" class="hm-btn hm-btn--sand" @click="trackLink('pricing', 'on_prem')">Ask for a quote</RouterLink>
                    <a :href="DOCS.onprem" target="_blank" rel="noopener noreferrer" class="hm-lk hm-lk--mint" @click="trackLink('docs_onprem', 'on_prem')">On-prem docs</a>
                    <a :href="DOCS.onpremHardware" target="_blank" rel="noopener noreferrer" class="hm-lk hm-lk--mint" @click="trackLink('docs_onprem_hardware', 'on_prem')">Hardware</a>
                </div>
                <div class="hm-onprem reveal-on-scroll" role="group" aria-label="What runs in your infrastructure">
                    <span class="hm-ey hm-ey--mint">Your infrastructure</span>
                    <div class="hm-flow">
                        <div class="hm-onprem__node"><h3 class="hm-item-title hm-item-title--on-dark">Processors</h3><p class="hm-item-desc hm-item-desc--on-dark">One image for each source. Choose which ones run, and when.</p></div>
                        <svg class="hm-flow__arrow" viewBox="0 0 28 20" aria-hidden="true"><path d="M1 10H26M18 3l8 7-8 7" /></svg>
                        <div class="hm-onprem__stores">
                            <div class="hm-onprem__node"><h3 class="hm-item-title hm-item-title--on-dark">Postgres</h3><p class="hm-item-desc hm-item-desc--on-dark">Vulnerabilities, exploits, packages and scores</p></div>
                            <div class="hm-onprem__node"><h3 class="hm-item-title hm-item-title--on-dark">Object store</h3><p class="hm-item-desc hm-item-desc--on-dark">The upstream files, as they were fetched</p></div>
                        </div>
                        <svg class="hm-flow__arrow" viewBox="0 0 28 20" aria-hidden="true"><path d="M1 10H26M18 3l8 7-8 7" /></svg>
                        <div class="hm-onprem__node"><h3 class="hm-item-title hm-item-title--on-dark">VDB API</h3><p class="hm-item-desc hm-item-desc--on-dark">Your domain and your keys, for the Vulnesis CLI and your own tools</p></div>
                    </div>
                    <div class="hm-g4 hm-onprem__options">
                        <div v-for="o in onpremOptions" :key="o.title" class="hm-onprem__node hm-onprem__node--option">
                            <h3 class="hm-item-title hm-item-title--on-dark">{{ o.title }}</h3>
                            <p class="hm-item-desc hm-item-desc--on-dark">{{ o.description }}</p>
                        </div>
                    </div>
                </div>
                <div class="hm-g3 hm-ruled-grid reveal-on-scroll">
                    <div v-for="x in onpremFacts" :key="x.title" class="hm-ruled hm-ruled--on-dark">
                        <h3 class="hm-item-title hm-item-title--on-dark">{{ x.title }}</h3>
                        <p class="hm-item-desc hm-item-desc--on-dark">{{ x.description }}</p>
                    </div>
                </div>
            </div>
        </section>

        <!-- 17. FAQ -->
        <section id="faq" class="hm-section hm-section--sand hm-section--faq">
            <div class="hm-wrap">
                <h2 class="hm-h2 reveal-on-scroll">Common questions</h2>
                <div class="hm-g2 hm-faq">
                    <div v-for="faq in faqs" :key="faq.question" class="reveal-on-scroll">
                        <h3 class="hm-faq__q">{{ faq.question }}</h3>
                        <p class="hm-faq__a">
                            {{ faq.answer }}
                            <template v-if="faq.link">
                                {{ faq.link.lead }} <RouterLink :to="faq.link.to" @click="trackLink('faq_integrations', 'faq')">{{ faq.link.to }}</RouterLink>.
                            </template>
                        </p>
                    </div>
                </div>
            </div>
        </section>

        <!-- 18. Closing CTA -->
        <section id="cta" class="hm-section hm-cta">
            <div class="hm-wrap hm-cta__inner">
                <img src="/strix.svg" alt="" class="hm-cta__pix" width="84" height="84" loading="lazy">
                <h2 class="hm-h2 hm-h2--on-dark reveal-on-scroll">
                    <em>Ready to make AppSec work</em> the way it should?
                </h2>
                <p class="hm-lede hm-lede--on-dark reveal-on-scroll">{{ HOME_CTA.lede }}</p>
                <div class="hm-actions hm-actions--center reveal-on-scroll">
                    <button type="button" class="hm-btn hm-btn--sand" @click="navigateToDemo">Request a demo</button>
                    <RouterLink to="/features/community" class="hm-btn hm-btn--ghost" @click="trackLink('start_free', 'cta')">Start free</RouterLink>
                    <RouterLink :to="HOME_CTA.link.to" class="hm-btn hm-btn--ghost" @click="trackLink('software_factory', 'cta')">{{ HOME_CTA.link.text }}</RouterLink>
                </div>
            </div>
        </section>

        <SiteFooter />

        <!-- Demo Request Dialog -->
        <VDialog
            v-model="showDemoDialog"
            max-width="900"
            persistent
            scrollable
        >
            <VCard class="dialog-card">
                <VCardTitle class="pa-0">
                    <VBtn
                        icon="mdi-close"
                        variant="text"
                        size="small"
                        @click="closeDemoDialog"
                        position="absolute"
                        style="top: 16px; right: 16px; z-index: 10;"
                    />
                </VCardTitle>
                <VCardText class="pa-0">
                    <EmbeddedCTAForm
                        title="Get a personalised demo"
                        subtitle="A short scoping call first, then a demo of the Resolve Platform on your own data"
                        source="homepage"
                        variant="gradient"
                    />
                </VCardText>
            </VCard>
        </VDialog>
    </div>
</template>

<style lang="scss" scoped>
@use "@styles/marketing" as mk;

// ============================================
// Design Tokens (typography only - colours come from _brand.scss)
// ============================================
$serif: mk.$display;
$sans: mk.$sans;

// ============================================
// Global
// ============================================
.homepage {
    overflow-x: hidden;
    font-family: $sans;
}

// Scroll reveal
.reveal-on-scroll {
    opacity: 0;
    transform: translateY(30px);
    transition: opacity 0.7s ease, transform 0.7s ease;

    &.revealed {
        opacity: 1;
        transform: translateY(0);
    }
}


// ============================================
// 1. Hero
// ============================================
.hero-section {
    position: relative;
    display: flex;
    align-items: center;
    background: var(--grad-card-dark);
    padding: 3rem 0 4rem;
    overflow: hidden;
}

.hero-gradient-mesh {
    position: absolute;
    inset: 0;
    background:
        radial-gradient(ellipse 80% 60% at 20% 40%, rgba(255, 196, 0, 0.12) 0%, transparent 60%),
        radial-gradient(ellipse 60% 50% at 80% 60%, rgba(255, 196, 0, 0.08) 0%, transparent 50%),
        radial-gradient(ellipse 40% 40% at 50% 80%, rgba(138, 83, 0, 0.06) 0%, transparent 40%);
    animation: meshDrift 20s ease-in-out infinite alternate;
}

@keyframes meshDrift {
    0% {
        background-position: 0% 0%, 100% 100%, 50% 50%;
    }
    100% {
        background-position: 10% 20%, 90% 80%, 60% 30%;
    }
}

.hero-content {
    position: relative;
    z-index: 1;

    // The same 1360px column as the bands below, so the hero's edges line up with theirs.
    @media (min-width: 1280px) { max-width: 1360px; padding-inline: 40px; }
}

.hero-text-col {
    @media (min-width: 1280px) {
        padding-right: 3rem;
    }
}

.hero-headline {
    font-family: $serif;
    font-size: clamp(2.5rem, 4.5vw, 3.8rem);
    font-weight: 400;
    line-height: 1.12;
    color: var(--vx-white);
    margin-bottom: 1.5rem;

    .text-accent {
        color: var(--vx-mint);
    }
}

.hero-subheadline {
    font-size: clamp(1.05rem, 1.8vw, 1.25rem);
    color: rgba(255, 255, 255, 0.65);
    max-width: 560px;
    line-height: 1.65;
    margin-bottom: 2rem;
}

// The demo button's tab rises above its label, so the row aligns on the bottom edge to sit the
// outlined buttons level with the label.
.hero-actions {
    display: flex;
    align-items: flex-end;
    gap: 16px;
    flex-wrap: wrap;
}

// Outlined at the 62px height of the demo button's label, in the hero's sand and mint.
.hero-btn {
    display: inline-flex;
    align-items: center;
    gap: 10px;
    box-sizing: border-box;
    height: 62px;
    padding: 0 26px;
    border-radius: 6px;
    border: 1.5px solid;
    font-size: 20px;
    font-weight: 500;
    text-decoration: none;
    transition: background-color 0.2s ease, transform 0.2s ease;

    &:hover { transform: translateY(-1px); }
    &:focus-visible { outline: 2px solid var(--vx-mint); outline-offset: 3px; }

    &--sand {
        color: var(--vx-cream);
        border-color: color-mix(in srgb, var(--vx-sand) 55%, transparent);
        background: color-mix(in srgb, var(--vx-sand) 6%, transparent);

        &:hover { background: color-mix(in srgb, var(--vx-sand) 14%, transparent); }
    }

    &--mint {
        color: var(--vx-mint);
        border-color: color-mix(in srgb, var(--vx-mint) 55%, transparent);
        background: color-mix(in srgb, var(--vx-mint) 6%, transparent);

        &:hover { background: color-mix(in srgb, var(--vx-mint) 14%, transparent); }
    }
}

@media (max-width: 640px) {
    .hero-btn { height: 52px; padding: 0 20px; font-size: 17px; }
}

@media (prefers-reduced-motion: reduce) {
    .hero-btn { transition: none; }
    .hero-btn:hover { transform: none; }
}

.hero-visual-col {
    position: relative;
}

// Hero pipeline - intel + context converge into Resolve → the right actions.
.hero-pipeline {
    position: relative;
    display: flex;
    flex-direction: column;
    gap: 1.05rem;
    padding: 1.5rem 1.4rem 1.6rem;
    border-radius: 16px;
    background:
        radial-gradient(120% 75% at 50% 0%, var(--vx-mint-08) 0%, transparent 60%),
        rgba(255, 255, 255, 0.03);
    border: 1px solid rgba(255, 255, 255, 0.08);
    box-shadow: 0 20px 80px rgba(0, 0, 0, 0.45);
    transition: transform 0.4s ease;

    &:hover { transform: translateY(-4px); }
}

.hp-grid {
    display: flex;
    gap: 0.9rem;
}
.hp-panel {
    flex: 1;
    min-width: 0;
    padding: 0.8rem 0.8rem 0.7rem;
    border-radius: 12px;
    background: rgba(255, 255, 255, 0.03);
    border: 1px solid rgba(255, 255, 255, 0.07);
}

.hp-eyebrow {
    display: block;
    margin-bottom: 0.65rem;
    color: var(--vx-mint);
    font-family: var(--font-mono);
    font-size: 0.66rem;
    font-weight: 700;
    letter-spacing: 0.16em;
    text-transform: uppercase;
}
.hp-eyebrow--out { text-align: right; color: var(--vx-bone-75); }

// Fixed-height strips so cycling never causes layout shift.
.hp-chips {
    position: relative;
    display: flex;
    gap: 0.5rem;
    height: 38px;
    overflow: hidden;
}
.hp-chip {
    // White chips so monochrome (currentColor → black) scanner logos stay legible
    // on the dark hero - the conventional "integrations / trusted-by" treatment.
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex: 0 0 38px;
    width: 38px;
    height: 38px;
    border-radius: 10px;
    background: var(--vx-white);
    box-shadow: 0 2px 10px rgba(0, 0, 0, 0.28);

    img { width: 22px; height: 22px; object-fit: contain; }
    .hp-chip-icon { color: var(--vx-ink-2); }
}

.hp-pills {
    position: relative;
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 0.4rem;
    height: calc(3 * 24px + 2 * 0.4rem);
    overflow: hidden;
}
.hp-pill {
    display: inline-flex;
    align-items: center;
    gap: 0.35rem;
    height: 24px;
    padding: 0 0.55rem;
    border-radius: 999px;
    background: var(--vx-mint-08);
    border: 1px solid var(--vx-mint-30);
    color: var(--vx-white);
    font-family: var(--font-mono);
    font-size: 0.66rem;
    white-space: nowrap;
    max-width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;

    .v-icon { color: var(--vx-mint); }
}

// Fixed-height slot: mode="out-in" removes the caption from flow between
// swaps, which would otherwise collapse the panel (and hero) height briefly.
.hp-caption-slot {
    display: block;
    margin-top: 0.6rem;
    height: 1rem;
    overflow: hidden;
}
.hp-caption {
    display: block;
    color: var(--vx-bone-75);
    font-family: var(--font-mono);
    font-size: 0.64rem;
    line-height: 1rem;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}

.hp-funnel { position: relative; height: 92px; }
.hp-funnel-svg {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;

    path {
        fill: none;
        stroke: var(--vx-mint-30);
        stroke-width: 1.5;
        stroke-dasharray: 5 9;
        animation: hp-flow 1.1s linear infinite;
    }
    path:nth-child(2) { animation-delay: 0.18s; }
    path:nth-child(3) { animation-delay: 0.36s; }
    path:nth-child(4) { animation-delay: 0.54s; }
    path:nth-child(5) { animation-delay: 0.72s; }
    path:nth-child(6) { animation-delay: 0.9s; }
}
@keyframes hp-flow { to { stroke-dashoffset: -14; } }

.hp-core {
    position: absolute;
    left: 50%;
    bottom: -4px;
    transform: translateX(-50%);
    display: grid;
    place-items: center;
    width: 58px;
    height: 58px;
}
.hp-core-ring {
    position: absolute;
    inset: 0;
    border-radius: 50%;
    border: 1.5px solid var(--vx-mint);
    animation: hp-pulse 2.4s ease-out infinite;
}
.hp-core-logo {
    width: 32px;
    height: 32px;
    background: var(--vx-mint);
    -webkit-mask: url('/images/vulnesis-logo-white.svg') center / contain no-repeat;
    mask: url('/images/vulnesis-logo-white.svg') center / contain no-repeat;
}
@keyframes hp-pulse {
    0% { box-shadow: 0 0 0 0 var(--vx-mint-30); }
    70%, 100% { box-shadow: 0 0 0 15px rgba(255, 196, 0, 0); }
}

.hp-output { display: flex; flex-direction: column; }
// Fixed heights: 4 rows of 52px + gaps, so entering/leaving rows can never
// change the card (and hero section) height mid-transition.
.hp-rows {
    position: relative;
    display: flex;
    flex-direction: column;
    gap: 0.45rem;
    height: calc(4 * 52px + 3 * 0.45rem);
    overflow: hidden;
}
.hp-action {
    display: flex;
    align-items: center;
    flex: 0 0 52px;
    height: 52px;
    gap: 0.7rem;
    padding: 0.5rem 0.7rem;
    border-radius: 9px;
    background: rgba(255, 255, 255, 0.04);
    border: 1px solid rgba(255, 255, 255, 0.07);
    border-left: 3px solid var(--hp-accent, var(--vx-gray-500));
}
.hp-action--crit { --hp-accent: var(--vx-coral); }
.hp-action--high { --hp-accent: var(--vx-sand-amber); }
.hp-action--med  { --hp-accent: var(--vx-sand); }
.hp-action--low  { --hp-accent: var(--vx-gray-500); }
.hp-action--mint { --hp-accent: var(--vx-mint); }
.hp-tier {
    min-width: 30px;
    color: var(--hp-accent);
    font-family: var(--font-mono);
    font-size: 0.72rem;
    font-weight: 700;
}
.hp-action-body { display: flex; flex-direction: column; min-width: 0; }
.hp-action-subject {
    color: var(--vx-white);
    font-size: 0.82rem;
    font-weight: 600;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}
.hp-action-label {
    color: var(--vx-bone-75);
    font-size: 0.72rem;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}

// Cycling transitions. Leaving elements go absolute so the flex row/stack
// closes up smoothly (standard TransitionGroup conveyor pattern).
.hp-swap-enter-active,
.hp-swap-leave-active,
.hp-swap-move { transition: opacity 0.45s ease, transform 0.45s ease; }
.hp-swap-enter-from { opacity: 0; transform: translateY(8px); }
.hp-swap-leave-to { opacity: 0; transform: translateY(-8px); }
.hp-swap-leave-active { position: absolute; }

.hp-row-enter-active,
.hp-row-leave-active,
.hp-row-move { transition: opacity 0.45s ease, transform 0.45s ease; }
.hp-row-enter-from { opacity: 0; transform: translateY(10px); }
.hp-row-leave-to { opacity: 0; transform: translateY(-10px); }
.hp-row-leave-active { position: absolute; width: 100%; }

@media (prefers-reduced-motion: reduce) {
    .hp-funnel-svg path,
    .hp-core-ring { animation: none; }

    // Never trap content behind a scroll-reveal for reduced-motion users (or if
    // the IntersectionObserver never fires) - show it immediately.
    .reveal-on-scroll {
        opacity: 1;
        transform: none;
        transition: none;
    }
}


// ============================================
// Hero Eyebrow (Resolve product label)
// ============================================
.hero-eyebrow {
    display: inline-block;
    margin-bottom: 16px;
}

// ============================================
// Dialog
// ============================================
.dialog-card {
    border-radius: 16px;
    overflow: hidden;
}

// ============================================
// Bands below the hero
// ============================================
// Translucent mixes of the brand tokens, for hairlines and shadows the token set
// has no stop for. Every colour on the page still starts from a --vx-* token.
$hair: color-mix(in srgb, var(--vx-ink) 14%, transparent);
$hair-soft: color-mix(in srgb, var(--vx-ink) 10%, transparent);
$frame-shadow: 0 26px 60px color-mix(in srgb, var(--vx-ink) 18%, transparent);
$on-dark-body: color-mix(in srgb, var(--vx-bone) 82%, transparent);
$on-dark-faint: color-mix(in srgb, var(--vx-bone) 55%, transparent);

// Mint-strong is 3.6:1 on cream; links, eyebrows and numbers on the light bands use this darker mix (4.9:1).
$mint-on-light: color-mix(in srgb, var(--vx-mint-strong) 82%, var(--vx-ink));

// 1360px gives diagrams and captures room on a desktop; text keeps its own measure (.hm-lede).
.hm-wrap {
    max-width: 1360px;
    margin: 0 auto;
    padding: 0 40px;
}

.hm-section {
    padding: 104px 0;
    background: var(--vx-cream);
    color: var(--vx-ink);

    &--flush-top { padding-top: 0; }
    &--short-top { padding-top: 24px; }
    &--ink { background: var(--vx-ink); color: var(--vx-bone); }

    // Sand is a light wash on cream, so a hairline marks where the band starts and ends.
    &--sand { background: var(--vx-sand-30); border-block: 1px solid $hair-soft; }
    &--trio { padding: 88px 0 40px; }
    &--together { padding: 64px 0 104px; }
    &--faq { padding: 96px 0; }
}

// Type
.hm-ey {
    display: inline-block;
    font-family: var(--font-mono);
    font-size: 12px;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    line-height: 1.4;

    &--strong { color: $mint-on-light; }
    &--mint { color: var(--vx-mint); }
    &--sand { color: var(--vx-sand); }
    &--ink { color: var(--vx-ink); }
    &--sm { font-size: 11px; }
}

.hm-h2 {
    font-family: $serif;
    font-weight: 400;
    font-size: 52px;
    line-height: 1.04;
    margin: 14px 0 0;
    color: var(--vx-ink);

    &--on-dark { color: var(--vx-cream); }
    &--narrow { max-width: 780px; }
    &--sm { font-size: 42px; }
}

.hm-h3 {
    font-family: $serif;
    font-weight: 400;
    font-size: 34px;
    line-height: 1.1;
    margin: 16px 0 10px;
    color: var(--vx-ink);

    &--on-dark { color: var(--vx-cream); }
    &--lg { font-size: 40px; line-height: 1.08; margin: 12px 0 14px; }
    &--card { font-size: 30px; margin: 0; }
}

.hm-lede {
    max-width: 64ch;
    font-size: 18px;
    line-height: 1.65;
    margin: 20px 0 0;
    color: var(--vx-fg-muted);

    &--on-dark { color: $on-dark-body; }
}

.hm-body {
    margin: 0;
    font-size: 15px;
    line-height: 1.6;
    color: var(--vx-fg-muted);

    &--lead { font-size: 16px; line-height: 1.65; margin-top: 18px; }
    &--on-dark { color: $on-dark-body; }
}

.hm-item-title {
    display: block;
    margin: 0;
    font-size: 16px;
    font-weight: 600;
    color: var(--vx-ink);

    &--on-dark { color: var(--vx-cream); }
}

.hm-item-desc {
    display: block;
    margin: 4px 0 0;
    font-size: 14px;
    line-height: 1.55;
    color: var(--vx-fg-muted);

    &--on-dark { margin-top: 6px; color: var(--vx-fg-on-dark-soft); }

    a { color: var(--vx-mint); }
}

.hm-stat {
    display: block;
    font-family: $serif;
    font-size: 40px;
    line-height: 1;

    &--mint { color: var(--vx-mint); }
    &--cream { color: var(--vx-cream); }
}

// Links and buttons
.hm-lk {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-weight: 600;
    font-size: 15px;
    text-decoration: none;
    color: $mint-on-light;

    &:hover { color: var(--vx-ink); }

    &--mint {
        color: var(--vx-mint);
        &:hover { color: var(--vx-cream); }
    }

    &--spaced { margin-top: 22px; }

    &--button {
        padding: 0;
        border: 0;
        background: none;
        cursor: pointer;
    }
}

.hm-actions {
    display: flex;
    gap: 16px;
    align-items: center;
    flex-wrap: wrap;
    margin-top: 28px;

    &--center { justify-content: center; }
}

// The line under the Software Factory start actions: Community's free host.
.hm-sf-start {
    margin: 12px 0 0;
    font-size: 14px;
    color: var(--vx-fg-muted);
}

.hm-btn {
    display: inline-flex;
    align-items: center;
    min-height: 46px;
    padding: 0 22px;
    border-radius: 10px;
    border: 1px solid transparent;
    font: inherit;
    font-weight: 600;
    font-size: 15px;
    text-decoration: none;
    cursor: pointer;
    transition: filter 0.2s ease, transform 0.2s ease;

    &:hover { filter: brightness(1.08); transform: translateY(-1px); }

    &--ink { background: var(--vx-ink); color: var(--vx-cream); }
    &--sand { background: var(--vx-sand); color: var(--vx-ink); }
    &--ghost { border-color: var(--vx-mint-40); color: var(--vx-mint); background: transparent; }
}

.hm-pill {
    display: inline-block;
    font-family: var(--font-mono);
    font-size: 11px;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    padding: 4px 10px;
    border-radius: var(--radius-pill);

    &--mint { background: var(--vx-mint); color: var(--vx-ink); }
    &--ink { background: var(--vx-ink); color: var(--vx-mint); }
}

// Layout
.hm-split {
    display: flex;
    gap: 56px;
    align-items: center;

    &--top { align-items: flex-start; }
    &--bottom { align-items: flex-end; gap: 32px; }
    &--wide-gap { gap: 64px; }
}

.hm-split__text { flex: 1 1 0; min-width: 0; }
.hm-split__media { flex: 1.1 1 0; min-width: 0; }
.hm-split__media--wide { flex: 1.4 1 0; }

.hm-g2, .hm-g3, .hm-g4 { display: grid; gap: 20px; }
.hm-g2 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
.hm-g3 { grid-template-columns: repeat(3, minmax(0, 1fr)); }
.hm-g4 { grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 16px; }

// Screenshot frame
.hm-frame {
    display: block;
    border-radius: 12px;
    overflow: hidden;
    background: var(--vx-white);
    border: 1px solid $hair;
    box-shadow: $frame-shadow;

    img { display: block; width: 100%; height: auto; }
}

.hm-frame__bar {
    display: flex;
    align-items: center;
    gap: 6px;
    height: 30px;
    padding: 0 12px;
    background: var(--vx-ink-05);

    i {
        display: block;
        width: 9px;
        height: 9px;
        border-radius: 50%;
        background: var(--vx-ink-20);
    }
}

.hm-frame__url {
    margin-left: 8px;
    font-family: var(--font-mono);
    font-size: 11px;
    color: var(--vx-fg-muted);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}

.hm-dark .hm-frame {
    background: var(--vx-ink-3);
    border-color: var(--vx-mint-30);
    box-shadow: 0 26px 70px color-mix(in srgb, var(--vx-black) 45%, transparent);
}

.hm-dark .hm-frame__bar {
    background: var(--vx-ink-2);
    i { background: color-mix(in srgb, var(--vx-bone) 25%, transparent); }
}

.hm-dark .hm-frame__url { color: color-mix(in srgb, var(--vx-bone) 65%, transparent); }

// Cards
.hm-card {
    display: block;
    padding: 22px;
    border-radius: 14px;
    text-decoration: none;
    color: var(--vx-ink);
    background: var(--vx-white);
    border: 1px solid $hair-soft;
    transition: transform 0.2s ease, box-shadow 0.2s ease;

    &:hover { transform: translateY(-2px); box-shadow: var(--shadow-pop); }

    &--dark {
        background: var(--vx-ink);
        border-color: var(--vx-ink);
        color: var(--vx-bone);
        .hm-card__title { color: var(--vx-cream); }
        .hm-card__desc { color: var(--vx-fg-on-dark-soft); }
        .hm-card__ey { color: var(--vx-mint); }
    }

    &--cream { background: var(--vx-cream); border-color: transparent; }
}

.hm-card__ey { color: var(--vx-mint-strong); }

.hm-card__title {
    display: block;
    margin-top: 8px;
    font-weight: 600;
    font-size: 17px;
}

.hm-card__desc {
    display: block;
    margin-top: 6px;
    font-size: 13px;
    line-height: 1.5;
    color: var(--vx-fg-muted);
}

// 2. Safe Harbour
.hm-numbered {
    list-style: none;
    padding: 0;
    margin: 24px 0 0;
    display: flex;
    flex-direction: column;
    gap: 10px;
    font-size: 16px;

    li { display: flex; gap: 12px; }
    a { color: $mint-on-light; }
}

.hm-numbered__n {
    color: $mint-on-light;
    font-weight: 700;
}

.hm-sh-pix {
    display: flex;
    gap: 10px;
    margin: 20px 0 0;
    font-size: 15px;
    line-height: 1.55;
    color: var(--vx-fg-muted);
}

.hm-sh-pix__icon { color: $mint-on-light; flex: none; margin-top: 2px; }

.hm-badge-anchor { position: relative; }

.hm-float-badge {
    position: absolute;
    left: -24px;
    bottom: -28px;
    display: flex;
    flex-direction: column;
    padding: 16px 20px;
    border-radius: 14px;
    background: var(--vx-ink);
    color: var(--vx-cream);
    box-shadow: 0 20px 40px color-mix(in srgb, var(--vx-ink) 30%, transparent);
}

.hm-float-badge__version {
    font-family: $serif;
    font-size: 30px;
    line-height: 1.1;
    margin-top: 4px;
}

.hm-float-badge__note {
    font-size: 12px;
    color: color-mix(in srgb, var(--vx-bone) 70%, transparent);
}

// 3. Firewalls
.hm-fw-panel {
    background: var(--vx-ink-2);
    color: var(--vx-bone);
    border-radius: 24px;
    padding: 64px 56px;
}

.hm-fw-panel__head {
    text-align: center;
    max-width: 760px;
    margin: 0 auto 40px;

    .hm-lede { margin: 18px auto 0; }
}

.hm-gates {
    gap: 40px;
    margin-top: 48px;
    padding-top: 48px;
    border-top: 1px solid color-mix(in srgb, var(--vx-bone) 14%, transparent);
}

.hm-gate {
    display: flex;
    flex-direction: column;
    min-width: 0;

    .hm-h3 { margin: 0; }
    .hm-gate__proof { margin-top: auto; }
}

.hm-gate__line {
    margin: 12px 0;
    font-size: 17px;
    font-weight: 600;
    color: var(--vx-cream);
}

.hm-gate .hm-body { margin-bottom: 20px; }

.hm-gate__proof {
    display: block;
    padding: 10px 12px;
    border-radius: 8px;
    background: var(--vx-ink-3);
    border: 1px solid var(--vx-mint-20);
    font-family: var(--font-mono);
    font-size: 12px;
    line-height: 1.5;
    color: var(--vx-coral);
    overflow-wrap: anywhere;
}

.hm-gate__links { display: flex; flex-wrap: wrap; gap: 10px 20px; margin-top: 18px; }

// The same checkpoint, around the agents.
.hm-agents {
    margin-top: 48px;
    padding-top: 48px;
    border-top: 1px solid color-mix(in srgb, var(--vx-bone) 14%, transparent);

    .hm-h3 { margin-top: 0; }
}

.hm-agents__grid { gap: 28px; margin-top: 28px; }

.hm-agents__item {
    display: flex;
    flex-direction: column;
    min-width: 0;
    text-decoration: none;

    &:hover .hm-item-title { color: var(--vx-mint); }
    &:focus-visible { outline: 2px solid var(--vx-mint); outline-offset: 6px; }
    .hm-item-desc { margin-bottom: 16px; }
    .hm-gate__proof { margin-top: auto; }
}

.hm-agents__product {
    margin-bottom: 8px;
    font-size: 13px;
    color: var(--vx-mint);
}

.hm-term {
    flex: 1 1 0;
    min-width: 0;
    margin: 0;
    padding: 20px;
    border-radius: 14px;
    background: var(--vx-ink-3);
    border: 1px solid var(--vx-mint-20);
    font-family: var(--font-mono);
    font-size: 12.5px;
    line-height: 1.7;
    overflow-x: auto;
    white-space: pre;
    color: $on-dark-body;

    code { font: inherit; background: none; padding: 0; color: inherit; }
}

.hm-term__dim { color: color-mix(in srgb, var(--vx-bone) 50%, transparent); }
.hm-term__prompt { color: var(--vx-mint); }
.hm-term__err { color: var(--vx-coral); }

// One request or one data path, left to right; top to bottom when narrow. Shared by
// Access Broker and On-Prem.
.hm-flow {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 28px minmax(0, 1.15fr) 28px minmax(0, 1fr);
    gap: 16px;
    align-items: center;
}

.hm-flow__arrow {
    display: block;
    width: 28px;
    height: 20px;
    margin: 0 auto;
    color: $mint-on-light;

    path { fill: none; stroke: currentColor; stroke-width: 1.5; }

    .hm-dark & { color: var(--vx-mint); }
}

.hm-flow__box {
    display: flex;
    flex-direction: column;
    gap: 12px;
    padding: 22px;
    border-radius: 14px;
    background: var(--vx-white);
    border: 1px solid $hair;

    &--ink { background: var(--vx-ink); border-color: var(--vx-ink); color: var(--vx-bone); }
}

.hm-flow__title { color: var(--vx-mint); }

.hm-flow__code {
    padding: 0;
    background: none;
    font-family: var(--font-mono);
    font-size: 13px;
    line-height: 1.5;
    color: var(--vx-ink);
    overflow-wrap: anywhere;

    &--added { padding: 6px 8px; border-radius: 6px; background: var(--vx-sand); }
}

.hm-flow__checks {
    display: grid;
    gap: 12px;
    margin: 0;
    font-size: 14px;
    line-height: 1.5;

    div {
        display: grid;
        grid-template-columns: 16px 104px minmax(0, 1fr);
        gap: 8px;

        &::before { content: '\2713' / ''; color: var(--vx-mint); }
    }

    dt { color: var(--vx-fg-on-dark-soft); }
    dd { margin: 0; }
}

// Access Broker
.hm-h2--broker { max-width: 24ch; text-wrap: balance; }
#access-broker .hm-flow { margin-top: 56px; }
.hm-broker { margin-top: 56px; }
.hm-broker__shot { flex: 1.7 1 0; min-width: 0; }

.hm-broker__points {
    display: grid;
    flex: 1 1 0;
    gap: 28px;
    min-width: 0;
}

.hm-ruled {
    padding-top: 14px;
    border-top: 2px solid var(--vx-ink);

    &--on-dark { border-top: 1px solid color-mix(in srgb, var(--vx-bone) 40%, transparent); }
}

// 4. Categories
.hm-categories__intro { flex: 0 1 400px; min-width: 0; }

.hm-categories {
    flex: 1 1 0;
    min-width: 0;
    margin: 0;
    border-top: 2px solid var(--vx-ink);
}

.hm-categories__row {
    display: grid;
    grid-template-columns: 120px minmax(0, 1fr);
    gap: 20px;
    padding: 20px 0;
    border-bottom: 1px solid $hair;
}

.hm-categories__abbr {
    font-family: $serif;
    font-size: 40px;
    line-height: 1;

    &--accent { color: var(--vx-mint-strong); }
}

.hm-categories__body {
    margin: 0;

    .hm-lk { margin-top: 8px; }
}

.hm-categories__full {
    margin: 0;
    font-size: 16px;
    font-weight: 600;
}

.hm-categories__desc {
    margin: 4px 0 0;
    font-size: 15px;
    line-height: 1.55;
    color: var(--vx-fg-muted);
}

// On a wide screen the five categories read as two columns instead of one long list.
@media (min-width: 1200px) {
    .hm-categories {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        column-gap: 40px;
    }

    .hm-categories__row { grid-template-columns: 76px minmax(0, 1fr); gap: 16px; }
    .hm-categories__abbr { font-size: 32px; }
}

.hm-categories__proof { margin-top: 56px; gap: 40px; }
.hm-categories__shot { flex: 1.6 1 0; min-width: 0; }

.hm-pullquote {
    flex: 1 1 0;
    min-width: 0;
    margin: 0;
    font-family: $serif;
    font-size: 26px;
    line-height: 1.3;
}

// 5. Monitoring rail
.hm-rail {
    position: relative;
    margin-top: 56px;
}

.hm-rail__line {
    position: absolute;
    left: 0;
    right: 0;
    top: 23px;
    height: 2px;
    background: linear-gradient(90deg, var(--vx-mint), color-mix(in srgb, var(--vx-mint) 15%, transparent));
}

.hm-rail__steps {
    position: relative;
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 28px;
}

.hm-rail__step { display: flex; flex-direction: column; align-items: flex-start; }

.hm-rail__dot {
    width: 48px;
    height: 48px;
    border-radius: 50%;
    box-sizing: border-box;
    display: flex;
    align-items: center;
    justify-content: center;
    font-family: $serif;
    font-size: 24px;
    background: var(--vx-ink-3);
    border: 2px solid var(--vx-mint);
    color: var(--vx-mint);

    &--first { background: var(--vx-mint); color: var(--vx-ink); }
}

.hm-rail__title { margin-top: 20px; }

.hm-rail__headline {
    font-size: 19px;
    font-weight: 600;
    margin: 8px 0;
    color: var(--vx-cream);
}

.hm-rail__desc {
    margin: 0;
    font-size: 15px;
    line-height: 1.55;
    color: color-mix(in srgb, var(--vx-bone) 78%, transparent);
}

.hm-rail__step .hm-lk { margin-top: 10px; }

// 6. AI
.hm-pix-features { margin-top: 28px; gap: 18px; }

// Software Factory band: a live call and the call history flank the line on a wide screen, with the
// copy, the line and the six-step loop in the middle. Below 1280px the phones sit side by side under it.
.hm-sf {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    grid-template-areas: "main main" "left right";
    gap: 56px 32px;
    max-width: 1560px;
    margin: 0 auto;
    padding: 0 40px;
}

.hm-sf__main { grid-area: main; min-width: 0; }
.hm-sf__intro { max-width: 760px; }

.hm-sf__phone {
    min-width: 0;
    width: 100%;
    max-width: 260px;
    margin: 0;

    &--left { grid-area: left; justify-self: end; }
    &--right { grid-area: right; justify-self: start; }

    // Both captures are cut to one shape from the top, so the two frames match in height.
    :deep(.sfsh__item--portrait) { max-width: none; }

    :deep(.ms__frame) {
        padding: 10px;
        border: 0;
        border-radius: 40px;
        background: var(--vx-ink-3);
        box-shadow: 0 30px 60px color-mix(in srgb, var(--vx-ink) 28%, transparent), 0 0 0 1px color-mix(in srgb, var(--vx-ink) 12%, transparent);
    }

    :deep(.ms__img) {
        aspect-ratio: 680 / 1480;
        object-fit: cover;
        object-position: top;
        border-radius: 30px;
    }
}

.hm-sf__caption {
    margin-top: 16px;
    font-size: 14px;
    line-height: 1.5;
    color: var(--vx-fg-muted);

    strong { color: var(--vx-ink); font-weight: 600; }
}

@media (min-width: 1280px) {
    .hm-sf {
        grid-template-columns: clamp(200px, 16vw, 260px) minmax(0, 1fr) clamp(200px, 16vw, 260px);
        grid-template-areas: "left main right";
        align-items: start;
    }

    .hm-sf__phone { max-width: none; padding-top: 72px; }
}

.hm-sf-figure { display: flex; flex-direction: column; gap: 12px; margin-top: 40px; }
.hm-sf-figure__note { margin: 0; font-size: 14px; line-height: 1.6; color: var(--vx-fg-muted); }

.hm-sf-steps {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 28px 32px;
    margin: 44px 0 0;
    padding: 0;
    list-style: none;

    li { padding-top: 16px; border-top: 1px solid $hair; }
}

.hm-sf-steps__n { font-family: var(--font-mono); font-size: 13px; color: $mint-on-light; }
.hm-sf-steps__title { margin: 6px 0; font-size: 16px; font-weight: 600; }
.hm-sf-steps__body { margin: 0; font-size: 15px; line-height: 1.55; color: var(--vx-fg-muted); }
.hm-ai-cards { margin-top: 48px; }

// Strix Call: the five things a call does, with the phone capture beside them. The capture slot draws nothing until its
// file loads, so the text keeps the full width without it.
.hm-call { margin-top: 64px; }
.hm-call__items { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 20px 32px; margin: 24px 0 0; padding: 0; list-style: none; }
@media (max-width: 700px) { .hm-call__items { grid-template-columns: minmax(0, 1fr); } }
.hm-call .hm-lk + .hm-lk { margin-left: 28px; }
.hm-call__items p { margin: 4px 0 0; }
.hm-call__media { flex: 0 0 340px; min-width: 0; }
.hm-call__media:empty { display: none; }
@media (max-width: 900px) { .hm-call__media { flex: 1 1 auto; width: 100%; } }

// 7. Surfaces
.hm-sand-panel {
    background: var(--vx-sand);
    border-radius: 24px;
    padding: 48px;
}

.hm-install {
    flex: 0 1 380px;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 6px;
    padding: 16px 18px;
    border-radius: 12px;
    background: var(--vx-ink);
}

.hm-install__cmd {
    font-family: var(--font-mono);
    font-size: 14px;
    color: var(--vx-mint);
    background: none;
    padding: 0;
}

.hm-install__hint {
    font-size: 12px;
    color: color-mix(in srgb, var(--vx-bone) 60%, transparent);
}

.hm-surfaces { margin-top: 32px; }

@media (min-width: 1100px) {
    .hm-surfaces--5 { grid-template-columns: repeat(5, minmax(0, 1fr)); }
}

// 8. Audience
.hm-audience {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    margin-top: 24px;
    border-top: 2px solid var(--vx-ink);
}

.hm-audience__col {
    padding: 28px 28px 0;
    border-left: 1px solid $hair;

    &:first-child { padding-left: 0; border-left: 0; }
    &:last-child { padding-right: 0; }
}

// 9. Reports
.hm-reports {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    column-gap: 48px;
    margin-top: 48px;
    border-top: 2px solid var(--vx-ink);
}

.hm-reports__row {
    display: flex;
    justify-content: space-between;
    gap: 16px;
    padding: 14px 0;
    border-bottom: 1px solid $hair;
    text-decoration: none;
    color: var(--vx-ink);

    &:hover .hm-reports__title { color: var(--vx-mint-strong); }
}

.hm-reports__title { font-weight: 600; }

.hm-reports__std {
    font-family: var(--font-mono);
    font-size: 12px;
    color: var(--vx-fg-muted);
    text-align: right;
}

// 10. Why now
.hm-quotes {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    margin-top: 48px;
}

.hm-quotes__item {
    display: block;
    padding: 32px 32px 32px 0;
    border-top: 1px solid var(--vx-mint-20);
    text-decoration: none;

    &:nth-child(even) {
        padding: 32px 0 32px 32px;
        border-left: 1px solid var(--vx-mint-20);
    }

    &:hover .hm-quotes__text { color: var(--vx-white); }
}

.hm-quotes__tag {
    font-family: var(--font-mono);
    font-size: 12px;
    color: var(--vx-mint);
}

.hm-quotes__text {
    font-family: $serif;
    font-size: 30px;
    line-height: 1.2;
    margin: 12px 0 14px;
    color: var(--vx-cream);
}

.hm-quotes__answer {
    font-size: 14px;
    color: var(--vx-mint);
}

// 11. Malscan and SOC
.hm-h2--balance { text-wrap: balance; }
.hm-ruled-grid { margin-top: 48px; row-gap: 32px; }

.hm-malscan-feeds {
    display: flex;
    flex-wrap: wrap;
    gap: 20px 40px;
    align-items: center;
    justify-content: space-between;
    margin-top: 48px;
    padding: 24px 28px;
    border-radius: 14px;
    background: var(--vx-sand);

    p { max-width: 62ch; margin: 0; font-size: 16px; line-height: 1.55; }
    a { font-size: 15px; font-weight: 600; color: var(--vx-ink); text-decoration: underline; }
}

.hm-malscan-feeds__links { display: flex; flex-wrap: wrap; gap: 12px 24px; }

.hm-ruled-link {
    display: block;
    padding-top: 14px;
    border-top: 2px solid var(--vx-ink);
    text-decoration: none;
    color: var(--vx-ink);

    &:hover .hm-item-title { color: var(--vx-mint-strong); }
}

// 12. Enterprise
.hm-pillars {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    margin-top: 40px;
}

.hm-pillars__item {
    padding: 20px;
    border-top: 1px solid var(--vx-mint-20);

    &:first-child { padding-left: 0; }
    &:last-child { padding-right: 0; }
}

.hm-enterprise__change { margin-top: 56px; gap: 48px; }

.hm-figures {
    display: flex;
    gap: 28px;
    flex-wrap: wrap;
    margin-top: 24px;
}

.hm-figures__label {
    display: block;
    margin-top: 4px;
    font-size: 13px;
    color: color-mix(in srgb, var(--vx-bone) 70%, transparent);
}

.hm-tour { margin-top: 64px; }

.hm-tour__head {
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    gap: 16px;
    flex-wrap: wrap;
}

.hm-tour__grid { margin-top: 18px; }

.hm-tour__item {
    display: block;
    text-decoration: none;

    .hm-frame { aspect-ratio: 16 / 10; }
    .hm-frame img { height: 100%; object-fit: cover; object-position: top left; }

    &:hover .hm-tour__label { color: var(--vx-mint); }
}

.hm-tour__label {
    display: block;
    margin-top: 10px;
    font-weight: 600;
    font-size: 14px;
    color: var(--vx-cream);
}

// 13-15. VDB, open source, reachability
.hm-trio { align-items: stretch; }

.hm-trio__card {
    display: flex;
    flex-direction: column;
    gap: 12px;
    padding: 28px;
    border-radius: 18px;
    background: var(--vx-white);
    border: 1px solid $hair-soft;

    &--dark { background: var(--vx-ink); border-color: var(--vx-ink); color: var(--vx-bone); }
}

.hm-trio__head {
    display: flex;
    justify-content: space-between;
    align-items: center;

    img { width: 28px; height: 28px; }
}

.hm-trio__desc {
    margin: 0;
    font-size: 14px;
    line-height: 1.55;
    color: var(--vx-fg-muted);

    &--on-dark { color: color-mix(in srgb, var(--vx-bone) 80%, transparent); }
}

.hm-trio__cmd {
    display: block;
    padding: 10px 12px;
    border-radius: 8px;
    background: var(--vx-ink);
    color: var(--vx-mint);
    font-family: var(--font-mono);
    font-size: 12px;
    overflow-x: auto;
    white-space: nowrap;
}

.hm-trio__chips {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
}

.hm-chip {
    padding: 4px 9px;
    border-radius: var(--radius-pill);
    font-family: var(--font-mono);
    font-size: 11px;
    color: var(--vx-ink);

    &--mint {
        background: var(--vx-mint-12);
        color: color-mix(in srgb, var(--vx-mint-strong) 70%, var(--vx-ink));
    }

    &--sand { background: var(--vx-sand-30); }
    &--green { background: color-mix(in srgb, var(--vx-mint-light) 15%, transparent); }
    &--plain { background: var(--vx-ink-05); color: var(--vx-fg-muted); }
}

.hm-surface {
    display: flex;
    flex-direction: column;
    gap: 10px;
    min-width: 0;

    > .hm-card { flex: 1; }
}

.hm-surface__docs { align-self: flex-start; font-size: 14px; }

.hm-trio__links {
    display: flex;
    gap: 14px;
    flex-wrap: wrap;
    margin-top: auto;
}

// 16. Together
.hm-together {
    max-width: 900px;
    text-align: center;

    .hm-lede { margin-inline: auto; }
    .hm-lede + .hm-lede { margin-top: 14px; }
}

// On-Prem
.hm-h2--onprem { max-width: 22ch; text-wrap: balance; }

.hm-onprem {
    display: grid;
    gap: 24px;
    margin-top: 56px;
    padding: 32px;
    border: 1px solid var(--vx-mint-40);
    border-radius: 18px;
}

.hm-onprem__stores { display: grid; gap: 12px; }
.hm-onprem__options { gap: 12px; }

.hm-onprem__node {
    padding: 16px 18px;
    border: 1px solid color-mix(in srgb, var(--vx-bone) 20%, transparent);
    border-radius: 10px;
    background: var(--vx-ink-2);

    &--option {
        background: transparent;
        border: 1px dashed color-mix(in srgb, var(--vx-bone) 40%, transparent);
    }
}

// 17. FAQ
.hm-faq { margin-top: 36px; gap: 28px 48px; }

.hm-faq__q {
    margin: 0 0 8px;
    font-size: 18px;
    font-weight: 600;
}

.hm-faq__a {
    margin: 0;
    font-size: 15px;
    line-height: 1.6;
    color: var(--vx-fg-muted);

    a { color: var(--vx-mint-strong); }
}

// 18. Closing CTA
.hm-cta {
    background: linear-gradient(var(--vx-ink) 0%, var(--vx-ink-2) 100%);
    color: var(--vx-bone);
}

.hm-cta__inner {
    text-align: center;

    .hm-h2 { margin-top: 16px; }
    .hm-lede { max-width: 640px; margin: 18px auto 0; }

    em { font-style: italic; color: var(--vx-mint); }
}

.hm-cta__pix { width: 84px; height: auto; }

// ============================================
// Responsive
// ============================================
@media (max-width: 980px) {
    .hm-split {
        flex-direction: column;
        align-items: stretch;
    }

    .hm-categories__intro,
    .hm-broker__shot,
    .hm-broker__points,
    .hm-split > .hm-term,
    .hm-install { flex: 0 1 auto; }

    .hm-flow { grid-template-columns: minmax(0, 1fr); }
    .hm-flow__arrow { transform: rotate(90deg); }

    .hm-g3,
    .hm-g4,
    .hm-pillars,
    .hm-rail__steps { grid-template-columns: repeat(2, minmax(0, 1fr)); }

    .hm-rail__line { display: none; }

    .hm-pillars__item { padding: 20px 20px 20px 0; }

    .hm-audience { grid-template-columns: minmax(0, 1fr); }

    .hm-audience__col {
        padding: 28px 0 0;
        border-left: 0;
    }

    .hm-h2 { font-size: 42px; }

    .hm-sf-steps { grid-template-columns: repeat(2, minmax(0, 1fr)); }

    .hm-float-badge { left: 12px; }
}

@media (max-width: 640px) {
    .hm-wrap { padding: 0 16px; }
    .hm-section { padding-top: 72px; padding-bottom: 72px; }
    .hm-section--flush-top { padding-top: 0; }

    .hm-g2,
    .hm-g3,
    .hm-g4,
    .hm-pillars,
    .hm-rail__steps,
    .hm-reports,
    .hm-quotes { grid-template-columns: minmax(0, 1fr); }

    .hm-quotes__item,
    .hm-quotes__item:nth-child(even) {
        padding: 24px 0;
        border-left: 0;
    }

    .hm-h2,
    .hm-h2--sm { font-size: 34px; }

    .hm-h3--lg { font-size: 32px; }
    .hm-quotes__text { font-size: 24px; }

    .hm-fw-panel { padding: 40px 20px; border-radius: 16px; }
    .hm-sand-panel { padding: 28px 20px; }
    .hm-onprem { padding: 18px; }

    .hm-categories__row { grid-template-columns: 84px minmax(0, 1fr); gap: 14px; }
    .hm-categories__abbr { font-size: 30px; }

    .hm-float-badge { position: static; margin-top: 16px; }

    .hm-sf { padding: 0 16px; gap: 40px 16px; }
    .hm-sf-steps { grid-template-columns: minmax(0, 1fr); }
    .hm-sf__phone :deep(.ms__frame) { padding: 6px; border-radius: 26px; }
    .hm-sf__phone :deep(.ms__img) { border-radius: 20px; }
}

@media (prefers-reduced-motion: reduce) {
    .hm-btn,
    .hm-card { transition: none; }

    .hm-btn:hover,
    .hm-card:hover { transform: none; }
}
</style>
