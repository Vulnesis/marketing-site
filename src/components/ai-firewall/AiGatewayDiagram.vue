<script setup lang="ts">
/**
 * "Every LLM call, through one gateway", the AI Firewall's shape in one image.
 *
 * Consumers on the left, the gateway and its policy stack in the middle, the
 * thirteen upstream providers on the right (Kiro, signed in rather than keyed, is the
 * thirteenth) and four wire surfaces. Two layouts share the same data: a
 * wide three-column one for desktop and a stacked one below 960px, swapped in
 * CSS so there is no layout-dependent JavaScript.
 *
 * The flow animation starts when the figure scrolls into view (and never, under
 * prefers-reduced-motion), matching the reveal behaviour of the pages it sits on.
 */
import { onBeforeUnmount, onMounted, ref } from 'vue'
import BrandGlyph from '@/components/common/BrandGlyph.vue'
import { AI_MARK_BASE } from '@shared/ai-marks'

const root = ref<HTMLElement | null>(null)
const live = ref(false)
let observer: IntersectionObserver | null = null

onMounted(() => {
    if (!root.value) return

    observer = new IntersectionObserver(entries => {
        for (const entry of entries) {
            if (!entry.isIntersecting) continue
            live.value = true
            observer?.disconnect()
        }
    }, { threshold: 0.2 })

    observer.observe(root.value)
})

onBeforeUnmount(() => observer?.disconnect())

// Kiro has no entry in the inline brand-mark set (scripts/extract-brand-marks.mjs), so its
// nodes draw the same SVG the console's ProviderMark uses, as an <image>.
const KIRO_MARK = `${AI_MARK_BASE}/kiro.svg`

const clients: { id: string; label: string; wire: string; img?: string }[] = [
    { id: 'openai', label: 'OpenAI SDKs', wire: 'chat' },
    { id: 'langchain', label: 'LangChain', wire: 'chat' },
    { id: 'codex', label: 'Codex CLI', wire: 'responses' },
    { id: 'claude', label: 'Claude Code', wire: 'messages' },
    { id: 'kiro-ide', label: 'Kiro IDE', wire: 'kiro', img: KIRO_MARK },
    { id: 'curl', label: 'curl, anything else', wire: 'chat' },
]

const wires = ['chat', 'responses', 'messages', 'kiro']

const stack = [
    { title: 'Provider policy', detail: 'allow / deny per vendor' },
    { title: 'Model allow / deny', detail: '/v1/models filtered to policy' },
    { title: 'Guardrails', detail: 'RE2 blocked patterns, priority order' },
    { title: 'PII redaction', detail: 'email · card · SSN · phone' },
    { title: 'BYOK vault', detail: 'KMS decrypt, just in time' },
]

const providers: { id: string; name: string; img?: string }[] = [
    { id: 'openai', name: 'OpenAI' },
    { id: 'anthropic', name: 'Anthropic' },
    { id: 'mistral', name: 'Mistral' },
    { id: 'groq', name: 'Groq' },
    { id: 'deepseek', name: 'DeepSeek' },
    { id: 'xai', name: 'xAI' },
    { id: 'openrouter', name: 'OpenRouter' },
    { id: 'together', name: 'Together AI' },
    { id: 'fireworks', name: 'Fireworks AI' },
    { id: 'alibaba', name: 'Alibaba Cloud' },
    { id: 'moonshot', name: 'Moonshot AI' },
    { id: 'minimax', name: 'MiniMax' },
    { id: 'kiro', name: 'Kiro', img: KIRO_MARK },
]

// ── Wide layout (1200 × 640) ───────────────────────────────────────────────
const W = { clientX: 34, clientW: 202, clientH: 54, clientY0: 96, clientStep: 70 }
const slab = { x: 430, y: 78, w: 340, h: 474 }
// Thirteen providers in two columns is seven rows; h 46 and gapY 8 keep the last row
// (y 92 + 6 * 54 + 46 = 462) clear of the verdict box at y 478.
const P = { x: 828, w: 163, h: 46, gapX: 10, gapY: 8, y0: 92, cols: 2 }
const PROVIDER_ROWS = Math.ceil(13 / P.cols)
const LANE = { x: 13, w: 74, step: 80 }

const clientY = (i: number) => W.clientY0 + i * W.clientStep
const provX = (i: number) => P.x + (i % P.cols) * (P.w + P.gapX)
const provY = (i: number) => P.y0 + Math.floor(i / P.cols) * (P.h + P.gapY)
const stackY = (i: number) => 214 + i * 56

// Consumers converge on the gateway's left edge; providers fan out from its right.
const inPath = (i: number) => {
    const y = clientY(i) + W.clientH / 2
    const target = 250 + i * 22

    return `M ${W.clientX + W.clientW} ${y} C 320 ${y}, 350 ${target}, ${slab.x} ${target}`
}

const outPath = (i: number) => {
    const y = provY(i * P.cols) + P.h / 2
    const source = 250 + i * 18

    return `M ${slab.x + slab.w} ${source} C 800 ${source}, 800 ${y}, ${P.x} ${y}`
}

const blockedPath = 'M 600 552 C 600 606, 520 612, 430 612 L 300 612'

// ── Stacked layout (400 × 1140), used below 960px ──────────────────────────
const S = {
    clientW: 185, clientH: 46, clientGap: 10, clientY0: 50,
    slabY: 254, slabH: 440,
    provW: 185, provH: 46, provGap: 10, provY0: 748,

    // Seven provider rows end at 748 + 6 * 56 + 46 = 1130, so the verdict sits at 1140.
    verdictY: 1140, height: 1196,
}

const sClientX = (i: number) => 10 + (i % 2) * (S.clientW + S.clientGap)
const sClientY = (i: number) => S.clientY0 + Math.floor(i / 2) * (S.clientH + S.clientGap)
const sProvX = (i: number) => 10 + (i % 2) * (S.provW + S.provGap)
const sProvY = (i: number) => S.provY0 + Math.floor(i / 2) * (S.provH + S.provGap)
const sStackY = (i: number) => 358 + i * 52
</script>

<template>
    <figure ref="root" class="gw" :class="{ 'is-live': live }">
        <!-- Wide -->
        <svg
            class="gw__svg gw__svg--wide"
            viewBox="0 0 1200 640"
            role="img"
            aria-labelledby="aigw-title aigw-desc"
            preserveAspectRatio="xMidYMid meet"
        >
            <title id="aigw-title">The Vulnesis AI Firewall between your clients and thirteen LLM providers</title>
            <desc id="aigw-desc">
                OpenAI SDKs, LangChain, Codex CLI, Claude Code, Kiro IDE and curl send requests to the Vulnesis
                gateway, which applies provider policy, model allow and deny lists, regex guardrails,
                PII redaction and a KMS-encrypted key vault before forwarding to OpenAI, Anthropic,
                Mistral, Groq, DeepSeek, xAI, OpenRouter, Together AI, Fireworks AI, Alibaba Cloud,
                Moonshot AI, MiniMax or Kiro. Requests that fail policy are returned to the caller as a 403.
            </desc>

            <text class="gw__rail-label" x="135" y="56" text-anchor="middle">Consumers</text>
            <text class="gw__rail-label" x="600" y="56" text-anchor="middle">Vulnesis AI Firewall</text>
            <text class="gw__rail-label" x="996" y="56" text-anchor="middle">Upstream providers</text>

            <!-- Connectors -->
            <g class="gw__wires">
                <template v-for="(c, i) in clients" :key="`in-${c.id}`">
                    <path class="gw__wire" :d="inPath(i)" />
                    <path class="gw__pulse" :d="inPath(i)" pathLength="600" :style="{ animationDelay: `${i * 0.35}s` }" />
                </template>
                <template v-for="i in PROVIDER_ROWS" :key="`out-${i}`">
                    <path class="gw__wire" :d="outPath(i - 1)" />
                    <path
                        class="gw__pulse gw__pulse--out"
                        :d="outPath(i - 1)"
                        pathLength="600"
                        :style="{ animationDelay: `${1.1 + i * 0.22}s` }"
                    />
                </template>
                <path class="gw__wire gw__wire--blocked" :d="blockedPath" />
                <path class="gw__pulse gw__pulse--blocked" :d="blockedPath" pathLength="600" />
            </g>

            <!-- Consumers -->
            <g
                v-for="(c, i) in clients"
                :key="c.id"
                class="gw__node"
            >
                <rect :x="W.clientX" :y="clientY(i)" :width="W.clientW" :height="W.clientH" rx="11" />
                <image v-if="c.img" :href="c.img" :x="W.clientX + 15" :y="clientY(i) + 16" width="22" height="22" />
                <BrandGlyph v-else :id="c.id" :x="W.clientX + 15" :y="clientY(i) + 16" :size="22" />
                <text class="gw__node-label" :x="W.clientX + 49" :y="clientY(i) + 25">{{ c.label }}</text>
                <text class="gw__node-sub" :x="W.clientX + 49" :y="clientY(i) + 40">{{ c.wire }}</text>
            </g>
            <text class="gw__note" :x="W.clientX + 2" :y="clientY(clients.length) + 22">
                one base_url change · nothing else
            </text>

            <!-- Gateway -->
            <g class="gw__slab">
                <rect :x="slab.x" :y="slab.y" :width="slab.w" :height="slab.h" rx="20" />
                <line :x1="slab.x" :y1="slab.y + 46" :x2="slab.x + slab.w" :y2="slab.y + 46" />
                <circle class="gw__slab-dot" :cx="slab.x + 22" :cy="slab.y + 24" r="4" />
                <text class="gw__slab-host" :x="slab.x + 36" :y="slab.y + 29">guardrails.vulnes.is</text>

                <g class="gw__lanes">
                    <template v-for="(w, i) in wires" :key="w">
                        <rect :x="slab.x + LANE.x + i * LANE.step" :y="slab.y + 62" :width="LANE.w" height="32" rx="8" />
                        <text :x="slab.x + LANE.x + LANE.w / 2 + i * LANE.step" :y="slab.y + 83" text-anchor="middle">{{ w }}</text>
                    </template>
                </g>

                <g class="gw__stack">
                    <template v-for="(s, i) in stack" :key="s.title">
                        <rect :x="slab.x + 16" :y="stackY(i)" :width="slab.w - 32" height="46" rx="9" />
                        <text class="gw__stack-title" :x="slab.x + 32" :y="stackY(i) + 20">{{ s.title }}</text>
                        <text class="gw__stack-detail" :x="slab.x + 32" :y="stackY(i) + 36">{{ s.detail }}</text>
                    </template>
                </g>

                <text class="gw__slab-foot" :x="slab.x + 16" :y="slab.y + 434">0 prompts logged · streaming relayed untouched</text>
            </g>

            <!-- Providers -->
            <g
                v-for="(p, i) in providers"
                :key="p.id"
                class="gw__node gw__node--provider"
            >
                <rect :x="provX(i)" :y="provY(i)" :width="P.w" :height="P.h" rx="11" />
                <image v-if="p.img" :href="p.img" :x="provX(i) + 14" :y="provY(i) + 12" width="22" height="22" />
                <BrandGlyph v-else :id="p.id" :x="provX(i) + 14" :y="provY(i) + 12" :size="22" />
                <text class="gw__node-label" :x="provX(i) + 48" :y="provY(i) + 28">{{ p.name }}</text>
            </g>

            <g class="gw__verdict gw__verdict--ok">
                <rect :x="P.x" y="478" :width="P.w * 2 + P.gapX" height="44" rx="11" />
                <text :x="P.x + 18" y="506">✓ forwarded with your own vaulted key</text>
            </g>
            <text class="gw__verdict-text gw__verdict-text--blocked" x="292" y="617" text-anchor="end">
                ✗ 403 policy_violation, never reaches the provider
            </text>
        </svg>

        <!-- Stacked -->
        <svg
            class="gw__svg gw__svg--stacked"
            :viewBox="`0 0 400 ${S.height}`"
            role="img"
            aria-hidden="true"
            focusable="false"
            preserveAspectRatio="xMidYMid meet"
        >
            <text class="gw__rail-label" x="200" y="26" text-anchor="middle">Consumers</text>

            <g
                v-for="(c, i) in clients"
                :key="`s-${c.id}`"
                class="gw__node"
            >
                <rect :x="sClientX(i)" :y="sClientY(i)" :width="S.clientW" :height="S.clientH" rx="10" />
                <image v-if="c.img" :href="c.img" :x="sClientX(i) + 12" :y="sClientY(i) + 13" width="20" height="20" />
                <BrandGlyph v-else :id="c.id" :x="sClientX(i) + 12" :y="sClientY(i) + 13" :size="20" />
                <text class="gw__node-label" :x="sClientX(i) + 42" :y="sClientY(i) + 28">{{ c.label }}</text>
            </g>

            <g class="gw__wires">
                <path class="gw__wire" d="M 200 218 L 200 246" />
                <path class="gw__pulse" d="M 200 218 L 200 246" pathLength="600" />
                <path class="gw__wire" d="M 200 700 L 200 722" />
                <path class="gw__pulse gw__pulse--out" d="M 200 700 L 200 722" pathLength="600" style="animation-delay: 0.8s" />
            </g>

            <g class="gw__slab">
                <rect x="10" :y="S.slabY" width="380" :height="S.slabH" rx="18" />
                <line x1="10" :y1="S.slabY + 44" x2="390" :y2="S.slabY + 44" />
                <circle class="gw__slab-dot" cx="32" :cy="S.slabY + 23" r="4" />
                <text class="gw__slab-host" x="46" :y="S.slabY + 28">guardrails.vulnes.is</text>

                <g class="gw__lanes">
                    <template v-for="(w, i) in wires" :key="`s-${w}`">
                        <rect :x="20 + i * 90" :y="S.slabY + 58" width="84" height="30" rx="8" />
                        <text :x="62 + i * 90" :y="S.slabY + 78" text-anchor="middle">{{ w }}</text>
                    </template>
                </g>

                <g class="gw__stack">
                    <template v-for="(s, i) in stack" :key="`s-${s.title}`">
                        <rect x="20" :y="sStackY(i)" width="360" height="44" rx="9" />
                        <text class="gw__stack-title" x="34" :y="sStackY(i) + 19">{{ s.title }}</text>
                        <text class="gw__stack-detail" x="34" :y="sStackY(i) + 34">{{ s.detail }}</text>
                    </template>
                </g>

                <text class="gw__slab-foot" x="20" :y="S.slabY + 418">0 prompts logged · 403 on a policy miss</text>
            </g>

            <text class="gw__rail-label" x="200" y="740" text-anchor="middle">Upstream providers</text>

            <g
                v-for="(p, i) in providers"
                :key="`s-${p.id}`"
                class="gw__node gw__node--provider"
            >
                <rect :x="sProvX(i)" :y="sProvY(i)" :width="S.provW" :height="S.provH" rx="10" />
                <image v-if="p.img" :href="p.img" :x="sProvX(i) + 12" :y="sProvY(i) + 13" width="20" height="20" />
                <BrandGlyph v-else :id="p.id" :x="sProvX(i) + 12" :y="sProvY(i) + 13" :size="20" />
                <text class="gw__node-label" :x="sProvX(i) + 42" :y="sProvY(i) + 28">{{ p.name }}</text>
            </g>

            <g class="gw__verdict gw__verdict--ok">
                <rect x="10" :y="S.verdictY" width="380" height="42" rx="10" />
                <text x="28" :y="S.verdictY + 27">✓ forwarded with your own vaulted key</text>
            </g>
        </svg>

        <figcaption class="gw__caption">
            One gateway, thirteen providers, four wire surfaces. Provider keys stay in a KMS-encrypted
            vault; policy runs before anything leaves your perimeter.
        </figcaption>
    </figure>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;

// Drawn for the ink band of /features/ai-firewall, so every colour is an on-dark brand token.
$mono: mk.$mono;
$sans: mk.$sans;
$ok: var(--vx-mint-light);
$blocked: var(--vx-coral);

.gw {
    margin: 0;
    width: 100%;
}

.gw__svg {
    width: 100%;
    height: auto;
    display: block;
    overflow: visible;
}

.gw__svg--stacked { display: none; }

@media (max-width: mk.$bp-md) {
    .gw__svg--wide { display: none; }
    .gw__svg--stacked { display: block; }
}

.gw__rail-label {
    font-family: $mono;
    font-size: 12px;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    fill: mk.$on-dark-faint;
}

// ── Nodes ──────────────────────────────────────────────────────────────────
.gw__node {
    rect {
        fill: mk.bone(5%);
        stroke: var(--vx-hairline-on-dark);
        stroke-width: 1;
    }
    &--provider rect {
        fill: mk.mint(6%);
        stroke: mk.mint(24%);
    }
}

.gw__node-label {
    font-family: $sans;
    font-size: 13px;
    font-weight: 600;
    fill: var(--vx-cream);
}

.gw__node-sub {
    font-family: $mono;
    font-size: 10px;
    fill: mk.$on-dark-faint;
}

.gw__note {
    font-family: $mono;
    font-size: 11px;
    fill: var(--vx-mint);
}

// ── Gateway slab ───────────────────────────────────────────────────────────
.gw__slab {
    > rect {
        fill: mk.mint(5%);
        stroke: mk.mint(45%);
        stroke-width: 1.5;
    }
    line { stroke: mk.mint(25%); stroke-width: 1; }
}

.gw__slab-dot { fill: var(--vx-mint); }

.gw__slab-host {
    font-family: $mono;
    font-size: 12px;
    fill: var(--vx-mint);
}

.gw__slab-foot {
    font-family: $mono;
    font-size: 10.5px;
    fill: mk.$on-dark-faint;
}

.gw__lanes {
    rect {
        fill: mk.mint(12%);
        stroke: mk.mint(40%);
    }
    text {
        font-family: $mono;
        font-size: 12px;
        font-weight: 500;
        fill: var(--vx-mint);
    }
}

.gw__stack {
    rect {
        fill: mk.bone(4%);
        stroke: var(--vx-hairline-on-dark);
    }
}

.gw__stack-title {
    font-family: $sans;
    font-size: 12.5px;
    font-weight: 600;
    fill: var(--vx-white);
}

.gw__stack-detail {
    font-family: $mono;
    font-size: 10px;
    fill: mk.$on-dark-faint;
}

// ── Verdicts (each carries a glyph as well as its colour) ──────────────────
.gw__verdict--ok {
    rect {
        fill: color-mix(in srgb, #{$ok} 9%, transparent);
        stroke: color-mix(in srgb, #{$ok} 40%, transparent);
    }
    text {
        font-family: $mono;
        font-size: 12px;
        fill: $ok;
    }
}

.gw__verdict-text--blocked {
    font-family: $mono;
    font-size: 12px;
    fill: $blocked;
}

// ── Wires ──────────────────────────────────────────────────────────────────
.gw__wire {
    fill: none;
    stroke: mk.bone(16%);
    stroke-width: 1.4;
    &--blocked {
        stroke: color-mix(in srgb, #{$blocked} 30%, transparent);
        stroke-dasharray: 5 6;
    }
}

.gw__pulse {
    fill: none;
    stroke: var(--vx-mint);
    stroke-width: 2.2;
    stroke-linecap: round;
    stroke-dasharray: 16 584;
    stroke-dashoffset: 600;
    opacity: 0;
    &--blocked { stroke: $blocked; }
}

// Motion is opt-in: it starts only once the figure has scrolled into view.
.gw.is-live .gw__pulse {
    opacity: 1;
    animation: gw-flow 3.4s linear infinite;
}

.gw.is-live .gw__pulse--blocked { animation-duration: 4.6s; animation-delay: 2s; }

@keyframes gw-flow {
    from { stroke-dashoffset: 600; }
    to { stroke-dashoffset: 0; }
}

@media (prefers-reduced-motion: reduce) {
    .gw.is-live .gw__pulse { animation: none; opacity: 0; }
}

.gw__caption {
    margin-top: 16px;
    font-family: $sans;
    font-size: 14px;
    line-height: 1.6;
    color: mk.$on-dark-faint;
    text-align: center;
    max-width: 680px;
    margin-inline: auto;
}
</style>
