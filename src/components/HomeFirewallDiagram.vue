<script setup lang="ts">
/**
 * Package Firewall, AI Firewall and Access Broker on one control plane, the
 * homepage version of the gateway diagram. The three proxies share a policy story, so the homepage shows them in one
 * image rather than repeating the per-feature diagrams.
 *
 * The registry count comes from `packageFirewallEcosystems` so it tracks the
 * firewall rather than a hand-typed number, matching the rest of this page.
 *
 * Wide and stacked layouts share the data and are swapped in CSS; the flow
 * animation starts on scroll-in and is off under prefers-reduced-motion.
 */
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import BrandGlyph from '@/components/common/BrandGlyph.vue'
import { packageFirewallEcosystems } from '@/shared/package-firewall-config'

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
    }, { threshold: 0.15 })

    observer.observe(root.value)
})

onBeforeUnmount(() => observer?.disconnect())

const registryCount = computed(() => packageFirewallEcosystems.filter(eco => eco.id !== 'go-dev').length)

const aiClients = [
    { id: 'openai', label: 'OpenAI SDKs · LangChain' },
    { id: 'codex', label: 'Codex CLI' },
    { id: 'claude', label: 'Claude Code · Desktop' },
]

const pkgClients = [
    { id: 'npm', label: 'npm · yarn · pnpm' },
    { id: 'pypi', label: 'pip · uv · poetry' },
    { id: 'go', label: 'go get · cargo · mvn' },
    { id: 'oci', label: 'docker · apt · pacman' },
]

const aiLane = [
    { title: 'Provider & model policy', detail: 'allow / deny, /v1/models filtered' },
    { title: 'Guardrails & PII redaction', detail: 'RE2 patterns, block · redact · flag' },
    { title: 'Sealed context', detail: 'nonce + hash, forged blocks stripped' },
    { title: 'BYOK vault', detail: 'KMS ciphertext, 0 prompts logged' },
]

const pkgLane = [
    { title: 'Malware & threat actor', detail: 'known-bad versions never resolve' },
    { title: 'CVSS · EPSS · KEV · ESS', detail: 'your floor, exploited-in-the-wild first' },
    { title: 'Cooldown & Safe Harbour', detail: 'the nearest clean version instead' },
]

const brokerClients = [
    { id: 'person', label: 'People in a browser' },
    { id: 'terminal', label: 'Scripts · CI jobs' },
    { id: 'service', label: 'Services · agents' },
]

const brokerLane = [
    { title: 'Who is calling', detail: 'OpenID Connect, SAML, Tailscale, SSH' },
    { title: 'Authorisations', detail: 'every request, by method and path' },
    { title: 'Secret attached', detail: 'from the vault, never held by the caller' },
]

const brokerApps = [
    { id: 'window', name: 'Web apps' },
    { id: 'braces', name: 'APIs' },
    { id: 'chart', name: 'Dashboards' },
    { id: 'sliders', name: 'Admin tools' },
]

// Line icons on a 24 grid: a caller or an app of the customer's own has no brand mark.
const icons: Record<string, string> = {
    person: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8M4.5 20c.8-3.6 3.8-5.5 7.500-5.500s6.700 1.900 7.500 5.500',
    terminal: 'M3 5h18v14H3zM7 10l2.500 2L7 14M12.500 15H17',
    service: 'M4 4h16v6H4zM4 14h16v6H4zM8 7h.01M8 17h.01',
    window: 'M3 5h18v14H3zM3 9.500h18M6 7.250h.01',
    braces: 'M9 4C6 4 7.500 10 4.500 12 7.500 14 6 20 9 20M15 4c3 0 1.500 6 4.500 8-3 2-1.500 8-4.500 8',
    chart: 'M4 4v16h16M8.500 16v-4M13 16V7M17.500 16v-6',
    sliders: 'M4 8h9M17 8h3M4 16h3M11 16h9M15 6v4M9 14v4',
}

// Gateway providers in all (Kiro is the thirteenth); the diagram draws the first six.
const providerCount = 13

const providers = [
    { id: 'openai', name: 'OpenAI' },
    { id: 'anthropic', name: 'Anthropic' },
    { id: 'mistral', name: 'Mistral' },
    { id: 'groq', name: 'Groq' },
    { id: 'deepseek', name: 'DeepSeek' },
    { id: 'openrouter', name: 'OpenRouter' },
]

const registries = [
    { id: 'npm', name: 'npm' },
    { id: 'pypi', name: 'PyPI' },
    { id: 'cargo', name: 'Cargo' },
    { id: 'go', name: 'Go' },
    { id: 'maven', name: 'Maven' },
    { id: 'nuget', name: 'NuGet' },
    { id: 'oci', name: 'Docker' },
    { id: 'debian', name: 'Debian' },
]

// ── Wide layout (1200 × 820) ───────────────────────────────────────────────
const C = { x: 34, w: 208, h: 48, aiY0: 96, pkgY0: 316, brokerY0: 602, step: 58 }
const slab = { x: 430, y: 70, w: 340, h: 716 }
const T = { x: 828, w: 163, h: 46, gapX: 10, gapY: 10, provY0: 96, regY0: 322, appY0: 618, cols: 2 }

const aiClientY = (i: number) => C.aiY0 + i * C.step
const pkgClientY = (i: number) => C.pkgY0 + i * C.step
const tileX = (i: number) => T.x + (i % T.cols) * (T.w + T.gapX)
const provY = (i: number) => T.provY0 + Math.floor(i / T.cols) * (T.h + T.gapY)
const regY = (i: number) => T.regY0 + Math.floor(i / T.cols) * (T.h + T.gapY)
const brokerClientY = (i: number) => C.brokerY0 + i * C.step
const appY = (i: number) => T.appY0 + Math.floor(i / T.cols) * (T.h + T.gapY)
const aiLaneY = (i: number) => 140 + i * 42
const pkgLaneY = (i: number) => 380 + i * 52

const brokerLaneY = (i: number) => 614 + i * 52

const inPath = (y: number, target: number) =>
    `M ${C.x + C.w} ${y} C 320 ${y}, 350 ${target}, ${slab.x} ${target}`

const outPath = (source: number, y: number) =>
    `M ${slab.x + slab.w} ${source} C 800 ${source}, 800 ${y}, ${T.x} ${y}`

// ── Stacked layout (400 × 1674), used below 960px ──────────────────────────
const S = { w: 185, gap: 10, h: 44 }

const sTileX = (i: number) => 10 + (i % 2) * (S.w + S.gap)
const sRowY = (y0: number, i: number) => y0 + Math.floor(i / 2) * (S.h + S.gap)
</script>

<template>
    <figure ref="root" class="hfw" :class="{ 'is-live': live }">
        <!-- Wide -->
        <svg
            class="hfw__svg hfw__svg--wide"
            viewBox="0 0 1200 820"
            role="img"
            aria-labelledby="hfw-title hfw-desc"
            preserveAspectRatio="xMidYMid meet"
        >
            <title id="hfw-title">AI Firewall, Package Firewall and Access Broker on one Vulnesis control plane</title>
            <desc id="hfw-desc">
                LLM clients, package managers and the callers of your own apps all go through Vulnesis. The AI Firewall applies
                provider and model policy, regex guardrails, PII redaction, a check of sealed context blocks and a KMS-encrypted key vault
                before forwarding to OpenAI, Anthropic, Mistral, Groq, DeepSeek, OpenRouter or one of seven more providers. The
                Package Firewall applies malware and threat-actor intelligence, CVSS, EPSS, CISA KEV,
                Coalition ESS, a cooldown window and Safe Harbour guidance before serving npm, PyPI,
                Cargo, Go, Maven, NuGet, Docker, Debian and the rest. Access Broker
                finds out who is calling, checks each request against your authorisations and attaches the
                secret from the vault before your web apps, APIs, dashboards and admin tools answer.
            </desc>

            <text class="hfw__rail-label" x="138" y="56" text-anchor="middle">What your teams run</text>
            <text class="hfw__rail-label" x="600" y="56" text-anchor="middle">One Vulnesis control plane</text>
            <text class="hfw__rail-label" x="996" y="56" text-anchor="middle">Upstream</text>

            <g class="hfw__wires">
                <template v-for="(c, i) in aiClients" :key="`ai-in-${c.id}`">
                    <path class="hfw__wire" :d="inPath(aiClientY(i) + C.h / 2, 150 + i * 18)" />
                    <path
                        class="hfw__pulse"
                        :d="inPath(aiClientY(i) + C.h / 2, 150 + i * 18)"
                        pathLength="600"
                        :style="{ animationDelay: `${i * 0.3}s` }"
                    />
                </template>
                <template v-for="(c, i) in pkgClients" :key="`pkg-in-${c.id}`">
                    <path class="hfw__wire" :d="inPath(pkgClientY(i) + C.h / 2, 384 + i * 18)" />
                    <path
                        class="hfw__pulse hfw__pulse--pkg"
                        :d="inPath(pkgClientY(i) + C.h / 2, 384 + i * 18)"
                        pathLength="600"
                        :style="{ animationDelay: `${0.4 + i * 0.3}s` }"
                    />
                </template>
                <template v-for="i in 3" :key="`prov-out-${i}`">
                    <path class="hfw__wire" :d="outPath(160 + i * 16, provY((i - 1) * T.cols) + T.h / 2)" />
                    <path
                        class="hfw__pulse"
                        :d="outPath(160 + i * 16, provY((i - 1) * T.cols) + T.h / 2)"
                        pathLength="600"
                        :style="{ animationDelay: `${1.2 + i * 0.2}s` }"
                    />
                </template>
                <template v-for="i in 4" :key="`reg-out-${i}`">
                    <path class="hfw__wire" :d="outPath(392 + i * 16, regY((i - 1) * T.cols) + T.h / 2)" />
                    <path
                        class="hfw__pulse hfw__pulse--pkg"
                        :d="outPath(392 + i * 16, regY((i - 1) * T.cols) + T.h / 2)"
                        pathLength="600"
                        :style="{ animationDelay: `${1.4 + i * 0.2}s` }"
                    />
                </template>
                <template v-for="(c, i) in brokerClients" :key="`broker-in-${c.id}`">
                    <path class="hfw__wire" :d="inPath(brokerClientY(i) + C.h / 2, 656 + i * 18)" />
                    <path
                        class="hfw__pulse"
                        :d="inPath(brokerClientY(i) + C.h / 2, 656 + i * 18)"
                        pathLength="600"
                        :style="{ animationDelay: `${0.8 + i * 0.3}s` }"
                    />
                </template>
                <template v-for="i in 2" :key="`app-out-${i}`">
                    <path class="hfw__wire" :d="outPath(642 + i * 16, appY((i - 1) * T.cols) + T.h / 2)" />
                    <path
                        class="hfw__pulse"
                        :d="outPath(642 + i * 16, appY((i - 1) * T.cols) + T.h / 2)"
                        pathLength="600"
                        :style="{ animationDelay: `${1.6 + i * 0.2}s` }"
                    />
                </template>
            </g>

            <!-- Clients -->
            <g
                v-for="(c, i) in aiClients"
                :key="c.id"
                class="hfw__node"
            >
                <rect :x="C.x" :y="aiClientY(i)" :width="C.w" :height="C.h" rx="10" />
                <BrandGlyph :id="c.id" :x="C.x + 14" :y="aiClientY(i) + 13" :size="22" />
                <text class="hfw__node-label" :x="C.x + 48" :y="aiClientY(i) + 29">{{ c.label }}</text>
            </g>
            <g
                v-for="(c, i) in pkgClients"
                :key="c.id"
                class="hfw__node"
            >
                <rect :x="C.x" :y="pkgClientY(i)" :width="C.w" :height="C.h" rx="10" />
                <BrandGlyph :id="c.id" :x="C.x + 14" :y="pkgClientY(i) + 13" :size="22" />
                <text class="hfw__node-label" :x="C.x + 48" :y="pkgClientY(i) + 29">{{ c.label }}</text>
            </g>
            <g
                v-for="(c, i) in brokerClients"
                :key="c.id"
                class="hfw__node"
            >
                <rect :x="C.x" :y="brokerClientY(i)" :width="C.w" :height="C.h" rx="10" />
                <svg class="hfw__icon" :x="C.x + 14" :y="brokerClientY(i) + 13" width="22" height="22" viewBox="0 0 24 24"><path :d="icons[c.id]" /></svg>
                <text class="hfw__node-label" :x="C.x + 48" :y="brokerClientY(i) + 29">{{ c.label }}</text>
            </g>

            <!-- Control plane -->
            <g class="hfw__slab">
                <rect :x="slab.x" :y="slab.y" :width="slab.w" :height="slab.h" rx="20" />

                <g class="hfw__lane hfw__lane--ai">
                    <rect :x="slab.x + 12" y="86" :width="slab.w - 24" height="234" rx="14" />
                    <text class="hfw__lane-name" :x="slab.x + 28" y="112">AI Firewall</text>
                    <text class="hfw__lane-host" :x="slab.x + 28" y="132">guardrails.vulnes.is</text>
                    <template v-for="(row, i) in aiLane" :key="row.title">
                        <text class="hfw__row-title" :x="slab.x + 28" :y="aiLaneY(i) + 18">{{ row.title }}</text>
                        <text class="hfw__row-detail" :x="slab.x + 28" :y="aiLaneY(i) + 33">{{ row.detail }}</text>
                    </template>
                </g>

                <g class="hfw__lane hfw__lane--pkg">
                    <rect :x="slab.x + 12" y="332" :width="slab.w - 24" height="216" rx="14" />
                    <text class="hfw__lane-name" :x="slab.x + 28" y="358">Package Firewall</text>
                    <text class="hfw__lane-host" :x="slab.x + 28" y="378">packages.vulnes.is</text>
                    <template v-for="(row, i) in pkgLane" :key="row.title">
                        <text class="hfw__row-title" :x="slab.x + 28" :y="pkgLaneY(i) + 18">{{ row.title }}</text>
                        <text class="hfw__row-detail" :x="slab.x + 28" :y="pkgLaneY(i) + 33">{{ row.detail }}</text>
                    </template>
                </g>

                <g class="hfw__lane hfw__lane--ai">
                    <rect :x="slab.x + 12" y="560" :width="slab.w - 24" height="214" rx="14" />
                    <text class="hfw__lane-name" :x="slab.x + 28" y="586">Access Broker</text>
                    <text class="hfw__lane-host" :x="slab.x + 28" y="606">your-app.vulnesis.com</text>
                    <template v-for="(row, i) in brokerLane" :key="row.title">
                        <text class="hfw__row-title" :x="slab.x + 28" :y="brokerLaneY(i) + 18">{{ row.title }}</text>
                        <text class="hfw__row-detail" :x="slab.x + 28" :y="brokerLaneY(i) + 33">{{ row.detail }}</text>
                    </template>
                </g>
            </g>

            <!-- Upstream -->
            <g
                v-for="(p, i) in providers"
                :key="p.id"
                class="hfw__node hfw__node--ai"
            >
                <rect :x="tileX(i)" :y="provY(i)" :width="T.w" :height="T.h" rx="10" />
                <BrandGlyph :id="p.id" :x="tileX(i) + 13" :y="provY(i) + 13" :size="20" />
                <text class="hfw__node-label" :x="tileX(i) + 44" :y="provY(i) + 28">{{ p.name }}</text>
            </g>
            <text class="hfw__more" :x="T.x + 2" y="286">+ {{ providerCount - providers.length }} more providers, all free</text>

            <g
                v-for="(r, i) in registries"
                :key="r.id"
                class="hfw__node hfw__node--pkg"
            >
                <rect :x="tileX(i)" :y="regY(i)" :width="T.w" :height="T.h" rx="10" />
                <BrandGlyph :id="r.id" :x="tileX(i) + 13" :y="regY(i) + 13" :size="20" />
                <text class="hfw__node-label" :x="tileX(i) + 44" :y="regY(i) + 28">{{ r.name }}</text>
            </g>
            <text class="hfw__more" :x="T.x + 2" y="568">+ {{ registryCount - registries.length }} more registries, plus pkg.go.dev</text>

            <g
                v-for="(a, i) in brokerApps"
                :key="a.id"
                class="hfw__node hfw__node--ai"
            >
                <rect :x="tileX(i)" :y="appY(i)" :width="T.w" :height="T.h" rx="10" />
                <svg class="hfw__icon" :x="tileX(i) + 13" :y="appY(i) + 13" width="20" height="20" viewBox="0 0 24 24"><path :d="icons[a.id]" /></svg>
                <text class="hfw__node-label" :x="tileX(i) + 44" :y="appY(i) + 28">{{ a.name }}</text>
            </g>
            <text class="hfw__more" :x="T.x + 2" y="748">your own, over HTTP, WebSocket or gRPC</text>
        </svg>

        <!-- Stacked -->
        <svg
            class="hfw__svg hfw__svg--stacked"
            viewBox="0 0 400 1674"
            role="img"
            aria-hidden="true"
            focusable="false"
            preserveAspectRatio="xMidYMid meet"
        >
            <text class="hfw__rail-label" x="200" y="26" text-anchor="middle">What your teams run</text>

            <g
                v-for="(c, i) in aiClients.concat(pkgClients)"
                :key="`s-${c.id}-${i}`"
                class="hfw__node"
            >
                <rect :x="sTileX(i)" :y="sRowY(46, i)" :width="S.w" :height="S.h" rx="10" />
                <BrandGlyph :id="c.id" :x="sTileX(i) + 12" :y="sRowY(46, i) + 12" :size="20" />
                <text class="hfw__node-label hfw__node-label--sm" :x="sTileX(i) + 42" :y="sRowY(46, i) + 27">{{ c.label }}</text>
            </g>

            <g
                v-for="(c, i) in brokerClients"
                :key="`s-${c.id}`"
                class="hfw__node"
            >
                <rect :x="sTileX(i + 7)" :y="sRowY(46, i + 7)" :width="S.w" :height="S.h" rx="10" />
                <svg class="hfw__icon" :x="sTileX(i + 7) + 12" :y="sRowY(46, i + 7) + 12" width="20" height="20" viewBox="0 0 24 24"><path :d="icons[c.id]" /></svg>
                <text class="hfw__node-label hfw__node-label--sm" :x="sTileX(i + 7) + 42" :y="sRowY(46, i + 7) + 27">{{ c.label }}</text>
            </g>

            <g class="hfw__wires" transform="translate(0 54)">
                <path class="hfw__wire" d="M 200 260 L 200 288" />
                <path class="hfw__pulse" d="M 200 260 L 200 288" pathLength="600" />
                <path class="hfw__wire" d="M 200 976 L 200 1004" />
                <path class="hfw__pulse hfw__pulse--pkg" d="M 200 976 L 200 1004" pathLength="600" style="animation-delay: 0.9s" />
            </g>

            <g class="hfw__slab" transform="translate(0 54)">
                <rect x="10" y="296" width="380" height="672" rx="18" />

                <g class="hfw__lane hfw__lane--ai">
                    <rect x="22" y="310" width="356" height="216" rx="14" />
                    <text class="hfw__lane-name" x="38" y="336">AI Firewall</text>
                    <text class="hfw__lane-host" x="38" y="355">guardrails.vulnes.is</text>
                    <template v-for="(row, i) in aiLane" :key="`s-${row.title}`">
                        <text class="hfw__row-title" x="38" :y="378 + i * 38">{{ row.title }}</text>
                        <text class="hfw__row-detail" x="38" :y="393 + i * 38">{{ row.detail }}</text>
                    </template>
                </g>

                <g class="hfw__lane hfw__lane--pkg">
                    <rect x="22" y="536" width="356" height="204" rx="14" />
                    <text class="hfw__lane-name" x="38" y="562">Package Firewall</text>
                    <text class="hfw__lane-host" x="38" y="581">packages.vulnes.is</text>
                    <template v-for="(row, i) in pkgLane" :key="`s-${row.title}`">
                        <text class="hfw__row-title" x="38" :y="604 + i * 44">{{ row.title }}</text>
                        <text class="hfw__row-detail" x="38" :y="619 + i * 44">{{ row.detail }}</text>
                    </template>
                </g>

                <g class="hfw__lane hfw__lane--ai">
                    <rect x="22" y="750" width="356" height="204" rx="14" />
                    <text class="hfw__lane-name" x="38" y="776">Access Broker</text>
                    <text class="hfw__lane-host" x="38" y="795">your-app.vulnesis.com</text>
                    <template v-for="(row, i) in brokerLane" :key="`s-${row.title}`">
                        <text class="hfw__row-title" x="38" :y="818 + i * 44">{{ row.title }}</text>
                        <text class="hfw__row-detail" x="38" :y="833 + i * 44">{{ row.detail }}</text>
                    </template>
                </g>
            </g>

            <g transform="translate(0 268)">

            <text class="hfw__rail-label" x="200" y="810" text-anchor="middle">Upstream</text>

            <g
                v-for="(p, i) in providers"
                :key="`s-${p.id}`"
                class="hfw__node hfw__node--ai"
            >
                <rect :x="sTileX(i)" :y="sRowY(824, i)" :width="S.w" :height="S.h" rx="10" />
                <BrandGlyph :id="p.id" :x="sTileX(i) + 12" :y="sRowY(824, i) + 12" :size="20" />
                <text class="hfw__node-label" :x="sTileX(i) + 42" :y="sRowY(824, i) + 27">{{ p.name }}</text>
            </g>
            <text class="hfw__more" x="12" y="1004">+ {{ providerCount - providers.length }} more providers, all free</text>

            <g
                v-for="(r, i) in registries"
                :key="`s-${r.id}`"
                class="hfw__node hfw__node--pkg"
            >
                <rect :x="sTileX(i)" :y="sRowY(1020, i)" :width="S.w" :height="S.h" rx="10" />
                <BrandGlyph :id="r.id" :x="sTileX(i) + 12" :y="sRowY(1020, i) + 12" :size="20" />
                <text class="hfw__node-label" :x="sTileX(i) + 42" :y="sRowY(1020, i) + 27">{{ r.name }}</text>
            </g>
            <text class="hfw__more" x="12" y="1256">+ {{ registryCount - registries.length }} more registries</text>
            <g
                v-for="(a, i) in brokerApps"
                :key="`s-${a.id}`"
                class="hfw__node hfw__node--ai"
            >
                <rect :x="sTileX(i)" :y="sRowY(1274, i)" :width="S.w" :height="S.h" rx="10" />
                <svg class="hfw__icon" :x="sTileX(i) + 12" :y="sRowY(1274, i) + 12" width="20" height="20" viewBox="0 0 24 24"><path :d="icons[a.id]" /></svg>
                <text class="hfw__node-label" :x="sTileX(i) + 42" :y="sRowY(1274, i) + 27">{{ a.name }}</text>
            </g>
            <text class="hfw__more" x="12" y="1398">your own, over HTTP, WebSocket or gRPC</text>
            </g>
        </svg>

        <figcaption class="hfw__caption">
            Three proxies, one policy story: AI Firewall governs every LLM call, Package Firewall refuses
            a bad dependency before it is ever downloaded, and Access Broker checks every request to your own apps.
        </figcaption>
    </figure>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;

$cyan: var(--vx-mint);
$mint: var(--vx-mint);
$mono: mk.$mono;
$sans: mk.$sans;

.hfw {
    margin: 0;
    width: 100%;
}

.hfw__svg {
    width: 100%;
    height: auto;
    display: block;
    overflow: visible;
}

.hfw__svg--stacked { display: none; }

@media (max-width: 960px) {
    .hfw__svg--wide { display: none; }
    .hfw__svg--stacked { display: block; }
}

.hfw__rail-label {
    font-family: $mono;
    font-size: 12px;
    letter-spacing: 0.14em;
    text-transform: uppercase;
    fill: rgba(255, 255, 255, 0.42);
}

.hfw__node {
    rect {
        fill: rgba(255, 255, 255, 0.045);
        stroke: rgba(255, 255, 255, 0.13);
    }
    &--ai rect {
        fill: rgba(255, 196, 0, 0.07);
        stroke: rgba(255, 196, 0, 0.26);
    }
    &--pkg rect {
        fill: rgba(255, 196, 0, 0.05);
        stroke: rgba(255, 196, 0, 0.22);
    }
}

.hfw__node-label {
    font-family: $sans;
    font-size: 12.5px;
    font-weight: 600;
    fill: rgba(255, 255, 255, 0.9);
    &--sm { font-size: 11px; }
}

.hfw__icon path {
    fill: none;
    stroke: $mint;
    stroke-width: 1.8;
    stroke-linecap: round;
    stroke-linejoin: round;
}

.hfw__more {
    font-family: $mono;
    font-size: 11px;
    fill: rgba(255, 255, 255, 0.4);
}

.hfw__slab > rect {
    fill: rgba(255, 196, 0, 0.04);
    stroke: rgba(255, 196, 0, 0.4);
    stroke-width: 1.5;
}

.hfw__lane {
    rect {
        fill: rgba(255, 255, 255, 0.035);
        stroke: rgba(255, 255, 255, 0.1);
    }
    &--ai rect { stroke: rgba(255, 196, 0, 0.28); }
    &--pkg rect { stroke: rgba(255, 196, 0, 0.24); }
}

.hfw__lane-name {
    font-family: $sans;
    font-size: 14px;
    font-weight: 700;
    fill: var(--vx-white);
}

.hfw__lane-host {
    font-family: $mono;
    font-size: 11px;
    fill: $cyan;
}

.hfw__row-title {
    font-family: $sans;
    font-size: 12px;
    font-weight: 600;
    fill: rgba(255, 255, 255, 0.88);
}

.hfw__row-detail {
    font-family: $mono;
    font-size: 10px;
    fill: rgba(255, 255, 255, 0.45);
}

.hfw__wire {
    fill: none;
    stroke: rgba(255, 255, 255, 0.15);
    stroke-width: 1.4;
}

.hfw__pulse {
    fill: none;
    stroke: $cyan;
    stroke-width: 2.2;
    stroke-linecap: round;
    stroke-dasharray: 16 584;
    stroke-dashoffset: 600;
    opacity: 0;
    &--pkg { stroke: $mint; }
}

.hfw.is-live .hfw__pulse {
    opacity: 1;
    animation: hfw-flow 3.6s linear infinite;
}

@keyframes hfw-flow {
    from { stroke-dashoffset: 600; }
    to { stroke-dashoffset: 0; }
}

@media (prefers-reduced-motion: reduce) {
    .hfw.is-live .hfw__pulse { animation: none; opacity: 0; }
}

.hfw__caption {
    margin-top: 1rem;
    font-family: $sans;
    font-size: 0.85rem;
    line-height: 1.6;
    color: rgba(255, 255, 255, 0.45);
    text-align: center;
    max-width: 680px;
    margin-inline: auto;
}
</style>
