<script setup lang="ts">
import { urlFor } from '@/url-map'
// Launch article: Keleustes Sandbox, the machine the Software Factory runs on (Belai on a machine Vulnesis runs around the clock).
//
// The feature tour is /features/keleustes-sandbox; this is the launch story. The SSR
// copy is in src/ssr/pages.ts (announcingPixSandbox) and must say the same
// things. The SVG illustrations are SMIL and CSS keyframes; under
// prefers-reduced-motion the moving parts (.mover, .flowline, .floaty) stop.
// The band of the Software Factory event stream capture uses SfShots, which draws nothing until its
// file loads, so the band stays hidden (v-show) and the crawler copy needs no line for it.
import MkBand from '@/components/marketing/mk-band.vue'
import MkCta from '@/components/marketing/mk-cta.vue'
import MkHero from '@/components/marketing/mk-hero.vue'
import PixSandboxBuyDialog from '@/components/pricing/PixSandboxBuyDialog.vue'
import SfShots from '@/components/software-factory/sf-shots.vue'
import SeoPageLayout from '@/components/SeoPageLayout.vue'
import { articles } from '@shared/articles'
import { useGA4 } from '@shared/ga4-client'
import { PIX_SANDBOX_SIZES, pixSandboxCheckoutPath, type PixSandboxSizeCard } from '@shared/pix-sandbox-sizes'
import { ref } from 'vue'
import { VDB_SOURCES } from '@shared/marketing-counts'

const article = articles.find(a => a.slug === `announcing-keleustes-sandbox`)

const ga4 = useGA4()
const GA_LABEL = `article_pix_sandbox_launch`

const MARKETING = `https://vulnes.is/marketing/images`

const shots = {
    riskStrategy: `${MARKETING}/risk-strategy-spot-v2-light.webp`,
    campaign: `${MARKETING}/campaign-detail-spot-v2-light.webp`,
    findings: `${MARKETING}/findings-spot-light.webp`,
    graph: `${MARKETING}/graph-v2-light.webp`,
    belaiSite: `${MARKETING}/belai-site-v2-light.webp`,
    featurePage: `/images/screens/pix-sandbox-page.webp`,
}

const eventsShown = ref(false)

const TEA_PRODUCT = `822f8618-0001-52ac-8a78-03b1203b7d07`

// "Start a sandbox" opens the size picker, the same one /features/keleustes-sandbox and
// /pricing use. The href is the fallback for a new tab or no script.
const buyLink = urlFor(pixSandboxCheckoutPath(`small`))
const sandboxPicker = ref(false)

const buy = (location: string): void => {
    ga4.trackInteraction(`start_sandbox_clicked`, `conversion`, `${GA_LABEL}_${location}`)
    sandboxPicker.value = true
}

const track = (action: string): void => {
    ga4.trackInteraction(action, `navigation`, GA_LABEL)
}

const priceLabel = (cents: number): string => `$${Math.round(cents / 100)}`

const sizeSpec = (s: PixSandboxSizeCard): string =>
    `${s.vcpu} vCPU · ${s.memoryGib} GiB · ${s.sessions} web session${s.sessions === 1 ? `` : `s`} · up to ${s.agents} agents`

interface Card { tag: string, title: string, body: string }

const pivotCards: Card[] = [
    { tag: `your strategy`, title: `Fix what the evidence says`, body: `Your own risk prioritization strategy orders the queue, so the crew works the list in the order your rules set.` },
    { tag: `Safe Harbour`, title: `Upgrade to a clean version`, body: `Safe Harbour picks the closest version free of vulnerabilities, exploits, malware and end-of-life, and the Package Firewall agrees with it at install time.` },
    { tag: `rescan evidence`, title: `Closed means rescanned`, body: `A campaign only counts an item finished when a later scan of the same repository confirms it, and the VEX and SARIF evidence travels with the PR.` },
]

const comparison: { need: string, us: string, lab: string }[] = [
    { need: `Intelligence published after the training cutoff`, us: `Live tools over ${VDB_SOURCES} reconciled sources`, lab: `Training snapshot plus web pages` },
    { need: `Exploit maturity, KEV, EPSS and Coalition ESS on every finding`, us: `Yes`, lab: `No` },
    { need: `Malware and exploitable versions refused at install time`, us: `Package Firewall on every package manager`, lab: `No` },
    { need: `Upgrade target chosen for safety`, us: `Safe Harbour, scored on four axes`, lab: `Usually the newest version` },
    { need: `Context across your estate`, us: `Repo map, Tech Stack Graph and indexed scan output`, lab: `The files in one checkout` },
    { need: `Machine you can verify`, us: `Reproducible image, SBOMs, signed provenance, evidence pack`, lab: `Not published` },
    { need: `Choice of model`, us: `13 providers through your own keys`, lab: `The lab's own models` },
    { need: `Security review priced as an extra`, us: `No. The scanners and review are free`, lab: `Often a premium tier` },
]

const egressRows: { host: string, verdict: string, tone: 'always' | 'allow' | 'deny' }[] = [
    { host: `guardrails.vulnes.is`, verdict: `always`, tone: `always` },
    { host: `packages.vulnes.is`, verdict: `always`, tone: `always` },
    { host: `api.github.com`, verdict: `allow`, tone: `allow` },
    { host: `metrics.sdk-vendor.io`, verdict: `deny · 22 refused`, tone: `deny` },
]

const safetyCards: { title: string, body: string }[] = [
    { title: `Sealed context`, body: `Every block of context carries a nonce and a hash. Tool output is cleaned and classified before the model sees it, so instructions hidden in a README stay text.` },
    { title: `A judge for every call`, body: `A System One decision model reads each tool result and approves each risky action before Belai acts, and it is included at no charge.` },
    { title: `Malware stops at install`, body: `Every package manager points at the Vulnesis Package Firewall, which refuses known malware and exploitable versions before a byte downloads, whichever agent asked.` },
    { title: `An image you can verify`, body: `A pinned Nix flake built twice to the same hash, CycloneDX and SPDX SBOMs, SLSA provenance signed with cosign, and a hash check of every binary before Belai starts.` },
    { title: `An evidence pack per launch`, body: `One zip per running instance: a CycloneDX document, a plain-language PDF and SHA256SUMS, stating what ran and how each check turned out.` },
    { title: `Nothing to steal`, body: `The metadata address answers with safe facts and never a credential. Private repositories clone with a short-lived, read-only token from the Vulnesis GitHub App.` },
]

const qolCards: Card[] = [
    { tag: `web`, title: `Sessions from the browser`, body: `Start, follow and prompt any session from the Resolve Platform, on any device.` },
    { tag: `board`, title: `One shared kanban`, body: `Every session files work to the same board, synced both ways with GitHub issues.` },
    { tag: `teleport`, title: `Move a session`, body: `Pick up a sandbox session on your laptop, or hand yours to the sandbox.` },
    { tag: `budgets`, title: `Token budgets`, body: `Session, day and month allowances per model, teal on pace and amber when ahead of the clock.` },
    { tag: `tests`, title: `Post-end test pass`, body: `A finished goal runs your tests; a failure starts a bounded fix loop.` },
    { tag: `commits`, title: `One commit per goal`, body: `Opt in and each completed goal becomes one conventional commit of exactly its files.` },
    { tag: `approvals`, title: `The diff in the ask`, body: `Approval prompts show the change itself, not just the file path.` },
    { tag: `knowledge`, title: `Search by meaning`, body: `Scanner output and reference documents are indexed, classified once, and searched with no model call.` },
    { tag: `decisions`, title: `A decision tool for agents`, body: `A built-in System One tool scores and ranks with fixed arithmetic, so the same answers give the same order.` },
    { tag: `intel`, title: `Session intelligence`, body: `Plan limits, pace, runway and 30-day totals at a glance.` },
    { tag: `export`, title: `Markdown export`, body: `Any session as deterministic Markdown, for the audit file or the post-mortem.` },
    { tag: `library`, title: `Launch configurations`, body: `Skills, prompts, MCP servers, agents and crews from your library, loaded on every launch.` },
]

const trustCards: (Card & { dark: boolean })[] = [
    { dark: true, tag: `decision models`, title: `Jev and Clef`, body: `Jev from TypeSafe and Clef from Cloudflare are the System One models that approve every tool call. Clef answers through Workers AI with no key on the machine, and Jev is one launch setting away, included.` },
    { dark: true, tag: `immutable OS`, title: `Nix and NixOS packages`, body: `The image is built with Nix from one pinned NixOS package set. It cannot drift, rebuilds to the same hash, and installs language packs only as signed closures.` },
    { dark: true, tag: `isolation`, title: `Cloudflare Sandbox`, body: `Each sandbox is its own Cloudflare Sandbox container, on a platform that carries independent SOC 2 Type II and ISO 27001 attestations.` },
    { dark: true, tag: `linux sandboxing`, title: `bubblewrap and Landlock`, body: `Every shell command runs in bubblewrap namespaces, or under Landlock where namespaces are unavailable. A repository can tighten the sandbox and never loosen it.` },
    { dark: false, tag: `egress`, title: `Deny by default`, body: `The container starts offline. Log every host while you learn, then refuse everything outside your list.` },
    { dark: false, tag: `guardrails`, title: `Sealed context and PII masking`, body: `Tool output is sealed and classified before the model reads it, and the AI Firewall blocks secrets and masks PII before a prompt leaves.` },
    { dark: false, tag: `secrets`, title: `AWS KMS vault`, body: `Provider keys and secrets are encrypted with AWS KMS in the Vulnesis vault. The sandbox only ever holds a placeholder.` },
    { dark: false, tag: `installs`, title: `Package Firewall and live IoCs`, body: `Every package manager goes through the Package Firewall, backed by malware indicators refreshed every 15 minutes.` },
]

const supplyFiles = [`flake.lock`, `sbom.cdx.json`, `sbom.spdx.json`, `checksums.json`]

const cosignCmd = `cosign verify-blob-attestation \\
  --bundle provenance.sigstore.json --new-bundle-format \\
  --type slsaprovenance1 --digest <image digest> --digestAlg sha256 \\
  --certificate-oidc-issuer https://token.actions.githubusercontent.com \\
  --use-signed-timestamps --insecure-ignore-tlog`
</script>

<template>
    <SeoPageLayout
        :title="article?.title ?? ``"
        :description="article?.description ?? ``"
        :keywords="article?.keywords"
    >
        <MkHero
            eyebrow="Product · Keleustes Sandbox"
            meta="8 min read"
            lede="The Software Factory is what you run: agents, crews, workflows and a board of cards they work. A Keleustes Sandbox is the machine it runs on, a container running Belai, the open source coding harness, that we run for you around the clock. Point the Software Factory at any finding, any pull request or any idea, and a crew of agents gets to work behind four firewalls, on an image you can verify, with keys that never touch the box."
        >
            <template #title>
                The Software Factory has a machine to run on, <em>guarded on every path out.</em>
            </template>
            <template #actions>
                <a
                    :href="buyLink"
                    class="mk-hero-btn mk-hero-btn--mint"
                    @click.prevent="buy('hero')"
                >Start a sandbox</a>
                <a
                    href="https://belai.vulnes.is/#pix-sandbox"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="mk-hero-btn mk-hero-btn--sand"
                    @click="track('belai_site_clicked')"
                >How Belai works</a>
            </template>
        </MkHero>

        <!-- ─── Lede: the gates, then the story ───────────────────────────── -->
        <MkBand
            class="lede"
            :wrap="false"
        >
            <div class="mk-wrap">
                <figure class="hero-art">
                <svg viewBox="0 0 1100 420" role="img" aria-label="Illustration: an agent's actions travel through four gates. A test run and a safe install pass every gate. A malware package is stopped at the Package Firewall and a web page carrying a prompt injection is withheld by the System One decision model. Each verdict is written to the log." style="width: 100%; height: auto; display: block">
                <defs>
                <linearGradient id="hzFade" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-opacity="0" style="stop-color: var(--vx-mint)" /><stop offset="0.15" stop-opacity="0.5" style="stop-color: var(--vx-mint)" /><stop offset="0.85" stop-opacity="0.5" style="stop-color: var(--vx-mint)" /><stop offset="1" stop-opacity="0" style="stop-color: var(--vx-mint)" /></linearGradient>
                </defs>
                <rect x="0.5" y="0.5" width="1099" height="419" rx="18" stroke="rgba(255,196,0,0.18)" style="fill: var(--vx-ink-3)" />
                <text x="40" y="48" font-size="13" letter-spacing="1.5" class="t-mono" style="fill: var(--vx-mint)">KELEUSTES SANDBOX · DECISIONS AS THEY HAPPEN</text>
                <text x="1060" y="48" fill="rgba(230,235,242,0.45)" font-size="12" text-anchor="end" class="t-mono">illustrative</text>
                <line x1="130" y1="170" x2="980" y2="170" stroke="url(#hzFade)" stroke-width="2" class="flowline" />
                <g>
                <circle cx="88" cy="170" r="34" stroke-width="2" style="fill: var(--vx-ink-2); stroke: var(--vx-mint)" />
                <circle cx="88" cy="170" r="34" fill="none" stroke-width="2" opacity="0.6" style="stroke: var(--vx-mint)"><animate attributeName="r" values="34;48" dur="2s" repeatCount="indefinite" /><animate attributeName="opacity" values="0.6;0" dur="2s" repeatCount="indefinite" /></circle>
                <text x="88" y="166" font-size="12" text-anchor="middle" class="t-mono" style="fill: var(--vx-cream)">belai</text>
                <text x="88" y="182" font-size="11" text-anchor="middle" class="t-mono" style="fill: var(--vx-mint)">agent</text>
                </g>
                <g text-anchor="middle" class="t-mono">
                <g><rect x="240" y="104" width="100" height="132" rx="14" stroke="rgba(255,196,0,0.6)" style="fill: var(--vx-ink-2)" />
                <rect x="240" y="104" width="100" height="132" rx="14" opacity="0" style="fill: var(--vx-mint)"><animate attributeName="opacity" begin="1.54s" dur="8s" values="0.45;0;0" keyTimes="0;0.1;1" repeatCount="indefinite" /><animate attributeName="opacity" begin="3.54s" dur="8s" values="0.45;0;0" keyTimes="0;0.1;1" repeatCount="indefinite" /></rect>
                <text x="290" y="162" font-size="18" class="t-display" style="fill: var(--vx-cream)">System One</text><text x="290" y="188" fill="rgba(230,235,242,0.6)" font-size="12">every call</text></g>
                <g><rect x="400" y="104" width="100" height="132" rx="14" stroke="rgba(255,196,0,0.6)" style="fill: var(--vx-ink-2)" />
                <rect x="400" y="104" width="100" height="132" rx="14" opacity="0" style="fill: var(--vx-mint)"><animate attributeName="opacity" begin="3.08s" dur="8s" values="0.45;0;0" keyTimes="0;0.1;1" repeatCount="indefinite" /><animate attributeName="opacity" begin="5.08s" dur="8s" values="0.45;0;0" keyTimes="0;0.1;1" repeatCount="indefinite" /></rect>
                <text x="450" y="162" font-size="22" class="t-display" style="fill: var(--vx-cream)">AI FW</text><text x="450" y="188" fill="rgba(230,235,242,0.6)" font-size="12">model calls</text></g>
                <g><rect x="560" y="104" width="100" height="132" rx="14" stroke="rgba(255,196,0,0.6)" style="fill: var(--vx-ink-2)" />
                <rect x="560" y="104" width="100" height="132" rx="14" opacity="0" style="fill: var(--vx-mint)"><animate attributeName="opacity" begin="4.63s" dur="8s" values="0.45;0;0" keyTimes="0;0.1;1" repeatCount="indefinite" /><animate attributeName="opacity" begin="6.63s" dur="8s" values="0.45;0;0" keyTimes="0;0.1;1" repeatCount="indefinite" /></rect>
                <rect x="560" y="104" width="100" height="132" rx="14" opacity="0" style="fill: var(--vx-coral)"><animate attributeName="opacity" begin="7.76s" dur="8s" values="0.6;0.6;0;0" keyTimes="0;0.08;0.25;1" repeatCount="indefinite" /></rect>
                <text x="610" y="162" font-size="22" class="t-display" style="fill: var(--vx-cream)">Pkg FW</text><text x="610" y="188" fill="rgba(230,235,242,0.6)" font-size="12">installs</text></g>
                <g><rect x="720" y="104" width="100" height="132" rx="14" stroke="rgba(255,196,0,0.6)" style="fill: var(--vx-ink-2)" />
                <rect x="720" y="104" width="100" height="132" rx="14" opacity="0" style="fill: var(--vx-mint)"><animate attributeName="opacity" begin="6.17s" dur="8s" values="0.45;0;0" keyTimes="0;0.1;1" repeatCount="indefinite" /><animate attributeName="opacity" begin="8.17s" dur="8s" values="0.45;0;0" keyTimes="0;0.1;1" repeatCount="indefinite" /></rect>
                <text x="770" y="162" font-size="22" class="t-display" style="fill: var(--vx-cream)">Egress</text><text x="770" y="188" fill="rgba(230,235,242,0.6)" font-size="12">every host</text></g>
                </g>
                <g>
                <rect x="240" y="104" width="100" height="132" rx="14" opacity="0" style="fill: var(--vx-sand-amber)"><animate attributeName="opacity" begin="6.67s" dur="8s" values="0.55;0.55;0;0" keyTimes="0;0.08;0.25;1" repeatCount="indefinite" /></rect>
                <circle cx="290" cy="170" r="10" fill="none" stroke-width="3" opacity="0" style="stroke: var(--vx-sand-amber)"><animate attributeName="r" begin="6.67s" dur="8s" values="10;70;70" keyTimes="0;0.18;1" repeatCount="indefinite" /><animate attributeName="opacity" begin="6.67s" dur="8s" values="1;0;0" keyTimes="0;0.18;1" repeatCount="indefinite" /></circle>
                <circle cx="610" cy="170" r="10" fill="none" stroke-width="3" opacity="0" style="stroke: var(--vx-coral)"><animate attributeName="r" begin="7.76s" dur="8s" values="10;70;70" keyTimes="0;0.18;1" repeatCount="indefinite" /><animate attributeName="opacity" begin="7.76s" dur="8s" values="1;0;0" keyTimes="0;0.18;1" repeatCount="indefinite" /></circle>
                </g>
                <g>
                <rect x="960" y="120" width="112" height="100" rx="14" style="fill: var(--vx-ink-2); stroke: var(--vx-mint-light)" />
                <text x="1016" y="164" font-size="13" text-anchor="middle" class="t-mono" style="fill: var(--vx-cream)">your repo</text>
                <text x="1016" y="186" font-size="11" text-anchor="middle" class="t-mono" style="fill: var(--vx-mint-light)">only what passed</text>
                </g>
                <g class="mover t-mono" opacity="0" font-size="12" text-anchor="middle">
                <rect x="-78" y="-15" width="156" height="30" rx="15" style="fill: var(--vx-mint)" /><text x="0" y="4" style="fill: var(--vx-ink)">go test ./...</text>
                <animateMotion path="M130 170 L960 170" begin="0s" dur="8s" repeatCount="indefinite" />
                <animate attributeName="opacity" begin="0s" dur="8s" values="0;1;1;0" keyTimes="0;0.04;0.94;1" repeatCount="indefinite" />
                </g>
                <g class="mover t-mono" opacity="0" font-size="12" text-anchor="middle">
                <rect x="-90" y="-15" width="180" height="30" rx="15" style="fill: var(--vx-mint)" /><text x="0" y="4" style="fill: var(--vx-ink)">pip install flask==3.0.3</text>
                <animateMotion path="M130 170 L960 170" begin="2s" dur="8s" repeatCount="indefinite" />
                <animate attributeName="opacity" begin="2s" dur="8s" values="0;1;1;0" keyTimes="0;0.04;0.94;1" repeatCount="indefinite" />
                </g>
                <g class="mover t-mono" opacity="0" font-size="12" text-anchor="middle">
                <rect x="-96" y="-15" width="192" height="30" rx="15" fill="rgb(255, 196, 0)"><animate attributeName="fill" begin="4s" dur="8s" values="rgb(255, 196, 0);rgb(255, 196, 0);rgb(255, 107, 115);rgb(255, 107, 115)" keyTimes="0;0.47;0.48;1" repeatCount="indefinite" /></rect><text x="0" y="4" style="fill: var(--vx-ink)">npm i event-stream@3.3.6</text>
                <animateMotion path="M130 170 L520 170" begin="4s" dur="8s" keyPoints="0;1;1" keyTimes="0;0.47;1" calcMode="linear" repeatCount="indefinite" />
                <animate attributeName="opacity" begin="4s" dur="8s" values="0;1;1;1;0;0" keyTimes="0;0.04;0.47;0.66;0.74;1" repeatCount="indefinite" />
                </g>
                <g class="mover t-mono" opacity="0" font-size="12" text-anchor="middle">
                <rect x="-100" y="-15" width="200" height="30" rx="15" fill="rgb(255, 196, 0)"><animate attributeName="fill" begin="6s" dur="8s" values="rgb(255, 196, 0);rgb(255, 196, 0);rgb(255, 138, 0);rgb(255, 138, 0)" keyTimes="0;0.084;0.09;1" repeatCount="indefinite" /></rect><text x="0" y="4" style="fill: var(--vx-ink)">WebFetch docs.example.dev</text>
                <animateMotion path="M130 170 L200 170" begin="6s" dur="8s" keyPoints="0;1;1" keyTimes="0;0.084;1" calcMode="linear" repeatCount="indefinite" />
                <animate attributeName="opacity" begin="6s" dur="8s" values="0;1;1;1;0;0" keyTimes="0;0.03;0.084;0.3;0.38;1" repeatCount="indefinite" />
                </g>
                <line x1="40" y1="276" x2="1060" y2="276" stroke="rgba(255,196,0,0.15)" />
                <g font-size="13" class="t-mono">
                <g opacity="0.25"><text x="40" y="308" fill="rgba(230,235,242,0.7)">WebFetch docs.example.dev</text><text x="420" y="308" style="fill: var(--vx-sand-amber)">System One  withheld: instructions hidden in page text</text><animate attributeName="opacity" begin="6.67s" dur="8s" values="1;1;0.25" keyTimes="0;0.6;1" repeatCount="indefinite" /></g>
                <g opacity="0.25"><text x="40" y="334" fill="rgba(230,235,242,0.7)">go test ./...</text><text x="420" y="334" style="fill: var(--vx-mint-light)">all four gates  proceed</text><animate attributeName="opacity" begin="8s" dur="8s" values="1;1;0.25" keyTimes="0;0.6;1" repeatCount="indefinite" /></g>
                <g opacity="0.25"><text x="40" y="360" fill="rgba(230,235,242,0.7)">npm i event-stream@3.3.6</text><text x="420" y="360" style="fill: var(--vx-coral)">Package Firewall  refused: known malware</text><animate attributeName="opacity" begin="7.76s" dur="8s" values="1;1;0.25" keyTimes="0;0.6;1" repeatCount="indefinite" /></g>
                <g opacity="0.25"><text x="40" y="386" fill="rgba(230,235,242,0.7)">pip install flask==3.0.3</text><text x="420" y="386" style="fill: var(--vx-mint-light)">all four gates  proceed</text><animate attributeName="opacity" begin="10s" dur="8s" values="1;1;0.25" keyTimes="0;0.6;1" repeatCount="indefinite" /></g>
                </g>
                </svg>
                </figure>
            </div>
            <div class="mk-wrap mk-wrap--prose">
                <div class="mk-prose">
                <p class="lede__first">Security tools are very good at telling you what is wrong. Then the ticket waits for a human, the human waits for a sprint, and the CVE ages while everyone agrees it matters.</p>
                <p>The Software Factory changes who picks up the ticket, and the Keleustes Sandbox is where it does the work. The sandbox is a Belai machine that Vulnesis runs on its own Cloudflare container, all day and all night. You choose the repositories it clones and the toolchains it installs, then run agents, crews and workflows from the Software Factory pages in the Resolve Platform. Everything it does passes the same guardrails as your own laptop would, plus three firewalls that only a managed machine can give you.</p>
                <p>Here is what the Software Factory does with it, and why it is safe to leave running.</p>
                </div>
            </div>
        </MkBand>

        <!-- ─── 01 Pivot from any finding ─────────────────────────────────── -->
        <MkBand
            class="pivot"
            :wrap="false"
        >
            <div class="mk-wrap">
                <div class="eyebrow">01 · Pivot from any finding</div>
                <h2 class="h2">From a row in the queue to a fix you can prove.</h2>
                <p class="intro">Every finding in Vulnesis already carries the evidence that decides urgency: four KEV catalogues, exploit maturity across 20 sources, EPSS and Coalition ESS, reachability, end-of-life dates and the Safe Harbour version that is clean on all four axes. Send that finding to the Software Factory and the crew starts from that evidence.</p>

                <svg viewBox="0 0 1100 400" role="img" aria-label="Illustration: a finding card arrives with its evidence, then moves across the board. The vuln-scout files it, a patcher bumps it to the Safe Harbour version, the verifier rescans and writes the VEX, and a draft pull request is opened with a check mark." style="width: 100%; height: auto; display: block; margin-top: 48px">
                <g font-size="12" class="t-mono">
                <g opacity="0"><rect x="20" y="8" width="112" height="28" rx="14" style="fill: var(--vx-coral)" /><text x="76" y="27" text-anchor="middle" style="fill: var(--vx-ink)">KEV listed</text><animate attributeName="opacity" dur="10s" values="0;0;1;1;0" keyTimes="0;0.02;0.04;0.96;1" repeatCount="indefinite" /></g>
                <g opacity="0"><rect x="144" y="8" width="168" height="28" rx="14" style="fill: var(--vx-sand-amber)" /><text x="228" y="27" text-anchor="middle" style="fill: var(--vx-ink)">exploit: weaponised</text><animate attributeName="opacity" dur="10s" values="0;0;1;1;0" keyTimes="0;0.05;0.07;0.96;1" repeatCount="indefinite" /></g>
                <g opacity="0"><rect x="324" y="8" width="104" height="28" rx="14" style="fill: var(--vx-sand)" /><text x="376" y="27" text-anchor="middle" style="fill: var(--vx-ink)">EPSS 0.97</text><animate attributeName="opacity" dur="10s" values="0;0;1;1;0" keyTimes="0;0.08;0.1;0.96;1" repeatCount="indefinite" /></g>
                <g opacity="0"><rect x="440" y="8" width="104" height="28" rx="14" style="fill: var(--vx-sand)" /><text x="492" y="27" text-anchor="middle" style="fill: var(--vx-ink)">reachable</text><animate attributeName="opacity" dur="10s" values="0;0;1;1;0" keyTimes="0;0.11;0.13;0.96;1" repeatCount="indefinite" /></g>
                <g opacity="0"><rect x="556" y="8" width="184" height="28" rx="14" style="fill: var(--vx-mint)" /><text x="648" y="27" text-anchor="middle" style="fill: var(--vx-ink)">Safe Harbour: 2.3.4</text><animate attributeName="opacity" dur="10s" values="0;0;1;1;0" keyTimes="0;0.14;0.16;0.96;1" repeatCount="indefinite" /></g>
                </g>
                <g class="t-sans">
                <g><rect x="20" y="60" width="250" height="320" rx="16" style="fill: color-mix(in srgb, var(--vx-ink) 5%, var(--vx-cream))" /><rect x="20" y="60" width="250" height="320" rx="16" opacity="0" style="fill: var(--vx-coral)"><animate attributeName="opacity" dur="10s" calcMode="discrete" values="0.12;0" keyTimes="0;0.2" repeatCount="indefinite" /></rect><text x="40" y="92" font-size="15" font-weight="600" style="fill: var(--vx-ink)">Found</text><text x="250" y="92" font-size="12" text-anchor="end" class="t-mono" style="fill: var(--vx-fg-muted)">vuln-scout</text></g>
                <g><rect x="290" y="60" width="250" height="320" rx="16" style="fill: color-mix(in srgb, var(--vx-ink) 5%, var(--vx-cream))" /><rect x="290" y="60" width="250" height="320" rx="16" opacity="0" style="fill: var(--vx-sand-amber)"><animate attributeName="opacity" dur="10s" calcMode="discrete" values="0;0.14;0" keyTimes="0;0.2;0.44" repeatCount="indefinite" /></rect><text x="310" y="92" font-size="15" font-weight="600" style="fill: var(--vx-ink)">Patching</text><text x="520" y="92" font-size="12" text-anchor="end" class="t-mono" style="fill: var(--vx-fg-muted)">patcher × 2</text></g>
                <g><rect x="560" y="60" width="250" height="320" rx="16" style="fill: color-mix(in srgb, var(--vx-ink) 5%, var(--vx-cream))" /><rect x="560" y="60" width="250" height="320" rx="16" opacity="0" style="fill: var(--vx-mint)"><animate attributeName="opacity" dur="10s" calcMode="discrete" values="0;0.2;0" keyTimes="0;0.44;0.68" repeatCount="indefinite" /></rect><text x="580" y="92" font-size="15" font-weight="600" style="fill: var(--vx-ink)">Verifying</text><text x="790" y="92" font-size="12" text-anchor="end" class="t-mono" style="fill: var(--vx-fg-muted)">verifier</text></g>
                <g><rect x="830" y="60" width="250" height="320" rx="16" style="fill: color-mix(in srgb, var(--vx-ink) 5%, var(--vx-cream))" /><rect x="830" y="60" width="250" height="320" rx="16" opacity="0" style="fill: var(--vx-mint-light)"><animate attributeName="opacity" dur="10s" calcMode="discrete" values="0;0.22" keyTimes="0;0.68" repeatCount="indefinite" /></rect><text x="850" y="92" font-size="15" font-weight="600" style="fill: var(--vx-ink)">Ready for you</text><text x="1060" y="92" font-size="12" text-anchor="end" class="t-mono" style="fill: var(--vx-fg-muted)">draft PR</text></g>
                </g>
                <g font-size="12" class="t-mono" style="fill: var(--vx-fg-muted)">
                <rect x="40" y="290" width="210" height="64" rx="10" fill="none" stroke-dasharray="4 6" style="stroke: color-mix(in srgb, var(--vx-ink) 16%, var(--vx-cream))" /><text x="145" y="327" text-anchor="middle">next in your strategy</text>
                <rect x="580" y="290" width="210" height="64" rx="10" fill="none" stroke-dasharray="4 6" style="stroke: color-mix(in srgb, var(--vx-ink) 16%, var(--vx-cream))" /><text x="685" y="327" text-anchor="middle">rescan · same repo</text>
                </g>
                <g class="mover">
                <animateMotion path="M145 190 L415 190 L685 190 L955 190" dur="10s" keyPoints="0;0;0.3333;0.3333;0.6667;0.6667;1;1" keyTimes="0;0.16;0.22;0.38;0.44;0.62;0.68;1" calcMode="linear" repeatCount="indefinite" />
                <rect x="-105" y="-58" width="210" height="116" rx="12" stroke="rgb(255, 107, 115)" stroke-width="2" style="fill: var(--vx-white)"><animate attributeName="stroke" dur="10s" calcMode="discrete" values="rgb(255, 107, 115);rgb(255, 138, 0);rgb(255, 196, 0);rgb(95, 237, 131)" keyTimes="0;0.22;0.44;0.68" repeatCount="indefinite" /></rect>
                <text x="-88" y="-28" font-size="13" font-weight="500" class="t-mono" style="fill: var(--vx-ink)">your-dep 2.3.0</text>
                <g font-size="13" class="t-sans" style="fill: var(--vx-fg-muted)">
                <text x="-88" y="0" opacity="1">filed with its evidence<animate attributeName="opacity" dur="10s" calcMode="discrete" values="1;0" keyTimes="0;0.22" repeatCount="indefinite" /></text>
                <text x="-88" y="0" opacity="0">bump to 2.3.4 on a branch<animate attributeName="opacity" dur="10s" calcMode="discrete" values="0;1;0" keyTimes="0;0.22;0.44" repeatCount="indefinite" /></text>
                <text x="-88" y="0" opacity="0">rescanned clean, VEX written<animate attributeName="opacity" dur="10s" calcMode="discrete" values="0;1;0" keyTimes="0;0.44;0.68" repeatCount="indefinite" /></text>
                <text x="-88" y="0" opacity="0">draft PR, evidence attached<animate attributeName="opacity" dur="10s" calcMode="discrete" values="0;1" keyTimes="0;0.68" repeatCount="indefinite" /></text>
                </g>
                <rect x="-88" y="18" width="176" height="6" rx="3" style="fill: color-mix(in srgb, var(--vx-ink) 8%, var(--vx-cream))" />
                <rect x="-88" y="18" width="44" height="6" rx="3" style="fill: var(--vx-mint-strong)"><animate attributeName="width" dur="10s" values="0;44;44;88;88;132;132;176;176" keyTimes="0;0.16;0.22;0.38;0.44;0.62;0.68;0.72;1" repeatCount="indefinite" /></rect>
                <circle cx="78" cy="-30" r="14" opacity="0" style="fill: var(--vx-mint-light)"><animate attributeName="opacity" dur="10s" values="0;0;1;1" keyTimes="0;0.7;0.72;1" repeatCount="indefinite" /></circle>
                <path d="M71 -30 L76 -25 L85 -35" fill="none" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="22" stroke-dashoffset="22" style="stroke: var(--vx-ink)"><animate attributeName="stroke-dashoffset" dur="10s" values="22;22;0;0" keyTimes="0;0.72;0.76;1" repeatCount="indefinite" /></path>
                </g>
                </svg>

                <div class="grid3 pivot-cards">
                    <div v-for="c in pivotCards" :key="c.title" class="card">
                        <div class="card__tag">{{ c.tag }}</div>
                        <h3 class="card__title">{{ c.title }}</h3>
                        <p class="card__body">{{ c.body }}</p>
                    </div>
                </div>
            </div>
        </MkBand>

        <!-- ─── Real screens: console stack ───────────────────────────────── -->
        <MkBand
            class="screens"
            flush
            :wrap="false"
        >
            <div class="mk-wrap">
                <div class="split screens__split">
                    <div class="screens__copy">
                        <div class="cap cap--teal">Real screens · Resolve Platform</div>
                        <h3 class="h3-display">The queue the crew picks up is the one you already see.</h3>
                        <p class="side-body">What to fix first ranks every open finding by your own strategy. Risk Prioritization is where you set that order. A campaign freezes the cohort and counts a closure only when a rescan confirms it.</p>
                    </div>
                    <div class="stack">
                        <div class="frame stack__back">
                            <div class="frame-bar"><i /><i /><i /><div class="frame-url">resolve.vulnes.is/settings/risk-prioritization</div></div>
                            <img class="shot" :src="shots.riskStrategy" alt="Risk Prioritization page in the Resolve Platform, showing ordered rules across vendor CVSS, EPSS and exploit evidence" loading="lazy">
                        </div>
                        <div class="frame stack__mid">
                            <div class="frame-bar"><i /><i /><i /><div class="frame-url">resolve.vulnes.is/campaigns</div></div>
                            <img class="shot" :src="shots.campaign" alt="A remediation campaign in the Resolve Platform with its progress, verified closures and mean time to remediate" loading="lazy">
                        </div>
                        <div class="frame floaty stack__front">
                            <div class="frame-bar"><i /><i /><i /><div class="frame-url">resolve.vulnes.is/findings</div></div>
                            <img class="shot" :src="shots.findings" alt="What to fix first: every open finding ranked by the organisation's strategy" loading="lazy">
                        </div>
                    </div>
                </div>
            </div>
        </MkBand>

        <!-- ─── 02 What will you run? ─────────────────────────────────────── -->
        <MkBand
            tone="ink"
            class="usecases"
            :wrap="false"
        >
            <div class="mk-wrap">
                <div class="eyebrow eyebrow--light">02 · What will you run?</div>
                <h2 class="h2 h2--light h2--spaced">Four ways teams put the Software Factory to work.</h2>
                <div class="grid2">
                    <div class="usecase">
                        <svg viewBox="0 0 400 160" aria-hidden="true" style="width: 100%; height: auto" class="t-mono">
                        <line x1="20" y1="140" x2="384" y2="140" stroke="rgba(230,235,242,0.2)" />
                        <line x1="20" y1="20" x2="20" y2="140" stroke="rgba(230,235,242,0.2)" />
                        <text x="26" y="16" fill="rgba(230,235,242,0.55)" font-size="11">open findings</text>
                        <path d="M20 34 L80 44 L140 70 L200 78 L260 104 L320 126 L380 138" fill="none" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="420" stroke-dashoffset="420" style="stroke: var(--vx-mint)"><animate attributeName="stroke-dashoffset" dur="7s" values="420;0;0;420" keyTimes="0;0.6;0.92;1" repeatCount="indefinite" /></path>
                        <g class="mover"><circle r="6" style="fill: var(--vx-cream)" /><animateMotion path="M20 34 L80 44 L140 70 L200 78 L260 104 L320 126 L380 138" dur="7s" keyPoints="0;1;1;0" keyTimes="0;0.6;0.92;1" calcMode="linear" repeatCount="indefinite" /></g>
                        <g opacity="0"><rect x="300" y="86" width="84" height="26" rx="13" style="fill: var(--vx-mint-light)" /><text x="342" y="104" font-size="12" text-anchor="middle" style="fill: var(--vx-ink)">0 open</text><animate attributeName="opacity" dur="7s" values="0;0;1;1;0" keyTimes="0;0.6;0.64;0.9;1" repeatCount="indefinite" /></g>
                        <text x="20" y="156" fill="rgba(230,235,242,0.45)" font-size="10">campaign start</text><text x="384" y="156" fill="rgba(230,235,242,0.45)" font-size="10" text-anchor="end">rescanned</text>
                        </svg>
                        <h3 class="usecase__title">Data-quality-driven remediation</h3>
                        <p class="usecase__body">Open any finding, campaign or KEV entry and send it to the Software Factory. The security crew of vuln-scout, two patchers and a verifier works it to a draft PR, with Safe Harbour versions and VEX written by the harness.</p>
                    </div>
                    <div class="usecase">
                        <svg viewBox="0 0 400 160" aria-hidden="true" style="width: 100%; height: auto" class="t-mono">
                        <rect x="0" y="0" width="400" height="118" rx="10" fill="rgb(11, 17, 26)"><animate attributeName="fill" dur="12s" values="rgb(20, 34, 53);rgb(20, 34, 53);rgb(5, 8, 13);rgb(5, 8, 13);rgb(20, 34, 53)" keyTimes="0;0.45;0.55;0.95;1" repeatCount="indefinite" /></rect>
                        <line x1="20" y1="104" x2="380" y2="104" stroke="rgba(230,235,242,0.25)" />
                        <g class="mover"><circle r="11" style="fill: var(--vx-sand)" /><animateMotion path="M30 104 A170 84 0 0 1 370 104" dur="12s" keyPoints="0;1;1" keyTimes="0;0.5;1" calcMode="linear" repeatCount="indefinite" /><animate attributeName="opacity" dur="12s" values="1;1;0;0" keyTimes="0;0.5;0.51;1" repeatCount="indefinite" /></g>
                        <g class="mover" opacity="0"><circle r="10" style="fill: var(--vx-bone)" /><circle cx="5" cy="-3" r="8" style="fill: var(--vx-ink)" /><animateMotion path="M30 104 A170 84 0 0 1 370 104" dur="12s" keyPoints="0;0;1" keyTimes="0;0.5;1" calcMode="linear" repeatCount="indefinite" /><animate attributeName="opacity" dur="12s" values="0;0;1;1" keyTimes="0;0.5;0.51;1" repeatCount="indefinite" /></g>
                        <text x="380" y="22" fill="rgba(230,235,242,0.6)" font-size="11" text-anchor="end">still running</text>
                        <line x1="20" y1="140" x2="380" y2="140" stroke="rgba(255,196,0,0.3)" />
                        <g font-size="11" text-anchor="middle">
                        <g><circle cx="65" cy="140" r="5" fill="rgb(11, 17, 26)" style="stroke: var(--vx-mint)"><animate attributeName="fill" dur="12s" values="rgb(11, 17, 26);rgb(255, 196, 0);rgb(11, 17, 26);rgb(11, 17, 26)" keyTimes="0;0.13;0.2;1" repeatCount="indefinite" /></circle><text x="65" y="158" fill="rgba(230,235,242,0.7)">kev watch</text></g>
                        <g><circle cx="155" cy="140" r="5" fill="rgb(11, 17, 26)" style="stroke: var(--vx-mint)"><animate attributeName="fill" dur="12s" values="rgb(11, 17, 26);rgb(11, 17, 26);rgb(255, 196, 0);rgb(11, 17, 26);rgb(11, 17, 26)" keyTimes="0;0.36;0.38;0.45;1" repeatCount="indefinite" /></circle><text x="155" y="158" fill="rgba(230,235,242,0.7)">triage</text></g>
                        <g><circle cx="245" cy="140" r="5" fill="rgb(11, 17, 26)" style="stroke: var(--vx-mint)"><animate attributeName="fill" dur="12s" values="rgb(11, 17, 26);rgb(11, 17, 26);rgb(255, 196, 0);rgb(11, 17, 26);rgb(11, 17, 26)" keyTimes="0;0.61;0.63;0.7;1" repeatCount="indefinite" /></circle><text x="245" y="158" fill="rgba(230,235,242,0.7)">full scan</text></g>
                        <g><circle cx="335" cy="140" r="5" fill="rgb(11, 17, 26)" style="stroke: var(--vx-mint)"><animate attributeName="fill" dur="12s" values="rgb(11, 17, 26);rgb(11, 17, 26);rgb(255, 196, 0);rgb(11, 17, 26);rgb(11, 17, 26)" keyTimes="0;0.86;0.88;0.95;1" repeatCount="indefinite" /></circle><text x="335" y="158" fill="rgba(230,235,242,0.7)">kev watch</text></g>
                        </g>
                        <g class="mover"><rect x="-1" y="-10" width="2" height="20" style="fill: var(--vx-cream)" /><animateMotion path="M20 140 L380 140" dur="12s" repeatCount="indefinite" /></g>
                        </svg>
                        <h3 class="usecase__title">Security agents, 24/7</h3>
                        <p class="usecase__body">Schedule workflows on a cron trigger. Scan overnight, triage at dawn, watch new KEV entries every fifteen minutes. Nothing depends on a laptop staying awake, and every run lands on the shared board with its trace.</p>
                    </div>
                    <div class="usecase">
                        <svg viewBox="0 0 400 160" aria-hidden="true" style="width: 100%; height: auto" class="t-mono">
                        <text x="20" y="16" fill="rgba(230,235,242,0.6)" font-size="11">PR &#35;482 · /vulnetix review</text>
                        <g font-size="10" text-anchor="middle">
                        <g><rect x="20" y="28" width="66" height="34" rx="8" fill="rgb(11, 17, 26)" stroke="rgba(255,196,0,0.3)"><animate attributeName="fill" dur="9s" values="rgb(11, 17, 26);rgb(11, 17, 26);rgb(116, 70, 0);rgb(116, 70, 0);rgb(11, 17, 26)" keyTimes="0;0.06;0.08;0.92;1" repeatCount="indefinite" /></rect><text x="53" y="49" style="fill: var(--vx-bone)">sca</text></g>
                        <g><rect x="94" y="28" width="66" height="34" rx="8" fill="rgb(11, 17, 26)" stroke="rgba(255,196,0,0.3)"><animate attributeName="fill" dur="9s" values="rgb(11, 17, 26);rgb(11, 17, 26);rgb(116, 70, 0);rgb(116, 70, 0);rgb(11, 17, 26)" keyTimes="0;0.11;0.13;0.92;1" repeatCount="indefinite" /></rect><text x="127" y="49" style="fill: var(--vx-bone)">sast</text></g>
                        <g><rect x="168" y="28" width="66" height="34" rx="8" fill="rgb(11, 17, 26)" stroke="rgba(255,196,0,0.3)"><animate attributeName="fill" dur="9s" values="rgb(11, 17, 26);rgb(11, 17, 26);rgb(116, 70, 0);rgb(116, 70, 0);rgb(11, 17, 26)" keyTimes="0;0.16;0.18;0.92;1" repeatCount="indefinite" /></rect><text x="201" y="49" style="fill: var(--vx-bone)">secrets</text></g>
                        <g><rect x="20" y="70" width="66" height="34" rx="8" fill="rgb(11, 17, 26)" stroke="rgba(255,196,0,0.3)"><animate attributeName="fill" dur="9s" values="rgb(11, 17, 26);rgb(11, 17, 26);rgb(116, 70, 0);rgb(116, 70, 0);rgb(11, 17, 26)" keyTimes="0;0.21;0.23;0.92;1" repeatCount="indefinite" /></rect><text x="53" y="91" style="fill: var(--vx-bone)">iac</text></g>
                        <g><rect x="94" y="70" width="66" height="34" rx="8" fill="rgb(11, 17, 26)" stroke="rgba(255,196,0,0.3)"><animate attributeName="fill" dur="9s" values="rgb(11, 17, 26);rgb(11, 17, 26);rgb(116, 70, 0);rgb(116, 70, 0);rgb(11, 17, 26)" keyTimes="0;0.26;0.28;0.92;1" repeatCount="indefinite" /></rect><text x="127" y="91" style="fill: var(--vx-bone)">containers</text></g>
                        <g><rect x="168" y="70" width="66" height="34" rx="8" fill="rgb(11, 17, 26)" stroke="rgba(255,196,0,0.3)"><animate attributeName="fill" dur="9s" values="rgb(11, 17, 26);rgb(11, 17, 26);rgb(116, 70, 0);rgb(116, 70, 0);rgb(11, 17, 26)" keyTimes="0;0.31;0.33;0.92;1" repeatCount="indefinite" /></rect><text x="201" y="91" style="fill: var(--vx-bone)">malscan</text></g>
                        <g><rect x="20" y="112" width="66" height="34" rx="8" fill="rgb(11, 17, 26)" stroke="rgba(255,196,0,0.3)"><animate attributeName="fill" dur="9s" values="rgb(11, 17, 26);rgb(11, 17, 26);rgb(116, 70, 0);rgb(116, 70, 0);rgb(11, 17, 26)" keyTimes="0;0.36;0.38;0.92;1" repeatCount="indefinite" /></rect><text x="53" y="133" style="fill: var(--vx-bone)">sbom</text></g>
                        <g><rect x="94" y="112" width="66" height="34" rx="8" fill="rgb(11, 17, 26)" stroke="rgba(255,196,0,0.3)"><animate attributeName="fill" dur="9s" values="rgb(11, 17, 26);rgb(11, 17, 26);rgb(116, 70, 0);rgb(116, 70, 0);rgb(11, 17, 26)" keyTimes="0;0.41;0.43;0.92;1" repeatCount="indefinite" /></rect><text x="127" y="133" style="fill: var(--vx-bone)">aibom</text></g>
                        <g><rect x="168" y="112" width="66" height="34" rx="8" fill="rgb(11, 17, 26)" stroke="rgba(255,196,0,0.3)"><animate attributeName="fill" dur="9s" values="rgb(11, 17, 26);rgb(11, 17, 26);rgb(116, 70, 0);rgb(116, 70, 0);rgb(11, 17, 26)" keyTimes="0;0.46;0.48;0.92;1" repeatCount="indefinite" /></rect><text x="201" y="133" style="fill: var(--vx-bone)">cbom</text></g>
                        </g>
                        <path d="M244 87 L262 87" stroke-width="2" stroke-dasharray="4 4" class="flowline" style="stroke: var(--vx-mint)" />
                        <g font-size="12">
                        <g opacity="0"><text x="272" y="56" style="fill: var(--vx-mint-light)">+ remediated  4</text><animate attributeName="opacity" dur="9s" values="0;0;1;1;0" keyTimes="0;0.55;0.58;0.92;1" repeatCount="indefinite" /></g>
                        <g opacity="0"><text x="272" y="90" style="fill: var(--vx-sand-amber)">? needs you    1</text><animate attributeName="opacity" dur="9s" values="0;0;1;1;0" keyTimes="0;0.64;0.67;0.92;1" repeatCount="indefinite" /></g>
                        <g opacity="0"><text x="272" y="124" fill="rgba(230,235,242,0.6)">~ inconclusive 0</text><animate attributeName="opacity" dur="9s" values="0;0;1;1;0" keyTimes="0;0.73;0.76;0.92;1" repeatCount="indefinite" /></g>
                        </g>
                        </svg>
                        <h3 class="usecase__title">Code review every pull request</h3>
                        <p class="usecase__body">The Software Factory follows your repositories' pull requests: review state, conflicts and board cards. Run /vulnetix review across nine scanners, have an agent verify every finding, and get a report of what was fixed and what needs you.</p>
                    </div>
                    <div class="usecase">
                        <svg viewBox="0 0 400 160" aria-hidden="true" style="width: 100%; height: auto" class="t-mono">
                        <g stroke-width="2" fill="none" style="stroke: var(--vx-mint)">
                        <path d="M200 80 L70 34" stroke-dasharray="140" stroke-dashoffset="140"><animate attributeName="stroke-dashoffset" dur="8s" values="140;140;0;0;140" keyTimes="0;0.05;0.15;0.9;1" repeatCount="indefinite" /></path>
                        <path d="M200 80 L70 128" stroke-dasharray="140" stroke-dashoffset="140"><animate attributeName="stroke-dashoffset" dur="8s" values="140;140;0;0;140" keyTimes="0;0.15;0.25;0.9;1" repeatCount="indefinite" /></path>
                        <path d="M200 80 L330 34" stroke-dasharray="140" stroke-dashoffset="140"><animate attributeName="stroke-dashoffset" dur="8s" values="140;140;0;0;140" keyTimes="0;0.25;0.35;0.9;1" repeatCount="indefinite" /></path>
                        <path d="M200 80 L330 128" stroke-dasharray="140" stroke-dashoffset="140"><animate attributeName="stroke-dashoffset" dur="8s" values="140;140;0;0;140" keyTimes="0;0.35;0.45;0.9;1" repeatCount="indefinite" /></path>
                        </g>
                        <g font-size="11" text-anchor="middle">
                        <g opacity="0"><rect x="22" y="20" width="96" height="28" rx="14" style="fill: var(--vx-ink-2); stroke: var(--vx-sand)" /><text x="70" y="38" style="fill: var(--vx-sand)">your agent</text><animate attributeName="opacity" dur="8s" values="0;0;1;1;0" keyTimes="0;0.13;0.16;0.9;1" repeatCount="indefinite" /></g>
                        <g opacity="0"><rect x="22" y="114" width="96" height="28" rx="14" style="fill: var(--vx-ink-2); stroke: var(--vx-mint)" /><text x="70" y="132" style="fill: var(--vx-mint)">registry</text><animate attributeName="opacity" dur="8s" values="0;0;1;1;0" keyTimes="0;0.23;0.26;0.9;1" repeatCount="indefinite" /></g>
                        <g opacity="0"><rect x="282" y="20" width="96" height="28" rx="14" style="fill: var(--vx-ink-2); stroke: var(--vx-mint)" /><text x="330" y="38" style="fill: var(--vx-mint)">imported</text><animate attributeName="opacity" dur="8s" values="0;0;1;1;0" keyTimes="0;0.33;0.36;0.9;1" repeatCount="indefinite" /></g>
                        <g opacity="0"><rect x="282" y="114" width="96" height="28" rx="14" style="fill: var(--vx-ink-2); stroke: var(--vx-mint)" /><text x="330" y="132" style="fill: var(--vx-mint)">drafted</text><animate attributeName="opacity" dur="8s" values="0;0;1;1;0" keyTimes="0;0.43;0.46;0.9;1" repeatCount="indefinite" /></g>
                        </g>
                        <circle cx="200" cy="80" r="30" stroke-width="2" style="fill: var(--vx-ink-2); stroke: var(--vx-cream)" />
                        <circle cx="200" cy="80" r="30" fill="none" stroke-width="2" opacity="0" style="stroke: var(--vx-cream)"><animate attributeName="r" dur="8s" values="30;30;52;52" keyTimes="0;0.5;0.62;1" repeatCount="indefinite" /><animate attributeName="opacity" dur="8s" values="0;0;0.8;0;0" keyTimes="0;0.5;0.51;0.62;1" repeatCount="indefinite" /></circle>
                        <text x="200" y="85" font-size="13" text-anchor="middle" style="fill: var(--vx-cream)">crew</text>
                        <g class="mover" opacity="0"><circle r="4" style="fill: var(--vx-sand)" /><animateMotion path="M70 34 L200 80 L330 128" dur="8s" keyPoints="0;0;1;1" keyTimes="0;0.55;0.8;1" calcMode="linear" repeatCount="indefinite" /><animate attributeName="opacity" dur="8s" values="0;0;1;1;0;0" keyTimes="0;0.55;0.56;0.79;0.8;1" repeatCount="indefinite" /></g>
                        </svg>
                        <h3 class="usecase__title">Whatever you can imagine</h3>
                        <p class="usecase__body">Import an agent from about 80 other harnesses, pull a crew from the registry, or have the builder draft one from a premise. Dependency upgrades across every manifest, incident playbooks, compliance bundles, migration sweeps: if an agent can do it, the Software Factory can run it on a sandbox while you sleep.</p>
                    </div>
                </div>
                <!-- Real screen: the Software Factory event stream (image only) -->
                <div
                    v-show="eventsShown"
                    class="pix-band"
                >
                    <SfShots
                        :stems="['sf-events-v2']"
                        @shown="eventsShown = true"
                    />
                </div>
            </div>
        </MkBand>

        <!-- ─── 03 What the big AI labs can't give an agent ───────────────── -->
        <MkBand
            class="intel"
            :wrap="false"
        >
            <div class="mk-wrap">
                <div class="eyebrow">03 · What the big AI labs can't give an agent</div>
                <h2 class="h2 h2--wide">A model's knowledge stops at its training cutoff. <span class="h2__accent">The intelligence never stops arriving.</span></h2>
                <p class="intro intro--wide intro--spaced">Every model from every lab is a snapshot. Since it was trained there have been new CVEs and KEV listings, packages that turned malicious, public exploits, end-of-life dates, vendor patches, EPSS rescores, fresh enrichment and new detection and WAF rules, all arriving as one continuous stream. A web search finds pages about some of it. The Software Factory gives its agents live tools over that stream as reconciled records, so it reasons with today's intelligence.</p>

                <svg viewBox="0 0 1100 320" role="img" aria-label="Animation: a timeline. The model's knowledge bar stops at its training cutoff and stays frozen. The Vulnesis data bar keeps growing past the cutoff while new intelligence arrives after it: a KEV listing, a malicious package, a public exploit, an end-of-life date, a vendor patch, an EPSS rescore and a new detection rule. The agent queries the live data and gets an answer." style="width: 100%; height: auto; display: block" class="t-mono">
                <line x1="40" y1="290" x2="1060" y2="290" stroke="rgba(5,8,13,0.25)" />
                <g font-size="11" style="fill: var(--vx-fg-muted)"><text x="40" y="312">2023</text><text x="300" y="312">2024</text><text x="560" y="312">2025</text><text x="820" y="312">2026</text><text x="1060" y="312" text-anchor="end">today</text></g>
                <line x1="560" y1="20" x2="560" y2="298" stroke-width="2" stroke-dasharray="6 6" style="stroke: var(--vx-gray-500)" />
                <text x="440" y="34" font-size="12" text-anchor="end" style="fill: var(--vx-gray-700)">training cutoff</text>
                <g transform="translate(450 20)"><path d="M10 0 L10 20 M0 10 L20 10 M3 3 L17 17 M17 3 L3 17" stroke-width="2" fill="none" style="stroke: var(--vx-gray-500)" /></g>
                <text x="40" y="70" font-size="13" style="fill: var(--vx-ink)">model knowledge</text>
                <rect x="40" y="80" width="520" height="22" rx="6" style="fill: var(--vx-gray-300)" />
                <rect x="40" y="80" width="520" height="22" rx="6" opacity="0.6" style="fill: var(--vx-gray-500)"><animate attributeName="opacity" values="0.6;0.25;0.6" dur="3s" repeatCount="indefinite" /></rect>
                <text x="40" y="172" font-size="13" style="fill: var(--vx-ink)">Vulnesis intelligence</text>
                <rect x="40" y="182" width="520" height="22" rx="6" style="fill: var(--vx-mint-strong)" />
                <rect x="560" y="182" width="500" height="22" rx="6" style="fill: var(--vx-mint)"><animate attributeName="width" values="0;500;500" keyTimes="0;0.75;1" dur="12s" repeatCount="indefinite" /></rect>
                <g font-size="11" text-anchor="middle">
                <g opacity="0"><line x1="600" y1="182" x2="600" y2="156" stroke-width="2" style="stroke: var(--vx-coral)" /><circle cx="600" cy="193" r="5" style="fill: var(--vx-ink)" /><rect x="556" y="132" width="88" height="22" rx="11" style="fill: var(--vx-coral)" /><text x="600" y="147" style="fill: var(--vx-ink)">KEV listed</text><animate attributeName="opacity" values="0;0;1;1;0" keyTimes="0;0.05;0.07;0.95;1" dur="12s" repeatCount="indefinite" /></g>
                <g opacity="0"><line x1="660" y1="204" x2="660" y2="230" stroke-width="2" style="stroke: var(--vx-sand-amber)" /><circle cx="660" cy="193" r="5" style="fill: var(--vx-ink)" /><rect x="600" y="232" width="120" height="22" rx="11" style="fill: var(--vx-sand-amber)" /><text x="660" y="247" style="fill: var(--vx-ink)">malicious pkg</text><animate attributeName="opacity" values="0;0;1;1;0" keyTimes="0;0.13;0.15;0.95;1" dur="12s" repeatCount="indefinite" /></g>
                <g opacity="0"><line x1="730" y1="182" x2="730" y2="156" stroke-width="2" style="stroke: var(--vx-ink)" /><circle cx="730" cy="193" r="5" style="fill: var(--vx-ink)" /><rect x="670" y="132" width="120" height="22" rx="11" style="fill: var(--vx-ink)" /><text x="730" y="147" style="fill: var(--vx-mint)">public exploit</text><animate attributeName="opacity" values="0;0;1;1;0" keyTimes="0;0.21;0.23;0.95;1" dur="12s" repeatCount="indefinite" /></g>
                <g opacity="0"><line x1="800" y1="204" x2="800" y2="230" stroke-width="2" style="stroke: var(--vx-ink)" /><circle cx="800" cy="193" r="5" style="fill: var(--vx-ink)" /><rect x="744" y="232" width="112" height="22" rx="11" style="fill: var(--vx-sand); stroke: var(--vx-ink)" /><text x="800" y="247" style="fill: var(--vx-ink)">EOL announced</text><animate attributeName="opacity" values="0;0;1;1;0" keyTimes="0;0.29;0.31;0.95;1" dur="12s" repeatCount="indefinite" /></g>
                <g opacity="0"><line x1="870" y1="182" x2="870" y2="156" stroke-width="2" style="stroke: var(--vx-mint-strong)" /><circle cx="870" cy="193" r="5" style="fill: var(--vx-ink)" /><rect x="814" y="132" width="112" height="22" rx="11" style="fill: var(--vx-mint-light)" /><text x="870" y="147" style="fill: var(--vx-ink)">vendor patch</text><animate attributeName="opacity" values="0;0;1;1;0" keyTimes="0;0.37;0.39;0.95;1" dur="12s" repeatCount="indefinite" /></g>
                <g opacity="0"><line x1="935" y1="204" x2="935" y2="230" stroke-width="2" style="stroke: var(--vx-gray-700)" /><circle cx="935" cy="193" r="5" style="fill: var(--vx-ink)" /><rect x="879" y="232" width="112" height="22" rx="11" style="fill: var(--vx-gray-300); stroke: var(--vx-gray-700)" /><text x="935" y="247" style="fill: var(--vx-ink)">EPSS rescored</text><animate attributeName="opacity" values="0;0;1;1;0" keyTimes="0;0.45;0.47;0.95;1" dur="12s" repeatCount="indefinite" /></g>
                <g opacity="0"><line x1="1000" y1="182" x2="1000" y2="156" stroke-width="2" style="stroke: var(--vx-ink)" /><circle cx="1000" cy="193" r="5" style="fill: var(--vx-ink)" /><rect x="940" y="132" width="120" height="22" rx="11" style="fill: var(--vx-white); stroke: var(--vx-ink)" /><text x="1000" y="147" style="fill: var(--vx-ink)">new WAF rule</text><animate attributeName="opacity" values="0;0;1;1;0" keyTimes="0;0.53;0.55;0.95;1" dur="12s" repeatCount="indefinite" /></g>
                </g>
                <g opacity="0"><rect x="760" y="50" width="300" height="58" rx="12" style="fill: var(--vx-ink)" /><text x="778" y="74" font-size="12" fill="rgba(230,235,242,0.7)">agent › vulnetix_vuln</text><text x="778" y="95" font-size="12" style="fill: var(--vx-mint)">KEV · exploit · patch 2.3.4 · WAF rule</text><animate attributeName="opacity" values="0;0;1;1;0" keyTimes="0;0.7;0.72;0.95;1" dur="12s" repeatCount="indefinite" /></g>
                </svg>

                <div class="split context">
                    <div class="context__copy">
                        <h3 class="h3-display h3-display--md">Context from your own estate, as a graph.</h3>
                        <p class="side-body">A lab's agent starts each task by reading files and guessing at structure. Belai computes a repo map for every session: paths, detected commands, test suites and git metadata, with no file contents. The Tech Stack Graph adds what your scans already know, linking repositories, packages, languages, services and the findings on each.</p>
                        <p class="side-body">Together with the scanner output Belai indexes for search by meaning, that gives the agent a retrieval graph over your whole estate. It answers "where else do we use this package?" from the graph instead of a grep across one checkout.</p>
                    </div>
                    <div class="context__art">
                        <svg viewBox="0 0 480 320" role="img" aria-label="Animation: a graph of repositories, packages, languages and findings. A question from the agent enters the graph, the matching nodes light up along their links, and an answer listing three repositories returns." style="width: 100%; height: auto" class="t-mono">
                        <g stroke="rgba(255,196,0,0.28)" stroke-width="1.5">
                        <line x1="240" y1="160" x2="110" y2="80" /><line x1="240" y1="160" x2="110" y2="240" /><line x1="240" y1="160" x2="370" y2="80" /><line x1="240" y1="160" x2="370" y2="240" />
                        <line x1="110" y1="80" x2="60" y2="160" /><line x1="110" y1="240" x2="60" y2="160" /><line x1="370" y1="80" x2="430" y2="160" /><line x1="370" y1="240" x2="430" y2="160" />
                        <line x1="110" y1="80" x2="240" y2="40" /><line x1="370" y1="80" x2="240" y2="40" /><line x1="110" y1="240" x2="240" y2="290" />
                        </g>
                        <g stroke-width="3" fill="none" opacity="0" style="stroke: var(--vx-mint)">
                        <path d="M240 160 L110 80 M240 160 L370 80 M240 160 L110 240" />
                        <animate attributeName="opacity" values="0;0;1;1;0" keyTimes="0;0.3;0.36;0.85;1" dur="8s" repeatCount="indefinite" />
                        </g>
                        <g font-size="11" text-anchor="middle">
                        <circle cx="240" cy="160" r="30" stroke-width="2" style="fill: var(--vx-ink-2); stroke: var(--vx-sand)" /><text x="240" y="158" style="fill: var(--vx-sand)">your-dep</text><text x="240" y="172" style="fill: var(--vx-sand)">2.3.0</text>
                        <g><circle cx="110" cy="80" r="24" fill="rgb(11, 17, 26)" style="stroke: var(--vx-mint)"><animate attributeName="fill" values="rgb(11, 17, 26);rgb(11, 17, 26);rgb(116, 70, 0);rgb(116, 70, 0);rgb(11, 17, 26)" keyTimes="0;0.34;0.38;0.85;1" dur="8s" repeatCount="indefinite" /></circle><text x="110" y="84" style="fill: var(--vx-bone)">api</text></g>
                        <g><circle cx="370" cy="80" r="24" fill="rgb(11, 17, 26)" style="stroke: var(--vx-mint)"><animate attributeName="fill" values="rgb(11, 17, 26);rgb(11, 17, 26);rgb(116, 70, 0);rgb(116, 70, 0);rgb(11, 17, 26)" keyTimes="0;0.38;0.42;0.85;1" dur="8s" repeatCount="indefinite" /></circle><text x="370" y="84" style="fill: var(--vx-bone)">web</text></g>
                        <g><circle cx="110" cy="240" r="24" fill="rgb(11, 17, 26)" style="stroke: var(--vx-mint)"><animate attributeName="fill" values="rgb(11, 17, 26);rgb(11, 17, 26);rgb(116, 70, 0);rgb(116, 70, 0);rgb(11, 17, 26)" keyTimes="0;0.42;0.46;0.85;1" dur="8s" repeatCount="indefinite" /></circle><text x="110" y="244" style="fill: var(--vx-bone)">worker</text></g>
                        <circle cx="370" cy="240" r="24" stroke="rgba(255,196,0,0.4)" style="fill: var(--vx-ink-2)" /><text x="370" y="244" fill="rgba(230,235,242,0.6)">docs</text>
                        <circle cx="60" cy="160" r="18" stroke="rgba(255,196,0,0.4)" style="fill: var(--vx-ink-2)" /><text x="60" y="164" fill="rgba(230,235,242,0.6)">go</text>
                        <circle cx="430" cy="160" r="18" stroke="rgba(255,196,0,0.4)" style="fill: var(--vx-ink-2)" /><text x="430" y="164" fill="rgba(230,235,242,0.6)">ts</text>
                        <circle cx="240" cy="40" r="18" stroke="rgba(255,107,115,0.6)" style="fill: var(--vx-ink-2)" /><text x="240" y="44" style="fill: var(--vx-coral)">CVE</text>
                        <circle cx="240" cy="290" r="18" stroke="rgba(255,196,0,0.4)" style="fill: var(--vx-ink-2)" /><text x="240" y="294" fill="rgba(230,235,242,0.6)">k8s</text>
                        </g>
                        <g opacity="0"><rect x="10" y="6" width="200" height="26" rx="13" style="fill: var(--vx-sand)" /><text x="110" y="23" font-size="11" text-anchor="middle" style="fill: var(--vx-ink)">where do we use your-dep?</text><animate attributeName="opacity" values="0;1;1;0;0" keyTimes="0;0.05;0.3;0.34;1" dur="8s" repeatCount="indefinite" /></g>
                        <g opacity="0"><rect x="290" y="6" width="180" height="26" rx="13" style="fill: var(--vx-mint)" /><text x="380" y="23" font-size="11" text-anchor="middle" style="fill: var(--vx-ink)">api, web, worker</text><animate attributeName="opacity" values="0;0;1;1;0" keyTimes="0;0.5;0.53;0.85;1" dur="8s" repeatCount="indefinite" /></g>
                        </svg>
                    </div>
                </div>

                <div class="graph-shot">
                    <div class="frame">
                        <div class="frame-bar"><i /><i /><i /><div class="frame-url">resolve.vulnes.is/graph · Tech Stack Graph</div></div>
                        <img class="shot" :src="shots.graph" alt="The Tech Stack Graph in the Resolve Platform: repositories, packages and findings linked as one graph" loading="lazy">
                    </div>
                    <div class="lens">
                        <img :src="shots.graph" alt="" loading="lazy">
                    </div>
                    <div class="cap graph-shot__cap">real estate, real links</div>
                </div>

                <div class="compare">
                    <div class="compare__scroll">
                        <table class="compare__table">
                            <thead>
                                <tr>
                                    <th>For an agent doing security work</th>
                                    <th class="compare__us-head">Software Factory on a Keleustes Sandbox</th>
                                    <th>A big-lab coding agent</th>
                                </tr>
                            </thead>
                            <tbody>
                                <tr v-for="row in comparison" :key="row.need">
                                    <td>{{ row.need }}</td>
                                    <td class="compare__us">{{ row.us }}</td>
                                    <td class="compare__lab">{{ row.lab }}</td>
                                </tr>
                            </tbody>
                        </table>
                    </div>
                </div>

                <div class="split harness dark">
                    <div class="harness__copy">
                        <div class="eyebrow eyebrow--light">Already happy with your agent?</div>
                        <h3 class="h3-display h3-display--md h3-display--light harness__title">The same intelligence works inside 40+ harnesses.</h3>
                        <p class="side-body side-body--light harness__body">
                            Belai is the safer harness, and you do not have to switch to it. Our Agent Skills and the MCP server bring the live database, the dependency guard and the security workflows into the agent your team already runs, <RouterLink to="/features/community" class="inline-link" @click="track('community_link_clicked')">at no cost</RouterLink>.
                        </p>
                        <RouterLink to="/agents" class="btn btn--mint" @click="track('agent_guides_clicked')">See the agent guides</RouterLink>
                    </div>
                    <div class="harness__art">
                        <svg viewBox="0 0 480 260" role="img" aria-label="Animation: the Vulnesis skills and MCP server at the centre connect in turn to Claude Code, Codex, Cursor, GitHub Copilot, Gemini CLI, Windsurf, Zed, opencode, Amp and Pi." style="width: 100%; height: auto" class="t-mono">
                        <g stroke="rgba(255,196,0,0.25)" stroke-width="1.5">
                        <line x1="240" y1="130" x2="70" y2="30" /><line x1="240" y1="130" x2="240" y2="22" /><line x1="240" y1="130" x2="410" y2="30" />
                        <line x1="240" y1="130" x2="40" y2="130" /><line x1="240" y1="130" x2="440" y2="130" />
                        <line x1="240" y1="130" x2="70" y2="230" /><line x1="240" y1="130" x2="240" y2="240" /><line x1="240" y1="130" x2="410" y2="230" />
                        </g>
                        <g class="mover">
                        <circle r="4" style="fill: var(--vx-mint)"><animateMotion path="M240 130 L70 30" dur="4s" begin="0s" repeatCount="indefinite" /></circle>
                        <circle r="4" style="fill: var(--vx-mint)"><animateMotion path="M240 130 L410 30" dur="4s" begin="0.5s" repeatCount="indefinite" /></circle>
                        <circle r="4" style="fill: var(--vx-mint)"><animateMotion path="M240 130 L440 130" dur="4s" begin="1s" repeatCount="indefinite" /></circle>
                        <circle r="4" style="fill: var(--vx-mint)"><animateMotion path="M240 130 L410 230" dur="4s" begin="1.5s" repeatCount="indefinite" /></circle>
                        <circle r="4" style="fill: var(--vx-mint)"><animateMotion path="M240 130 L240 240" dur="4s" begin="2s" repeatCount="indefinite" /></circle>
                        <circle r="4" style="fill: var(--vx-mint)"><animateMotion path="M240 130 L70 230" dur="4s" begin="2.5s" repeatCount="indefinite" /></circle>
                        <circle r="4" style="fill: var(--vx-mint)"><animateMotion path="M240 130 L40 130" dur="4s" begin="3s" repeatCount="indefinite" /></circle>
                        <circle r="4" style="fill: var(--vx-mint)"><animateMotion path="M240 130 L240 22" dur="4s" begin="3.5s" repeatCount="indefinite" /></circle>
                        </g>
                        <g font-size="11" text-anchor="middle">
                        <rect x="18" y="18" width="104" height="24" rx="12" stroke="rgba(255,196,0,0.5)" style="fill: var(--vx-ink-2)" /><text x="70" y="34" style="fill: var(--vx-bone)">Claude Code</text>
                        <rect x="198" y="10" width="84" height="24" rx="12" stroke="rgba(255,196,0,0.5)" style="fill: var(--vx-ink-2)" /><text x="240" y="26" style="fill: var(--vx-bone)">Codex</text>
                        <rect x="364" y="18" width="92" height="24" rx="12" stroke="rgba(255,196,0,0.5)" style="fill: var(--vx-ink-2)" /><text x="410" y="34" style="fill: var(--vx-bone)">Cursor</text>
                        <rect x="0" y="118" width="80" height="24" rx="12" stroke="rgba(255,196,0,0.5)" style="fill: var(--vx-ink-2)" /><text x="40" y="134" style="fill: var(--vx-bone)">Copilot</text>
                        <rect x="394" y="118" width="86" height="24" rx="12" stroke="rgba(255,196,0,0.5)" style="fill: var(--vx-ink-2)" /><text x="437" y="134" style="fill: var(--vx-bone)">Gemini CLI</text>
                        <rect x="22" y="218" width="96" height="24" rx="12" stroke="rgba(255,196,0,0.5)" style="fill: var(--vx-ink-2)" /><text x="70" y="234" style="fill: var(--vx-bone)">Windsurf</text>
                        <rect x="190" y="228" width="100" height="24" rx="12" stroke="rgba(255,196,0,0.5)" style="fill: var(--vx-ink-2)" /><text x="240" y="244" style="fill: var(--vx-bone)">Zed · Amp · Pi</text>
                        <rect x="358" y="218" width="104" height="24" rx="12" stroke="rgba(255,196,0,0.5)" style="fill: var(--vx-ink-2)" /><text x="410" y="234" style="fill: var(--vx-bone)">opencode</text>
                        </g>
                        <circle cx="240" cy="130" r="46" stroke-width="2" style="fill: var(--vx-ink-3); stroke: var(--vx-mint)" />
                        <circle cx="240" cy="130" r="46" fill="none" stroke-width="2" style="stroke: var(--vx-mint)"><animate attributeName="r" values="46;62" dur="2s" repeatCount="indefinite" /><animate attributeName="opacity" values="0.6;0" dur="2s" repeatCount="indefinite" /></circle>
                        <text x="240" y="126" font-size="12" text-anchor="middle" style="fill: var(--vx-cream)">skills</text>
                        <text x="240" y="144" font-size="12" text-anchor="middle" style="fill: var(--vx-mint)">+ MCP</text>
                        <text x="472" y="196" fill="rgba(230,235,242,0.5)" font-size="11" text-anchor="end">and 30+ more</text>
                        </svg>
                    </div>
                </div>
            </div>
        </MkBand>

        <!-- ─── 04 Safety ─────────────────────────────────────────────────── -->
        <MkBand
            class="safety-band"
            :wrap="false"
        >
            <div class="mk-wrap">
                <div class="eyebrow">04 · Safety</div>
                <h2 class="h2 h2--mid">Safe enough to leave running while you sleep.</h2>
                <p class="intro intro--spaced-lg">An always-on agent is only useful if you can stop worrying about it. Every way into the model and every way out of the machine has a gate, and every gate fails closed.</p>

                <div class="split safety">
                    <div class="safety__panel dark">
                        <h3 class="safety__title">The key never enters the machine</h3>
                        <p class="safety__body">The sandbox holds a placeholder. The Cloudflare edge checks the request belongs to this sandbox and swaps in the real key for that one call.</p>
                        <svg viewBox="0 0 460 220" role="img" aria-label="Illustration: a request leaves the sandbox carrying a placeholder key. At the Cloudflare edge it is checked and the real key is attached, only for the hop to the provider. The answer comes back without the key." style="width: 100%; height: auto" class="t-mono">
                        <rect x="10" y="50" width="120" height="90" rx="12" style="fill: var(--vx-ink-2); stroke: var(--vx-mint)" />
                        <text x="70" y="86" font-size="13" text-anchor="middle" style="fill: var(--vx-cream)">sandbox</text>
                        <text x="70" y="110" font-size="12" text-anchor="middle" style="fill: var(--vx-sand-amber)">key: ••••</text>
                        <rect x="170" y="50" width="120" height="90" rx="12" style="fill: var(--vx-ink-2); stroke: var(--vx-sand)" />
                        <rect x="170" y="50" width="120" height="90" rx="12" opacity="0" style="fill: var(--vx-sand)"><animate attributeName="opacity" dur="7s" values="0;0;0.35;0;0" keyTimes="0;0.22;0.27;0.34;1" repeatCount="indefinite" /></rect>
                        <text x="230" y="86" font-size="13" text-anchor="middle" style="fill: var(--vx-cream)">edge</text>
                        <text x="230" y="110" fill="rgba(230,235,242,0.6)" font-size="12" text-anchor="middle">this sandbox?</text>
                        <rect x="330" y="50" width="120" height="90" rx="12" style="fill: var(--vx-ink-2); stroke: var(--vx-mint)" />
                        <text x="390" y="86" font-size="13" text-anchor="middle" style="fill: var(--vx-cream)">provider</text>
                        <text x="390" y="110" fill="rgba(230,235,242,0.6)" font-size="12" text-anchor="middle">System One · LLMs</text>
                        <line x1="130" y1="95" x2="170" y2="95" stroke="rgba(255,196,0,0.4)" stroke-dasharray="3 5" />
                        <line x1="290" y1="95" x2="330" y2="95" stroke="rgba(255,196,0,0.4)" stroke-dasharray="3 5" />
                        <g class="mover" opacity="0">
                        <rect x="-30" y="-12" width="60" height="24" rx="12" style="fill: var(--vx-ink-3); stroke: var(--vx-sand-amber)" /><text x="0" y="5" font-size="12" text-anchor="middle" style="fill: var(--vx-sand-amber)">••••</text>
                        <animateMotion path="M70 30 L230 30" dur="7s" keyPoints="0;0;1;1" keyTimes="0;0.04;0.24;1" calcMode="linear" repeatCount="indefinite" />
                        <animate attributeName="opacity" dur="7s" values="0;1;1;0;0" keyTimes="0;0.04;0.24;0.26;1" repeatCount="indefinite" />
                        </g>
                        <g class="mover" opacity="0">
                        <rect x="-30" y="-12" width="60" height="24" rx="12" style="fill: var(--vx-sand)" />
                        <circle cx="-12" cy="0" r="5" fill="none" stroke-width="2" style="stroke: var(--vx-ink)" /><path d="M-7 0 L14 0 M8 0 L8 5 M13 0 L13 4" stroke-width="2" fill="none" style="stroke: var(--vx-ink)" />
                        <animateMotion path="M230 30 L390 30" dur="7s" keyPoints="0;0;1;1" keyTimes="0;0.28;0.48;1" calcMode="linear" repeatCount="indefinite" />
                        <animate attributeName="opacity" dur="7s" values="0;0;1;1;0;0" keyTimes="0;0.27;0.29;0.48;0.5;1" repeatCount="indefinite" />
                        </g>
                        <g class="mover" opacity="0">
                        <rect x="-30" y="-12" width="60" height="24" rx="12" style="fill: var(--vx-mint)" /><text x="0" y="5" font-size="12" text-anchor="middle" style="fill: var(--vx-ink)">reply</text>
                        <animateMotion path="M390 166 L70 166" dur="7s" keyPoints="0;0;1;1" keyTimes="0;0.56;0.86;1" calcMode="linear" repeatCount="indefinite" />
                        <animate attributeName="opacity" dur="7s" values="0;0;1;1;0;0" keyTimes="0;0.55;0.57;0.86;0.9;1" repeatCount="indefinite" />
                        </g>
                        <text x="230" y="208" fill="rgba(230,235,242,0.5)" font-size="11" text-anchor="middle">the real key exists only at the edge, for one request</text>
                        </svg>
                    </div>
                    <div class="safety__panel dark">
                        <h3 class="safety__title">Egress you can see</h3>
                        <p class="safety__body">The container starts offline. Log mode counts every host while you learn; deny mode refuses all but your list. An SDK phoning home shows up as a host you never asked for.</p>
                        <div class="egress">
                            <div v-for="r in egressRows" :key="r.host" class="egress__row">
                                <span>{{ r.host }}</span><span :class="`egress__verdict egress__verdict--${r.tone}`">{{ r.verdict }}</span>
                            </div>
                        </div>
                    </div>
                </div>

                <div class="grid3 safety-cards">
                    <div v-for="c in safetyCards" :key="c.title" class="rule-card">
                        <h3 class="rule-card__title">{{ c.title }}</h3>
                        <p class="rule-card__body">{{ c.body }}</p>
                    </div>
                </div>
            </div>
        </MkBand>

        <!-- ─── 05 Quality of life ────────────────────────────────────────── -->
        <MkBand
            tone="sand"
            class="qol"
            :wrap="false"
        >
            <div class="mk-wrap">
                <div class="eyebrow eyebrow--brown">05 · Quality of life</div>
                <h2 class="h2 h2--mid">The small things you would otherwise write a skills.md for.</h2>
                <p class="intro intro--spaced-lg qol__intro">Every one of these ships in Belai and is tested in its repository. In the Software Factory they are already set up.</p>
                <div class="grid4">
                    <div v-for="c in qolCards" :key="c.title" class="qol-card">
                        <div class="qol-card__tag">{{ c.tag }}</div>
                        <h3 class="qol-card__title">{{ c.title }}</h3>
                        <p class="qol-card__body">{{ c.body }}</p>
                    </div>
                </div>
            </div>
        </MkBand>

        <!-- ─── 06 Sizes and the trust stack ──────────────────────────────── -->
        <MkBand
            class="sizes-band"
            :wrap="false"
        >
            <div class="mk-wrap">
                <div class="eyebrow">06 · Sizes and the trust stack</div>
                <div class="split sizes">
                    <h2 class="h2 sizes__title">Small, Medium or Large, every sandbox ships the same trust stack.</h2>
                    <div class="sizes__list">
                        <div v-for="s in PIX_SANDBOX_SIZES" :key="s.size" class="size" :class="{ 'size--featured': s.size === 'medium' }">
                            <div>
                                <div class="size__name">{{ s.label }}</div>
                                <div class="size__spec">{{ sizeSpec(s) }}</div>
                            </div>
                            <div class="size__price">{{ priceLabel(s.priceCents) }}</div>
                        </div>
                        <div class="sizes__note">USD per month per sandbox, 20 GB disk, resize from billing.</div>
                    </div>
                </div>

                <div class="grid4 trust">
                    <div v-for="c in trustCards" :key="c.title" class="trust-card" :class="{ 'trust-card--dark': c.dark }">
                        <div class="cap trust-card__tag">{{ c.tag }}</div>
                        <h3 class="trust-card__title">{{ c.title }}</h3>
                        <p class="trust-card__body">{{ c.body }}</p>
                    </div>
                </div>

                <div class="split chain">
                    <div class="chain__supply">
                        <div class="cap cap--brown">supply chain you can read</div>
                        <h3 class="chain__title">No black box underneath.</h3>
                        <p class="chain__body">Many cloud providers still ship base images whose contents you have to take on trust. Every package in a Keleustes Sandbox is listed in CycloneDX and SPDX SBOMs and pinned by a lock file, from package ecosystems you control.</p>
                        <div class="chain__files">
                            <span v-for="f in supplyFiles" :key="f" class="chain__file">{{ f }}</span>
                        </div>
                    </div>
                    <div class="chain__prov dark">
                        <div class="cap cap--mint">provenance you can verify</div>
                        <h3 class="chain__title chain__title--light">SLSA v1.0 Build Level 2, and reproducible.</h3>
                        <p class="chain__body chain__body--light">The image is built on GitHub-hosted runners, built twice, and shipped only when both builds give the same hash. The build signs an in-toto SLSA provenance statement for the registry digest with Sigstore keyless signing, verifies it with cosign before publishing, and publishes the SBOMs and the bundle through the Transparency Exchange.</p>
                        <pre class="chain__cmd">{{ cosignCmd }}</pre>
                        <div class="chain__links">
                            <a :href="urlFor(`/resolve/tea/product/${TEA_PRODUCT}`)" @click="track('tea_explorer_clicked')">Open Vulnesis/pix-sandbox in TEA Explorer</a>
                            <a :href="`/tea/v1/product/${TEA_PRODUCT}/releases`" @click="track('tea_api_clicked')">Every image release, via the TEA API</a>
                            <RouterLink to="/articles/closed-source-transparency-tea" @click="track('tea_article_clicked')">How closed source gets provenance</RouterLink>
                        </div>
                    </div>
                </div>

                <div class="split gna">
                    <div class="gna__mark">GNA 110</div>
                    <div class="gna__copy">
                        <h3 class="gna__title">Vulnesis is a Global CVE (GCVE) Numbering Authority.</h3>
                        <p class="gna__body">We issue vulnerability identifiers, run a coordinated disclosure programme and publish every record in public. The Software Factory, the Keleustes Sandbox under it, the other products and the Community tier are built by a team that does this security research every day.</p>
                    </div>
                    <RouterLink to="/vdp" class="gna__btn" @click="track('vdp_clicked')">Our disclosure programme</RouterLink>
                </div>
            </div>
        </MkBand>

        <!-- ─── Closing CTA ───────────────────────────────────────────────── -->
        <MkCta
            eyebrow="Keleustes Sandbox"
            :location="GA_LABEL"
            lede="Start a Keleustes Sandbox, choose your repositories and languages, launch, and send your first finding."
        >
            <template #title>
                Send the Software Factory its <em>first finding.</em>
            </template>
            <div class="polaroids">
                <div class="polaroid polaroid--left">
                    <img :src="shots.belaiSite" alt="The Belai website: You prompt. We secure the harness." loading="lazy">
                    <div class="polaroid__cap">belai.vulnes.is · Apache-2.0</div>
                </div>
                <div class="polaroid polaroid--right">
                    <img :src="shots.featurePage" alt="The Keleustes Sandbox feature page on vulnes.is" loading="lazy">
                    <div class="polaroid__cap">vulnes.is/features/keleustes-sandbox</div>
                </div>
            </div>
            <template #actions>
                <a
                    :href="buyLink"
                    class="mk-cta__btn mk-cta__btn--sand"
                    @click.prevent="buy('closing')"
                >Start a sandbox</a>
                <RouterLink
                    to="/features/software-factory"
                    class="mk-cta__btn mk-cta__btn--ghost"
                    @click="track('software_factory_clicked')"
                >
                    See the Software Factory
                </RouterLink>
                <RouterLink
                    to="/features/keleustes-sandbox"
                    class="mk-cta__btn mk-cta__btn--ghost"
                    @click="track('feature_tour_clicked')"
                >
                    Read about the Keleustes Sandbox
                </RouterLink>
            </template>
        </MkCta>

        <PixSandboxBuyDialog
            v-model="sandboxPicker"
            source="article-pix-sandbox"
        />
    </SeoPageLayout>
</template>

<style lang="scss" scoped>
@use "@styles/marketing" as mk;

@include mk.all;
@include mk.prose;

// Families for the SVG text, set by class so no family is written out.
.t-mono { font-family: mk.$mono; }
.t-sans { font-family: mk.$sans; }
.t-display { font-family: mk.$display; }

// A dark panel inside a light band.
.dark { background: var(--vx-ink); color: var(--vx-bone); }

.grid2 { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 20px; }
.grid3 { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 20px; }
.grid4 { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 16px; }
.split { display: flex; }

.cap { font-family: mk.$mono; font-size: 12px; letter-spacing: 0.12em; text-transform: uppercase; }
.cap--teal { color: mk.$mint-on-light; }
.cap--mint { color: var(--vx-mint); }
.cap--brown { color: var(--vx-ink); }

// ── Buttons ───────────────────────────────────────────
.btn {
    display: inline-flex;
    align-items: center;
    min-height: 46px;
    padding: 0 22px;
    border-radius: 10px;
    font-weight: 600;
    font-size: 15px;
    text-decoration: none;
    transition: filter 0.2s ease, transform 0.2s ease;

    &:hover { filter: brightness(1.08); transform: translateY(-1px); }

    @media (prefers-reduced-motion: reduce) { transition: none; &:hover { transform: none; } }
}
.btn--mint { background: var(--vx-mint); color: var(--vx-ink); }

// ── Lede: the gate diagram, then the story ────────────
.hero-art { margin: 0 0 72px; }
.lede__first { font-family: mk.$display; font-size: 26px; line-height: 1.45; color: var(--vx-ink); }

// ── Section typography ────────────────────────────────
.eyebrow { font-family: mk.$mono; font-size: 12px; letter-spacing: 0.12em; text-transform: uppercase; color: mk.$mint-on-light; }
.eyebrow--light { color: var(--vx-mint); }
.eyebrow--brown { color: var(--vx-ink); }
.h2 {
    font-family: mk.$display;
    font-weight: 400;
    font-size: 52px;
    line-height: 1.04;
    margin: 14px 0 0;
    max-width: 860px;
    color: var(--vx-ink);

    @media (max-width: mk.$bp-md) { font-size: 42px; }
    @media (max-width: mk.$bp-sm) { font-size: 34px; }
}
.h2--light { color: var(--vx-cream); }
.h2--spaced { margin-bottom: 48px; }
.h2--wide { max-width: 940px; }
.h2--mid { max-width: 900px; }
.h2__accent { font-style: italic; color: mk.$mint-on-light; }
.intro { font-size: 18px; line-height: 1.65; max-width: 64ch; margin: 20px 0 0; color: var(--vx-fg-muted); }
.intro--spaced { margin-bottom: 40px; }
.intro--spaced-lg { margin-bottom: 48px; }
.h3-display { font-family: mk.$display; font-weight: 400; font-size: 34px; line-height: 1.1; margin: 14px 0 16px; color: var(--vx-ink); }
.h3-display--md { margin: 0 0 16px; }
.h3-display--light { color: var(--vx-cream); }
.side-body { font-size: 16px; line-height: 1.65; margin: 0 0 14px; color: var(--vx-fg-muted); &:last-child { margin-bottom: 0; } }
.side-body--light { color: mk.$on-dark-body; }

// ── 01 ────────────────────────────────────────────────
.pivot-cards { margin-top: 40px; }
.card { background: var(--vx-white); border: 1px solid mk.$hair-soft; border-radius: 14px; padding: 22px; }
.card__tag { font-family: mk.$mono; font-size: 12px; letter-spacing: 0.12em; text-transform: uppercase; color: mk.$mint-on-light; }
.card__title { font-size: 17px; font-weight: 600; margin: 8px 0 6px; }
.card__body { margin: 0; font-size: 15px; line-height: 1.6; color: var(--vx-fg-muted); }

// ── Browser frames ────────────────────────────────────
.frame { border-radius: 12px; overflow: hidden; background: var(--vx-white); border: 1px solid mk.$hair; box-shadow: mk.$frame-shadow; }
.frame-bar { display: flex; align-items: center; gap: 6px; height: 30px; padding: 0 12px; background: var(--vx-ink-05); }
.frame-bar i { display: block; width: 9px; height: 9px; border-radius: 50%; background: var(--vx-ink-20); }
.frame-url {
    margin-left: 8px; flex: 1; min-width: 0;
    font-family: mk.$mono; font-size: 11px; color: var(--vx-fg-muted);
    overflow: hidden; white-space: nowrap; text-overflow: ellipsis;
}
.shot { display: block; width: 100%; height: auto; }

// ── Real screens stack ────────────────────────────────
.screens__split { gap: 56px; align-items: center; }
.screens__copy { flex: 0 1 360px; min-width: 0; }
.stack { position: relative; flex: 1 1 0; min-width: 0; height: 560px; perspective: 1800px; }
.stack .frame { position: absolute; width: 62%; }
.stack__back { left: 0; top: 40px; transform: rotateY(16deg) rotateX(4deg) translateZ(-60px); z-index: 1; }
.stack__mid { right: 0; top: 0; transform: rotateY(-14deg) rotateX(4deg) translateZ(-30px); z-index: 2; }
.stack__front { left: 18%; top: 210px; z-index: 3; }

@keyframes floaty { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-10px); } }
.floaty { animation: floaty 6s ease-in-out infinite; }

// ── 02 use cases (ink) ────────────────────────────────
.usecase {
    background: var(--vx-ink-3); border: 1px solid var(--vx-mint-20); border-radius: 16px; padding: 32px;
    display: flex; flex-direction: column; gap: 16px;
}
.usecase__title { font-size: 20px; font-weight: 600; margin: 0; color: var(--vx-cream); }
.usecase__body { margin: 0; font-size: 15px; line-height: 1.65; color: mk.$on-dark-body; }

// The event stream capture sits under the use cases in the same ink band.
.pix-band { margin-top: 56px; overflow: hidden; }

// ── 03 big labs ───────────────────────────────────────
.context { gap: 32px; align-items: stretch; margin-top: 56px; }
.context__copy { flex: 1 1 0; min-width: 0; }
.context__art { flex: 1 1 0; min-width: 0; background: var(--vx-ink); border-radius: 16px; padding: 24px; }

.graph-shot { position: relative; margin-top: 56px; }
.lens {
    position: absolute; right: -24px; bottom: -40px; width: 230px; height: 230px; border-radius: 50%;
    overflow: hidden; border: 4px solid var(--vx-mint); box-shadow: mk.$frame-shadow; background: var(--vx-white);
}
.lens img { position: absolute; max-width: none; width: 1400px; left: -692px; top: -536px; }
.graph-shot__cap { position: absolute; right: 230px; bottom: -36px; background: var(--vx-ink); color: var(--vx-mint); padding: 8px 12px; border-radius: 6px; }

.compare { margin-top: 56px; border-radius: 14px; overflow: hidden; border: 1px solid mk.$hair; }
.compare__scroll { overflow-x: auto; }
.compare__table {
    width: 100%; min-width: 720px; border-collapse: collapse; font-size: 15px; background: var(--vx-white);

    thead tr { background: var(--vx-ink); color: var(--vx-cream); text-align: left; }
    th { padding: 18px 22px; font-weight: 600; }
    td { padding: 16px 22px; }
    tbody tr { border-top: 1px solid mk.$hair-soft; }
}
.compare__us-head { color: var(--vx-mint); }
.compare__us { color: mk.$mint-on-light; font-weight: 600; }
.compare__lab { color: var(--vx-fg-muted); }

.harness { gap: 40px; align-items: center; margin-top: 40px; border-radius: 16px; padding: 40px; }
.harness__copy, .harness__art { flex: 1 1 0; min-width: 0; }
.harness__title { margin: 12px 0 14px; }
.harness__body { margin-bottom: 22px; }
.inline-link { color: var(--vx-mint); text-decoration: underline; text-underline-offset: 3px; &:hover { color: var(--vx-cream); } }

// ── 04 safety ─────────────────────────────────────────
.safety { gap: 32px; align-items: stretch; }
.safety__panel { flex: 1 1 0; min-width: 0; border-radius: 16px; padding: 32px; }
.safety__title { font-size: 20px; font-weight: 600; margin: 0 0 6px; color: var(--vx-cream); }
.safety__body { margin: 0 0 20px; font-size: 15px; line-height: 1.6; color: mk.$on-dark-body; }
.egress { font-family: mk.$mono; font-size: 13px; display: flex; flex-direction: column; gap: 8px; }
.egress__row { display: flex; justify-content: space-between; gap: 12px; padding: 10px 14px; background: var(--vx-ink-3); border-radius: 6px; }
.egress__verdict--always { color: var(--vx-mint); }
.egress__verdict--allow { color: var(--vx-mint-light); }
.egress__verdict--deny { color: var(--vx-coral); }
.safety-cards { margin-top: 32px; }
.rule-card { border-top: 2px solid var(--vx-ink); padding-top: 20px; }
.rule-card__title { font-size: 17px; font-weight: 600; margin: 0 0 8px; }
.rule-card__body { margin: 0; font-size: 15px; line-height: 1.6; color: var(--vx-fg-muted); }

// ── 05 quality of life (sand) ─────────────────────────
.qol__intro { color: var(--vx-fg-muted); }
.qol-card { background: var(--vx-cream); border: 1px solid mk.$hair-soft; border-radius: 14px; padding: 22px; }
.qol-card__tag { font-family: mk.$mono; font-size: 11px; letter-spacing: 0.12em; text-transform: uppercase; color: mk.$mint-on-light; }
.qol-card__title { font-size: 17px; font-weight: 600; margin: 8px 0 6px; }
.qol-card__body { margin: 0; font-size: 14px; line-height: 1.55; color: var(--vx-fg-muted); }

// ── 06 sizes and trust ────────────────────────────────
.sizes { gap: 48px; align-items: flex-end; margin-top: 16px; }
.sizes__title { flex: 1 1 0; min-width: 0; margin: 0; }
.sizes__list { flex: 1 1 0; min-width: 0; display: flex; flex-direction: column; gap: 10px; }
.size {
    display: flex; justify-content: space-between; align-items: center; gap: 16px; padding: 16px 22px;
    background: var(--vx-white); border: 1px solid mk.$hair-soft; border-radius: 12px;
}
.size__name { font-weight: 600; font-size: 17px; }
.size__spec { font-size: 13px; color: var(--vx-fg-muted); }
.size__price { font-family: mk.$display; font-size: 30px; }
.size--featured { background: var(--vx-ink); color: var(--vx-cream); border-color: var(--vx-ink); }
.size--featured .size__spec { color: mk.$on-dark-body; }
.size--featured .size__price { color: var(--vx-mint); }
.sizes__note { font-size: 12px; color: var(--vx-fg-muted); }

.trust { margin-top: 48px; }
.trust-card { background: var(--vx-white); border: 1px solid mk.$hair-soft; border-radius: 14px; padding: 22px; }
.trust-card__tag { color: mk.$mint-on-light; }
.trust-card__title { font-size: 17px; font-weight: 600; margin: 10px 0 6px; }
.trust-card__body { margin: 0; font-size: 14px; line-height: 1.55; color: var(--vx-fg-muted); }
.trust-card--dark { background: var(--vx-ink); border-color: var(--vx-ink); color: var(--vx-bone); }
.trust-card--dark .trust-card__tag { color: var(--vx-mint); }
.trust-card--dark .trust-card__title { color: var(--vx-cream); }
.trust-card--dark .trust-card__body { color: mk.$on-dark-body; }

.chain { gap: 24px; margin-top: 24px; align-items: stretch; }
.chain__supply { flex: 1 1 0; min-width: 0; background: var(--vx-sand-30); border: 1px solid mk.$hair-soft; border-radius: 16px; padding: 28px; }
.chain__prov { flex: 1.3 1 0; min-width: 0; border-radius: 16px; padding: 28px; }
.chain__title { font-family: mk.$display; font-weight: 400; font-size: 30px; line-height: 1.1; margin: 10px 0 12px; }
.chain__title--light { color: var(--vx-cream); }
.chain__body { margin: 0 0 14px; font-size: 15px; line-height: 1.6; color: var(--vx-fg-muted); }
.chain__body--light { color: mk.$on-dark-body; }
.chain__files { display: flex; flex-wrap: wrap; gap: 8px; font-family: mk.$mono; font-size: 12px; }
.chain__file { padding: 6px 12px; border-radius: 999px; background: var(--vx-ink); color: var(--vx-cream); }
.chain__cmd {
    margin: 0; font-family: mk.$mono; font-size: 12px; line-height: 1.6; background: var(--vx-ink-3);
    border: 1px solid var(--vx-mint-20); border-radius: 10px; padding: 12px 14px; color: var(--vx-mint);
    overflow-x: auto; white-space: pre;
}
.chain__links { display: flex; flex-wrap: wrap; gap: 16px; margin-top: 16px; font-size: 14px; }
.chain__links a { color: var(--vx-mint); font-weight: 600; &:hover { color: var(--vx-cream); } }

.gna { gap: 32px; align-items: center; margin-top: 24px; border: 1px solid mk.$hair; border-radius: 16px; padding: 28px 32px; background: var(--vx-white); }
.gna__mark { flex: 0 0 auto; font-family: mk.$display; font-size: 64px; line-height: 1; color: mk.$mint-on-light; }
.gna__copy { flex: 1 1 0; min-width: 0; }
.gna__title { font-size: 17px; font-weight: 600; margin: 0 0 6px; }
.gna__body { margin: 0; font-size: 15px; line-height: 1.6; color: var(--vx-fg-muted); }
.gna__btn {
    flex: 0 0 auto; display: inline-flex; align-items: center; min-height: 46px; padding: 0 22px;
    border-radius: 10px; background: var(--vx-ink); color: var(--vx-cream); font-weight: 600; font-size: 15px; text-decoration: none;
    &:hover { filter: brightness(1.08); }
}

// ── Closing ───────────────────────────────────────────
.polaroids { position: relative; width: 560px; max-width: 100%; height: 250px; margin: 40px auto 8px; }
.polaroid {
    position: absolute; width: 300px; max-width: 54%; padding: 10px 10px 34px; background: var(--vx-cream); border-radius: 6px;
    box-shadow: 0 24px 50px color-mix(in srgb, var(--vx-black) 45%, transparent);

    img { display: block; width: 100%; height: auto; border-radius: 6px; }
}
.polaroid--left { left: 0; top: 20px; transform: rotate(-6deg); }
.polaroid--right { right: 0; top: 0; transform: rotate(5deg); }
.polaroid__cap { position: absolute; left: 12px; bottom: 9px; font-family: mk.$mono; font-size: 11px; color: var(--vx-ink); text-align: left; }

// ── SVG motion ────────────────────────────────────────
@keyframes flow { to { stroke-dashoffset: -40; } }
.flowline { stroke-dasharray: 6 14; animation: flow 1.2s linear infinite; }

// ── Responsive ────────────────────────────────────────
@media (max-width: mk.$bp-md) {
    .grid3, .grid4 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .stack { height: auto; display: flex; flex-direction: column; gap: 20px; perspective: none; }
    .stack .frame { position: static; width: 100%; transform: none !important; }
    .lens { display: none; }
    .graph-shot__cap { position: static; display: inline-block; margin-top: 12px; }
    .split { flex-direction: column; align-items: stretch; }
}
@media (max-width: mk.$bp-sm) {
    .grid2, .grid3, .grid4 { grid-template-columns: minmax(0, 1fr); }
    .harness { padding: 28px 20px; }
    .gna { padding: 24px 20px; }
    .polaroids { height: 200px; }
}
@media (prefers-reduced-motion: reduce) {
    .floaty, .flowline { animation: none !important; }
    .mover { display: none; }
}
</style>
