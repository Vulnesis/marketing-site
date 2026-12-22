<script setup lang="ts">
import MkBand from '@/components/marketing/mk-band.vue'
import MkCta from '@/components/marketing/mk-cta.vue'
import MkHero from '@/components/marketing/mk-hero.vue'
import SeoPageLayout from '@/components/SeoPageLayout.vue'
import { articles } from '@shared/articles'
import { useGA4 } from '@shared/ga4-client'
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { DOCS } from '@/shared/docs-links'

const aiBomScreenshot = 'https://vulnes.is/marketing/images/ai-inventory-detail-spot-v2-light.webp'
const article = articles.find(a => a.slug === `announcing-ai-bom`)

const ga4 = useGA4()
const router = useRouter()
const heroCopied = ref(false)

function copyInstall() {
    navigator.clipboard.writeText('curl -fsSL https://cli.vulnes.is/install.sh | sh')
    heroCopied.value = true
    setTimeout(() => { heroCopied.value = false }, 2000)
    ga4.trackInteraction('cli_install_copied', 'engagement', 'article_aibom_launch')
}

const openDemo = () => {
    ga4.trackInteraction('demo_dialog_opened', 'engagement', 'article_aibom_launch')
    router.push('/request-a-demo')
}

const trackVdbCta = () => {
    ga4.trackInteraction('vdb_api_cta_clicked', 'engagement', 'article_aibom_launch')
}

const audienceWins = [
    {
        icon: 'mdi-account-hard-hat-outline',
        eyebrow: 'For developers',
        title: 'Prove what AI touched the code',
        body: 'One command lists the AI coding agents, SDKs and models a project actually uses, pulled from environment-variable names, config and instruction files, source-level SDK calls, and commit authorship. It runs inside the scan you already run, so the answer to "did an agent write this?" is evidence, not a guess.',
    },
    {
        icon: 'mdi-shield-account-outline',
        eyebrow: 'For AppSec & AI governance',
        title: 'Find the shadow AI',
        body: 'Policies say "tell us which assistants, SDKs and models you use." Nobody can answer by hand. AIBOM answers with evidence across four independent passes, and catches autonomous agents like Devin and Jules that leave nothing behind but a commit trailer. No env-var values are ever read, so the inventory never becomes a secret-leak risk.',
    },
    {
        icon: 'mdi-certificate-outline',
        eyebrow: 'For auditors & customers',
        title: 'A standards-native AI inventory',
        body: 'The output is a CycloneDX 1.7 AI Bill of Materials: agents become application components, SDKs become libraries, and each model becomes a machine-learning-model component with a modelCard. Every detection carries its evidence: method, file and line. Drop it into the same compliance bundle as your SBOM and VEX.',
    },
]

const evidencePasses = [
    {
        num: 1,
        title: 'Environment',
        body: 'Known AI tool and provider environment-variable names: ANTHROPIC_API_KEY, OPENAI_API_KEY, GEMINI_API_KEY, AWS_BEARER_TOKEN_BEDROCK, CURSOR_*, and more. The names only. The values are never read, so a secret can never leak into the BOM.',
    },
    {
        num: 2,
        title: 'Filesystem',
        body: 'Tool config directories and instruction files: CLAUDE.md, AGENTS.md, .cursorrules, plus ignore files, skills, hooks, plugins, steering, memory, prompts, agents, commands and marketplace manifests. Add --include-home to probe the home directory too.',
    },
    {
        num: 3,
        title: 'Source code',
        body: 'AI SDK and framework usage per language: OpenAI, Anthropic, Bedrock, Azure, Vertex, LiteLLM, LangChain, Ollama, plus the model-name literals passed to them. Names are extracted by anchoring on the SDK parameter (model=, modelId=, deployment_name=), so a brand-new model nobody has catalogued yet is still captured.',
    },
    {
        num: 4,
        title: 'Commit history',
        body: 'Commits authored by an AI agent: Co-Authored-By trailers, session markers like Claude-Session:, agent bot authors (devin-ai-integration[bot], google-labs-jules[bot], copilot-swe-agent[bot]) and "Generated with <tool>" lines. This catches autonomous agents that left no file, env or source trace at all.',
    },
]

const catalogGroups = [
    { family: 'AI coding agents',  items: ['Claude Code', 'OpenAI Codex', 'Gemini CLI', 'Cursor', 'Aider', 'Amp', 'Devin', 'Jules', 'Copilot'] },
    { family: 'AI SDKs',           items: ['OpenAI', 'Anthropic', 'AWS Bedrock', 'Vertex AI', 'LiteLLM', 'LangChain', 'Ollama'] },
    { family: 'Provider services', items: ['Anthropic', 'OpenAI', 'Google', 'Azure OpenAI', 'Mistral', 'Groq'] },
    { family: 'Conventions',       items: ['AGENTS.md', 'Co-Authored-By trailers'] },
]

const outputMapping = [
    { source: 'application',           body: 'Each detected AI coding agent or assistant becomes a CycloneDX application component, with its detection confidence and evidence.' },
    { source: 'library',               body: 'Each AI SDK or framework becomes a library component, tagged with the languages it was found in.' },
    { source: 'machine-learning-model', body: 'Every model name invoked through an SDK becomes a machine-learning-model component carrying a modelCard: family, provider, and the SDK it was reached through.' },
    { source: 'vulnetix:ai/*',         body: 'All evidence (method, file, line, matching snippet) rides on component properties under the vulnetix:ai namespace, so nothing about how a detection was made is lost.' },
]

const comparisonRows = [
    { tool: 'Manual AI register',  sees: 'Whatever people remember to declare', shadow: 'No: undeclared AI is invisible', output: 'Spreadsheet that drifts' },
    { tool: 'Secret scanners',     sees: 'API key values, if committed', shadow: 'Only when a key lands in a commit', output: 'Findings, not an inventory' },
    { tool: 'Package SBOM tools',  sees: 'Declared AI SDK dependencies', shadow: 'No: misses CLI agents & commit-only agents', output: 'SBOM with no AI semantics' },
    { tool: 'Vulnesis',           sees: 'Env-var names, config & instruction files, source SDK + model literals, commit authorship', shadow: 'Yes: Devin / Jules / Copilot via commit trailers, even with zero files', output: 'CycloneDX 1.7 AI-BOM, attestable', isUs: true },
]

const runsInScan = [
    { command: 'vulnesis scan',      trigger: 'Automatic',      icon: 'mdi-radar',           description: 'AIBOM runs inside the scan you already run. No extra step in CI. Turn it off with --no-aibom if you need to.' },
    { command: '/resolve/ai-inventory',  trigger: 'Resolve Platform',        icon: 'mdi-robot-outline',   description: 'Authenticated scans upload the AI-BOM to the AI Inventory page in the Resolve Platform, where agents, services, SDKs and models are tracked per repository over time.' },
    { command: 'ai-bom.cdx.json',    trigger: 'Bring your own', icon: 'mdi-upload-outline',  description: 'Already have a CycloneDX AI-BOM? Drag-and-drop it into the Resolve Platform to fold an externally-generated inventory into the same view.' },
]

const runsNote = 'Authenticated upload posts to POST /v2/cli.ai-bom and lands in the AI Inventory at /resolve/ai-inventory: agents, provider services, SDKs and models split out with their evidence, occurrences and confidence, so a one-off scan becomes a living record of every AI component touching your estate.'
</script>


<template>
    <SeoPageLayout
        :title="article?.title ?? ``"
        :description="article?.description ?? ``"
        :keywords="article?.keywords"
    >
        <MkHero
            eyebrow="Product announcement"
            lede="The Vulnesis Code Scanner now discovers every AI coding agent, SDK and model touching a project (from environment, filesystem, source and commit-history evidence) and emits a CycloneDX AI Bill of Materials. On-device. Environment-variable values are never read. No secret can leak into the BOM."
            meta="30 June 2026"
        >
            <template #title>
                AI bill of materials is live.<br><em>Inventory the AI in your code.</em>
            </template>
            <template #actions>
                <div class="install">
                    <div class="install__meta">
                        <span class="install__badge">Install the CLI</span>
                        <span class="install__agents">One command. Linux · macOS · WSL.</span>
                    </div>
                    <div class="install__row">
                        <code class="install__cmd">curl -fsSL https://cli.vulnes.is/install.sh | sh</code>
                        <button
                            type="button"
                            class="install__copy"
                            aria-label="Copy install command"
                            @click="copyInstall"
                        >
                            {{ heroCopied ? '✓' : 'Copy' }}
                        </button>
                    </div>
                </div>
                <RouterLink
                    to="/features/ai"
                    class="mk-hero-btn mk-hero-btn--mint"
                >
                    Read the feature page
                </RouterLink>
                <a
                    :href="DOCS.aibom"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="mk-hero-btn mk-hero-btn--sand"
                >Browse the AI-BOM docs</a>
            </template>
        </MkHero>

        <!-- ─── Product showcase ──────────────────────────────────────────── -->
        <MkBand
            class="showcase"
            aria-labelledby="showcase-caption"
        >
            <figure class="showcase__figure">
                <div class="mk-frame showcase__frame">
                    <img
                        v-zoom-image
                        :src="aiBomScreenshot"
                        alt="An AI inventory snapshot for one repository in the Resolve Platform. Tiles count components, AI agents, SDKs, models and evidence. Below, filters show what the AI Firewall allows, denies and leaves ungoverned, then the AI coding agents found with their publisher and file evidence, and the AI SDKs and frameworks, such as the Vercel AI SDK."
                        class="showcase__img"
                        width="2400"
                        height="1688"
                        loading="eager"
                    >
                    <span class="showcase__zoom">
                        <VIcon
                            icon="mdi-magnify-plus-outline"
                            size="15"
                        />
                        Click to enlarge
                    </span>
                </div>
                <figcaption
                    id="showcase-caption"
                    class="showcase__caption"
                >
                    The AI Inventory page: every AI coding agent, SDK, provider service and model touching your
                    estate, each carrying the evidence behind its detection, tracked across every repository you scan.
                </figcaption>
            </figure>
        </MkBand>

        <!-- ─── Why this matters ──────────────────────────────────────────── -->
        <MkBand flush>
            <div class="stats">
                <div class="stats__item">
                    <span class="mk-stat">84</span>
                    <span class="mk-item-desc">AI coding agents in the catalog</span>
                </div>
                <div class="stats__item">
                    <span class="mk-stat">102</span>
                    <span class="mk-item-desc">AI SDKs detected across languages</span>
                </div>
                <div class="stats__item">
                    <span class="mk-stat">4</span>
                    <span class="mk-item-desc">Evidence passes: env, files, source, commits</span>
                </div>
            </div>
            <div class="mk-head">
                <p class="mk-ey">
                    Why this matters
                </p>
                <h2 class="mk-h2 mk-h2--narrow">
                    You cannot govern AI you cannot see.
                </h2>
                <p class="mk-lede">
                    AI assistants, SDKs and autonomous agents have spread through codebases faster than any policy can
                    track by hand. "Which assistants, which SDKs, which models touch our code?" is now a board-level and
                    customer-questionnaire question, and the honest answer for most teams is "we're not sure." AIBOM
                    makes it a command, with evidence, across the four places AI leaves a trace.
                </p>
            </div>
            <div class="mk-g3">
                <div
                    v-for="w in audienceWins"
                    :key="w.title"
                    class="mk-card"
                >
                    <VIcon
                        :icon="w.icon"
                        size="24"
                        class="card-icon"
                    />
                    <span class="mk-card__ey">{{ w.eyebrow }}</span>
                    <h3 class="mk-card__title">
                        {{ w.title }}
                    </h3>
                    <p class="mk-card__desc">
                        {{ w.body }}
                    </p>
                </div>
            </div>
        </MkBand>

        <!-- ─── How it works ──────────────────────────────────────────────── -->
        <MkBand tone="ink">
            <div class="mk-head">
                <p class="mk-ey mk-ey--mint">
                    How it works
                </p>
                <h2 class="mk-h2 mk-h2--on-dark mk-h2--narrow">
                    Four passes. Names, not secrets.
                </h2>
            </div>
            <div class="mk-g4">
                <div
                    v-for="s in evidencePasses"
                    :key="s.num"
                    class="mk-card mk-card--dark"
                >
                    <span class="step-num">{{ s.num }}</span>
                    <h3 class="mk-card__title">
                        {{ s.title }}
                    </h3>
                    <p class="mk-card__desc">
                        {{ s.body }}
                    </p>
                </div>
            </div>
        </MkBand>

        <!-- ─── CLI workflow ──────────────────────────────────────────────── -->
        <MkBand>
            <div class="mk-head">
                <p class="mk-ey">
                    In practice
                </p>
                <h2 class="mk-h2 mk-h2--narrow">
                    One command. A human summary or a CycloneDX BOM.
                </h2>
                <p class="mk-lede code-lede">
                    <code>vulnesis aibom</code> writes a CycloneDX AI-BOM to <code>.vulnesis/ai-bom.cdx.json</code>.
                    Add <code>-o table</code> for a human-readable rollup of tools, SDKs and models, or narrow the
                    evidence with <code>--no-env</code>, <code>--no-source</code> or <code>--no-commits</code>. It also
                    runs automatically inside <code>vulnesis scan</code>; disable with <code>--no-aibom</code>.
                </p>
            </div>
            <pre class="mk-term term"><code><span class="tline tline--cmd">$ vulnesis aibom -o table</span><br><span class="tline tline--dim">Scanning ./myproject …</span><br><span class="tline tline--hdr"> AI BILL OF MATERIALS </span><br><span class="tline tline--res"> agent   Claude Code     env + .claude/ + commit trailers   high</span><br><span class="tline tline--res"> agent   Devin           commit author devin-ai-integration  high</span><br><span class="tline tline--res"> sdk     @anthropic-ai   src/agent/chat.ts                  high</span><br><span class="tline tline--res"> model   claude-opus-4-8 src/agent/chat.ts:31  via SDK      high</span><br><span class="tline tline--ok">3 agents · 4 SDKs · 6 models · written to .vulnesis/ai-bom.cdx.json</span></code></pre>
            <p class="note">
                Full reference (every flag, the supported-agents catalog, the SDK model-parameter table, and the
                CycloneDX component mapping) lives in the
                <a :href="DOCS.aibom" target="_blank" rel="noopener noreferrer">AI-BOM section of the CLI docs</a>.
            </p>
        </MkBand>

        <!-- ─── Coverage ──────────────────────────────────────────────────── -->
        <MkBand>
            <div class="mk-head">
                <p class="mk-ey">
                    Coverage
                </p>
                <h2 class="mk-h2 mk-h2--narrow">
                    A catalog that keeps pace with the AI tool sprawl.
                </h2>
                <p class="mk-lede">
                    The builtin catalog (version 2026.06.4) recognises 84 AI coding agents, 73 AI provider services,
                    two conventions and 102 AI SDKs across many languages. Because model names are extracted from
                    the SDK call site, models that aren't in any catalog yet are still inventoried.
                </p>
            </div>
            <div class="mk-panel catalog">
                <div class="catalog__hero">
                    <span class="catalog__count">84</span>
                    <p class="catalog__headline">
                        AI coding agents,<br>and counting
                    </p>
                </div>
                <div class="catalog__groups">
                    <div
                        v-for="g in catalogGroups"
                        :key="g.family"
                        class="catalog__group"
                    >
                        <span class="mk-ey mk-ey--sm">{{ g.family }}</span>
                        <div class="catalog__tiles">
                            <span
                                v-for="i in g.items"
                                :key="i"
                                class="catalog__tile"
                            >{{ i }}</span>
                        </div>
                    </div>
                </div>
            </div>
        </MkBand>

        <!-- ─── Output mapping ────────────────────────────────────────────── -->
        <MkBand>
            <div class="mk-head">
                <p class="mk-ey">
                    The output
                </p>
                <h2 class="mk-h2 mk-h2--narrow">
                    Standards-native, with the evidence attached.
                </h2>
                <p class="mk-lede">
                    AIBOM is not a bespoke report. It is a CycloneDX 1.7 document that sits beside the SBOM, CBOM, VEX
                    and SARIF the same scan produces. Each detection maps to the right CycloneDX component type and
                    carries the evidence that justified it.
                </p>
            </div>
            <div class="rows">
                <div
                    v-for="p in outputMapping"
                    :key="p.source"
                    class="rows__row"
                >
                    <span class="rows__mark">{{ p.source }}</span>
                    <p class="mk-body">
                        {{ p.body }}
                    </p>
                </div>
            </div>
            <p class="note">
                A note on scope, stated plainly: AIBOM today inventories AI <em>tooling and usage</em>, the agents,
                SDKs and the model names they invoke. It is not a model-weights or training-dataset BOM. The
                CycloneDX machine-learning-model and modelCard structures are already in the output, which is the
                foundation the standard builds richer ML-BOM detail on over time.
            </p>
            <div class="mk-actions">
                <RouterLink
                    to="/resolve/register"
                    class="mk-btn mk-btn--ink"
                    @click="trackVdbCta"
                >
                    Register (FREE API key)
                </RouterLink>
                <button
                    type="button"
                    class="mk-lk link-btn"
                    @click="openDemo"
                >
                    Talk to us about AI-governance reporting →
                </button>
            </div>
        </MkBand>

        <!-- ─── Runs inside your scan ─────────────────────────────────────── -->
        <MkBand tone="sand">
            <div class="mk-head">
                <p class="mk-ey">
                    No new workflow
                </p>
                <h2 class="mk-h2 mk-h2--narrow">
                    It rides the scan you already run.
                </h2>
                <p class="mk-lede code-lede">
                    AIBOM is not a separate tool to schedule. It runs inside <code>vulnesis scan</code>, uploads to the
                    Resolve Platform when authenticated, and accepts AI-BOMs from other tools so the inventory stays in one place.
                </p>
            </div>
            <div class="mk-g3">
                <div
                    v-for="item in runsInScan"
                    :key="item.command"
                    class="mk-card"
                >
                    <div class="skill__top">
                        <VIcon
                            :icon="item.icon"
                            size="22"
                            class="card-icon card-icon--inline"
                        />
                        <div>
                            <code class="skill__cmd">{{ item.command }}</code>
                            <span class="mk-card__ey">{{ item.trigger }}</span>
                        </div>
                    </div>
                    <p class="mk-card__desc">
                        {{ item.description }}
                    </p>
                </div>
            </div>
            <div class="hooks">
                <VIcon
                    icon="mdi-link-variant"
                    size="20"
                    class="card-icon card-icon--inline"
                />
                <p class="mk-body">
                    {{ runsNote }}
                </p>
            </div>
        </MkBand>

        <!-- ─── How it compares ───────────────────────────────────────────── -->
        <MkBand>
            <div class="mk-head">
                <p class="mk-ey">
                    How it compares
                </p>
                <h2 class="mk-h2 mk-h2--narrow">
                    A spreadsheet can't see the agent that left no files.
                </h2>
                <p class="mk-lede">
                    The hard part of an AI inventory is not the assistant a developer proudly configured. It's the
                    autonomous agent that opened a pull request and left nothing behind but a commit trailer, or the SDK
                    call buried in one file invoking a model nobody documented. Declaration-based approaches miss
                    exactly those.
                </p>
            </div>
            <div class="table-wrap">
                <table class="compare-table">
                    <thead>
                        <tr>
                            <th>Approach</th>
                            <th>What it sees</th>
                            <th>Catches autonomous / undeclared AI</th>
                            <th>Output</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr
                            v-for="row in comparisonRows"
                            :key="row.tool"
                            :class="{ 'compare-table__row--us': row.isUs }"
                        >
                            <td class="compare-table__tool">
                                {{ row.tool }}
                            </td>
                            <td>{{ row.sees }}</td>
                            <td>{{ row.shadow }}</td>
                            <td>{{ row.output }}</td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p class="note">
                Four independent passes mean a tool has to evade all of them to stay hidden: env-var names, config
                and instruction files, source-level SDK and model literals, and commit authorship. That redundancy
                is what turns "we think we know our AI usage" into an inventory you can attest.
            </p>
        </MkBand>

        <!-- ─── What's next ───────────────────────────────────────────────── -->
        <MkBand flush>
            <div class="mk-head next">
                <p class="mk-ey">
                    What's next
                </p>
                <h2 class="mk-h2 mk-h2--narrow">
                    Deeper model cards. Richer evidence. Toward ML-BOM.
                </h2>
                <p class="mk-lede code-lede">
                    The catalog grows continuously as new agents, providers and SDKs appear. <code>modelCard</code>
                    enrichment is being extended so each <code>machine-learning-model</code> component carries more of
                    what the CycloneDX standard supports, the path toward full ML-BOM coverage of datasets and model
                    parameters. And the AI Inventory page is gaining policy gates so a pull request that introduces an
                    un-approved agent or model can be flagged. Same CLI, same CycloneDX shape.
                </p>
            </div>
        </MkBand>

        <MkCta
            eyebrow="Get started"
            location="article_aibom_launch"
            secondary-text="Register (FREE API key)"
            secondary-to="/resolve/register"
        >
            <template #title>
                Inventory your AI usage <em>today</em>.
            </template>
            <p class="cta-lede">
                <RouterLink to="/features/community">Free Community</RouterLink> API key. No card. Install the CLI and run <code>vulnesis aibom</code> in under five minutes.
            </p>
            <p class="cta-lede">
                <a :href="DOCS.aibom" target="_blank" rel="noopener noreferrer">Browse the AI-BOM docs →</a>
            </p>
        </MkCta>
    </SeoPageLayout>
</template>

<style lang="scss" scoped>
@use "@styles/marketing" as mk;

@include mk.all;

// ── Hero install command ──────────────────────────────
.install {
    flex-basis: 100%;
    max-width: 560px;
    margin-bottom: 8px;
    padding: 14px 16px;
    border-radius: 12px;
    background: mk.bone(4%);
    border: 1px solid var(--vx-hairline-on-dark);
}

.install__meta {
    display: flex;
    flex-wrap: wrap;
    gap: 6px 14px;
    align-items: center;
    margin-bottom: 10px;
}

.install__badge {
    font-family: mk.$mono;
    font-size: 12px;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: var(--vx-mint);
}

.install__agents {
    font-size: 13px;
    color: mk.$on-dark-faint;
}

.install__row {
    display: flex;
    gap: 12px;
    align-items: center;
}

.install__cmd {
    flex: 1;
    min-width: 0;
    overflow-x: auto;
    white-space: nowrap;
    font-family: mk.$mono;
    font-size: 14px;
    color: var(--vx-cream);
    background: transparent;
}

.install__copy {
    flex-shrink: 0;
    min-width: 64px;
    padding: 6px 12px;
    border-radius: 6px;
    border: 1px solid var(--vx-mint-40);
    background: transparent;
    color: var(--vx-mint);
    font: inherit;
    font-size: 13px;
    font-weight: 600;
    cursor: pointer;

    &:hover { background: var(--vx-mint-12); }
}

// ── Showcase ──────────────────────────────────────────
.showcase__figure { margin: 0; }

.showcase__frame { position: relative; }

.showcase__img {
    display: block;
    width: 100%;
    height: auto;
}

.showcase__zoom {
    position: absolute;
    right: 12px;
    bottom: 12px;
    z-index: 2;
    display: inline-flex;
    align-items: center;
    gap: 5px;
    padding: 5px 11px;
    border-radius: 999px;
    font-size: 12px;
    font-weight: 600;
    color: var(--vx-cream);
    background: mk.ink(70%);
    opacity: 0;
    transform: translateY(4px);
    transition: opacity 0.2s ease, transform 0.2s ease;
    pointer-events: none;

    @media (prefers-reduced-motion: reduce) { transition: none; }
}

.showcase__frame:hover .showcase__zoom {
    opacity: 1;
    transform: none;
}

.showcase__caption {
    max-width: 64ch;
    margin: 22px auto 0;
    text-align: center;
    font-size: 14px;
    line-height: 1.6;
    color: var(--vx-fg-muted);
}

// ── Stats and cards ───────────────────────────────────
.stats {
    display: flex;
    flex-wrap: wrap;
    gap: 24px 56px;
    margin-bottom: 72px;
    padding-bottom: 40px;
    border-bottom: 1px solid mk.$hair-soft;
}

.stats__item {
    display: flex;
    flex-direction: column;
    gap: 6px;
    min-width: 12rem;

    .mk-stat { color: mk.$mint-on-light; }
}

.card-icon {
    display: block;
    margin-bottom: 14px;
    color: var(--vx-mint-strong);

    &--inline { display: inline-flex; margin: 0; flex-shrink: 0; }
}

.mk-card__desc {
    font-size: 14px;
    line-height: 1.6;
}

.step-num {
    display: block;
    font-family: mk.$display;
    font-size: 40px;
    line-height: 1;
    color: var(--vx-mint);
}

.code-lede code,
.note code,
.cta-lede code {
    font-family: mk.$mono;
    font-size: 0.88em;
    padding: 2px 6px;
    border-radius: 6px;
    background: var(--vx-ink-05);
    color: var(--vx-ink);
}

.note {
    max-width: 720px;
    margin: 28px 0 0;
    font-size: 16px;
    line-height: 1.7;
    color: var(--vx-fg-muted);

    em { font-style: italic; color: var(--vx-ink); }

    a {
        color: mk.$mint-on-light;
        font-weight: 600;
    }
}

.link-btn {
    padding: 0;
    border: 0;
    background: none;
    font-family: inherit;
    cursor: pointer;
}

// ── Terminal ──────────────────────────────────────────
.term {
    max-width: 960px;
    margin: 0;

    code {
        padding: 0;
        background: transparent;
        color: inherit;
        font: inherit;
    }
}

.tline { display: inline; white-space: pre; }
.tline--cmd { color: var(--vx-cream); }
.tline--dim { color: mk.$on-dark-faint; }
.tline--ok { color: var(--vx-mint); }
.tline--res { color: mk.$on-dark-body; }

.tline--hdr {
    padding: 1px 8px;
    border-radius: 6px;
    background: var(--vx-mint);
    color: var(--vx-ink);
}

// ── Coverage catalog ──────────────────────────────────
.catalog {
    display: grid;
    grid-template-columns: 18rem minmax(0, 1fr);
    gap: 40px;

    @media (max-width: mk.$bp-md) { grid-template-columns: minmax(0, 1fr); }
}

.catalog__count {
    display: block;
    font-family: mk.$display;
    font-size: 88px;
    line-height: 1;
    color: mk.$mint-on-light;
}

.catalog__headline {
    margin: 12px 0 0;
    font-family: mk.$display;
    font-size: 28px;
    line-height: 1.15;
    color: var(--vx-ink);
}

.catalog__groups {
    display: flex;
    flex-direction: column;
    gap: 22px;
}

.catalog__tiles {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin-top: 10px;
}

.catalog__tile {
    padding: 6px 12px;
    border-radius: 10px;
    border: 1px solid mk.$hair-soft;
    background: var(--vx-cream);
    font-size: 14px;
    color: var(--vx-ink);
}

// ── Rows ──────────────────────────────────────────────
.rows {
    max-width: 960px;
    border-top: 1px solid mk.$hair-soft;
}

.rows__row {
    display: grid;
    grid-template-columns: minmax(0, 260px) minmax(0, 1fr);
    gap: 8px 32px;
    padding: 18px 0;
    border-bottom: 1px solid mk.$hair-soft;

    @media (max-width: mk.$bp-sm) { grid-template-columns: minmax(0, 1fr); }
}

.rows__mark {
    font-family: mk.$mono;
    font-size: 13px;
    color: mk.$mint-on-light;
}

// ── Runs in the scan ──────────────────────────────────
.skill__top {
    display: flex;
    gap: 12px;
    align-items: flex-start;
    margin-bottom: 12px;

    .mk-card__ey { display: block; margin-top: 4px; }
}

.skill__cmd {
    font-family: mk.$mono;
    font-size: 14px;
    color: var(--vx-ink);
    background: transparent;
}

.hooks {
    display: flex;
    gap: 14px;
    align-items: flex-start;
    max-width: 820px;
    margin-top: 32px;
}

// ── Compare table ─────────────────────────────────────
.table-wrap {
    overflow-x: auto;
    border-radius: 14px;
    background: var(--vx-white);
    border: 1px solid mk.$hair-soft;
}

.compare-table {
    width: 100%;
    min-width: 720px;
    border-collapse: collapse;

    th,
    td {
        padding: 14px 18px;
        text-align: left;
        vertical-align: top;
        border-bottom: 1px solid mk.$hair-soft;
        font-size: 14px;
    }

    th {
        font-family: mk.$mono;
        font-size: 12px;
        font-weight: 400;
        letter-spacing: 0.12em;
        text-transform: uppercase;
        color: var(--vx-ink);
        background: var(--vx-ink-05);
    }

    td {
        line-height: 1.55;
        color: var(--vx-fg-muted);
    }

    tbody tr:last-child td { border-bottom: 0; }
}

.compare-table__tool {
    font-weight: 600;
    white-space: nowrap;
    color: var(--vx-ink) !important;
}

.compare-table__row--us {
    background: var(--vx-mint-12);

    td { color: var(--vx-ink); font-weight: 500; }
}

.next { margin-bottom: 0; }

// ── Closing CTA ───────────────────────────────────────
.cta-lede {
    max-width: 640px;
    margin: 18px auto 0;
    font-size: 18px;
    line-height: 1.65;
    color: mk.$on-dark-body;

    a { color: var(--vx-mint); font-weight: 600; }

    code {
        background: mk.bone(10%);
        color: var(--vx-cream);
    }
}
</style>
