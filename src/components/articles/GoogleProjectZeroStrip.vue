<script setup lang="ts">
import CveLookup from '@/components/CveLookup.vue'
import { useVdbConsoleStore } from '@/stores/vdb-console'
import { computed, ref } from 'vue'

interface ArchiveAdvisory {
    advisoryId: string
    source: string
    kind: string
    title?: string | null
    datePublished: number
    cveAliases: string[]
    isExploited?: boolean
    advisoryUrl: string
}

interface ArchiveSummary {
    month: string
    sourceBreakdown?: Record<string, number>
}

// The strip used to be driven by `summaries`: it would walk up to 6
// archive-detail pages looking for kind='project-zero' rows. With
// archive/{month} on a cold cache that loop spent up to 12 min before
// rendering. Replaced with a dedicated /v1/google/project-zero/recent
// endpoint that returns directly from CVEMetadata (tiny indexed query).
defineProps<{
    summaries?: ArchiveSummary[]
}>()

const MAX_ENTRIES = 8

const vdbStore = useVdbConsoleStore()
const itwEntries = ref<ArchiveAdvisory[]>([])
const loading = ref(false)

async function ensureToken(): Promise<boolean> {
    if (vdbStore.token) return true
    const ok = await vdbStore.fetchToken()

    return ok && !!vdbStore.token
}

async function fetchLatest(): Promise<void> {
    loading.value = true
    if (!(await ensureToken())) {
        loading.value = false

        return
    }
    try {
        const resp = await fetch('/api/vdb/v1/google/project-zero/recent', {
            headers: { Authorization: `Bearer ${vdbStore.token}` },
        })

        if (!resp.ok) {
            itwEntries.value = []

            return
        }
        const data = await resp.json() as { advisories?: ArchiveAdvisory[] }
        const list = Array.isArray(data.advisories) ? data.advisories : []

        itwEntries.value = list.slice(0, MAX_ENTRIES)
    }
    catch {
        itwEntries.value = []
    }
    finally {
        loading.value = false
    }
}

void fetchLatest()

function formatDate(ms: number): string {
    if (!ms) return ''
    const d = new Date(ms)
    if (Number.isNaN(d.getTime())) return ''

    return d.toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
}

const hasEntries = computed(() => itwEntries.value.length > 0)
</script>

<template>
    <section
        v-if="loading || hasEntries"
        class="p0-strip"
    >
        <header class="p0-strip__intro">
            <VIcon
                size="22"
                class="p0-strip__icon"
            >
                mdi-alert-octagon
            </VIcon>
            <div>
                <h3 class="p0-strip__title">
                    Project Zero · 0-days in the wild
                </h3>
                <p class="p0-strip__sub">
                    The Google Project Zero team maintains a public catalogue of CVEs
                    seen exploited before a patch was available. The latest entries
                    that touch Google's own surface are shown below.
                </p>
            </div>
            <a
                href="https://googleprojectzero.github.io/0days-in-the-wild/"
                target="_blank"
                rel="noopener noreferrer"
                class="p0-strip__link"
            >
                Full tracker
                <VIcon size="14">mdi-open-in-new</VIcon>
            </a>
        </header>

        <div
            v-if="loading"
            class="p0-strip__loading"
        >
            <VProgressCircular
                indeterminate
                color="error"
                size="32"
            />
            <p>Loading Project Zero in-the-wild entries…</p>
        </div>
        <ol
            v-else
            class="p0-strip__list"
        >
            <li
                v-for="adv in itwEntries"
                :key="`${adv.source}-${adv.advisoryId}`"
                class="p0-strip__row"
            >
                <span class="p0-strip__date">{{ formatDate(adv.datePublished) }}</span>
                <CveLookup
                    v-for="c in adv.cveAliases"
                    :key="`${adv.source}-${adv.advisoryId}-${c}`"
                    :cve="c"
                />
                <span
                    v-if="adv.title"
                    class="p0-strip__title-text"
                >{{ adv.title }}</span>
                <a
                    :href="adv.advisoryUrl"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="p0-strip__upstream"
                >
                    Upstream <VIcon size="13">mdi-open-in-new</VIcon>
                </a>
            </li>
        </ol>
    </section>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;

.p0-strip {
    background: linear-gradient(180deg, color-mix(in srgb, var(--vx-coral) 6%, transparent) 0%, color-mix(in srgb, var(--vx-coral) 2%, transparent) 100%);
    border: 1px solid color-mix(in srgb, var(--vx-coral) 25%, transparent);
    border-color: var(--vx-coral-30);
    border-radius: 12px;
    padding: 1.5rem 1.75rem;

    &__intro {
        display: grid;
        grid-template-columns: auto 1fr auto;
        gap: 1rem;
        align-items: flex-start;
        margin-bottom: 1.25rem;

        @media (max-width: 600px) {
            grid-template-columns: 1fr;
        }
    }

    &__icon {
        color: var(--vx-coral);
        margin-top: .2rem;
    }

    &__title {
        font-family: mk.$display;
        font-size: 1.4rem;
        font-weight: 400;
        line-height: 1.15;
        color: var(--vx-ink);
        margin: 0;
    }

    &__sub {
        color: var(--vx-fg-muted);
        font-size: .9rem;
        line-height: 1.55;
        margin: .35rem 0 0;
    }

    &__link {
        display: inline-flex;
        align-items: center;
        gap: .25rem;
        font-size: .82rem;
        color: var(--vx-coral);
        text-decoration: none;
        white-space: nowrap;
        font-weight: 500;

        &:hover { text-decoration: underline; }
    }

    &__loading {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: .75rem;
        padding: 1.5rem;
        color: var(--vx-fg-muted);
    }

    &__list {
        list-style: none;
        margin: 0;
        padding: 0;
        display: flex;
        flex-direction: column;
        gap: .65rem;
    }

    &__row {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: .6rem;
        padding: .6rem .75rem;
        background: var(--vx-white);
        border: 1px solid color-mix(in srgb, var(--vx-coral) 12%, transparent);
        border-radius: 10px;
        font-size: .88rem;
    }

    &__date {
        font-family: mk.$mono;
        font-size: .78rem;
        color: var(--vx-fg-muted);
        white-space: nowrap;
        min-width: 105px;
    }

    &__title-text {
        flex: 1;
        min-width: 200px;
        color: var(--vx-ink);
        line-height: 1.4;
    }

    &__upstream {
        display: inline-flex;
        align-items: center;
        gap: .25rem;
        font-size: .78rem;
        color: mk.$mint-on-light;
        text-decoration: none;
        white-space: nowrap;

        &:hover { text-decoration: underline; }
    }
}
</style>
