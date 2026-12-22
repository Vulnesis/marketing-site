<script setup lang="ts">
// The account's activity history: every kind of event that happened, binned by
// day, month or year, on one axis.
//
// The stream list comes from the server (/activity/streams), not from a constant
// here, so a stream added in Go appears in these toggles with no website deploy.
import { computed, ref, watch } from 'vue'
import DashboardWidget from '../DashboardWidget.vue'
import TimeSeriesPanel from '../charts/TimeSeriesPanel.vue'
import { useDashboardSource } from '@/composables/useDashboardSource'
import { useActivity, type ActivityBin, type ActivityHistory, type ActivityStreamDef } from '@/composables/useActivity'
import { CATEGORICAL } from '../charts/chart-theme'
import type { WidgetEmits, WidgetProps } from '@/dashboard/widget-props'

const props = defineProps<WidgetProps>()
const emit = defineEmits<WidgetEmits>()

const activity = useActivity()

const BINS: ActivityBin[] = ['day', 'month', 'year']
const bin = ref<ActivityBin>('day')

// Which streams the user has turned on. Empty = "server's default set", which is
// what we want on first load: don't force a choice before they've seen the data.
const selected = ref<string[]>([])

const catalog = useDashboardSource<{ streams: ActivityStreamDef[] }>(
    () => `activity/streams:${props.fullName}`,
    (signal: AbortSignal) => activity.fetchStreams(props.fullName || undefined, signal),
    { domain: 'scans' },
)

// Seed the toggles from the server's default set once the catalog lands.
watch(() => catalog.data.value, cat => {
    if (!cat || selected.value.length) return
    selected.value = cat.streams.filter(s => s.default).map(s => s.id)
}, { immediate: true })

const history = useDashboardSource<ActivityHistory>(
    () => `activity/history:${bin.value}:${selected.value.join(',')}:${props.fullName}`,
    (signal: AbortSignal) => activity.fetchHistory({
        bin: bin.value,
        streams: selected.value.length ? selected.value : undefined,
        fullName: props.fullName || undefined,
    }, signal),
    { enabled: () => catalog.loaded.value && !catalog.error.value, domain: 'scans' },
)

const streams = computed(() => catalog.data.value?.streams ?? [])

const series = computed(() => (history.data.value?.streams ?? [])
    .filter(s => s.points.length)
    .map((s, i) => ({
        name: s.label,
        data: s.points,
        color: CATEGORICAL[i % CATEGORICAL.length],
    })))

// A stream that failed is reported, not hidden: the chart is still useful, but
// the user needs to know it's incomplete.
const partial = computed(() => history.data.value?.partial ?? [])

const partialNote = computed(() => {
    if (!partial.value.length) return ''
    const names = partial.value
        .map(id => streams.value.find(s => s.id === id)?.label ?? id)
        .join(', ')

    return `Couldn't load: ${names}`
})

const isEmpty = computed(() => history.loaded.value
    && !history.error.value
    && series.value.length === 0)

const toggle = (id: string): void => {
    selected.value = selected.value.includes(id)
        ? selected.value.filter(s => s !== id)
        : [...selected.value, id]
}
</script>

<template>
    <DashboardWidget
        v-bind="props"
        :loading="history.loading.value || catalog.loading.value"
        :error="history.error.value"
        :not-implemented="history.notImplemented.value"
        :empty="isEmpty"
        empty-hint="No recorded activity in this window."
        @hide="emit('hide')"
        @move="(d) => emit('move', d)"
        @retry="history.reload"
    >
        <template #actions>
            <div class="ah__bins">
                <button
                    v-for="b in BINS"
                    :key="b"
                    type="button"
                    class="ah__bin"
                    :class="{ 'ah__bin--on': bin === b }"
                    :aria-pressed="bin === b"
                    @click="bin = b"
                >
                    {{ b }}
                </button>
            </div>
        </template>

        <div class="ah">
            <TimeSeriesPanel
                :series="series"
                area
                :height="280"
            />

            <p
                v-if="partialNote"
                class="ah__partial"
                role="status"
            >
                <VIcon
                    icon="mdi-alert-outline"
                    size="14"
                />
                {{ partialNote }}
            </p>

            <div
                v-if="streams.length"
                class="ah__streams"
            >
                <button
                    v-for="s in streams"
                    :key="s.id"
                    type="button"
                    class="ah__stream"
                    :class="{ 'ah__stream--on': selected.includes(s.id) }"
                    :aria-pressed="selected.includes(s.id)"
                    :title="s.cost === 'heavy' ? 'Slower to compute' : undefined"
                    @click="toggle(s.id)"
                >
                    {{ s.label }}
                    <span
                        v-if="s.cost === 'heavy'"
                        class="ah__slow"
                    >slow</span>
                </button>
            </div>
        </div>
    </DashboardWidget>
</template>

<style scoped>
.ah { display: flex; flex-direction: column; gap: 0.5rem; }

.ah__bins { display: inline-flex; gap: 0.1rem; }
.ah__bin {
    padding: 0.15rem 0.45rem; border-radius: 6px; cursor: pointer;
    font-size: 0.72rem; font-weight: 600; text-transform: capitalize;
    color: rgba(127, 127, 127, 0.9); background: transparent;
    border: 1px solid transparent;
}
.ah__bin:hover { background: rgba(127, 127, 127, 0.12); }
.ah__bin--on {
    color: var(--vx-on-selected); background: var(--vx-selected); border-color: var(--vx-selected);
}

.ah__partial {
    display: flex; align-items: center; gap: 0.3rem; margin: 0;
    font-size: 0.73rem; color: rgb(var(--v-theme-warning));
}

.ah__streams { display: flex; flex-wrap: wrap; gap: 0.3rem; }
.ah__stream {
    display: inline-flex; align-items: center; gap: 0.25rem;
    padding: 0.18rem 0.5rem; border-radius: 999px; cursor: pointer;
    font-size: 0.72rem; font-weight: 600;
    color: rgba(127, 127, 127, 0.9); background: transparent;
    border: 1px solid rgba(127, 127, 127, 0.3);
}
.ah__stream:hover { background: rgba(127, 127, 127, 0.1); }
.ah__stream--on {
    color: rgb(var(--v-theme-primary));
    border-color: rgb(var(--v-theme-primary));
    background: rgba(var(--v-theme-primary), 0.1);
}
.ah__slow {
    font-size: 0.6rem; text-transform: uppercase; font-weight: 700;
    color: rgb(var(--v-theme-warning));
}
</style>
