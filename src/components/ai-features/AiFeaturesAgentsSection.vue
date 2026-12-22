<script setup lang="ts">
// AI coding agents (#agents): the MCP server, the skills plugin, the one-command
// installer and a guide per agent. Counts come from @shared/agent-surface and the
// agent list from @shared/coding-agents, so this section cannot drift from the
// MCP page, the plugin docs or /agents.
import { MCP_SURFACE, PIX_SURFACE } from '@shared/agent-surface'
import { CODING_AGENTS } from '@shared/coding-agents'

const agents = CODING_AGENTS.map(a => ({ name: a.name, to: `/agents/${a.slug}` }))
</script>

<template>
    <section
        id="agents"
        class="agents mk-section mk-section--short-top"
        data-band="cream"
    >
        <div class="fr-wrap">
            <p class="fr-ey fr-ey--teal">
                AI coding agents
            </p>
            <h2 class="fr-h2 agents__title">
                Your agent installs the dependency. Something should check it first.
            </h2>
            <p class="fr-mut agents__lede">
                <RouterLink to="/agents">
                    A guide per agent
                </RouterLink>, because the path each one reads is different. An agent only knows what its tools tell it. Vulnesis answers at the moment it adds a package, in the agent's own context, and stays silent when your policy is already satisfied. Reach it through the <RouterLink to="/features/mcp-server">
                    MCP server
                </RouterLink> with no install, or wire hooks and skills locally with one command.
            </p>
            <div
                id="mcp-server"
                class="fr-split fr-split--stretch agents__row"
            >
                <div class="fr-card agents__card">
                    <div class="fr-big">
                        {{ MCP_SURFACE.tools }}
                    </div>
                    <h3 class="agents__card-title">
                        MCP tools and {{ MCP_SURFACE.prompts }} workflow prompts
                    </h3>
                    <p class="fr-mut agents__card-body">
                        KEV deadlines, exploit intelligence, EPSS and SSVC, ranked remediation and pre-install risk checks, answered from live data. One URL, one header, in twelve MCP clients.
                    </p>
                    <RouterLink
                        to="/features/mcp-server"
                        class="agents__card-link"
                    >
                        MCP server
                    </RouterLink>
                </div>
                <div class="fr-card agents__card">
                    <div class="fr-big">
                        {{ PIX_SURFACE.skills }}
                    </div>
                    <h3 class="agents__card-title">
                        Skills, {{ PIX_SURFACE.agents }} subagents and {{ PIX_SURFACE.hooks }} guard hooks
                    </h3>
                    <p class="fr-mut agents__card-body">
                        Typosquat checks, safe fixes, VEX publishing, PR security review and a dependency guard at the tool call. Apache-2.0.
                    </p>
                    <a
                        :href="PIX_SURFACE.docs"
                        target="_blank"
                        rel="noopener noreferrer"
                        class="agents__card-link"
                    >Skill docs</a>
                </div>
                <div class="agents__install">
                    <div class="fr-term">
                        $ vulnesis agent install
                        <div class="fr-mutd agents__install-note">
                            Detects the agents you have, wires each one.
                        </div>
                    </div>
                    <p class="fr-mutd agents__install-tier">
                        Free on every plan. AI analysis on the MCP server unlocks on Pro.
                    </p>
                </div>
            </div>
            <ul class="fr-g5 agents__list">
                <li
                    v-for="a in agents"
                    :key="a.to"
                >
                    <RouterLink
                        :to="a.to"
                        class="fr-card agents__agent"
                    >
                        {{ a.name }}
                    </RouterLink>
                </li>
            </ul>
        </div>
    </section>
</template>

<style scoped lang="scss">
@use "@styles/feature-redesign" as fr;
@use "@styles/marketing" as mk;

@include mk.section;

.agents {
    @include fr.type;
    @include fr.layout;
    @include fr.parts;
}

.agents__title { max-width: 900px; }

.agents__lede {
    font-size: 17px;
    line-height: 1.65;
    margin: 16px 0 0;
    max-width: 860px;
}

.agents__row { margin-top: 32px; }

.agents__card,
.agents__install { flex: 1 1 0; }

.agents__card-title {
    font-family: fr.$sans;
    font-size: 16px;
    font-weight: 600;
    margin: 6px 0 0;
}

.agents__card-body {
    font-size: 14px;
    line-height: 1.55;
    margin: 6px 0 0;
}

.agents__card-link {
    display: inline-block;
    margin-top: 12px;
    font-weight: 600;
}

.agents__install {
    background: var(--vx-ink);
    border-radius: 16px;
    padding: 24px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    gap: 14px;
}

.agents__install-note {
    font-size: 12px;
    margin-top: 6px;
}

.agents__install-tier {
    font-size: 13px;
    margin: 0;
}

.agents .agents__list {
    margin: 20px 0 0;
    padding: 0;
    list-style: none;
}

.agents .agents__agent {
    padding: 14px;
    font-weight: 600;
    font-size: 14px;
}
</style>
