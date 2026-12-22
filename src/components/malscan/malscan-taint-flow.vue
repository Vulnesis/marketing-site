<script setup lang="ts">
/**
 * The same primitive, read two ways. Pick a behaviour and switch between the
 * benign and the qualified malicious reading: the diagram shows where the code
 * runs, what it does and what it reaches, and the taint edge appears only when
 * a payload reaches an executor or leaves the machine.
 *
 * Copy: DIFFERENTIATORS in src/shared/malscan-verdict.ts.
 */
import { computed, ref } from 'vue'
import { useInView } from '@/composables/useRevealOnScroll'
import { DIFFERENTIATORS, type Differentiator } from '@shared/malscan-verdict'

const emit = defineEmits<{
    select: [behaviour: string, malicious: boolean]
}>()

const root = ref<HTMLElement | null>(null)
const { live } = useInView(root, 0.2)

const index = ref<number>(2)
const malicious = ref<boolean>(true)

const current = computed<Differentiator>(() => DIFFERENTIATORS[index.value])
const sink = computed<string>(() => (malicious.value ? current.value.maliciousSink : current.value.benignSink))
const sinkNote = computed<string>(() => (malicious.value ? 'executor or egress' : 'data, not code'))

const label = computed<string>(() =>
    `${current.value.behaviour}, ${malicious.value ? `qualified malicious: ${current.value.malicious}` : `benign: ${current.value.benign}`}.`,
)

const pickBehaviour = (i: number): void => {
    index.value = i
    emit('select', DIFFERENTIATORS[i].behaviour, malicious.value)
}

const setReading = (bad: boolean): void => {
    malicious.value = bad
    emit('select', current.value.behaviour, bad)
}

interface Axis {
    name: string
    text: string
}

// The four axes the page names, each with the rule the page states for it.
const AXES: Axis[] = [
    { name: 'Where it runs', text: 'Dual use commands are evidence only on a surface that runs without user action, such as an install hook.' },
    { name: 'Obfuscation', text: 'Minified bundles are recognised by their source map and licence banner before obfuscation is considered.' },
    { name: 'Sends or fetches', text: 'A raw address, a paste site or an onion service as a source is what turns a download or a read into exfiltration.' },
    { name: 'Reputation', text: 'The typosquat check requires a compounding signal rather than name distance alone.' },
]
</script>

<template>
    <div
        ref="root"
        class="mtf"
        :class="{ 'is-live': live }"
    >
        <div
            class="mtf__seg"
            role="group"
            aria-label="Behaviour"
        >
            <button
                v-for="(d, i) in DIFFERENTIATORS"
                :key="d.behaviour"
                type="button"
                :class="{ 'is-on': index === i }"
                :aria-pressed="index === i"
                @click="pickBehaviour(i)"
            >
                {{ d.behaviour }}
            </button>
        </div>
        <div
            class="mtf__side"
            role="group"
            aria-label="Reading"
        >
            <button
                type="button"
                class="b"
                :class="{ 'is-on': !malicious }"
                :aria-pressed="!malicious"
                @click="setReading(false)"
            >
                ✓ Benign
            </button>
            <button
                type="button"
                class="m"
                :class="{ 'is-on': malicious }"
                :aria-pressed="malicious"
                @click="setReading(true)"
            >
                ✕ Qualified malicious
            </button>
        </div>

        <svg
            class="mtf__svg"
            viewBox="0 0 1200 220"
            role="img"
            :aria-label="label"
        >
            <rect
                class="nd src"
                x="20"
                y="80"
                width="250"
                height="70"
                rx="10"
            />
            <text
                class="t"
                x="40"
                y="110"
            >{{ current.source }}</text>
            <text
                class="m mu"
                x="40"
                y="132"
            >where it runs</text>
            <path
                class="wire"
                d="M 270 115 L 470 115"
            />
            <path
                class="tf"
                :class="{ bad: malicious }"
                d="M 270 115 L 470 115"
                pathLength="600"
            />
            <rect
                class="nd"
                x="470"
                y="80"
                width="260"
                height="70"
                rx="10"
            />
            <text
                class="t"
                x="490"
                y="110"
            >{{ current.operation }}</text>
            <text
                class="m mu"
                x="490"
                y="132"
            >{{ current.operationNote }}</text>
            <path
                class="wire"
                d="M 730 115 L 930 115"
            />
            <path
                class="tf"
                :class="{ bad: malicious }"
                d="M 730 115 L 930 115"
                pathLength="600"
                style="animation-delay: 0.9s"
            />
            <g :class="{ hide: !malicious }">
                <path
                    class="edge"
                    d="M 730 115 L 922 115"
                />
                <text
                    class="m edge-t"
                    x="830"
                    y="100"
                    text-anchor="middle"
                >taint edge</text>
            </g>
            <rect
                class="nd"
                :class="malicious ? 'bad' : 'okk'"
                x="930"
                y="80"
                width="250"
                height="70"
                rx="10"
            />
            <text
                class="t"
                x="950"
                y="110"
            >{{ sink }}</text>
            <text
                class="m mu"
                x="950"
                y="132"
            >{{ sinkNote }}</text>
        </svg>

        <div class="mtf__readings">
            <div
                class="b"
                :class="{ 'is-on': !malicious }"
            >
                <small>Benign</small>{{ current.benign }}.
            </div>
            <div
                class="m"
                :class="{ 'is-on': malicious }"
            >
                <small>Qualified malicious</small>{{ current.malicious }}.
            </div>
        </div>

        <ul class="mtf__axes">
            <li
                v-for="a in AXES"
                :key="a.name"
            >
                <b>{{ a.name }}</b>{{ a.text }}
            </li>
        </ul>
    </div>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;

.mtf { margin-top: 1.75rem; }

.mtf__seg {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 8px;
    margin-bottom: 10px;

    button {
        min-height: 46px;
        padding: 0 18px;
        border-radius: 6px;
        border: 1px solid mk.ink(28%);
        background: var(--vx-white);
        font-family: mk.$sans;
        font-size: 0.94rem;
        font-weight: 600;
        color: var(--vx-ink);
        cursor: pointer;

        &:hover { background: color-mix(in srgb, var(--vx-mint-strong) 8%, transparent); }
        &:focus-visible { outline: 2px solid mk.$mint-on-light; outline-offset: 2px; }
        &.is-on { background: var(--vx-ink); color: var(--vx-cream); border-color: var(--vx-ink); }
    }
}

.mtf__side {
    display: flex;
    justify-content: center;
    margin: 10px auto 20px;

    button {
        min-height: 42px;
        padding: 0 18px;
        border: 1px solid mk.ink(28%);
        background: var(--vx-white);
        font-family: mk.$sans;
        font-size: 0.9rem;
        font-weight: 600;
        color: var(--vx-ink);
        cursor: pointer;

        &:first-child { border-radius: 6px 0 0 6px; border-right: 0; }
        &:last-child { border-radius: 0 6px 6px 0; }
        &:focus-visible { outline: 2px solid mk.$mint-on-light; outline-offset: 2px; }
        &.b.is-on { background: color-mix(in srgb, var(--vx-mint) 18%, var(--vx-white)); color: mk.$mint-on-light; }
        &.m.is-on { background: color-mix(in srgb, var(--vx-coral) 10%, var(--vx-white)); color: color-mix(in srgb, var(--vx-coral) 62%, var(--vx-ink)); }
    }
}

.mtf__svg {
    width: 100%;
    height: auto;
    display: block;
    overflow: visible;

    text { font-family: mk.$sans; fill: var(--vx-ink); font-size: 12px; }
    .t { font-size: 14px; font-weight: 600; }
    .m { font-family: mk.$mono; font-size: 11px; }
    .mu { fill: var(--vx-fg-muted); }
    .nd { fill: var(--vx-white); stroke: mk.ink(28%); transition: fill 0.3s, stroke 0.3s; }
    .nd.src { stroke: var(--vx-ink); }
    .nd.okk { fill: color-mix(in srgb, var(--vx-mint) 18%, var(--vx-white)); stroke: mk.$mint-on-light; }
    .nd.bad { fill: color-mix(in srgb, var(--vx-coral) 10%, var(--vx-white)); stroke: var(--vx-coral); stroke-width: 2; }
    .wire { fill: none; stroke: mk.ink(28%); stroke-width: 1.4; }
    .tf { fill: none; stroke: mk.$mint-on-light; stroke-width: 2.6; stroke-linecap: round; stroke-dasharray: 16 584; stroke-dashoffset: 600; opacity: 0; }
    .tf.bad { stroke: var(--vx-coral); }
    .edge { stroke: var(--vx-coral); stroke-width: 3; fill: none; }
    .edge-t { fill: color-mix(in srgb, var(--vx-coral) 62%, var(--vx-ink)); }
    .hide { opacity: 0; }
}

.mtf.is-live .mtf__svg .tf { opacity: 1; animation: mtf-flow 2.6s linear infinite; }

@keyframes mtf-flow {
    from { stroke-dashoffset: 600; }
    to { stroke-dashoffset: 0; }
}

@media (prefers-reduced-motion: reduce) {
    .mtf.is-live .mtf__svg .tf { animation: none; opacity: 0; }
}

.mtf__readings {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 16px;
    margin-top: 18px;
    text-align: left;

    div {
        padding: 18px;
        border-radius: 10px;
        background: var(--vx-white);
        border: 1px solid mk.$hair;
        font-size: 0.94rem;
        line-height: 1.6;
        color: var(--vx-ink);
        transition: border-color 0.3s;
    }

    small { display: block; font-family: mk.$mono; font-size: 11px; letter-spacing: 0.12em; text-transform: uppercase; margin-bottom: 6px; }
    .b small { color: mk.$mint-on-light; }
    .m small { color: color-mix(in srgb, var(--vx-coral) 62%, var(--vx-ink)); }
    .b.is-on { border-color: mk.$mint-on-light; }
    .m.is-on { border-color: var(--vx-coral); }
}

.mtf__axes {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 10px;
    margin: 22px 0 0;
    padding: 0;
    list-style: none;
    text-align: left;

    li {
        padding: 14px;
        border-radius: 10px;
        border: 1px solid mk.$hair;
        background: var(--vx-cream);
        font-size: 0.88rem;
        line-height: 1.5;
        color: var(--vx-ink);
    }

    b { display: block; font-family: mk.$mono; font-size: 11px; letter-spacing: 0.12em; text-transform: uppercase; color: mk.$mint-on-light; margin-bottom: 4px; }
}

@media (max-width: mk.$bp-md) {
    .mtf__readings { grid-template-columns: 1fr; }
    .mtf__axes { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
</style>
