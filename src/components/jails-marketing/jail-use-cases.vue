<script setup lang="ts">
// The ten use cases on /features/jails, filterable by the rule kind that
// expresses each one. "Any rule" covers the cases that are about the gate itself
// (coverage, exemptions, overrides, evidence) rather than one kind.
import { computed, ref } from 'vue'
import { useGA4 } from '@shared/ga4-client'

export type UseCaseKind = 'VULN' | 'EOL' | 'GOAL' | 'HYGIENE' | 'ANY'

export interface JailUseCase {
    kind: UseCaseKind
    title: string
    body: string
    rule: string
}

const props = defineProps<{ cases: readonly JailUseCase[] }>()

const ga4 = useGA4()
const filter = ref<UseCaseKind | 'ALL'>('ALL')

const options: { key: UseCaseKind | 'ALL'; label: string }[] = [
    { key: 'ALL', label: 'All ten' },
    { key: 'VULN', label: 'VULN' },
    { key: 'EOL', label: 'EOL' },
    { key: 'GOAL', label: 'GOAL' },
    { key: 'HYGIENE', label: 'HYGIENE' },
    { key: 'ANY', label: 'Any rule' },
]

const shown = computed<readonly JailUseCase[]>(() =>
    filter.value === 'ALL' ? props.cases : props.cases.filter(c => c.kind === filter.value))

const count = (key: UseCaseKind | 'ALL'): number =>
    key === 'ALL' ? props.cases.length : props.cases.filter(c => c.kind === key).length

const pick = (key: UseCaseKind | 'ALL'): void => {
    filter.value = key
    ga4.trackEvent('feature_interaction', { feature_name: 'jails_use_case_filter', kind: key })
}
</script>

<template>
    <div class="juc">
        <div
            class="juc__seg"
            role="group"
            aria-label="Filter use cases by rule kind"
        >
            <button
                v-for="o in options"
                :key="o.key"
                type="button"
                :class="[`juc__opt juc__opt--${o.key}`, { 'juc__opt--on': filter === o.key }]"
                :aria-pressed="filter === o.key"
                @click="pick(o.key)"
            >
                <i aria-hidden="true" />{{ o.label }}<small>{{ count(o.key) }}</small>
            </button>
        </div>
        <ul class="juc__list">
            <li
                v-for="c in shown"
                :key="c.title"
                class="juc__row"
            >
                <span :class="`juc__kind juc__kind--${c.kind}`">{{ c.kind === 'ANY' ? 'ANY RULE' : c.kind }}</span>
                <div>
                    <h3>{{ c.title }}</h3>
                    <p>{{ c.body }}</p>
                </div>
                <code>{{ c.rule }}</code>
            </li>
        </ul>
    </div>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;

// Drawn for a cream band.
.juc__seg { display: flex; flex-wrap: wrap; gap: 8px; margin: 28px 0 18px; }

.juc__opt {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    min-height: 44px;
    padding: 0 16px;
    border: 1px solid mk.$hair;
    border-radius: 999px;
    background: var(--vx-white);
    color: var(--vx-ink);
    font-family: mk.$sans;
    font-size: 14px;
    font-weight: 600;
    cursor: pointer;

    i { display: block; width: 9px; height: 9px; border-radius: 50%; background: var(--vx-ink-20); }
    small { font-family: mk.$mono; font-size: 11px; font-weight: 400; color: var(--vx-fg-muted); }
    &:hover { background: var(--vx-mint-12); }
    &:focus-visible { outline: 2px solid var(--vx-mint-strong); outline-offset: 2px; }

    &--VULN i { background: var(--vx-coral); }
    &--EOL i { background: var(--vx-sand-amber); }
    &--GOAL i { background: var(--vx-sand); box-shadow: inset 0 0 0 1px mk.$hair; }
    &--HYGIENE i { background: var(--vx-mint); }
    &--ANY i { background: var(--vx-fg-muted); }

    &--on { background: var(--vx-ink); color: var(--vx-cream); border-color: var(--vx-ink); }
    &--on small { color: mk.$on-dark-body; }
}

.juc__list { margin: 0; padding: 0; list-style: none; border-top: 1px solid mk.$hair-soft; }

.juc__row {
    display: grid;
    grid-template-columns: 110px minmax(0, 1.1fr) minmax(0, 1fr);
    gap: 24px;
    align-items: start;
    padding: 18px 0;
    border-bottom: 1px solid mk.$hair-soft;

    h3 { margin: 0 0 4px; font-size: 16px; font-weight: 600; color: var(--vx-ink); }
    p { margin: 0; font-size: 15px; line-height: 1.6; color: var(--vx-fg-muted); }

    code {
        display: block;
        padding: 10px 12px;
        border: 1px solid mk.$hair-soft;
        border-radius: 6px;
        background: var(--vx-white);
        color: var(--vx-ink);
        font-family: mk.$mono;
        font-size: 13px;
        line-height: 1.5;
    }
}

// Each kind has its own hue as well as its own name, so the label carries the meaning.
.juc__kind {
    justify-self: start;
    padding: 4px 8px;
    border-radius: 6px;
    font-family: mk.$mono;
    font-size: 11px;
    letter-spacing: 0.12em;
    color: var(--vx-ink);

    &--VULN { background: var(--vx-coral-30); }
    &--EOL { background: color-mix(in srgb, var(--vx-sand-amber) 35%, transparent); }
    &--GOAL { background: var(--vx-sand); }
    &--HYGIENE { background: var(--vx-mint-40); }
    &--ANY { background: var(--vx-ink-08); }
}

@media (max-width: mk.$bp-md) {
    .juc__row { grid-template-columns: minmax(0, 1fr); gap: 8px; }
}
</style>
