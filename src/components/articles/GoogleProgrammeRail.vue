<script setup lang="ts">
import { severityVar } from '@shared/marketing-chart-palette'
import { computed } from 'vue'

interface ArchiveSummary {
    month: string
    advisoryCount: number
    sourceBreakdown?: Record<string, number>
}

const props = defineProps<{
    summaries?: ArchiveSummary[]
}>()

interface Programme {
    key: string
    label: string
    description: string
    href?: string
    color: string
    icon: string
}

const PROGRAMMES: Programme[] = [
    {
        key: 'gcve',
        label: 'GCVE',
        description: "Google's CNA program: issuance feed",
        href: 'https://www.gcve.eu/',
        color: severityVar(`none`),
        icon: 'mdi-shield-key-outline',
    },
    {
        key: 'google-cloud',
        label: 'Google Cloud',
        description: 'Compute / GKE / unified GCP bulletins',
        href: 'https://cloud.google.com/support/bulletins',
        color: severityVar(`none`),
        icon: 'mdi-cloud-outline',
    },
    {
        key: 'chrome',
        label: 'Chrome',
        description: 'Chrome stable channel releases',
        href: 'https://chromereleases.googleblog.com/',
        color: severityVar(`none`),
        icon: 'mdi-google-chrome',
    },
    {
        key: 'android',
        label: 'Android',
        description: 'Android Security Bulletin (monthly)',
        href: 'https://source.android.com/docs/security/bulletin',
        color: severityVar(`none`),
        icon: 'mdi-android',
    },
    {
        key: 'project-zero',
        label: 'Project Zero',
        description: '0-days observed in the wild',
        href: 'https://googleprojectzero.github.io/0days-in-the-wild/',
        color: severityVar(`none`),
        icon: 'mdi-alert-octagon',
    },
    {
        key: 'google-oss',
        label: 'Open Source',
        description: '20+ Google-maintained projects',
        href: 'https://opensource.google/',
        color: severityVar(`none`),
        icon: 'mdi-source-branch',
    },
]

const counts = computed<Record<string, number>>(() => {
    const totals: Record<string, number> = {}
    for (const a of (props.summaries ?? [])) {
        const sb = a.sourceBreakdown ?? {}
        for (const [k, v] of Object.entries(sb)) {
            totals[k] = (totals[k] ?? 0) + (v ?? 0)
        }
    }

    return totals
})

const fmt = (n: number | undefined): string => {
    if (n === undefined || n === null) return '—'

    return n.toLocaleString()
}

const totalCount = computed(() => {
    let sum = 0
    for (const v of Object.values(counts.value)) sum += v ?? 0

    return sum
})
</script>

<template>
    <section class="programme-rail">
        <header class="programme-rail__intro">
            <span class="programme-rail__eyebrow">Five programmes</span>
            <h3 class="programme-rail__headline">
                Google's surface fans out across <span class="programme-rail__accent">five
                    distinct programmes</span>
            </h3>
            <p class="programme-rail__sub">
                There is no single Google security feed. The page combines GCVE
                issuances, the Google Cloud Security Bulletins (which redistribute
                Chrome stable and Android Security Bulletin entries), the Project Zero
                in-the-wild tracker, and the ~20 Google-maintained open-source projects.
                Click a programme to filter.
                <template v-if="totalCount > 0">
                    Total tracked: <strong>{{ totalCount.toLocaleString() }}</strong>
                    advisories.
                </template>
            </p>
        </header>

        <div class="programme-rail__grid">
            <a
                v-for="p in PROGRAMMES"
                :key="p.key"
                :href="p.href"
                target="_blank"
                rel="noopener noreferrer"
                class="programme-rail__pill"
                :style="{ '--pill-color': p.color }"
            >
                <VIcon
                    size="22"
                    class="programme-rail__icon"
                >
                    {{ p.icon }}
                </VIcon>
                <div class="programme-rail__pill-body">
                    <span class="programme-rail__pill-label">{{ p.label }}</span>
                    <span class="programme-rail__pill-desc">{{ p.description }}</span>
                </div>
                <span class="programme-rail__pill-count">{{ fmt(counts[p.key]) }}</span>
            </a>
        </div>
    </section>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;

.programme-rail {
    &__intro {
        text-align: center;
        max-width: 760px;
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
        grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
        gap: .75rem;
    }

    &__pill {
        display: flex;
        align-items: center;
        gap: .75rem;
        padding: .9rem 1rem;
        background: var(--vx-white);
        border: 1px solid mk.$hair-soft;
        border-radius: 12px;
        border-left: 4px solid var(--pill-color);
        text-decoration: none;
        color: var(--vx-ink);
        transition: transform .18s ease, box-shadow .18s ease, border-color .18s ease;

        &:hover {
            transform: translateY(-2px);
            box-shadow: var(--shadow-pop);
            border-color: var(--pill-color);
        }
    }

    &__icon {
        color: var(--pill-color);
        flex-shrink: 0;
    }

    &__pill-body {
        display: flex;
        flex-direction: column;
        gap: .1rem;
        flex: 1;
        min-width: 0;
    }

    &__pill-label {
        font-weight: 600;
        font-size: .95rem;
        line-height: 1.15;
    }

    &__pill-desc {
        font-size: .76rem;
        color: var(--vx-fg-muted);
        line-height: 1.35;
    }

    &__pill-count {
        font-family: mk.$display;
        font-size: 1.4rem;
        line-height: 1;
        color: var(--pill-color);
        white-space: nowrap;
    }
}
</style>
