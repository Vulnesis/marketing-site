<script setup lang="ts">
// The eleven quick-start templates. Pick one and its stages are drawn on a belt, with
// the switches (decisions, gates, approvals) in amber and the floor stations it passes
// lit underneath. Templates come from FACTORY_TEMPLATES in @shared/software-factory; the
// stage labels are descriptions of each template's flow, not node ids. The packet starts
// on scroll-in and is not drawn under prefers-reduced-motion.
import { computed, ref } from 'vue'
import { FACTORY_STATIONS, FACTORY_TEMPLATES, SWITCH_STATIONS, stationsUsed, switchCount, templateById } from '@shared/software-factory'
import { useSfMotion } from './use-sf-motion'

const emit = defineEmits<{ interact: [name: string, detail: string] }>()

const root = ref<HTMLElement | null>(null)
const { animate } = useSfMotion(root)
const selected = ref<string>(FACTORY_TEMPLATES[0].id)

const template = computed(() => templateById(selected.value))
const used = computed(() => new Set(stationsUsed(template.value)))
const switches = computed<number>(() => switchCount(template.value))

const W = 148
const GAP = 22
const Y = 40
const H = 96

const wrap = (text: string, max = 17): string[] => {
    const lines: string[] = []
    let line = ``

    for (const word of text.split(` `)) {
        if (line && `${line} ${word}`.length > max) {
            lines.push(line)
            line = word
        } else {
            line = line ? `${line} ${word}` : word
        }
    }

    if (line) lines.push(line)

    return lines
}

const nodes = computed(() => template.value.stages.map((s, i) => ({
    ...s,
    x: 10 + i * (W + GAP),
    lines: wrap(s.label),
    isSwitch: SWITCH_STATIONS.includes(s.station),
    stationLabel: FACTORY_STATIONS.find(f => f.id === s.station)?.label ?? ``,
})))

const beltEnd = computed<number>(() => 10 + template.value.stages.length * (W + GAP) - GAP)
const beltPath = computed<string>(() => `M 0 ${Y + H / 2} H ${beltEnd.value + 10}`)

const pick = (id: string): void => {
    selected.value = id
    emit(`interact`, `template`, id)
}

const ARIA = computed<string>(() => `${template.value.name}: ${template.value.stages.map(s => s.label).join(`, then `)}.`)
</script>

<template>
    <figure
        ref="root"
        class="sft"
        :class="{ 'is-live': animate }"
    >
        <p class="sf-group-label">
            {{ FACTORY_TEMPLATES.length }} quick-start templates
        </p>
        <ul
            class="sf-pills"
            role="group"
            aria-label="Quick-start templates"
        >
            <li
                v-for="t in FACTORY_TEMPLATES"
                :key="t.id"
            >
                <button
                    type="button"
                    class="sf-pill"
                    :aria-pressed="selected === t.id"
                    @click="pick(t.id)"
                >
                    {{ t.name }}
                </button>
            </li>
        </ul>

        <div
            class="sf-readout sft__head"
            aria-live="polite"
        >
            <h3>{{ template.name }}</h3>
            <p>{{ template.summary }}</p>
            <ul class="sf-tags">
                <li>Starts: {{ template.trigger }}</li>
                <li>{{ template.crew ?? 'Crew: your choice' }}</li>
                <li>{{ switches }} {{ switches === 1 ? 'switch' : 'switches' }}</li>
            </ul>
        </div>

        <div class="sf-scroll">
            <svg
                :key="template.id"
                :viewBox="`0 0 ${beltEnd + 20} 190`"
                role="img"
                :aria-label="ARIA"
            >
                <path
                    class="belt"
                    :d="beltPath"
                />
                <path
                    class="belt-flow"
                    :d="beltPath"
                />
                <g
                    v-for="(n, i) in nodes"
                    :key="`${n.station}-${i}`"
                >
                    <rect
                        class="node"
                        :class="{ 'node--switch': n.isSwitch }"
                        :x="n.x"
                        :y="Y"
                        :width="W"
                        :height="H"
                        rx="14"
                    />
                    <text
                        class="t-mono t-small"
                        :class="n.isSwitch ? 't-amber' : 't-mint'"
                        :x="n.x + 14"
                        :y="Y + 22"
                    >
                        {{ i + 1 }} {{ n.stationLabel.toUpperCase() }}
                    </text>
                    <text
                        v-for="(line, li) in n.lines"
                        :key="li"
                        class="t-label"
                        :x="n.x + 14"
                        :y="Y + 46 + li * 18"
                    >
                        {{ line }}
                    </text>
                </g>
                <circle
                    v-if="animate"
                    class="packet"
                    r="7"
                >
                    <animateMotion
                        :path="beltPath"
                        dur="8s"
                        repeatCount="indefinite"
                    />
                </circle>
            </svg>
        </div>

        <p class="sf-group-label sft__floor-label">
            Stations on the floor this template uses
        </p>
        <ul class="sft__floor">
            <li
                v-for="s in FACTORY_STATIONS"
                :key="s.id"
                :class="{ 'is-used': used.has(s.id), 'is-switch': s.kind === 'switch' }"
            >
                {{ s.label }}<span class="sf-sr"> {{ used.has(s.id) ? '(used)' : '(not used)' }}</span>
            </li>
        </ul>
    </figure>
</template>

<style scoped lang="scss">
@use './sf-figure' as sf;

.sft {
    @include sf.panel;
    @include sf.pills;
    @include sf.readout;
    @include sf.scroller(760px);
    @include sf.svg-text;
}

.sft__head { margin: 0 0 16px; }

.belt { fill: none; stroke: sf.bone(25%); stroke-width: 5; stroke-linecap: round; }
.belt-flow { fill: none; stroke: var(--vx-mint); stroke-width: 2; stroke-dasharray: 3 12; stroke-linecap: round; }
.node { fill: var(--vx-ink-3); stroke: sf.mint(60%); stroke-width: 2; }
.node--switch { stroke: var(--vx-sand-amber); }
.packet { fill: var(--vx-mint); filter: drop-shadow(0 0 5px var(--vx-mint)); }

.is-live .belt-flow { animation: sft-flow 1.4s linear infinite; }

.sft__floor-label { margin-top: 16px; }

.sft__floor {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin: 0;
    padding: 0;
    list-style: none;

    li {
        padding: 3px 10px;
        border: 1px solid sf.bone(20%);
        border-radius: var(--radius-pill);
        font-family: sf.$mono;
        font-size: 12px;
        color: sf.bone(45%);
    }

    li.is-used { border-color: var(--vx-mint); background: sf.mint(14%); color: var(--vx-mint); }
    li.is-used.is-switch { border-color: var(--vx-sand-amber); background: sf.amber(14%); color: var(--vx-sand-amber); }
}

.sf-sr {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
}

@keyframes sft-flow { to { stroke-dashoffset: -30; } }

@media (prefers-reduced-motion: reduce) {
    .is-live .belt-flow { animation: none; }
}
</style>
