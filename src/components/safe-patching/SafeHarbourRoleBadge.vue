<script setup lang="ts">
import { ROLE_META, type SafeHarbourRole } from '@/composables/useSafetyMatrix'

// A prominent, clickable Latest/Safest/Stable/Rolling badge whose popover stays open
// (click-activated) and is dismissed by clicking outside, Esc, or the X.
defineProps<{
    role: SafeHarbourRole
    reason: string
    version: string

    // Rolling holds a whole release day. The list is cut at 50 here, never in the data.
    versions?: string[]
    displayName?: string
}>()

const MAX_LISTED = 50
</script>

<template>
    <VMenu
        :close-on-content-click="false"
        location="top"
        offset="6"
    >
        <template #activator="{ props: menuProps }">
            <button
                type="button"
                class="shrb"
                :class="`shrb--${role}`"
                :aria-label="ROLE_META[role].label"
                v-bind="menuProps"
            >
                <VIcon
                    :icon="ROLE_META[role].icon"
                    size="18"
                />
            </button>
        </template>
        <template #default="{ isActive }">
            <div class="shrb-pop">
                <div class="shrb-pop__head">
                    <span
                        class="shrb-pop__title"
                        :class="`shrb-fg--${role}`"
                    >
                        <VIcon
                            :icon="ROLE_META[role].icon"
                            size="16"
                        />
                        {{ ROLE_META[role].label }}
                    </span>
                    <button
                        type="button"
                        class="shrb-pop__x"
                        aria-label="Dismiss"
                        @click="isActive.value = false"
                    >
                        <VIcon
                            icon="mdi-close"
                            size="16"
                        />
                    </button>
                </div>
                <p class="shrb-pop__body">
                    {{ reason }}
                </p>
                <template v-if="versions && versions.length > 1">
                    <code
                        v-for="v in versions.slice(0, MAX_LISTED)"
                        :key="v"
                        class="shrb-pop__ver"
                    >{{ displayName ? `${displayName}@${v}` : v }}</code>
                    <span
                        v-if="versions.length > MAX_LISTED"
                        class="shrb-pop__more"
                    >+{{ versions.length - MAX_LISTED }} more</span>
                </template>
                <code
                    v-else
                    class="shrb-pop__ver"
                >{{ displayName ? `${displayName}@${version}` : version }}</code>
            </div>
        </template>
    </VMenu>
</template>

<style scoped lang="scss">
// Kit role tokens, so the badge reads in the console's light and dark themes and on
// the always-light marketing pages. Each role also has its own glyph and label, so
// colour is never the only cue.
.shrb {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 26px;
    height: 26px;
    border-radius: 50%;
    border: 1.5px solid currentColor;
    background: color-mix(in srgb, currentColor 10%, transparent);
    cursor: pointer;
    padding: 0;
    transition: transform 0.12s ease, box-shadow 0.12s ease, background 0.12s ease;

    &:hover { transform: translateY(-1px) scale(1.08); box-shadow: var(--shadow-pop); }
    &:focus-visible { outline: 2px solid currentColor; outline-offset: 2px; }

    .v-icon { color: currentColor; }

    &--latest { color: var(--vx-accent-fg); }
    &--safest { color: var(--vx-ok-fg); }
    &--stable { color: var(--vx-text); }
    &--rolling { color: var(--vx-warn-fg); }

    @media (prefers-reduced-motion: reduce) {
        transition: none;

        &:hover { transform: none; }
    }
}

.shrb-fg--latest { color: var(--vx-accent-fg); }
.shrb-fg--safest { color: var(--vx-ok-fg); }
.shrb-fg--stable { color: var(--vx-text); }
.shrb-fg--rolling { color: var(--vx-warn-fg); }

.shrb-pop {
    max-width: 280px;
    padding: 0.75rem 0.85rem 0.85rem;
    background: var(--vx-raised);
    color: var(--vx-text);
    border: 1px solid var(--vx-line);
    border-radius: 10px;
    box-shadow: var(--shadow-pop);
}
.shrb-pop__head { display: flex; align-items: center; justify-content: space-between; gap: 0.5rem; margin-bottom: 0.4rem; }
.shrb-pop__title { display: inline-flex; align-items: center; gap: 0.3rem; font-weight: 700; font-size: 0.85rem; letter-spacing: 0.02em; text-transform: uppercase; }
.shrb-pop__x {
    display: inline-flex; align-items: center; justify-content: center;
    width: 22px; height: 22px; border-radius: 6px; border: 0; background: transparent;
    color: var(--vx-text-muted); cursor: pointer;
    &:hover { background: var(--vx-accent-wash); color: var(--vx-text); }
}
.shrb-pop__body { font-size: 0.85rem; line-height: 1.55; color: var(--vx-text); margin: 0 0 0.55rem; }
.shrb-pop__more { font-size: 0.72rem; color: var(--vx-text-muted); }
.shrb-pop__ver { display: inline-block; margin: 0 0.25rem 0.25rem 0; font-family: var(--font-mono); font-size: 0.72rem; color: var(--vx-text); background: var(--vx-accent-wash); padding: 0.15rem 0.4rem; border-radius: 6px; word-break: break-all; }
</style>
