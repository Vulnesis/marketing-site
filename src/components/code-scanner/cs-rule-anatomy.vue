<script setup lang="ts">
// Anatomy of one SAST finding: the result in the middle, and the four
// classifications every built-in rule carries around it (CWE, CAPEC, ATT&CK, CWSS).
import { computed, ref } from 'vue'
import { SAST_SAMPLES, type SastSample } from '@shared/code-scanner-content'

const index = ref<number>(0)

const sample = computed<SastSample>(() => SAST_SAMPLES[index.value])

const sevClass = computed<string>(() => (sample.value.severity === 'CRIT' ? 'sev--crit' : 'sev--high'))

const label = computed<string>(() => `${sample.value.id} at ${sample.value.location}: ${sample.value.title}. ${sample.value.cwe}, ${sample.value.capec}, ATT&CK ${sample.value.attack}, CWSS ${sample.value.cwss}.`)

// The title is drawn on two lines inside the result card.
const titleLines = computed<[string, string]>(() => {
    const words = sample.value.title.split(' ')
    const half = Math.ceil(words.length / 2)

    return [words.slice(0, half).join(' '), words.slice(half).join(' ')]
})

interface Tax {
    key: string
    head: string
    value: string
    note: string
    x: number
    y: number
}

const tax = computed<Tax[]>(() => [
    { key: 'cwe', head: 'WEAKNESS · CWE', value: sample.value.cwe, note: 'the weakness catalogue your policy is written in', x: 20, y: 22 },
    { key: 'capec', head: 'ATTACK PATTERN · CAPEC', value: sample.value.capec, note: 'how it is attacked', x: 20, y: 302 },
    { key: 'attack', head: 'TECHNIQUE · MITRE ATT&CK', value: sample.value.attack, note: 'what a detection team watches for', x: 910, y: 22 },
    { key: 'cwss', head: 'SCORE · CWSS 1.0', value: sample.value.cwss, note: 'a published method, not a vendor number', x: 910, y: 302 },
])
</script>

<template>
    <div class="cs-anat">
        <div
            class="cs-anat__seg"
            role="group"
            aria-label="Finding"
        >
            <button
                v-for="(s, i) in SAST_SAMPLES"
                :key="s.id"
                type="button"
                :aria-pressed="index === i"
                @click="index = i"
            >
                {{ s.id }} · {{ s.language }}
            </button>
        </div>
        <svg
            class="cs-anat__svg"
            viewBox="0 0 1200 420"
            role="img"
            :aria-label="label"
        >
            <path
                class="lnk"
                d="M 450 170 C 360 170, 360 70, 290 70"
            />
            <path
                class="lnk"
                d="M 450 250 C 360 250, 360 350, 290 350"
            />
            <path
                class="lnk"
                d="M 750 170 C 840 170, 840 70, 910 70"
            />
            <path
                class="lnk"
                d="M 750 250 C 840 250, 840 350, 910 350"
            />
            <g
                v-for="t in tax"
                :key="t.key"
                class="tax"
            >
                <rect
                    :x="t.x"
                    :y="t.y"
                    width="270"
                    height="96"
                    rx="10"
                />
                <text
                    :x="t.x + 20"
                    :y="t.y + 30"
                    font-size="11"
                    class="m head"
                >{{ t.head }}</text>
                <text
                    class="m"
                    :x="t.x + 20"
                    :y="t.y + 62"
                    font-size="22"
                    font-weight="700"
                >{{ t.value }}</text>
                <text
                    class="m mu"
                    :x="t.x + 20"
                    :y="t.y + 84"
                    font-size="11"
                >{{ t.note }}</text>
            </g>
            <g class="core">
                <rect
                    x="450"
                    y="120"
                    width="300"
                    height="180"
                    rx="12"
                />
                <text
                    class="m"
                    x="472"
                    y="154"
                    font-size="12"
                    font-weight="700"
                    :class="sevClass"
                >{{ sample.severity }}</text>
                <text
                    x="728"
                    y="154"
                    font-size="12"
                    font-weight="700"
                    text-anchor="end"
                    class="m rid"
                >{{ sample.id }}</text>
                <text
                    x="472"
                    y="190"
                    font-size="12.5"
                    class="m loc"
                >{{ sample.location }}</text>
                <text
                    x="472"
                    y="222"
                    font-size="14"
                    font-weight="600"
                >{{ titleLines[0] }}</text>
                <text
                    x="472"
                    y="242"
                    font-size="14"
                    font-weight="600"
                >{{ titleLines[1] }}</text>
                <text
                    class="m mu"
                    x="472"
                    y="280"
                    font-size="11"
                >SARIF result · snippet attached</text>
            </g>
        </svg>
    </div>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;
@use "cs-svg" as cs;

.cs-anat__seg { @include cs.seg(false); margin: 30px 0 10px; }

// The four classifications sit on cream; the finding in the middle is a recessed
// ink card, like the terminal it came from.
.cs-anat__svg {
    @include cs.svg-light;

    .tax rect { fill: var(--vx-white); stroke: cs.$stroke-light; }
    .head { fill: mk.$mint-on-light; letter-spacing: 0.12em; }
    .core rect { fill: var(--vx-ink-3); stroke: var(--vx-mint-strong); stroke-width: 2; }
    .core text { fill: var(--vx-bone); }
    .core .mu { fill: mk.$on-dark-faint; }
    .core .rid { fill: var(--vx-mint); }
    .core .loc { fill: var(--vx-sand); }
    .core .sev--crit { fill: var(--vx-coral); }
    .core .sev--high { fill: var(--vx-sand-amber); }

    .lnk {
        fill: none;
        stroke: var(--vx-mint-strong);
        stroke-opacity: 0.7;
        stroke-width: 1.5;
        stroke-dasharray: 5 5;
        animation: cs-anat-dash 1.6s linear infinite;

        @media (prefers-reduced-motion: reduce) { animation: none; }
    }
}

@keyframes cs-anat-dash { to { stroke-dashoffset: -20; } }
</style>
