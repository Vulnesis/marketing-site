<script setup lang="ts">
// A package's version history as a timeline, oldest to newest. Each marker says
// whether the version is clean, vulnerable or has a malware report by its glyph
// (a tick, an exclamation mark, a cross) as well as its colour. Labels above name
// the version you run, the pick and the policies that chose it. Clicking a version
// pins it. A version the packages that depend on this one rule out is shown struck
// through and cannot be picked.
import type { StripCell } from '@/shared/manifest-curator/list'
import type { VersionState } from '@/shared/manifest-curator/types'

defineProps<{ cells: StripCell[] }>()

defineEmits<{ pick: [version: string] }>()

const STATE_TEXT: Record<VersionState, string> = {
    clean: 'no known problems',
    vulnerable: 'known vulnerabilities',
    malware: 'malware report',
}

// The glyph inside each marker, on a 24 by 24 grid.
const GLYPH: Record<VersionState, string> = {
    clean: 'M7 12l3 3 7-7',
    vulnerable: 'M12 7v6M12 16.5v.5',
    malware: 'M8.5 8.5l7 7M15.5 8.5l-7 7',
}

const LEGEND: { state: VersionState, text: string }[] = [
    { state: 'clean', text: 'No known problems' },
    { state: 'vulnerable', text: 'Known vulnerabilities' },
    { state: 'malware', text: 'Malware report' },
]

const labelOf = (c: StripCell): string => [
    c.version,
    STATE_TEXT[c.state],
    c.installed ? 'the version you run' : '',
    c.target ? 'the pick' : '',
    c.pinned ? 'pinned' : '',
    c.inRange ? '' : 'outside the range its parents allow',
].filter(Boolean).join(', ')

const subOf = (c: StripCell): string => {
    if (!c.inRange) return 'Outside range'
    if (c.pinned) return 'Pinned'

    return ''
}
</script>

<template>
    <div class="cu-vs">
        <div class="cu-strip">
            <button
                v-for="(c, i) in cells"
                :key="c.version"
                type="button"
                class="cu-cell"
                :class="[
                    `cu-cell--${c.state}`,
                    { 'cu-cell--target': c.target, 'cu-cell--installed': c.installed, 'cu-cell--first': i === 0, 'cu-cell--last': i === cells.length - 1, 'cu-cell--out': !c.inRange },
                ]"
                :disabled="!c.inRange"
                :aria-label="labelOf(c)"
                @click="$emit('pick', c.version)"
            >
                <span class="cu-cell__tags">
                    <span
                        v-if="c.target"
                        class="cu-tag cu-tag--pick"
                    >Pick</span>
                    <span
                        v-if="c.installed"
                        class="cu-tag cu-tag--run"
                    >You run</span>
                    <span
                        v-for="t in c.tags"
                        :key="t"
                        class="cu-tag cu-tag--policy"
                    >{{ t }}</span>
                </span>
                <span class="cu-cell__track">
                    <svg
                        class="cu-cell__mark"
                        width="22"
                        height="22"
                        viewBox="0 0 24 24"
                        aria-hidden="true"
                    >
                        <circle
                            class="cu-cell__ring"
                            cx="12"
                            cy="12"
                            r="10"
                        />
                        <path
                            class="cu-cell__glyph"
                            :d="GLYPH[c.state]"
                        />
                    </svg>
                </span>
                <span class="cu-cell__ver">{{ c.version }}</span>
                <span class="cu-cell__sub">{{ subOf(c) }}</span>
            </button>
        </div>
        <div class="cu-legend">
            <span
                v-for="l in LEGEND"
                :key="l.state"
                :class="`cu-legend__item cu-cell--${l.state}`"
            >
                <svg
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                >
                    <circle
                        class="cu-cell__ring"
                        cx="12"
                        cy="12"
                        r="10"
                    />
                    <path
                        class="cu-cell__glyph"
                        :d="GLYPH[l.state]"
                    />
                </svg>
                {{ l.text }}
            </span>
        </div>
    </div>
</template>

<style scoped lang="scss">
.cu-vs { display: flex; flex-direction: column; gap: 8px; }

.cu-strip {
    display: flex;
    overflow-x: auto;
    padding-bottom: 4px;
}

.cu-cell {
    --cu-mark: var(--vx-text-muted);

    position: relative;
    display: flex;
    flex: 1 0 92px;
    max-width: 140px;
    flex-direction: column;
    align-items: center;
    gap: 4px;
    min-height: 100px;
    padding: 0 2px 4px;
    border: 0;
    border-radius: 8px;
    background: transparent;
    color: var(--vx-text);
    font: inherit;
    cursor: pointer;

    &:hover:not(:disabled) { background: var(--vx-accent-wash); }
    &:focus-visible { outline: 2px solid var(--vx-accent-fg); outline-offset: 2px; }
    &--out { opacity: 0.5; cursor: not-allowed; }
    &--out .cu-cell__ver { text-decoration: line-through; }

    &--clean { --cu-mark: var(--vx-ok-fg); }
    &--vulnerable { --cu-mark: var(--vx-warn-line); }
    &--malware { --cu-mark: var(--vx-danger-line); }
}

.cu-cell__tags {
    display: flex;
    min-height: 40px;
    flex-direction: column;
    align-items: center;
    justify-content: flex-end;
    gap: 2px;
}

.cu-tag {
    padding: 0 5px;
    border-radius: 4px;
    font-size: 0.62rem;
    font-weight: 700;
    letter-spacing: 0.04em;
    line-height: 1.6;
    text-transform: uppercase;
    white-space: nowrap;

    &--pick { background: var(--vx-selected); color: var(--vx-on-selected); }
    &--run { border: 1px solid var(--vx-line-strong); background: var(--vx-lane); color: var(--vx-text); }
    &--policy { background: var(--vx-ok-wash); color: var(--vx-ok-fg); }
}

.cu-cell__track {
    position: relative;
    display: grid;
    width: 100%;
    height: 26px;
    place-items: center;

    &::before {
        content: '';
        position: absolute;
        top: 50%;
        right: 0;
        left: 0;
        height: 2px;
        margin-top: -1px;
        background: var(--vx-line-strong);
    }
}

.cu-cell--first .cu-cell__track::before { left: 50%; }
.cu-cell--last .cu-cell__track::before { right: 50%; }

.cu-cell__mark { position: relative; z-index: 1; overflow: visible; }

.cu-cell__ring {
    fill: var(--vx-raised);
    stroke: var(--cu-mark);
    stroke-width: 2;
}

.cu-cell__glyph {
    fill: none;
    stroke: var(--cu-mark);
    stroke-linecap: round;
    stroke-linejoin: round;
    stroke-width: 2.6;
}

// The pick carries a heavier, selection-coloured ring; the glyph keeps its state.
.cu-cell--target .cu-cell__ring { stroke: var(--vx-selected); stroke-width: 3.5; }
.cu-cell--installed .cu-cell__ring { stroke-dasharray: 3 2; }
.cu-cell--installed.cu-cell--target .cu-cell__ring { stroke-dasharray: none; }

.cu-cell__ver { font-family: var(--font-mono); font-size: 0.75rem; }
.cu-cell--target .cu-cell__ver, .cu-cell--installed .cu-cell__ver { font-weight: 700; }
.cu-cell__sub { min-height: 14px; color: var(--vx-text-muted); font-size: 0.7rem; }

.cu-legend {
    display: flex;
    flex-wrap: wrap;
    gap: 16px;
    color: var(--vx-text-muted);
    font-size: 0.75rem;
}

.cu-legend__item { display: inline-flex; align-items: center; gap: 6px; }
</style>
