<script setup lang="ts">
/**
 * /compare/sca: Vulnesis beside Snyk, Sonatype, Mend, Black Duck, Endor Labs and
 * Socket. The facts, their sources and the date are in @shared/sca-comparison.
 */
import SeoPageLayout from '@/components/SeoPageLayout.vue'
import MkBand from '@/components/marketing/mk-band.vue'
import MkCta from '@/components/marketing/mk-cta.vue'
import MkHero from '@/components/marketing/mk-hero.vue'
import { SCA_COMPARISON_CHECKED, SCA_OWN_FACTS, SCA_PRODUCTS } from '@shared/sca-comparison'
import { useGA4 } from '@shared/ga4-client'
import { onMounted } from 'vue'
import { DOCS } from '@/shared/docs-links'

const ga4 = useGA4()

const checkedOn = new Date(`${SCA_COMPARISON_CHECKED}T00:00:00Z`)
    .toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })

onMounted(() => ga4.trackPageView('/compare/sca'))
</script>

<template>
    <SeoPageLayout
        title="Vulnesis vs Snyk, Sonatype, Mend, Black Duck, Endor Labs and Socket"
        description="Six software composition analysis (SCA) products beside Vulnesis: free plans, languages, reachability, SBOM and licences. Every fact links to the vendor's own page, and each section says when the other product fits better."
        keywords="SCA comparison, software composition analysis tools, Snyk alternative, Sonatype alternative, Mend alternative, Black Duck alternative, Endor Labs alternative, Socket alternative, open source SCA"
    >
        <div class="scac">
            <MkHero
                eyebrow="Software composition analysis"
                :meta="`Sources read on ${checkedOn}`"
            >
                <template #title>
                    Vulnesis and six other SCA products
                </template>
                <template #lede>
                    <p class="mk-hero__lede">
                        We make one of these products, so read this as a vendor's page. Every statement about another
                        product links to that vendor's own page and has a date. If something is wrong or old, write to
                        <a href="mailto:support@vulnes.is">support@vulnes.is</a> and we correct it.
                    </p>
                    <nav
                        class="scac__jump"
                        aria-label="Products on this page"
                    >
                        <a
                            v-for="p in SCA_PRODUCTS"
                            :key="p.id"
                            :href="`#${p.id}`"
                        >{{ p.name }}</a>
                    </nav>
                </template>
            </MkHero>

            <MkBand id="vulnesis">
                <h2 class="mk-h2">
                    Vulnesis, the same facts about us
                </h2>
                <table class="scac__own">
                    <tbody>
                        <tr
                            v-for="f in SCA_OWN_FACTS"
                            :key="f.label"
                        >
                            <th scope="row">
                                {{ f.label }}
                            </th>
                            <td>{{ f.value }}</td>
                        </tr>
                    </tbody>
                </table>
            </MkBand>

            <MkBand
                v-for="(p, i) in SCA_PRODUCTS"
                :id="p.id"
                :key="p.id"
                :tone="i % 2 === 0 ? 'sand' : undefined"
            >
                <h2 class="mk-h2">
                    Vulnesis or {{ p.name }}
                </h2>
                <ul class="scac__facts">
                    <li
                        v-for="f in p.facts"
                        :key="f.text"
                    >
                        {{ f.text }}
                        <span class="scac__src">
                            <a
                                v-for="s in f.sources"
                                :key="s.url"
                                :href="s.url"
                                target="_blank"
                                rel="noopener noreferrer nofollow"
                                :aria-label="`${p.name}: ${s.label}`"
                            >{{ s.label }}</a>
                        </span>
                    </li>
                </ul>
                <div class="mk-g2">
                    <div class="mk-card">
                        <h3 class="mk-card__title">
                            Choose {{ p.name }} when
                        </h3>
                        <p class="mk-card__desc">
                            {{ p.chooseThem }}
                        </p>
                    </div>
                    <div class="mk-card">
                        <h3 class="mk-card__title">
                            Choose Vulnesis when
                        </h3>
                        <p class="mk-card__desc">
                            {{ p.chooseUs }}
                        </p>
                    </div>
                </div>
            </MkBand>

            <MkBand id="method">
                <h2 class="mk-h2">
                    How we made this page
                </h2>
                <p class="mk-lede">
                    We read the pages linked above on {{ checkedOn }}. The "choose" lines are our judgement. Vendors
                    count languages and ecosystems in different ways, so the numbers do not rank the products.
                </p>
            </MkBand>

            <MkCta
                location="compare_sca_footer"
                secondary-text="Free on Community"
                secondary-to="/features/community"
                :docs-href="DOCS.sca"
                docs-label="SCA documentation"
                docs-track="docs_sca_footer"
            >
                <template #title>
                    See it on <em>your own project</em>
                </template>
            </MkCta>
        </div>
    </SeoPageLayout>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;

.scac {
    @include mk.root;
    @include mk.type;
    @include mk.card;
    @include mk.layout;
}

.scac__jump {
    display: flex;
    flex-wrap: wrap;
    gap: 8px 20px;
    margin: 24px 0 36px;
}

.scac .mk-card__desc { font-size: 16px; }

.scac__own {
    width: 100%;
    max-width: 900px;
    margin-top: 32px;
    border-collapse: collapse;

    th,
    td {
        padding: 14px 16px 14px 0;
        border-bottom: 1px solid mk.$hair-soft;
        text-align: left;
        vertical-align: top;
        line-height: 1.5;
    }

    th { width: 34%; font-weight: 600; }
}

.scac__facts {
    max-width: 820px;
    margin: 24px 0 32px;
    padding-left: 20px;
    line-height: 1.6;

    li + li { margin-top: 10px; }
}

.scac__src {
    white-space: nowrap;

    a {
        margin-left: 8px;
        font-size: 14px;
        text-decoration: underline;
        text-underline-offset: 3px;
    }
}
</style>
