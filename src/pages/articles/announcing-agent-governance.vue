<script setup lang="ts">
import MarketingShowcase, { type ShowcaseShot } from '@/components/marketing/marketing-showcase.vue'
import MkBand from '@/components/marketing/mk-band.vue'
import MkCta from '@/components/marketing/mk-cta.vue'
import MkHero from '@/components/marketing/mk-hero.vue'
import SeoPageLayout from '@/components/SeoPageLayout.vue'
import { articles } from '@shared/articles'
import { useGA4 } from '@shared/ga4-client'
import { useRouter } from 'vue-router'
import { DOCS } from '@/shared/docs-links'

const article = articles.find(a => a.slug === `announcing-agent-governance`)

const governanceShots: ShowcaseShot[] = [
    { name: 'ai-firewall-agents-spot-v4', width: 2400, height: 1628, caption: 'The AI Firewall inventory, shown with sample data.', alt: 'The Everything seen page of the AI Firewall console with sample data. Counts of 4 MCP servers, 55 tools, 4 skills and 5 clients sit above a list with a skill held for approval, an MCP server denied, clients such as claude-code and codex-cli allowed, and a tool with no rule.' },
]
const ga4 = useGA4()
const router = useRouter()

const openDemo = () => {
    ga4.trackInteraction('demo_dialog_opened', 'engagement', 'article_agent_governance_launch')
    router.push('/request-a-demo')
}

const trackCta = (target: string) => {
    ga4.trackInteraction('cross_link_click', 'navigation', target)
}

const audienceWins = [
    {
        icon: 'mdi-shield-account-outline',
        eyebrow: 'For AppSec and AI governance',
        title: 'Find the MCP servers nobody registered',
        body: 'An MCP server added to a developer\'s local config never appears in a pull request, a procurement record or an asset register. It appears in every request that agent makes, because these APIs are stateless and the client re-declares its whole tool list every turn. That is the one place it is unavoidably visible, and it is the place the firewall already reads.',
    },
    {
        icon: 'mdi-clipboard-check-outline',
        eyebrow: 'For GRC and assessors',
        title: 'An AI inventory built from what ran',
        body: 'ISO 42001 and the NIST AI RMF both ask for an inventory of AI systems and their capabilities. A repository scan answers "what is written down". This answers "what is our estate actually running", with first-seen and last-seen dates per capability per client, which is the shape an EU AI Act record-keeping question expects.',
    },
    {
        icon: 'mdi-account-hard-hat-outline',
        eyebrow: 'For engineering',
        title: 'Take a capability away without taking the agent away',
        body: 'A strip rule removes one tool from the request, so the model is never offered it and the session keeps working. The developer does not lose their agent; they lose the ability to write to production from it. That is the difference between a control people accept and one they route around.',
    },
]

const capabilityFamilies = [
    {
        num: 1,
        title: 'Tools',
        standard: 'tool_allow · tool_deny',
        body: 'Every tool name in the request: the agent\'s own Bash, Read and Edit, and every tool a local MCP server has been flattened into the same array. Patterns are globs, so Bash means exactly Bash and mcp__github__* covers one server.',
    },
    {
        num: 2,
        title: 'MCP servers',
        standard: 'mcp_allow · mcp_deny',
        body: 'Remote MCP servers, declared by URL for the provider to call directly. This is protocol fact rather than convention: the request names the server and its address outright, so strip removes the whole connection and the token that came with it.',
    },
    {
        num: 3,
        title: 'Skills',
        standard: 'skill_allow · skill_deny',
        body: 'Named skills offered through a dispatching tool. Skills are not a wire primitive, so these are read off a schema and from actual invocations. We say so on the page rather than pretending otherwise, and document that denying the dispatcher is the deterministic control.',
    },
    {
        num: 4,
        title: 'Clients',
        standard: 'client_allow · client_deny',
        body: 'Claude Code, Codex CLI, Cursor, Claude Desktop, the SDKs, or unknown. Derived from headers, which any caller can set, so this is attribution and inventory rather than a security boundary. The documentation opens with that warning rather than burying it.',
    },
]

const actions = [
    {
        title: 'Flag',
        standard: 'record, allow',
        body: 'The request proceeds and the match is recorded. Every capability blueprint we ship starts here, because nobody deploying this yet knows which tools their developers carry, and a rule that breaks a working session on day one teaches the organisation to switch the firewall off.',
    },
    {
        title: 'Strip',
        standard: 'remove, allow',
        body: 'The tool or MCP server is removed from the request. The model is never offered it, and the session continues. This is the rung people actually want and the one nothing else on the market offers.',
    },
    {
        title: 'Block',
        standard: 'refuse with 403',
        body: 'The request is rejected, naming the rule, in the dialect the client speaks. Reach for it when you need the developer to notice and change their configuration rather than quietly carry on without the tool.',
    },
]

const mechanics = [
    {
        source: 'Nothing to install',
        body: 'The gateway already parses every request body to run content guardrails. Reading the tools array is the same parse. There is no agent, no sidecar, no client plugin and no version to keep current.',
    },
    {
        source: 'Every surface, every client',
        body: 'Anthropic Messages (Claude Code, Claude Desktop), OpenAI Responses (Codex CLI) and Chat Completions all carry tool declarations, and one rule covers all three. A tool policy written for Claude Code applies to Codex without translation.',
    },
    {
        source: 'One database write an hour, not forty a second',
        body: 'A Claude Code turn declares around forty tools and re-declares the same forty on every request for hours. The gateway hashes the set, keeps a cache of the ones it has already recorded, and writes once per distinct configuration per window. The inventory is affordable enough to run for every organisation on every plan.',
    },
    {
        source: 'What it costs',
        body: 'The gateway and the BYOK vault are free on every plan, and so is the inventory: an organisation that cannot yet write rules is exactly the one that most needs to see what its agents are carrying. Provider and model allow/deny are included on Pro. Content guardrails and agent governance are included on Business. There is no markup on your tokens at any tier.',
    },
    {
        source: 'Configuration, not usage',
        body: 'The inventory records that your estate offers a capability, never that anyone used it, what they asked it to do, or what came back. No prompt, no completion, no tool argument, no tool result. MCP URLs are stripped of query string and userinfo before storage, because an authorization token sits right beside them in the request. It is the list your rules are written against, which is why it is not behind the logging switch.',
    },
]

const comparison = [
    { capability: 'Content guardrails (block / redact)', us: true, them: 'Portkey yes, LiteLLM via plugins, Cloudflare no' },
    { capability: 'Provider and model allow / deny', us: true, them: 'Most of them, yes' },
    { capability: 'Tool and MCP server allow / deny', us: true, them: 'Not documented by any of them' },
    { capability: 'Runtime inventory of agent capabilities', us: true, them: 'Not documented by any of them' },
    { capability: 'Client identification', us: true, them: 'Not documented by any of them' },
    { capability: 'Rate limits, budgets, spend caps', us: false, them: 'All of them. Use one of them for this' },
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
            meta="11 August 2026"
        >
            <template #title>
                Nobody knows which MCP servers your developers wired in.<br><em>Now you do, and you can say no.</em>
            </template>
            <template #lede>
                <p class="mk-hero__lede">
                    The AI Firewall now governs the agent capability plane: the tools a coding agent offers the
                    model, the MCP servers wired into the session, the skills it exposes, and which client is
                    driving. Alongside it, a runtime AI inventory of what your agents actually carry, built from
                    live traffic, <RouterLink to="/features/community" class="hero-link">free on every plan</RouterLink>. Still no prompts logged.
                </p>
            </template>
            <template #actions>
                <RouterLink
                    to="/features/ai-firewall"
                    class="mk-hero-btn mk-hero-btn--mint"
                    @click="trackCta('/features/ai-firewall')"
                >
                    Read the feature page
                </RouterLink>
                <a
                    :href="DOCS.aiFirewallTools"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="mk-hero-btn mk-hero-btn--sand"
                >Browse the docs</a>
            </template>
        </MkHero>

        <!-- Product screenshots -->
        <MarketingShowcase
            id="in-the-console"
            :shots="governanceShots"
            tone="sand"
        />

        <!-- ─── Why this matters ──────────────────────────────────────────── -->
        <MkBand>
            <div class="stats">
                <div class="stats__item">
                    <span class="mk-stat">4</span>
                    <span class="mk-item-desc">Capability families: tools, MCP, skills, clients</span>
                </div>
                <div class="stats__item">
                    <span class="mk-stat">Strip</span>
                    <span class="mk-item-desc">Remove a tool without breaking the session</span>
                </div>
                <div class="stats__item">
                    <span class="mk-stat">Free</span>
                    <span class="mk-item-desc">Inventory on every plan, no logging opt-in</span>
                </div>
            </div>
            <div class="mk-head">
                <p class="mk-ey">
                    Why this matters
                </p>
                <h2 class="mk-h2 mk-h2--narrow">
                    The riskiest thing in your AI estate was configured on somebody's laptop.
                </h2>
                <p class="mk-lede">
                    A developer adds an MCP server to their local agent config on a Tuesday. It holds a
                    long-lived token for the issue tracker, or the CI system, or a production database, generated by
                    them. From that moment, every prompt their agent sends carries the ability to reach that system,
                    and the model decides when to use it. There is no pull request, no procurement, no change ticket
                    and no asset-register entry. A repository scan finds nothing, because the config lives in the
                    home directory rather than in the repo. This is not a hypothetical: it is the default way MCP
                    gets adopted, and it is why every AI governance conversation eventually stalls on "we do not
                    actually know what our agents can do".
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

        <!-- ─── The four families ─────────────────────────────────────────── -->
        <MkBand tone="ink">
            <div class="mk-head">
                <p class="mk-ey mk-ey--mint">
                    Four families, one grammar
                </p>
                <h2 class="mk-h2 mk-h2--on-dark mk-h2--narrow">
                    Rules over what a request can do, not what it says.
                </h2>
            </div>
            <div class="mk-g2">
                <div
                    v-for="f in capabilityFamilies"
                    :key="f.num"
                    class="mk-card mk-card--dark"
                >
                    <span class="step-num">{{ f.num }}</span>
                    <h3 class="mk-card__title">
                        {{ f.title }}
                    </h3>
                    <span class="mk-card__ey">{{ f.standard }}</span>
                    <p class="mk-card__desc">
                        {{ f.body }}
                    </p>
                </div>
            </div>
        </MkBand>

        <!-- ─── The actions ───────────────────────────────────────────────── -->
        <MkBand>
            <div class="mk-head">
                <p class="mk-ey">
                    Three actions
                </p>
                <h2 class="mk-h2 mk-h2--narrow">
                    Strip is the one that makes this usable.
                </h2>
                <p class="mk-lede">
                    Blocking a request because it offers an unapproved tool makes the whole session unusable until
                    the developer edits their config. That is a fine control and a poor default. Stripping removes
                    the one entry and forwards the rest, so the agent keeps working with a smaller reach.
                </p>
            </div>
            <div class="mk-g3">
                <div
                    v-for="a in actions"
                    :key="a.title"
                    class="mk-card"
                >
                    <h3 class="mk-h3 mk-h3--card">
                        {{ a.title }}
                    </h3>
                    <span class="mk-card__ey">{{ a.standard }}</span>
                    <p class="mk-card__desc">
                        {{ a.body }}
                    </p>
                </div>
            </div>
        </MkBand>

        <!-- ─── How it works ──────────────────────────────────────────────── -->
        <MkBand>
            <div class="mk-head">
                <p class="mk-ey">
                    How it works
                </p>
                <h2 class="mk-h2 mk-h2--narrow">
                    Four mechanics, and one of them is why this is free.
                </h2>
                <p class="mk-lede">
                    None of this requires anything new on a developer's machine. The gateway is already in the path
                    and already parsing every request to run your content guardrails.
                </p>
            </div>
            <div class="rows">
                <div
                    v-for="m in mechanics"
                    :key="m.source"
                    class="rows__row"
                >
                    <span class="mk-item-title">{{ m.source }}</span>
                    <p class="mk-body">
                        {{ m.body }}
                    </p>
                </div>
            </div>
            <p class="bridge">
                <em>What this cannot do, said here rather than in a footnote:</em> a tool runs on the developer's
                machine before the firewall sees anything. When an agent runs a shell command, the gateway's
                first sight of it is the request carrying the result back. A rule stops the capability being
                offered so the model cannot call it again, and refuses a request whose history shows it was used.
                It cannot un-run a command. Client identity comes from headers anyone can set. Both
                limits are on the docs pages, at the top.
            </p>
            <div class="mk-actions">
                <a
                    :href="DOCS.aiFirewallLimitations"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="mk-btn mk-btn--ink"
                >Read the limitations first</a>
                <button
                    type="button"
                    class="mk-lk link-btn"
                    @click="openDemo"
                >
                    Talk to us about your estate →
                </button>
            </div>
        </MkBand>

        <!-- ─── Pairs with AI-BOM ─────────────────────────────────────────── -->
        <MkBand>
            <div class="mk-head">
                <p class="mk-ey">
                    Static plus runtime
                </p>
                <h2 class="mk-h2 mk-h2--narrow">
                    A scan finds what is written down. This finds what ran.
                </h2>
                <p class="mk-lede">
                    Vulnesis already ships an AI Bill of Materials: it scans a repository across four evidence
                    passes and reports every AI coding agent, SDK and model it can find in config files,
                    environment-variable names, source literals and commit trailers. That is the declared half of an
                    AI asset inventory, and it is the half every other vendor stops at.
                </p>
                <p class="mk-lede">
                    The firewall watches the wire and reports what an agent actually carried, per client, with dates.
                    Neither half is complete on its own: a scan cannot see a laptop-local MCP server, and runtime
                    observation cannot see a model referenced in code that has not run yet. Together they are the
                    inventory an ISO 42001 or NIST AI RMF conversation is actually asking for.
                </p>
            </div>
            <div class="mk-actions">
                <RouterLink
                    to="/articles/announcing-ai-bom"
                    class="mk-btn mk-btn--ink"
                    @click="trackCta('/articles/announcing-ai-bom')"
                >
                    How AI-BOM works
                </RouterLink>
                <RouterLink
                    to="/resolve/ai-inventory"
                    class="mk-lk"
                    @click="trackCta('/resolve/ai-inventory')"
                >
                    Open your AI inventory →
                </RouterLink>
            </div>
        </MkBand>

        <!-- ─── Comparison ────────────────────────────────────────────────── -->
        <MkBand>
            <div class="mk-head">
                <p class="mk-ey">
                    Against the alternatives
                </p>
                <h2 class="mk-h2 mk-h2--narrow">
                    We checked their documentation. Then we wrote down what they are better at.
                </h2>
                <p class="mk-lede">
                    LiteLLM, Portkey, OpenRouter and Cloudflare AI Gateway are operations products that happen to
                    have some security features. This is a security product that happens to be a gateway. As of
                    August 2026, none of their published documentation describes tool-level policy, an agent
                    capability inventory, or client identification. That does not mean it cannot exist or is not
                    planned; check for yourself before you repeat it.
                </p>
            </div>
            <div class="rows">
                <div
                    v-for="c in comparison"
                    :key="c.capability"
                    class="rows__row"
                >
                    <span class="rows__mark">{{ c.us ? 'AI Firewall ✓' : 'AI Firewall ✗' }}</span>
                    <p class="mk-body">
                        <strong>{{ c.capability }}</strong>: {{ c.them }}
                    </p>
                </div>
            </div>
            <p class="bridge">
                That last row is not a typo. There are <em>no</em> rate limits, budgets or spend caps here, and
                no plans for them. If cost control is your requirement, one of the others is the better product
                and our documentation says which. <em>We would rather be the honest answer to one question than
                    a vague answer to five.</em>
            </p>
        </MkBand>

        <MkCta
            eyebrow="Get started"
            lede="Point a client at the gateway and the inventory fills in on its own. Read it for a fortnight before you write a single rule: almost every organisation finds at least one thing it did not know about."
            location="article_agent_governance_launch"
            secondary-text="Open the AI Firewall"
            secondary-to="/resolve/ai-firewall"
        >
            <template #title>
                Find out what your agents are <em>carrying</em>.
            </template>
        </MkCta>
    </SeoPageLayout>
</template>

<style lang="scss" scoped>
@use "@styles/marketing" as mk;

@include mk.all;

.hero-link {
    color: var(--vx-mint);
    font-weight: 600;
}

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

.mk-card .mk-card__ey { display: block; margin-top: 6px; }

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

    strong { color: var(--vx-ink); font-weight: 600; }
}

.rows__mark {
    font-family: mk.$mono;
    font-size: 12px;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: mk.$mint-on-light;
}

.bridge {
    max-width: 720px;
    margin: 32px 0 0;
    font-size: 16px;
    line-height: 1.7;
    color: var(--vx-fg-muted);

    em { font-style: italic; color: var(--vx-ink); }
}

.link-btn {
    padding: 0;
    border: 0;
    background: none;
    font-family: inherit;
    cursor: pointer;
}
</style>
