<script setup lang="ts">
// "Twelve controls": a request travels a rail of gates, one per policy
// control, grouped by the question each asks. Picking a control sends that
// control's real example request and stops it at its gate; the copy, terminal
// and diagram below follow the pick. Data: src/shared/firewall-controls.ts.
import { computed, ref } from 'vue'
import { useGA4 } from '@shared/ga4-client'
import {
    CLEAN_REQUEST,
    FIREWALL_CONTROLS,
    FIREWALL_GROUPS,
    gateStates,
    type FirewallControl,
    type GateState,
} from '@/shared/firewall-controls'
import FirewallControlDiagram from './firewall-control-diagram.vue'
import FirewallTerminal from './firewall-terminal.vue'

const ga4 = useGA4()

// Index of the picked control, or null when the clean request is sent.
const stopIndex = ref<number | null>(2)

// Bumped on every pick so the packet and the status badge re-mount and replay.
const run = ref<number>(0)

// The copy below the rail stays on the last control picked while the clean
// request runs, so the reader does not lose their place.
const lastIndex = ref<number>(2)

const shown = computed<FirewallControl>(() => FIREWALL_CONTROLS[stopIndex.value ?? lastIndex.value])
const states = computed<GateState[]>(() => gateStates(stopIndex.value))
const request = computed<string>(() => (stopIndex.value === null ? CLEAN_REQUEST : shown.value.request))

const gateX = (i: number): number => 50 + i * 100

const packetX = computed<number>(() => (stopIndex.value === null ? 1196 : gateX(stopIndex.value) - 28))
// Kept inside the rail so the badge for the first and last gates is not cut off.
const badgeX = computed<number>(() => (stopIndex.value === null ? 1080 : Math.min(1096, Math.max(104, gateX(stopIndex.value)))))

const badgeCode = computed<string>(() => {
    if (stopIndex.value === null) return '200 · served'

    return shown.value.statusCode === '403' ? '403 Forbidden' : `${shown.value.statusCode} · 403 on Go`
})

const badgeWhy = computed<string>(() => (stopIndex.value === null ? 'streamed from the mirror' : shown.value.stopReason))

const railLabel = computed<string>(() =>
    stopIndex.value === null
        ? 'A clean module passes all twelve controls and is served from the upstream mirror.'
        : `The request passes ${stopIndex.value} controls and is refused at ${shown.value.name} with ${badgeCode.value}.`,
)

// Bands behind the gates, one per group, sized from the controls in it.
const bands = computed<{ label: string; x: number; width: number }[]>(() =>
    FIREWALL_GROUPS.map(g => {
        const idx = FIREWALL_CONTROLS.map((c, i) => (c.group === g.id ? i : -1)).filter(i => i >= 0)
        const first = Math.min(...idx)
        const last = Math.max(...idx)

        return { label: g.label, x: first * 100 + 4, width: (last - first + 1) * 100 - 8 }
    }),
)

const pick = (i: number | null): void => {
    stopIndex.value = i
    if (i !== null) lastIndex.value = i
    run.value += 1
    ga4.trackEvent('feature_interaction', {
        feature_name: 'package_firewall_control_rail',
        control: i === null ? 'clean' : FIREWALL_CONTROLS[i].id,
        page_location: window.location.href,
        page_title: document.title,
    })
}

const labelTone = (c: FirewallControl): string => `fwr__label--${c.group}`
</script>

<template>
    <div class="fwr">
        <div class="fwr__scroll">
            <div class="fwr__inner">
                <p class="fwr__req">
                    <small>Request</small><code>{{ request }}</code>
                </p>
                <svg
                    class="fwr__rail"
                    viewBox="0 0 1200 270"
                    role="img"
                    :aria-label="railLabel"
                >
                    <g
                        v-for="b in bands"
                        :key="b.label"
                    >
                        <rect class="fwr__band" :x="b.x" y="30" :width="b.width" height="226" rx="10" />
                        <text class="fwr__band-label" :x="b.x + 14" y="52">{{ b.label }}</text>
                    </g>
                    <line class="fwr__track" x1="0" y1="170" x2="1200" y2="170" />
                    <g
                        v-for="(c, i) in FIREWALL_CONTROLS"
                        :key="c.id"
                        class="fwr__gate"
                        :class="[`fwr__gate--${states[i]}`]"
                    >
                        <rect :x="gateX(i) - 14" y="118" width="28" height="104" rx="7" />
                        <text class="fwr__gate-code" :x="gateX(i)" y="104">{{ c.statusCode === '403' ? 'lag' : c.statusCode }}</text>
                    </g>
                    <circle
                        :key="`pk-${run}`"
                        class="fwr__packet"
                        cx="-6"
                        cy="170"
                        r="9"
                        :style="{ '--tx': `${packetX}px` }"
                    />
                    <g
                        :key="`badge-${run}`"
                        class="fwr__badge"
                        :class="{ 'fwr__badge--ok': stopIndex === null }"
                        :transform="`translate(${badgeX} 0)`"
                    >
                        <rect x="-100" y="226" width="200" height="40" rx="6" />
                        <text class="fwr__badge-code" x="0" y="244">{{ badgeCode }}</text>
                        <text x="0" y="259">{{ badgeWhy }}</text>
                    </g>
                </svg>
                <div
                    class="fwr__buttons"
                    role="group"
                    aria-label="Policy control"
                >
                    <button
                        v-for="(c, i) in FIREWALL_CONTROLS"
                        :key="c.id"
                        type="button"
                        :class="{ 'is-on': stopIndex === i }"
                        :aria-pressed="stopIndex === i"
                        @click="pick(i)"
                    >
                        {{ c.name }}<small>{{ c.policyKey }}</small>
                    </button>
                </div>
                <div class="fwr__clean">
                    <button
                        type="button"
                        :class="{ 'is-on': stopIndex === null }"
                        :aria-pressed="stopIndex === null"
                        @click="pick(null)"
                    >
                        Send a clean module through
                    </button>
                </div>
            </div>
        </div>

        <div
            class="fwr__detail"
            aria-live="polite"
        >
            <div>
                <span
                    class="fwr__label"
                    :class="labelTone(shown)"
                >{{ shown.label }}</span>
                <h3>{{ shown.headline }}</h3>
                <p class="fwr__lead">
                    {{ shown.lead }}
                </p>
                <ul class="fwr__bullets">
                    <li
                        v-for="b in shown.bullets"
                        :key="b"
                    >
                        {{ b }}
                    </li>
                </ul>
                <div
                    v-if="shown.scenario"
                    class="fwr__scenario"
                >
                    <small>{{ shown.scenario.label }}</small>
                    <p>{{ shown.scenario.text }}</p>
                </div>
            </div>
            <div>
                <FirewallTerminal
                    v-if="shown.terminal"
                    :title="shown.terminal.title"
                    :lines="shown.terminal.lines"
                />
                <div
                    v-else-if="shown.info"
                    class="fwr__info"
                >
                    <h4>{{ shown.info.title }}</h4>
                    <p>{{ shown.info.text }}</p>
                    <ul>
                        <li
                            v-for="r in shown.info.rows"
                            :key="r.term"
                        >
                            <b>{{ r.term }}</b><span>{{ r.meaning }}</span>
                        </li>
                    </ul>
                    <code>{{ shown.policyKey }}</code>
                </div>
            </div>
        </div>

        <figure class="fwr__viz">
            <figcaption>{{ shown.diagramTitle }}</figcaption>
            <FirewallControlDiagram
                :diagram="shown.diagram"
                :control-id="shown.id"
            />
        </figure>
    </div>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;


.fwr { color: var(--vx-bone); }

.fwr__scroll { overflow-x: auto; padding-bottom: 6px; }
.fwr__inner { min-width: 980px; }

.fwr__req {
    display: flex;
    align-items: center;
    gap: 12px;
    flex-wrap: wrap;
    margin: 0 0 10px;
    font-family: var(--font-mono);
    font-size: 13px;

    small { font-size: 11px; letter-spacing: 0.1em; text-transform: uppercase; color: color-mix(in srgb, var(--vx-bone) 55%, transparent); }
    code { color: var(--vx-bone); font-weight: 600; }
}

.fwr__rail { width: 100%; height: auto; display: block; overflow: visible; }
.fwr__band { fill: color-mix(in srgb, var(--vx-bone) 2.5%, transparent); stroke: color-mix(in srgb, var(--vx-bone) 10%, transparent); }

.fwr__band-label {
    font-family: var(--font-mono);
    font-size: 11px;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    fill: color-mix(in srgb, var(--vx-bone) 55%, transparent);
}

.fwr__track { stroke: color-mix(in srgb, var(--vx-bone) 20%, transparent); stroke-width: 2; }

.fwr__gate {
    rect { fill: color-mix(in srgb, var(--vx-bone) 6%, transparent); stroke: color-mix(in srgb, var(--vx-bone) 28%, transparent); transition: fill 0.3s, stroke 0.3s; }

    .fwr__gate-code {
        font-family: var(--font-mono);
        font-size: 12px;
        font-weight: 600;
        fill: color-mix(in srgb, var(--vx-bone) 45%, transparent);
        text-anchor: middle;
    }

    &--pass rect { fill: color-mix(in srgb, var(--vx-mint-light) 12%, transparent); stroke: color-mix(in srgb, var(--vx-mint-light) 60%, transparent); }
    &--pass .fwr__gate-code { fill: var(--vx-mint-light); }
    &--stop rect { stroke-width: 2; animation: fwr-stop 0.4s 1.25s both; }
    &--stop .fwr__gate-code { fill: var(--vx-coral); }
}

@keyframes fwr-stop {
    from { fill: color-mix(in srgb, var(--vx-bone) 6%, transparent); stroke: color-mix(in srgb, var(--vx-bone) 28%, transparent); }
    to { fill: color-mix(in srgb, var(--vx-coral) 22%, transparent); stroke: var(--vx-coral); }
}

.fwr__packet {
    fill: var(--vx-mint);
    filter: drop-shadow(0 0 6px color-mix(in srgb, var(--vx-mint) 80%, transparent));
    animation: fwr-travel 1.4s cubic-bezier(0.35, 0.6, 0.35, 1) both;
}

@keyframes fwr-travel {
    from { transform: translateX(0); }
    to { transform: translateX(var(--tx)); }
}

.fwr__badge {
    animation: fwr-fade 0.5s 1.3s both;

    rect { fill: var(--vx-ink-3); stroke: var(--vx-coral); }

    text {
        font-family: var(--font-mono);
        font-size: 12px;
        fill: var(--vx-coral);
        text-anchor: middle;
    }

    .fwr__badge-code { font-size: 15px; font-weight: 600; }

    &--ok rect { stroke: var(--vx-mint-light); }
    &--ok text { fill: var(--vx-mint-light); }
}

@keyframes fwr-fade {
    from { opacity: 0; }
    to { opacity: 1; }
}

.fwr__buttons {
    display: grid;
    grid-template-columns: repeat(12, minmax(0, 1fr));
    gap: 6px;
    margin-top: 6px;

    button {
        min-height: 52px;
        padding: 6px 4px;
        border-radius: 6px;
        border: 1px solid color-mix(in srgb, var(--vx-bone) 16%, transparent);
        background: transparent;
        color: color-mix(in srgb, var(--vx-bone) 88%, transparent);
        font: inherit;
        font-size: 12px;
        font-weight: 600;
        line-height: 1.25;
        cursor: pointer;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 2px;

        small { font-family: var(--font-mono); font-size: 10px; font-weight: 400; color: color-mix(in srgb, var(--vx-bone) 55%, transparent); }

        &:hover { background: color-mix(in srgb, var(--vx-bone) 6%, transparent); }
        &:focus-visible { outline: 2px solid var(--vx-mint); outline-offset: 2px; }

        &.is-on { background: var(--vx-mint); color: var(--vx-ink); border-color: var(--vx-mint); }
        &.is-on small { color: var(--vx-ink); }
    }
}

.fwr__clean {
    display: flex;
    justify-content: flex-end;
    margin-top: 10px;

    button {
        min-height: 44px;
        padding: 0 16px;
        border-radius: 6px;
        border: 1px dashed color-mix(in srgb, var(--vx-mint-light) 60%, transparent);
        background: transparent;
        color: var(--vx-mint-light);
        font: inherit;
        font-size: 13px;
        font-weight: 600;
        cursor: pointer;

        &.is-on { background: color-mix(in srgb, var(--vx-mint-light) 15%, transparent); border-style: solid; }
        &:focus-visible { outline: 2px solid var(--vx-mint); outline-offset: 2px; }
    }
}

.fwr__detail {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1.05fr);
    gap: 48px;
    margin-top: 48px;
    align-items: start;

    h3 { margin: 0 0 14px; font-family: mk.$display; font-size: 34px; font-weight: 400; line-height: 1.1; color: var(--vx-cream); }
}

.fwr__label {
    display: inline-block;
    margin-bottom: 14px;
    padding: 4px 10px;
    border-radius: 6px;
    border: 1px solid var(--vx-coral);
    color: var(--vx-coral);
    font-family: var(--font-mono);
    font-size: 11px;
    font-weight: 600;
    letter-spacing: 0.1em;
    text-transform: uppercase;

    &--severity { border-color: var(--vx-mint); color: var(--vx-mint); }
    &--exploitation { border-color: var(--vx-sand-amber); color: var(--vx-sand-amber); }
    &--age { border-color: var(--vx-sand); color: var(--vx-sand); }
}

.fwr__lead { margin: 0 0 18px; font-size: 0.98rem; line-height: 1.72; color: color-mix(in srgb, var(--vx-bone) 80%, transparent); }

.fwr__bullets {
    list-style: none;
    margin: 0;
    padding: 0;

    li {
        position: relative;
        padding: 6px 0 6px 22px;
        font-size: 0.92rem;
        line-height: 1.55;
        color: color-mix(in srgb, var(--vx-bone) 84%, transparent);

        &::before { content: "✓"; position: absolute; left: 0; color: var(--vx-mint); font-weight: 600; }
    }
}

.fwr__scenario {
    margin-top: 20px;
    padding: 14px 18px;
    border: 1px solid color-mix(in srgb, var(--vx-mint) 35%, transparent);
    border-radius: 10px;
    background: color-mix(in srgb, var(--vx-mint) 6%, transparent);

    small { display: block; margin-bottom: 6px; font-family: var(--font-mono); font-size: 10.5px; letter-spacing: 0.12em; text-transform: uppercase; color: var(--vx-mint); }
    p { margin: 0; font-size: 0.9rem; line-height: 1.62; color: color-mix(in srgb, var(--vx-bone) 84%, transparent); }
}

.fwr__info {
    border-radius: 10px;
    border: 1px solid color-mix(in srgb, var(--vx-bone) 12%, transparent);
    background: color-mix(in srgb, var(--vx-bone) 3.5%, transparent);
    padding: 24px;

    h4 { margin: 0 0 6px; font-size: 1.1rem; font-weight: 600; color: var(--vx-cream); }
    p { margin: 0 0 14px; font-size: 0.9rem; line-height: 1.6; color: color-mix(in srgb, var(--vx-bone) 75%, transparent); }
    ul { list-style: none; margin: 0; padding: 0; }

    li {
        display: grid;
        grid-template-columns: 130px minmax(0, 1fr);
        gap: 14px;
        padding: 10px 0;
        border-top: 1px solid color-mix(in srgb, var(--vx-bone) 8%, transparent);
        font-size: 0.9rem;

        b { font-family: var(--font-mono); color: var(--vx-mint); font-size: 0.86rem; }
    }

    code {
        display: inline-block;
        margin-top: 14px;
        padding: 6px 10px;
        border: 1px solid color-mix(in srgb, var(--vx-mint) 30%, transparent);
        border-radius: 6px;
        font-family: var(--font-mono);
        font-size: 0.82rem;
        color: var(--vx-mint);
    }
}

.fwr__viz {
    margin: 44px 0 0;
    padding: 22px 24px;
    border-radius: 12px;
    border: 1px solid color-mix(in srgb, var(--vx-bone) 10%, transparent);
    background: color-mix(in srgb, var(--vx-black) 18%, transparent);

    figcaption {
        margin-bottom: 12px;
        font-family: var(--font-mono);
        font-size: 11px;
        letter-spacing: 0.1em;
        text-transform: uppercase;
        color: color-mix(in srgb, var(--vx-bone) 55%, transparent);
    }
}

@media (max-width: 1000px) {
    .fwr__detail { grid-template-columns: 1fr; gap: 28px; }
}

@media (prefers-reduced-motion: reduce) {
    .fwr__packet { animation-duration: 0.01s; }
    .fwr__badge, .fwr__gate--stop rect { animation-delay: 0s; animation-duration: 0.01s; }
}
</style>
