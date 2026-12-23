<script setup lang="ts">
// The AI Firewall (#ai-firewall): pick a request and see what each check does to it.
import { computed, ref } from 'vue'
import MarketingShot from '@/components/marketing/marketing-shot.vue'
import MkBand from '@/components/marketing/mk-band.vue'
import { DOCS } from '@/shared/docs-links'
import { AI_FIREWALL_PROVIDERS, FIREWALL_CASES, FIREWALL_GATES, type GateVerdict, PLAN_STEPS } from '@shared/ai-features-copy'
import { useGA4 } from '@shared/ga4-client'
import AifArrow from './AifArrow.vue'
import AifLinks from './AifLinks.vue'
import AifMore from './AifMore.vue'
import AifPlanSteps from './AifPlanSteps.vue'

const ga4 = useGA4()

// Open on the request a rule changes: it shows the most in one look.
const picked = ref(1)
const current = computed(() => FIREWALL_CASES[picked.value])

const VERDICTS: Record<GateVerdict, { tone: string, mark: string }> = {
    'Passed': { tone: 'ok', mark: '✓' },
    'Added': { tone: 'ok', mark: '✓' },
    'Redacted': { tone: 'act', mark: '!' },
    'Removed': { tone: 'act', mark: '!' },
    'Refused': { tone: 'bad', mark: '✕' },
    'Not reached': { tone: 'off', mark: '' },
}

const gates = computed(() => FIREWALL_GATES.map((g, i) => {
    const verdict = current.value.verdicts[i]

    return { ...g, verdict, ...VERDICTS[verdict] }
}))

const more = [
    { title: 'Prompts are never stored', body: 'Decision logs are off until you turn them on, and hold metadata only: provider, model, decision, rule names and token counts.' },
    { title: 'Keys stay encrypted', body: 'Provider keys are encrypted for your organisation and decrypted only as a request is forwarded.' },
    { title: 'Roll out without breaking builds', body: 'Start a content rule at flag, move to redact, then block. For a tool or MCP server, strip removes it and the session keeps working.' },
    { title: 'It checks requests', body: 'Rules read what your apps and agents send. Model responses stream back untouched.' },
]

const pick = (i: number): void => {
    picked.value = i
    ga4.trackInteraction('feature_interaction', 'engagement', `ai_features_firewall_case_${i}`)
}

const trackExplore = (): void => {
    ga4.trackInteraction('cross_link_click', 'navigation', 'ai_features:/features/ai-firewall')
}
</script>

<template>
    <MkBand
        id="ai-firewall"
        tone="ink"
    >
        <div class="fw">
            <div class="aif-head-row">
                <div class="aif-head">
                    <span class="mk-ey mk-ey--mint">AI Firewall, a product in its own right</span>
                    <h2 class="mk-h2 mk-h2--on-dark">
                        Control which models, tools and data <em>your teams use with AI</em>
                    </h2>
                    <p class="mk-lede mk-lede--on-dark">
                        One gateway in front of {{ AI_FIREWALL_PROVIDERS }} providers. Change the base URL to set model policy, redact personal data and see the tools your agents carry.
                    </p>
                </div>
                <RouterLink
                    to="/features/ai-firewall"
                    class="aif-btn aif-btn--gold"
                    @click="trackExplore"
                >
                    Explore the AI Firewall
                </RouterLink>
            </div>
            <div class="demo">
                <h3 class="demo__title">
                    How the AI Firewall handles a request
                </h3>
                <p class="demo__note">
                    An example with every kind of rule switched on. The plan that adds each check is beside it.
                </p>
                <div
                    role="group"
                    aria-label="Example request"
                    class="demo__cases"
                >
                    <button
                        v-for="(c, i) in FIREWALL_CASES"
                        :key="c.name"
                        type="button"
                        class="demo__case"
                        :aria-pressed="picked === i"
                        @click="pick(i)"
                    >
                        {{ c.name }}
                    </button>
                </div>
                <div
                    class="demo__flow"
                    aria-live="polite"
                >
                    <div class="demo__end">
                        <span class="demo__label">Your app or agent sends</span>
                        <!-- The @ is its own element: Cloudflare rewrites a whole address in the page into a protected link. -->
                        <span class="demo__text demo__sent"><template
                            v-for="(part, i) in current.sent.split('@')"
                            :key="i"
                        ><span v-if="i > 0">@</span>{{ part }}</template></span>
                    </div>
                    <AifArrow />
                    <ol class="demo__gates">
                        <li
                            v-for="g in gates"
                            :key="g.name"
                            class="gate"
                            :class="`gate--${g.tone}`"
                        >
                            <span class="gate__what">
                                <strong>{{ g.name }}</strong>
                                <span class="gate__plan">{{ g.plan }}</span>
                            </span>
                            <strong class="gate__verdict"><span
                                v-if="g.mark"
                                aria-hidden="true"
                            >{{ g.mark }}</span>{{ g.verdict }}</strong>
                        </li>
                    </ol>
                    <AifArrow />
                    <div
                        class="demo__end demo__end--out"
                        :class="{ 'demo__end--refused': current.refused }"
                    >
                        <span class="demo__label">{{ current.label }}</span>
                        <span class="demo__text demo__out">{{ current.out }}</span>
                    </div>
                </div>
            </div>
            <div class="aif-split">
                <div class="aif-stack fw__copy">
                    <h3 class="mk-h3 mk-h3--on-dark">
                        Free inventory of agent tools and MCP servers
                    </h3>
                    <p class="mk-body mk-body--on-dark">
                        Bring your own provider key. From the first request, the gateway lists the tools, MCP servers, skills and clients it sees.
                    </p>
                    <AifLinks
                        :links="[
                            { text: 'Agent governance', to: '/articles/announcing-agent-governance' },
                            { text: 'Setup docs', to: DOCS.aiFirewallQuickstart },
                        ]"
                    />
                </div>
                <MarketingShot
                    class="aif-shot fw__shot"
                    name="ai-firewall-agents-spot-v4"
                    theme="dark"
                    frame="bare"
                    :width="2400"
                    :height="1628"
                    caption="The AI Firewall inventory, shown with sample data."
                    alt="The Everything seen page of the AI Firewall console with sample data. Counts of 4 MCP servers, 55 tools, 4 skills and 5 clients sit above a list with a skill held for approval, an MCP server denied, clients such as claude-code and codex-cli allowed, and a tool with no rule."
                />
            </div>
            <AifPlanSteps :steps="PLAN_STEPS.firewall" />
            <AifMore
                title="Data handling and rollout"
                :items="more"
            />
        </div>
    </MkBand>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;
@use "@styles/ai-features" as aif;

.fw { @include aif.section; }

.fw__copy { flex: 1 1 360px; }
.fw__shot { flex: 1 1 600px; }

.demo {
    display: flex;
    flex-direction: column;
    gap: 12px;
    padding: 32px;
    border: 1px solid var(--vx-mint-20);
    border-radius: 20px;
    background: var(--vx-ink-2);

    @media (max-width: mk.$bp-sm) { padding: 18px; }
}

.demo__title {
    margin: 0;
    font-family: mk.$sans;
    font-size: 17px;
    font-weight: 600;
    line-height: 1.4;
    color: var(--vx-cream);
}

.demo__note {
    margin: 0;
    font-size: 14px;
    line-height: 1.5;
    color: var(--vx-fg-on-dark-soft);
}

.demo__cases {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
}

.demo__case {
    min-height: 44px;
    padding: 0 18px;
    border: 1px solid mk.bone(32%);
    border-radius: var(--radius-pill);
    background: transparent;
    font: inherit;
    font-size: 14px;
    font-weight: 600;
    color: var(--vx-cream);
    cursor: pointer;

    &:hover { border-color: var(--vx-mint); }
    &[aria-pressed='true'] { border-color: var(--vx-mint); background: var(--vx-mint); color: var(--vx-ink); }
    &:focus-visible { outline: 2px solid var(--vx-mint); outline-offset: 3px; }
}

.demo__flow {
    display: flex;
    align-items: stretch;
    gap: 12px;
    margin-top: 12px;

    @media (max-width: mk.$bp-md) { flex-direction: column; }
}

.demo__end {
    display: flex;
    flex: 1.35 1 0;
    flex-direction: column;
    justify-content: center;
    gap: 10px;
    box-sizing: border-box;
    min-width: 0;
    padding: 18px;
    border: 1px solid mk.bone(20%);
    border-radius: 12px;
    background: var(--vx-ink);

    &--out { border-color: mk.mint(50%); }

    &--refused {
        border-color: var(--vx-coral);
        background: color-mix(in srgb, var(--vx-coral) 20%, var(--vx-ink));

        .demo__out { color: color-mix(in srgb, var(--vx-coral) 65%, var(--vx-white)); }
    }

    @media (max-width: mk.$bp-md) { flex: none; }
}

.demo__label {
    font-size: 14px;
    color: var(--vx-fg-on-dark-soft);
}

.demo__text {
    font-family: mk.$mono;
    font-size: 16px;
    line-height: 1.6;
    color: var(--vx-cream);
    overflow-wrap: anywhere;
}

.demo__gates {
    display: flex;
    flex: 2.1 1 0;
    flex-direction: column;
    gap: 6px;
    min-width: 0;
    margin: 0;
    padding: 0;
    list-style: none;

    @media (max-width: mk.$bp-md) { flex: none; }
}

.gate {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: center;
    gap: 12px;
    box-sizing: border-box;
    min-height: 48px;
    padding: 6px 16px;
    border: 1px solid mk.bone(20%);
    border-radius: 10px;
    background: var(--vx-ink);
    color: var(--vx-cream);

    strong { font-weight: 600; }
}

.gate__what {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 2px 10px;
    font-size: 15px;
}

.gate__plan {
    font-size: 13px;
    color: mk.bone(68%);
}

.gate__verdict {
    display: inline-flex;
    gap: 5px;
    font-size: 14px;
    color: var(--vx-mint-light);
}

.gate--act {
    border-color: var(--vx-mint);
    background: var(--vx-mint);
    color: var(--vx-ink);

    .gate__plan,
    .gate__verdict { color: var(--vx-ink); }
}

.gate--bad {
    border-color: var(--vx-coral);
    background: color-mix(in srgb, var(--vx-coral) 20%, var(--vx-ink));

    .gate__verdict { color: color-mix(in srgb, var(--vx-coral) 65%, var(--vx-white)); }
}

.gate--off {
    color: mk.bone(68%);

    .gate__verdict { color: inherit; }
}
</style>
