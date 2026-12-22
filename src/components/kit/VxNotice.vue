<script setup lang="ts">
// The notice every console page uses for an error, a warning, a note or a
// success, in place of Vuetify's VAlert: a hairline box with a coloured rule on
// the left and a line icon. The text stays in the body colour so it reads in
// both themes; only an error and a warning get a wash. Same API as BelaiNotice,
// drawn in the kit tokens so it works on any page and in teleported dialogs.
//
// Replacing a VAlert: type="error|warning|info|success" -> tone, title -> title,
// density="compact" -> dense, closable + @click:close -> closable + @close.
import { computed } from 'vue'

export type VxNoticeTone = 'error' | 'warning' | 'info' | 'success'

const props = withDefaults(defineProps<{
    tone?: VxNoticeTone

    /** A short bold line above the body. */
    title?: string

    /** Tighter padding, for a notice inside a panel or a form. */
    dense?: boolean

    /** Shows a close button that emits `close`. */
    closable?: boolean
}>(), { tone: 'info', title: '', dense: false, closable: false })

defineEmits<{ close: [] }>()

const ICONS: Record<VxNoticeTone, string> = {
    error: 'mdi-alert-circle-outline',
    warning: 'mdi-alert-outline',
    info: 'mdi-information-outline',
    success: 'mdi-check-circle-outline',
}

const icon = computed<string>(() => ICONS[props.tone])

// An error interrupts a screen reader; the rest wait their turn.
const role = computed<'alert' | 'status'>(() => props.tone === 'error' ? 'alert' : 'status')
</script>

<template>
    <div
        class="vx-notice"
        :class="[`vx-notice--${tone}`, { 'vx-notice--dense': dense }]"
        :role="role"
    >
        <VIcon
            :icon="icon"
            size="18"
            class="vx-notice__icon"
            aria-hidden="true"
        />
        <div class="vx-notice__body">
            <p
                v-if="title"
                class="vx-notice__title"
            >
                {{ title }}
            </p>
            <div class="vx-notice__text">
                <slot />
            </div>
        </div>
        <div
            v-if="$slots.actions"
            class="vx-notice__actions"
        >
            <slot name="actions" />
        </div>
        <button
            v-if="closable"
            type="button"
            class="vx-notice__close"
            aria-label="Dismiss"
            @click="$emit('close')"
        >
            <VIcon
                icon="mdi-close"
                size="16"
                aria-hidden="true"
            />
        </button>
    </div>
</template>

<style scoped lang="scss">
.vx-notice {
    --vxn-tone: var(--vx-accent-fg);
    --vxn-wash: transparent;

    display: flex;
    flex-wrap: wrap;
    align-items: flex-start;
    gap: 12px;
    padding: 12px 14px 12px 12px;
    border: 1px solid var(--vx-line);
    border-left: 3px solid var(--vxn-tone);
    border-radius: 8px;
    background: var(--vxn-wash);
    color: var(--vx-text);
    font-size: 13.5px;
    line-height: 1.5;
}

.vx-notice--error { --vxn-tone: var(--vx-danger-line); --vxn-wash: var(--vx-danger-wash); }
.vx-notice--warning { --vxn-tone: var(--vx-warn-line); --vxn-wash: var(--vx-warn-wash); }
.vx-notice--info { --vxn-tone: var(--vx-accent-fg); }
.vx-notice--success { --vxn-tone: var(--vx-ok-fg); --vxn-wash: var(--vx-ok-wash); }

.vx-notice--dense { padding: 8px 10px; gap: 10px; font-size: 13px; }

.vx-notice__icon { flex: none; margin-top: 2px; color: var(--vxn-tone); }
.vx-notice--error .vx-notice__icon { color: var(--vx-danger-fg); }
.vx-notice--warning .vx-notice__icon { color: var(--vx-warn-fg); }

// The body keeps at least 220px; when it and the actions do not fit on one line
// (a phone), the actions wrap under the text instead of squeezing it.
.vx-notice__body { flex: 1 1 220px; min-width: 0; }
.vx-notice__title { margin: 0 0 2px; font-weight: 600; }
.vx-notice__text { overflow-wrap: anywhere; }
.vx-notice__text :deep(p) { margin: 0; }
.vx-notice__text :deep(p + p) { margin-top: 6px; }
.vx-notice__text :deep(code) { font-family: var(--font-mono); font-size: 12.5px; }
.vx-notice__text :deep(a) { color: var(--vx-accent-fg); text-underline-offset: 3px; }

.vx-notice__actions { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; align-self: center; }

.vx-notice__close {
    flex: none;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 28px;
    height: 28px;
    margin: -4px -6px -4px 0;
    border: 0;
    border-radius: 6px;
    background: transparent;
    color: var(--vx-text-muted);
    cursor: pointer;

    &:hover { background: var(--vx-accent-wash); color: var(--vx-text); }
    &:focus-visible { outline: 2px solid var(--vx-accent-fg); outline-offset: 1px; }
}
</style>
