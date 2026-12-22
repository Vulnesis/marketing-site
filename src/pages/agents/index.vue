<script setup lang="ts">
// The index for /agents/<slug>.
//
// It exists because "works with 41+ agents" is a claim that is true of no
// individual reader. This page names the ten with a first-party guide, says
// plainly what each one gets, and points everyone else at the registries.
// Built on the marketing design system; app-theme renders the route light.
import { onMounted } from 'vue'

import MkBand from '@/components/marketing/mk-band.vue'
import MkHero from '@/components/marketing/mk-hero.vue'
import SeoPageLayout from '@/components/SeoPageLayout.vue'
import { useGA4 } from '@shared/ga4-client'
import { AGENT_REACH, CLI_AGENT_SURFACE, MCP_SURFACE } from '@shared/agent-surface'
import { CODING_AGENTS } from '@shared/coding-agents'
import { VDB_SOURCES } from '@shared/marketing-counts'

const ga4 = useGA4()

onMounted(() => {
    ga4.trackPageView('/agents')
})
</script>

<template>
    <SeoPageLayout
        title="AI coding agent integrations"
        description="Wire Claude Code, OpenAI Codex, Cursor, GitHub Copilot, Pi and more to Vulnesis. A dependency guard that answers at the tool call, Agent Skills at the path each host actually reads, and an MCP server with 31 tools over live vulnerability data."
        keywords="AI coding agent security, Claude Code, OpenAI Codex, Cursor, GitHub Copilot, Pi, Gemini CLI, opencode, Windsurf, Zed, Amp, Agent Skills, MCP server, dependency guard, Vulnesis"
    >
        <div class="agents-index">
            <MkHero eyebrow="AI coding agents">
                <template #title>
                    Your agent installs the dependency. <em>Something should check it first.</em>
                </template>
                <template #lede>
                    <p class="mk-hero__lede">
                        An agent only knows what its tools tell it. Vulnesis answers at the moment
                        it adds a package, in the agent's own context, and says nothing at all
                        when your policy is already satisfied.
                    </p>
                </template>
                <template #actions>
                    <code class="ag-cmd">vulnesis agent install</code>
                </template>
                <template #visual>
                    <p class="ag-note">
                        Detects the agents on your machine and wires each one. CLI
                        {{ CLI_AGENT_SURFACE.minVersion }} or later.
                    </p>
                </template>
            </MkHero>

            <MkBand id="agents">
                <h2 class="mk-h2">Pick your agent</h2>
                <p class="mk-lede">
                    Each guide carries only what is true of that host: the skills directory it
                    actually reads, whether its hook contract has been verified against the CLI, and
                    its own MCP configuration language. The support columns are generated from
                    <code>vulnesis agent hosts</code>, the table the installer acts on.
                </p>

                <div class="agents-grid">
                    <RouterLink
                        v-for="agent in CODING_AGENTS"
                        :key="agent.slug"
                        :to="`/agents/${agent.slug}`"
                        class="mk-card agent-tile"
                    >
                        <span class="mk-card__title agent-tile__name">{{ agent.name }}</span>
                        <span class="mk-card__desc agent-tile__tag">{{ agent.tagline }}</span>
                        <span class="agent-tile__chips">
                            <span
                                v-for="s in agent.surfaces"
                                :key="s"
                                class="agent-tile__chip"
                                :class="`is-${s}`"
                            >{{ s }}</span>
                        </span>
                    </RouterLink>
                </div>

                <p class="mk-lede agents-grid__foot">
                    Around {{ AGENT_REACH.skillsCompatible }} agents read the Agent Skills open
                    standard, so the skills work in far more than the
                    {{ AGENT_REACH.documented }} documented here. Install those with
                    <code>gh skill install</code> or <code>npx skills add</code>; the
                    <RouterLink to="/features/mcp-server">MCP server</RouterLink> reaches any client
                    that speaks the protocol, with no install at all.
                </p>
            </MkBand>

            <MkBand
                id="surfaces"
                tone="sand"
            >
                <h2 class="mk-h2">Three ways in, and what each is for</h2>
                <div class="mk-g3">
                    <div class="mk-card agents-surface">
                        <h3 class="mk-card__title">The guard</h3>
                        <p class="mk-card__desc">
                            A hook that answers when the agent runs an install command or edits a
                            manifest. Reports into the model's context, and refuses only what is
                            never right: a known-malicious package, or a critical advisory being
                            exploited in the wild.
                        </p>
                        <RouterLink to="/agents/claude-code">See it on Claude Code &rarr;</RouterLink>
                    </div>
                    <div class="mk-card agents-surface">
                        <h3 class="mk-card__title">The skills</h3>
                        <p class="mk-card__desc">
                            Procedures the agent loads only when a task calls for them: choosing
                            a dependency, applying a fix, checking whether a CVE reaches your
                            code. Installed at the path each host actually reads.
                        </p>
                        <a :href="MCP_SURFACE.docs" target="_blank" rel="noopener noreferrer">Skill reference &rarr;</a>
                    </div>
                    <div class="mk-card agents-surface">
                        <h3 class="mk-card__title">The MCP server</h3>
                        <p class="mk-card__desc">
                            {{ MCP_SURFACE.tools }} tools and {{ MCP_SURFACE.prompts }} prompts
                            over a database aggregating {{ VDB_SOURCES }} sources. One URL and one header, no
                            install, no local binary. MCP revision {{ MCP_SURFACE.revision }}.
                        </p>
                        <RouterLink to="/features/mcp-server">Explore the MCP server &rarr;</RouterLink>
                    </div>
                </div>
            </MkBand>

            <MkBand id="stages">
                <h2 class="mk-h2">Securing the code is the first stage of four</h2>
                <p class="mk-lede">
                    What your agents carry becomes an inventory, the inventory becomes policy, and
                    the policy becomes the evidence an auditor asks for. None of it is a separate
                    exercise.
                </p>
                <div class="agents-stages">
                    <RouterLink to="/agents" class="agents-stage is-current">
                        <span class="agents-stage__n">Build</span>
                        <span class="agents-stage__t">Agents, guarded at the tool call</span>
                    </RouterLink>
                    <RouterLink to="/features/ai-bom" class="agents-stage">
                        <span class="agents-stage__n">Observe</span>
                        <span class="agents-stage__t">AI-BOM, plus what the gateway saw run</span>
                    </RouterLink>
                    <RouterLink to="/features/ai-firewall" class="agents-stage">
                        <span class="agents-stage__n">Govern</span>
                        <span class="agents-stage__t">Allow and deny tools, MCP servers, skills</span>
                    </RouterLink>
                    <RouterLink to="/features/reports" class="agents-stage">
                        <span class="agents-stage__n">Prove</span>
                        <span class="agents-stage__t">EU AI Act, NIST AI RMF, ISO 42001</span>
                    </RouterLink>
                </div>
                <div class="agents-story__cta">
                    <RouterLink to="/features/ai" class="mk-btn mk-btn--ink">
                        See how the four fit together &rarr;
                    </RouterLink>
                </div>
            </MkBand>
        </div>
    </SeoPageLayout>
</template>

<style scoped lang="scss">
.ag-cmd {
    display: inline-block;
    padding: 0.8rem 1.4rem;
    border: 1px solid var(--vx-hairline-on-dark);
    border-radius: 8px;
    color: var(--vx-mint);
    font-size: 1rem;
}

.ag-note {
    max-width: 32ch;
    color: var(--vx-fg-on-dark-soft);
    font-size: 0.95rem;
    line-height: 1.6;
}

.agents-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
    gap: 16px;
    margin-top: 1.5rem;
}

.agent-tile {
    display: block;
    text-decoration: none;

    &__name {
        display: block;
        margin-bottom: 0.35rem;
    }

    &__tag {
        display: block;
        margin-bottom: 0.7rem;
    }

    &__chip {
        display: inline-block;
        margin-right: 0.3rem;
        padding: 0.15rem 0.5rem;
        border-radius: 999px;
        background: var(--vx-mint-08);
        color: var(--vx-mint-strong);
        font-size: 0.68rem;
        letter-spacing: 0.06em;
        text-transform: uppercase;

        &.is-hooks {
            background: var(--vx-mint-20);
            color: var(--vx-ink);
            font-weight: 700;
        }
    }
}

.agents-grid__foot {
    margin-top: 1.75rem;
}

.agents-surface {
    height: 100%;

    a {
        color: var(--vx-mint-strong);
        font-weight: 600;
        text-decoration: none;
    }
}

.agents-stages {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
    gap: 14px;
    margin: 1.5rem 0 1.75rem;
}

.agents-stage {
    display: block;
    padding: 1rem;
    border: 1px solid var(--vx-ink-08);
    border-radius: 10px;
    text-decoration: none;

    &.is-current {
        border-color: var(--vx-mint-strong);
        background: var(--vx-mint-08);
    }

    &__n {
        display: block;
        margin-bottom: 0.3rem;
        color: var(--vx-mint-strong);
        font-weight: 800;
    }

    &__t {
        display: block;
        color: var(--vx-fg-muted);
        font-size: 0.88rem;
        line-height: 1.5;
    }
}
</style>
