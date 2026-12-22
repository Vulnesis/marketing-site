<script setup lang="ts">
// One read of the repository fans out to twelve scan categories, and each category
// lands in SARIF, CycloneDX, VEX or the exit code. Picking a category lights its
// path and shows what it covers.
import { computed, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { SCAN_ARTEFACTS, SCAN_CATEGORIES, SCAN_OVERVIEW, type ScanArtefact, type ScanCategory } from '@shared/code-scanner-content'

const emit = defineEmits<{ (e: 'crossLink', to: string): void }>()

const selected = ref<number>(-1)

const ARTEFACT_Y: Record<ScanArtefact, number> = { sarif: 110, cdx: 230, vex: 350, exit: 470 }
const ARTEFACT_ORDER: ScanArtefact[] = ['sarif', 'cdx', 'vex', 'exit']

const catY = (i: number): number => 34 + i * 44

// Rays only tell twelve paths apart (each is named on its button), so they cycle
// through the brand tokens that read on ink rather than carry per-category hues.
const RAY_TOKENS: string[] = [`--vx-mint`, `--vx-sand`, `--vx-mint-light`, `--vx-sand-amber`, `--vx-bone`, `--vx-mint-strong`]

const rayColour = (i: number): string => `var(${RAY_TOKENS[i % RAY_TOKENS.length]})`

const state = (i: number): string => (selected.value < 0 ? '' : selected.value === i ? 'on' : 'off')

const artefactState = (a: ScanArtefact): string => {
    if (selected.value < 0) return ''

    return SCAN_CATEGORIES[selected.value].artefacts.includes(a) ? 'on' : 'off'
}

const rayPath = (i: number): string => `M 614 280 C 690 280, 690 ${catY(i)}, 760 ${catY(i)}`
const linkPath = (i: number, a: ScanArtefact): string => `M 930 ${catY(i)} C 965 ${catY(i)}, 965 ${ARTEFACT_Y[a]}, 1000 ${ARTEFACT_Y[a]}`

const current = computed<ScanCategory | null>(() => (selected.value < 0 ? null : SCAN_CATEGORIES[selected.value]))

const label = computed<string>(() => {
    if (!current.value) return 'The repository is read once by vulnesis scan and fans out to twelve categories, which write SARIF, CycloneDX, VEX and the exit code.'

    return `${current.value.abbr} writes to ${current.value.artefacts.map(a => SCAN_ARTEFACTS[a].label).join(' and ')}.`
})

const toggle = (i: number): void => {
    selected.value = selected.value === i ? -1 : i
}
</script>

<template>
    <div class="cs-fan">
        <svg
            class="cs-fan__svg"
            viewBox="0 0 1200 560"
            role="img"
            :aria-label="label"
        >
            <rect
                class="box"
                x="20"
                y="150"
                width="240"
                height="260"
                rx="12"
            />
            <text
                x="40"
                y="182"
                font-size="12"
                class="m head"
            >your repository</text>
            <text
                x="40"
                y="214"
                font-size="13"
                font-weight="600"
            >Manifests and lockfiles</text>
            <text
                class="m mu"
                x="40"
                y="232"
                font-size="11"
            >60+ formats, 40+ ecosystems</text>
            <text
                x="40"
                y="262"
                font-size="13"
                font-weight="600"
            >Source code</text>
            <text
                class="m mu"
                x="40"
                y="280"
                font-size="11"
            >20+ languages</text>
            <text
                x="40"
                y="310"
                font-size="13"
                font-weight="600"
            >Dockerfiles, Compose, Helm</text>
            <text
                x="40"
                y="340"
                font-size="13"
                font-weight="600"
            >Terraform, Actions, Bazel</text>
            <text
                x="40"
                y="370"
                font-size="13"
                font-weight="600"
            >Config, keys, commits</text>
            <line
                class="beam"
                x1="262"
                y1="280"
                x2="482"
                y2="280"
            />
            <path
                class="flow flow--white"
                d="M 262 280 L 482 280"
                pathLength="600"
            />
            <polygon
                class="glass"
                points="484,180 484,380 614,280"
            />
            <text
                x="526"
                y="404"
                font-size="12"
                text-anchor="middle"
                class="m tool-name"
            >vulnesis scan</text>

            <template
                v-for="(c, i) in SCAN_CATEGORIES"
                :key="`ray-${c.id}`"
            >
                <path
                    class="ray"
                    :class="state(i)"
                    :d="rayPath(i)"
                    :stroke="rayColour(i)"
                />
                <path
                    class="pul"
                    :class="state(i)"
                    :d="rayPath(i)"
                    pathLength="600"
                    :style="{ animationDelay: `${i * 0.2}s`, stroke: rayColour(i) }"
                />
            </template>
            <g
                v-for="(c, i) in SCAN_CATEGORIES"
                :key="`cat-${c.id}`"
                class="cat"
                :class="state(i)"
            >
                <rect
                    x="760"
                    :y="catY(i) - 16"
                    width="170"
                    height="32"
                    rx="6"
                />
                <text
                    x="776"
                    :y="catY(i) + 5"
                >{{ c.title.length > 22 ? c.abbr : c.title }}</text>
            </g>
            <template
                v-for="(c, i) in SCAN_CATEGORIES"
                :key="`lk-${c.id}`"
            >
                <path
                    v-for="a in c.artefacts"
                    :key="`${c.id}-${a}`"
                    class="lk"
                    :class="state(i)"
                    :d="linkPath(i, a)"
                    :stroke="rayColour(i)"
                />
            </template>
            <g
                v-for="a in ARTEFACT_ORDER"
                :key="a"
                class="art"
                :class="artefactState(a)"
            >
                <rect
                    x="1000"
                    :y="ARTEFACT_Y[a] - 28"
                    width="190"
                    height="56"
                    rx="8"
                />
                <text
                    x="1014"
                    :y="ARTEFACT_Y[a] - 4"
                    font-size="13"
                    font-weight="700"
                >{{ SCAN_ARTEFACTS[a].label }}</text>
                <text
                    class="m mu"
                    x="1014"
                    :y="ARTEFACT_Y[a] + 15"
                    font-size="10.5"
                >{{ SCAN_ARTEFACTS[a].detail }}</text>
            </g>
        </svg>

        <div
            class="cs-fan__btns"
            role="group"
            aria-label="Category"
        >
            <button
                v-for="(c, i) in SCAN_CATEGORIES"
                :key="c.id"
                type="button"
                :aria-pressed="selected === i"
                @click="toggle(i)"
            >
                <i
                    aria-hidden="true"
                    :style="{ background: rayColour(i) }"
                />{{ c.abbr }}
            </button>
        </div>

        <div
            class="cs-fan__detail"
            aria-live="polite"
        >
            <div>
                <h3>{{ current ? current.title : SCAN_OVERVIEW.title }}</h3>
                <p>{{ current ? current.description : SCAN_OVERVIEW.description }}</p>
                <RouterLink
                    v-if="current && current.to"
                    :to="current.to"
                    class="cs-fan__to"
                    @click="emit('crossLink', current.to)"
                >
                    How {{ current.abbr }} works →
                </RouterLink>
            </div>
            <ul>
                <li
                    v-for="f in (current ? current.features : SCAN_OVERVIEW.features)"
                    :key="f"
                >
                    {{ f }}
                </li>
            </ul>
        </div>
    </div>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;
@use "cs-svg" as cs;

// Drawn for an ink band.
.cs-fan__svg {
    @include cs.svg-dark;

    margin-top: 36px;

    .head { fill: var(--vx-sand); }
    .tool-name { fill: var(--vx-mint); }
    .beam { stroke: var(--vx-cream); stroke-width: 6; stroke-linecap: round; opacity: 0.9; }
    .flow { @include cs.flow(var(--vx-cream)); stroke-width: 4; }
    .glass { fill: var(--vx-mint-12); stroke: var(--vx-mint); stroke-width: 2; }
    .ray { fill: none; stroke-width: 2; stroke-opacity: 0.55; transition: stroke-opacity 0.3s, stroke-width 0.3s; }
    .ray.on { stroke-width: 3.4; stroke-opacity: 1; }
    .ray.off { stroke-opacity: 0.1; }
    .pul { @include cs.flow; stroke-width: 3; animation-duration: 2.6s; }
    .pul.off { opacity: 0; }
    .cat rect { fill: mk.bone(5%); stroke: mk.bone(20%); transition: all 0.3s; }
    .cat.on rect { fill: mk.bone(14%); stroke: var(--vx-cream); stroke-width: 1.6; }
    .cat.off { opacity: 0.35; }
    .cat text { font-size: 13px; font-weight: 600; }
    .lk { fill: none; stroke-width: 1.3; stroke-opacity: 0.35; }
    .lk.on { stroke-opacity: 1; stroke-width: 2.4; }
    .lk.off { stroke-opacity: 0.06; }
    .art rect { fill: var(--vx-mint-08); stroke: color-mix(in srgb, var(--vx-mint) 50%, transparent); }
    .art.on rect { fill: color-mix(in srgb, var(--vx-mint) 18%, transparent); stroke: var(--vx-mint); stroke-width: 2; }
    .art.off { opacity: 0.4; }

    @media (prefers-reduced-motion: reduce) {
        .ray, .cat rect { transition: none; }
    }
}

.cs-fan__btns {
    display: grid;
    grid-template-columns: repeat(6, minmax(0, 1fr));
    gap: 8px;
    margin-top: 28px;

    button {
        min-height: 48px;
        padding: 6px 10px;
        border-radius: 10px;
        border: 1px solid mk.bone(16%);
        background: transparent;
        color: var(--vx-cream);
        display: flex;
        align-items: center;
        gap: 10px;
        font-family: mk.$sans;
        font-size: 14px;
        font-weight: 600;
        cursor: pointer;

        &:hover { background: mk.bone(6%); }
        &[aria-pressed='true'] { background: var(--vx-cream); color: var(--vx-ink); border-color: var(--vx-cream); }
        &:focus-visible { outline: 2px solid var(--vx-mint); outline-offset: 2px; }
    }

    i { width: 10px; height: 10px; border-radius: 50%; flex: none; display: block; }

    @media (max-width: mk.$bp-md) { grid-template-columns: repeat(3, minmax(0, 1fr)); }
}

.cs-fan__detail {
    display: grid;
    grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr);
    gap: 40px;
    margin-top: 28px;
    padding-top: 28px;
    border-top: 1px solid var(--vx-hairline-on-dark);
    min-height: 190px;

    h3 { margin: 0 0 10px; font-family: mk.$display; font-size: 34px; font-weight: 400; line-height: 1.1; color: var(--vx-cream); }
    p { margin: 0; font-size: 15px; line-height: 1.6; color: mk.$on-dark-body; }
    ul { list-style: none; margin: 0; padding: 0; }

    li {
        position: relative;
        padding: 7px 0 7px 22px;
        font-size: 15px;
        color: mk.$on-dark-body;
        border-bottom: 1px solid var(--vx-hairline-on-dark);

        &::before { content: ""; position: absolute; left: 0; top: 16px; width: 10px; height: 2px; background: var(--vx-mint); }
    }

    @media (max-width: mk.$bp-md) { grid-template-columns: minmax(0, 1fr); }
}

.cs-fan__to { display: inline-block; margin-top: 14px; font-size: 15px; font-weight: 600; text-decoration: none; color: var(--vx-mint); }
</style>
