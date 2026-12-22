<script setup lang="ts">
// The shared page-tab bar. Pairs with useHashTabs, which owns the state; this
// only renders and handles keyboard navigation.
//
// Activation is MANUAL (arrow keys move focus, Enter/Space commits) rather than
// automatic. That is not a style preference: tab panels lazy-load, so automatic
// activation would fire every loader in turn as you arrow across the bar.
//
// Theming follows the scoped-CSS-per-page convention via custom properties,
// which inherit through the component boundary that scoped CSS cannot cross,
// so a host page restyles from its own <style scoped> block with no :deep().
//
//   .rd__tabs { --tabnav-accent: var(--vx-cyan-strong); }
import { ref } from 'vue'

export interface TabItem<K extends string = string> {
    key: K
    label: string
    icon?: string
    count?: number | null
    tone?: 'default' | 'danger' | 'warn'
    disabled?: boolean
}

const props = withDefaults(defineProps<{
    modelValue: string
    tabs: TabItem[]
    ariaLabel?: string

    // Button ids are `${idPrefix}-${key}`; each panel points back at one with
    // aria-labelledby. Only needs overriding if two tab bars share a page.
    idPrefix?: string

    // Id of a SINGLE panel every tab controls, for the filter-style case where
    // one region's contents swap rather than there being a region per tab.
    // Without it each tab points aria-controls at an element named after its own
    // key, which must therefore exist.
    controls?: string
    dense?: boolean
}>(), {
    ariaLabel: 'Sections',
    idPrefix: 'tab',
})

const emit = defineEmits<{ 'update:modelValue': [string] }>()

const btns = ref<HTMLButtonElement[]>([])

function select(item: TabItem) {
    if (item.disabled || item.key === props.modelValue) return
    emit('update:modelValue', item.key)
}

// Roving focus: skip disabled tabs, wrap at both ends.
function move(from: number, step: number) {
    const n = props.tabs.length
    if (!n) return
    let i = from
    for (let hops = 0; hops < n; hops++) {
        i = (i + step + n) % n
        if (!props.tabs[i]?.disabled) break
    }
    btns.value[i]?.focus()
}

function onKeydown(e: KeyboardEvent, index: number) {
    switch (e.key) {
    case 'ArrowRight':
    case 'ArrowDown':
        e.preventDefault()
        move(index, 1)
        break
    case 'ArrowLeft':
    case 'ArrowUp':
        e.preventDefault()
        move(index, -1)
        break
    case 'Home':
        e.preventDefault()
        move(-1, 1)
        break
    case 'End':
        e.preventDefault()
        move(props.tabs.length, -1)
        break
    default:
        break
    }
}
</script>

<template>
    <div
        class="tabnav"
        :class="{ 'tabnav--dense': dense }"
        role="tablist"
        :aria-label="ariaLabel"
    >
        <button
            v-for="(item, i) in tabs"
            :id="`${idPrefix}-${item.key}`"
            :ref="el => { if (el) btns[i] = el as HTMLButtonElement }"
            :key="item.key"
            type="button"
            role="tab"
            class="tabnav__tab"
            :class="{ 'tabnav__tab--active': item.key === modelValue }"
            :aria-selected="item.key === modelValue"
            :aria-controls="controls ?? item.key"
            :tabindex="item.key === modelValue ? 0 : -1"
            :disabled="item.disabled"
            @click="select(item)"
            @keydown="onKeydown($event, i)"
        >
            <slot
                name="tab"
                :item="item"
                :active="item.key === modelValue"
            >
                <VIcon
                    v-if="item.icon"
                    :icon="item.icon"
                    size="15"
                    class="tabnav__icon"
                />
                <span>{{ item.label }}</span>
                <span
                    v-if="item.count != null"
                    class="tabnav__count"
                    :class="item.tone && item.tone !== 'default' ? `tabnav__count--${item.tone}` : undefined"
                >{{ item.count }}</span>
            </slot>
        </button>
    </div>
</template>

<style scoped>
.tabnav {
    --tabnav-accent: var(--vx-accent-fg);
    --tabnav-border: rgba(127, 127, 127, 0.15);
    --tabnav-gap: 0.15rem;
    --tabnav-pad: 0.5rem 0.85rem;
    --tabnav-font: 0.84rem;

    display: flex;
    flex-wrap: wrap;
    gap: var(--tabnav-gap);
    padding: 0 0.25rem;
    border-bottom: 1px solid var(--tabnav-border);
}
.tabnav--dense { --tabnav-pad: 0.35rem 0.6rem; --tabnav-font: 0.78rem; }

.tabnav__tab {
    display: inline-flex;
    align-items: center;
    gap: 0.4rem;
    margin-bottom: -1px;
    padding: var(--tabnav-pad);
    border: none;
    border-bottom: 2px solid transparent;
    background: transparent;
    color: inherit;
    font-size: var(--tabnav-font);
    white-space: nowrap;
    cursor: pointer;
}
.tabnav__tab:hover:not(:disabled) { color: var(--tabnav-accent); }
.tabnav__tab:disabled { opacity: 0.4; cursor: not-allowed; }
.tabnav__tab:focus-visible { outline: 2px solid var(--tabnav-accent); outline-offset: -2px; border-radius: 4px 4px 0 0; }
.tabnav__tab--active {
    border-bottom-color: var(--tabnav-accent);
    color: var(--tabnav-accent);
    font-weight: 500;
}

.tabnav__icon { opacity: 0.85; }
.tabnav__count {
    padding: 0.02rem 0.4rem;
    border-radius: 999px;
    background: rgba(127, 127, 127, 0.14);
    color: rgba(127, 127, 127, 0.95);
    font-size: 0.7rem;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
}
.tabnav__count--danger { background: var(--vx-danger-wash); color: var(--vx-danger-fg); }
.tabnav__count--warn { background: var(--vx-warn-wash); color: var(--vx-warn-fg); }
</style>
