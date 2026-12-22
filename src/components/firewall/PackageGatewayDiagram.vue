<script setup lang="ts">
/**
 * "Every install, through one proxy", the Package Firewall's shape in one image.
 *
 * Package managers on the left, the policy engine in the middle, every mirrored
 * registry on the right. The registry list is derived from
 * `packageFirewallEcosystems`, so it cannot drift from what the firewall serves.
 *
 * Two layouts share the data: wide for desktop, stacked below 960px, swapped in
 * CSS. The flow animation starts on scroll-in and is disabled under
 * prefers-reduced-motion.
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

// Ecosystem id → brand mark. Anything unmapped falls back to its own id, which
// covers most of them; `go-dev` and `aur` borrow the mark of their sibling.
const markOverrides: Record<string, string> = { 'go-dev': 'go', aur: 'arch' }
const markFor = (id: string) => markOverrides[id] ?? id

// A tile is 118px wide, so the two names carrying a second platform are cut
// down rather than clipped.
const tileNames: Record<string, string> = { debian: 'Debian', oci: 'Docker', arch: 'Arch' }

// pkg.go.dev is an API surface rather than a registry of its own, so the wall
// of tiles shows the registries and the caption names it separately.
const registries = computed(() =>
    packageFirewallEcosystems
        .filter(eco => eco.id !== 'go-dev')
        .map(eco => ({ id: eco.id, name: tileNames[eco.id] ?? eco.name, mark: markFor(eco.id) })),
)

const clients = [
    { id: 'npm', label: 'npm · yarn · pnpm' },
    { id: 'pypi', label: 'pip · uv · poetry' },
    { id: 'cargo', label: 'cargo' },
    { id: 'go', label: 'go get · GOPROXY' },
    { id: 'maven', label: 'mvn · gradle' },
    { id: 'oci', label: 'docker pull' },
    { id: 'debian', label: 'apt · dnf · pacman' },
]

const stack = [
    { title: 'Malware intelligence', detail: 'known-bad versions never resolve' },
    { title: 'Threat actor', detail: 'maintainer linked to a tracked actor' },
    { title: 'CVSS threshold', detail: 'your severity floor, per org' },
    { title: 'EPSS · KEV · ESS', detail: 'exploited in the wild, not theory' },
    { title: 'Cooldown window', detail: 'brand-new versions held back' },
    { title: 'Safe Harbour', detail: 'the nearest clean version instead' },
]

const statuses = [
    { code: '423', label: 'malware' },
    { code: '425', label: 'cooldown' },
    { code: '426', label: 'vulnerable' },
    { code: '428', label: 'bad actor' },
]

// ── Wide layout (1200 × 640) ───────────────────────────────────────────────
const C = { x: 34, w: 200, h: 48, y0: 96, step: 60 }
const slab = { x: 430, y: 78, w: 300, h: 434 }
const R = { x: 790, w: 118, h: 44, gapX: 11, gapY: 8, y0: 92, cols: 3 }
const S4 = { x: 34, w: 98, h: 30, gap: 6, y: 552 }

const clientY = (i: number) => C.y0 + i * C.step
const regX = (i: number) => R.x + (i % R.cols) * (R.w + R.gapX)
const regY = (i: number) => R.y0 + Math.floor(i / R.cols) * (R.h + R.gapY)
const stackY = (i: number) => 146 + i * 54

const inPath = (i: number) => {
    const y = clientY(i) + C.h / 2
    const target = 236 + i * 20

    return `M ${C.x + C.w} ${y} C 320 ${y}, 350 ${target}, ${slab.x} ${target}`
}

const outPath = (i: number) => {
    const y = regY(i * R.cols) + R.h / 2
    const source = 220 + i * 22

    return `M ${slab.x + slab.w} ${source} C 760 ${source}, 760 ${y}, ${R.x} ${y}`
}

const blockedPath = 'M 560 512 C 560 576, 440 594, 360 594 L 240 594'

// ── Stacked layout (400 × 1320), used below 960px ──────────────────────────
const SC = { w: 185, h: 44, gap: 10, y0: 48, cols: 2 }
const SS = { slabY: 300, slabH: 420 }
const SR = { x: 8, w: 125, h: 40, gapX: 7, gapY: 8, y0: 790, cols: 3 }

const sClientX = (i: number) => 10 + (i % SC.cols) * (SC.w + SC.gap)
const sClientY = (i: number) => SC.y0 + Math.floor(i / SC.cols) * (SC.h + SC.gap)
const sRegX = (i: number) => SR.x + (i % SR.cols) * (SR.w + SR.gapX)
const sRegY = (i: number) => SR.y0 + Math.floor(i / SR.cols) * (SR.h + SR.gapY)
const sStackY = (i: number) => 356 + i * 54
</script>

<template>
    <figure ref="root" class="pgw" :class="{ 'is-live': live }">
        <!-- Wide -->
        <svg
            class="pgw__svg pgw__svg--wide"
            viewBox="0 0 1200 640"
            role="img"
            aria-labelledby="pkggw-title pkggw-desc"
            preserveAspectRatio="xMidYMid meet"
        >
            <title id="pkggw-title">The Vulnesis Package Firewall between your package managers and every mirrored registry</title>
            <desc id="pkggw-desc">
                npm, pip, cargo, go, Maven, Docker and the system package managers resolve through the
                Vulnesis package firewall, which checks malware intelligence, threat-actor attribution,
                your CVSS threshold, EPSS, CISA KEV and Coalition ESS, a cooldown window and Safe Harbour
                guidance before serving from npm, PyPI, Cargo, Go, Maven, NuGet, RubyGems, Composer,
                Homebrew, Docker or OCI, Debian, RPM, Alpine, Arch, Hex, pub.dev, Conda, CRAN, Julia,
                Conan, Helm, Chef or Terraform. A refusal is a semantic status code: 423 malware,
                425 cooldown, 426 vulnerable, 428 bad actor.
            </desc>

            <text class="pgw__rail-label" x="134" y="56" text-anchor="middle">Your package managers</text>
            <text class="pgw__rail-label" x="580" y="56" text-anchor="middle">Vulnesis Package Firewall</text>
            <text class="pgw__rail-label" x="978" y="56" text-anchor="middle">Mirrored registries</text>

            <g class="pgw__wires">
                <template v-for="(c, i) in clients" :key="`in-${c.id}`">
                    <path class="pgw__wire" :d="inPath(i)" />
                    <path class="pgw__pulse" :d="inPath(i)" pathLength="600" :style="{ animationDelay: `${i * 0.3}s` }" />
                </template>
                <template v-for="i in 8" :key="`out-${i}`">
                    <path class="pgw__wire" :d="outPath(i - 1)" />
                    <path
                        class="pgw__pulse pgw__pulse--out"
                        :d="outPath(i - 1)"
                        pathLength="600"
                        :style="{ animationDelay: `${1 + i * 0.18}s` }"
                    />
                </template>
                <path class="pgw__wire pgw__wire--blocked" :d="blockedPath" />
                <path class="pgw__pulse pgw__pulse--blocked" :d="blockedPath" pathLength="600" />
            </g>

            <!-- Package managers -->
            <g
                v-for="(c, i) in clients"
                :key="c.id"
                class="pgw__node"
            >
                <rect :x="C.x" :y="clientY(i)" :width="C.w" :height="C.h" rx="10" />
                <BrandGlyph :id="c.id" :x="C.x + 14" :y="clientY(i) + 13" :size="22" />
                <text class="pgw__node-label" :x="C.x + 48" :y="clientY(i) + 29">{{ c.label }}</text>
            </g>

            <!-- Policy engine -->
            <g class="pgw__slab">
                <rect :x="slab.x" :y="slab.y" :width="slab.w" :height="slab.h" rx="20" />
                <line :x1="slab.x" :y1="slab.y + 46" :x2="slab.x + slab.w" :y2="slab.y + 46" />
                <circle class="pgw__slab-dot" :cx="slab.x + 22" :cy="slab.y + 24" r="4" />
                <text class="pgw__slab-host" :x="slab.x + 36" :y="slab.y + 29">packages.vulnes.is</text>

                <g class="pgw__stack">
                    <template v-for="(s, i) in stack" :key="s.title">
                        <rect :x="slab.x + 16" :y="stackY(i)" :width="slab.w - 32" height="44" rx="9" />
                        <text class="pgw__stack-title" :x="slab.x + 30" :y="stackY(i) + 19">{{ s.title }}</text>
                        <text class="pgw__stack-detail" :x="slab.x + 30" :y="stackY(i) + 34">{{ s.detail }}</text>
                    </template>
                </g>

                <text class="pgw__slab-foot" :x="slab.x + 16" :y="slab.y + 408">refused before the tarball is fetched</text>
            </g>

            <!-- Registries -->
            <g
                v-for="(r, i) in registries"
                :key="r.id"
                class="pgw__node pgw__node--registry"
            >
                <rect :x="regX(i)" :y="regY(i)" :width="R.w" :height="R.h" rx="9" />
                <BrandGlyph :id="r.mark" :x="regX(i) + 10" :y="regY(i) + 12" :size="19" />
                <text class="pgw__node-label pgw__node-label--sm" :x="regX(i) + 36" :y="regY(i) + 26">{{ r.name }}</text>
            </g>

            <g class="pgw__verdict pgw__verdict--ok">
                <rect :x="R.x" y="512" :width="R.w * 3 + R.gapX * 2" height="42" rx="10" />
                <text :x="R.x + 16" y="539">✓ served unmodified, plus the pkg.go.dev API</text>
            </g>

            <!-- Refusals -->
            <text class="pgw__note pgw__note--blocked" :x="S4.x" y="538">✗ blocked, with the reason in the status code</text>
            <g
                v-for="(s, i) in statuses"
                :key="s.code"
                class="pgw__status"
            >
                <rect :x="S4.x + i * (S4.w + S4.gap)" :y="S4.y" :width="S4.w" :height="S4.h" rx="8" />
                <text class="pgw__status-code" :x="S4.x + i * (S4.w + S4.gap) + 10" :y="S4.y + 20">{{ s.code }}</text>
                <text class="pgw__status-label" :x="S4.x + i * (S4.w + S4.gap) + 35" :y="S4.y + 20">{{ s.label }}</text>
            </g>
        </svg>

        <!-- Stacked -->
        <svg
            class="pgw__svg pgw__svg--stacked"
            viewBox="0 0 400 1250"
            role="img"
            aria-hidden="true"
            focusable="false"
            preserveAspectRatio="xMidYMid meet"
        >
            <text class="pgw__rail-label" x="200" y="26" text-anchor="middle">Your package managers</text>

            <g
                v-for="(c, i) in clients"
                :key="`s-${c.id}`"
                class="pgw__node"
            >
                <rect :x="sClientX(i)" :y="sClientY(i)" :width="SC.w" :height="SC.h" rx="10" />
                <BrandGlyph :id="c.id" :x="sClientX(i) + 12" :y="sClientY(i) + 12" :size="20" />
                <text class="pgw__node-label" :x="sClientX(i) + 42" :y="sClientY(i) + 27">{{ c.label }}</text>
            </g>

            <g class="pgw__wires">
                <path class="pgw__wire" d="M 200 264 L 200 292" />
                <path class="pgw__pulse" d="M 200 264 L 200 292" pathLength="600" />
                <path class="pgw__wire" d="M 200 728 L 200 756" />
                <path class="pgw__pulse pgw__pulse--out" d="M 200 728 L 200 756" pathLength="600" style="animation-delay: 0.8s" />
            </g>

            <g class="pgw__slab">
                <rect x="10" :y="SS.slabY" width="380" :height="SS.slabH" rx="18" />
                <line x1="10" :y1="SS.slabY + 44" x2="390" :y2="SS.slabY + 44" />
                <circle class="pgw__slab-dot" cx="32" :cy="SS.slabY + 23" r="4" />
                <text class="pgw__slab-host" x="46" :y="SS.slabY + 28">packages.vulnes.is</text>

                <g class="pgw__stack">
                    <template v-for="(s, i) in stack" :key="`s-${s.title}`">
                        <rect x="20" :y="sStackY(i)" width="360" height="44" rx="9" />
                        <text class="pgw__stack-title" x="34" :y="sStackY(i) + 19">{{ s.title }}</text>
                        <text class="pgw__stack-detail" x="34" :y="sStackY(i) + 34">{{ s.detail }}</text>
                    </template>
                </g>

                <text class="pgw__slab-foot" x="20" :y="SS.slabY + 398">423 malware · 425 cooldown · 426 vulnerable · 428 actor</text>
            </g>

            <text class="pgw__rail-label" x="200" y="776" text-anchor="middle">Mirrored registries</text>

            <g
                v-for="(r, i) in registries"
                :key="`s-${r.id}`"
                class="pgw__node pgw__node--registry"
            >
                <rect :x="sRegX(i)" :y="sRegY(i)" :width="SR.w" :height="SR.h" rx="9" />
                <BrandGlyph :id="r.mark" :x="sRegX(i) + 9" :y="sRegY(i) + 11" :size="18" />
                <text class="pgw__node-label pgw__node-label--sm" :x="sRegX(i) + 33" :y="sRegY(i) + 25">{{ r.name }}</text>
            </g>

            <g class="pgw__verdict pgw__verdict--ok">
                <rect x="10" y="1186" width="380" height="42" rx="10" />
                <text x="26" y="1213">✓ served unmodified, plus pkg.go.dev</text>
            </g>
        </svg>

        <figcaption class="pgw__caption">
            One policy engine in front of {{ registries.length }} registries and the pkg.go.dev API.
            A blocked version never resolves, so the malicious tarball is never fetched.
        </figcaption>
    </figure>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;

.pgw {
    margin: 0;
    width: 100%;
}

.pgw__svg {
    width: 100%;
    height: auto;
    display: block;
    overflow: visible;
}

.pgw__svg--stacked { display: none; }

@media (max-width: 960px) {
    .pgw__svg--wide { display: none; }
    .pgw__svg--stacked { display: block; }
}

.pgw__rail-label {
    font-family: var(--font-mono);
    font-size: 12px;
    letter-spacing: 0.14em;
    text-transform: uppercase;
    fill: color-mix(in srgb, var(--vx-bone) 42%, transparent);
}

.pgw__node {
    rect {
        fill: color-mix(in srgb, var(--vx-bone) 4.5%, transparent);
        stroke: color-mix(in srgb, var(--vx-bone) 13%, transparent);
        stroke-width: 1;
    }
    &--registry rect {
        fill: color-mix(in srgb, var(--vx-mint) 6%, transparent);
        stroke: color-mix(in srgb, var(--vx-mint) 24%, transparent);
    }
}

.pgw__node-label {
    font-family: var(--font-sans);
    font-size: 13px;
    font-weight: 600;
    fill: color-mix(in srgb, var(--vx-bone) 90%, transparent);
    &--sm { font-size: 11px; font-weight: 600; }
}

.pgw__note {
    font-family: var(--font-mono);
    font-size: 11px;
    fill: color-mix(in srgb, var(--vx-bone) 45%, transparent);
    &--blocked { fill: var(--vx-coral); }
}

.pgw__slab {
    > rect {
        fill: color-mix(in srgb, var(--vx-mint) 5%, transparent);
        stroke: color-mix(in srgb, var(--vx-mint) 45%, transparent);
        stroke-width: 1.5;
    }
    line { stroke: color-mix(in srgb, var(--vx-mint) 25%, transparent); stroke-width: 1; }
}

.pgw__slab-dot { fill: var(--vx-mint); }

.pgw__slab-host {
    font-family: var(--font-mono);
    font-size: 12px;
    fill: var(--vx-mint);
}

.pgw__slab-foot {
    font-family: var(--font-mono);
    font-size: 10.5px;
    fill: color-mix(in srgb, var(--vx-bone) 45%, transparent);
}

.pgw__stack {
    rect {
        fill: color-mix(in srgb, var(--vx-bone) 4%, transparent);
        stroke: color-mix(in srgb, var(--vx-bone) 10%, transparent);
    }
}

.pgw__stack-title {
    font-family: var(--font-sans);
    font-size: 12.5px;
    font-weight: 600;
    fill: var(--vx-bone);
}

.pgw__stack-detail {
    font-family: var(--font-mono);
    font-size: 10px;
    fill: color-mix(in srgb, var(--vx-bone) 50%, transparent);
}

.pgw__verdict--ok {
    rect {
        fill: color-mix(in srgb, var(--vx-mint-light) 9%, transparent);
        stroke: color-mix(in srgb, var(--vx-mint-light) 40%, transparent);
    }
    text {
        font-family: var(--font-mono);
        font-size: 12px;
        fill: var(--vx-mint-light);
    }
}

.pgw__status {
    rect {
        fill: color-mix(in srgb, var(--vx-coral) 9%, transparent);
        stroke: color-mix(in srgb, var(--vx-coral) 35%, transparent);
    }
}

.pgw__status-code {
    font-family: var(--font-mono);
    font-size: 12px;
    font-weight: 600;
    fill: var(--vx-coral);
}

.pgw__status-label {
    font-family: var(--font-mono);
    font-size: 9.5px;
    fill: color-mix(in srgb, var(--vx-bone) 55%, transparent);
}

.pgw__wire {
    fill: none;
    stroke: color-mix(in srgb, var(--vx-bone) 16%, transparent);
    stroke-width: 1.4;
    &--blocked {
        stroke: color-mix(in srgb, var(--vx-coral) 30%, transparent);
        stroke-dasharray: 5 6;
    }
}

.pgw__pulse {
    fill: none;
    stroke: var(--vx-mint);
    stroke-width: 2.2;
    stroke-linecap: round;
    stroke-dasharray: 16 584;
    stroke-dashoffset: 600;
    opacity: 0;
    &--blocked { stroke: var(--vx-coral); }
}

.pgw.is-live .pgw__pulse {
    opacity: 1;
    animation: pgw-flow 3.4s linear infinite;
}

.pgw.is-live .pgw__pulse--blocked { animation-duration: 4.6s; animation-delay: 2.2s; }

@keyframes pgw-flow {
    from { stroke-dashoffset: 600; }
    to { stroke-dashoffset: 0; }
}

@media (prefers-reduced-motion: reduce) {
    .pgw.is-live .pgw__pulse { animation: none; opacity: 0; }
}

.pgw__caption {
    margin-top: 1rem;
    font-family: var(--font-sans);
    font-size: 0.85rem;
    line-height: 1.6;
    color: color-mix(in srgb, var(--vx-bone) 45%, transparent);
    text-align: center;
    max-width: 680px;
    margin-inline: auto;
}
</style>
