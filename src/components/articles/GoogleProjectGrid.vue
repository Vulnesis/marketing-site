<script setup lang="ts">
import { useVdbConsoleStore } from '@/stores/vdb-console'
import { computed, onMounted, ref } from 'vue'

interface ProjectStat {
    slug: string
    displayName: string
    homepageURL?: string
    isHardForked?: boolean
    advisoryCount?: number
    last30Days?: number
    last90Days?: number
    last365Days?: number
}

interface ProjectsResponse {
    projects: ProjectStat[]
}

const vdbStore = useVdbConsoleStore()
const projects = ref<ProjectStat[]>([])
const loading = ref(true)
const errored = ref(false)

async function ensureToken(): Promise<boolean> {
    if (vdbStore.token) return true
    const ok = await vdbStore.fetchToken()

    return ok && !!vdbStore.token
}

async function fetchProjects(): Promise<void> {
    loading.value = true
    errored.value = false
    if (!(await ensureToken())) {
        loading.value = false
        errored.value = true

        return
    }
    try {
        const resp = await fetch('/api/vdb/v1/google/projects', {
            headers: { Authorization: `Bearer ${vdbStore.token}` },
        })

        if (!resp.ok) {
            errored.value = true

            return
        }
        const data = await resp.json() as ProjectsResponse

        projects.value = Array.isArray(data.projects) ? data.projects : []
    }
    catch {
        errored.value = true
    }
    finally {
        loading.value = false
    }
}

onMounted(fetchProjects)

const sorted = computed(
    () => [...projects.value].sort((a, b) => (b.advisoryCount ?? 0) - (a.advisoryCount ?? 0)),
)

const fmt = (n: number | undefined): string => {
    if (n === undefined || n === null) return '—'

    return n.toLocaleString()
}

const totalAdvisories = computed(() => {
    let sum = 0
    for (const p of projects.value) sum += p.advisoryCount ?? 0

    return sum
})
</script>

<template>
    <section class="project-grid">
        <header class="project-grid__intro">
            <span class="project-grid__eyebrow">Open-source portfolio</span>
            <h3 class="project-grid__headline">
                ~20 Google-maintained projects <span class="project-grid__accent">on the
                    open-source side of the surface</span>
            </h3>
            <p class="project-grid__sub">
                Most Google open-source projects don't issue Google-branded advisories.
                Their CVEs surface through OSV, GHSA, and NVD, scoped to the project's
                vendor or package name. The grid below counts everything Vulnesis has
                attributed to each project.
                <template v-if="totalAdvisories > 0">
                    Tracked: <strong>{{ totalAdvisories.toLocaleString() }}</strong>
                    advisories across {{ projects.length }} projects.
                </template>
            </p>
        </header>

        <div
            v-if="loading"
            class="project-grid__loading"
        >
            <VProgressCircular
                indeterminate
                color="primary"
                size="36"
            />
            <p>Loading Google project portfolio…</p>
        </div>
        <p
            v-else-if="errored"
            class="project-grid__error"
        >
            {{ vdbStore.signInRequired ? 'Sign in to see the project portfolio.' : 'The project portfolio is currently unreachable.' }}
        </p>

        <div
            v-else
            class="project-grid__items"
        >
            <article
                v-for="p in sorted"
                :key="p.slug"
                class="project-grid__card"
            >
                <header class="project-grid__card-head">
                    <h4 class="project-grid__card-title">
                        {{ p.displayName }}
                    </h4>
                    <VChip
                        v-if="p.isHardForked"
                        size="x-small"
                        variant="tonal"
                        color="grey-darken-1"
                        title="Community-owned but Google-incubated"
                    >
                        CNCF/community
                    </VChip>
                </header>
                <dl class="project-grid__stats">
                    <div>
                        <dt>Total</dt>
                        <dd>{{ fmt(p.advisoryCount) }}</dd>
                    </div>
                    <div>
                        <dt>30d</dt>
                        <dd>{{ fmt(p.last30Days) }}</dd>
                    </div>
                    <div>
                        <dt>90d</dt>
                        <dd>{{ fmt(p.last90Days) }}</dd>
                    </div>
                    <div>
                        <dt>365d</dt>
                        <dd>{{ fmt(p.last365Days) }}</dd>
                    </div>
                </dl>
                <a
                    v-if="p.homepageURL"
                    :href="p.homepageURL"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="project-grid__link"
                >
                    Project home
                    <VIcon size="13">mdi-open-in-new</VIcon>
                </a>
            </article>
        </div>
    </section>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;

.project-grid {
    &__intro {
        text-align: center;
        max-width: 760px;
        margin: 0 auto 1.75rem;
    }

    &__eyebrow {
        display: inline-block;
        font-family: mk.$mono;
        font-size: 12px;
        letter-spacing: .12em;
        text-transform: uppercase;
        color: mk.$mint-on-light;
        margin-bottom: .75rem;
    }

    &__headline {
        font-family: mk.$display;
        font-size: 34px;
        font-weight: 400;
        line-height: 1.15;
        color: var(--vx-ink);
        margin-bottom: .75rem;
    }

    &__accent { color: mk.$mint-on-light; }

    &__sub {
        color: var(--vx-fg-muted);
        font-size: 1rem;
        line-height: 1.6;
    }

    &__loading,
    &__error {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: .75rem;
        padding: 1.5rem;
        color: var(--vx-fg-muted);
        text-align: center;
    }

    &__items {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
        gap: .85rem;
    }

    &__card {
        background: var(--vx-white);
        border: 1px solid mk.$hair-soft;
        border-radius: 12px;
        padding: 1rem 1.15rem;
        display: flex;
        flex-direction: column;
        gap: .65rem;
        transition: transform .18s ease, box-shadow .18s ease;

        &:hover {
            transform: translateY(-2px);
            box-shadow: var(--shadow-pop);
        }
    }

    &__card-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: .5rem;
    }

    &__card-title {
        font-family: mk.$display;
        font-size: 1.1rem;
        font-weight: 400;
        line-height: 1.2;
        color: var(--vx-ink);
        margin: 0;
    }

    &__stats {
        display: grid;
        grid-template-columns: repeat(4, 1fr);
        gap: .25rem;
        margin: 0;
        padding: .5rem 0;
        border-top: 1px solid mk.$hair-soft;
        border-bottom: 1px solid mk.$hair-soft;

        > div {
            text-align: center;
        }

        dt {
            font-size: .6rem;
            letter-spacing: .08em;
            text-transform: uppercase;
            color: var(--vx-fg-muted);
        }

        dd {
            font-family: mk.$display;
            font-size: 1.1rem;
            line-height: 1;
            color: var(--vx-ink);
            margin: .15rem 0 0;
        }
    }

    &__link {
        display: inline-flex;
        align-items: center;
        gap: .25rem;
        font-size: .78rem;
        color: mk.$mint-on-light;
        text-decoration: none;
        margin-top: auto;

        &:hover { text-decoration: underline; }
    }
}
</style>
