<script setup lang="ts">
// "Meet the agents": every built-in Belai agent, grouped by the problem it solves
// (AGENT_PROBLEMS in @shared/agent-roster). Pick a problem on the rail to see what it
// solves, to what quality, cost and assurance, and the one approach that is new; pick an
// agent to see its face, its report style and what it holds itself to. Avatars come from the
// /belai-builtins route by id; an agent with no drawing, or a drawing that does not load,
// shows the stock Strix in a neutral ring.
import { computed, reactive, ref } from 'vue'
import {
    AGENT_LOOKS,
    AGENT_PROBLEMS,
    AGENT_ROSTER,
    STOCK_STRIX,
    agentAvatarSrc,
    agentRing,
    agentTitle,
    firstAgentOf,
    type AgentProblem,
    type RosterAgent,
} from '@shared/agent-roster'
import { BELAI_BUILTIN_COUNTS } from '@shared/belai-builtins'

const emit = defineEmits<{ interact: [name: string, detail: string] }>()

const picked = ref<string>(AGENT_PROBLEMS[0].id)
const chosen = reactive<Record<string, string>>({})
const broken = reactive<Record<string, boolean>>({})

const problem = computed<AgentProblem>(() => AGENT_PROBLEMS.find(p => p.id === picked.value) ?? AGENT_PROBLEMS[0])
const agentName = computed<string>(() => chosen[problem.value.id] ?? firstAgentOf(problem.value))
const agent = computed<RosterAgent>(() => problem.value.agents.find(x => x.name === agentName.value) ?? problem.value.agents[0])
const look = computed(() => AGENT_LOOKS[agent.value.name])

const src = (name: string): string => (broken[name] ? STOCK_STRIX : agentAvatarSrc(AGENT_LOOKS[name]?.avatarId ?? ``))
const onBroken = (name: string): void => { broken[name] = true }
const countText = (p: AgentProblem): string => `${p.agents.length} ${p.agents.length === 1 ? `agent` : `agents`}`

const pickProblem = (id: string): void => {
    picked.value = id
    emit(`interact`, `agent_problem`, id)
}

const pickAgent = (name: string): void => {
    chosen[problem.value.id] = name
    emit(`interact`, `agent_profile`, name)
}
</script>

<template>
    <div class="sfar">
        <div class="sfar__head">
            <div class="sfar__intro">
                <p class="sfar__ey">
                    {{ AGENT_ROSTER.eyebrow }}
                </p>
                <h2 class="sfar__h2">
                    {{ AGENT_ROSTER.h2.slice(0, -AGENT_ROSTER.em.length) }}<em>{{ AGENT_ROSTER.em }}</em>
                </h2>
                <p class="sfar__lede">
                    {{ AGENT_ROSTER.lede }}
                </p>
            </div>
            <dl
                class="sfar__counts"
                aria-label="Agent counts"
            >
                <div>
                    <dt>built-in agents today</dt>
                    <dd>{{ BELAI_BUILTIN_COUNTS.profiles }}</dd>
                </div>
                <div class="sfar__was">
                    <dt>on {{ AGENT_ROSTER.was.on }}</dt>
                    <dd>{{ AGENT_ROSTER.was.profiles }}</dd>
                </div>
            </dl>
        </div>

        <div class="sfar__layout">
            <div
                class="sfar__rail"
                role="group"
                aria-label="Problems the agents solve"
            >
                <button
                    v-for="p in AGENT_PROBLEMS"
                    :key="p.id"
                    type="button"
                    class="sfar__tab"
                    :aria-pressed="p.id === problem.id"
                    @click="pickProblem(p.id)"
                >
                    <span class="sfar__tab-label">{{ p.label }}</span>
                    <span class="sfar__tab-count">{{ countText(p) }}</span>
                </button>
                <p class="sfar__crews">
                    {{ AGENT_ROSTER.crews }}
                </p>
            </div>

            <div class="sfar__panel">
                <div
                    class="sfar__problem"
                    aria-live="polite"
                >
                    <p class="sfar__label">
                        {{ problem.label }}
                    </p>
                    <h3 class="sfar__h3">
                        {{ problem.problem }}
                    </h3>
                    <dl class="sfar__outcomes">
                        <div>
                            <dt>Quality</dt>
                            <dd>{{ problem.quality }}</dd>
                        </div>
                        <div>
                            <dt>Cost</dt>
                            <dd>{{ problem.cost }}</dd>
                        </div>
                        <div>
                            <dt>Assurance</dt>
                            <dd>{{ problem.assurance }}</dd>
                        </div>
                    </dl>
                    <p class="sfar__novel">
                        <span class="sfar__novel-lead">How it differs.</span> {{ problem.novel }}
                    </p>
                </div>

                <div
                    class="sfar__profile"
                    aria-live="polite"
                >
                    <span
                        class="sfar__face sfar__face--big"
                        :style="{ borderColor: agentRing(agent.name) }"
                    >
                        <img
                            :src="src(agent.name)"
                            :alt="`${agentTitle(agent.name)}, the ${agent.name} agent`"
                            width="104"
                            height="104"
                            loading="lazy"
                            @error="onBroken(agent.name)"
                        >
                    </span>
                    <div class="sfar__who">
                        <p class="sfar__name">
                            {{ agentTitle(agent.name) }}
                        </p>
                        <p
                            v-if="look?.persona"
                            class="sfar__id"
                        >
                            {{ agent.name }}
                        </p>
                        <p class="sfar__does">
                            {{ agent.does }}
                        </p>
                        <div
                            v-if="look?.reports"
                            class="sfar__style"
                        >
                            <div>
                                <p class="sfar__label sfar__label--light">
                                    Reports like this
                                </p>
                                <p class="sfar__reports">
                                    {{ look.reports }}
                                </p>
                            </div>
                            <div>
                                <p class="sfar__label sfar__label--light">
                                    Holds itself to
                                </p>
                                <ul class="sfar__focus">
                                    <li
                                        v-for="f in look.focus"
                                        :key="f"
                                    >
                                        {{ f }}
                                    </li>
                                </ul>
                            </div>
                        </div>
                    </div>
                </div>

                <div
                    class="sfar__roster"
                    role="group"
                    :aria-label="`Agents for ${problem.label.toLowerCase()}`"
                >
                    <button
                        v-for="x in problem.agents"
                        :key="x.name"
                        type="button"
                        class="sfar__agent"
                        :aria-pressed="x.name === agent.name"
                        @click="pickAgent(x.name)"
                    >
                        <span
                            class="sfar__face"
                            :style="{ borderColor: agentRing(x.name) }"
                        >
                            <img
                                :src="src(x.name)"
                                alt=""
                                width="48"
                                height="48"
                                loading="lazy"
                                @error="onBroken(x.name)"
                            >
                        </span>
                        <span class="sfar__agent-text">
                            <span class="sfar__agent-name">{{ agentTitle(x.name) }}</span>
                            <span class="sfar__agent-id">{{ AGENT_LOOKS[x.name]?.persona ? x.name : `Built-in agent` }}</span>
                            <span class="sfar__agent-does">{{ x.does }}</span>
                        </span>
                    </button>
                </div>
            </div>
        </div>
    </div>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;

.sfar__head {
    display: flex;
    flex-wrap: wrap;
    gap: 40px;
    align-items: flex-end;
    justify-content: space-between;
    margin-bottom: 48px;
}

.sfar__intro { flex: 1 1 640px; min-width: 0; }

.sfar__ey {
    margin: 0 0 16px;
    font-family: mk.$mono;
    font-size: 12px;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: mk.$mint-on-light;
}

.sfar__h2 {
    margin: 0 0 20px;
    max-width: 20ch;
    font-family: mk.$display;
    font-weight: 400;
    font-size: clamp(2.4rem, 4vw, 3.25rem);
    line-height: 1.04;
    color: var(--vx-ink);

    em { font-style: italic; color: mk.$mint-on-light; }
}

.sfar__lede {
    margin: 0;
    max-width: 64ch;
    font-size: 18px;
    line-height: 1.65;
    color: var(--vx-fg-muted);
}

.sfar__counts {
    display: flex;
    gap: 32px;
    margin: 0;

    div { display: flex; flex-direction: column-reverse; }

    dd {
        margin: 0;
        font-family: mk.$display;
        font-size: 64px;
        line-height: 1;
        color: var(--vx-ink);
    }

    dt { margin-top: 4px; font-size: 13px; color: var(--vx-fg-muted); }
}

.sfar__was dd { color: var(--vx-fg-muted); }

.sfar__layout {
    display: flex;
    flex-wrap: wrap;
    gap: 32px;
    align-items: flex-start;
}

.sfar__rail {
    flex: 1 1 260px;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 8px;
}

.sfar__tab {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    width: 100%;
    min-height: 44px;
    padding: 12px 16px;
    font: inherit;
    text-align: left;
    color: var(--vx-ink);
    background: var(--vx-white);
    border: 1px solid mk.$hair;
    border-radius: 10px;
    cursor: pointer;

    &:hover { border-color: mk.ink(40%); }
    &:focus-visible { outline: 2px solid var(--vx-mint-strong); outline-offset: 3px; }

    &[aria-pressed='true'] {
        color: var(--vx-bone);
        background: var(--vx-ink);
        border-color: var(--vx-ink);

        .sfar__tab-count { color: var(--vx-mint); }
    }
}

.sfar__tab-label { font-size: 15px; font-weight: 500; }

.sfar__tab-count {
    font-family: mk.$mono;
    font-size: 12px;
    color: var(--vx-fg-muted);
}

.sfar__crews {
    margin: 12px 0 0;
    font-size: 13px;
    line-height: 1.55;
    color: var(--vx-fg-muted);
}

.sfar__panel { flex: 999 1 600px; min-width: 0; }

.sfar__problem {
    padding: 36px;
    border-radius: 20px;
    color: var(--vx-bone);
    background: var(--vx-ink);

    @media (max-width: mk.$bp-sm) { padding: 24px; }
}

.sfar__label {
    margin: 0 0 12px;
    font-family: mk.$mono;
    font-size: 11px;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: var(--vx-mint);

    &--light { margin-bottom: 6px; color: mk.$mint-on-light; }
}

.sfar__h3 {
    margin: 0 0 28px;
    max-width: 26ch;
    font-family: mk.$display;
    font-weight: 400;
    font-size: clamp(1.9rem, 3vw, 2.4rem);
    line-height: 1.08;
    color: var(--vx-white);
}

.sfar__outcomes {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 16px;
    margin: 0;

    @media (max-width: mk.$bp-md) { grid-template-columns: minmax(0, 1fr); }

    div { padding-top: 14px; border-top: 1px solid var(--vx-mint-40); }

    dt {
        margin-bottom: 8px;
        font-family: mk.$mono;
        font-size: 11px;
        letter-spacing: 0.12em;
        text-transform: uppercase;
        color: mk.$on-dark-faint;
    }

    dd { margin: 0; font-size: 15px; line-height: 1.55; color: var(--vx-bone); }
}

.sfar__novel {
    margin: 28px 0 0;
    padding: 16px 18px;
    border-radius: 12px;
    font-size: 14px;
    line-height: 1.6;
    color: mk.$on-dark-body;
    background: var(--vx-ink-2);
    border: 1px solid var(--vx-hairline-on-dark);
}

.sfar__novel-lead { font-weight: 600; color: var(--vx-cyan); }

.sfar__profile {
    display: flex;
    flex-wrap: wrap;
    gap: 28px;
    align-items: flex-start;
    margin-top: 16px;
    padding: 28px;
    border-radius: 16px;
    background: var(--vx-white);
    border: 1px solid mk.$hair;
}

.sfar__face {
    flex-shrink: 0;
    box-sizing: border-box;
    width: 48px;
    height: 48px;
    padding: 2px;
    overflow: hidden;
    border: 3px solid;
    border-radius: 50%;
    background: var(--vx-ink-05);

    img { display: block; width: 100%; height: 100%; object-fit: contain; }

    &--big { width: 104px; height: 104px; border-width: 5px; }
}

.sfar__who { flex: 1 1 380px; min-width: 0; }

.sfar__name {
    margin: 0 0 2px;
    font-family: mk.$display;
    font-size: 32px;
    line-height: 1.1;
    color: var(--vx-ink);
}

.sfar__id {
    margin: 0 0 12px;
    font-family: mk.$mono;
    font-size: 13px;
    color: var(--vx-fg-muted);
}

.sfar__does { margin: 0; font-size: 15px; line-height: 1.6; color: var(--vx-fg-muted); }

.sfar__style {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 24px;
    margin-top: 20px;

    @media (max-width: mk.$bp-md) { grid-template-columns: minmax(0, 1fr); }
}

.sfar__reports { margin: 0; font-size: 14px; line-height: 1.6; color: var(--vx-ink); }

.sfar__focus {
    display: flex;
    flex-direction: column;
    gap: 6px;
    margin: 0;
    padding: 0;
    list-style: none;

    li {
        padding: 6px 10px;
        font-size: 14px;
        line-height: 1.45;
        border-radius: 8px;
        background: var(--vx-cream);
        border: 1px solid mk.$hair-soft;
    }
}

.sfar__roster {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 10px;
    margin-top: 12px;

    @media (max-width: mk.$bp-md) { grid-template-columns: minmax(0, 1fr); }
}

.sfar__agent {
    display: flex;
    gap: 14px;
    align-items: flex-start;
    width: 100%;
    padding: 14px 16px;
    font: inherit;
    text-align: left;
    background: var(--vx-white);
    border: 1px solid mk.$hair;
    border-radius: 12px;
    cursor: pointer;

    &:hover { border-color: mk.ink(40%); }
    &:focus-visible { outline: 2px solid var(--vx-mint-strong); outline-offset: 3px; }
    &[aria-pressed='true'] { border-color: var(--vx-ink); box-shadow: 0 0 0 1px var(--vx-ink); }
}

.sfar__agent-text {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
}

.sfar__agent-name { font-size: 14px; font-weight: 600; color: var(--vx-ink); }
.sfar__agent-id { font-family: mk.$mono; font-size: 12px; color: var(--vx-fg-muted); overflow-wrap: anywhere; }
.sfar__agent-does { font-size: 13px; line-height: 1.45; color: var(--vx-fg-muted); }
</style>
