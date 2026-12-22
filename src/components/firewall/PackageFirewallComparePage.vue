<script setup lang="ts">
// Human-facing /compare/package-firewall-vs-<slug> page. Driven by the same
// src/shared/firewall-comparisons.ts data as the SSR render in src/ssr/pages.ts
// (renderCompareBody), the two must match to avoid cloaking.
import SeoPageLayout from '@/components/SeoPageLayout.vue'
import FirewallCompareSection from '@/components/firewall/FirewallCompareSection.vue'
import MkBand from '@/components/marketing/mk-band.vue'
import MkCta from '@/components/marketing/mk-cta.vue'
import MkFaq from '@/components/marketing/mk-faq.vue'
import MkHero from '@/components/marketing/mk-hero.vue'
import { FIREWALL_COMPETITOR_KEYWORDS } from '@shared/firewall-competitors'
import { COMPETITOR_CLAIMS_CHECKED, FIREWALL_COMPARE_FEATURES, comparisonSources, getComparisonBySlug, type CompareCell, type Verdict } from '@shared/firewall-comparisons'
import { computed } from 'vue'
import MarketingShowcase, { type ShowcaseShot } from '@/components/marketing/marketing-showcase.vue'

const props = defineProps<{ slug: string }>()

const consoleShots: ShowcaseShot[] = [
    { name: 'package-firewall-policy-spot-v2', width: 2400, height: 1688, alt: 'The Rules page of the Package Firewall console. A threat signals list has a switch for malware, vulnerabilities on the CISA KEV list, ready-made exploits, active attacks, public proof of concept, known threat actors and packages no longer maintained, each with the HTTP status it returns and how many requests it blocked in 30 days. Score thresholds for CVSS, EPSS and CESS sit below it.' },
]

const comparison = computed(() => getComparisonBySlug(props.slug))
const features = FIREWALL_COMPARE_FEATURES
const keywords = computed(() =>
    comparison.value ? `${comparison.value.brandedKeywords}, ${FIREWALL_COMPETITOR_KEYWORDS}` : FIREWALL_COMPETITOR_KEYWORDS,
)

// A verdict is a word and a glyph, never colour alone.
const VERDICT_WORD: Record<Verdict, string> = { yes: `Yes`, partial: `Partial`, no: `No` }
const VERDICT_ICON: Record<Verdict, string> = { yes: `mdi-check`, partial: `mdi-circle-half-full`, no: `mdi-close` }

const theirCell = (key: string): CompareCell => comparison.value?.cells[key] ?? { v: `no` }

// Every competitor verdict names the vendor page it rests on and when it was checked.
const sources = computed(() => (comparison.value ? comparisonSources(comparison.value) : []))
const checkedOn = new Date(`${COMPETITOR_CLAIMS_CHECKED}T00:00:00Z`).toLocaleDateString(`en-GB`, { day: `numeric`, month: `long`, year: `numeric`, timeZone: `UTC` })
</script>

<template>
    <SeoPageLayout
        v-if="comparison"
        :title="comparison.title"
        :description="comparison.metaDescription"
        :keywords="keywords"
    >
        <div class="cmp">
            <MkHero
                eyebrow="Compare · Package Firewall"
                :lede="comparison.heroSub"
            >
                <template #title>
                    Vulnesis Package Firewall <em>vs</em> {{ comparison.name }}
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

            <!-- Feature matrix -->
            <MkBand id="matrix">
                <span class="mk-ey">Side by side</span>
                <h2 class="mk-h2">
                    Feature comparison
                </h2>
                <div class="cmp-table-wrap">
                    <table class="cmp-table">
                        <thead>
                            <tr>
                                <th scope="col">
                                    Capability
                                </th>
                                <th
                                    scope="col"
                                    class="cmp-table__ours"
                                >
                                    Vulnesis Package Firewall
                                </th>
                                <th scope="col">
                                    {{ comparison.name }}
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
                                    class="cmp-table__label"
                                >
                                    {{ f.label }}
                                </th>
                                <td class="cmp-table__ours">
                                    <span :class="`cmp-v cmp-v--${f.vulnetix.v}`">
                                        <VIcon
                                            :icon="VERDICT_ICON[f.vulnetix.v]"
                                            size="16"
                                            aria-hidden="true"
                                        />{{ VERDICT_WORD[f.vulnetix.v] }}
                                    </span>
                                    <span
                                        v-if="f.vulnetix.note"
                                        class="cmp-note"
                                    >{{ f.vulnetix.note }}</span>
                                </td>
                                <td>
                                    <span :class="`cmp-v cmp-v--${theirCell(f.key).v}`">
                                        <VIcon
                                            :icon="VERDICT_ICON[theirCell(f.key).v]"
                                            size="16"
                                            aria-hidden="true"
                                        />{{ VERDICT_WORD[theirCell(f.key).v] }}
                                    </span>
                                    <span
                                        v-if="theirCell(f.key).note"
                                        class="cmp-note"
                                    >{{ theirCell(f.key).note }}</span>
                                </td>
                            </tr>
                        </tbody>
                    </table>
                </div>
                <p
                    v-if="sources.length"
                    class="cmp-sources"
                >
                    Sources for the {{ comparison.name }} column, checked {{ checkedOn }}:
                    <template
                        v-for="(src, i) in sources"
                        :key="src.url"
                    >
                        <a
                            :href="src.url"
                            target="_blank"
                            rel="noopener noreferrer"
                        >{{ src.title }}</a><template v-if="i < sources.length - 1">, </template>
                    </template>.
                </p>
            </MkBand>

            <!-- Differentiators (shared section) -->
            <FirewallCompareSection />

            <!-- Product screenshot: the one ink band -->
            <MarketingShowcase
                :shots="consoleShots"
                tone="ink"
            />

            <!-- Their strengths / our edge -->
            <MkBand id="their-strengths">
                <span class="mk-ey">A fair comparison</span>
                <h2 class="mk-h2">
                    What {{ comparison.vendor }} does well
                </h2>
                <p class="mk-lede">
                    A fair comparison names the other tool's strengths. {{ comparison.name }} is a capable product:
                </p>
                <ul class="cmp-fair__list">
                    <li
                        v-for="s in comparison.theirStrengths"
                        :key="s"
                    >
                        {{ s }}
                    </li>
                </ul>
                <div class="mk-card cmp-fair__edge">
                    <span class="mk-card__ey">Where the Vulnesis Package Firewall pulls ahead</span>
                    <p class="mk-body">
                        {{ comparison.vulnetixEdge }}
                    </p>
                </div>
            </MkBand>

            <MkFaq
                :items="comparison.faq"
                eyebrow="FAQ"
                :title="`Vulnesis vs ${comparison.name}: frequently asked questions`"
            />

            <MkCta
                eyebrow="Package firewall alternatives"
                location="compare_footer"
                secondary-text="Get a free API key"
                secondary-to="/resolve/register"
            >
                <template #title>
                    Read how the <em>Package Firewall</em> works
                </template>
                <p class="cmp-cta__links">
                    See every alternative side by side on the
                    <RouterLink to="/compare/package-firewall-alternatives">
                        package firewall alternatives
                    </RouterLink>
                    page, or read <RouterLink to="/features/package-firewall">
                        how the Package Firewall works
                    </RouterLink>.
                </p>
            </MkCta>
        </div>
    </SeoPageLayout>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;

.cmp {
    @include mk.root;
    @include mk.type;
    @include mk.card;
}

.cmp-table-wrap {
    margin-top: 40px;
    overflow-x: auto;
    border-radius: 14px;
    border: 1px solid mk.$hair-soft;
    background: var(--vx-white);
}

.cmp-table {
    width: 100%;
    min-width: 640px;
    border-collapse: collapse;
    font-size: 15px;

    th,
    td {
        text-align: left;
        padding: 14px 18px;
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

.cmp-table__label {
    font-weight: 600;
    color: var(--vx-ink);
}

.cmp-table__ours { background: mk.mint(8%); }

.cmp-v {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-weight: 600;
    color: var(--vx-ink);

    .v-icon { flex-shrink: 0; }
}

.cmp-v--yes .v-icon { color: var(--vx-mint-strong); }
.cmp-v--partial .v-icon { color: var(--vx-sand-amber); }
.cmp-v--no .v-icon { color: var(--vx-coral); }

.cmp-sources {
    margin: 16px 0 0;
    font-size: 13px;
    line-height: 1.6;
    color: var(--vx-fg-muted);
}

.cmp-note {
    display: block;
    margin-top: 4px;
    font-size: 13px;
    line-height: 1.5;
    color: var(--vx-fg-muted);
}

.cmp-fair__list {
    max-width: 64ch;
    margin: 20px 0 0;
    padding-left: 20px;
    font-size: 16px;
    line-height: 1.7;
    color: var(--vx-fg-muted);
}

.cmp-fair__edge {
    max-width: 780px;
    margin-top: 32px;

    .mk-body { margin-top: 8px; color: var(--vx-ink); }
}

.cmp-cta__links {
    max-width: 640px;
    margin: 18px auto 0;
    font-size: 17px;
    line-height: 1.65;
    color: mk.$on-dark-body;

    a {
        color: var(--vx-mint);
        text-decoration: underline;
        text-underline-offset: 3px;

        &:hover { color: var(--vx-cream); }
    }
}
</style>
