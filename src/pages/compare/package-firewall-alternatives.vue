<script setup lang="ts">
// Hub page: /compare/package-firewall-alternatives. Mirrors the SSR hub in
// src/ssr/pages.ts (compareHubBody) from the same firewall-comparisons data.
import SeoPageLayout from '@/components/SeoPageLayout.vue'
import FirewallCompareSection from '@/components/firewall/FirewallCompareSection.vue'
import MarketingShowcase, { type ShowcaseShot } from '@/components/marketing/marketing-showcase.vue'
import MkBand from '@/components/marketing/mk-band.vue'
import MkCta from '@/components/marketing/mk-cta.vue'
import MkHero from '@/components/marketing/mk-hero.vue'
import { FIREWALL_COMPETITOR_KEYWORDS } from '@shared/firewall-competitors'
import { COMPETITOR_CLAIMS_CHECKED, FIREWALL_COMPARISONS, FIREWALL_COMPARE_FEATURES, FIREWALL_ALTERNATIVES_HUB, comparisonSources, type Verdict } from '@shared/firewall-comparisons'

const comparisons = FIREWALL_COMPARISONS
const features = FIREWALL_COMPARE_FEATURES
const keywords = `${FIREWALL_ALTERNATIVES_HUB.keywords}, ${FIREWALL_COMPETITOR_KEYWORDS}`

const consoleShots: ShowcaseShot[] = [
    { name: `package-firewall-policy-spot-v2`, width: 2400, height: 1688, alt: `The Rules page of the Package Firewall console. A threat signals list has a switch for malware, vulnerabilities on the CISA KEV list, ready-made exploits, active attacks, public proof of concept, known threat actors and packages no longer maintained, each with the HTTP status it returns and how many requests it blocked in 30 days. Score thresholds for CVSS, EPSS and CESS sit below it.` },
]

// A verdict is a word and a glyph, never colour alone.
const VERDICT_WORD: Record<Verdict, string> = { yes: `Yes`, partial: `Partial`, no: `No` }
const VERDICT_ICON: Record<Verdict, string> = { yes: `mdi-check`, partial: `mdi-circle-half-full`, no: `mdi-close` }

const checkedOn = new Date(`${COMPETITOR_CLAIMS_CHECKED}T00:00:00Z`).toLocaleDateString(`en-GB`, { day: `numeric`, month: `long`, year: `numeric`, timeZone: `UTC` })

const verdictOf = (cells: Record<string, { v: Verdict }>, key: string): Verdict => cells[key]?.v ?? `no`
</script>

<template>
    <SeoPageLayout
        :title="FIREWALL_ALTERNATIVES_HUB.title"
        :description="FIREWALL_ALTERNATIVES_HUB.metaDescription"
        :keywords="keywords"
    >
        <div class="hub">
            <MkHero
                eyebrow="Compare · Package Firewall"
                lede="How the Vulnesis Package Firewall stacks up against Aikido SafeChain, Socket, JFrog Artifactory and DevGuard, across malware corpus, registry coverage, end-of-life and exploit-intelligence policy, and Safe Harbour autofix."
            >
                <template #title>
                    Package Firewall alternatives, compared
                </template>
                <template #actions>
                    <RouterLink
                        to="/resolve/register"
                        class="mk-hero-btn mk-hero-btn--sand"
                    >
                        Get a free API key
                    </RouterLink>
                </template>
            </MkHero>

            <FirewallCompareSection />

            <MkBand
                id="matrix"
                flush
            >
                <span class="mk-ey">Side by side</span>
                <h2 class="mk-h2">
                    Side-by-side at a glance
                </h2>
                <div class="hub-table-wrap">
                    <table class="hub-table">
                        <thead>
                            <tr>
                                <th scope="col">
                                    Capability
                                </th>
                                <th
                                    scope="col"
                                    class="hub-table__ours"
                                >
                                    Vulnesis
                                </th>
                                <th
                                    v-for="c in comparisons"
                                    :key="c.slug"
                                    scope="col"
                                >
                                    {{ c.name }}
                                </th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr
                                v-for="f in features"
                                :key="f.key"
                            >
                                <th
                                    scope="row"
                                    class="hub-table__label"
                                >
                                    {{ f.label }}
                                </th>
                                <td class="hub-table__ours">
                                    <span :class="`hub-v hub-v--${f.vulnetix.v}`">
                                        <VIcon
                                            :icon="VERDICT_ICON[f.vulnetix.v]"
                                            size="16"
                                            aria-hidden="true"
                                        />{{ VERDICT_WORD[f.vulnetix.v] }}
                                    </span>
                                </td>
                                <td
                                    v-for="c in comparisons"
                                    :key="c.slug"
                                >
                                    <span :class="`hub-v hub-v--${verdictOf(c.cells, f.key)}`">
                                        <VIcon
                                            :icon="VERDICT_ICON[verdictOf(c.cells, f.key)]"
                                            size="16"
                                            aria-hidden="true"
                                        />{{ VERDICT_WORD[verdictOf(c.cells, f.key)] }}
                                    </span>
                                </td>
                            </tr>
                        </tbody>
                    </table>
                </div>
                <p
                    v-for="c in comparisons"
                    :key="`src-${c.slug}`"
                    class="hub-sources"
                >
                    Sources for {{ c.name }}, checked {{ checkedOn }}:
                    <template
                        v-for="(src, i) in comparisonSources(c)"
                        :key="src.url"
                    >
                        <a
                            :href="src.url"
                            target="_blank"
                            rel="noopener noreferrer"
                        >{{ src.title }}</a><template v-if="i < comparisonSources(c).length - 1">, </template>
                    </template>.
                </p>
            </MkBand>

            <!-- The one ink band: the product itself -->
            <MarketingShowcase
                :shots="consoleShots"
                tone="ink"
            />

            <MkBand id="full-comparisons">
                <span class="mk-ey">One page per alternative</span>
                <h2 class="mk-h2">
                    Full comparisons
                </h2>
                <div class="mk-g4 hub-grid">
                    <div
                        v-for="c in comparisons"
                        :key="c.slug"
                        class="mk-card hub-card"
                    >
                        <h3 class="mk-card__title hub-card__name">
                            {{ c.name }}
                        </h3>
                        <p class="mk-card__desc">
                            {{ c.heroSub }}
                        </p>
                        <RouterLink
                            :to="`/compare/package-firewall-vs-${c.slug}`"
                            class="mk-lk hub-card__link"
                        >
                            Vulnesis vs {{ c.name }} →
                        </RouterLink>
                    </div>
                </div>
            </MkBand>

            <MkCta
                eyebrow="Compare · Package Firewall"
                location="compare_hub_footer"
                secondary-text="Get a free API key"
                secondary-to="/resolve/register"
            >
                <template #title>
                    Read how the <em>Package Firewall</em> works
                </template>
            </MkCta>
        </div>
    </SeoPageLayout>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;

.hub {
    @include mk.root;
    @include mk.type;
    @include mk.card;
    @include mk.layout;
}

.hub-sources {
    margin: 12px 0 0;
    font-size: 13px;
    line-height: 1.6;
    color: var(--vx-fg-muted);
}

.hub-table-wrap {
    margin-top: 40px;
    overflow-x: auto;
    border-radius: 14px;
    border: 1px solid mk.$hair-soft;
    background: var(--vx-white);
}

.hub-table {
    width: 100%;
    min-width: 860px;
    border-collapse: collapse;
    font-size: 14px;

    th,
    td {
        text-align: left;
        padding: 12px 16px;
        border-bottom: 1px solid mk.$hair-soft;
        vertical-align: top;
    }

    thead th {
        font-family: mk.$mono;
        font-size: 12px;
        font-weight: 400;
        letter-spacing: 0.12em;
        text-transform: uppercase;
        color: var(--vx-fg-muted);
        background: var(--vx-ink-05);
    }

    tbody tr:last-child th,
    tbody tr:last-child td { border-bottom: 0; }
}

.hub-table__label {
    font-weight: 600;
    color: var(--vx-ink);
}

.hub-table__ours { background: mk.mint(8%); }

.hub-v {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-weight: 600;
    color: var(--vx-ink);
    white-space: nowrap;

    .v-icon { flex-shrink: 0; }
}

.hub-v--yes .v-icon { color: var(--vx-mint-strong); }
.hub-v--partial .v-icon { color: var(--vx-sand-amber); }
.hub-v--no .v-icon { color: var(--vx-coral); }

.hub-grid { margin-top: 40px; }

.hub-card {
    display: flex;
    flex-direction: column;
}

.hub-card__name { margin-top: 0; }

.hub-card__link {
    margin-top: auto;
    padding-top: 16px;
    font-size: 14px;
}
</style>
