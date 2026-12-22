<script setup lang="ts">
// The picture at the top of the Software Factory page: work arrives on the left (a failing
// build, a critical CVE, an issue, a pull request), passes four stations (decide, fix,
// check, approve) and leaves as a verified pull request with its evidence. Approval is
// drawn as a person's gate. The geometry comes from heroLayout in @shared/software-factory.
// There are two layouts in one component: `wide` for the hero's right half and `tall` for
// a narrow column, chosen by the width of the figure itself (a container query), so the
// text is never scaled below 14 rendered pixels. The packet starts on scroll-in, waits at
// the approval station, and is not drawn under prefers-reduced-motion.
import { computed, ref } from 'vue'
import {
    HERO_INPUTS,
    HERO_LINE_ARIA,
    HERO_OUTPUT,
    beltPath,
    heroLayout,
    heroPacketTiming,
    type HeroLayout,
    type HeroPlacedStation,
    type HeroStationId,
} from '@shared/software-factory'
import { useSfMotion } from './use-sf-motion'

const root = ref<HTMLElement | null>(null)
const { animate } = useSfMotion(root)

const layouts = computed<HeroLayout[]>(() => [heroLayout(`wide`), heroLayout(`tall`)])

const GLYPHS: Record<HeroStationId, string> = {
    decide: `M4 12 H10 L16 6 H21 M10 12 L16 18 H21`,
    fix: `M8 7 L3 12 L8 17 M16 7 L21 12 L16 17 M14 5 L10 19`,
    check: `M12 3 L20 6 V12 C20 17 16 20 12 21 C8 20 4 17 4 12 V6 Z M8 12 L11 15 L16 9`,
    approve: `M12 4 A3.5 3.5 0 1 1 11.99 4 M5 21 C5 15 19 15 19 21`,
}

const GLYPH_SCALE = 1.4
const R = 28

const glyphAt = (s: HeroPlacedStation): string => `translate(${s.x - 12 * GLYPH_SCALE} ${s.y - 12 * GLYPH_SCALE}) scale(${GLYPH_SCALE})`

/** Wide layout: nodes above the belt carry their label above, nodes below carry it below. */
const labelY = (s: HeroPlacedStation, line: 0 | 1): number => (s.y < 200
    ? s.y - R - (line === 0 ? 30 : 10)
    : s.y + R + (line === 0 ? 24 : 44))
</script>

<template>
    <figure
        ref="root"
        class="sfh"
        :class="{ 'is-live': animate }"
    >
        <svg
            v-for="lay in layouts"
            :key="lay.kind"
            class="sfh__svg"
            :class="`sfh__svg--${lay.kind}`"
            :viewBox="`0 0 ${lay.width} ${lay.height}`"
            role="img"
            :aria-label="HERO_LINE_ARIA"
        >
            <rect
                class="sfh__panel"
                x="1"
                y="1"
                :width="lay.width - 2"
                :height="lay.height - 2"
                rx="20"
            />

            <!-- Work arrives -->
            <rect
                class="sfh__card sfh__card--in"
                :x="lay.input.x"
                :y="lay.input.y"
                :width="lay.input.w"
                :height="lay.input.h"
                rx="14"
            />
            <template v-if="lay.kind === 'wide'">
                <text
                    class="sfh__strong sfh__mid"
                    :x="lay.input.x + lay.input.w / 2"
                    :y="lay.input.y + 34"
                >
                    Work arrives
                </text>
                <g
                    v-for="(item, i) in HERO_INPUTS"
                    :key="item"
                >
                    <circle
                        class="sfh__dot"
                        :cx="lay.input.x + 18"
                        :cy="lay.input.y + 71 + i * 40"
                        r="4"
                    />
                    <text
                        class="sfh__label"
                        :x="lay.input.x + 32"
                        :y="lay.input.y + 76 + i * 40"
                    >
                        {{ item }}
                    </text>
                </g>
            </template>
            <template v-else>
                <text
                    class="sfh__strong"
                    :x="lay.input.x + 18"
                    :y="lay.input.y + 34"
                >
                    Work arrives
                </text>
                <g
                    v-for="(item, i) in HERO_INPUTS"
                    :key="item"
                >
                    <circle
                        class="sfh__dot"
                        :cx="lay.input.x + 22 + (i % 2) * 148"
                        :cy="lay.input.y + 65 + Math.floor(i / 2) * 30"
                        r="4"
                    />
                    <text
                        class="sfh__label"
                        :x="lay.input.x + 36 + (i % 2) * 148"
                        :y="lay.input.y + 70 + Math.floor(i / 2) * 30"
                    >
                        {{ item }}
                    </text>
                </g>
            </template>

            <!-- The belt -->
            <path
                class="sfh__belt"
                :d="beltPath(lay.belt)"
            />
            <path
                class="sfh__flow"
                :d="beltPath(lay.belt)"
            />

            <!-- Stations -->
            <g
                v-for="s in lay.stations"
                :key="s.id"
                class="sfh__stn"
                :class="{ 'is-person': s.person }"
            >
                <circle
                    v-if="s.person"
                    class="sfh__ring"
                    :cx="s.x"
                    :cy="s.y"
                    :r="R + 10"
                />
                <circle
                    class="sfh__node"
                    :cx="s.x"
                    :cy="s.y"
                    :r="s.person ? R + 2 : R"
                />
                <path
                    class="sfh__glyph"
                    :d="GLYPHS[s.id]"
                    :transform="glyphAt(s)"
                />
                <template v-if="lay.kind === 'wide'">
                    <text
                        class="sfh__strong sfh__mid"
                        :x="s.x"
                        :y="labelY(s, 0)"
                    >
                        {{ s.label }}
                    </text>
                    <text
                        class="sfh__sub sfh__mid"
                        :x="s.x"
                        :y="labelY(s, 1)"
                    >
                        {{ s.sub }}
                    </text>
                </template>
                <template v-else>
                    <text
                        class="sfh__strong"
                        :x="s.x + 52"
                        :y="s.y - 3"
                    >
                        {{ s.label }}
                    </text>
                    <text
                        class="sfh__sub"
                        :x="s.x + 52"
                        :y="s.y + 19"
                    >
                        {{ s.blurb }}
                    </text>
                </template>
            </g>

            <!-- Leaves as a verified pull request -->
            <rect
                class="sfh__card sfh__card--out"
                :x="lay.output.x"
                :y="lay.output.y"
                :width="lay.output.w"
                :height="lay.output.h"
                rx="14"
            />
            <template v-if="lay.kind === 'wide'">
                <circle
                    class="sfh__tick"
                    :cx="lay.output.x + lay.output.w / 2"
                    :cy="lay.output.y + 46"
                    r="18"
                />
                <path
                    class="sfh__tick-mark"
                    :d="`M ${lay.output.x + lay.output.w / 2 - 8} ${lay.output.y + 46} l 6 6 l 11 -12`"
                />
                <text
                    class="sfh__strong sfh__mid"
                    :x="lay.output.x + lay.output.w / 2"
                    :y="lay.output.y + 100"
                >
                    {{ HERO_OUTPUT.title[0] }}
                </text>
                <text
                    class="sfh__strong sfh__mid"
                    :x="lay.output.x + lay.output.w / 2"
                    :y="lay.output.y + 122"
                >
                    {{ HERO_OUTPUT.title[1] }}
                </text>
                <text
                    class="sfh__sub sfh__mid"
                    :x="lay.output.x + lay.output.w / 2"
                    :y="lay.output.y + 156"
                >
                    {{ HERO_OUTPUT.note }}
                </text>
            </template>
            <template v-else>
                <circle
                    class="sfh__tick"
                    :cx="44"
                    :cy="lay.output.y + lay.output.h / 2"
                    r="20"
                />
                <path
                    class="sfh__tick-mark"
                    :d="`M 35 ${lay.output.y + lay.output.h / 2} l 6 6 l 12 -13`"
                />
                <text
                    class="sfh__strong"
                    :x="88"
                    :y="lay.output.y + lay.output.h / 2 - 4"
                >
                    {{ HERO_OUTPUT.title.join(' ') }}
                </text>
                <text
                    class="sfh__sub"
                    :x="88"
                    :y="lay.output.y + lay.output.h / 2 + 20"
                >
                    {{ HERO_OUTPUT.note }}
                </text>
            </template>

            <!-- The packet: waits at the approval station -->
            <circle
                v-if="animate"
                class="sfh__packet"
                r="7"
            >
                <animateMotion
                    :path="beltPath(lay.belt)"
                    dur="9s"
                    repeatCount="indefinite"
                    calcMode="linear"
                    :keyPoints="heroPacketTiming(lay).keyPoints"
                    :keyTimes="heroPacketTiming(lay).keyTimes"
                />
            </circle>
        </svg>
    </figure>
</template>

<style scoped lang="scss">
@use './sf-figure' as sf;

// The figure is its own container, so the layout follows the column it sits in. Below 560px
// the wide layout would render under 14px text, so the tall layout takes over.
.sfh {
    margin: 0;
    container-type: inline-size;
    font-family: sf.$sans;
}

.sfh__svg {
    display: block;
    width: 100%;
    height: auto;
}

.sfh__svg--tall { display: none; }

@container (max-width: 559px) {
    .sfh__svg--wide { display: none; }

    .sfh__svg--tall {
        display: block;
        max-width: 440px;
        margin: 0 auto;
    }
}

.sfh__panel { fill: var(--vx-ink-2); stroke: sf.mint(30%); stroke-width: 1.5; }
.sfh__card { fill: var(--vx-ink-3); stroke-width: 2; }
.sfh__card--in { stroke: sf.coral(60%); }
.sfh__card--out { fill: sf.mint(12%); stroke: var(--vx-mint); }
.sfh__dot { fill: var(--vx-coral); }

.sfh__label { font-family: sf.$sans; font-size: 16px; fill: var(--vx-bone); }
.sfh__strong { font-family: sf.$sans; font-size: 16px; font-weight: 600; fill: var(--vx-cream); }
.sfh__sub { font-family: sf.$sans; font-size: 16px; fill: var(--vx-fg-on-dark-soft); }
.sfh__mid { text-anchor: middle; }

.sfh__belt { fill: none; stroke: sf.bone(25%); stroke-width: 6; stroke-linecap: round; stroke-linejoin: round; }
.sfh__flow { fill: none; stroke: var(--vx-mint); stroke-width: 2; stroke-dasharray: 3 14; stroke-linecap: round; stroke-linejoin: round; }

.sfh__node { fill: var(--vx-ink-3); stroke: sf.mint(70%); stroke-width: 2.5; }
.sfh__glyph { fill: none; stroke: var(--vx-mint); stroke-width: 1.6; stroke-linecap: round; stroke-linejoin: round; }

.sfh__stn.is-person {
    .sfh__node { fill: sf.amber(16%); stroke: var(--vx-sand-amber); stroke-width: 3; }
    .sfh__glyph { stroke: var(--vx-sand-amber); }
    .sfh__sub { fill: var(--vx-sand-amber); }
}

.sfh__ring { fill: none; stroke: sf.amber(55%); stroke-width: 2; stroke-dasharray: 5 5; }

.sfh__tick { fill: var(--vx-mint); }
.sfh__tick-mark { fill: none; stroke: var(--vx-ink); stroke-width: 3; stroke-linecap: round; stroke-linejoin: round; }

.sfh__packet { fill: var(--vx-mint); filter: drop-shadow(0 0 6px var(--vx-mint)); }

.is-live .sfh__flow { animation: sfh-flow 1.4s linear infinite; }
.is-live .sfh__ring { animation: sfh-ring 6s linear infinite; transform-box: fill-box; transform-origin: center; }

@keyframes sfh-flow { to { stroke-dashoffset: -34; } }
@keyframes sfh-ring { to { transform: rotate(360deg); } }

@media (prefers-reduced-motion: reduce) {
    .is-live .sfh__flow, .is-live .sfh__ring { animation: none; }
}
</style>
