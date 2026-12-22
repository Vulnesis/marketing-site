<script setup lang="ts">
// The big-number body of a KPI widget. Sits inside DashboardWidget's frame, so
// unlike FindingMetricCard it carries no card chrome of its own.
//
// On the dashboard the number is a button: it opens the in-place detail panel
// with the findings behind it, rather than sending the reader to another page.
// Anywhere else it keeps its link to the widget's full page.
import { useDashboardInspect } from '@/composables/useDashboardInspect'
import { computed } from 'vue'

const props = withDefaults(defineProps<{
    value: number | null
    accent?: string
    caption?: string
    to?: string

    /** The widget id to open in the dashboard's detail panel. */
    inspectId?: string
}>(), {
    accent: 'rgb(var(--v-theme-info))',
    caption: '',
    to: undefined,
    inspectId: undefined,
})

const inspect = useDashboardInspect()

const display = computed<string>(() => (props.value === null || props.value === undefined)
    ? 'n/a'
    : props.value.toLocaleString())

const asButton = computed<boolean>(() => Boolean(inspect && props.inspectId))
const pressed = computed<boolean>(() => Boolean(props.inspectId && inspect?.current.value?.id === props.inspectId))

const open = (): void => {
    if (inspect && props.inspectId) inspect.openById(props.inspectId)
}
</script>

<template>
    <button
        v-if="asButton"
        type="button"
        class="kpi kpi--link kpi--btn"
        :class="{ 'kpi--on': pressed }"
        :style="{ '--accent': accent }"
        :aria-pressed="pressed"
        :aria-label="`${display}${caption ? ` ${caption}` : ''}. Show the findings behind this number.`"
        @click="open"
    >
        <span class="kpi__value">{{ display }}</span>
        <span
            v-if="caption"
            class="kpi__caption"
        >{{ caption }}</span>
    </button>
    <component
        :is="to ? 'RouterLink' : 'div'"
        v-else
        :to="to"
        class="kpi"
        :class="{ 'kpi--link': to }"
        :style="{ '--accent': accent }"
    >
        <span class="kpi__value">{{ display }}</span>
        <span
            v-if="caption"
            class="kpi__caption"
        >{{ caption }}</span>
    </component>
</template>

<style scoped>
.kpi {
    display: flex; flex-direction: column; gap: 0.1rem;
    text-decoration: none; color: inherit;
}
.kpi--btn {
    width: 100%; padding: 0.1rem 0.25rem; margin: -0.1rem -0.25rem; border: 1px solid transparent; border-radius: 6px;
    background: none; font: inherit; text-align: left; cursor: pointer;
}
.kpi--btn:focus-visible { outline: 2px solid var(--vx-link, rgb(var(--v-theme-primary))); outline-offset: 2px; }
.kpi--on { border-color: var(--accent); background: var(--vx-wash, rgba(127, 127, 127, 0.06)); }
.kpi--link:hover .kpi__value { color: var(--accent); }
.kpi__value {
    font-size: 1.6rem; font-weight: 700; line-height: 1.1;
    color: var(--accent);
    transition: color 0.15s ease;
}
.kpi__caption { font-size: 0.72rem; color: var(--vx-fg-muted, rgba(127, 127, 127, 0.8)); }
</style>
