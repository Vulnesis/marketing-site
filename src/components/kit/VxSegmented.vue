<script setup lang="ts" generic="T extends string">
// A row of mutually exclusive choices: a view switch, a lens over a list, a
// policy picker. Real buttons with aria-pressed (or radios when `radio` is set,
// for a form value), so Tab and Space work and a screen reader names the state.
// Generic over the value, so a model typed as a union of strings stays typed.
//
//  lens   strong selection (cream on teal in dark), for the main way a list is seen
//  quiet  a tinted selection, for secondary switches beside a lens
export interface VxSegmentOption<V extends string = string> {
    value: V
    label: string
    count?: number | string
    disabled?: boolean

    /** Accessible name when the label alone is ambiguous. */
    ariaLabel?: string
}

withDefaults(defineProps<{
    options: VxSegmentOption<T>[]

    /** The group's accessible name; `aria-label` on the tag works the same. */
    ariaLabel?: string
    tone?: 'lens' | 'quiet'
    size?: 'sm' | 'md'

    /** Fill the container, each option taking an equal share. */
    block?: boolean

    /** Render as a radiogroup (a form value) rather than a toggle group. */
    radio?: boolean
}>(), { ariaLabel: undefined, tone: 'lens', size: 'md', block: false, radio: false })

const model = defineModel<T>({ required: true })
</script>

<template>
    <div
        class="vx-seg"
        :class="[`vx-seg--${tone}`, `vx-seg--${size}`, { 'vx-seg--block': block }]"
        :role="radio ? 'radiogroup' : 'group'"
        :aria-label="ariaLabel"
    >
        <button
            v-for="o in options"
            :key="o.value"
            type="button"
            class="vx-seg__opt"
            :role="radio ? 'radio' : undefined"
            :aria-checked="radio ? model === o.value : undefined"
            :aria-pressed="radio ? undefined : model === o.value"
            :aria-label="o.ariaLabel"
            :disabled="o.disabled"
            @click="model = o.value"
        >
            <span>{{ o.label }}</span>
            <span
                v-if="o.count !== undefined && o.count !== ''"
                class="vx-seg__count"
            >{{ o.count }}</span>
        </button>
    </div>
</template>

<style scoped lang="scss">
.vx-seg {
    display: inline-flex;
    flex-wrap: wrap;
    gap: 2px;
    padding: 3px;
    border: 1px solid var(--vx-line);
    border-radius: 10px;
    background: var(--vx-lane);

    &--block { display: flex; }
    &--block .vx-seg__opt { flex: 1 1 0; justify-content: center; }
}

.vx-seg__opt {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    min-height: 32px;
    padding: 0 12px;
    border: 0;
    border-radius: 7px;
    background: transparent;
    color: var(--vx-text-muted);
    font: inherit;
    font-size: 13px;
    font-weight: 500;
    white-space: nowrap;
    cursor: pointer;

    &:hover:not(:disabled) { color: var(--vx-text); background: var(--vx-accent-wash); }
    &:focus-visible { outline: 2px solid var(--vx-accent-fg); outline-offset: 1px; }
    &:disabled { opacity: 0.45; cursor: not-allowed; }
}

.vx-seg--sm .vx-seg__opt { min-height: 28px; padding: 0 10px; font-size: 12.5px; }

.vx-seg--lens .vx-seg__opt[aria-pressed='true'],
.vx-seg--lens .vx-seg__opt[aria-checked='true'] {
    background: var(--vx-selected);
    color: var(--vx-on-selected);
}

.vx-seg--quiet .vx-seg__opt[aria-pressed='true'],
.vx-seg--quiet .vx-seg__opt[aria-checked='true'] {
    background: var(--vx-accent-wash);
    color: var(--vx-accent-fg);
    box-shadow: inset 0 0 0 1px var(--vx-accent-fg);
}

.vx-seg__count {
    font-family: var(--font-mono);
    font-size: 11.5px;
    opacity: 0.8;
}
</style>
