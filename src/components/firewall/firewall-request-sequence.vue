<script setup lang="ts">
// One go get, start to finish, as a sequence diagram: your machine, the
// firewall, the Vulnesis VDB and the upstream mirror, with the pass and block
// branches. Messages draw in order once the figure scrolls into view; under
// prefers-reduced-motion they are drawn at once.
import { onBeforeUnmount, onMounted, ref } from 'vue'

const root = ref<HTMLElement | null>(null)
const live = ref<boolean>(false)
let observer: IntersectionObserver | null = null

onMounted(() => {
    if (!root.value) return
    observer = new IntersectionObserver(entries => {
        if (entries.some(e => e.isIntersecting)) {
            live.value = true
            observer?.disconnect()
        }
    }, { threshold: 0.2 })
    observer.observe(root.value)
})

onBeforeUnmount(() => observer?.disconnect())

interface Lane { x: number; title: string; sub: string; firewall?: boolean }

const lanes: Lane[] = [
    { x: 150, title: 'Your machine', sub: 'go get · go mod tidy' },
    { x: 470, title: 'packages.vulnes.is', sub: 'the firewall', firewall: true },
    { x: 790, title: 'Vulnesis VDB', sub: 'CVEs, exploits, malware' },
    { x: 1070, title: 'Upstream mirror', sub: 'proxy.golang.org' },
]

type Tone = 'flow' | 'ok' | 'bad'

interface Message { from: number; to: number; y: number; label: string; tone: Tone; delay: number }

const messages: Message[] = [
    { from: 150, to: 470, y: 130, label: '1  GET module@version, HMAC-SHA256 signed', tone: 'flow', delay: 0 },
    { from: 470, to: 790, y: 214, label: '3  check against your 12 controls', tone: 'flow', delay: 1 },
    { from: 790, to: 470, y: 262, label: '4  verdict and the reason', tone: 'flow', delay: 1.8 },
    { from: 470, to: 1070, y: 340, label: '5  fetch from the mirror', tone: 'ok', delay: 2.6 },
    { from: 1070, to: 150, y: 376, label: '6  module streamed back unmodified', tone: 'ok', delay: 3.3 },
    { from: 470, to: 150, y: 458, label: '5  403 with a JSON reason, nothing fetched', tone: 'bad', delay: 4.1 },
]

const linePath = (m: Message): string => {
    const end = m.to > m.from ? m.to - 8 : m.to + 8

    return `M ${m.from} ${m.y} L ${end} ${m.y}`
}

const headPath = (m: Message): string =>
    m.to > m.from
        ? `M ${m.to - 8} ${m.y - 5} L ${m.to} ${m.y} L ${m.to - 8} ${m.y + 5} Z`
        : `M ${m.to + 8} ${m.y - 5} L ${m.to} ${m.y} L ${m.to + 8} ${m.y + 5} Z`

const labelX = (m: Message): number => (m.from + m.to) / 2
</script>

<template>
    <figure
        ref="root"
        class="fws"
        :class="{ 'is-live': live }"
    >
        <svg
            class="fws__svg"
            viewBox="0 0 1200 560"
            role="img"
            aria-label="Sequence: go get is sent to packages.vulnes.is with an HMAC-SHA256 signature, which is verified. The firewall checks your twelve controls against the Vulnesis VDB and gets a verdict and reason. If every control passes it fetches from the upstream mirror and streams the module back unmodified. If any control fails it answers 403 with a JSON reason and fetches nothing. Every decision is written to the log."
        >
            <line
                v-for="l in lanes"
                :key="`ll-${l.x}`"
                class="fws__lifeline"
                :x1="l.x"
                y1="92"
                :x2="l.x"
                y2="540"
            />
            <g
                v-for="l in lanes"
                :key="`hd-${l.x}`"
                class="fws__head"
                :class="{ 'fws__head--fw': l.firewall }"
            >
                <rect :x="l.x - 110" y="24" width="220" height="64" rx="10" />
                <text :x="l.x" y="52">{{ l.title }}</text>
                <text class="fws__head-sub" :x="l.x" y="72">{{ l.sub }}</text>
            </g>
            <g class="fws__alt">
                <rect x="90" y="292" width="1050" height="104" rx="8" />
                <text x="104" y="312">if every control passes</text>
                <rect x="90" y="412" width="1050" height="64" rx="8" />
                <text x="104" y="432">if any control fails</text>
            </g>
            <g
                class="fws__note"
                style="--d: .6s"
            >
                <rect x="484" y="150" width="250" height="30" rx="6" />
                <text x="496" y="170">2  signature verified per request</text>
            </g>
            <g
                v-for="m in messages"
                :key="m.label"
                class="fws__msg"
                :class="`fws__msg--${m.tone}`"
                :style="{ '--d': `${m.delay}s` }"
            >
                <path :d="linePath(m)" />
                <path class="fws__arrow" :d="headPath(m)" />
                <text :x="labelX(m)" :y="m.y - 10">{{ m.label }}</text>
            </g>
            <g
                class="fws__note"
                style="--d: 4.8s"
            >
                <rect x="345" y="500" width="250" height="30" rx="6" />
                <text x="357" y="520">7  decision written to the log</text>
            </g>
        </svg>
    </figure>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;

.fws { margin: 0; }
.fws__svg { width: 100%; height: auto; display: block; }
.fws__lifeline { stroke: mk.bone(18%); stroke-dasharray: 4 6; }

.fws__head {
    rect { fill: mk.bone(5%); stroke: mk.bone(20%); }
    text { font-family: var(--font-sans); font-size: 14px; font-weight: 600; fill: var(--vx-bone); text-anchor: middle; }
    .fws__head-sub { font-family: var(--font-mono); font-size: 11px; font-weight: 400; fill: mk.bone(60%); }

    &--fw rect { fill: mk.mint(8%); stroke: mk.mint(50%); }
}

.fws__alt {
    rect { fill: none; stroke: mk.bone(22%); stroke-dasharray: 3 4; }
    text { font-family: var(--font-mono); font-size: 11px; fill: var(--vx-sand-amber); }
}

.fws__msg {
    path { fill: none; stroke: var(--vx-mint); stroke-width: 1.8; }
    .fws__arrow { fill: var(--vx-mint); stroke: none; }
    text { font-family: var(--font-mono); font-size: 12px; fill: var(--vx-bone); text-anchor: middle; }

    &--ok path { stroke: var(--vx-mint-light); }
    &--ok .fws__arrow { fill: var(--vx-mint-light); }
    &--ok text { fill: var(--vx-mint-light); }
    &--bad path { stroke: var(--vx-coral); }
    &--bad .fws__arrow { fill: var(--vx-coral); }
    &--bad text { fill: var(--vx-coral); }
}

.fws__note {
    rect { fill: var(--vx-sand-amber-15); stroke: color-mix(in srgb, var(--vx-sand-amber) 50%, transparent); }
    text { font-family: var(--font-mono); font-size: 11.5px; fill: var(--vx-sand-amber); }
}

// Before the figure is in view everything waits; once live, each message
// draws in turn and the cycle repeats so a reader arriving late still sees it.
.fws .fws__msg, .fws .fws__note { opacity: 0; }

.fws.is-live .fws__msg,
.fws.is-live .fws__note {
    animation: fws-cycle 9s ease infinite;
    animation-delay: var(--d);
}

@keyframes fws-cycle {
    0% { opacity: 0; }
    8%, 85% { opacity: 1; }
    100% { opacity: 0; }
}

@media (prefers-reduced-motion: reduce) {
    .fws .fws__msg, .fws .fws__note { opacity: 1; animation: none !important; }
}
</style>
