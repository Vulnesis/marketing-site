<script setup lang="ts">
// Enforcement modes: the same four requests run through the firewall in Warn,
// Enforce and Allow-list only. The outcomes come from modeOutcome() in
// src/shared/firewall-controls.ts, which follows the rules the page states.
import { computed, ref } from 'vue'
import { useGA4 } from '@shared/ga4-client'
import {
    FIREWALL_MODES,
    MODE_REQUESTS,
    modeOutcome,
    type FirewallMode,
    type ModeOutcome,
} from '@/shared/firewall-controls'

const ga4 = useGA4()
const mode = ref<FirewallMode>('enforce')

// Bumped on each switch so the dots re-mount and replay.
const run = ref<number>(0)

const LANE_Y = [95, 165, 235, 300]

const lanes = computed<{ y: number; path: string; situation: string; outcome: ModeOutcome; delay: number }[]>(() =>
    MODE_REQUESTS.map((r, i) => ({
        y: LANE_Y[i],
        path: r.path,
        situation: r.situation,
        outcome: modeOutcome(r, mode.value),
        delay: i * 0.25,
    })),
)

const current = computed(() => FIREWALL_MODES.find(m => m.id === mode.value) ?? FIREWALL_MODES[1])

const summary = computed<string>(() =>
    `In ${current.value.label} mode: ${lanes.value.map(l => `${l.path} gets ${l.outcome.status}, ${l.outcome.reason}`).join('; ')}.`,
)

const choose = (m: FirewallMode): void => {
    mode.value = m
    run.value += 1
    ga4.trackEvent('feature_interaction', {
        feature_name: 'package_firewall_modes',
        mode: m,
        page_location: window.location.href,
        page_title: document.title,
    })
}
</script>

<template>
    <div class="fwm">
        <div
            class="fwm__seg"
            role="group"
            aria-label="Enforcement mode"
        >
            <button
                v-for="m in FIREWALL_MODES"
                :key="m.id"
                type="button"
                :class="{ 'is-on': mode === m.id }"
                :aria-pressed="mode === m.id"
                @click="choose(m.id)"
            >
                {{ m.label }}
            </button>
        </div>
        <div class="fwm__scroll">
            <svg
                class="fwm__svg"
                viewBox="0 0 1200 330"
                role="img"
                :aria-label="summary"
            >
                <rect class="fwm__slab" x="560" y="10" width="120" height="310" rx="12" />
                <text class="fwm__slab-t" x="620" y="34">firewall</text>
                <text class="fwm__slab-m" x="620" y="52">{{ current.label.toLowerCase() }}</text>
                <g
                    v-for="l in lanes"
                    :key="`${l.path}-${run}`"
                >
                    <line class="fwm__lane" x1="300" :y1="l.y" x2="900" :y2="l.y" />
                    <text class="fwm__req" x="10" :y="l.y - 3">{{ l.path }}</text>
                    <text class="fwm__sit" x="10" :y="l.y + 15">{{ l.situation }}</text>
                    <circle
                        class="fwm__dot"
                        cx="300"
                        :cy="l.y"
                        r="8"
                        :style="{ '--tx': `${l.outcome.tone === 'blocked' ? 250 : 600}px`, animationDelay: `${l.delay}s` }"
                    />
                    <g
                        class="fwm__out"
                        :class="`fwm__out--${l.outcome.tone}`"
                        :style="{ animationDelay: `${l.delay + 1.3}s` }"
                    >
                        <rect x="920" :y="l.y - 22" width="270" height="44" rx="6" />
                        <text class="fwm__out-s" x="936" :y="l.y - 3">{{ l.outcome.status }}</text>
                        <text class="fwm__out-r" x="936" :y="l.y + 14">{{ l.outcome.reason }}</text>
                    </g>
                </g>
            </svg>
        </div>
        <p
            class="fwm__note"
            aria-live="polite"
        >
            {{ current.note }}
        </p>
    </div>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;

.fwm__seg {
    display: inline-flex;
    flex-wrap: wrap;
    margin: 28px 0 18px;
    border: 1px solid mk.bone(25%);
    border-radius: 10px;
    overflow: hidden;

    button {
        min-height: 46px;
        padding: 0 20px;
        border: 0;
        border-right: 1px solid mk.bone(18%);
        background: transparent;
        color: var(--vx-bone);
        font: inherit;
        font-size: 0.92rem;
        font-weight: 600;
        cursor: pointer;

        &:last-child { border-right: 0; }
        &:hover { background: mk.bone(6%); }
        &:focus-visible { outline: 2px solid var(--vx-mint); outline-offset: -2px; }
        &.is-on { background: var(--vx-mint); color: var(--vx-ink); }
    }
}

.fwm__scroll { overflow-x: auto; }
.fwm__svg { width: 100%; min-width: 860px; height: auto; display: block; overflow: visible; }
.fwm__slab { fill: mk.mint(7%); stroke: mk.mint(50%); }
.fwm__slab-t { font-family: var(--font-mono); font-size: 11px; fill: var(--vx-mint); text-anchor: middle; }
.fwm__slab-m { font-family: var(--font-mono); font-size: 12px; font-weight: 600; fill: var(--vx-mint); text-anchor: middle; }
.fwm__lane { stroke: mk.bone(16%); stroke-width: 2; }
.fwm__req { font-family: var(--font-mono); font-size: 13px; font-weight: 600; fill: var(--vx-bone); }
.fwm__sit { font-family: var(--font-sans); font-size: 12px; fill: mk.bone(60%); }

.fwm__dot {
    fill: var(--vx-mint);
    filter: drop-shadow(0 0 5px mk.mint(80%));
    animation: fwm-travel 1.5s cubic-bezier(0.35, 0.6, 0.35, 1) both;
}

@keyframes fwm-travel {
    from { transform: translateX(0); }
    to { transform: translateX(var(--tx)); }
}

.fwm__out {
    animation: fwm-fade 0.4s both;

    rect { fill: var(--vx-ink-3); stroke: mk.bone(20%); }
    .fwm__out-s { font-family: var(--font-mono); font-size: 12.5px; font-weight: 600; }
    .fwm__out-r { font-family: var(--font-mono); font-size: 11px; fill: mk.bone(65%); }

    &--ok rect { stroke: var(--vx-mint-light); }
    &--ok .fwm__out-s { fill: var(--vx-mint-light); }
    &--blocked rect { stroke: var(--vx-coral); }
    &--blocked .fwm__out-s { fill: var(--vx-coral); }
    &--advisory rect { stroke: var(--vx-sand-amber); }
    &--advisory .fwm__out-s { fill: var(--vx-sand-amber); }
}

@keyframes fwm-fade {
    from { opacity: 0; }
    to { opacity: 1; }
}

.fwm__note { max-width: 72ch; margin: 8px 0 0; font-size: 0.95rem; line-height: 1.65; color: mk.bone(80%); }

@media (prefers-reduced-motion: reduce) {
    .fwm__dot, .fwm__out { animation-duration: 0.01s; animation-delay: 0s !important; }
}
</style>
