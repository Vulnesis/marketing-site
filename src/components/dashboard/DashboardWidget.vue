<script setup lang="ts">
// The frame around every dashboard widget: header, drag grip, overflow menu, and
// the loading/error/empty state machine. Purely presentational, the inner
// component owns its data, mirroring FindingMetricCard.
import { computed } from 'vue'
import { useDashboardInspect } from '@/composables/useDashboardInspect'
import { useRevalidatingRegistry } from '@/composables/useRevalidating'
import PulseDot from './PulseDot.vue'
import type { WidgetCost, WidgetSize } from '@/dashboard/types'

const props = defineProps<{
    id: string
    title: string
    subtitle?: string
    icon?: string
    size?: WidgetSize
    cost?: WidgetCost
    deepLink?: string

    loading?: boolean
    error?: string | null

    /** Loaded successfully, but the account has no data for this widget yet. */
    empty?: boolean
    emptyHint?: string

    /** Endpoint returned 405/404, the feature isn't available on this plan/build. */
    notImplemented?: boolean

    /** Heavy widget that has not been computed yet: show the compute button. */
    awaitingCompute?: boolean

    /** Reorder affordances (a11y: arrows on the focused grip). */
    canMoveUp?: boolean
    canMoveDown?: boolean
}>()

const emit = defineEmits<{
    (e: 'hide'): void
    (e: 'retry'): void
    (e: 'move', delta: number): void
}>()

// Error wins over everything: a failed fetch must never be shown as "no data".
// Then compute-gating, then loading, then empty. This ordering is what keeps a
// free-tier account (which gets HTTP 200 + an empty payload, not an error) from
// seeing a page full of error banners.
type State = 'error' | 'compute' | 'loading' | 'empty' | 'ready'

const state = computed<State>(() => {
    if (props.error) return 'error'
    if (props.notImplemented) return 'empty'
    if (props.awaitingCompute) return 'compute'
    if (props.loading) return 'loading'
    if (props.empty) return 'empty'

    return 'ready'
})

const emptyText = computed(() => {
    if (props.notImplemented) return 'Not available on this plan.'

    return props.emptyHint ?? 'No data yet: run a scan to populate this.'
})

// Provided by DashboardWidgetHost; null when a frame is rendered outside the grid.
const revalidating = useRevalidatingRegistry()

// Only a cue, never an announcement: 85 widgets refreshing would mean 85
// live-region messages. aria-busy on the frame is the screen-reader story.
const showPulse = computed(() => state.value !== 'loading' && Boolean(revalidating?.any.value))

// The dashboard's in-place detail panel; null outside the dashboard page.
const inspect = useDashboardInspect()
const inspectOpen = computed<boolean>(() => inspect?.current.value?.id === props.id)

function onGripKeydown(e: KeyboardEvent) {
    if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') { e.preventDefault()
        emit('move', -1) }
    else if (e.key === 'ArrowDown' || e.key === 'ArrowRight') { e.preventDefault()
        emit('move', 1) }
}
</script>

<template>
    <section
        class="dw"
        :class="[`dw--${size ?? 'md'}`, { 'dw--kpi': (size ?? 'md') === 'kpi' }]"
        :data-widget-id="id"
        :aria-busy="loading || showPulse ? 'true' : 'false'"
    >
        <header class="dw__head">
            <button
                type="button"
                class="dw__grip"
                :aria-label="`Reorder ${title}. Use arrow keys to move.`"
                @keydown="onGripKeydown"
            >
                <VIcon
                    icon="mdi-drag"
                    size="16"
                />
            </button>

            <VIcon
                v-if="icon"
                :icon="icon"
                size="16"
                class="dw__icon"
            />

            <div class="dw__titles">
                <h3 class="dw__title">
                    {{ title }}
                </h3>
                <p
                    v-if="subtitle"
                    class="dw__subtitle"
                >
                    {{ subtitle }}
                </p>
            </div>

            <PulseDot
                v-if="showPulse"
                title="Refreshing"
            />

            <slot name="actions" />

            <button
                v-if="inspect && (size ?? 'md') !== 'kpi'"
                type="button"
                class="dw__more dw__inspect"
                :class="{ 'dw__inspect--on': inspectOpen }"
                :aria-pressed="inspectOpen"
                :aria-label="`Show the detail for ${title} beside the grid`"
                :title="inspectOpen ? 'Close the detail' : 'Show the detail here'"
                @click="inspect.openById(id)"
            >
                <VIcon
                    icon="mdi-dock-right"
                    size="16"
                />
            </button>

            <VMenu location="bottom end">
                <template #activator="{ props: menu }">
                    <button
                        v-bind="menu"
                        type="button"
                        class="dw__more"
                        :aria-label="`${title} options`"
                    >
                        <VIcon
                            icon="mdi-dots-horizontal"
                            size="16"
                        />
                    </button>
                </template>
                <VList density="compact">
                    <VListItem
                        v-if="inspect"
                        prepend-icon="mdi-dock-right"
                        :title="inspectOpen ? 'Close the detail' : 'Show the detail here'"
                        @click="inspect.openById(id)"
                    />
                    <VListItem
                        v-if="deepLink"
                        :to="deepLink"
                        prepend-icon="mdi-open-in-new"
                        title="Open full page"
                    />
                    <VListItem
                        prepend-icon="mdi-refresh"
                        title="Refresh"
                        @click="emit('retry')"
                    />
                    <VListItem
                        :disabled="!canMoveUp"
                        prepend-icon="mdi-arrow-up"
                        title="Move up"
                        @click="emit('move', -1)"
                    />
                    <VListItem
                        :disabled="!canMoveDown"
                        prepend-icon="mdi-arrow-down"
                        title="Move down"
                        @click="emit('move', 1)"
                    />
                    <VListItem
                        prepend-icon="mdi-eye-off-outline"
                        title="Hide"
                        @click="emit('hide')"
                    />
                </VList>
            </VMenu>
        </header>

        <div class="dw__body">
            <div
                v-if="state === 'error'"
                class="dw__error"
                role="alert"
            >
                <VIcon
                    icon="mdi-alert-circle-outline"
                    size="17"
                />
                <span class="dw__error-msg">{{ error }}</span>
                <button
                    type="button"
                    class="dw__retry"
                    @click="emit('retry')"
                >
                    <VIcon
                        icon="mdi-refresh"
                        size="14"
                    />
                    Retry
                </button>
            </div>

            <!-- Heavy endpoints (25s+ server guard) are never fetched on scroll. -->
            <div
                v-else-if="state === 'compute'"
                class="dw__compute"
            >
                <VIcon
                    icon="mdi-timer-sand"
                    size="22"
                />
                <p class="dw__compute-note">
                    This one is expensive to compute.
                </p>
                <button
                    type="button"
                    class="dw__compute-btn"
                    @click="emit('retry')"
                >
                    Compute now
                </button>
            </div>

            <div
                v-else-if="state === 'loading'"
                class="dw__loading"
            >
                <VSkeletonLoader type="image" />
            </div>

            <div
                v-else-if="state === 'empty'"
                class="dw__empty"
            >
                <slot name="empty">
                    <VIcon
                        icon="mdi-tray-remove"
                        size="20"
                    />
                    <p class="dw__empty-text">
                        {{ emptyText }}
                    </p>
                </slot>
            </div>

            <slot v-else />
        </div>
    </section>
</template>

<style scoped>
.dw {
    display: flex;
    flex-direction: column;
    min-width: 0;
    border-radius: 12px;
    border: 1px solid rgba(127, 127, 127, 0.18);
    background: rgba(127, 127, 127, 0.03);
}

.dw__head {
    display: flex;
    align-items: center;
    gap: 0.4rem;
    padding: 0.55rem 0.6rem 0.5rem;
    border-bottom: 1px solid rgba(127, 127, 127, 0.12);
}

.dw__grip {
    display: inline-flex;
    align-items: center;
    cursor: grab;
    padding: 0.15rem;
    border-radius: 5px;
    color: rgba(127, 127, 127, 0.65);
    background: transparent;
    border: 0;
}
.dw__grip:hover { background: rgba(127, 127, 127, 0.12); }
.dw__grip:focus-visible { outline: 2px solid rgb(var(--v-theme-primary)); outline-offset: 1px; }
.dw__grip:active { cursor: grabbing; }

.dw__icon { color: rgba(127, 127, 127, 0.7); flex: none; }
.dw__titles { min-width: 0; flex: 1; }
.dw__title {
    margin: 0; font-size: 0.82rem; font-weight: 650; line-height: 1.25;
    white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
.dw__subtitle {
    margin: 0.1rem 0 0; font-size: 0.71rem; line-height: 1.3;
    color: rgba(127, 127, 127, 0.75);
    white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}

.dw__more {
    display: inline-flex; align-items: center; padding: 0.15rem; border: 0;
    border-radius: 5px; cursor: pointer; background: transparent;
    color: rgba(127, 127, 127, 0.65);
}
.dw__more:hover { background: rgba(127, 127, 127, 0.12); }
.dw__inspect--on { background: var(--vx-selected); color: var(--vx-on-selected); }
.dw__inspect--on:hover { background: var(--vx-selected); }

.dw__body { padding: 0.7rem 0.75rem 0.8rem; flex: 1; min-width: 0; }

.dw__error {
    display: flex; align-items: center; gap: 0.45rem; flex-wrap: wrap;
    padding: 0.5rem 0.65rem; border-radius: 9px; font-size: 0.8rem;
    color: rgb(var(--v-theme-warning));
    background: rgba(var(--v-theme-warning), 0.1);
    border: 1px solid rgba(var(--v-theme-warning), 0.3);
}
.dw__error-msg { min-width: 0; flex: 1; }
.dw__retry {
    display: inline-flex; align-items: center; gap: 0.25rem;
    padding: 0.2rem 0.5rem; border-radius: 6px; font-size: 0.76rem; font-weight: 600;
    cursor: pointer; color: rgb(var(--v-theme-warning)); background: transparent;
    border: 1px solid rgba(var(--v-theme-warning), 0.45);
}
.dw__retry:hover { background: rgba(var(--v-theme-warning), 0.16); }

.dw__empty, .dw__compute {
    display: flex; flex-direction: column; align-items: center; justify-content: center;
    gap: 0.4rem; min-height: 96px; text-align: center;
    color: rgba(127, 127, 127, 0.7);
}
.dw__empty-text, .dw__compute-note { margin: 0; font-size: 0.78rem; max-width: 30ch; line-height: 1.45; }

.dw__compute-btn {
    margin-top: 0.15rem; padding: 0.35rem 0.8rem; border-radius: 7px;
    font-size: 0.78rem; font-weight: 600; cursor: pointer;
    color: var(--vx-on-accent); background: var(--vx-accent-fill); border: 1px solid var(--vx-accent-fill);
}
.dw__compute-btn:hover { background: color-mix(in srgb, var(--vx-accent-fill) 85%, var(--vx-text)); }

.dw__loading { min-height: 96px; }
.dw__loading :deep(.v-skeleton-loader) { background: transparent; }
.dw__loading :deep(.v-skeleton-loader__image) { height: 96px; }

/* Sizes resolve against the 12-col grid in DashboardGrid. */
</style>
