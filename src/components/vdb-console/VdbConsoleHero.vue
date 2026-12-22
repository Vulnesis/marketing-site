<script setup lang="ts">
import { useGA4 } from '@/shared/ga4-client'
import { useVdbConsoleStore } from '@/stores/vdb-console'
import { onMounted, ref } from 'vue'
import { VDB_SOURCES } from '@shared/marketing-counts'

const ga4 = useGA4()
const store = useVdbConsoleStore()

interface SummaryStats {
    totalRows: number
    totalExploits: number
    maliciousPackages: number
}

const summaryStats = ref<SummaryStats | null>(null)
const statsLoading = ref(true)

function formatStat(n: number): string {
    if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace(/\.0$/, '')}M+`
    if (n >= 1_000) return `${Math.floor(n / 1_000)}K+`

    return `${n}+`
}

async function fetchSummary(): Promise<void> {
    if (!store.token) {
        const ok = await store.fetchToken()
        if (!ok || !store.token) {
            statsLoading.value = false

            return
        }
    }
    try {
        const resp = await fetch('/api/vdb/v1/summary', {
            headers: { Authorization: `Bearer ${store.token}` },
        })

        if (resp.ok) {
            const data = await resp.json() as { database?: SummaryStats }
            if (data.database) {
                summaryStats.value = {
                    totalRows: data.database.totalRows,
                    totalExploits: data.database.totalExploits,
                    maliciousPackages: data.database.maliciousPackages,
                }
            }
        }
    }
    catch {
        // best-effort
    }
    finally {
        statsLoading.value = false
    }
}


onMounted(() => {
    fetchSummary()
})
</script>

<template>
    <div
        class="vdb-hero"
        :class="{ 'vdb-hero--collapsed': !store.heroExpanded }"
    >
        <!-- Collapsed bar -->
        <div v-if="!store.heroExpanded" class="vdb-hero__bar">
            <VContainer>
                <span class="vdb-hero__bar-title">Vulnerability Database</span>
            </VContainer>
        </div>

        <!-- Expanded hero -->
        <VContainer v-if="store.heroExpanded">
            <div class="vdb-hero__inner">
                <h1 class="vdb-hero__headline">
                    <span class="vdb-hero__headline-white">The right vulnerability data.</span><br>
                    <span class="vdb-hero__headline-cyan">Where your decisions happen.</span>
                </h1>

                <p class="vdb-hero__sub">
                    {{ VDB_SOURCES }} vulnerability databases. One API. Aggregated, normalised, and enriched.
                    Delivered through CLI, API, and AI Coding Agents so the data is there when you need it, not after.
                </p>

                <div class="vdb-hero__ctas">
                    <RouterLink to="/resolve/register" class="vdb-hero__cta-primary" @click="ga4.trackInteraction('vdb_hero_cta_click', 'conversion', 'get_free_api_key')">
                        Get free API key →
                    </RouterLink>
                    <RouterLink to="/resolve/lookup" class="vdb-hero__cta-secondary" @click="ga4.trackInteraction('vdb_hero_cta_click', 'engagement', 'see_in_action')">
                        See it in action →
                    </RouterLink>
                </div>

                <div class="vdb-hero__stats">
                    <!-- Static: source count -->
                    <div class="vdb-hero__stat">
                        <span class="vdb-hero__stat-number">{{ VDB_SOURCES }}</span>
                        <span class="vdb-hero__stat-label">Data Sources</span>
                    </div>

                    <!-- Live: vulnerabilities tracked -->
                    <div class="vdb-hero__stat">
                        <span v-if="statsLoading" class="vdb-hero__stat-skeleton" />
                        <span v-else class="vdb-hero__stat-number">
                            {{ summaryStats ? formatStat(summaryStats.totalRows) : '—' }}
                        </span>
                        <span class="vdb-hero__stat-label">Vulnerabilities Tracked</span>
                    </div>

                    <!-- Live: exploits mapped -->
                    <div class="vdb-hero__stat">
                        <span v-if="statsLoading" class="vdb-hero__stat-skeleton" />
                        <span v-else class="vdb-hero__stat-number">
                            {{ summaryStats ? formatStat(summaryStats.totalExploits) : '—' }}
                        </span>
                        <span class="vdb-hero__stat-label">Exploits Mapped</span>
                    </div>

                    <!-- Live: malware packages -->
                    <div class="vdb-hero__stat">
                        <span v-if="statsLoading" class="vdb-hero__stat-skeleton" />
                        <span v-else class="vdb-hero__stat-number">
                            {{ summaryStats ? formatStat(summaryStats.maliciousPackages) : '—' }}
                        </span>
                        <span class="vdb-hero__stat-label">Malware Packages Indexed</span>
                    </div>
                </div>
            </div>
        </VContainer>
    </div>
</template>

<style scoped lang="scss">
// The hero is an ink band in both themes, so it uses the non-flipping brand tokens.
$dark: var(--vx-ink-2);
$cyan: var(--vx-mint);

.vdb-hero {
    background: $dark;
    color: var(--vx-white);
}

// ── Collapsed bar ──────────────────────────────────────────────────────────────

.vdb-hero__bar {
    padding: 14px 0;
}

.vdb-hero__bar-title {
    font-size: 1rem;
    font-weight: 600;
    color: rgba(255, 255, 255, 0.85);
}

// ── Expanded ───────────────────────────────────────────────────────────────────

.vdb-hero__inner {
    display: flex;
    flex-direction: column;
    align-items: center;
    text-align: center;
    padding: 72px 0 64px;
    gap: 28px;
    max-width: 860px;
    margin: 0 auto;
}

.vdb-hero__headline {
    font-size: clamp(1.75rem, 3.5vw, 2.75rem);
    font-weight: 700;
    line-height: 1.15;
    margin: 0;
}

.vdb-hero__headline-white {
    color: var(--vx-white);
}

.vdb-hero__headline-cyan {
    color: $cyan;
}

.vdb-hero__sub {
    font-size: 1rem;
    color: rgba(255, 255, 255, 0.65);
    line-height: 1.65;
    max-width: 560px;
    margin: 0;
}

// ── CTAs ───────────────────────────────────────────────────────────────────────

.vdb-hero__ctas {
    display: flex;
    gap: 12px;
    flex-wrap: wrap;
    justify-content: center;
}

.vdb-hero__cta-primary,
.vdb-hero__cta-secondary {
    border-radius: 8px;
    padding: 12px 28px;
    font-size: 0.95rem;
    font-weight: 700;
    cursor: pointer;
    transition: opacity 0.2s ease, transform 0.15s ease;
    border: none;

    &:hover {
        opacity: 0.88;
        transform: translateY(-1px);
    }
}

.vdb-hero__cta-primary {
    background: $cyan;
    color: $dark;
}

.vdb-hero__cta-secondary {
    background: transparent;
    border: 1.5px solid rgba(255, 255, 255, 0.35);
    color: var(--vx-white);
    text-decoration: none;
}

// ── Stats row ──────────────────────────────────────────────────────────────────

.vdb-hero__stats {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 1rem;
    width: 100%;

    @media (max-width: 500px) {
        grid-template-columns: repeat(2, 1fr);
    }
}

.vdb-hero__stat {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 6px;
}

.vdb-hero__stat-number {
    font-size: 2rem;
    font-weight: 700;
    color: $cyan;
    line-height: 1;
}

.vdb-hero__stat-label {
    font-size: 0.68rem;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.1em;
    color: rgba(255, 255, 255, 0.5);
    white-space: nowrap;
}

@keyframes shimmer {
    0%, 100% { opacity: 0.2; }
    50% { opacity: 0.45; }
}

.vdb-hero__stat-skeleton {
    display: inline-block;
    width: 80px;
    height: 2rem;
    border-radius: 6px;
    background: rgba(255, 255, 255, 0.15);
    animation: shimmer 1.4s ease-in-out infinite;
}
</style>
