<script setup lang="ts">
// Every signal a rule can test, grouped by kind. Picking one shows its feeds and,
// for the four that need a picture to make sense, a diagram: the chained attack
// path, the four KEV catalogues, the two prediction models and the three
// reachability states.
import { computed, ref } from 'vue'
import { RISK_SIGNALS, RISK_SIGNAL_KINDS, type RiskSignal, type RiskSignalKind } from '@/shared/risk-signals'
import { useGA4 } from '@shared/ga4-client'

const ga4 = useGA4()
const selected = ref<string>('attack-path')

const groups = computed<{ kind: RiskSignalKind; signals: RiskSignal[] }[]>(() =>
    RISK_SIGNAL_KINDS.map(kind => ({ kind, signals: RISK_SIGNALS.filter(s => s.kind === kind) })))

const current = computed<RiskSignal>(() => RISK_SIGNALS.find(s => s.key === selected.value) ?? RISK_SIGNALS[0])

const pick = (key: string): void => {
    selected.value = key
    ga4.trackEvent('feature_interaction', { feature_name: 'risk_signal_explorer', signal: key })
}
</script>

<template>
    <div class="rse">
        <div class="rse__kinds">
            <div
                v-for="g in groups"
                :key="g.kind"
                class="rse__kind"
            >
                <small>{{ g.kind }}</small>
                <div
                    class="rse__btns"
                    role="group"
                    :aria-label="`${g.kind} signals`"
                >
                    <button
                        v-for="s in g.signals"
                        :key="s.key"
                        type="button"
                        :class="{ 'rse__btn--on': s.key === selected }"
                        :aria-pressed="s.key === selected"
                        @click="pick(s.key)"
                    >
                        {{ s.label }}
                    </button>
                </div>
            </div>
        </div>

        <article
            class="rse__card"
            aria-live="polite"
        >
            <span class="rse__k">{{ current.kind }}</span>
            <h3>{{ current.label }}</h3>
            <ul class="rse__src">
                <li
                    v-for="src in current.sources"
                    :key="src"
                >
                    {{ src }}
                </li>
            </ul>
            <p>{{ current.body }}</p>

            <div
                v-if="current.key === 'attack-path'"
                class="rse__viz"
            >
                <svg
                    viewBox="0 0 760 170"
                    role="img"
                    aria-label="An attack-path rule: AV:N network reachable, then PR:N no privileges, then UI:N no user interaction, then a third link such as an ATT&CK technique or reachability. It matches only when every link holds."
                >
                    <g
                        v-for="(n, i) in [['AV:N', 'exposed to the internet'], ['PR:N', 'unauthenticated'], ['UI:N', 'nobody has to click']]"
                        :key="n[0]"
                    >
                        <rect
                            class="rse__box"
                            :x="i * 200"
                            y="40"
                            width="150"
                            height="70"
                            rx="10"
                        />
                        <text
                            class="rse__m rse__big"
                            :x="i * 200 + 75"
                            y="70"
                            text-anchor="middle"
                        >{{ n[0] }}</text>
                        <text
                            class="rse__mu"
                            :x="i * 200 + 75"
                            y="94"
                            text-anchor="middle"
                        >{{ n[1] }}</text>
                    </g>
                    <rect
                        class="rse__box rse__box--hi"
                        x="600"
                        y="40"
                        width="160"
                        height="70"
                        rx="10"
                    />
                    <text
                        class="rse__strong"
                        x="680"
                        y="70"
                        text-anchor="middle"
                    >ATT&amp;CK or</text>
                    <text
                        class="rse__strong"
                        x="680"
                        y="90"
                        text-anchor="middle"
                    >reachability</text>
                    <path
                        class="rse__lnk"
                        d="M 150 75 L 200 75 M 350 75 L 400 75 M 550 75 L 600 75"
                    />
                    <text
                        class="rse__m rse__mu"
                        x="380"
                        y="148"
                        text-anchor="middle"
                    >up to three segments, matched only when every link holds; PR:N also catches v2 vectors that spell it Au:N</text>
                </svg>
            </div>

            <div
                v-if="current.key === 'kev'"
                class="rse__viz"
            >
                <svg
                    viewBox="0 0 760 130"
                    role="img"
                    aria-label="Four KEV catalogues as four separate rules, in the shipped order: CISA, ENISA EU, Vulnesis, VulnCheck. You choose their order."
                >
                    <text
                        class="rse__m rse__mu"
                        x="0"
                        y="18"
                    >four catalogues, four rules, your order</text>
                    <g
                        v-for="(name, i) in ['CISA KEV', 'ENISA EU KEV', 'Vulnesis KEV', 'VulnCheck KEV']"
                        :key="name"
                    >
                        <rect
                            class="rse__box"
                            :class="{ 'rse__box--hi': i === 2 }"
                            :x="i * 196"
                            y="30"
                            width="170"
                            height="54"
                            rx="8"
                        />
                        <text
                            class="rse__strong"
                            :x="i * 196 + 85"
                            y="62"
                            text-anchor="middle"
                        >{{ name }}</text>
                        <text
                            class="rse__m rse__mu"
                            :x="i * 196 + 85"
                            y="104"
                            text-anchor="middle"
                        >rule {{ i + 1 }}</text>
                    </g>
                </svg>
            </div>

            <div
                v-if="current.key === 'prediction'"
                class="rse__viz"
            >
                <svg
                    viewBox="0 0 760 150"
                    role="img"
                    aria-label="EPSS forecasts whether an exploit for the CVE will surface publicly in the next 30 days. Coalition ESS asks whether attackers are using it now. A CVE can be low on one and high on the other."
                >
                    <rect
                        class="rse__box"
                        x="0"
                        y="20"
                        width="360"
                        height="100"
                        rx="10"
                    />
                    <text
                        class="rse__strong rse__l"
                        x="20"
                        y="50"
                    >EPSS</text>
                    <text
                        class="rse__mu"
                        x="20"
                        y="76"
                    >Will an exploit surface publicly</text>
                    <text
                        class="rse__mu"
                        x="20"
                        y="94"
                    >in the next 30 days?</text>
                    <text
                        class="rse__m rse__acc"
                        x="340"
                        y="50"
                        text-anchor="end"
                    >future supply</text>
                    <rect
                        class="rse__box"
                        x="400"
                        y="20"
                        width="360"
                        height="100"
                        rx="10"
                    />
                    <text
                        class="rse__strong rse__l"
                        x="420"
                        y="50"
                    >Coalition ESS</text>
                    <text
                        class="rse__mu"
                        x="420"
                        y="76"
                    >Are attackers using it now?</text>
                    <text
                        class="rse__m rse__acc"
                        x="740"
                        y="50"
                        text-anchor="end"
                    >current use</text>
                    <text
                        class="rse__m rse__mu"
                        x="380"
                        y="146"
                        text-anchor="middle"
                    >two separate rules: the one you put first decides which worries you more</text>
                </svg>
            </div>

            <div
                v-if="current.key === 'reachability'"
                class="rse__viz"
            >
                <svg
                    viewBox="0 0 760 150"
                    role="img"
                    aria-label="Three reachability states: reachable, assessed unreachable, and not assessed. Reachable and assessed unreachable are separate rules; not assessed is not the same as ruled out."
                >
                    <g
                        v-for="(s, i) in [['Reachable', 'rank it up'], ['Assessed unreachable', 'rank it down'], ['Not assessed yet', 'not the same as ruled out']]"
                        :key="s[0]"
                    >
                        <rect
                            class="rse__box"
                            :class="{ 'rse__box--hi': i === 0, 'rse__box--dash': i === 2 }"
                            :x="i * 265"
                            y="30"
                            width="230"
                            height="76"
                            rx="10"
                        />
                        <text
                            class="rse__strong"
                            :x="i * 265 + 20"
                            y="62"
                        >{{ s[0] }}</text>
                        <text
                            class="rse__mu"
                            :x="i * 265 + 20"
                            y="84"
                        >{{ s[1] }}</text>
                    </g>
                    <text
                        class="rse__m rse__mu"
                        x="380"
                        y="140"
                        text-anchor="middle"
                    >CLI tree-sitter reachability, semantic grep, symbol fallback</text>
                </svg>
            </div>
        </article>
    </div>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;

.rse {
    display: grid;
    grid-template-columns: minmax(0, 380px) minmax(0, 1fr);
    gap: 28px;
    align-items: start;
}

.rse__kinds { display: flex; flex-direction: column; gap: 16px; }

.rse__kind small {
    display: block;
    margin-bottom: 6px;
    font-family: var(--font-mono);
    font-size: 10.5px;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    color: var(--vx-fg-muted);
}

.rse__btns {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;

    button {
        min-height: 40px;
        padding: 0 14px;
        border: 1px solid mk.ink(24%);
        border-radius: 999px;
        background: var(--vx-white);
        color: var(--vx-ink);
        font-size: 0.86rem;
        font-weight: 500;
        cursor: pointer;

        &:hover { background: mk.mint(16%); }
        &:focus-visible { outline: 2px solid mk.$mint-on-light; outline-offset: 2px; }
    }

    .rse__btn--on { background: var(--vx-ink); color: var(--vx-cream); border-color: var(--vx-ink); }
}

.rse__card {
    min-height: 420px;
    padding: 26px;
    border: 1px solid mk.$hair;
    border-radius: 14px;
    background: var(--vx-white);

    h3 { margin: 6px 0 12px; font-family: mk.$display; font-size: 30px; font-weight: 400; line-height: 1.1; color: var(--vx-ink); }
    p { margin: 0; font-size: 0.96rem; line-height: 1.7; color: var(--vx-fg-muted); }
}

.rse__k { font-family: var(--font-mono); font-size: 11px; letter-spacing: 0.1em; text-transform: uppercase; color: mk.$mint-on-light; }

.rse__src {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin: 0 0 16px;
    padding: 0;
    list-style: none;

    li {
        padding: 5px 10px;
        border: 1px solid mk.$hair;
        border-radius: 6px;
        background: var(--vx-ink-05);
        font-family: var(--font-mono);
        font-size: 11.5px;
    }
}

.rse__viz {
    margin-top: 18px;
    padding-top: 18px;
    border-top: 1px solid mk.$hair;

    svg { display: block; width: 100%; height: auto; overflow: visible; }
    text { font-family: var(--font-sans); font-size: 12px; fill: var(--vx-ink); }
}

.rse__box { fill: var(--vx-white); stroke: mk.ink(24%); }
.rse__box--hi { fill: mk.mint(16%); stroke: mk.$mint-on-light; }
.rse__box--dash { stroke-dasharray: 5 4; }
.rse__m { font-family: var(--font-mono) !important; font-size: 11px !important; }
.rse__big { font-size: 16px !important; font-weight: 700; }
.rse__strong { font-size: 13px !important; font-weight: 700; }
.rse__l { font-size: 15px !important; }
.rse__mu { fill: var(--vx-fg-muted) !important; }
.rse__acc { fill: mk.$mint-on-light !important; }

.rse__lnk {
    fill: none;
    stroke: mk.$mint-on-light;
    stroke-width: 2.2;
    stroke-dasharray: 6 6;
    animation: rse-dash 1.2s linear infinite;
}

@keyframes rse-dash { to { stroke-dashoffset: -12; } }

@media (prefers-reduced-motion: reduce) {
    .rse__lnk { animation: none; }
}

@media (max-width: 1000px) {
    .rse { grid-template-columns: 1fr; }
}
</style>
