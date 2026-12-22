<script setup lang="ts">
import { urlFor } from '@/url-map'
// Keleustes Sandbox: the machine the Software Factory runs on (a hosted Belai machine). The SSR copy of this page is in
// src/ssr/pages.ts (pixSandbox) and must say the same things. Prices show in
// the size picker (PixSandboxBuyDialog), the same one /pricing opens.
import PixSandboxBuyDialog from '@/components/pricing/PixSandboxBuyDialog.vue'
import SeoPageLayout from '@/components/SeoPageLayout.vue'
import { rotateWindow } from '@/lib/heroPipeline'
import { useGA4 } from '@shared/ga4-client'
import { PIX_SANDBOX_FROM_PRICE, pixSandboxCheckoutPath, pixSandboxFromLine } from '@shared/pix-sandbox-sizes'
import { SF_START } from '@shared/software-factory'
import { computed, nextTick, onMounted, onUnmounted, ref } from 'vue'
import MarketingShowcase, { type ShowcaseShot } from '@/components/marketing/marketing-showcase.vue'
import MkBand from '@/components/marketing/mk-band.vue'
import MkCta from '@/components/marketing/mk-cta.vue'
import MkHero from '@/components/marketing/mk-hero.vue'
import { DOCS } from '@/shared/docs-links'

const sandboxShots: ShowcaseShot[] = [
    { name: 'belai-sessions-spot', width: 2400, height: 1688, alt: 'The Sessions page of the Belai console. Counts of workers, self-hosted, Keleustes Sandbox, TUI and ACP sessions sit above tiles for tokens, sessions, median length and agents, with a live list of running agents and recent sessions.' },
]
const ga4 = useGA4()

const logos = {
    typesafe: '/images/pix-sandbox/typesafe-white.svg',
    cloudflare: '/images/pix-sandbox/cloudflare.svg',
    nix: '/images/pix-sandbox/nix.svg',
}

// "Start a sandbox" opens the size picker, which goes on to Stripe Checkout.
// The href is the fallback for a new tab or no script: Small, straight to checkout.
const buyLink = urlFor(pixSandboxCheckoutPath('small'))
const sandboxPicker = ref(false)

// ─── Hero pipeline ──────────────────────────────────────────────────────────
// Agent activity flows in, passes one of the four gates, and leaves as a
// decision. Illustrative and aria-hidden; the activity strip shows the next
// items of the same pool the decision rows are cycling through.
type Gate = 'jev' | 'aif' | 'pkg' | 'egr'
interface Decision { gate: Gate, accent: 'pass' | 'warn' | 'block', subject: string, label: string }

const gates: { id: Gate, label: string, short: string }[] = [
    { id: 'jev', label: 'System One', short: 'SYS' },
    { id: 'aif', label: 'AI Firewall', short: 'AIF' },
    { id: 'pkg', label: 'Package Firewall', short: 'PKG' },
    { id: 'egr', label: 'Egress', short: 'EGR' },
]
const gateShort = (g: Gate) => gates.find(x => x.id === g)?.short ?? ''

const decisionPool: readonly Decision[] = [
    { gate: 'jev', accent: 'pass', subject: 'Read internal/auth/session.go', label: 'System One: proceed' },
    { gate: 'pkg', accent: 'block', subject: 'npm install event-stream@3.3.6', label: 'Package Firewall: malware' },
    { gate: 'aif', accent: 'pass', subject: 'model call, claude-sonnet', label: 'AI Firewall: key from the vault' },
    { gate: 'egr', accent: 'warn', subject: 'metrics.sdk-vendor.io', label: 'Egress: refused by your policy' },
    { gate: 'jev', accent: 'warn', subject: 'WebFetch docs.example.dev', label: 'System One: withheld, injection' },
    { gate: 'pkg', accent: 'pass', subject: 'pip install flask==3.0.3', label: 'Package Firewall: allowed' },
    { gate: 'aif', accent: 'block', subject: 'prompt holding an AWS secret key', label: 'AI Firewall: blocked pattern' },
    { gate: 'egr', accent: 'pass', subject: 'api.github.com', label: 'Egress: allowed host' },
    { gate: 'pkg', accent: 'block', subject: 'go get golang.org/x/net@v0.14.0', label: 'Package Firewall: EPSS 0.97' },
    { gate: 'jev', accent: 'pass', subject: 'Bash go test ./...', label: 'System One: proceed' },
]

const heroTick = ref(0)
let heroTimer: ReturnType<typeof setInterval> | null = null
const decisionRows = computed(() => rotateWindow(decisionPool, heroTick.value, 4))
const activity = computed(() => rotateWindow(decisionPool, heroTick.value + 4, 3))
const activeGate = computed(() => decisionRows.value[decisionRows.value.length - 1]?.gate)

// ─── Terminals ──────────────────────────────────────────────────────────────
// Each line is a list of [class, text] runs. Lines type in one after another
// once the window scrolls into view.
type Run = [string, string]
type Line = Run[]

const launchLines: Line[] = [
    [['t-ok', '✓ '], ['', 'image verified     '], ['t-dim', 'belai 3f9c1a2b… vulnetix 8d0e44c7…']],
    [['t-ok', '✓ '], ['', 'System One         '], ['t-dim', 'classifier ready']],
    [['t-ok', '✓ '], ['', 'AI Firewall        '], ['t-dim', 'provider keys in the vault']],
    [['t-ok', '✓ '], ['', 'installed python   '], ['t-dim', 'signed cache, 412 MiB']],
    [['t-ok', '✓ '], ['', 'Package Firewall   '], ['t-dim', 'pypi, npm, go']],
    [['t-ok', '✓ '], ['', 'egress policy      '], ['t-dim', 'deny all except 6 hosts']],
    [['t-ok', '✓ '], ['', 'cloned acme/api    '], ['t-dim', 'main, 71 MiB']],
    [['t-cmd', '● '], ['', 'host online        '], ['t-dim', 'ready for sessions']],
]

const nixLines: Line[] = [
    [['t-prompt', '$ '], ['t-cmd', 'nix build .#image']],
    [['t-dim', '/nix/store/q7m2…-pix-sandbox-image.tar.gz']],
    [],
    [['t-prompt', '$ '], ['t-cmd', 'nix build .#image --rebuild']],
    [['t-ok', '✓ same store path, the build is reproducible']],
    [],
    [['t-prompt', '$ '], ['t-cmd', 'nix build .#sbom']],
    [['t-ok', '✓ sbom.cdx.json   '], ['t-dim', 'CycloneDX']],
    [['t-ok', '✓ sbom.spdx.json  '], ['t-dim', 'SPDX']],
    [],
    [['t-dim', '# on every boot, before Belai starts']],
    [['t-ok', '✓ belai     '], ['t-dim', 'sha256 3f9c1a2b… matches the pin']],
    [['t-ok', '✓ vulnetix  '], ['t-dim', 'sha256 8d0e44c7… matches the pin']],
]

const guardLines: Line[] = [
    [['t-ok', '✓ '], ['', 'AI Firewall  '], ['t-dim', 'claude-sonnet via guardrails.vulnes.is']],
    [['t-ok', '✓ '], ['', 'System One   '], ['t-dim', 'Read internal/auth/session.go: proceed']],
    [['t-ok', '✓ '], ['', 'System One   '], ['t-dim', 'Bash go test ./...: proceed']],
    [],
    [['t-warn', '⊘ '], ['', 'System One   '], ['t-warn', 'WebFetch docs.example.dev: withheld']],
    [['t-dim', '  prompt injection in the page text']],
    [],
    [['t-err', '✕ '], ['', 'AI Firewall  '], ['t-err', 'request blocked']],
    [['t-dim', '  pattern: AWS secret access key in the prompt']],
    [],
    [['t-ok', '✓ '], ['', 'AI Firewall  '], ['t-dim', 'PII redacted, 2 email addresses']],
]

const packageLines: Line[] = [
    [['t-prompt', '$ '], ['t-cmd', 'npm install event-stream@3.3.6']],
    [['t-err', '403 Forbidden, blocked by policy']],
    [['t-dim', '  Package is flagged as known malware']],
    [],
    [['t-prompt', '$ '], ['t-cmd', 'pip install flask==0.5']],
    [['t-err', '426 Upgrade Required, blocked by policy']],
    [['t-dim', '  CVSS 9.8 meets threshold 8.0']],
    [],
    [['t-prompt', '$ '], ['t-cmd', 'go get golang.org/x/net@v0.14.0']],
    [['t-err', '403 Forbidden, blocked by policy']],
    [['t-dim', '  EPSS 0.97, actively exploited']],
    [],
    [['t-prompt', '$ '], ['t-cmd', 'go get golang.org/x/net@v0.17.0']],
    [['t-ok', 'go: upgraded golang.org/x/net v0.14.0 => v0.17.0']],
]

// ─── Sections ───────────────────────────────────────────────────────────────
const mapRows: { gate: string, logo?: string, note: string, dest: string }[] = [
    { gate: 'Clef and Jev', logo: logos.typesafe, note: 'included', dest: 'Cloudflare Workers AI or TypeSafe, no key on the machine' },
    { gate: 'AI Firewall', note: 'guardrails.vulnes.is', dest: 'Model providers, keys from the vault' },
    { gate: 'Package Firewall', note: 'packages.vulnes.is', dest: 'npm, PyPI, crates.io, Go, Maven and more' },
    { gate: 'Egress firewall', note: 'per hostname', dest: 'Only the hosts you allow' },
]

const steps = [
    { title: 'Start a sandbox', body: 'Name it in the Resolve Platform. The machine is created as soon as checkout completes.' },
    { title: 'Choose repositories', body: 'Public GitHub repositories, or private ones through the Vulnesis GitHub App, by branch.' },
    { title: 'Pick languages', body: 'Toolchains and language servers, plus any nixpkgs package, from the signed cache.' },
    { title: 'Launch', body: 'The image is verified, the firewalls go up, your repositories are cloned and Belai comes online.' },
    { title: 'Run the Software Factory', body: 'Agents, crews, workflows and board cards run on the machine from the Software Factory pages, and each run keeps its trace and its evidence.' },
]

const jevBullets = [
    'Reads prompts, file contents, web pages and tool output before the model sees them',
    'Catches prompt injection, jailbreaks and instructions hidden in repository text',
    'The API key is added at the network edge, for TypeSafe\'s endpoint alone, so the machine holds only a placeholder',
    'Belai\'s own classifier steps in for any call Jev cannot answer, so work carries on',
]

const jevKeySteps = [
    { text: 'The sandbox sends a request with a placeholder', hot: false },
    { text: 'The Cloudflare edge checks it belongs to this sandbox', hot: false },
    { text: 'The real key is added for that one request', hot: true },
    { text: 'Jev answers, and Belai acts on the verdict', hot: false },
]

const cfBullets = [
    'One container per sandbox, with nothing shared between customers',
    'Three sizes: Small runs 1 web session and 7 agents, Medium 2 and 14, Large 4 and 28',
    'Change size from billing; a running sandbox waits for its agents to finish, then restarts on the new size',
    'Starts with the internet off, then opens only the hosts your policy allows',
    'Reached through the Resolve Platform alone, with no SSH and no open port',
]

const cfSpecs = [
    { n: '1 to 4', l: 'vCPU, dedicated' },
    { n: '4 to 12 GiB', l: 'memory' },
    { n: '20 GB', l: 'disk' },
    { n: '100', l: 'agents at most', dark: true },
]

const nixBullets = [
    'Belai and the Vulnesis CLI are fetched by the SHA-256 their releases publish',
    'Every package comes from one pinned nixpkgs revision',
    'Language packs install as signed closures from the binary cache, with nothing compiled on the machine',
    'Python, Node.js, Go, Rust, Java, Ruby, C and C++, .NET, Zig, Dart and cloud CLIs, plus any nixpkgs package',
]

const aifBullets = [
    'Provider keys sync from the Resolve Platform straight into the firewall vault and stay off the machine',
    'Blocked patterns, PII redaction, model allowlists and spend limits from your firewall policy',
    'Belai\'s permission rules, OS sandbox and classifier stay on for every session on the machine',
    'Every decision appears in the session transcript, live in the Resolve Platform',
]

const pkgBullets = [
    'Known malicious packages, typosquats and compromised maintainer releases are refused',
    'Versions with known exploited, weaponised or high EPSS vulnerabilities are blocked by your thresholds',
    'npm, PyPI, Cargo, Go, Maven, NuGet, RubyGems and more, set up for each installed language',
    'Every block explains itself, so the agent can choose a safe version and carry on',
]

const egressRows: { host: string, req: string, refused: string, action: 'always' | 'Allow' | 'Deny' }[] = [
    { host: 'api.typesafe.ai', req: '3,906', refused: '0', action: 'always' },
    { host: 'guardrails.vulnes.is', req: '1,284', refused: '0', action: 'always' },
    { host: 'packages.vulnes.is', req: '412', refused: '0', action: 'always' },
    { host: 'api.github.com', req: '57', refused: '0', action: 'Allow' },
    { host: 'metrics.sdk-vendor.io', req: '22', refused: '22', action: 'Deny' },
    { host: 'api.example.net', req: '3', refused: '3', action: 'Deny' },
]

const egressBullets = [
    { strong: 'Log mode', text: 'records everything while you learn what a project needs' },
    { strong: 'Deny mode', text: 'refuses every host except the ones you allow' },
    { strong: '', text: 'The System One models, the AI Firewall and the Package Firewall stay reachable in both modes' },
    { strong: '', text: 'A package or SDK phoning home shows up as a host you never asked for' },
]

const chainTiles = [
    { code: 'flake.lock', title: 'Pinned inputs', body: 'nixpkgs is fixed to one revision, so every package has a known source.' },
    { code: 'checksums.txt', title: 'Release checksums', body: 'Belai and the Vulnesis CLI are pinned to the SHA-256 in their releases.' },
    { code: '--rebuild', title: 'Reproducible builds', body: 'Each image is built twice and ships only when both builds give the same hash.' },
    { code: 'sbom.cdx.json · sbom.spdx.json', title: 'Published SBOMs', body: 'CycloneDX and SPDX for the full image closure, ready for your own scanner.' },
    { code: '/etc/pix/checksums.json', title: 'Checked on boot', body: 'The sandbox hashes its binaries against the pins before Belai starts.' },
    { code: '--max-jobs 0', title: 'Signed packages only', body: 'Language packs install from the signed binary cache, with nothing built on the machine.' },
]

const languages = ['Python', 'Node.js', 'Go', 'Rust', 'Java', 'Ruby', 'C and C++', '.NET', 'Zig', 'Dart', 'Bash', 'Cloud CLIs', 'Screenshot']

const cta = (location: string, text: string) =>
    ga4.trackEvent('cta_click', { button_location: location, button_text: text, page: 'pix-sandbox' })

const buy = (location: string): void => {
    cta(location, 'Start a sandbox')
    sandboxPicker.value = true
}

// ─── Lifecycle ──────────────────────────────────────────────────────────────
const observeReveal = () => {
    const observer = new IntersectionObserver(entries => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('revealed')
                observer.unobserve(entry.target)
            }
        })
    }, { threshold: 0.1, rootMargin: '0px 0px -50px 0px' })

    document.querySelectorAll('.reveal-on-scroll').forEach(el => observer.observe(el))
}

onMounted(() => {
    ga4.trackPageView('/features/keleustes-sandbox')
    nextTick(() => observeReveal())

    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches)
        heroTimer = setInterval(() => { heroTick.value++ }, 2200)

    const script = document.createElement('script')

    script.type = 'application/ld+json'
    script.textContent = JSON.stringify({
        '@context': 'https://schema.org',
        '@graph': [
            {
                '@type': 'SoftwareApplication',
                '@id': 'https://www.vulnes.is/features/keleustes-sandbox#software',
                name: 'Vulnesis Keleustes Sandbox',
                applicationCategory: 'DeveloperApplication',
                operatingSystem: 'Cloud',
                featureList: [
                    'Belai on a dedicated Cloudflare Sandbox container, always on',
                    'System One decision models on every call, included',
                    'Reproducible Nix image with pinned checksums and CycloneDX and SPDX SBOMs',
                    'Vulnesis AI Firewall and Belai guardrails on every session',
                    'Vulnesis Package Firewall for every installed language, with the Package Firewall add-on',
                    'Egress firewall per hostname, with a log mode and a deny mode',
                    'Public GitHub repositories and private ones through the Vulnesis GitHub App',
                    'The machine the Vulnesis Software Factory runs on: agents, crews, workflows and board cards',
                ],
                creator: { '@id': 'https://www.vulnes.is/#organization' },
            },
        ],
    })
    document.head.appendChild(script)
})

onUnmounted(() => {
    if (heroTimer) clearInterval(heroTimer)

    const script = document.head.querySelector('script[type="application/ld+json"]')

    if (script) script.remove()
})
</script>

<template>
    <SeoPageLayout
        title="Keleustes Sandbox, the cloud machine behind the Software Factory"
        description="The isolated cloud machine the Vulnesis Software Factory runs agents on: a reproducible Nix image with published SBOMs, AI, Package and Egress firewalls, and System One decisions on every call. 1 to 4 vCPU, 20 GB disk."
        keywords="Keleustes Sandbox, Software Factory, cloud machine for AI agents, hosted coding agent, Belai hosted, Cloudflare Sandbox, Nix reproducible image, SBOM, CycloneDX, SPDX, egress firewall, package firewall, AI firewall, System One, AI agent security, supply chain security, GitHub App repositories, secure AI coding environment"
    >
        <div class="pix-page">
            <!-- 1. Hero: activity in, through a gate, decisions out -->
            <MkHero
                eyebrow="Vulnesis Keleustes Sandbox · the machine under the Software Factory"
                :docs-href="DOCS.factorySandboxes"
                docs-label="Keleustes Sandbox docs"
                docs-track="docs_pix_sandbox"
            >
                <template #title>
                    The cloud machine for your agents,<br>
                    guarded on <em>every path out</em>
                </template>
                <template #lede>
                    <p
                        class="mk-hero__lede"
                        itemprop="description"
                    >
                        The Software Factory is what you run: agents, crews and workflows. The Keleustes Sandbox is the
                        machine it runs on, a dedicated container running Belai, the open source coding harness, on Cloudflare Sandbox, built from a
                        reproducible Nix image and wrapped in AI, package and egress firewalls, with System One
                        decisions on every call included. Pick its size, repositories and languages in the Resolve Platform.
                    </p>
                    <div class="built-on">
                        <span class="built-on__label">Built on</span>
                        <img
                            :src="logos.typesafe"
                            alt="TypeSafe AI"
                            class="built-on__typesafe"
                        >
                        <span class="built-on__item"><img
                            :src="logos.cloudflare"
                            alt=""
                            class="built-on__cf"
                        >Cloudflare</span>
                        <span class="built-on__item"><img
                            :src="logos.nix"
                            alt=""
                            class="built-on__nix"
                        >Nix</span>
                    </div>
                </template>
                <template #actions>
                    <a
                        :href="buyLink"
                        class="mk-hero-btn mk-hero-btn--sand"
                        @click.prevent="buy('hero')"
                    >
                        Start a sandbox
                        <VIcon size="18">
                            mdi-arrow-right
                        </VIcon>
                    </a>
                    <RouterLink
                        to="/pricing"
                        class="mk-hero-btn mk-hero-btn--mint"
                        @click="cta('hero', 'See pricing')"
                    >
                        See pricing
                    </RouterLink>
                    <span class="px-hero-price">{{ pixSandboxFromLine() }}</span>
                </template>
                <template #visual>
                    <div
                        class="px-pipeline"
                        aria-hidden="true"
                    >
                        <div class="px-panel">
                            <span class="px-eyebrow">Agent activity</span>
                            <TransitionGroup
                                name="px-swap"
                                tag="div"
                                class="px-pills"
                            >
                                <span
                                    v-for="a in activity"
                                    :key="a.subject"
                                    class="px-pill"
                                >{{ a.subject }}</span>
                            </TransitionGroup>
                        </div>

                        <div class="px-funnel">
                            <svg
                                class="px-funnel-svg"
                                viewBox="0 0 320 70"
                                preserveAspectRatio="none"
                            >
                                <path d="M40 2 L160 68" />
                                <path d="M120 2 L160 68" />
                                <path d="M200 2 L160 68" />
                                <path d="M280 2 L160 68" />
                            </svg>
                            <span class="px-core">
                                <span class="px-core-ring" />
                                <span class="px-core-logo" />
                            </span>
                        </div>

                        <div class="px-gates">
                            <span
                                v-for="g in gates"
                                :key="g.id"
                                class="px-gate"
                                :class="{ 'px-gate--on': g.id === activeGate }"
                            >
                                <img
                                    v-if="g.id === 'jev'"
                                    :src="logos.typesafe"
                                    alt=""
                                    class="px-gate__logo"
                                >
                                {{ g.label }}
                            </span>
                        </div>

                        <div class="px-output">
                            <span class="px-eyebrow px-eyebrow--out">Decisions</span>
                            <TransitionGroup
                                name="px-row"
                                tag="div"
                                class="px-rows"
                            >
                                <div
                                    v-for="d in decisionRows"
                                    :key="d.subject"
                                    class="px-action"
                                    :class="`px-action--${d.accent}`"
                                >
                                    <span class="px-tier">{{ gateShort(d.gate) }}</span>
                                    <span class="px-action-body">
                                        <span class="px-action-subject">{{ d.subject }}</span>
                                        <span class="px-action-label">{{ d.label }}</span>
                                    </span>
                                </div>
                            </TransitionGroup>
                        </div>
                    </div>
                </template>
            </MkHero>

            <!-- Product screenshots -->
            <MarketingShowcase
                id="in-the-console"
                :shots="sandboxShots"
                tone="sand"
            />

            <!-- 2. The gates, drawn -->
            <MkBand id="gates">
                <div class="mk-panel mk-panel--ink map-panel reveal-on-scroll">
                    <div class="mk-head mk-head--center">
                        <p class="mk-ey mk-ey--mint">
                            Four gates · one sandbox
                        </p>
                        <h2 class="mk-h2 mk-h2--on-dark">
                            Every way out of the machine passes a gate
                        </h2>
                        <p class="mk-lede mk-lede--on-dark">
                            Model calls, package installs and every other request leave the sandbox through a control
                            you set in the Resolve Platform, and a System One model reads what comes back before the model does.
                        </p>
                    </div>
                    <div class="map">
                        <div class="map__src">
                            <span class="map__src-eyebrow">Keleustes Sandbox</span>
                            <span class="map__src-title">belai rc</span>
                            <span class="map__src-body">Your repositories, your languages, Belai's guardrails on.</span>
                            <span class="map__src-tag"><img
                                :src="logos.cloudflare"
                                alt=""
                                class="map__src-cf"
                            >Cloudflare Sandbox</span>
                            <span class="map__src-tag"><img
                                :src="logos.nix"
                                alt=""
                                class="map__src-nix"
                            >Nix image</span>
                        </div>
                        <div class="map__rows">
                            <div
                                v-for="(r, i) in mapRows"
                                :key="r.gate"
                                class="map__row"
                                :style="{ '--i': i }"
                            >
                                <svg
                                    class="map__wire"
                                    viewBox="0 0 40 8"
                                    preserveAspectRatio="none"
                                    aria-hidden="true"
                                ><path d="M0 4 H40" /></svg>
                                <div class="map__gate">
                                    <img
                                        v-if="r.logo"
                                        :src="r.logo"
                                        alt="TypeSafe AI"
                                        class="map__gate-logo"
                                    >
                                    <span class="map__gate-name">{{ r.gate }}</span>
                                    <span class="map__gate-note">{{ r.note }}</span>
                                </div>
                                <svg
                                    class="map__wire"
                                    viewBox="0 0 40 8"
                                    preserveAspectRatio="none"
                                    aria-hidden="true"
                                ><path d="M0 4 H40" /></svg>
                                <div class="map__dest">
                                    {{ r.dest }}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </MkBand>

            <!-- 3. How it works -->
            <MkBand id="how-it-works">
                <div class="mk-head">
                    <p class="mk-ey reveal-on-scroll">
                        How it works
                    </p>
                    <h2 class="mk-h2 reveal-on-scroll">
                        From checkout to a running host in one launch
                    </h2>
                    <p class="mk-lede reveal-on-scroll">
                        Everything is set up from the Resolve Platform. The sandbox is ready when your first repository is, and the Software Factory runs on it from there.
                    </p>
                </div>
                <ol class="steps reveal-on-scroll">
                    <li
                        v-for="(s, i) in steps"
                        :key="s.title"
                        class="step"
                        :style="{ '--i': i }"
                    >
                        <span class="step__num">{{ i + 1 }}</span>
                        <h3>{{ s.title }}</h3>
                        <p>{{ s.body }}</p>
                    </li>
                </ol>
                <div class="launch-term">
                    <div class="terminal-window reveal-on-scroll">
                        <div class="terminal-bar">
                            <i /><i /><i />
                            <span class="terminal-url">Launch activity, as the Resolve Platform shows it</span>
                        </div>
                        <pre class="terminal-body"><code><span
                            v-for="(line, i) in launchLines"
                            :key="i"
                            class="tline"
                            :style="{ '--i': i }"
                        ><span
                            v-for="(run, j) in line"
                            :key="j"
                            :class="run[0]"
                        >{{ run[1] }}</span></span></code></pre>
                    </div>
                </div>
            </MkBand>

            <!-- 4. Jev -->
            <MkBand
                id="jev"
                tone="ink"
            >
                <div class="mk-split">
                    <div class="mk-split__text">
                        <p class="mk-ey mk-ey--mint reveal-on-scroll">
                            Clef and Jev · included
                        </p>
                        <h2 class="mk-h2 mk-h2--on-dark reveal-on-scroll">
                            Clef and Jev decide every call, both included
                        </h2>
                        <p class="mk-lede mk-lede--on-dark reveal-on-scroll">
                            Clef from Cloudflare and Jev from TypeSafe are security models built for one job: judging
                            whether the text an agent is about to act on is safe. On a Keleustes Sandbox one of them is
                            Belai's classifier from the first session. Clef is the default and runs on Cloudflare
                            Workers AI, so no Cloudflare key exists on the machine. Switch a sandbox to Jev from its
                            launch settings, or to Tev1 from Together AI once you add your own Together key.
                        </p>
                        <ul class="feature-bullets feature-bullets--light reveal-on-scroll">
                            <li
                                v-for="b in jevBullets"
                                :key="b"
                            >
                                <VIcon size="18">
                                    mdi-check
                                </VIcon>{{ b }}
                            </li>
                        </ul>
                        <a
                            href="https://belai.vulnes.is/#jev"
                            target="_blank"
                            rel="noopener noreferrer"
                            class="mk-lk mk-lk--mint reveal-on-scroll"
                            @click="cta('jev', 'How Belai uses Jev')"
                        >How Belai uses Jev →</a>
                    </div>
                    <div class="mk-split__media">
                        <div class="info-card reveal-on-scroll">
                            <div class="info-card__head">
                                <img
                                    :src="logos.typesafe"
                                    alt="TypeSafe AI"
                                    class="info-card__logo"
                                >
                                <span class="badge-included">Included</span>
                            </div>
                            <span class="info-card__eyebrow">Where the key lives</span>
                            <ol class="key-steps">
                                <li
                                    v-for="(s, i) in jevKeySteps"
                                    :key="s.text"
                                    :class="{ 'key-steps__hot': s.hot }"
                                    :style="{ '--i': i }"
                                >
                                    <span class="key-steps__n">0{{ i + 1 }}</span>{{ s.text }}
                                </li>
                            </ol>
                            <p class="info-card__foot">
                                A copied disk or a dumped environment holds nothing that works anywhere else.
                            </p>
                        </div>
                    </div>
                </div>
            </MkBand>

            <!-- 5. Cloudflare Sandbox -->
            <MkBand id="cloudflare">
                <div class="mk-split mk-split--reverse">
                    <div class="mk-split__text">
                        <p class="mk-ey reveal-on-scroll">
                            Cloudflare
                        </p>
                        <h2 class="mk-h2 reveal-on-scroll">
                            A dedicated container that stays on
                        </h2>
                        <p class="mk-lede reveal-on-scroll">
                            Every Keleustes Sandbox is its own container on Cloudflare's network, running around the clock.
                            Software Factory workflows with a schedule trigger fire on time, and a web session starts the moment you open one.
                        </p>
                        <ul class="feature-bullets reveal-on-scroll">
                            <li
                                v-for="b in cfBullets"
                                :key="b"
                            >
                                <VIcon size="18">
                                    mdi-check
                                </VIcon>{{ b }}
                            </li>
                        </ul>
                    </div>
                    <div class="mk-split__media">
                        <div class="spec-card reveal-on-scroll">
                            <div class="spec-card__head">
                                <img
                                    :src="logos.cloudflare"
                                    alt=""
                                    class="spec-card__logo"
                                >Cloudflare Sandbox
                            </div>
                            <div class="spec-grid">
                                <div
                                    v-for="(s, i) in cfSpecs"
                                    :key="s.l"
                                    class="spec"
                                    :class="{ 'spec--dark': s.dark }"
                                    :style="{ '--i': i }"
                                >
                                    <span class="spec__n">{{ s.n }}</span>
                                    <span class="spec__l">{{ s.l }}</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </MkBand>

            <!-- 6. Nix -->
            <MkBand id="nix">
                <div class="mk-split">
                    <div class="mk-split__text">
                        <p class="mk-ey feature-ey reveal-on-scroll">
                            <img
                                :src="logos.nix"
                                alt=""
                                class="feature-ey__logo"
                            >Nix
                        </p>
                        <h2 class="mk-h2 reveal-on-scroll">
                            A reproducible image, built with Nix
                        </h2>
                        <p class="mk-lede reveal-on-scroll">
                            The sandbox image is defined by a pinned Nix flake. The same inputs give the same image,
                            byte for byte, so what runs on your sandbox is exactly what was published.
                        </p>
                        <ul class="feature-bullets reveal-on-scroll">
                            <li
                                v-for="b in nixBullets"
                                :key="b"
                            >
                                <VIcon size="18">
                                    mdi-check
                                </VIcon>{{ b }}
                            </li>
                        </ul>
                    </div>
                    <div class="mk-split__media">
                        <div class="terminal-window reveal-on-scroll">
                            <div class="terminal-bar">
                                <i /><i /><i />
                                <span class="terminal-url">Image build, reproduced</span>
                            </div>
                            <pre class="terminal-body"><code><span
                                v-for="(line, i) in nixLines"
                                :key="i"
                                class="tline"
                                :style="{ '--i': i }"
                            ><span
                                v-for="(run, j) in line"
                                :key="j"
                                :class="run[0]"
                            >{{ run[1] }}</span></span></code></pre>
                        </div>
                    </div>
                </div>
            </MkBand>

            <!-- 7. AI Firewall and guardrails -->
            <MkBand id="ai-firewall">
                <div class="mk-split mk-split--reverse">
                    <div class="mk-split__text">
                        <p class="mk-ey reveal-on-scroll">
                            AI Firewall · Guardrails
                        </p>
                        <h2 class="mk-h2 reveal-on-scroll">
                            Every model call through the AI Firewall
                        </h2>
                        <p class="mk-lede reveal-on-scroll">
                            The Vulnesis AI Firewall is switched on at launch. Model calls pass through it, your
                            provider keys live in its vault, and Belai's guardrails run in every session with nothing
                            to configure.
                        </p>
                        <ul class="feature-bullets reveal-on-scroll">
                            <li
                                v-for="b in aifBullets"
                                :key="b"
                            >
                                <VIcon size="18">
                                    mdi-check
                                </VIcon>{{ b }}
                            </li>
                        </ul>
                        <RouterLink
                            to="/features/ai-firewall"
                            class="mk-btn mk-btn--ink reveal-on-scroll"
                            @click="cta('ai-firewall', 'Explore the AI Firewall')"
                        >
                            Explore the AI Firewall
                            <VIcon size="16">
                                mdi-arrow-right
                            </VIcon>
                        </RouterLink>
                    </div>
                    <div class="mk-split__media">
                        <div class="terminal-window reveal-on-scroll">
                            <div class="terminal-bar">
                                <i /><i /><i />
                                <span class="terminal-url">Session activity, guardrails at work</span>
                            </div>
                            <pre class="terminal-body"><code><span
                                v-for="(line, i) in guardLines"
                                :key="i"
                                class="tline"
                                :style="{ '--i': i }"
                            ><span
                                v-for="(run, j) in line"
                                :key="j"
                                :class="run[0]"
                            >{{ run[1] }}</span></span></code></pre>
                        </div>
                    </div>
                </div>
            </MkBand>

            <!-- 8. Package Firewall -->
            <MkBand
                id="package-firewall"
                tone="ink"
            >
                <div class="mk-split">
                    <div class="mk-split__text">
                        <p class="mk-ey mk-ey--mint reveal-on-scroll">
                            Package Firewall
                        </p>
                        <h2 class="mk-h2 mk-h2--on-dark reveal-on-scroll">
                            Malware and exploitable versions stop at the registry
                        </h2>
                        <p class="mk-lede mk-lede--on-dark reveal-on-scroll">
                            With the Package Firewall add-on, each language you add is pointed at the Vulnesis Package
                            Firewall during launch. Whichever agent runs an install, the firewall decides before a
                            single file reaches the disk. Without the add-on, package managers use their upstream
                            registries.
                        </p>
                        <ul class="feature-bullets feature-bullets--light reveal-on-scroll">
                            <li
                                v-for="b in pkgBullets"
                                :key="b"
                            >
                                <VIcon size="18">
                                    mdi-check
                                </VIcon>{{ b }}
                            </li>
                        </ul>
                        <div class="scenario reveal-on-scroll">
                            <span class="scenario__label">In the Software Factory</span>
                            <p>
                                A crew agent fixing a failing build asks for an older release of a logging library.
                                That version carries malware. The install is refused with the reason, and the agent
                                picks the next safe release.
                            </p>
                        </div>
                        <RouterLink
                            to="/features/package-firewall"
                            class="mk-lk mk-lk--mint reveal-on-scroll"
                            @click="cta('package-firewall', 'Explore the Package Firewall')"
                        >
                            Explore the Package Firewall →
                        </RouterLink>
                    </div>
                    <div class="mk-split__media">
                        <div class="terminal-window reveal-on-scroll">
                            <div class="terminal-bar">
                                <i /><i /><i />
                                <span class="terminal-url">An agent's installs, through the Package Firewall</span>
                            </div>
                            <pre class="terminal-body"><code><span
                                v-for="(line, i) in packageLines"
                                :key="i"
                                class="tline"
                                :style="{ '--i': i }"
                            ><span
                                v-for="(run, j) in line"
                                :key="j"
                                :class="run[0]"
                            >{{ run[1] }}</span></span></code></pre>
                        </div>
                    </div>
                </div>
            </MkBand>

            <!-- 9. Egress firewall -->
            <MkBand id="egress">
                <div class="mk-split mk-split--reverse">
                    <div class="mk-split__text">
                        <p class="mk-ey reveal-on-scroll">
                            Egress Firewall
                        </p>
                        <h2 class="mk-h2 reveal-on-scroll">
                            See every host your agents reach, and decide
                        </h2>
                        <p class="mk-lede reveal-on-scroll">
                            Each request out of the sandbox is decided by hostname. The Resolve Platform lists every host it
                            tried, how often, and how often it was refused, with Allow and Deny one click away.
                        </p>
                        <ul class="feature-bullets reveal-on-scroll">
                            <li
                                v-for="b in egressBullets"
                                :key="b.text"
                            >
                                <VIcon size="18">
                                    mdi-check
                                </VIcon><span><strong v-if="b.strong">{{ b.strong }}</strong> {{ b.text }}</span>
                            </li>
                        </ul>
                    </div>
                    <div class="mk-split__media">
                        <div
                            class="egress reveal-on-scroll"
                            role="img"
                            aria-label="The egress list as the Resolve Platform shows it"
                        >
                            <div class="egress__bar">
                                <span>Egress · acme-builds</span><span class="egress__mode">deny all except allowed</span>
                            </div>
                            <div class="egress__row egress__row--head">
                                <span>Host</span><span class="egress__hide">Requests</span><span>Refused</span><span>Action</span>
                            </div>
                            <div
                                v-for="(r, i) in egressRows"
                                :key="r.host"
                                class="egress__row"
                                :class="{ 'egress__row--deny': r.action === 'Deny' }"
                                :style="{ '--i': i }"
                            >
                                <span class="egress__host">{{ r.host }}</span>
                                <span class="egress__hide">{{ r.req }}</span>
                                <span class="egress__refused">{{ r.refused }}</span>
                                <span :class="`egress__action egress__action--${r.action.toLowerCase()}`">{{ r.action }}</span>
                            </div>
                        </div>
                    </div>
                </div>
            </MkBand>

            <!-- 10. Supply chain -->
            <MkBand
                id="supply-chain"
                tone="ink"
            >
                <div class="mk-head">
                    <p class="mk-ey mk-ey--mint reveal-on-scroll">
                        Supply chain
                    </p>
                    <h2 class="mk-h2 mk-h2--on-dark reveal-on-scroll">
                        Verify every layer yourself
                    </h2>
                    <p class="mk-lede mk-lede--on-dark reveal-on-scroll">
                        Each part of a Keleustes Sandbox traces to a published hash, from the flake that defines it to the
                        binaries that start on boot.
                    </p>
                </div>
                <div class="tiles mk-g3 reveal-on-scroll">
                    <article
                        v-for="(t, i) in chainTiles"
                        :key="t.title"
                        class="tile"
                        :style="{ '--i': i }"
                    >
                        <code class="tile__code">{{ t.code }}</code>
                        <h3>{{ t.title }}</h3>
                        <p>{{ t.body }}</p>
                    </article>
                </div>
            </MkBand>

            <!-- 11. Repositories and languages -->
            <MkBand id="repositories">
                <div class="mk-split mk-split--top">
                    <div class="mk-split__text">
                        <p class="mk-ey reveal-on-scroll">
                            Your code, your tools
                        </p>
                        <h2 class="mk-h2 reveal-on-scroll">
                            Bring your repositories and languages
                        </h2>
                        <p class="mk-lede reveal-on-scroll">
                            Add public GitHub repositories, or private ones through the Vulnesis GitHub App, which
                            hands each clone a short-lived read-only token. The Resolve Platform checks access and disk space
                            before anything is added.
                        </p>
                        <p class="mk-lede reveal-on-scroll">
                            Then pick the languages your projects use. Each comes with its toolchain and language
                            server, and with the Package Firewall add-on its package manager already points at the Package Firewall.
                        </p>
                    </div>
                    <div class="mk-split__media">
                        <div class="langs reveal-on-scroll">
                            <span
                                v-for="(l, i) in languages"
                                :key="l"
                                class="lang"
                                :style="{ '--i': i }"
                            >{{ l }}</span>
                            <span
                                class="lang lang--nix"
                                :style="{ '--i': languages.length }"
                            ><img
                                :src="logos.nix"
                                alt=""
                            >any nixpkgs package</span>
                        </div>
                    </div>
                </div>
            </MkBand>

            <!-- 12. Closing -->
            <MkCta
                id="get-started"
                eyebrow="Keleustes Sandbox"
                :lede="`A guarded machine, a verified image and System One decisions on every call, ready when your first repository is. ${SF_START.note}`"
                location="pix_sandbox_closing"
                :docs-href="DOCS.factorySandboxes"
                docs-label="Keleustes Sandbox documentation"
                docs-track="docs_pix_sandbox_footer"
            >
                <template #title>
                    Run the Software Factory on <em>a machine you can verify</em>
                </template>
                <template #actions>
                    <!-- Free on your own machine first, the sandbox for a buyer with no machine to spare, then a demo (SF_START). -->
                    <RouterLink
                        :to="SF_START.free.to"
                        class="mk-cta__btn mk-cta__btn--sand"
                        @click="cta('closing', SF_START.free.text)"
                    >
                        {{ SF_START.free.text }}
                    </RouterLink>
                    <a
                        :href="buyLink"
                        class="mk-cta__btn mk-cta__btn--ghost"
                        @click.prevent="buy('closing')"
                    >
                        Start a sandbox, from {{ PIX_SANDBOX_FROM_PRICE }} &rarr;
                    </a>
                    <RouterLink
                        :to="SF_START.demo.to"
                        class="mk-cta__btn mk-cta__btn--ghost"
                        @click="cta('closing', SF_START.demo.text)"
                    >
                        {{ SF_START.demo.text }}
                    </RouterLink>
                    <RouterLink
                        to="/pricing"
                        class="mk-cta__btn mk-cta__btn--ghost"
                        @click="cta('closing', 'See pricing')"
                    >
                        See pricing
                    </RouterLink>
                    <RouterLink
                        to="/articles/announcing-keleustes-sandbox"
                        class="mk-cta__btn mk-cta__btn--ghost"
                        @click="cta('closing', 'Read the launch article')"
                    >
                        Read the launch article
                    </RouterLink>
                    <RouterLink
                        to="/features/software-factory"
                        class="mk-cta__btn mk-cta__btn--ghost"
                        @click="cta('closing', 'See the Software Factory')"
                    >
                        See the Software Factory
                    </RouterLink>
                    <a
                        href="https://belai.vulnes.is/#pix"
                        target="_blank"
                        rel="noopener noreferrer"
                        class="mk-cta__btn mk-cta__btn--ghost"
                        @click="cta('closing', 'Read about Belai')"
                    >Read about Belai</a>
                </template>
            </MkCta>
        </div>
        <PixSandboxBuyDialog
            v-model="sandboxPicker"
            source="feature-page"
        />
    </SeoPageLayout>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;

.pix-page {
    @include mk.root;
    @include mk.all;
    @include mk.reveal;
}

// Text on the right on desktop, as the page alternated its feature rows.
.mk-split--reverse {
    flex-direction: row-reverse;

    @media (max-width: mk.$bp-md) { flex-direction: column; }
}

// ─── Hero ───────────────────────────────────────────────────────────────────
.px-hero-price {
    align-self: center;
    font-family: mk.$mono;
    font-size: 15px;
    color: mk.$on-dark-faint;
}

.built-on {
    display: inline-flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 16px 22px;
    margin: -8px 0 32px;
    padding: 14px 18px;
    border-radius: 12px;
    background: mk.ink(30%);
    border: 1px solid var(--vx-hairline-on-dark);

    &__label {
        font-family: mk.$mono;
        font-size: 11px;
        letter-spacing: 0.12em;
        text-transform: uppercase;
        color: mk.$on-dark-faint;
    }
    &__typesafe { height: 21px; width: auto; }
    &__item {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        color: var(--vx-cream);
        font-weight: 600;
    }
    &__cf { height: 22px; width: auto; }
    &__nix { height: 24px; width: 24px; }
}

// Hero pipeline: activity in, through a gate, decisions out. The homepage's hero panel.
.px-pipeline {
    position: relative;
    display: flex;
    flex-direction: column;
    gap: 14px;
    padding: 22px 22px 24px;
    border-radius: 16px;
    background:
        radial-gradient(120% 75% at 50% 0%, var(--vx-mint-08) 0%, transparent 60%),
        color-mix(in srgb, var(--vx-white) 3%, transparent);
    border: 1px solid color-mix(in srgb, var(--vx-white) 8%, transparent);
    box-shadow: mk.$frame-shadow;
}
.px-panel {
    padding: 12px;
    border-radius: 12px;
    background: color-mix(in srgb, var(--vx-white) 3%, transparent);
    border: 1px solid color-mix(in srgb, var(--vx-white) 7%, transparent);
}
.px-eyebrow {
    display: block;
    margin-bottom: 10px;
    color: var(--vx-mint);
    font-family: mk.$mono;
    font-size: 11px;
    letter-spacing: 0.12em;
    text-transform: uppercase;
}
.px-eyebrow--out { text-align: right; color: mk.$on-dark-faint; }
.px-pills {
    position: relative;
    display: flex;
    gap: 6px;
    height: 26px;
    overflow: hidden;
}
.px-pill {
    display: inline-flex;
    align-items: center;
    flex: 1 1 0;
    min-width: 0;
    height: 26px;
    padding: 0 10px;
    border-radius: 999px;
    background: var(--vx-mint-08);
    border: 1px solid var(--vx-mint-30);
    color: var(--vx-white);
    font-family: mk.$mono;
    font-size: 11px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}
.px-funnel { position: relative; height: 70px; }
.px-funnel-svg {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;

    path {
        fill: none;
        stroke: var(--vx-mint-30);
        stroke-width: 1.5;
        stroke-dasharray: 5 9;
        animation: px-flow 1.1s linear infinite;
    }
    path:nth-child(2) { animation-delay: 0.25s; }
    path:nth-child(3) { animation-delay: 0.5s; }
    path:nth-child(4) { animation-delay: 0.75s; }
}
@keyframes px-flow { to { stroke-dashoffset: -14; } }
.px-core {
    position: absolute;
    left: 50%;
    bottom: -14px;
    transform: translateX(-50%);
    display: grid;
    place-items: center;
    width: 54px;
    height: 54px;
    border-radius: 50%;
    background: var(--vx-ink);
}
.px-core-ring {
    position: absolute;
    inset: 0;
    border-radius: 50%;
    border: 1.5px solid var(--vx-mint);
    animation: px-pulse 2.4s ease-out infinite;
}
.px-core-logo {
    width: 30px;
    height: 30px;
    background: var(--vx-mint);
    -webkit-mask: url('/images/vulnesis-logo-white.svg') center / contain no-repeat;
    mask: url('/images/vulnesis-logo-white.svg') center / contain no-repeat;
}
@keyframes px-pulse {
    0% { box-shadow: 0 0 0 0 var(--vx-mint-30); }
    70%, 100% { box-shadow: 0 0 0 15px mk.mint(0%); }
}
.px-gates {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 6px;
    margin-top: 12px;
}
.px-gate {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    height: 32px;
    padding: 0 6px;
    border-radius: 6px;
    border: 1px solid color-mix(in srgb, var(--vx-white) 10%, transparent);
    background: color-mix(in srgb, var(--vx-white) 3%, transparent);
    color: var(--vx-bone-75);
    font-size: 12px;
    font-weight: 600;
    white-space: nowrap;
    overflow: hidden;
    transition: border-color 0.35s ease, background 0.35s ease, color 0.35s ease;

    &--on {
        border-color: var(--vx-mint);
        background: var(--vx-mint-12);
        color: var(--vx-white);
    }
    &__logo { height: 11px; width: auto; }
}
.px-output { display: flex; flex-direction: column; }
.px-rows {
    position: relative;
    display: flex;
    flex-direction: column;
    gap: 7px;
    height: calc(4 * 52px + 3 * 7px);
    overflow: hidden;
}
.px-action {
    display: flex;
    align-items: center;
    flex: 0 0 52px;
    height: 52px;
    gap: 11px;
    padding: 8px 11px;
    border-radius: 10px;
    background: color-mix(in srgb, var(--vx-white) 4%, transparent);
    border: 1px solid color-mix(in srgb, var(--vx-white) 7%, transparent);
    border-left: 3px solid var(--px-accent);
}
.px-action--pass { --px-accent: var(--vx-mint); }
.px-action--warn { --px-accent: var(--vx-sand-amber); }
.px-action--block { --px-accent: var(--vx-coral); }
.px-tier {
    min-width: 32px;
    color: var(--px-accent);
    font-family: mk.$mono;
    font-size: 12px;
    font-weight: 500;
}
.px-action-body { display: flex; flex-direction: column; min-width: 0; }
.px-action-subject {
    color: var(--vx-white);
    font-family: mk.$mono;
    font-size: 12px;
    font-weight: 500;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}
.px-action-label {
    color: var(--vx-bone-75);
    font-size: 12px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}
.px-swap-enter-active,
.px-swap-leave-active,
.px-swap-move { transition: opacity 0.45s ease, transform 0.45s ease; }
.px-swap-enter-from { opacity: 0; transform: translateX(14px); }
.px-swap-leave-to { opacity: 0; transform: translateX(-14px); }
.px-swap-leave-active { position: absolute; }
.px-row-enter-active,
.px-row-leave-active,
.px-row-move { transition: opacity 0.45s ease, transform 0.45s ease; }
.px-row-enter-from { opacity: 0; transform: translateY(10px); }
.px-row-leave-to { opacity: 0; transform: translateY(-10px); }
.px-row-leave-active { position: absolute; width: 100%; }

// ─── Gates map: an ink panel on cream, like the homepage's firewall map ─────
.map-panel { padding: 56px clamp(20px, 4vw, 48px); }
.map {
    display: grid;
    grid-template-columns: minmax(0, 0.8fr) minmax(0, 2fr);
    align-items: stretch;
}
.map__src {
    display: flex;
    flex-direction: column;
    justify-content: center;
    gap: 8px;
    padding: 26px;
    border-radius: 16px;
    background: var(--vx-ink);
    border: 1px solid var(--vx-mint-40);
    color: var(--vx-cream);

    &-eyebrow { font-family: mk.$mono; font-size: 12px; letter-spacing: 0.12em; text-transform: uppercase; color: var(--vx-mint); }
    &-title { font-family: mk.$display; font-weight: 400; font-size: 34px; line-height: 1.1; }
    &-body { font-size: 14px; line-height: 1.55; color: mk.$on-dark-body; margin-bottom: 6px; }
    &-tag { display: inline-flex; align-items: center; gap: 8px; font-size: 13px; color: mk.$on-dark-body; }
    &-cf { height: 16px; width: auto; }
    &-nix { height: 17px; width: 17px; }
}
.map__rows { display: grid; gap: 14px; }
.map__row {
    display: grid;
    grid-template-columns: 36px minmax(0, 1.15fr) 36px minmax(0, 1fr);
    align-items: center;
}
.map__wire {
    width: 100%;
    height: 8px;

    path {
        fill: none;
        stroke: var(--vx-mint);
        stroke-width: 1.5;
        stroke-dasharray: 4 6;
        animation: px-flow 0.9s linear infinite;
        animation-delay: calc(var(--i, 0) * 0.2s);
    }
}
.map__gate {
    display: flex;
    align-items: center;
    gap: 11px;
    min-width: 0;
    padding: 14px 16px;
    border-radius: 12px;
    background: var(--vx-mint-08);
    border: 1px solid var(--vx-mint-30);
    color: var(--vx-cream);

    &-logo { height: 14px; width: auto; }
    &-name { font-weight: 600; white-space: nowrap; }
    &-note {
        margin-left: auto;
        font-family: mk.$mono;
        font-size: 11px;
        color: mk.$on-dark-faint;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
    }
}
.map__dest {
    padding: 14px 16px;
    border-radius: 12px;
    border: 1px dashed mk.bone(25%);
    color: mk.$on-dark-body;
    font-size: 14px;
}

// ─── How it works ───────────────────────────────────────────────────────────
.steps {
    list-style: none;
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
    gap: 28px;
    margin: 0;
    padding: 0;
}
.step {
    position: relative;

    h3 { font-size: 16px; font-weight: 600; color: var(--vx-ink); margin: 0 0 6px; }
    p { font-size: 14px; line-height: 1.6; color: var(--vx-fg-muted); margin: 0; }
}
.step__num {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 48px;
    height: 48px;
    margin: 0 0 14px;
    border-radius: 50%;
    background: var(--vx-ink);
    color: var(--vx-mint);
    font-family: mk.$display;
    font-size: 22px;
}
// Steps pop in one after another when the list scrolls into view.
.steps .step { opacity: 0; transform: translateY(14px); transition: opacity 0.5s ease, transform 0.5s ease; transition-delay: calc(var(--i) * 120ms); }
.steps.revealed .step { opacity: 1; transform: none; }
.launch-term { max-width: 760px; margin: 56px 0 0; }

// ─── Terminals: recessed ink windows, on cream and on ink ───────────────────
.terminal-window {
    border-radius: 12px;
    overflow: hidden;
    background: var(--vx-ink-3);
    border: 1px solid var(--vx-mint-30);
    box-shadow: mk.$frame-shadow;
    font-family: mk.$mono;
    font-size: 13px;
}
.terminal-bar {
    display: flex;
    align-items: center;
    gap: 6px;
    height: 30px;
    padding: 0 12px;
    background: var(--vx-ink-2);

    i { display: block; width: 9px; height: 9px; border-radius: 50%; background: mk.bone(25%); }
}
.terminal-url { margin-left: 8px; font-size: 11px; color: mk.bone(65%); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.terminal-body {
    padding: 20px 22px;
    margin: 0;
    color: var(--vx-bone);
    line-height: 1.7;
    white-space: pre;
    overflow-x: auto;

    code { color: inherit; background: transparent; padding: 0; font-size: inherit; font-family: inherit; }
}
// Lines type in, one after another, once the window is revealed.
.tline { display: block; min-height: 1.7em; opacity: 0; transition: opacity 0.3s ease; transition-delay: calc(0.25s + var(--i) * 110ms); }
.terminal-window.revealed .tline { opacity: 1; }
.t-prompt, .t-ok { color: var(--vx-mint-light); }
.t-cmd { color: var(--vx-mint); font-weight: 500; }
.t-dim { color: mk.$on-dark-faint; }
.t-err { color: var(--vx-coral); }
.t-warn { color: var(--vx-sand-amber); }

// ─── Feature bands ──────────────────────────────────────────────────────────
.feature-ey {
    display: inline-flex;
    align-items: center;
    gap: 8px;

    &__logo { width: 14px; height: 14px; }
}
.feature-bullets {
    list-style: none;
    display: grid;
    gap: 12px;
    margin: 28px 0;
    padding: 0;

    li {
        display: flex;
        align-items: flex-start;
        gap: 10px;
        font-size: 15px;
        line-height: 1.6;
        color: var(--vx-fg-muted);

        .v-icon { flex-shrink: 0; margin-top: 2px; color: var(--vx-mint-strong); }
        strong { color: var(--vx-ink); }
    }
    &--light li {
        color: mk.$on-dark-body;
        .v-icon { color: var(--vx-mint); }
        strong { color: var(--vx-cream); }
    }
}
.scenario {
    margin-bottom: 20px;
    padding: 18px 22px;
    border-radius: 10px;
    background: var(--vx-mint-08);
    border: 1px solid var(--vx-mint-30);

    &__label {
        display: block;
        margin-bottom: 6px;
        font-family: mk.$mono;
        font-size: 11px;
        letter-spacing: 0.12em;
        text-transform: uppercase;
        color: var(--vx-mint);
    }
    p { margin: 0; font-size: 15px; line-height: 1.6; color: mk.$on-dark-body; }
}

// Jev key card, on the ink band.
.info-card {
    padding: 32px;
    border-radius: 16px;
    background: var(--vx-ink-2);
    border: 1px solid var(--vx-hairline-on-dark);

    &__head { display: flex; align-items: center; justify-content: space-between; gap: 16px; margin-bottom: 24px; }
    &__logo { height: 28px; width: auto; }
    &__eyebrow { display: block; margin-bottom: 14px; font-family: mk.$mono; font-size: 11px; letter-spacing: 0.12em; text-transform: uppercase; color: mk.$on-dark-faint; }
    &__foot { margin: 20px 0 0; font-size: 14px; line-height: 1.6; color: mk.$on-dark-body; }
}
.badge-included {
    position: relative;
    overflow: hidden;
    padding: 4px 12px;
    border-radius: 999px;
    background: var(--vx-mint);
    color: var(--vx-ink);
    font-family: mk.$mono;
    font-size: 11px;
    letter-spacing: 0.12em;
    text-transform: uppercase;

    &::after {
        content: '';
        position: absolute;
        inset: 0;
        background: linear-gradient(100deg, transparent 30%, color-mix(in srgb, var(--vx-white) 55%, transparent) 50%, transparent 70%);
        transform: translateX(-100%);
        animation: shine 3.2s ease-in-out infinite;
    }
}
@keyframes shine { 60%, 100% { transform: translateX(100%); } }
.key-steps {
    list-style: none;
    display: grid;
    gap: 10px;
    margin: 0;
    padding: 0;

    li {
        display: flex;
        align-items: center;
        gap: 12px;
        padding: 12px 14px;
        border-radius: 10px;
        background: color-mix(in srgb, var(--vx-white) 4%, transparent);
        border: 1px solid var(--vx-hairline-on-dark);
        color: var(--vx-cream);
        font-size: 14px;
        opacity: 0;
        transform: translateX(-12px);
        transition: opacity 0.45s ease, transform 0.45s ease;
        transition-delay: calc(0.3s + var(--i) * 160ms);
    }

    li.key-steps__hot { background: var(--vx-mint-08); border-color: var(--vx-mint-40); }
}
.key-steps__n { width: 22px; font-family: mk.$mono; font-size: 12px; color: var(--vx-mint); }
.info-card.revealed .key-steps li { opacity: 1; transform: none; }

// Cloudflare spec card: a white card on cream.
.spec-card {
    padding: 32px;
    border-radius: 16px;
    background: var(--vx-white);
    border: 1px solid mk.$hair-soft;

    &__head { display: flex; align-items: center; gap: 12px; margin-bottom: 22px; font-size: 18px; font-weight: 600; color: var(--vx-ink); }
    &__logo { height: 32px; width: auto; }
}
.spec-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
.spec {
    padding: 18px;
    border-radius: 12px;
    background: var(--vx-cream);
    opacity: 0;
    transform: scale(0.96);
    transition: opacity 0.45s ease, transform 0.45s var(--ease-brand);
    transition-delay: calc(0.25s + var(--i) * 120ms);

    &__n { display: block; font-family: mk.$display; font-weight: 400; font-size: 34px; line-height: 1; color: var(--vx-ink); }
    &__l { font-size: 13px; color: var(--vx-fg-muted); }
    &--dark { background: var(--vx-ink); }
    &--dark .spec__n { color: var(--vx-mint); }
    &--dark .spec__l { color: mk.$on-dark-body; }
}
.spec-card.revealed .spec { opacity: 1; transform: none; }

// Egress list, as the console draws it.
.egress {
    overflow: hidden;
    border-radius: 12px;
    background: var(--vx-white);
    border: 1px solid mk.$hair;
    box-shadow: mk.$frame-shadow;
    font-family: mk.$mono;
    font-size: 13px;

    &__bar { display: flex; flex-wrap: wrap; justify-content: space-between; gap: 12px; padding: 14px 18px; background: var(--vx-ink); color: var(--vx-cream); }
    &__mode { color: var(--vx-mint); }
    &__row {
        display: grid;
        grid-template-columns: minmax(0, 1fr) 72px 64px 72px;
        gap: 10px;
        align-items: center;
        padding: 10px 18px;
        border-top: 1px solid var(--vx-ink-08);
        color: var(--vx-ink);
        opacity: 0;
        transform: translateY(6px);
        transition: opacity 0.4s ease, transform 0.4s ease;
        transition-delay: calc(0.25s + var(--i, 0) * 100ms);

        span:not(:first-child) { text-align: right; }
        &--head { border-top: 0; font-size: 11px; letter-spacing: 0.12em; text-transform: uppercase; color: var(--vx-fg-muted); }
        &--deny { background: var(--vx-sand-amber-15); }
    }
    &.revealed .egress__row { opacity: 1; transform: none; }
    &__host { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    &__row--deny .egress__refused { color: color-mix(in srgb, var(--vx-sand-amber) 45%, var(--vx-ink)); font-weight: 500; }
    &__action--always { color: var(--vx-fg-muted); }
    &__action--allow { color: mk.$mint-on-light; font-weight: 500; }
    &__action--deny { color: color-mix(in srgb, var(--vx-coral) 60%, var(--vx-ink)); font-weight: 500; }
}

// ─── Supply chain tiles, on the ink band ────────────────────────────────────
.tile {
    padding: 22px;
    border-radius: 14px;
    background: var(--vx-ink-2);
    border: 1px solid var(--vx-hairline-on-dark);
    opacity: 0;
    transform: translateY(14px);
    transition: opacity 0.5s ease, transform 0.5s ease, border-color 0.3s ease;
    transition-delay: calc(var(--i) * 90ms), calc(var(--i) * 90ms), 0s;

    &:hover { border-color: var(--vx-mint-40); }
    h3 { margin: 10px 0 6px; font-size: 17px; font-weight: 600; color: var(--vx-cream); }
    p { margin: 0; font-size: 14px; line-height: 1.6; color: mk.$on-dark-body; }
}
.tile__code { font-family: mk.$mono; font-size: 13px; color: var(--vx-mint); background: none; padding: 0; }
.tiles.revealed .tile { opacity: 1; transform: none; }

// ─── Repositories and languages ─────────────────────────────────────────────
.langs { display: flex; flex-wrap: wrap; gap: 10px; padding-top: 8px; }
.lang {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 7px 14px;
    border-radius: 999px;
    background: var(--vx-white);
    border: 1px solid mk.$hair;
    color: var(--vx-ink);
    font-size: 14px;
    opacity: 0;
    transform: scale(0.9);
    transition: opacity 0.35s ease, transform 0.35s var(--ease-brand);
    transition-delay: calc(var(--i) * 50ms);

    img { width: 16px; height: 16px; }
    &--nix { background: var(--vx-ink); border-color: var(--vx-ink); color: var(--vx-mint); }
}
.langs.revealed .lang { opacity: 1; transform: none; }

// ─── Responsive and motion ──────────────────────────────────────────────────
@media (max-width: mk.$bp-md) {
    .map { grid-template-columns: minmax(0, 1fr); gap: 16px; }
    .map__row { grid-template-columns: minmax(0, 1fr); gap: 6px; }
    .map__wire { display: none; }
}
@media (max-width: mk.$bp-sm) {
    .egress__row { grid-template-columns: minmax(0, 1fr) 60px 64px; }
    .egress__hide { display: none; }
}

@media (prefers-reduced-motion: reduce) {
    .px-funnel-svg path,
    .px-core-ring,
    .map__wire path,
    .badge-included::after { animation: none; }

    .steps .step,
    .tline,
    .key-steps li,
    .spec,
    .egress__row,
    .tile,
    .lang {
        opacity: 1;
        transform: none;
        transition: none;
    }
}
</style>
