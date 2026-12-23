<script setup lang="ts">
// Detail a reader can open. It is in the page either way, so a crawler and a
// browser's find-in-page read it closed.
import { inject } from 'vue'
import { MK_TONE_KEY } from '@shared/marketing-bands'

defineProps<{ title: string, items: { title: string, body: string }[] }>()

const onInk = inject(MK_TONE_KEY, 'cream') === 'ink'
</script>

<template>
    <details
        class="more"
        :class="{ 'more--ink': onInk }"
    >
        <summary class="more__summary">
            <span>{{ title }}</span>
            <svg
                class="more__chevron"
                aria-hidden="true"
                width="18"
                height="18"
                viewBox="0 0 18 18"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
            ><path d="M4 7l5 5 5-5" /></svg>
        </summary>
        <dl class="more__items">
            <div
                v-for="i in items"
                :key="i.title"
            >
                <dt>{{ i.title }}</dt>
                <dd>{{ i.body }}</dd>
            </div>
        </dl>
    </details>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;

.more {
    border-block: 1px solid mk.$hair;
    color: var(--vx-ink);

    &--ink {
        border-color: mk.bone(20%);
        color: var(--vx-cream);
    }

    &[open] .more__chevron { transform: rotate(180deg); }
}

.more__summary {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    min-height: 56px;
    font-size: 16px;
    font-weight: 600;
    list-style: none;
    cursor: pointer;

    &::-webkit-details-marker { display: none; }
    &:focus-visible { outline: 2px solid currentColor; outline-offset: 3px; }
}

.more__chevron { flex-shrink: 0; }

.more__items {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(280px, 100%), 1fr));
    gap: 24px 40px;
    margin: 0;
    padding: 8px 0 32px;
    font-size: 15px;
    line-height: 1.6;

    dt { font-weight: 600; }

    dd {
        margin: 6px 0 0;
        color: var(--vx-fg-muted);
    }
}

.more--ink dd { color: mk.$on-dark-body; }
</style>
