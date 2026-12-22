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
import { VDB_SOURCES } from '@shared/marketing-counts'

const ga4 = useGA4()
const router = useRouter()
const heroCopied = ref(false)

const article = articles.find(a => a.slug === `announcing-mcp-server`)

const connectCommand = 'claude mcp add --transport http vulnetix https://mcp.vulnes.is/mcp'

const copyConnect = (): void => {
    navigator.clipboard.writeText(connectCommand)
    heroCopied.value = true
    setTimeout(() => { heroCopied.value = false }, 2000)
    ga4.trackInteraction('mcp_connect_copied', 'engagement', 'article_mcp_launch')
}

const trackFeatureCta = () => {
    ga4.trackInteraction('mcp_feature_cta_clicked', 'engagement', 'article_mcp_launch')
}

const trackDocsCta = () => {
    ga4.trackInteraction('mcp_docs_cta_clicked', 'engagement', 'article_mcp_launch')
}

const openDemo = () => {
    ga4.trackInteraction('demo_dialog_opened', 'engagement', 'article_mcp_launch')
    router.push('/request-a-demo')
}

const clients = [
    'Claude Code',
    'Claude Desktop',
    'Cursor',
    'VS Code / Copilot',
    'Windsurf',
    'Zed',
    'Cline',
    'Roo Code',
    'Goose',
    'Continue',
    'JetBrains AI',
    'Codex CLI',
]

// Tools whose answer is not in any advisory feed. Each names the record type
// it reads, so the claim can be checked rather than believed.
const beyondCve = [
    { tool: 'vulnetix_eol_products', body: 'End-of-life products and releases with support dates. Nothing issues a CVE when support ends, so an advisory-only tool calls an abandoned runtime clean.' },
    { tool: 'vulnetix_detection_rules', body: 'Snort and Suricata signatures, YARA rules and Nuclei templates, returned whole. You cannot deploy a summary of a rule.' },
    { tool: 'vulnetix_scorecard', body: 'OpenSSF Scorecard per check, plus maintainer records, provenance and attestations, so "should I add this?" is answered by how the project is run.' },
    { tool: 'vulnetix_iocs', body: 'Indicators of compromise, dated in-the-wild sightings and threat-actor attribution, joined to the advisory your agent asked about.' },
    { tool: 'vulnetix_attack_techniques', body: 'MITRE ATT&CK techniques, detections and mitigations mapped per advisory, so a coverage-gap question starts from the vulnerability.' },
    { tool: 'vulnetix_typosquat_check', body: 'Malicious packages with evidence and indicators, plus typosquat candidates. A malicious package rarely has a CVE at all.' },
]

const comparisonRows = [
    { question: 'Is CVE-X being exploited?', feed: 'A CVSS score, which measures impact if exploited, and possibly a KEV flag', ours: 'Exploit records counted across 20 sources with a sample each, dated sightings, exploitation maturity, EPSS and an SSVC decision' },
    { question: 'Is this runtime still supported?', feed: 'Not answered: support ending produces no advisory', ours: 'End-of-life product and release records with support dates' },
    { question: 'Is this package malicious?', feed: 'Not answered: malicious packages rarely receive a CVE', ours: 'Malware records with evidence, indicators and actor attribution' },
    { question: 'What do I deploy while I wait for the patch?', feed: 'Not answered: detection content is a separate product', ours: 'Snort, Suricata, YARA and Nuclei content returned in full' },
    { question: 'Which of my functions does it touch?', feed: 'Not answered: advisories name packages, not routines', ours: 'Affected routines from per-advisory tree-sitter queries, which is what your agent greps for' },
]
</script>


<template>
    <SeoPageLayout
        :title="article?.title ?? ``"
        :description="article?.description ?? ``"
        :keywords="article?.keywords"
    >
        <MkHero
            eyebrow="Product announcement"
            meta="10 August 2026"
        >
            <template #title>
                Your coding agent is confidently wrong about CVEs.<br>
                <em>The MCP server fixes that.</em>
            </template>
            <template #lede>
                <p class="mk-hero__lede">
                    31 tools and 33 expert workflows over a vulnerability database of {{ VDB_SOURCES }} sources,
                    available to every MCP client: Claude Code, Cursor, VS&nbsp;Code, Windsurf, Zed,
                    Cline, Goose, JetBrains and more. One URL, one header, nothing to install. Free on
                    the <RouterLink to="/features/community" class="free-tier-link">Community plan</RouterLink>.
                </p>
            </template>
            <template #actions>
                <RouterLink
                    to="/features/mcp-server"
                    class="mk-hero-btn mk-hero-btn--mint"
                    @click="trackFeatureCta"
                >
                    Read the feature page
                </RouterLink>
                <a
                    :href="DOCS.mcp"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="mk-hero-btn mk-hero-btn--sand"
                    @click="trackDocsCta"
                >Browse the docs</a>
            </template>
        </MkHero>

        <!-- ─── Figures and the connect command ───────────────────────────── -->
        <MkBand>
            <div class="stats">
                <div class="stats__item">
                    <span class="mk-stat">31</span>
                    <span class="stats__label">Tools, shaped around the question you are asking</span>
                </div>
                <div class="stats__item">
                    <span class="mk-stat">33</span>
                    <span class="stats__label">Security workflows, delivered verbatim</span>
                </div>
                <div class="stats__item">
                    <span class="mk-stat">0</span>
                    <span class="stats__label">Things to install, run, or keep current</span>
                </div>
            </div>
            <div class="install">
                <div class="install__meta">
                    <span class="mk-ey">Connect</span>
                    <span class="install__agents">Any MCP client. Add a URL and a header.</span>
                </div>
                <div class="install__row">
                    <code class="install__cmd">{{ connectCommand }}</code>
                    <button
                        class="mk-btn mk-btn--ink"
                        aria-label="Copy connect command"
                        @click="copyConnect"
                    >
                        {{ heroCopied ? '✓' : 'Copy' }}
                    </button>
                </div>
            </div>
        </MkBand>

        <!-- ─── Why this matters ──────────────────────────────────────────── -->
        <MkBand flush>
            <div class="mk-head">
                <p class="mk-ey">
                    Why this matters
                </p>
                <h2 class="mk-h2 mk-h2--narrow">
                    The failure is invisible, which is what makes it expensive.
                </h2>
                <p class="mk-lede">
                    Ask any coding agent about a vulnerability and you get an answer shaped by training
                    data, frozen at some point in the past, with no knowledge of exploitation,
                    deadlines, or whether a fix exists. That would be fine if it announced itself. It
                    does not: the model answers with exactly the same confidence whether it knows or is
                    reconstructing something plausible, and nothing in the response distinguishes the
                    two. You find out later, from someone else.
                </p>
            </div>
            <div class="mk-g2">
                <div class="mk-card quote">
                    <span class="quote__tag quote__tag--bad">
                        <VIcon
                            icon="mdi-close-circle-outline"
                            size="16"
                        />
                        From training data
                    </span>
                    <p class="quote__body">
                        "It's a medium-severity issue in a transitive dependency. Probably fine to
                        defer to the next sprint."
                    </p>
                </div>
                <div class="mk-card quote">
                    <span class="quote__tag quote__tag--good">
                        <VIcon
                            icon="mdi-check-circle-outline"
                            size="16"
                        />
                        From the database
                    </span>
                    <p class="quote__body">
                        "In CISA KEV since 10 Dec, due 24 Dec, known ransomware use. EPSS 0.99999.
                        SSVC says Act. Last observed in the wild two days ago. 19,868 public
                        exploits. Fixed in 2.17.0."
                    </p>
                </div>
            </div>
            <p class="mk-body mk-body--lead note">
                Both answers took the same three seconds. Only one of them is about the world.
            </p>
        </MkBand>

        <!-- ─── What it is ────────────────────────────────────────────────── -->
        <MkBand>
            <div class="mk-prose prose">
                <p class="mk-ey">
                    How it works
                </p>
                <h2 class="mk-h2">
                    One URL, and your agent stops guessing.
                </h2>
                <p class="prose__first">
                    The Model Context Protocol is how an AI coding agent talks to tools it did not ship
                    with. The Vulnesis MCP server is one of those tools, and the entire integration is a
                    URL and an <code>Authorization</code> header:
                </p>
                <pre class="mk-term"><code>{
  "mcpServers": {
    "vulnetix": {
      "type": "http",
      "url": "https://mcp.vulnes.is/mcp",
      "headers": { "Authorization": "ApiKey &lt;orgId&gt;:&lt;hex&gt;" }
    }
  }
}</code></pre>
                <p>
                    There is no daemon, no container, no <code>npx</code> shim and no version to keep
                    current. Protocol revision 2026-07-28 removed sessions from MCP entirely, so the
                    server holds nothing between requests. There is nothing on your machine to install,
                    and nothing on ours to leak between tenants.
                </p>
            </div>
            <div class="clients">
                <span
                    v-for="c in clients"
                    :key="c"
                    class="client"
                >{{ c }}</span>
            </div>
            <p class="mk-body note">
                Twelve clients verified against the live endpoint. Anything else that can add a
                remote HTTP MCP server with a custom header works too, because there is nothing
                Vulnetix-specific to support.
            </p>
        </MkBand>

        <!-- ─── Beyond an advisory feed ───────────────────────────────────── -->
        <MkBand>
            <div class="mk-head">
                <p class="mk-ey">
                    Beyond an advisory feed
                </p>
                <h2 class="mk-h2 mk-h2--narrow">
                    Any MCP server can wrap a CVE API. Six of these tools have no CVE to wrap.
                </h2>
                <p class="mk-lede">
                    This is not a claim about anyone's roadmap. It is a claim about data. A server built
                    over an advisory feed answers advisory questions well, and end-of-life, malware,
                    detection content, project health and ATT&amp;CK mapping are not advisories. Each
                    tool below names the record type behind it, so you can ask for the record and check
                    the answer.
                </p>
            </div>
            <div class="rows">
                <div
                    v-for="b in beyondCve"
                    :key="b.tool"
                    class="rows__row"
                >
                    <code class="rows__source">{{ b.tool }}</code>
                    <p class="rows__body">
                        {{ b.body }}
                    </p>
                </div>
            </div>
            <div class="mk-g3 scale">
                <div class="scale__item">
                    <span class="mk-stat">{{ VDB_SOURCES }}</span>
                    <span class="stats__label">Upstream sources aggregated, enumerable through the public <code>/v1/sources</code> endpoint</span>
                </div>
                <div class="scale__item">
                    <span class="mk-stat">4.8M</span>
                    <span class="stats__label">Advisory records across CVE, GHSA, OSV, EUVD and vendor feeds</span>
                </div>
                <div class="scale__item">
                    <span class="mk-stat">173M</span>
                    <span class="stats__label">Affected-version rows, which is what makes a version-range answer precise</span>
                </div>
            </div>
            <div class="compare__table-wrap">
                <table class="compare-table">
                    <thead>
                        <tr>
                            <th class="compare-table__col-q">
                                What your agent asked
                            </th>
                            <th>An advisory feed alone</th>
                            <th>The Vulnesis MCP server</th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr
                            v-for="row in comparisonRows"
                            :key="row.question"
                        >
                            <td class="compare-table__q">
                                {{ row.question }}
                            </td>
                            <td class="compare-table__feed">
                                {{ row.feed }}
                            </td>
                            <td class="compare-table__ours">
                                {{ row.ours }}
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <div class="mk-actions">
                <RouterLink
                    to="/resolve/register"
                    class="mk-btn mk-btn--ink"
                >
                    Register (FREE API key)
                </RouterLink>
                <button
                    type="button"
                    class="mk-btn mk-btn--line"
                    @click="openDemo"
                >
                    Talk to us about agent tooling
                </button>
            </div>
        </MkBand>

        <!-- ─── Shaping ───────────────────────────────────────────────────── -->
        <MkBand tone="ink">
            <div class="mk-head">
                <p class="mk-ey mk-ey--mint">
                    Built for a context window
                </p>
                <h2 class="mk-h2 mk-h2--on-dark">
                    2.6&nbsp;MB is not an answer.
                </h2>
                <p class="mk-lede mk-lede--on-dark">
                    A raw database record for Log4Shell is 2,606,571 bytes. Roughly 650,000 tokens. No
                    context window holds it, and no useful answer requires it.
                </p>
                <p class="mk-lede mk-lede--on-dark">
                    So every response is reduced on the server before it reaches your model. The
                    decision fields survive verbatim: KEV due date, SSVC decision, EPSS, exploitation
                    maturity, remediation timeline, the routines to grep your codebase for. What
                    collapses is the enumeration: 676 affected packages become a count and a grouping,
                    with a pointer to where the rest can be paged.
                </p>
            </div>
            <div class="bars">
                <div class="bars__row">
                    <span class="bars__label">Raw record</span>
                    <div class="bars__track">
                        <span
                            class="bars__fill bars__fill--raw"
                            style="width:100%"
                        />
                    </div>
                    <span class="bars__value">2,606,571 B</span>
                </div>
                <div class="bars__row">
                    <span class="bars__label">Full detail</span>
                    <div class="bars__track">
                        <span
                            class="bars__fill bars__fill--mid"
                            style="width:8%"
                        />
                    </div>
                    <span class="bars__value">207,604 B</span>
                </div>
                <div class="bars__row">
                    <span class="bars__label">Default view</span>
                    <div class="bars__track">
                        <span
                            class="bars__fill bars__fill--good"
                            style="width:1.2%"
                        />
                    </div>
                    <span class="bars__value">10,613 B</span>
                </div>
            </div>
            <p class="mk-body mk-body--on-dark note">
                0.41% of the raw record, with nothing you would act on removed. Every result reports
                its own ratio, so the reduction is always visible and never assumed.
            </p>
        </MkBand>

        <!-- ─── Parity ────────────────────────────────────────────────────── -->
        <MkBand>
            <div class="mk-prose prose">
                <p class="mk-ey">
                    What the tests found
                </p>
                <h2 class="mk-h2">
                    Porting the shaping layer found two bugs in our own filters.
                </h2>
                <p class="prose__first">
                    The shaping logic is a TypeScript port of the filters our
                    <RouterLink to="/features/ai">Claude Code plugin</RouterLink> has used in
                    production. A port is only trustworthy if it agrees with the original, and the
                    failure mode here is silent: no crash, no error, just different references and
                    different exploit samples for the same input, discovered months later by someone
                    comparing outputs.
                </p>
                <p>
                    So we held it to <strong>byte-for-byte parity</strong> with a differential test that
                    runs both implementations over recorded fixtures and asserts they agree. It found
                    two real defects in the originals:
                </p>
                <ul>
                    <li>
                        <strong>One filter read a response shape the API does not return.</strong>
                        Against live data it turned an 84 KB response into 83 bytes of nulls, because
                        every field it named was absent.
                    </li>
                    <li>
                        <strong>Another invented four fields that do not exist</strong> while dropping
                        the lifecycle timeline, SSVC decision, severity and KEV entries, all of which
                        drive the decision.
                    </li>
                </ul>
                <p>
                    Both are fixed upstream, so plugin users benefit whether or not they ever touch MCP.
                    A third defect is documented and deliberately <em>not</em> fixed here: the exploits
                    filter claims to return the most recent exploits but sorts by URL, so the newest
                    ranks last. Correcting it only in the port would make the plugin and the server
                    silently disagree, which is the exact failure the parity test exists to prevent, so
                    it is recorded in <code>DIVERGENCES.md</code> and belongs upstream.
                </p>
                <blockquote>
                    We are mentioning any of this because "we wrote a test and it caught our own
                    mistakes" is a more useful thing to know about a security vendor than a claim that
                    there were none.
                </blockquote>
            </div>
        </MkBand>

        <!-- ─── Privacy ───────────────────────────────────────────────────── -->
        <MkBand tone="sand">
            <div class="mk-prose prose">
                <p class="mk-ey">
                    Privacy
                </p>
                <h2 class="mk-h2">
                    No source code leaves your machine.
                </h2>
                <p class="prose__first">
                    There is no tool that accepts file content, because there is nothing on the other
                    side that could use it. What crosses the wire is a package name, a version, or an
                    advisory identifier.
                </p>
                <p>
                    That is also why sixteen of the thirty-three workflows (SAST, secret scanning, SBOM
                    generation, applying a fix) run <strong>on your machine</strong> through your own
                    agent and the Vulnesis CLI instead of here. The boundary is not a gap waiting to be
                    filled. It is the guarantee. The alternative would be uploading the thing you are
                    trying to protect.
                </p>
            </div>
        </MkBand>

        <!-- ─── Gating honesty ────────────────────────────────────────────── -->
        <MkBand>
            <div class="mk-prose prose">
                <p class="mk-ey">
                    Plans
                </p>
                <h2 class="mk-h2">
                    An empty list never quietly means "none found".
                </h2>
                <p class="prose__first">
                    Everything works on the free Community plan. What a paid plan buys is depth:
                    Community sees exploit and IOC <em>counts</em>, Pro and above see the individual
                    <em>records</em>. The part worth stating is how that gets communicated. Where a plan
                    withholds detail, the counts are still returned and the tool says so explicitly, in
                    the response, where your agent reads it too:
                </p>
                <pre class="mk-term"><code>{
  "exploitCount": 19868,
  "exploitsBySource": [],
  "note": "Per-source counts are present but the exploit records
           themselves are empty. That is tier gating, not an absence
           of exploits. The enumeration requires a Pro plan."
}</code></pre>
                <p>
                    A security tool that returns an empty array where the honest answer is "19,868, but
                    not on your plan" is worse than one that returns nothing at all, because it produces
                    a confident wrong conclusion instead of a visible gap.
                </p>
            </div>
        </MkBand>

        <MkCta
            eyebrow="Get started"
            lede="Free Community plan. One URL. Nothing to install, and nothing to uninstall if you change your mind."
            location="article_mcp_launch"
        >
            <template #title>
                Two minutes, and your agent <em>stops guessing</em>.
            </template>
            <template #actions>
                <RouterLink
                    to="/resolve/register"
                    class="mk-cta__btn mk-cta__btn--sand"
                >
                    Get a free API key
                </RouterLink>
                <RouterLink
                    to="/features/mcp-server"
                    class="mk-cta__btn mk-cta__btn--ghost"
                    @click="trackFeatureCta"
                >
                    See what it can answer
                </RouterLink>
                <RouterLink
                    to="/features/vscode-plugin"
                    class="mk-cta__btn mk-cta__btn--ghost"
                >
                    Or read the same data in your editor &rarr;
                </RouterLink>
            </template>
        </MkCta>
    </SeoPageLayout>
</template>

<style lang="scss" scoped>
@use "@styles/marketing" as mk;

@include mk.all;
@include mk.prose;

.mk-hero__lede .free-tier-link {
    color: var(--vx-mint);
    font-weight: 600;
}

code {
    font-family: mk.$mono;
    font-size: 0.88em;
    padding: 2px 6px;
    border-radius: 6px;
    background: var(--vx-ink-05);
    color: var(--vx-ink);
}

.note {
    max-width: 720px;
    margin-top: 28px;
}

// ── Prose sections ────────────────────────────────────
.prose {
    max-width: 720px;

    .mk-h2 { margin: 14px 0 24px; }

    .prose__first { margin-top: 0; }

    .mk-term {
        margin: 0 0 24px;
        white-space: pre;

        code {
            padding: 0;
            background: none;
            color: inherit;
            font-size: inherit;
        }
    }
}

// ── Figures and connect ───────────────────────────────
.stats {
    display: flex;
    flex-wrap: wrap;
    gap: 24px 56px;
    margin-bottom: 40px;
}

.stats__item,
.scale__item {
    display: flex;
    flex-direction: column;
    gap: 8px;
}

.stats__item { max-width: 260px; }

.stats__label {
    font-size: 14px;
    line-height: 1.5;
    color: var(--vx-fg-muted);
}

.install {
    max-width: 720px;
    padding: 22px;
    border-radius: 14px;
    background: var(--vx-white);
    border: 1px solid mk.$hair-soft;
}

.install__meta {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 6px 16px;
    margin-bottom: 12px;
}

.install__agents {
    font-size: 14px;
    color: var(--vx-fg-muted);
}

.install__row {
    display: flex;
    gap: 12px;
    align-items: stretch;
}

.install__cmd {
    flex: 1;
    min-width: 0;
    overflow-x: auto;
    white-space: nowrap;
    padding: 12px 14px;
    border-radius: 10px;
    background: var(--vx-ink-3);
    color: var(--vx-bone);
    font-size: 13px;
}

// ── Quotes ────────────────────────────────────────────
.quote__tag {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-family: mk.$mono;
    font-size: 12px;
    letter-spacing: 0.12em;
    text-transform: uppercase;

    &--bad { color: var(--vx-coral); }
    &--good { color: mk.$mint-on-light; }
}

.quote__body {
    margin: 12px 0 0;
    font-family: mk.$display;
    font-size: 22px;
    line-height: 1.4;
    color: var(--vx-ink);
}

// ── Clients ───────────────────────────────────────────
.clients {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    max-width: 900px;
    margin-top: 8px;
}

.client {
    padding: 6px 12px;
    border-radius: 999px;
    border: 1px solid mk.$hair;
    background: var(--vx-white);
    font-family: mk.$mono;
    font-size: 13px;
    color: var(--vx-ink);
}

// ── Beyond an advisory feed ───────────────────────────
.rows {
    border-radius: 14px;
    background: var(--vx-white);
    border: 1px solid mk.$hair-soft;
}

.rows__row {
    display: grid;
    grid-template-columns: minmax(0, 300px) minmax(0, 1fr);
    gap: 8px 24px;
    padding: 16px 22px;
    border-bottom: 1px solid mk.$hair-soft;

    &:last-child { border-bottom: 0; }

    @media (max-width: mk.$bp-md) { grid-template-columns: minmax(0, 1fr); }
}

.rows__source {
    align-self: start;
    justify-self: start;
    overflow-wrap: anywhere;
}

.rows__body {
    margin: 0;
    font-size: 14px;
    line-height: 1.6;
    color: var(--vx-fg-muted);
}

.scale { margin: 48px 0; }

.compare__table-wrap {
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
        line-height: 1.55;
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

    tbody tr:last-child td { border-bottom: 0; }
}

.compare-table__q {
    font-weight: 600;
    color: var(--vx-ink);
}

.compare-table__feed { color: var(--vx-fg-muted); }

.compare-table__ours {
    color: var(--vx-ink);
    background: var(--vx-mint-08);
}

// ── Shaping bars ──────────────────────────────────────
.bars {
    display: flex;
    flex-direction: column;
    gap: 14px;
    max-width: 900px;
}

.bars__row {
    display: grid;
    grid-template-columns: 120px minmax(0, 1fr) 120px;
    gap: 16px;
    align-items: center;

    @media (max-width: mk.$bp-sm) { grid-template-columns: 90px minmax(0, 1fr) 96px; gap: 10px; }
}

.bars__label {
    font-size: 14px;
    color: mk.$on-dark-body;
}

.bars__track {
    height: 12px;
    border-radius: 999px;
    background: var(--vx-hairline-on-dark);
    overflow: hidden;
}

.bars__fill {
    display: block;
    height: 100%;
    min-width: 4px;
    border-radius: 999px;

    &--raw { background: mk.bone(45%); }
    &--mid { background: mk.mint(55%); }
    &--good { background: var(--vx-mint); }
}

.bars__value {
    font-family: mk.$mono;
    font-size: 13px;
    text-align: right;
    color: var(--vx-cream);
}
</style>
