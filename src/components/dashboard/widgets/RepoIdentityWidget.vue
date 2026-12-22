<script setup lang="ts">
// What this repository actually is: host, language, licence, visibility, activity.
//
// Most of this comes from GitHub enrichment, which only populates when the GitHub
// integration is wired, so a repo scanned purely from the CLI shows the scan
// facts and an honest "not connected" note rather than a wall of blanks.
import { computed } from 'vue'
import DashboardWidget from '../DashboardWidget.vue'
import { useDashboardSource } from '@/composables/useDashboardSource'
import { useRepositories, type RepoDetail } from '@/composables/useRepositories'
import type { WidgetEmits, WidgetProps } from '@/dashboard/widget-props'

const props = defineProps<WidgetProps>()
const emit = defineEmits<WidgetEmits>()

const repos = useRepositories()

const src = useDashboardSource<RepoDetail>(
    () => `repositories/detail:${props.fullName}`,
    () => repos.fetchRepository(props.fullName),
    { immediate: Boolean(props.fullName), domain: 'repos' },
)

const detail = computed(() => src.data.value)
const gh = computed(() => detail.value?.repository ?? null)
const counts = computed(() => detail.value?.counts ?? null)

function when(ms?: number | null) {
    if (!ms) return '—'

    return new Date(ms).toLocaleDateString()
}

const facts = computed(() => {
    const g = gh.value
    const c = counts.value

    const out: { label: string; value: string }[] = [
        { label: 'Scans', value: c ? String(c.scanCount) : '—' },
        { label: 'Last scan', value: when(c?.lastScanAt) },
        { label: 'Open findings', value: c ? String(c.findingsOpen) : '—' },
    ]

    if (g) {
        out.push(
            { label: 'Language', value: g.language || '—' },
            { label: 'Licence', value: g.licenseSpdxId || g.licenseName || '—' },
            { label: 'Visibility', value: g.visibility || '—' },
            { label: 'Default branch', value: g.defaultBranch || '—' },
            { label: 'Stars', value: g.stars != null ? String(g.stars) : '—' },
            { label: 'Last push', value: when(g.pushedAt) },
        )
    }

    return out
})

const isEmpty = computed(() => src.loaded.value && !src.error.value && !detail.value)
</script>

<template>
    <DashboardWidget
        v-bind="props"
        :loading="src.loading.value"
        :error="src.error.value"
        :not-implemented="src.notImplemented.value"
        :empty="isEmpty"
        @hide="emit('hide')"
        @move="(d) => emit('move', d)"
        @retry="src.reload"
    >
        <div class="ri">
            <div class="ri__head">
                <h4 class="ri__name">
                    {{ fullName }}
                </h4>
                <span
                    v-if="gh?.archived"
                    class="ri__badge"
                >archived</span>
            </div>

            <p
                v-if="gh?.description"
                class="ri__desc"
            >
                {{ gh.description }}
            </p>

            <dl class="ri__facts">
                <div
                    v-for="f in facts"
                    :key="f.label"
                    class="ri__fact"
                >
                    <dt>{{ f.label }}</dt>
                    <dd>{{ f.value }}</dd>
                </div>
            </dl>

            <p
                v-if="!gh"
                class="ri__note"
            >
                Connect GitHub to see language, licence and activity for this repository.
            </p>
        </div>
    </DashboardWidget>
</template>

<style scoped>
.ri { display: flex; flex-direction: column; gap: 0.5rem; }
.ri__head { display: flex; align-items: center; gap: 0.4rem; }
.ri__name {
    margin: 0; font-size: 0.9rem; font-weight: 700;
    overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}
.ri__badge {
    font-size: 0.62rem; font-weight: 700; text-transform: uppercase;
    padding: 0.05rem 0.3rem; border-radius: 4px;
    color: rgb(var(--v-theme-warning));
    background: rgba(var(--v-theme-warning), 0.14);
}
.ri__desc {
    margin: 0; font-size: 0.78rem; line-height: 1.45;
    color: rgba(127, 127, 127, 0.9);
}

.ri__facts {
    display: grid; grid-template-columns: repeat(auto-fit, minmax(110px, 1fr));
    gap: 0.5rem; margin: 0;
}
.ri__fact dt {
    font-size: 0.68rem; text-transform: uppercase; letter-spacing: 0.03em;
    color: rgba(127, 127, 127, 0.75);
}
.ri__fact dd { margin: 0.05rem 0 0; font-size: 0.85rem; font-weight: 600; }

.ri__note { margin: 0; font-size: 0.74rem; color: rgba(127, 127, 127, 0.75); }
</style>
