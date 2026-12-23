<script setup lang="ts">
// The Software Factory (#triage), running it by phone (#pix-call) and on a
// hosted machine (#pix-sandbox). Older links use these anchors.
import MkBand from '@/components/marketing/mk-band.vue'
import { PLAN_STEPS } from '@shared/ai-features-copy'
import AifFlow, { type FlowStep } from './AifFlow.vue'
import AifLinks from './AifLinks.vue'
import AifMore from './AifMore.vue'
import AifPlanSteps from './AifPlanSteps.vue'

const flow: FlowStep[] = [
    { nodes: [{ kicker: 'Starts with', title: 'A finding', body: 'From a scan, a label, a failed check or a schedule.' }] },
    { nodes: [{ kicker: 'Agent', title: 'Patches', body: 'On a branch of its own.' }] },
    { nodes: [{ kicker: 'Another agent', title: 'Verifies', body: 'It did not write the patch.' }] },
    { nodes: [{ kicker: 'Plain rules', title: 'Quality gate', body: 'No model has a say here.' }] },
    { nodes: [{ kicker: 'Ready', title: 'Draft pull request', body: 'With the evidence attached.' }] },
    { nodes: [{ kicker: 'You', title: 'Review and merge', body: 'The factory never merges.', end: true }] },
]

const call = [
    { from: 'you', text: 'Start the security crew on payments.' },
    { from: 'strix', text: 'One session, security crew, on payments. Shall I start it?' },
    { from: 'you', text: 'Yes.' },
]

const checkpoints = [
    { when: 'Reads untrusted text', by: 'Belai\'s classifier' },
    { when: 'Calls a model', by: 'AI Firewall' },
    { when: 'Installs a package', by: 'Package Firewall, if you have it' },
    { when: 'Reaches the internet', by: 'Egress rules and a log' },
]

const more = [
    { title: 'Observe', body: 'It watches and reports. Nothing changes.' },
    { title: 'Suggest', body: 'It proposes a fix and waits.' },
    { title: 'Draft pull request', body: 'The default. It writes the fix and you review it.' },
    { title: 'Approve when ready', body: 'It marks good work ready. A person still merges.' },
]
</script>

<template>
    <MkBand id="triage">
        <div class="factory">
            <div class="aif-head">
                <span class="mk-ey">Software Factory</span>
                <h2 class="mk-h2">
                    Turn security findings into <em>pull requests ready for review</em>
                </h2>
                <p class="mk-lede">
                    Built-in agents write the patch, verify it and open a draft pull request. A person reviews and merges.
                </p>
            </div>
            <AifFlow
                label="How a finding becomes a merged fix"
                :steps="flow"
            >
                <div class="factory__loop">
                    <span class="factory__back">
                        <svg
                            aria-hidden="true"
                            width="18"
                            height="14"
                            viewBox="0 0 18 14"
                            fill="none"
                            stroke="currentColor"
                            stroke-width="2"
                        ><path d="M17 7H2M7 2L2 7l5 5" /></svg>
                        If a check fails, back to the crew
                    </span>
                </div>
            </AifFlow>
            <div class="factory__pair">
                <div
                    id="pix-call"
                    class="factory__card"
                >
                    <h3 class="mk-h3 mk-h3--card">
                        Run the factory by phone with Strix
                    </h3>
                    <ol
                        class="chat"
                        aria-label="Example call with Strix"
                    >
                        <li
                            v-for="c in call"
                            :key="c.text"
                            class="chat__line"
                            :class="`chat__line--${c.from}`"
                        >
                            {{ c.text }}
                        </li>
                    </ol>
                    <p class="mk-body">
                        Strix reads the plan back and acts only on a plain yes.
                    </p>
                    <AifLinks :links="[{ text: 'How calls work', to: '/features/software-factory#call' }]" />
                </div>
                <div
                    id="pix-sandbox"
                    class="factory__card"
                >
                    <h3 class="mk-h3 mk-h3--card">
                        Run it on a hosted Keleustes Sandbox
                    </h3>
                    <dl class="checkpoints">
                        <div
                            v-for="c in checkpoints"
                            :key="c.when"
                        >
                            <dt>{{ c.when }}</dt>
                            <dd>{{ c.by }}</dd>
                        </div>
                    </dl>
                    <p class="mk-body">
                        A hosted machine with a checkpoint on each kind of traffic. Add one on any plan.
                    </p>
                    <AifLinks :links="[{ text: 'Keleustes Sandbox', to: '/features/keleustes-sandbox' }]" />
                </div>
            </div>
            <AifPlanSteps :steps="PLAN_STEPS.factory" />
            <AifLinks
                :links="[
                    { text: 'See the Software Factory', to: '/features/software-factory' },
                    { text: 'Meet the crews', to: '/features/software-factory#crews' },
                ]"
            />
            <AifMore
                title="Autonomy levels"
                :items="more"
            />
        </div>
    </MkBand>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;
@use "@styles/ai-features" as aif;

.factory { @include aif.section; }

.factory__loop {
    display: grid;
    grid-template-columns: repeat(6, minmax(0, 1fr));
    gap: 12px;

    @media (max-width: mk.$bp-md) { display: block; }
}

.factory__back {
    display: flex;
    grid-column: 2 / 5;
    align-items: center;
    justify-content: center;
    gap: 10px;
    min-height: 36px;
    padding: 0 12px;
    border: 1px dashed color-mix(in srgb, var(--vx-sand-amber) 60%, transparent);
    border-radius: var(--radius-pill);
    font-size: 14px;
    color: var(--vx-sand-amber);
}

.factory__pair {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(480px, 100%), 1fr));
    gap: 24px;
}

.factory__card {
    display: flex;
    flex-direction: column;
    gap: 16px;
    box-sizing: border-box;
    min-width: 0;
    padding: 28px;
    border: 1px solid mk.$hair-soft;
    border-radius: 16px;
    background: var(--vx-white);

    .mk-body { font-size: 15px; }

    @media (max-width: mk.$bp-sm) { padding: 20px; }
}

.chat {
    display: flex;
    flex-direction: column;
    gap: 8px;
    margin: 0;
    padding: 0;
    list-style: none;
    font-size: 15px;
    line-height: 1.45;
}

.chat__line {
    max-width: 80%;
    padding: 11px 15px;
    border-radius: 14px;

    &--you {
        align-self: flex-end;
        background: var(--vx-ink);
        color: var(--vx-cream);
    }

    &--strix {
        align-self: flex-start;
        background: mk.ink(9%);
        color: var(--vx-ink);
    }
}

.checkpoints {
    margin: 0;
    font-size: 15px;

    div {
        display: flex;
        flex-wrap: wrap;
        justify-content: space-between;
        gap: 2px 16px;
        padding: 11px 0;
        border-top: 1px solid mk.$hair-soft;
    }

    dt { color: var(--vx-fg-muted); }
    dd { margin: 0; font-weight: 600; }
}
</style>
