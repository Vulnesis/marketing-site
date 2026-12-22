<script setup lang="ts">
// Prominent "How Vulnesis compares" landmark on every tool integration guide, and the
// one ink band on the page. Core message: Vulnesis is COMPATIBLE with (and sits on top
// of) the tool you already run. When a researched ToolProfile exists it renders a fair
// feature matrix (yes/partial/no) + "what the tool does well"; otherwise it falls back
// to the narrative two-card band. Driven by the same shared data as the SSR render
// (src/ssr/pages.ts → renderToolCompare) to avoid cloaking.
import MkBand from '@/components/marketing/mk-band.vue'
import { TOOL_COMPARE_SF_NOTE, getToolComparison } from '@shared/tool-comparisons'
import { getToolProfile, COMPARE_DIMENSIONS } from '@shared/tool-comparison-matrix'
import { TOOL_CATEGORY_LABELS } from '@shared/tool-categories'
import type { SastToolMeta } from './tools'

interface Props {
    tool: SastToolMeta
}

const props = defineProps<Props>()

const cmp = computed(() => getToolComparison(props.tool))
const profile = computed(() => getToolProfile(props.tool.slug))
const categoryRows = computed(() => COMPARE_DIMENSIONS.filter(d => d.group === 'category'))
const layerRows = computed(() => COMPARE_DIMENSIONS.filter(d => d.group === 'layer'))

const glyph = (v: string): string => (v === 'yes' ? '✓' : v === 'partial' ? '~' : '✗')
const cell = (key: string) => profile.value?.cells[key] ?? { v: 'no' as const }
const alsoLabels = computed(() =>
    (profile.value?.alsoCovers ?? []).map(id => TOOL_CATEGORY_LABELS[id]?.split(': ')[0] ?? id),
)
</script>

<template>
    <MkBand
        tone="ink"
        class="tool-compare"
        aria-labelledby="how-vulnetix-compares"
    >
        <div class="tool-compare__inner">
            <p class="tool-compare__eyebrow">Vulnesis + {{ tool.name }}</p>
            <h2 id="how-vulnetix-compares" class="tool-compare__heading">
                How Vulnesis compares: <em class="tool-compare__hl">better together</em>
            </h2>
            <p class="tool-compare__lead">
                Vulnesis does <strong>not</strong> replace {{ tool.name }}. Keep running it.
                Vulnesis sits <strong>on top of {{ tool.name }}</strong>, and every other scanner
                you already own, turning a pile of disconnected tool outputs into one prioritised,
                fixable queue.
            </p>

            <!-- Researched feature matrix -->
            <template v-if="profile">
                <p v-if="alsoLabels.length" class="tool-compare__also">
                    {{ tool.name }} is strongest at its core category, and also carries features in
                    <strong>{{ alsoLabels.join(', ') }}</strong>, just as Vulnesis spans categories.
                </p>

                <div class="tool-compare__table-wrap">
                    <table class="tool-compare__table">
                        <thead>
                            <tr>
                                <th>Capability</th>
                                <th class="tool-compare__ours">Vulnesis</th>
                                <th>{{ tool.name }}</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr class="tool-compare__grouprow">
                                <td colspan="3">Security coverage</td>
                            </tr>
                            <tr v-for="f in categoryRows" :key="f.key">
                                <td class="tool-compare__cap">{{ f.label }}</td>
                                <td class="tool-compare__ours">
                                    <span :class="`tool-compare__v tool-compare__v--${f.vulnetix.v}`">{{ glyph(f.vulnetix.v) }}</span>
                                    <span v-if="f.vulnetix.note" class="tool-compare__note">{{ f.vulnetix.note }}</span>
                                </td>
                                <td>
                                    <span :class="`tool-compare__v tool-compare__v--${cell(f.key).v}`">{{ glyph(cell(f.key).v) }}</span>
                                    <span v-if="cell(f.key).note" class="tool-compare__note">{{ cell(f.key).note }}</span>
                                </td>
                            </tr>
                            <tr class="tool-compare__grouprow">
                                <td colspan="3">The Vulnesis orchestration layer</td>
                            </tr>
                            <tr v-for="f in layerRows" :key="f.key">
                                <td class="tool-compare__cap">{{ f.label }}</td>
                                <td class="tool-compare__ours">
                                    <span :class="`tool-compare__v tool-compare__v--${f.vulnetix.v}`">{{ glyph(f.vulnetix.v) }}</span>
                                    <span v-if="f.vulnetix.note" class="tool-compare__note">{{ f.vulnetix.note }}</span>
                                </td>
                                <td>
                                    <span :class="`tool-compare__v tool-compare__v--${cell(f.key).v}`">{{ glyph(cell(f.key).v) }}</span>
                                    <span v-if="cell(f.key).note" class="tool-compare__note">{{ cell(f.key).note }}</span>
                                </td>
                            </tr>
                        </tbody>
                    </table>
                </div>
                <p class="tool-compare__legend"><span>✓ full</span> · <span>~ partial</span> · <span>✗ not covered</span></p>

                <div class="tool-compare__fair">
                    <h3 class="tool-compare__fair-title">What {{ tool.name }} does well</h3>
                    <ul class="tool-compare__strengths">
                        <li v-for="s in profile.theirStrengths" :key="s">{{ s }}</li>
                    </ul>
                    <p class="tool-compare__edge">
                        <strong>Where Vulnesis adds to it:</strong> {{ profile.vulnetixEdge }}
                    </p>
                </div>
            </template>

            <!-- Narrative fallback (no researched profile yet) -->
            <div v-else class="tool-compare__grid">
                <div class="tool-compare__card tool-compare__card--tool">
                    <p class="tool-compare__card-tag">{{ tool.name }} on its own</p>
                    <h3 class="tool-compare__card-title">{{ tool.name }}: {{ cmp.era }}</h3>
                    <ul class="tool-compare__list tool-compare__list--gap">
                        <li v-for="item in cmp.blindSpots" :key="item">{{ item }}</li>
                    </ul>
                </div>
                <div class="tool-compare__card tool-compare__card--vulnetix">
                    <p class="tool-compare__card-tag tool-compare__card-tag--edge">The Vulnesis layer</p>
                    <h3 class="tool-compare__card-title">Everything {{ tool.name }} feeds, made actionable</h3>
                    <ul class="tool-compare__list tool-compare__list--check">
                        <li v-for="item in cmp.vulnetixAdds" :key="item">{{ item }}</li>
                    </ul>
                </div>
            </div>

            <p class="tool-compare__footnote">
                No migration, no rip-and-replace. {{ tool.name }} keeps doing what it does best,
                Vulnesis adds the orchestration, exploit-intelligence prioritisation and remediation
                layer built for the way AppSec works today. {{ TOOL_COMPARE_SF_NOTE }}
                <RouterLink to="/features/software-factory">How Software Factory works</RouterLink>.
            </p>
        </div>
    </MkBand>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;

// The matrix and its notes keep a readable width inside the 1360px column.
.tool-compare__inner {
    max-width: 1080px;
}

.tool-compare__eyebrow {
    font-family: mk.$mono;
    font-size: 12px;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    line-height: 1.4;
    color: var(--vx-mint);
    margin: 0;
}

.tool-compare__heading {
    font-family: mk.$display;
    font-weight: 400;
    font-size: 52px;
    line-height: 1.04;
    color: var(--vx-cream);
    margin: 14px 0 0;

    @media (max-width: mk.$bp-md) { font-size: 42px; }
    @media (max-width: mk.$bp-sm) { font-size: 34px; }
}

.tool-compare__hl { font-style: italic; color: var(--vx-mint); }

.tool-compare__lead {
    font-size: 18px;
    color: mk.$on-dark-body;
    line-height: 1.65;
    max-width: 64ch;
    margin: 20px 0 32px;

    strong { color: var(--vx-cream); font-weight: 600; }
}

.tool-compare__also {
    font-size: 15px;
    color: mk.$on-dark-body;
    line-height: 1.6;
    max-width: 64ch;
    margin: 0 0 24px;

    strong { color: var(--vx-mint); font-weight: 600; }
}

// ── Matrix ───────────────────────────────────────────────────────────────────
.tool-compare__table-wrap {
    overflow-x: auto;
    border-radius: 14px;
    border: 1px solid var(--vx-hairline-on-dark);
    background: var(--vx-ink-2);
}

.tool-compare__table {
    width: 100%;
    border-collapse: collapse;
    font-size: 15px;
    min-width: 560px;
}

.tool-compare__table th {
    text-align: left;
    padding: 12px 16px;
    background: var(--vx-ink-3);
    color: mk.$on-dark-body;
    font-family: mk.$mono;
    font-size: 11px;
    font-weight: 400;
    text-transform: uppercase;
    letter-spacing: 0.12em;
    position: sticky;
    top: 0;
}

.tool-compare__table td {
    padding: 12px 16px;
    border-top: 1px solid var(--vx-hairline-on-dark);
    vertical-align: top;
    color: mk.$on-dark-body;
}

.tool-compare__grouprow td {
    background: mk.mint(6%);
    color: var(--vx-mint);
    font-family: mk.$mono;
    font-size: 11px;
    text-transform: uppercase;
    letter-spacing: 0.12em;
}

.tool-compare__cap { font-weight: 600; color: var(--vx-cream); }

.tool-compare__ours { background: mk.mint(5%); }
th.tool-compare__ours { color: var(--vx-mint); }

// Each verdict is a glyph and a legend word, never colour alone.
.tool-compare__v {
    font-weight: 500;
    font-size: 16px;
    font-family: mk.$mono;
}

.tool-compare__v--yes { color: var(--vx-mint); }
.tool-compare__v--partial { color: var(--vx-sand-amber); }
.tool-compare__v--no { color: mk.$on-dark-faint; }

.tool-compare__note {
    display: block;
    color: mk.$on-dark-faint;
    font-size: 13px;
    font-weight: 400;
    line-height: 1.45;
    margin-top: 4px;
}

.tool-compare__legend {
    font-family: mk.$mono;
    font-size: 12px;
    color: mk.$on-dark-faint;
    margin: 12px 0 0;

    span { white-space: nowrap; }
}

// ── Fair "what they do well" ──────────────────────────────────────────────────
.tool-compare__fair {
    margin-top: 40px;
    background: var(--vx-ink-2);
    border: 1px solid var(--vx-hairline-on-dark);
    border-radius: 16px;
    padding: 28px;
}

.tool-compare__fair-title {
    font-family: mk.$display;
    font-weight: 400;
    font-size: 30px;
    line-height: 1.1;
    color: var(--vx-cream);
    margin: 0 0 18px;
}

.tool-compare__strengths {
    list-style: none;
    padding: 0;
    margin: 0 0 20px;

    li {
        position: relative;
        padding-left: 26px;
        font-size: 15px;
        line-height: 1.6;
        color: mk.$on-dark-body;
        margin-bottom: 12px;

        &::before {
            content: '★';
            position: absolute;
            left: 0;
            top: 0;
            color: var(--vx-sand);
        }

        &:last-child { margin-bottom: 0; }
    }
}

.tool-compare__edge {
    font-size: 15px;
    line-height: 1.65;
    color: mk.$on-dark-body;
    background: mk.mint(7%);
    border: 1px solid mk.mint(20%);
    padding: 16px 18px;
    border-radius: 12px;
    margin: 0;

    strong { color: var(--vx-cream); }
}

// ── Narrative fallback cards ──────────────────────────────────────────────────
.tool-compare__grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 20px;

    @media (max-width: mk.$bp-sm) { grid-template-columns: minmax(0, 1fr); }
}

.tool-compare__card {
    border-radius: 16px;
    padding: 28px;

    &--tool {
        background: var(--vx-ink-2);
        border: 1px solid var(--vx-hairline-on-dark);
    }

    &--vulnetix {
        background: var(--vx-ink-3);
        border: 1px solid var(--vx-mint-30);
    }
}

.tool-compare__card-tag {
    display: inline-block;
    font-family: mk.$mono;
    font-size: 11px;
    text-transform: uppercase;
    letter-spacing: 0.12em;
    color: mk.$on-dark-body;
    background: transparent;
    border: 1px solid var(--vx-hairline-on-dark);
    padding: 4px 10px;
    border-radius: var(--radius-pill);
    margin: 0 0 16px;

    &--edge {
        color: var(--vx-ink);
        background: var(--vx-mint);
        border-color: var(--vx-mint);
    }
}

.tool-compare__card-title {
    font-size: 17px;
    font-weight: 600;
    color: var(--vx-cream);
    line-height: 1.4;
    margin: 0 0 18px;
}

.tool-compare__list {
    list-style: none;
    padding: 0;
    margin: 0;

    li {
        position: relative;
        padding-left: 28px;
        font-size: 15px;
        line-height: 1.6;
        color: mk.$on-dark-body;
        margin-bottom: 14px;

        &:last-child { margin-bottom: 0; }
    }
}

// A short rule marks a gap; the check marks what Vulnesis adds.
.tool-compare__list--gap li::before {
    content: '';
    position: absolute;
    left: 0;
    top: 0.8em;
    width: 12px;
    height: 2px;
    background: mk.$on-dark-faint;
}

.tool-compare__list--check li {
    color: var(--vx-bone);

    &::before {
        content: '✓';
        position: absolute;
        left: 0;
        top: 0;
        color: var(--vx-mint);
        font-weight: 600;
    }
}

.tool-compare__footnote {
    font-size: 15px;
    color: mk.$on-dark-faint;
    line-height: 1.6;
    max-width: 64ch;
    margin: 36px 0 0;

    a {
        color: var(--vx-mint);
        font-weight: 600;

        &:hover { color: var(--vx-cream); }
    }
}
</style>
