<script setup lang="ts">
import AlpineCliBlock from '@/components/articles/AlpineCliBlock.vue'
import { useVdbConsoleStore } from '@/stores/vdb-console'
import { computed, onMounted, ref } from 'vue'

interface RegistryStat {
    slug: string
    displayName: string
    homepageURL?: string | null
    hardeningProfile?: string | null
    description?: string | null
    pullReference?: string | null
    advisoryCount?: number | null
    last30Days?: number | null
    last90Days?: number | null
    last365Days?: number | null
}

interface RegistriesResponse {
    registries: RegistryStat[]
}

// Hard-coded fallback so the matrix still renders if the API is unreachable;
// counts then come back as null and the UI shows "—" rather than zeroes.
const FALLBACK: RegistryStat[] = [
    {
        slug: 'docker-hub-alpine',
        displayName: 'Docker Hub (Official Alpine)',
        homepageURL: 'https://hub.docker.com/_/alpine',
        hardeningProfile: 'standard',
        description: 'Upstream Alpine maintainers\' official image. The canonical alpine:<version> reference most projects pin against.',
        pullReference: 'docker.io/library/alpine',
    },
    {
        slug: 'chainguard-images',
        displayName: 'Chainguard Images',
        homepageURL: 'https://images.chainguard.dev/',
        hardeningProfile: 'hardened',
        description: 'Hardened distroless / minimal images built on the Wolfi undistro. Alpine workloads frequently rebased here for reduced CVE footprint.',
        pullReference: 'cgr.dev/chainguard/wolfi-base',
    },
    {
        slug: 'wolfi-images',
        displayName: 'Wolfi Linux',
        homepageURL: 'https://wolfi.dev/',
        hardeningProfile: 'minimal',
        description: 'A community Linux undistro, glibc-based but designed in the spirit of Alpine. Frequent destination when migrating off musl-Alpine.',
        pullReference: 'cgr.dev/chainguard/wolfi-base',
    },
    {
        slug: 'redhat-hardened',
        displayName: 'Red Hat Hardened Registry',
        homepageURL: 'https://catalog.redhat.com/software/containers/explore',
        hardeningProfile: 'hardened',
        description: 'Universal Base Image (UBI) minimal variants suited for Alpine-style minimal workloads under Red Hat support.',
        pullReference: 'registry.access.redhat.com/ubi9-minimal',
    },
]

const vdbStore = useVdbConsoleStore()
const registries = ref<RegistryStat[]>(FALLBACK)
const loading = ref(true)
const errored = ref(false)

async function ensureToken(): Promise<boolean> {
    if (vdbStore.token) return true
    const ok = await vdbStore.fetchToken()

    return ok && !!vdbStore.token
}

async function fetchRegistries(): Promise<void> {
    loading.value = true
    errored.value = false
    if (!(await ensureToken())) {
        loading.value = false
        errored.value = true

        return
    }
    try {
        const resp = await fetch('/api/vdb/v1/alpine/registries', {
            headers: { Authorization: `Bearer ${vdbStore.token}` },
        })

        if (!resp.ok) {
            errored.value = true

            return
        }
        const data = await resp.json() as RegistriesResponse
        if (Array.isArray(data.registries) && data.registries.length) {
            registries.value = data.registries
        }
    }
    catch {
        errored.value = true
    }
    finally {
        loading.value = false
    }
}

onMounted(fetchRegistries)

const ORDER: Record<string, number> = {
    'docker-hub-alpine': 0,
    'chainguard-images': 1,
    'wolfi-images': 2,
    'redhat-hardened': 3,
}

const ordered = computed(
    () => [...registries.value].sort((a, b) => (ORDER[a.slug] ?? 99) - (ORDER[b.slug] ?? 99)),
)

function hardeningColor(profile?: string | null): string {
    switch ((profile ?? '').toLowerCase()) {
    case 'hardened':
        return 'success'
    case 'minimal':
        return 'primary'
    default:
        return 'grey'
    }
}

function fmtCount(n: number | null | undefined): string {
    if (n === null || n === undefined) return '—'
    if (n === 0) return '0'

    return n.toLocaleString()
}
</script>

<template>
    <section class="alpine-matrix">
        <header class="alpine-matrix__intro">
            <span class="alpine-matrix__eyebrow">The four registries</span>
            <h3 class="alpine-matrix__headline">
                Same upstream package · <span class="alpine-matrix__accent">four different
                    vulnerability footprints</span>
            </h3>
            <p class="alpine-matrix__sub">
                When you pull Alpine from Docker Hub you get the unmodified upstream
                package. When you pull from Chainguard or Wolfi you get the same source
                rebuilt against a hardening profile with a different CVE surface. The
                Red Hat hardened registry sits adjacent, offering a UBI alternative for
                teams already inside the Red Hat support boundary. Counts below are
                advisories surfaced through each registry's published feed.
            </p>
        </header>

        <div class="alpine-matrix__grid">
            <article
                v-for="r in ordered"
                :key="r.slug"
                class="alpine-matrix__card"
                :class="`alpine-matrix__card--${r.slug}`"
            >
                <div class="alpine-matrix__card-head">
                    <h4 class="alpine-matrix__card-title">
                        {{ r.displayName }}
                    </h4>
                    <VChip
                        size="x-small"
                        variant="tonal"
                        :color="hardeningColor(r.hardeningProfile)"
                    >
                        {{ r.hardeningProfile ?? 'unknown' }}
                    </VChip>
                </div>
                <p class="alpine-matrix__card-desc">
                    {{ r.description ?? '' }}
                </p>

                <dl class="alpine-matrix__stats">
                    <div>
                        <dt>Total advisories</dt>
                        <dd>{{ fmtCount(r.advisoryCount) }}</dd>
                    </div>
                    <div>
                        <dt>Last 30 days</dt>
                        <dd>{{ fmtCount(r.last30Days) }}</dd>
                    </div>
                    <div>
                        <dt>Last 90 days</dt>
                        <dd>{{ fmtCount(r.last90Days) }}</dd>
                    </div>
                </dl>

                <AlpineCliBlock
                    v-if="r.pullReference"
                    :command="`docker pull ${r.pullReference}`"
                    :caption="r.slug"
                />

                <a
                    v-if="r.homepageURL"
                    :href="r.homepageURL"
                    class="alpine-matrix__link"
                    target="_blank"
                    rel="noopener noreferrer"
                >
                    Open registry
                    <VIcon size="14">mdi-open-in-new</VIcon>
                </a>
            </article>
        </div>
    </section>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;

.alpine-matrix {
    &__intro {
        text-align: center;
        max-width: 720px;
        margin: 0 auto 2rem;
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

    &__grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
        gap: 1rem;
    }

    &__card {
        background: var(--vx-white);
        border: 1px solid mk.$hair-soft;
        border-radius: 14px;
        padding: 1.25rem;
        display: flex;
        flex-direction: column;
        gap: .75rem;
    }

    &__card-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: .5rem;
    }

    &__card-title {
        font-family: mk.$display;
        font-size: 1.2rem;
        font-weight: 400;
        line-height: 1.2;
        color: var(--vx-ink);
        margin: 0;
    }

    &__card-desc {
        color: var(--vx-fg-muted);
        font-size: .88rem;
        line-height: 1.5;
        margin: 0;
    }

    &__stats {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: .35rem;
        margin: 0;
        padding: .65rem 0;
        border-top: 1px solid mk.$hair-soft;
        border-bottom: 1px solid mk.$hair-soft;

        > div {
            text-align: center;
        }

        dt {
            font-size: .65rem;
            letter-spacing: .08em;
            text-transform: uppercase;
            color: var(--vx-fg-muted);
        }

        dd {
            font-family: mk.$display;
            font-size: 1.4rem;
            line-height: 1;
            color: var(--vx-ink);
            margin: .25rem 0 0;
        }
    }

    &__link {
        display: inline-flex;
        align-items: center;
        gap: .25rem;
        font-size: .82rem;
        color: mk.$mint-on-light;
        text-decoration: none;
        margin-top: auto;

        &:hover { text-decoration: underline; }
    }
}
</style>
