<script setup lang="ts">
/**
 * The three signal classes as a set of scales. Add the page's own example
 * signals and the beam tips: evidence decides on its own, a trigger never does
 * alone, context weighs nothing. The rules, including the one stated trigger
 * combination, are pure functions in src/shared/malscan-verdict.ts.
 */
import { computed, ref } from 'vue'
import {
    MALSCAN_SIGNALS,
    SIGNAL_CLASSES,
    scaleTilt,
    verdictFor,
    type MalscanSignal,
    type SignalClass,
    type Verdict,
} from '@shared/malscan-verdict'

const emit = defineEmits<{
    change: [malicious: boolean]
}>()

const selected = ref<string[]>(['entropy', 'plain-http'])

const verdict = computed<Verdict>(() => verdictFor(selected.value))
const tilt = computed<number>(() => scaleTilt(verdict.value))

interface Tray {
    klass: SignalClass
    name: string
    rule: string
    signals: MalscanSignal[]
}

const trays = computed<Tray[]>(() => SIGNAL_CLASSES.map(c => ({
    klass: c.klass,
    name: c.name,
    rule: c.rule,
    signals: MALSCAN_SIGNALS.filter(s => s.klass === c.klass),
})))

const isOn = (id: string): boolean => selected.value.includes(id)

const toggle = (id: string): void => {
    selected.value = isOn(id) ? selected.value.filter(s => s !== id) : [...selected.value, id]
    emit('change', verdict.value.malicious)
}

const reset = (): void => {
    selected.value = []
}

const contextLine = computed<string>(() =>
    `${verdict.value.context} context ${verdict.value.context === 1 ? 'signal' : 'signals'} recorded, weight 0`,
)

const label = computed<string>(() =>
    `Verdict: ${verdict.value.malicious ? 'malicious' : 'none'}. ${verdict.value.evidence} evidence, ${verdict.value.trigger} trigger, ${verdict.value.context} context signals.`,
)
</script>

<template>
    <div class="mvs">
        <div class="mvs__tray">
            <div
                v-for="t in trays"
                :key="t.klass"
                class="mvs__group"
            >
                <h3 :class="`mvs__h mvs__h--${t.klass}`">
                    {{ t.name }} · {{ t.rule.toLowerCase() }}
                </h3>
                <div
                    class="mvs__chips"
                    :class="`mvs__chips--${t.klass}`"
                    role="group"
                    :aria-label="`${t.name} signals`"
                >
                    <button
                        v-for="s in t.signals"
                        :key="s.id"
                        type="button"
                        :class="{ 'is-on': isOn(s.id) }"
                        :aria-pressed="isOn(s.id)"
                        @click="toggle(s.id)"
                    >
                        <i aria-hidden="true">{{ isOn(s.id) ? '✓' : '+' }}</i>{{ s.label }}
                    </button>
                </div>
            </div>
            <button
                type="button"
                class="mvs__reset"
                @click="reset"
            >
                Clear the signals
            </button>
        </div>

        <div>
            <svg
                class="mvs__scale"
                viewBox="0 0 600 330"
                role="img"
                :aria-label="label"
            >
                <line
                    class="post"
                    x1="300"
                    y1="120"
                    x2="300"
                    y2="300"
                />
                <rect
                    class="foot"
                    x="240"
                    y="296"
                    width="120"
                    height="14"
                    rx="4"
                />
                <g
                    class="beam"
                    :style="{ transform: `rotate(${tilt}deg)` }"
                >
                    <line
                        class="arm"
                        x1="80"
                        y1="120"
                        x2="520"
                        y2="120"
                    />
                    <path
                        class="pan"
                        d="M 30 190 L 130 190 L 115 215 L 45 215 Z"
                    />
                    <line
                        class="cord"
                        x1="80"
                        y1="120"
                        x2="45"
                        y2="190"
                    />
                    <line
                        class="cord"
                        x1="80"
                        y1="120"
                        x2="115"
                        y2="190"
                    />
                    <text
                        class="m ev"
                        x="80"
                        y="244"
                        text-anchor="middle"
                    >{{ verdict.evidence }} evidence</text>
                    <text
                        class="m tr"
                        x="80"
                        y="262"
                        text-anchor="middle"
                    >{{ verdict.trigger }} trigger</text>
                    <path
                        class="pan"
                        d="M 470 190 L 570 190 L 555 215 L 485 215 Z"
                    />
                    <line
                        class="cord"
                        x1="520"
                        y1="120"
                        x2="485"
                        y2="190"
                    />
                    <line
                        class="cord"
                        x1="520"
                        y1="120"
                        x2="555"
                        y2="190"
                    />
                    <text
                        class="m mu"
                        x="520"
                        y="244"
                        text-anchor="middle"
                    >benign until</text>
                    <text
                        class="m mu"
                        x="520"
                        y="262"
                        text-anchor="middle"
                    >proven otherwise</text>
                </g>
                <circle
                    class="pivot"
                    cx="300"
                    cy="120"
                    r="9"
                />
                <rect
                    class="vb"
                    :class="verdict.malicious ? 'mal' : 'none'"
                    x="170"
                    y="14"
                    width="260"
                    height="64"
                    rx="10"
                />
                <text
                    class="vt"
                    :class="verdict.malicious ? 'mal' : 'none'"
                    x="300"
                    y="54"
                    text-anchor="middle"
                >{{ verdict.malicious ? '✕ Malicious' : 'No verdict' }}</text>
                <text
                    class="m mu"
                    x="300"
                    y="290"
                    text-anchor="middle"
                >{{ contextLine }}</text>
            </svg>
            <p
                class="mvs__why"
                aria-live="polite"
            >
                {{ verdict.reason }}
            </p>
        </div>
    </div>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;

// Drawn on a cream band. Evidence is coral and triggers are sand-amber; both are
// named in their group heading, and the verdict is a word, so colour is never alone.
$coral-text: color-mix(in srgb, var(--vx-coral) 62%, var(--vx-ink));
$amber-text: color-mix(in srgb, var(--vx-sand-amber) 55%, var(--vx-ink));

.mvs {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    gap: 36px;
    align-items: start;
    margin-top: 40px;
    text-align: left;
}

.mvs__group + .mvs__group { margin-top: 18px; }

.mvs__h {
    font-family: mk.$mono;
    font-size: 12px;
    font-weight: 400;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    margin: 0 0 8px;

    &--evidence { color: $coral-text; }
    &--trigger { color: $amber-text; }
    &--context { color: var(--vx-fg-muted); }
}

.mvs__chips {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;

    button {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        min-height: 40px;
        padding: 0 14px;
        border-radius: 999px;
        border: 1px solid mk.$hair;
        background: var(--vx-white);
        color: var(--vx-ink);
        font-family: mk.$sans;
        font-size: 13px;
        cursor: pointer;

        i { font-style: normal; font-family: mk.$mono; font-size: 12px; opacity: 0.7; }
        &:hover { box-shadow: var(--shadow-pop); }
        &:focus-visible { outline: 2px solid var(--vx-mint-strong); outline-offset: 2px; }
    }

    &--evidence button.is-on { background: color-mix(in srgb, var(--vx-coral) 14%, var(--vx-white)); border-color: var(--vx-coral); }
    &--trigger button.is-on { background: color-mix(in srgb, var(--vx-sand-amber) 16%, var(--vx-white)); border-color: var(--vx-sand-amber); }
    &--context button.is-on { background: var(--vx-ink-05); border-color: var(--vx-ink); }
}

.mvs__reset {
    margin-top: 14px;
    padding: 6px 0;
    border: 0;
    background: transparent;
    color: mk.$mint-on-light;
    font-family: mk.$sans;
    font-size: 13px;
    font-weight: 600;
    text-decoration: underline;
    text-underline-offset: 3px;
    cursor: pointer;

    &:hover { color: var(--vx-ink); }
    &:focus-visible { outline: 2px solid var(--vx-mint-strong); outline-offset: 2px; }
}

.mvs__scale {
    width: 100%;
    height: auto;
    display: block;
    overflow: visible;

    text { font-family: mk.$sans; fill: var(--vx-ink); font-size: 12px; }
    .m { font-family: mk.$mono; }
    .mu { fill: var(--vx-fg-muted); }
    .ev { fill: $coral-text; }
    .tr { fill: $amber-text; }
    .post { stroke: mk.ink(30%); stroke-width: 3; }
    .foot { fill: mk.ink(20%); }
    .arm { stroke: var(--vx-ink); stroke-width: 4; stroke-linecap: round; }
    .cord { stroke: mk.ink(30%); }
    .pan { fill: var(--vx-white); stroke: mk.ink(30%); }
    .pivot { fill: var(--vx-mint-strong); }
    .beam { transform-origin: 300px 120px; transition: transform 0.6s cubic-bezier(0.3, 1.4, 0.5, 1); }
    .vb { transition: fill 0.3s, stroke 0.3s; }
    .vb.mal { fill: color-mix(in srgb, var(--vx-coral) 14%, var(--vx-white)); stroke: var(--vx-coral); }
    .vb.none { fill: var(--vx-white); stroke: mk.ink(30%); }
    .vt { font-family: mk.$display; font-size: 22px; font-weight: 400; }
    .vt.mal { fill: $coral-text; }
    .vt.none { fill: var(--vx-ink); }
}

@media (prefers-reduced-motion: reduce) {
    .mvs__scale .beam { transition: none; }
}

.mvs__why {
    margin: 16px 0 0;
    padding: 16px 18px;
    border-radius: 12px;
    border: 1px solid mk.$hair-soft;
    background: var(--vx-white);
    font-size: 15px;
    line-height: 1.6;
    color: var(--vx-fg-muted);
}

@media (max-width: mk.$bp-md) {
    .mvs { grid-template-columns: 1fr; }
}
</style>
