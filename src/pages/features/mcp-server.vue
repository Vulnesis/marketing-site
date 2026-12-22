<script setup lang="ts">
// Public marketing page for the Vulnesis MCP server. Each section draws what it
// claims: the question router shows which data one tool call composes, the
// shaping block is drawn to scale, and the boundary shows what crosses the wire.
// Figures come from @shared/agent-surface and @shared/mcp-server-page so the
// page, its SSR twin and the other pages that quote them cannot drift
// (.repo/mcp-server-marketing.md).
import McpClientConfig from '@/components/mcp-server/mcp-client-config.vue'
import McpLocalBoundary from '@/components/mcp-server/mcp-local-boundary.vue'
import McpQuestionRouter from '@/components/mcp-server/mcp-question-router.vue'
import McpResponseShaping from '@/components/mcp-server/mcp-response-shaping.vue'
import MkBand from '@/components/marketing/mk-band.vue'
import MkCta from '@/components/marketing/mk-cta.vue'
import MkHero from '@/components/marketing/mk-hero.vue'
import SeoPageLayout from '@/components/SeoPageLayout.vue'
import { MCP_SURFACE } from '@shared/agent-surface'
import { useGA4 } from '@shared/ga4-client'
import { MCP_CLIENTS } from '@shared/mcp-server-page'
import { onMounted, onUnmounted } from 'vue'
import { DOCS } from '@/shared/docs-links'
import { VDB_SOURCES } from '@shared/marketing-counts'

const ga4 = useGA4()

const TOOLS = MCP_SURFACE.tools
const PROMPTS = MCP_SURFACE.prompts

const description = `Give Claude Code, Cursor, VS Code, Windsurf, Zed and every other MCP client ${TOOLS} security tools and ${PROMPTS} prompts over a vulnerability database of ${VDB_SOURCES} sources. One URL, one header, no install. KEV deadlines, exploit intelligence, EPSS and SSVC, remediation plans and dependency checks from live data. No source code leaves your machine.`

onMounted(() => {
    ga4.trackPageView('/features/mcp-server')

    const script = document.createElement('script')

    script.type = 'application/ld+json'
    script.textContent = JSON.stringify({
        '@context': 'https://schema.org',
        '@graph': [
            {
                '@type': 'SoftwareApplication',
                '@id': 'https://www.vulnes.is/features/mcp-server#software',
                name: 'Vulnesis MCP Server',
                applicationCategory: 'SecurityApplication',
                operatingSystem: 'Cross-platform',
                offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD', description: 'Free on the Community plan' },
                featureList: [
                    `Model Context Protocol server, revision ${MCP_SURFACE.revision}`,
                    `${TOOLS} vulnerability intelligence tools`,
                    `${PROMPTS} security procedures as MCP prompts that run on your machine`,
                    'CISA KEV membership and binding remediation deadlines',
                    'Exploit intelligence across 20 sources',
                    'EPSS, SSVC and exploitation-maturity signals',
                    'Ranked remediation plans with concrete steps',
                    'Pre-install dependency checks across 8 ecosystems',
                    'IOCs, sightings and MITRE ATT&CK mapping',
                    'End-of-life product and release lifecycle data',
                    'OpenSSF Scorecard, maintainer and provenance records',
                    'Malicious package and typosquat records',
                    'Deployable Snort, Suricata, YARA and Nuclei detection content',
                    'Server-side response shaping for model context windows',
                    'No install, no local binaries, no source code uploaded',
                ],
                creator: { '@id': 'https://www.vulnes.is/#organization' },
            },
            {
                '@type': 'BreadcrumbList',
                itemListElement: [
                    { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://www.vulnes.is/' },
                    { '@type': 'ListItem', position: 2, name: 'Features', item: 'https://www.vulnes.is/features/code-scanner' },
                    { '@type': 'ListItem', position: 3, name: 'MCP Server', item: 'https://www.vulnes.is/features/mcp-server' },
                ],
            },
        ],
    })
    script.dataset.page = 'mcp-server'
    document.head.appendChild(script)
})

onUnmounted(() => {
    document.head.querySelector('script[type="application/ld+json"][data-page="mcp-server"]')?.remove()
})

const trackCta = (location: string, text: string): void => {
    ga4.trackEvent('cta_click', { button_location: location, button_text: text, page: 'mcp-server' })
}

const trackFeature = (feature: string, value: string): void => {
    ga4.trackEvent('feature_interaction', {
        feature_name: feature,
        feature_value: value,
        page_location: window.location.href,
        page_title: document.title,
    })
}

// Rows of the data comparison: what an advisory feed alone can return, against
// the tool that answers it here. "Not answered" is a property of the data.
const coverage = [
    {
        question: 'Is CVE-X being exploited?',
        feed: 'A CVSS score, which measures impact if exploited, and possibly a KEV flag',
        feedGap: false,
        tools: ['vulnetix_exploits'],
        ours: 'Exploit records counted across 20 sources with a sample per source, dated sightings, exploitation maturity, EPSS and an SSVC decision',
    },
    {
        question: 'Is this runtime still supported?',
        feed: 'support ending does not produce an advisory',
        feedGap: true,
        tools: ['vulnetix_eol_products'],
        ours: 'End-of-life product and release records with support dates',
    },
    {
        question: 'Is this package malicious?',
        feed: 'malicious packages rarely receive a CVE',
        feedGap: true,
        tools: ['vulnetix_typosquat_check'],
        ours: 'Malware records with evidence, indicators and, where it exists, actor attribution, plus typosquat candidates',
    },
    {
        question: 'What do I deploy while I wait for the patch?',
        feed: 'detection content is a separate product',
        feedGap: true,
        tools: ['vulnetix_detection_rules'],
        ours: 'Snort, Suricata, YARA and Nuclei content, returned in full',
    },
    {
        question: 'Is this project run well?',
        feed: 'project health is not an advisory',
        feedGap: true,
        tools: ['vulnetix_scorecard'],
        ours: 'OpenSSF Scorecard results check by check, with maintainer records, provenance and attestations',
    },
    {
        question: 'Who is behind it, and how?',
        feed: 'indicators and techniques sit in other systems',
        feedGap: true,
        tools: ['vulnetix_iocs', 'vulnetix_attack_techniques'],
        ours: 'Dated indicators, threat-actor attribution, and ATT&CK techniques, detections and mitigations mapped per advisory',
    },
]
</script>

<template>
    <SeoPageLayout
        title="MCP Server: Vulnerability Intelligence Inside Your AI Coding Agent"
        :description="description"
        keywords="MCP server, Model Context Protocol, vulnerability intelligence MCP, Claude Code MCP, Cursor MCP, VS Code MCP, Windsurf MCP, Zed MCP, Cline MCP, Goose MCP, security MCP server, CVE lookup agent, CISA KEV MCP, EPSS, SSVC, exploit intelligence, dependency risk, AI coding agent security, remote MCP, streamable HTTP MCP, Vulnesis"
    >
        <div
            class="mcp"
            itemscope
            itemtype="https://schema.org/SoftwareApplication"
        >
            <!-- Hero -->
            <MkHero eyebrow="Vulnesis MCP server">
                <template #title>
                    Your agent already reads your code. <em>Now it can check it.</em>
                </template>
                <template #lede>
                    <p
                        class="mk-hero__lede"
                        itemprop="description"
                    >
                        An AI coding agent will add a dependency, bump a version or call a CVE "low risk" with no
                        idea whether it is being exploited this week, whether CISA has put a deadline on it, or
                        whether a patched version exists. Point it at one URL and it gains
                        <strong>{{ TOOLS }} tools</strong> and <strong>{{ PROMPTS }} prompts</strong> over a database
                        of <strong>{{ VDB_SOURCES }} sources</strong>.
                    </p>
                    <ul
                        class="mcp-chips"
                        aria-label="Verified MCP clients"
                    >
                        <li
                            v-for="c in MCP_CLIENTS"
                            :key="c.name"
                        >
                            {{ c.name }}
                        </li>
                    </ul>
                    <div class="mcp-endpoint">
                        <small>The entire integration</small>
                        <code>{{ MCP_SURFACE.endpoint }}</code>
                        <span>one URL and one header: no daemon, no container, nothing to keep current</span>
                    </div>
                </template>
                <template #actions>
                    <RouterLink
                        to="/resolve/register"
                        class="mk-hero-btn mk-hero-btn--sand"
                        @click="trackCta('hero', 'Get a free API key')"
                    >
                        Get a free API key
                    </RouterLink>
                    <a
                        :href="DOCS.mcpQuickstart"
                        target="_blank"
                        rel="noopener noreferrer"
                        class="mk-hero-btn mk-hero-btn--mint"
                        @click="trackCta('hero', 'Read the docs')"
                    >Read the docs</a>
                </template>
                <template #visual>
                    <div
                        class="mcp-term"
                        role="img"
                        aria-label="Terminal: adding the server to Claude Code, then asking whether CVE-2021-44228 is still exploited"
                    >
                        <div class="mcp-term__bar">
                            <i /><i /><i /><span>your agent, asking a question it could not answer before</span>
                        </div>
                        <pre><code><span class="t-d"># One command, in any MCP client</span>
<span class="t-c">$ claude mcp add --transport http vulnetix \
    https://mcp.vulnes.is/mcp \
    --header "Authorization: ApiKey $ORG:$KEY"</span>
<span class="t-o">✓ vulnetix  connected  ·  {{ TOOLS }} tools  ·  {{ PROMPTS }} prompts</span>

<span class="t-d"># Then ask something training data cannot answer</span>
<span class="t-c">&gt; is CVE-2021-44228 still actively exploited,
  and is there a CISA deadline?</span>

<span class="t-d">→ calling vulnetix_vuln</span>
{
  <span class="t-k">"kev"</span>: {
    <span class="t-k">"dueDate"</span>: <span class="t-s">"2021-12-24"</span>,
    <span class="t-k">"knownRansomware"</span>: <span class="t-s">"Known"</span>
  },
  <span class="t-k">"epss"</span>: { <span class="t-k">"score"</span>: <span class="t-n">0.99999</span> },
  <span class="t-k">"ssvc"</span>: { <span class="t-k">"decision"</span>: <span class="t-s">"Act"</span> },
  <span class="t-k">"exploitationMaturity"</span>: <span class="t-s">"ACTIVE"</span>
}
<span class="t-a">→ 19,868 public exploits · last seen 2 days ago</span></code></pre>
                    </div>
                </template>
            </MkHero>

            <!-- Why it matters -->
            <MkBand
                id="why"
                tone="sand"
            >
                <div class="mk-head">
                    <p class="mk-ey">
                        Why this matters
                    </p>
                    <h2 class="mk-h2">
                        A confident answer and a correct answer look identical
                    </h2>
                    <p class="mk-lede">
                        Ask a coding agent about a CVE and you get an answer shaped by training data, frozen at some
                        point in the past. The model answers with the same confidence either way, and nothing in the
                        response tells you which kind you got.
                    </p>
                </div>
                <div class="mk-g2">
                    <div class="mcp-pc mcp-pc--no">
                        <span class="mcp-tag">Without</span>
                        <blockquote>"CVE-2024-XXXXX is a medium-severity issue in a transitive dependency. It's probably fine to defer."</blockquote>
                        <ul>
                            <li>No idea whether it is in CISA KEV</li>
                            <li>No idea whether an exploit exists</li>
                            <li>No idea whether a fixed version shipped</li>
                            <li>No idea whether it reaches your code</li>
                        </ul>
                    </div>
                    <div class="mcp-pc mcp-pc--yes">
                        <span class="mcp-tag">With</span>
                        <blockquote>"In CISA KEV since 10 Dec, due 24 Dec, known ransomware use. EPSS 0.99999. SSVC says Act. Last seen in the wild two days ago. Fixed in 2.17.0, one patch release."</blockquote>
                        <ul>
                            <li>Binding remediation deadline</li>
                            <li>19,868 public exploits counted across 20 sources</li>
                            <li>Ranked remediation plan with the exact edit</li>
                            <li>The functions to grep your codebase for</li>
                        </ul>
                    </div>
                </div>
            </MkBand>

            <!-- The six questions -->
            <MkBand id="questions">
                <div class="mk-head">
                    <p class="mk-ey">
                        {{ TOOLS }} tools
                    </p>
                    <h2 class="mk-h2">
                        Shaped around the question, not the endpoint
                    </h2>
                    <p class="mk-lede">
                        Tools answer what the agent is trying to find out. Several read more than one data source and
                        compose the result, so the agent asks once instead of orchestrating five requests. Pick a
                        question.
                    </p>
                </div>
                <McpQuestionRouter @pick="id => trackFeature('mcp_question', id)" />
            </MkBand>

            <!-- Beyond an advisory feed -->
            <MkBand
                id="beyond"
                tone="ink"
            >
                <div class="mk-head">
                    <p class="mk-ey mk-ey--mint">
                        Beyond an advisory feed
                    </p>
                    <h2 class="mk-h2 mk-h2--on-dark">
                        The same six questions, asked of two data sets
                    </h2>
                    <p class="mk-lede mk-lede--on-dark">
                        Any MCP server can wrap a CVE API. End of life, malware, detection content, project health and
                        ATT&amp;CK mapping are not advisories, so a feed of advisories has nothing to return. Where a
                        row says "not answered", that is a property of the data.
                    </p>
                </div>
                <div
                    class="mcp-cv"
                    role="table"
                    aria-label="What an advisory feed alone answers, against the Vulnesis MCP server"
                >
                    <div
                        class="mcp-cv__row mcp-cv__head"
                        role="row"
                    >
                        <div role="columnheader">
                            What your agent asked
                        </div>
                        <div role="columnheader">
                            An advisory feed alone
                        </div>
                        <div role="columnheader">
                            The Vulnesis MCP server
                        </div>
                    </div>
                    <div
                        v-for="r in coverage"
                        :key="r.question"
                        class="mcp-cv__row"
                        role="row"
                    >
                        <div
                            class="mcp-cv__q"
                            role="cell"
                        >
                            {{ r.question }}
                        </div>
                        <div
                            class="mcp-cv__feed"
                            role="cell"
                        >
                            <b v-if="r.feedGap">not answered</b>{{ r.feed }}
                        </div>
                        <div
                            class="mcp-cv__ours"
                            role="cell"
                        >
                            <code
                                v-for="t in r.tools"
                                :key="t"
                            >{{ t }}</code>
                            <span>{{ r.ours }}</span>
                        </div>
                    </div>
                </div>
                <div class="mcp-nums">
                    <div><b>{{ VDB_SOURCES }}</b><span>upstream sources, listed through the public <code>/v1/sources</code> endpoint</span></div>
                    <div><b>4.8M</b><span>advisory records across CVE, GHSA, OSV, EUVD and vendor feeds</span></div>
                    <div><b>173M</b><span>affected-version rows, which make a version-range answer precise</span></div>
                </div>
                <p class="mcp-note">
                    The same records answer the same questions in the CLI, in CI, in the Resolve Platform and in the
                    <RouterLink to="/features/vscode-plugin">
                        editor extension
                    </RouterLink>.
                </p>
            </MkBand>

            <!-- Response shaping -->
            <MkBand id="shaping">
                <div class="mk-split mk-split--top">
                    <div class="mk-split__text">
                        <p class="mk-ey">
                            Built for a context window
                        </p>
                        <h2 class="mk-h2">
                            2.6&nbsp;MB is not an answer
                        </h2>
                        <p class="mk-lede">
                            A raw record for Log4Shell is 2,606,571 bytes, roughly 650,000 tokens. No context window holds
                            it, and no useful answer needs it. The server reduces it before it reaches your model.
                        </p>
                        <ul class="mcp-keep">
                            <li>KEV due date, SSVC, EPSS and exploitation survive verbatim</li>
                            <li>Remediation timeline and the routines to grep for survive verbatim</li>
                            <li class="is-collapsed">
                                676 affected packages become a count, a grouping and a pointer to the rest
                            </li>
                        </ul>
                        <p class="mk-body mcp-small">
                            The shaping layer is held to byte-for-byte parity with the filters the Claude Code plugin used
                            in production, by a differential test.
                        </p>
                    </div>
                    <div class="mk-split__media mk-panel mk-panel--ink">
                        <McpResponseShaping @pick="id => trackFeature('mcp_response_size', id)" />
                    </div>
                </div>
            </MkBand>

            <!-- Tools and prompts, and the boundary -->
            <MkBand id="boundary">
                <div class="mk-head">
                    <p class="mk-ey">
                        Tools and prompts
                    </p>
                    <h2 class="mk-h2">
                        The server answers. Your machine runs the rest.
                    </h2>
                    <p class="mk-lede">
                        {{ TOOLS }} tools run on the server against the database. {{ PROMPTS }} prompts run on your
                        side, because they need what the server never sees: your files, your package manager and your
                        scanners. No source code leaves your machine.
                    </p>
                </div>
                <div class="mcp-scroll">
                    <McpLocalBoundary />
                </div>
                <p class="mk-body mcp-small">
                    The server is stateless, with no sessions and no per-user storage. Your credential is forwarded to
                    the API and never interpreted, because the server does not hold the secret needed to validate it.
                </p>
            </MkBand>

            <!-- Clients -->
            <MkBand
                id="clients"
                flush
            >
                <div class="mk-head">
                    <p class="mk-ey">
                        Twelve verified clients
                    </p>
                    <h2 class="mk-h2">
                        If it speaks MCP, it works
                    </h2>
                    <p class="mk-lede">
                        Any client that can add a remote HTTP server with a custom header works. Each one spells the
                        config a little differently, and a config copied between clients can parse fine and never
                        connect. Pick yours.
                    </p>
                </div>
                <McpClientConfig
                    @pick="name => trackFeature('mcp_client', name)"
                    @docs="name => trackCta('clients', name)"
                />
            </MkBand>

            <!-- Plans -->
            <MkBand id="plans">
                <div class="mk-head">
                    <p class="mk-ey">
                        Pricing
                    </p>
                    <h2 class="mk-h2">
                        Free to start, on every plan
                    </h2>
                    <p class="mk-lede">
                        All {{ TOOLS }} tools and {{ PROMPTS }} prompts work on the <RouterLink
                            to="/features/community"
                            class="free-tier-link"
                        >
                            free Community plan
                        </RouterLink>. The server
                        holds no credential of its own, so you connect with your own key and the same quota applies as
                        anywhere else. A paid plan buys depth.
                    </p>
                </div>
                <dl class="mcp-stats">
                    <div><dt>Tools</dt><dd>{{ TOOLS }}</dd></div>
                    <div><dt>Prompts</dt><dd>{{ PROMPTS }}</dd></div>
                    <div><dt>To install</dt><dd>0</dd></div>
                </dl>
                <div class="mk-g2">
                    <div class="mk-card mcp-plan">
                        <small class="mk-card__ey">Community, free</small>
                        <h3 class="mk-card__title">
                            Every tool, the counts
                        </h3>
                        <dl>
                            <div><dt>Exploits, IOCs</dt><dd>Counts returned</dd></div>
                            <div><dt>Withheld detail</dt><dd>The tool says so explicitly. An empty list never silently means "none found".</dd></div>
                        </dl>
                    </div>
                    <div class="mk-card mk-card--dark mcp-plan mcp-plan--pro">
                        <small class="mk-card__ey">Pro and above</small>
                        <h3 class="mk-card__title">
                            The individual records
                        </h3>
                        <dl>
                            <div><dt>Exploits, IOCs</dt><dd>Each record, with its source</dd></div>
                            <div><dt>AI analysis</dt><dd>The AI analysis layer is included</dd></div>
                        </dl>
                    </div>
                </div>
                <div class="mk-actions">
                    <RouterLink
                        to="/pricing"
                        class="mk-btn mk-btn--ink"
                        @click="trackCta('plans', 'See pricing')"
                    >
                        See pricing
                    </RouterLink>
                </div>
            </MkBand>

            <!-- Quickstart -->
            <MkBand
                id="start"
                flush
            >
                <div class="mk-head">
                    <p class="mk-ey">
                        Two minutes
                    </p>
                    <h2 class="mk-h2">
                        Get a key, add one entry, ask a question
                    </h2>
                </div>
                <ol class="mk-g3 mcp-steps">
                    <li class="mk-card">
                        <span>1</span>
                        <h3>Get a free key</h3>
                        <p>Sign up, or run <code>vulnesis auth login</code>. You can also ask your agent to run the <code>vulnetix_auth_start</code> tool and sign in from the conversation.</p>
                    </li>
                    <li class="mk-card">
                        <span>2</span>
                        <h3>Add the server</h3>
                        <p>One entry in your client's MCP config: the URL and one <code>Authorization</code> header, spelled the way your client expects.</p>
                    </li>
                    <li class="mk-card">
                        <span>3</span>
                        <h3>Restart, then ask</h3>
                        <p>Ask whether a CVE is exploited, whether a package is safe to add, or what exactly to change.</p>
                    </li>
                </ol>
            </MkBand>

            <!-- CTA -->
            <MkCta
                eyebrow="Vulnesis MCP server"
                lede="Free Community plan. One URL. Nothing to install, and nothing to uninstall if you change your mind."
                location="footer_cta"
            >
                <template #title>
                    Stop guessing about CVEs <em>in your editor</em>
                </template>
                <template #actions>
                    <RouterLink
                        to="/resolve/register"
                        class="mk-cta__btn mk-cta__btn--sand"
                        @click="trackCta('footer_cta', 'Get a free API key')"
                    >
                        Get a free API key
                    </RouterLink>
                    <a
                        :href="DOCS.mcp"
                        target="_blank"
                        rel="noopener noreferrer"
                        class="mk-cta__btn mk-cta__btn--ghost"
                        @click="trackCta('footer_cta', 'Browse the docs')"
                    >Browse the docs</a>
                    <p class="mcp-links">
                        <RouterLink to="/features/ai-firewall">
                            AI Firewall
                        </RouterLink>
                        <span aria-hidden="true">·</span>
                        <RouterLink to="/features/ai">
                            AI coding assistance
                        </RouterLink>
                        <span aria-hidden="true">·</span>
                        <a
                            :href="DOCS.mcpTools"
                            target="_blank"
                            rel="noopener noreferrer"
                        >Tool reference</a>
                    </p>
                </template>
            </MkCta>
        </div>
    </SeoPageLayout>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;

.mcp {
    @include mk.root;
    @include mk.all;

    :where(h1, h2, h3, p, ul, ol, dl, dd, blockquote, pre) { margin: 0; }
    :where(ul, ol) { padding: 0; list-style: none; }
}

.mcp-small { margin-top: 18px; max-width: 64ch; font-size: 14px; }

// ─── Hero ──────────────────────────────────────────────────────────────────
.mcp :deep(.mk-hero__lede) strong { color: var(--vx-white); }

.mcp-chips {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin: -8px 0 22px;

    li {
        padding: 4px 10px;
        border: 1px solid var(--vx-hairline-on-dark);
        border-radius: 999px;
        font-family: mk.$mono;
        font-size: 11px;
        letter-spacing: 0.06em;
        color: mk.$on-dark-body;
    }
}

.mcp-endpoint {
    margin-bottom: 32px;
    padding: 14px 16px;
    border: 1px solid mk.mint(20%);
    border-radius: 10px;
    background: mk.mint(6%);

    small { display: block; margin-bottom: 6px; font-family: mk.$mono; font-size: 11px; letter-spacing: 0.12em; text-transform: uppercase; color: mk.$on-dark-faint; }
    code { padding: 0; background: none; font-family: mk.$mono; font-size: 15px; font-weight: 500; color: var(--vx-mint); }
    span { display: block; margin-top: 6px; font-family: mk.$mono; font-size: 12px; color: mk.$on-dark-faint; }
}

.mcp-term {
    border-radius: 16px;
    overflow: hidden;
    background: var(--vx-ink-3);
    border: 1px solid var(--vx-hairline-on-dark);
    box-shadow: 0 26px 70px color-mix(in srgb, var(--vx-black) 45%, transparent);

    pre { padding: 18px 20px; font-family: mk.$mono; font-size: 12.5px; line-height: 1.7; color: var(--vx-bone); overflow-x: auto; white-space: pre; }
    pre > code { padding: 0; background: none; color: inherit; font: inherit; }
}

.mcp-term__bar {
    display: flex;
    align-items: center;
    gap: 6px;
    height: 30px;
    padding: 0 12px;
    background: var(--vx-ink-2);

    i { display: block; width: 9px; height: 9px; border-radius: 50%; background: mk.bone(25%); }
    span { margin-left: 8px; font-family: mk.$mono; font-size: 11px; color: mk.bone(65%); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
}

.t-d { color: mk.$on-dark-faint; }
.t-c { color: var(--vx-white); font-weight: 500; }
.t-o { color: var(--vx-mint-light); }
.t-k { color: var(--vx-mint); }
.t-s { color: var(--vx-sand); }
.t-a { color: var(--vx-sand-amber); }
.t-n { color: var(--vx-sand); }

// ─── With and without ──────────────────────────────────────────────────────
.mcp-pc {
    padding: 26px;
    border: 1px solid mk.$hair-soft;
    border-radius: 14px;
    background: var(--vx-white);

    blockquote { margin-bottom: 16px; font-family: mk.$display; font-size: 20px; line-height: 1.4; color: var(--vx-ink); }
    li { position: relative; padding: 5px 0 5px 22px; font-size: 15px; line-height: 1.5; color: var(--vx-fg-muted); }
    li::before { position: absolute; left: 0; font-weight: 600; }

    &--no li::before { content: "✕"; color: var(--vx-coral); }
    &--yes { border-color: var(--vx-mint-strong); }
    &--yes li::before { content: "✓"; color: var(--vx-mint-strong); }
}

.mcp-tag {
    display: inline-block;
    margin-bottom: 14px;
    padding: 4px 10px;
    border-radius: 999px;
    font-family: mk.$mono;
    font-size: 11px;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: var(--vx-ink);

    .mcp-pc--no & { background: var(--vx-coral-15); }
    .mcp-pc--yes & { background: var(--vx-mint-30); }
}

// ─── Coverage (ink band) ───────────────────────────────────────────────────
.mcp-cv__row {
    display: grid;
    grid-template-columns: 240px minmax(0, 1fr) minmax(0, 1fr);
    border-top: 1px solid var(--vx-hairline-on-dark);

    &:last-child { border-bottom: 1px solid var(--vx-hairline-on-dark); }
    > div { padding: 16px 14px; font-size: 14px; line-height: 1.55; }
}

.mcp-cv__head > div { padding: 10px 14px; font-family: mk.$mono; font-size: 11px; letter-spacing: 0.12em; text-transform: uppercase; color: mk.$on-dark-faint; }
.mcp-cv__q { font-weight: 600; color: var(--vx-cream); }

.mcp-cv__feed {
    color: mk.$on-dark-faint;

    b { display: block; margin-bottom: 2px; font-family: mk.$mono; font-size: 12px; font-weight: 500; color: var(--vx-coral); }
}

.mcp-cv__ours {
    background: mk.mint(5%);
    color: mk.$on-dark-body;

    code { display: inline-block; margin: 0 6px 6px 0; padding: 1px 6px; border: 1px solid mk.mint(35%); border-radius: 6px; background: none; font-family: mk.$mono; font-size: 12px; color: var(--vx-mint); }
    span { display: block; }
}

.mcp-nums {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    margin-top: 40px;
    border: 1px solid mk.mint(25%);
    border-radius: 12px;

    div { padding: 22px 24px; border-right: 1px solid mk.mint(15%); }
    div:last-child { border-right: 0; }
    b { display: block; font-family: mk.$display; font-size: 40px; font-weight: 400; line-height: 1.1; color: var(--vx-mint); }
    span { font-size: 14px; color: mk.$on-dark-body; }
    code { padding: 0; background: none; font-family: mk.$mono; color: var(--vx-mint); }
}

.mcp-note {
    margin-top: 24px;
    font-size: 15px;
    color: mk.$on-dark-body;

    a { color: var(--vx-mint); font-weight: 600; }
}

// ─── Shaping ───────────────────────────────────────────────────────────────
.mcp-keep {
    margin-top: 18px;

    li { position: relative; padding: 6px 0 6px 22px; font-size: 15px; color: var(--vx-fg-muted); }
    li::before { content: "✓"; position: absolute; left: 0; font-weight: 600; color: var(--vx-mint-strong); }
    li.is-collapsed::before { content: "→"; color: var(--vx-ink); }
}

.mcp-scroll { overflow-x: auto; }

// ─── Plans ─────────────────────────────────────────────────────────────────
.mcp-stats {
    display: flex;
    gap: 48px;
    margin-bottom: 32px;

    div { display: flex; flex-direction: column-reverse; }
    dd { font-family: mk.$display; font-size: 40px; line-height: 1; color: var(--vx-ink); }
    dt { margin-top: 6px; font-family: mk.$mono; font-size: 11px; letter-spacing: 0.12em; text-transform: uppercase; color: mk.$mint-on-light; }
}

.mcp-plan {
    h3 { margin: 6px 0 14px; }
    dl div { display: grid; grid-template-columns: 150px minmax(0, 1fr); gap: 12px; padding: 9px 0; border-top: 1px solid mk.$hair-soft; font-size: 14px; }
    dt { font-family: mk.$mono; font-size: 12px; color: mk.$mint-on-light; }
    dd { color: var(--vx-fg-muted); }

    &--pro {
        dl div { border-top-color: var(--vx-hairline-on-dark); }
        dt { color: var(--vx-mint); }
        dd { color: mk.$on-dark-body; }
    }
}

.free-tier-link { color: mk.$mint-on-light; font-weight: 600; }

// ─── Quickstart ────────────────────────────────────────────────────────────
.mcp-steps {
    span {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        width: 30px;
        height: 30px;
        margin-bottom: 12px;
        border-radius: 50%;
        background: var(--vx-ink);
        color: var(--vx-mint);
        font-family: mk.$mono;
        font-size: 13px;
    }

    h3 { margin-bottom: 6px; font-size: 16px; font-weight: 600; color: var(--vx-ink); }
    p { font-size: 14px; line-height: 1.6; color: var(--vx-fg-muted); }
    code { font-family: mk.$mono; font-size: 0.86em; padding: 1px 5px; border-radius: 6px; background: var(--vx-ink-05); color: var(--vx-ink); }
}

// ─── CTA links ─────────────────────────────────────────────────────────────
.mcp-links {
    display: flex;
    flex-basis: 100%;
    justify-content: center;
    gap: 10px;
    margin: 8px 0 0;
    font-size: 15px;
    color: mk.$on-dark-faint;

    a { color: var(--vx-mint); }
}

@media (max-width: mk.$bp-md) {
    .mcp-cv__row { grid-template-columns: 1fr; }
    .mcp-cv__head { display: none; }
    .mcp-nums { grid-template-columns: 1fr; }
    .mcp-nums div { border-right: 0; border-bottom: 1px solid mk.mint(15%); }
    .mcp-stats { gap: 24px; }
}
</style>
