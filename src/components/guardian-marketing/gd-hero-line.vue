<script setup lang="ts">
// The picture at the top of the Guardian page: the confluence. Lanes from the left merge
// into Guardian's seven tables. The Vulnesis producer lanes (Keleustes Sandbox egress, Package
// Firewall, AI Firewall, the runtime sensor, the Vulnesis API log) are solid and carry
// packets as soon as the figure is in view; the customer lanes (AWS through Firehose,
// Cloudflare through Logpush) are dashed until the visitor presses "After". A thinner lane
// brings the daily VDB indicator snapshot. A tick sweeps the table block as the rule pass,
// and three exits fan out: messaging, a trigger into a workflow, a scheduled send. The
// geometry is heroLanes in @shared/guardian-marketing. Two layouts share one component,
// `wide` for the hero's right half and `tall` for a narrow column, chosen by the width of
// the figure itself (a container query). Nothing moves under prefers-reduced-motion.
import { computed, ref } from 'vue'
import { GD_HERO_ARIA, GD_TICK_LABEL, heroLanes, type GdHeroLayout, type GdPlacedLane } from '@shared/guardian-marketing'
import { useSfMotion } from '@/components/software-factory/use-sf-motion'

const emit = defineEmits<{ interact: [name: string, detail: string] }>()

const root = ref<HTMLElement | null>(null)
const { animate } = useSfMotion(root)

const layouts = computed<GdHeroLayout[]>(() => [heroLanes(`wide`), heroLanes(`tall`)])

/** False until the visitor presses "After": the page's argument, drawn. */
const connected = ref<boolean>(false)

const setConnected = (value: boolean): void => {
    connected.value = value
    emit(`interact`, `hero_state`, value ? `after` : `before`)
}

const isCustomer = (lane: GdPlacedLane): boolean => lane.kind === `aws` || lane.kind === `cloudflare`

/** A lane carries packets when it is live: the Vulnesis and VDB lanes always, a customer lane once connected. */
const lit = (lane: GdPlacedLane): boolean => animate.value && (!isCustomer(lane) || connected.value)

const EXIT_GLYPHS: Record<string, string> = {
    messaging: `M4 5 H20 V15 H10 L6 19 V15 H4 Z`,
    workflow: `M6 4 V20 M6 9 C6 13 18 11 18 15 M18 15 V20 M18 4 V7`,
    send: `M12 4 A8 8 0 1 1 11.99 4 M12 8 V12 L15 14`,
}

const glyphAt = (x: number, y: number): string => `translate(${x - 8} ${y - 8}) scale(0.68)`
</script>

<template>
    <figure
        ref="root"
        class="gdh"
        :class="{ 'is-live': animate, 'is-connected': connected }"
    >
        <div
            class="gd-pills gdh__pills"
            role="group"
            aria-label="Before or after you connect a log"
        >
            <button
                type="button"
                class="gd-pill"
                :aria-pressed="!connected"
                @click="setConnected(false)"
            >
                Before you connect a log
            </button>
            <button
                type="button"
                class="gd-pill"
                :aria-pressed="connected"
                @click="setConnected(true)"
            >
                After
            </button>
        </div>
        <svg
            v-for="lay in layouts"
            :key="lay.kind"
            class="gdh__svg"
            :class="`gdh__svg--${lay.kind}`"
            :viewBox="`0 0 ${lay.width} ${lay.height}`"
            role="img"
            :aria-label="GD_HERO_ARIA"
        >
            <rect
                class="gdh__panel"
                x="1"
                y="1"
                :width="lay.width - 2"
                :height="lay.height - 2"
                rx="20"
            />

            <!-- Group titles -->
            <text
                v-for="g in lay.groups"
                :key="g.kind"
                class="t-mono"
                :class="g.kind === 'vulnetix' ? 't-mint' : ''"
                x="12"
                :y="g.y + 4"
            >
                {{ g.title.toUpperCase() }}
            </text>

            <!-- Lanes -->
            <g
                v-for="lane in lay.lanes"
                :key="lane.id"
                class="gdh__lane"
                :class="[`gdh__lane--${lane.kind}`, { 'is-dashed': isCustomer(lane) && !connected }]"
            >
                <text
                    class="t-label t-end"
                    :class="{ 't-small': lay.kind === 'tall' }"
                    :x="lane.start.x - 10"
                    :y="lane.start.y + 5"
                >
                    {{ lane.label }}
                </text>
                <path
                    class="gdh__path"
                    :d="lane.d"
                />
                <circle
                    v-if="lit(lane)"
                    class="gdh__packet"
                    r="4"
                >
                    <animateMotion
                        :path="lane.d"
                        :dur="lane.kind === 'vdb' ? '9s' : '3.2s'"
                        :begin="`-${(lane.start.y % 7) * 0.4}s`"
                        repeatCount="indefinite"
                    />
                </circle>
            </g>

            <!-- The seven tables -->
            <rect
                class="gdh__block"
                :x="lay.block.x - 6"
                :y="lay.block.y - 6"
                :width="lay.block.w + 12"
                :height="lay.block.h + 12"
                rx="14"
            />
            <g
                v-for="t in lay.tables"
                :key="t.name"
            >
                <rect
                    class="gdh__table"
                    :x="t.x"
                    :y="t.y"
                    :width="t.w"
                    :height="t.h"
                    rx="8"
                />
                <text
                    class="t-mono t-mint"
                    :x="t.x + 12"
                    :y="t.y + t.h / 2 + 4"
                >
                    {{ t.name }}
                </text>
            </g>

            <!-- The rule pass -->
            <line
                class="gdh__tick"
                :style="{ '--sweep': `${lay.block.w}px` }"
                :x1="animate ? lay.block.x : lay.block.x + lay.block.w / 2"
                :y1="lay.block.y - 6"
                :x2="animate ? lay.block.x : lay.block.x + lay.block.w / 2"
                :y2="lay.block.y + lay.block.h + 6"
            />
            <text
                class="t-mono t-mid t-mint"
                :x="lay.tick.label.x"
                :y="lay.tick.label.y"
            >
                {{ GD_TICK_LABEL }}
            </text>

            <!-- Exits -->
            <g
                v-for="e in lay.exits"
                :key="e.id"
                class="gdh__exit"
            >
                <path
                    class="gdh__exit-path"
                    :d="e.d"
                />
                <circle
                    class="gdh__exit-node"
                    :cx="e.at.x"
                    :cy="e.at.y"
                    r="15"
                />
                <path
                    class="gdh__exit-glyph"
                    :d="EXIT_GLYPHS[e.id]"
                    :transform="glyphAt(e.at.x, e.at.y)"
                />
                <template v-if="lay.kind === 'wide'">
                    <text
                        class="t-label"
                        :x="e.at.x + 24"
                        :y="e.at.y - 2"
                    >
                        {{ e.lines[0] }}
                    </text>
                    <text
                        class="t-label"
                        :x="e.at.x + 24"
                        :y="e.at.y + 16"
                    >
                        {{ e.lines[1] }}
                    </text>
                </template>
                <template v-else>
                    <text
                        class="t-label t-small t-mid"
                        :x="e.at.x"
                        :y="e.at.y + 32"
                    >
                        {{ e.lines[0] }}
                    </text>
                    <text
                        class="t-label t-small t-mid"
                        :x="e.at.x"
                        :y="e.at.y + 48"
                    >
                        {{ e.lines[1] }}
                    </text>
                </template>
            </g>
        </svg>
    </figure>
</template>

<style scoped lang="scss">
@use './gd-figure' as gd;

// The figure is its own container, so the layout follows the column it sits in. Below 560px
// the wide layout would render under 14px text, so the tall layout takes over.
.gdh {
    @include gd.pills;
    @include gd.svg-text;

    margin: 0;
    container-type: inline-size;
    font-family: gd.$sans;
}

.gdh__pills { margin-bottom: 12px; }

.gdh__svg {
    display: block;
    width: 100%;
    height: auto;
}

.gdh__svg--tall { display: none; }

@container (max-width: 559px) {
    .gdh__svg--wide { display: none; }

    .gdh__svg--tall {
        display: block;
        max-width: 440px;
        margin: 0 auto;
    }
}

.gdh__panel { fill: var(--vx-ink-2); stroke: gd.mint(30%); stroke-width: 1.5; }

.gdh__path { fill: none; stroke: gd.bone(45%); stroke-width: 3; stroke-linecap: round; transition: stroke 0.3s ease, stroke-dasharray 0.3s ease; }
.gdh__lane--vulnetix .gdh__path { stroke: var(--vx-mint); }
.gdh__lane--vdb .gdh__path { stroke: gd.mint(60%); stroke-width: 1.5; }
.gdh__lane--aws .gdh__path { stroke: var(--vx-sand-amber); }
.gdh__lane--cloudflare .gdh__path { stroke: var(--vx-coral); }
.gdh__lane.is-dashed .gdh__path { stroke-dasharray: 5 7; stroke: gd.bone(35%); }
.gdh__lane.is-dashed .t-label { fill: gd.bone(55%); }

.gdh__packet { fill: var(--vx-cream); filter: drop-shadow(0 0 5px var(--vx-mint)); }
.gdh__lane--aws .gdh__packet { fill: var(--vx-sand-amber); }
.gdh__lane--cloudflare .gdh__packet { fill: var(--vx-coral); }

.gdh__block { fill: var(--vx-ink-3); stroke: gd.mint(25%); stroke-width: 1.5; }
.gdh__table { fill: var(--vx-ink-2); stroke: gd.mint(55%); stroke-width: 1.5; }

.gdh__tick { stroke: var(--vx-mint); stroke-width: 2; stroke-linecap: round; opacity: 0.85; }
.is-live .gdh__tick { animation: gdh-sweep 4s linear infinite; }

.gdh__exit-path { fill: none; stroke: gd.bone(40%); stroke-width: 2.5; stroke-linecap: round; }
.gdh__exit-node { fill: var(--vx-ink-3); stroke: var(--vx-mint); stroke-width: 2; }
.gdh__exit-glyph { fill: none; stroke: var(--vx-mint); stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }

@keyframes gdh-sweep { to { transform: translateX(var(--sweep)); } }

@media (prefers-reduced-motion: reduce) {
    .is-live .gdh__tick { animation: none; }
    .gdh__path { transition: none; }
}
</style>
