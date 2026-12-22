<script setup lang="ts">
// One page per coding agent, rendered from src/shared/coding-agents.ts.
//
// Everything on the page is true of *this* agent: the directory it actually
// reads, the hook contract it actually accepts, the configuration language it
// actually uses. The support row mirrors `vulnesis agent hosts`, which is what
// the installer acts on, so a page cannot advertise a surface the installer
// does not wire.
import { computed, onMounted } from 'vue'

import TerminalReplay from '@/components/common/TerminalReplay.vue'
import SeoPageLayout from '@/components/SeoPageLayout.vue'
import MkBand from '@/components/marketing/mk-band.vue'
import MkHero from '@/components/marketing/mk-hero.vue'
import { useGA4 } from '@shared/ga4-client'
import { CLI_AGENT_SURFACE, MCP_SURFACE, PIX_SURFACE } from '@shared/agent-surface'
import { relatedCodingAgents, type CodingAgentMeta } from '@shared/coding-agents'
import { useRevealOnScroll } from '@/composables/useRevealOnScroll'

const props = defineProps<{ agent: CodingAgentMeta }>()

const ga4 = useGA4()

useRevealOnScroll()

onMounted(() => {
    ga4.trackPageView(`/agents/${props.agent.slug}`)
})

const related = computed(() => relatedCodingAgents(props.agent.slug))

const surfaceRows = computed(() => [
    {
        key: 'skills',
        label: 'Agent Skills',
        on: props.agent.surfaces.includes('skills'),
        detail: props.agent.skillsDir,
        blurb: 'Procedures the agent loads on demand, at the path this host reads.',
    },
    {
        key: 'hooks',
        label: 'Dependency guard',
        on: props.agent.surfaces.includes('hooks'),
        detail: props.agent.hookConfig ?? 'hook contract not yet verified',
        blurb: props.agent.surfaces.includes('hooks')
            ? 'Answers at the moment the agent adds a package, in the agent’s own context.'
            : 'This host documents a hook system the CLI has not been run against yet, so it is not claimed.',
    },
    {
        key: 'mcp',
        label: 'MCP server',
        on: props.agent.surfaces.includes('mcp'),
        detail: MCP_SURFACE.endpoint,
        blurb: `${MCP_SURFACE.tools} tools and ${MCP_SURFACE.prompts} prompts. One URL, one header, no install.`,
    },
])

function cta(location: string, text: string) {
    ga4.trackEvent('cta_click', { button_location: location, button_text: text, page: `/agents/${props.agent.slug}` })
}
</script>

<template>
    <SeoPageLayout
        :title="`${agent.name} security integration`"
        :description="agent.description"
        :keywords="agent.keywords"
    >
        <div class="agent-page">
            <MkHero eyebrow="AI coding agents">
                <template #title>
                    {{ agent.name }}, told what it is about to install
                </template>
                <template #lede>
                    <p class="agent-hero__sub">
                        {{ agent.tagline }}
                    </p>
                    <p class="mk-hero__lede">
                        {{ agent.description }}
                    </p>
                    <div class="hero-cmd agent-hero__cmd">
                        <code>{{ agent.installCommand }}</code>
                    </div>
                    <p class="agent-hero__note">
                        Requires the Vulnesis CLI {{ CLI_AGENT_SURFACE.minVersion }} or later.
                        Works signed out on the <RouterLink to="/features/community" class="agent-hero__link">Community tier</RouterLink>.
                    </p>
                </template>
                <template #actions>
                    <RouterLink
                        to="/features/mcp-server"
                        class="mk-hero-btn mk-hero-btn--sand"
                        @click="cta('hero', 'Explore the MCP server')"
                    >
                        Explore the MCP server &rarr;
                    </RouterLink>
                    <RouterLink
                        to="/features/ai"
                        class="mk-hero-btn mk-hero-btn--mint"
                        @click="cta('hero', 'The whole AI story')"
                    >
                        Build, observe, govern, prove
                    </RouterLink>
                </template>
                <template
                    v-if="agent.replay"
                    #visual
                >
                    <TerminalReplay
                        :lines="agent.replay.lines"
                        :title="agent.replay.scenario"
                    />
                    <p class="agent-hero__caption">
                        {{ agent.replay.caption }}
                    </p>
                </template>
            </MkHero>

            <!-- What gets wired -->
            <MkBand tone="sand">
                <h2 class="section-headline reveal-on-scroll">
                    What one command wires
                </h2>
                <p class="section-sub agent-lead reveal-on-scroll">
                    Generated from <code>vulnesis agent hosts</code>, the same table the installer
                    acts on. A surface is listed here only when the CLI can actually configure it
                    for {{ agent.name }}.
                </p>

                <div class="mk-g3">
                    <div
                        v-for="row in surfaceRows"
                        :key="row.key"
                        class="agent-card reveal-on-scroll"
                        :class="{ 'is-off': !row.on }"
                    >
                        <div class="agent-card__head">
                            <span class="agent-card__state">{{ row.on ? '✓' : '✕' }}</span>
                            <h3>{{ row.label }}</h3>
                        </div>
                        <p class="agent-card__blurb">
                            {{ row.blurb }}
                        </p>
                        <code class="agent-card__detail">{{ row.detail }}</code>
                    </div>
                </div>

                <div
                    v-if="agent.notes?.length"
                    class="agent-notes reveal-on-scroll"
                >
                    <h3>True of {{ agent.name }} specifically</h3>
                    <ul>
                        <li
                            v-for="(note, i) in agent.notes"
                            :key="i"
                        >
                            {{ note }}
                        </li>
                    </ul>
                </div>
            </MkBand>

            <!-- Where skills live -->
            <MkBand>
                <h2 class="section-headline reveal-on-scroll">
                    Where {{ agent.name }} reads skills
                </h2>
                <p class="section-sub agent-lead reveal-on-scroll">
                    Agent Skills is an open standard, but hosts disagree about the directory. The
                    installer writes the one {{ agent.name }} actually opens, which is the detail a
                    single install page for every agent gets wrong.
                </p>
                <div class="agent-paths__grid reveal-on-scroll">
                    <div>
                        <span class="agent-paths__label">You, everywhere</span>
                        <code>{{ agent.skillsDir }}</code>
                    </div>
                    <div>
                        <span class="agent-paths__label">This repository</span>
                        <code>{{ agent.projectSkillsDir }}</code>
                    </div>
                </div>
                <p class="section-sub agent-lead reveal-on-scroll">
                    {{ PIX_SURFACE.skills }} skills, {{ PIX_SURFACE.hooks }} hooks and
                    {{ PIX_SURFACE.agents }} multi-step agents ship in the plugin. Full reference in
                    the <a
                        :href="PIX_SURFACE.docs"
                        class="sf-inline-link"
                        target="_blank"
                        rel="noopener noreferrer"
                    >agent documentation</a>.
                </p>
            </MkBand>

            <!-- MCP config -->
            <MkBand flush>
                <h2 class="section-headline reveal-on-scroll">
                    {{ agent.mcpConfigTitle }}
                </h2>
                <p class="section-sub agent-lead reveal-on-scroll">
                    MCP revision {{ MCP_SURFACE.revision }}. No install and no local binary:
                    {{ MCP_SURFACE.tools }} tools and {{ MCP_SURFACE.prompts }} prompts over live
                    data, so the agent answers from the database rather than from what the model
                    remembers.
                </p>
                <div class="sf-terminal reveal-on-scroll">
                    <div class="sf-terminal__bar">
                        <span class="dot" /><span class="dot" /><span class="dot" />
                        <span class="agent-mcp__lang">{{ agent.mcpConfigLanguage }}</span>
                    </div>
                    <pre class="sf-terminal__body"><code>{{ agent.mcpConfigSnippet }}</code></pre>
                </div>
            </MkBand>

            <!-- Where this sits in the wider story -->
            <MkBand>
                <h2 class="section-headline reveal-on-scroll">
                    This is one stage of four
                </h2>
                <p class="section-sub agent-lead reveal-on-scroll">
                    Securing what {{ agent.name }} writes is the first stage. The evidence an
                    auditor asks for is a by-product of the other three, produced by developers
                    doing their normal work.
                </p>
                <div class="mk-g4 reveal-on-scroll">
                    <RouterLink
                        to="/features/ai"
                        class="agent-stage is-current"
                    >
                        <span class="agent-stage__n">Build</span>
                        <span class="agent-stage__t">Agents, guarded at the tool call</span>
                    </RouterLink>
                    <RouterLink
                        to="/features/ai-bom"
                        class="agent-stage"
                    >
                        <span class="agent-stage__n">Observe</span>
                        <span class="agent-stage__t">AI-BOM finds what the repo declares</span>
                    </RouterLink>
                    <RouterLink
                        to="/features/ai-firewall"
                        class="agent-stage"
                    >
                        <span class="agent-stage__n">Govern</span>
                        <span class="agent-stage__t">Allow and deny tools, MCP servers, skills</span>
                    </RouterLink>
                    <RouterLink
                        to="/features/reports"
                        class="agent-stage"
                    >
                        <span class="agent-stage__n">Prove</span>
                        <span class="agent-stage__t">EU AI Act, NIST AI RMF, ISO 42001</span>
                    </RouterLink>
                </div>
            </MkBand>

            <!-- Related agents -->
            <MkBand flush>
                <h2 class="section-headline reveal-on-scroll">
                    Other agents
                </h2>
                <div class="agent-related__grid reveal-on-scroll">
                    <RouterLink
                        v-for="other in related"
                        :key="other.slug"
                        :to="`/agents/${other.slug}`"
                        class="agent-related__card"
                    >
                        <span class="agent-related__name">{{ other.name }}</span>
                        <span class="agent-related__tag">{{ other.tagline }}</span>
                        <span class="agent-related__chips">
                            <span
                                v-for="s in other.surfaces"
                                :key="s"
                                class="agent-chip"
                            >{{ s }}</span>
                        </span>
                    </RouterLink>
                </div>
            </MkBand>
        </div>
    </SeoPageLayout>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;
@use "@styles/scanner-feature" as sf;

.agent-page {
    @include sf.scanner-feature-page;

    .agent-lead { margin-bottom: 32px; }
}

.agent-hero__sub {
    margin: 0 0 12px;
    font-size: 18px;
    font-weight: 600;
    color: var(--vx-mint);
}

.agent-hero__cmd {
    display: block;
    margin-bottom: 10px;
}

.agent-hero__note {
    margin: 0 0 32px;
    font-size: 14px;
    color: mk.$on-dark-faint;
}

.agent-hero__link {
    color: var(--vx-mint);

    &:hover { color: var(--vx-cream); }
}

.agent-hero__caption {
    margin: 14px 0 0;
    font-size: 14px;
    line-height: 1.6;
    color: mk.$on-dark-faint;
}

.agent-card {
    height: 100%;
    background: var(--vx-white);
    border: 1px solid mk.$hair-soft;
    border-radius: 14px;
    padding: 22px;

    &.is-off { opacity: 0.68; }

    &__head {
        display: flex;
        align-items: center;
        gap: 10px;
        margin-bottom: 10px;

        h3 {
            font-size: 17px;
            font-weight: 600;
            margin: 0;
            color: var(--vx-ink);
        }
    }

    &__state {
        color: mk.$mint-on-light;
        font-weight: 600;
    }

    &__blurb {
        font-size: 15px;
        line-height: 1.6;
        color: var(--vx-fg-muted);
        margin-bottom: 12px;
    }

    &__detail {
        display: block;
        font-family: mk.$mono;
        font-size: 13px;
        background: var(--vx-ink-05);
        border-radius: 6px;
        padding: 6px 10px;
        color: var(--vx-ink);
        overflow-x: auto;
    }
}

.agent-notes {
    margin-top: 40px;
    max-width: 900px;

    h3 {
        font-family: mk.$display;
        font-weight: 400;
        font-size: 34px;
        line-height: 1.1;
        margin: 0 0 12px;
        color: var(--vx-ink);
    }

    li {
        font-size: 15px;
        line-height: 1.6;
        color: var(--vx-fg-muted);
        margin-bottom: 6px;
    }
}

.agent-paths__grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
    gap: 20px;
    margin-bottom: 32px;

    code {
        display: block;
        font-family: mk.$mono;
        background: var(--vx-ink-3);
        color: var(--vx-mint);
        border-radius: 10px;
        padding: 12px 16px;
        font-size: 14px;
    }
}

.agent-paths__label {
    display: block;
    font-family: mk.$mono;
    font-size: 12px;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: mk.$mint-on-light;
    margin-bottom: 8px;
}

.agent-mcp__lang {
    margin-left: 12px;
    font-family: mk.$mono;
    font-size: 11px;
    color: mk.$on-dark-faint;
}

.agent-stage {
    display: block;
    padding: 22px;
    border-radius: 14px;
    border: 1px solid mk.$hair-soft;
    text-decoration: none;
    background: var(--vx-white);
    transition: transform 0.2s ease, box-shadow 0.2s ease;

    &:hover { transform: translateY(-2px); box-shadow: var(--shadow-pop); }

    &.is-current {
        border-color: var(--vx-ink);
        background: var(--vx-ink);

        .agent-stage__n { color: var(--vx-mint); }
        .agent-stage__t { color: mk.$on-dark-body; }
    }

    &__n {
        display: block;
        font-family: mk.$display;
        font-weight: 400;
        font-size: 30px;
        line-height: 1.1;
        color: var(--vx-ink);
        margin-bottom: 6px;
    }

    &__t {
        display: block;
        font-size: 14px;
        line-height: 1.55;
        color: var(--vx-fg-muted);
    }

    @media (prefers-reduced-motion: reduce) {
        transition: none;

        &:hover { transform: none; }
    }
}

.agent-related__grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
    gap: 20px;
    margin-top: 40px;
}

.agent-related__card {
    display: block;
    padding: 22px;
    border: 1px solid mk.$hair-soft;
    border-radius: 14px;
    text-decoration: none;
    background: var(--vx-white);
    transition: transform 0.2s ease, box-shadow 0.2s ease;

    &:hover { transform: translateY(-2px); box-shadow: var(--shadow-pop); }

    @media (prefers-reduced-motion: reduce) {
        transition: none;

        &:hover { transform: none; }
    }
}

.agent-related__name {
    display: block;
    font-size: 17px;
    font-weight: 600;
    color: var(--vx-ink);
    margin-bottom: 6px;
}

.agent-related__tag {
    display: block;
    font-size: 14px;
    line-height: 1.5;
    color: var(--vx-fg-muted);
    margin-bottom: 12px;
}

.agent-chip {
    display: inline-block;
    font-family: mk.$mono;
    font-size: 11px;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    background: mk.ink(6%);
    color: var(--vx-ink);
    border-radius: 999px;
    padding: 3px 9px;
    margin-right: 6px;
}
</style>
