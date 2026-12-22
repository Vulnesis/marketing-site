<script setup lang="ts">
import KevDownloadDialog from '@/components/kev/KevDownloadDialog.vue'
import { useGA4 } from '@shared/ga4-client'
import { reasonLabel } from '@shared/vulnetix-kev-reasons'
import { computed, ref } from 'vue'

// Full-width article embed promoting Vulnesis KEV, an independent,
// evidence-driven list of CVEs with exploitation evidence that aren't yet on
// CISA or ENISA's KEV. Restrained on purpose: one value line, two download
// buttons that open the configurator, one CLI copy, reason chips. No
// testimonials, no stats barrage, the article already earned the reader's
// trust with data.

interface Props {
    total?: number
    reasonsDistribution?: Record<string, number>
}

const props = withDefaults(defineProps<Props>(), {
    total: 0,
    reasonsDistribution: () => ({}),
})

const ga4 = useGA4()

const dialogOpen = ref(false)
const dialogFormat = ref<'csv' | 'json'>('csv')

function openDownload(format: 'csv' | 'json'): void {
    dialogFormat.value = format
    dialogOpen.value = true
}

const headlineCount = computed<string>(() => {
    if (!props.total) return ''
    
    return props.total.toLocaleString()
})

// Top-3 qualifying reasons, ordered by count. Keeps the reason rail honest
// about what actually drives inclusion without tipping into a full breakdown.
const topReasons = computed<{ name: string; count: number }[]>(() => {
    const entries = Object.entries(props.reasonsDistribution ?? {})
    if (entries.length === 0) return []
    
    return entries
        .map(([name, count]) => ({ name, count: Number(count) || 0 }))
        .filter(r => r.count > 0)
        .sort((a, b) => b.count - a.count)
        .slice(0, 3)
})

async function copyCliCmd() {
    await navigator.clipboard.writeText('vulnesis vdb kev download')
    ga4.trackInteraction('vulnetix_kev_cli_copy', 'engagement', 'article')
}
</script>

<template>
    <section
        class="vkev-promo"
        data-band="ink"
    >
        <div class="vkev-promo__inner">
            <div class="vkev-promo__head">
                <p class="vkev-promo__eyebrow">Vulnesis KEV · updated daily</p>
                <h2 class="vkev-promo__heading vkev-promo__accent">
                    Exploitation evidence the authority lists haven't reached yet.
                </h2>
                <p class="vkev-promo__sub">
                    Every CVE here carries evidence of exploitation, not merely of exploitability:
                    a direct assertion from a vendor, researcher or sighting network, or a sensor
                    observation corroborated by a second independent signal. None of them is on
                    CISA or ENISA's KEV; an entry leaves this list the moment one of those
                    catalogues publishes it. Download it alone, or with CISA and ENISA folded in.
                </p>
            </div>

            <div v-if="total > 0" class="vkev-promo__stat-strip">
                <div class="vkev-promo__stat">
                    <span class="vkev-promo__stat-value">{{ headlineCount }}</span>
                    <span class="vkev-promo__stat-label">CVEs on the list today</span>
                </div>
                <div v-if="topReasons.length" class="vkev-promo__stat vkev-promo__stat--wide">
                    <span class="vkev-promo__stat-label">Most common evidence</span>
                    <div class="vkev-promo__reason-list">
                        <span
                            v-for="r in topReasons"
                            :key="r.name"
                            class="vkev-promo__reason-pill"
                        >
                            {{ reasonLabel(r.name) }}
                            <span class="vkev-promo__reason-count">{{ r.count.toLocaleString() }}</span>
                        </span>
                    </div>
                </div>
            </div>

            <div class="vkev-promo__cta-row">
                <button
                    class="vkev-promo__btn vkev-promo__btn--primary"
                    @click="openDownload('csv')"
                >
                    <VIcon size="18" class="me-2">mdi-download</VIcon>
                    Download CSV
                </button>

                <button
                    class="vkev-promo__btn vkev-promo__btn--secondary"
                    @click="openDownload('json')"
                >
                    <VIcon size="18" class="me-2">mdi-code-json</VIcon>
                    Download JSON
                </button>

                <button class="vkev-promo__cli-cmd" @click="copyCliCmd" title="Click to copy">
                    <span class="vkev-promo__cli-prompt">$</span>
                    <code>vulnesis vdb kev download</code>
                    <VIcon size="14" class="vkev-promo__cli-copy">mdi-content-copy</VIcon>
                </button>
            </div>

            <KevDownloadDialog
                v-model="dialogOpen"
                :format="dialogFormat"
                origin="article"
            />

            <p class="vkev-promo__footnote">
                Free, Apache-2.0 licensed. Updated every 24 hours.
                <RouterLink to="/vdb#vulnetix-kev">More about the methodology →</RouterLink>
            </p>
        </div>
    </section>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;

// An ink band inside an article: full bleed, the one dark moment of the page.
.vkev-promo {
    width: 100vw;
    position: relative;
    left: 50%;
    right: 50%;
    margin-left: -50vw;
    margin-right: -50vw;
    background: var(--vx-ink);
    color: var(--vx-bone);
    padding: 104px 40px;

    @media (max-width: mk.$bp-sm) { padding: 72px 16px; }
}

.vkev-promo__inner {
    max-width: 1360px;
    margin: 0 auto;
}

.vkev-promo__head {
    text-align: center;
    max-width: 780px;
    margin: 0 auto 36px;
}

.vkev-promo__eyebrow {
    font-family: mk.$mono;
    font-size: 12px;
    letter-spacing: 0.12em;
    color: var(--vx-mint);
    text-transform: uppercase;
    margin: 0 0 14px;
}

.vkev-promo__heading {
    font-family: mk.$display;
    font-size: 42px;
    font-weight: 400;
    line-height: 1.04;
    margin: 0 0 16px;
    color: var(--vx-cream);

    @media (max-width: mk.$bp-sm) { font-size: 34px; }
}

.vkev-promo__accent {
    color: var(--vx-cream);
}

.vkev-promo__sub {
    font-size: 18px;
    color: mk.$on-dark-body;
    line-height: 1.65;
    margin: 0;

    strong {
        color: var(--vx-cream);
    }
}

.vkev-promo__stat-strip {
    display: flex;
    flex-wrap: wrap;
    gap: 20px;
    justify-content: center;
    align-items: center;
    margin: 32px auto 28px;
    padding: 18px 24px;
    background: var(--vx-ink-2);
    border: 1px solid var(--vx-hairline-on-dark);
    border-radius: 14px;
    max-width: 860px;
}

.vkev-promo__stat {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;
    min-width: 140px;
}

.vkev-promo__stat--wide {
    flex: 1 1 360px;
    min-width: 320px;
    align-items: flex-start;
}

.vkev-promo__stat-value {
    font-family: mk.$display;
    font-weight: 400;
    font-size: 40px;
    color: var(--vx-mint);
    line-height: 1;
}

.vkev-promo__stat-label {
    font-family: mk.$mono;
    font-size: 11px;
    letter-spacing: 0.12em;
    color: mk.$on-dark-faint;
    text-transform: uppercase;
}

.vkev-promo__reason-list {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin-top: 6px;
}

.vkev-promo__reason-pill {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 4px 10px;
    font-family: mk.$mono;
    font-size: 12px;
    background: var(--vx-mint-08);
    border: 1px solid mk.mint(20%);
    border-radius: var(--radius-pill);
    color: var(--vx-bone);
}

.vkev-promo__reason-count {
    font-variant-numeric: tabular-nums;
    color: mk.$on-dark-faint;
}

.vkev-promo__cta-row {
    display: flex;
    gap: 16px;
    justify-content: center;
    flex-wrap: wrap;
    margin: 0 auto 10px;
}

.vkev-promo__btn {
    display: inline-flex;
    align-items: center;
    min-height: 46px;
    padding: 0 22px;
    font: inherit;
    font-size: 15px;
    font-weight: 600;
    border-radius: 10px;
    border: 1px solid transparent;
    cursor: pointer;
    transition: transform 0.2s ease, filter 0.2s ease;

    &:disabled {
        opacity: 0.6;
        cursor: progress;
    }

    &:not(:disabled):hover {
        transform: translateY(-1px);
        filter: brightness(1.08);
    }

    &:focus-visible { outline: 2px solid var(--vx-mint); outline-offset: 3px; }

    &--primary {
        background: var(--vx-sand);
        color: var(--vx-ink);
    }

    &--secondary {
        background: transparent;
        color: var(--vx-mint);
        border-color: var(--vx-mint-40);
    }

    @media (prefers-reduced-motion: reduce) {
        transition: none;

        &:not(:disabled):hover { transform: none; }
    }
}

.vkev-promo__cli-cmd {
    display: inline-flex;
    align-items: center;
    gap: 10px;
    min-height: 46px;
    padding: 0 18px;
    font-family: mk.$mono;
    font-size: 13px;
    background: var(--vx-ink-3);
    border: 1px solid mk.mint(20%);
    border-radius: 10px;
    color: var(--vx-bone);
    cursor: pointer;
    transition: border-color 0.2s ease;

    &:hover { border-color: var(--vx-mint-40); }
    &:focus-visible { outline: 2px solid var(--vx-mint); outline-offset: 3px; }

    code {
        background: none;
        color: var(--vx-bone);
        padding: 0;
    }
}

.vkev-promo__cli-prompt {
    color: var(--vx-mint);
}

.vkev-promo__cli-copy {
    color: mk.$on-dark-faint;
}

.vkev-promo__error {
    text-align: center;
    color: var(--vx-coral);
    font-size: 14px;
    margin: 6px 0 0;
}

.vkev-promo__footnote {
    text-align: center;
    font-size: 14px;
    color: mk.$on-dark-faint;
    margin: 18px 0 0;

    a {
        color: var(--vx-mint);
        text-decoration: none;

        &:hover { color: var(--vx-cream); }
    }
}
</style>
