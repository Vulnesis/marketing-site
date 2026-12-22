<script setup lang="ts">
// Known ways malware spreads through GitHub, one row per vector: the incident, the
// mechanism, the rule, detector or API call in Vulnesis that catches each step,
// what nothing in Vulnesis covers, and what nine other tools list for it. Marks are
// a dated snapshot (GH_MATRIX_AS_OF). Data: @shared/github-scanning-vectors.
import { computed, ref } from 'vue'
import {
    COVERAGE_LABEL,
    GH_COLUMNS,
    GH_MATRIX_AS_OF,
    GH_MATRIX_AS_OF_LABEL,
    GH_MATRIX_CHANGE_NOTE,
    GH_TOOLS,
    GH_VECTORS,
    GH_VECTOR_GROUPS,
    type CoverageLevel,
    type GhColumnKey,
    type GhTool,
    type GhToolKey,
    type GhVectorGroup,
} from '@shared/github-scanning-vectors'

const emit = defineEmits<{ (e: 'crossLink', target: string): void }>()

type Filter = GhVectorGroup | 'all'

const filter = ref<Filter>('all')

const groups = computed(() => [
    { key: 'all' as Filter, label: 'All vectors', n: GH_VECTORS.length },
    ...GH_VECTOR_GROUPS.map(g => ({ key: g.key as Filter, label: g.label, n: GH_VECTORS.filter(v => v.group === g.key).length })),
])

const columnAbbr = (k: GhColumnKey): string => GH_COLUMNS.find(c => c.key === k)?.abbr ?? k
const tool = (k: GhToolKey): GhTool | undefined => GH_TOOLS.find(t => t.key === k)

const rows = computed(() => GH_VECTORS
    .filter(v => filter.value === 'all' || v.group === filter.value)
    .map(v => ({
        ...v,
        marks: v.coverage.map((c, i) => ({ level: c, label: `${GH_COLUMNS[i].abbr}: ${COVERAGE_LABEL[c]}` })),
        toolMarks: v.tools.map((c, i) => ({ level: c, label: `${GH_TOOLS[i].name}: ${COVERAGE_LABEL[c]}` })),
        catchRows: v.catches.map(c => ({ who: columnAbbr(c.by), text: c.text })),
        notes: v.toolNotes.map(n => ({ name: tool(n.tool)?.name ?? n.tool, url: tool(n.tool)?.url ?? '', text: n.text })),
    })))

const markClass = (level: CoverageLevel): string => (level === 2 ? 'is-full' : level === 1 ? 'is-half' : 'is-none')
</script>

<template>
    <div class="ghv">
        <div class="ghv__top">
            <dl class="ghv__legend">
                <template
                    v-for="c in GH_COLUMNS"
                    :key="c.key"
                >
                    <dt>{{ c.abbr }}</dt>
                    <dd>{{ c.label }}</dd>
                </template>
                <dt class="ghv__key">
                    <span><i class="ghv__mark is-full" />catches it</span>
                    <span><i class="ghv__mark is-half" />one step of it</span>
                    <span><i class="ghv__mark is-none" />no</span>
                </dt>
                <dd class="ghv__legend-note">
                    Other tools are marked in grey from public docs, rule lists and launch posts as of {{ GH_MATRIX_AS_OF_LABEL }}. Open a row for the rule IDs behind each mark.
                </dd>
            </dl>
        </div>

        <p class="ghv__date">
            <span
                class="ghv__date-tag"
                :data-as-of="GH_MATRIX_AS_OF"
            >As of {{ GH_MATRIX_AS_OF_LABEL }}</span>
            <span>{{ GH_MATRIX_CHANGE_NOTE }}</span>
        </p>

        <div
            class="ghv__filter"
            role="group"
            aria-label="Filter vectors"
        >
            <button
                v-for="g in groups"
                :key="g.key"
                type="button"
                :class="{ 'is-on': filter === g.key }"
                :aria-pressed="filter === g.key ? 'true' : 'false'"
                @click="filter = g.key"
            >
                {{ g.label }} <span>{{ g.n }}</span>
            </button>
        </div>

        <div class="ghv__frame">
            <div class="ghv__matrix">
                <div
                    class="ghv__grid ghv__bands"
                    aria-hidden="true"
                >
                    <span class="ghv__band ghv__band--vx">Vulnesis</span>
                    <span class="ghv__band ghv__band--tools">Other tools</span>
                </div>
                <div class="ghv__grid ghv__head">
                    <span />
                    <span>Vector</span>
                    <span>Mechanism</span>
                    <span
                        v-for="c in GH_COLUMNS"
                        :key="c.key"
                        class="ghv__vlabel ghv__vlabel--vx"
                    >{{ c.abbr }}</span>
                    <span />
                    <a
                        v-for="t in GH_TOOLS"
                        :key="t.key"
                        :href="t.url"
                        target="_blank"
                        rel="noopener noreferrer"
                        class="ghv__vlabel"
                        @click="emit('crossLink', `tool_${t.key}`)"
                    >{{ t.name }}</a>
                </div>
                <details
                    v-for="v in rows"
                    :key="v.name"
                    class="ghv__row"
                >
                    <summary class="ghv__grid">
                        <svg
                            class="ghv__chev"
                            aria-hidden="true"
                            width="16"
                            height="16"
                            viewBox="0 0 16 16"
                        ><path d="M6 3l5 5-5 5" /></svg>
                        <span class="ghv__name">
                            <span>{{ v.name }}</span>
                            <span class="ghv__seen">{{ v.seenIn }}</span>
                        </span>
                        <span class="ghv__mech">{{ v.mechanism }}</span>
                        <span
                            v-for="(m, i) in v.marks"
                            :key="`vx-${i}`"
                            class="ghv__cell"
                            :title="m.label"
                        ><i
                            class="ghv__mark"
                            :class="markClass(m.level)"
                            role="img"
                            :aria-label="m.label"
                        /></span>
                        <span
                            class="ghv__divider"
                            aria-hidden="true"
                        />
                        <span
                            v-for="(m, i) in v.toolMarks"
                            :key="`t-${i}`"
                            class="ghv__cell"
                            :title="m.label"
                        ><i
                            class="ghv__mark ghv__mark--tool"
                            :class="markClass(m.level)"
                            role="img"
                            :aria-label="m.label"
                        /></span>
                    </summary>
                    <div class="ghv__body">
                        <div class="ghv__how">
                            <p>{{ v.how }}</p>
                            <ul class="ghv__incidents">
                                <li
                                    v-for="inc in v.incidents"
                                    :key="inc.url"
                                >
                                    <span><strong>{{ inc.title }}</strong>, {{ inc.date }}</span>
                                    <a
                                        :href="inc.url"
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        @click="emit('crossLink', 'malware_source')"
                                    >{{ inc.source }}</a>
                                </li>
                            </ul>
                        </div>
                        <div class="ghv__catches">
                            <span class="ghv__label">Where Vulnesis catches it</span>
                            <div
                                v-for="(c, i) in v.catchRows"
                                :key="i"
                                class="ghv__catch"
                            >
                                <span>{{ c.who }}</span>
                                <span>{{ c.text }}</span>
                            </div>
                            <p class="ghv__gap">
                                <strong>Not covered: </strong>{{ v.gap }}
                            </p>
                            <span class="ghv__label ghv__label--tools">Other tools</span>
                            <div
                                v-for="n in v.notes"
                                :key="n.name"
                                class="ghv__catch ghv__catch--tool"
                            >
                                <a
                                    :href="n.url"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    @click="emit('crossLink', 'tool_note')"
                                >{{ n.name }}</a>
                                <span>{{ n.text }}</span>
                            </div>
                            <p
                                v-if="!v.notes.length"
                                class="ghv__none"
                            >
                                None of the nine tools lists a check for this vector.
                            </p>
                        </div>
                    </div>
                </details>
            </div>
        </div>
        <p class="ghv__foot">
            Sources are the original research posts and advisories. Figures are as reported there; where reports disagree the page gives the range.
        </p>
    </div>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;

$cols: 28px minmax(0, 3fr) minmax(0, 4fr) repeat(5, 38px) 10px repeat(9, 38px);

.ghv { margin-top: 32px; text-align: left; }

.ghv__legend {
    margin: 0;
    display: grid;
    grid-template-columns: auto 1fr;
    gap: 6px 12px;
    font-size: 13px;
    background: var(--vx-white);
    border: 1px solid var(--vx-border);
    border-radius: 12px;
    padding: 16px 18px;
    max-width: 760px;

    dt { font-family: mk.$mono; font-weight: 500; }
    dd { margin: 0; color: var(--vx-fg-muted); }
}

.ghv__key {
    grid-column: 1 / -1;
    margin-top: 6px;
    display: flex;
    gap: 16px;
    flex-wrap: wrap;
    font-family: mk.$sans;
    font-weight: 400;
    color: var(--vx-fg-muted);

    span { display: inline-flex; gap: 6px; align-items: center; }
}

.ghv__legend-note { grid-column: 1 / -1; font-size: 12.5px; }

.ghv__date {
    display: flex;
    flex-wrap: wrap;
    gap: 8px 16px;
    align-items: baseline;
    margin: 20px 0 0;
    padding: 12px 16px;
    border-radius: 10px;
    background: var(--vx-white);
    border: 1px solid var(--vx-border);
    font-size: 14px;
    color: var(--vx-fg-muted);

    > span:last-child { flex: 1 1 480px; min-width: 0; }
}

.ghv__date-tag {
    font-family: mk.$mono;
    font-size: 12px;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: var(--vx-ink);
    background: var(--vx-sand);
    padding: 3px 10px;
    border-radius: 6px;
}

.ghv__filter {
    display: flex;
    gap: 8px;
    flex-wrap: wrap;
    margin-top: 20px;

    button {
        font: inherit;
        font-size: 14px;
        min-height: 44px;
        padding: 0 18px;
        border-radius: 999px;
        cursor: pointer;
        display: inline-flex;
        gap: 8px;
        align-items: center;
        background: var(--vx-white);
        color: var(--vx-ink);
        border: 1px solid var(--vx-border);

        span { font-family: mk.$mono; font-size: 12px; opacity: 0.7; }

        &.is-on { background: var(--vx-ink); color: var(--vx-white); border-color: var(--vx-ink); }
        &:focus-visible { outline: 2px solid mk.$mint-on-light; outline-offset: 2px; }
    }
}

.ghv__frame {
    margin-top: 16px;
    background: var(--vx-white);
    border: 1px solid var(--vx-border);
    border-radius: 16px;
    overflow-x: auto;
}

.ghv__matrix { min-width: 1240px; }

.ghv__grid {
    display: grid;
    grid-template-columns: $cols;
    gap: 8px;
    padding: 14px 20px;
}

.ghv__bands {
    padding-bottom: 0;
    font-family: mk.$mono;
    font-size: 11px;
    letter-spacing: 0.08em;
    text-transform: uppercase;
}

.ghv__band {
    text-align: center;
    padding: 4px 0;
    border-radius: 6px;

    &--vx { grid-column: 4 / span 5; background: var(--vx-ink); color: var(--vx-mint); }
    &--tools { grid-column: 10 / span 9; background: var(--vx-bone); color: var(--vx-fg-muted); }
}

.ghv__head {
    align-items: end;
    padding-top: 10px;
    padding-bottom: 12px;
    border-bottom: 1px solid var(--vx-border);
    font-family: mk.$mono;
    font-size: 11px;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: var(--vx-fg-muted);
}

.ghv__vlabel {
    writing-mode: vertical-rl;
    transform: rotate(180deg);
    justify-self: center;
    white-space: nowrap;
    height: 96px;
    text-transform: none;
    letter-spacing: 0;
    font-size: 12px;
    color: var(--vx-fg-muted);

    &--vx { text-transform: uppercase; letter-spacing: 0.06em; font-size: 11px; color: var(--vx-ink); }
}

.ghv__row {
    border-bottom: 1px solid var(--vx-ink-08);

    summary {
        align-items: center;
        cursor: pointer;
        min-height: 44px;
        list-style: none;

        &::-webkit-details-marker { display: none; }
        &:focus-visible { outline: 2px solid mk.$mint-on-light; outline-offset: -2px; }
    }

    &[open] .ghv__chev { transform: rotate(90deg); }
}

.ghv__chev {
    transition: transform 0.15s;
    fill: none;
    stroke: var(--vx-ink);
    stroke-width: 1.6;
    stroke-linecap: round;
    stroke-linejoin: round;
}

.ghv__name {
    display: flex;
    flex-direction: column;
    gap: 2px;
    font-weight: 600;
    font-size: 15px;
}

.ghv__seen {
    font-family: mk.$mono;
    font-size: 11px;
    font-weight: 400;
    color: color-mix(in srgb, var(--vx-coral) 55%, var(--vx-ink));
}

.ghv__mech { font-size: 14px; color: var(--vx-fg-muted); }

.ghv__cell { display: flex; justify-content: center; }

.ghv__divider { align-self: stretch; justify-self: center; width: 1px; background: var(--vx-border); }

.ghv__mark {
    display: inline-block;
    width: 15px;
    height: 15px;
    border-radius: 50%;
    box-sizing: border-box;
    --ghv-mark: var(--vx-ink);

    &--tool { --ghv-mark: color-mix(in srgb, var(--vx-ink) 62%, var(--vx-cream)); }

    &.is-full { background: var(--ghv-mark); }
    &.is-half { border: 1.5px solid var(--ghv-mark); background: linear-gradient(90deg, transparent 50%, var(--ghv-mark) 50%); }
    &.is-none { border: 1.5px solid var(--vx-ink-20); }
}

.ghv__key .ghv__mark { width: 13px; height: 13px; }

.ghv__body {
    padding: 4px 20px 26px 60px;
    display: grid;
    grid-template-columns: minmax(0, 5fr) minmax(0, 6fr);
    gap: 32px;
}

.ghv__how {
    display: flex;
    flex-direction: column;
    gap: 14px;

    p { margin: 0; font-size: 15px; }
}

.ghv__incidents {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 8px;

    li {
        font-size: 14px;
        display: flex;
        flex-direction: column;
        gap: 2px;
        padding-left: 12px;
        border-left: 2px solid var(--vx-coral);
    }

    strong { font-weight: 600; }
    a { font-family: mk.$mono; font-size: 12px; color: mk.$mint-on-light; }
}

.ghv__catches { display: flex; flex-direction: column; gap: 10px; }

.ghv__label {
    font-family: mk.$mono;
    font-size: 11px;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: mk.$mint-on-light;

    &--tools { margin-top: 10px; color: var(--vx-fg-muted); }
}

.ghv__catch {
    display: grid;
    grid-template-columns: 112px minmax(0, 1fr);
    gap: 12px;
    font-size: 14px;
    align-items: baseline;

    > span:first-child { font-weight: 600; }

    &--tool {
        color: var(--vx-fg-muted);

        a { font-weight: 500; color: mk.$mint-on-light; }
    }
}

.ghv__gap {
    margin: 6px 0 0;
    font-size: 14px;
    padding: 10px 14px;
    border-radius: 8px;
    background: var(--vx-coral-15);

    strong { font-weight: 600; }
}

.ghv__none { margin: 0; font-size: 14px; color: var(--vx-fg-muted); }

.ghv__foot { margin: 14px 0 0; font-size: 13px; color: var(--vx-fg-muted); }
</style>
