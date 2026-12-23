<script setup lang="ts">
// AI coding agents (#agents) and how to set them up (#mcp-server).
import MkBand from '@/components/marketing/mk-band.vue'
import { MCP_SURFACE, PIX_SURFACE } from '@shared/agent-surface'
import { PLAN_STEPS } from '@shared/ai-features-copy'
import AifFlow, { type FlowStep } from './AifFlow.vue'
import AifLinks from './AifLinks.vue'
import AifMore from './AifMore.vue'
import AifPlanSteps from './AifPlanSteps.vue'
import AifTerminal from './AifTerminal.vue'

const flow: FlowStep[] = [
    { nodes: [{ kicker: 'Your agent', title: 'Runs an install', code: 'npm install <package>' }] },
    {
        grow: 1.5,
        nodes: [{
            kicker: 'Free on every plan',
            title: 'Dependency guard hook',
            verdicts: [
                { mark: '✕', text: 'Known malware', result: 'Blocked', tone: 'bad' },
                { mark: '!', text: 'High severity', result: 'Warned', tone: 'warn' },
                { mark: '✓', text: 'Nothing to report', result: 'Silent', tone: 'ok' },
            ],
        }],
    },
    { nodes: [{ kicker: 'Included in Enterprise', title: 'Package Firewall', body: 'Your organisation\'s policy, at the registry, for people and agents alike.' }] },
    { nodes: [{ kicker: 'Result', title: 'Package installed', end: true }] },
]

const more = [
    { title: `${MCP_SURFACE.tools} MCP tools, ${MCP_SURFACE.prompts} prompts`, body: 'KEV deadlines, exploit intelligence, EPSS, SSVC, ranked fixes and pre-install checks.' },
    { title: `${PIX_SURFACE.skills} skills, ${PIX_SURFACE.agents} subagents, ${PIX_SURFACE.hooks} hooks`, body: 'Open source under Apache-2.0. Subagents come with the Claude Code plugin.' },
    { title: 'Package Firewall on other plans', body: 'pkg.go.dev API and AUR are free on every plan. Other registries are an add-on below Enterprise.' },
]
</script>

<template>
    <MkBand id="agents">
        <div class="agents">
            <div class="aif-head">
                <span class="mk-ey">AI coding agents</span>
                <h2 class="mk-h2">
                    Block malicious packages <em>before your agent installs them</em>
                </h2>
                <p class="mk-lede">
                    Guard hooks check each package in Claude Code and Codex. Other agents check through skills or the MCP server.
                </p>
            </div>
            <AifFlow
                label="How a package install is checked"
                :steps="flow"
            />
            <div
                id="mcp-server"
                class="aif-split"
            >
                <div class="agents__copy">
                    <h3 class="mk-h3">
                        Install the hooks and skills
                    </h3>
                    <p class="mk-body">
                        Two commands after the CLI. To install nothing, connect your agent to the hosted MCP server.
                    </p>
                    <AifLinks
                        :links="[
                            { text: 'Find your agent\'s guide', to: '/agents' },
                            { text: 'MCP server', to: '/features/mcp-server' },
                        ]"
                    />
                </div>
                <AifTerminal
                    class="agents__term"
                    caption="Free, no account needed"
                    :commands="['brew install vulnesis/tap/vulnesis', 'vulnesis agent install', 'vulnesis skills install']"
                />
            </div>
            <AifPlanSteps :steps="PLAN_STEPS.agents" />
            <AifMore
                title="What the agent gets"
                :items="more"
            />
        </div>
    </MkBand>
</template>

<style scoped lang="scss">
@use "@styles/ai-features" as aif;

.agents { @include aif.section; }

.agents__copy {
    display: flex;
    flex: 1 1 380px;
    flex-direction: column;
    gap: 8px;
}

.agents__term { flex: 1 1 480px; }
</style>
