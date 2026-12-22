<script setup lang="ts">
// A form field's frame: the label sits above the control, never floating inside
// it, so a placeholder can never draw over the label (the kanban editor's "Add a
// note" and Assignee fields did exactly that). The hint or counter sits on the
// label's line, the error below. Put a Vuetify control without a `label` in the
// default slot and give it the `id` this slot hands back.
//
//   <VxField label="Title" :counter="`${title.length} / 200`" v-slot="{ id }">
//       <VTextField :id="id" v-model="title" variant="outlined" density="comfortable" hide-details />
//   </VxField>
import { computed, type VNode, useId } from 'vue'

const props = withDefaults(defineProps<{
    label: string
    hint?: string
    counter?: string
    error?: string
    required?: boolean

    /** Hide the label visually (it stays the control's accessible name). */
    hideLabel?: boolean

    /** The control's id, when the caller sets it; otherwise one is made and handed to the slot. */
    controlId?: string
}>(), { hint: '', counter: '', error: '', required: false, hideLabel: false, controlId: '' })

defineSlots<{ default: (props: { id: string }) => VNode[] }>()

const madeId = `vx-field-${useId()}`
const id = computed<string>(() => props.controlId || madeId)
</script>

<template>
    <div
        class="vx-field"
        :class="{ 'vx-field--error': !!error }"
    >
        <div
            class="vx-field__head"
            :class="{ 'vx-visually-hidden': hideLabel }"
        >
            <label
                :for="id"
                class="vx-field__label"
            >
                {{ label }}<span
                    v-if="required"
                    class="vx-field__req"
                    aria-hidden="true"
                > *</span>
            </label>
            <span
                v-if="hint || counter"
                class="vx-field__hint"
            >{{ counter || hint }}</span>
        </div>
        <slot :id="id" />
        <p
            v-if="error"
            class="vx-field__error"
            role="alert"
        >
            {{ error }}
        </p>
    </div>
</template>

<style scoped lang="scss">
.vx-field { display: flex; flex-direction: column; gap: 6px; min-width: 0; }

.vx-field__head {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 12px;
}

.vx-field__label {
    color: var(--vx-text);
    font-size: 12.5px;
    font-weight: 500;
}

.vx-field__req { color: var(--vx-danger-fg); }

.vx-field__hint {
    color: var(--vx-text-muted);
    font-size: 12px;
    text-align: right;
}

.vx-field__error {
    margin: 0;
    color: var(--vx-danger-fg);
    font-size: 12.5px;
}

.vx-visually-hidden {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip: rect(0 0 0 0);
    white-space: nowrap;
}
</style>
