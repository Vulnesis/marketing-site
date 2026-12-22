<script setup lang="ts">
// /features/guardian: Guardian, the Vulnesis SIEM, sold on what Vulnesis already knows about
// the estate. Every list, rule and sentence comes from @shared/guardian-marketing, which the
// crawler copy in src/ssr/pages.ts renders from too, so people and crawlers read the same
// page. The diagrams are components in src/components/guardian-marketing/ (the directory is
// not called `logs`: .gitignore drops `**/logs`; src/components/guardian/ is the console).
// This file lazy-loads gd-destination-marks.vue via defineAsyncComponent: it carries the
// generated brand marks (about 100 KB of SVG paths) and sits three bands below the fold, so
// it stays out of the route chunk. Docs: .repo/guardian-marketing.md and .repo/guardian.md.
import GdHeroLine from '@/components/guardian-marketing/gd-hero-line.vue'
import GdInvestigationLoop from '@/components/guardian-marketing/gd-investigation-loop.vue'
import GetDemoButton from '@/components/marketing/GetDemoButton.vue'
import MkCta from '@/components/marketing/mk-cta.vue'
import { useMarketingHead } from '@/components/marketing/use-marketing-head'
import SeoPageLayout from '@/components/SeoPageLayout.vue'
import { useGA4 } from '@shared/ga4-client'
import {
    GD_ALERTS_LEDE,
    GD_AWS,
    GD_BREADCRUMB,
    GD_BUY_LINK,
    GD_CAP_LINE,
    GD_CHAIN,
    GD_CLOUDFLARE,
    GD_COMPARISON,
    GD_CTA,
    GD_DESCRIPTION,
    GD_ENTERPRISE_LINE,
    GD_FAQ,
    GD_HERO,
    GD_KEYWORDS,
    GD_OG_IMAGE,
    GD_ORIGIN,
    GD_PACKS,
    GD_PATH,
    GD_PRODUCERS,
    GD_PRODUCERS_CLOSE,
    GD_ROW_NOTE,
    GD_RULE_CADENCE,
    GD_RULE_SOURCES,
    GD_SEARCH,
    GD_SEARCH_CAPTION,
    GD_SEARCH_SAMPLE,
    GD_SECTIONS,
    GD_SENDS_NOTE,
    GD_SUBHEADS,
    GD_TABLES,
    GD_TEMPLATES,
    GD_TEMPLATE_GROUPS,
    GD_TITLE,
    GD_TRIGGER_DESTINATIONS,
    GD_TRIGGER_LEVERS,
    GD_TRUST,
    GD_TRUST_POINTERS,
    guardianGraph,
    templatesIn,
    xref,
    xrefsIn,
} from '@shared/guardian-marketing'
import { defineAsyncComponent, onBeforeUnmount, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { DOCS } from '@/shared/docs-links'

const GdDestinationMarks = defineAsyncComponent(() => import('@/components/guardian-marketing/gd-destination-marks.vue'))

const LD_ID = `guardian-ld`

const ga4 = useGA4()
const router = useRouter()

useMarketingHead({ title: GD_TITLE, description: GD_DESCRIPTION, path: GD_PATH, origin: GD_ORIGIN, image: GD_OG_IMAGE })

const S = GD_SECTIONS
const faqColumns = [GD_FAQ.slice(0, Math.ceil(GD_FAQ.length / 2)), GD_FAQ.slice(Math.ceil(GD_FAQ.length / 2))]

const trackCrossLink = (target: string): void => {
    ga4.trackInteraction(`cross_link_click`, `navigation`, target)
}

// The closing headline with its last phrase in the CTA's mint italic; the words stay GD_CTA.h2.
const CTA_EM = `already holds for you`

const ctaTitle = GD_CTA.h2.endsWith(CTA_EM)
    ? { lead: GD_CTA.h2.slice(0, -CTA_EM.length), em: CTA_EM }
    : { lead: GD_CTA.h2, em: `` }

const requestDemo = (): void => {
    router.push(`/request-a-demo`)
    ga4.trackInteraction(`demo_page_navigated`, `engagement`, `guardian_cta`)
}

const onInteract = (name: string, detail: string): void => {
    ga4.trackEvent(`feature_interaction`, {
        feature_name: `guardian_${name}`,
        detail,
        page_location: window.location.href,
        page_title: document.title,
    })
}

const onFaqToggle = (q: string, e: Event): void => {
    if ((e.target as HTMLDetailsElement).open) onInteract(`faq`, q)
}

onMounted(() => {
    ga4.trackPageView(GD_PATH)

    document.getElementById(LD_ID)?.remove()

    const script = document.createElement(`script`)

    script.id = LD_ID
    script.type = `application/ld+json`
    script.textContent = JSON.stringify(guardianGraph())
    document.head.appendChild(script)
})

onBeforeUnmount(() => {
    document.getElementById(LD_ID)?.remove()
})
</script>

<template>
    <SeoPageLayout
        :title="GD_TITLE"
        :description="GD_DESCRIPTION"
        :keywords="GD_KEYWORDS"
    >
        <div
            class="gd"
            itemscope
            itemtype="https://schema.org/WebPage"
        >
            <!-- Hero -->
            <header
                class="fr-hero"
                data-band="hero"
            >
                <div class="fr-wrap">
                    <nav
                        class="gd__crumbs"
                        aria-label="Breadcrumb"
                    >
                        <ol
                            itemscope
                            itemtype="https://schema.org/BreadcrumbList"
                        >
                            <li
                                v-for="(b, i) in GD_BREADCRUMB"
                                :key="b.to"
                                itemprop="itemListElement"
                                itemscope
                                itemtype="https://schema.org/ListItem"
                            >
                                <RouterLink
                                    v-if="i < GD_BREADCRUMB.length - 1"
                                    :to="b.to"
                                    itemprop="item"
                                    @click="trackCrossLink(b.to)"
                                >
                                    <span itemprop="name">{{ b.name }}</span>
                                </RouterLink>
                                <span
                                    v-else
                                    itemprop="name"
                                    aria-current="page"
                                >{{ b.name }}</span>
                                <meta
                                    itemprop="position"
                                    :content="String(i + 1)"
                                >
                            </li>
                        </ol>
                    </nav>
                    <div class="fr-split gd__hero">
                        <div class="gd__hero-copy">
                            <p class="fr-ey fr-ey--mint">
                                {{ GD_HERO.eyebrow }}
                            </p>
                            <h1
                                class="fr-h1"
                                itemprop="headline"
                            >
                                {{ GD_HERO.h1 }}
                            </h1>
                            <p
                                class="fr-lede fr-mutd"
                                itemprop="description"
                            >
                                {{ GD_HERO.lede }}
                            </p>
                            <div class="fr-hero__actions">
                                <RouterLink
                                    :to="GD_BUY_LINK.to"
                                    class="gd__btn"
                                    @click="trackCrossLink(GD_BUY_LINK.to)"
                                >
                                    {{ GD_BUY_LINK.text }}
                                    <svg
                                        class="gd__btn-arrow"
                                        viewBox="0 0 20 20"
                                        width="18"
                                        height="18"
                                        aria-hidden="true"
                                        focusable="false"
                                    >
                                        <path d="M4 10 H15 M10.5 5.5 L15 10 L10.5 14.5" />
                                    </svg>
                                </RouterLink>
                                <GetDemoButton location="guardian_hero" />
                                <a
                                    :href="DOCS.siem"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    @click="trackCrossLink('docs_guardian')"
                                >Guardian SIEM docs</a>
                            </div>
                            <p class="gd__hero-req fr-mutd">
                                {{ GD_HERO.requires }}
                            </p>
                        </div>
                        <div class="gd__hero-visual">
                            <GdHeroLine @interact="onInteract" />
                        </div>
                    </div>
                </div>
            </header>

            <!-- Already in your tables -->
            <section
                :id="S.already.id"
                class="gd__sec mk-section mk-section--sand"
                data-band="sand"
            >
                <div class="fr-wrap">
                    <p class="fr-ey fr-ey--teal">
                        {{ S.already.eyebrow }}
                    </p>
                    <h2 class="fr-h2">
                        {{ S.already.h2 }}
                    </h2>
                    <p class="gd__lede">
                        {{ S.already.lede }}
                    </p>
                    <ul class="gd-producers">
                        <li
                            v-for="p in GD_PRODUCERS"
                            :key="p.id"
                            class="fr-card gd-producer"
                        >
                            <h3 class="gd__h3-sm">
                                {{ p.product }}
                            </h3>
                            <p class="gd-producer__tables">
                                <code
                                    v-for="t in p.tables"
                                    :key="t"
                                >{{ t }}</code>
                            </p>
                            <p class="fr-mut">
                                {{ p.body }}
                            </p>
                            <p class="gd__block-links">
                                <RouterLink
                                    :to="p.link.to"
                                    @click="trackCrossLink(p.link.to)"
                                >
                                    {{ p.link.text }}
                                </RouterLink>
                            </p>
                        </li>
                    </ul>
                    <p class="gd__more">
                        {{ GD_PRODUCERS_CLOSE }}
                    </p>
                    <ul class="gd-xref">
                        <li
                            v-for="x in xrefsIn('already')"
                            :key="x.id"
                        >
                            <RouterLink
                                :to="x.to"
                                @click="trackCrossLink(x.to)"
                            >
                                {{ x.text }}
                            </RouterLink>
                            <p>{{ x.line }}</p>
                        </li>
                    </ul>
                </div>
            </section>

            <!-- Your own logs -->
            <section
                :id="S.sources.id"
                class="gd__sec mk-section"
                data-band="cream"
            >
                <div class="fr-wrap">
                    <p class="fr-ey fr-ey--teal">
                        {{ S.sources.eyebrow }}
                    </p>
                    <h2 class="fr-h2">
                        {{ S.sources.h2 }}
                    </h2>
                    <p class="gd__lede">
                        {{ S.sources.lede }} <RouterLink
                            :to="GD_BUY_LINK.to"
                            @click="trackCrossLink(GD_BUY_LINK.to)"
                        >
                            {{ GD_BUY_LINK.text }}
                        </RouterLink>
                    </p>
                    <div class="fr-split fr-split--top gd-sources">
                        <div>
                            <h3 class="gd__h3-lg gd__h3-lg--dark">
                                {{ GD_SUBHEADS.aws }}
                            </h3>
                            <ul class="gd-parts">
                                <li
                                    v-for="p in GD_AWS"
                                    :key="p.title"
                                >
                                    <h4 class="gd__h4">
                                        {{ p.title }}
                                    </h4>
                                    <p class="fr-mut">
                                        {{ p.body }}
                                    </p>
                                </li>
                            </ul>
                        </div>
                        <div>
                            <h3 class="gd__h3-lg gd__h3-lg--dark">
                                {{ GD_SUBHEADS.cloudflare }}
                            </h3>
                            <ul class="gd-parts">
                                <li
                                    v-for="p in GD_CLOUDFLARE"
                                    :key="p.title"
                                >
                                    <h4 class="gd__h4">
                                        {{ p.title }}
                                    </h4>
                                    <p class="fr-mut">
                                        {{ p.body }}
                                    </p>
                                </li>
                            </ul>
                        </div>
                    </div>
                    <h3 class="gd__h3-lg gd__h3-lg--dark">
                        {{ GD_SUBHEADS.tables }}
                    </h3>
                    <ul class="gd-tables">
                        <li
                            v-for="t in GD_TABLES"
                            :key="t.name"
                            class="fr-card gd-table"
                        >
                            <code>{{ t.name }}</code>
                            <span>{{ t.holds }}</span>
                        </li>
                    </ul>
                    <p class="gd__more">
                        {{ GD_ROW_NOTE }}
                    </p>
                    <ul class="gd-xref">
                        <li>
                            <RouterLink
                                :to="xref('compute').to"
                                @click="trackCrossLink(xref('compute').to)"
                            >
                                {{ xref('compute').text }}
                            </RouterLink>
                            <p>{{ xref('compute').line }}</p>
                        </li>
                    </ul>
                </div>
            </section>

            <!-- Search and rules -->
            <section
                :id="S.detect.id"
                class="gd__sec mk-section mk-section--ink"
                data-band="ink"
            >
                <div class="fr-wrap">
                    <p class="fr-ey fr-ey--mint">
                        {{ S.detect.eyebrow }}
                    </p>
                    <h2 class="fr-h2 fr-h2--light">
                        {{ S.detect.h2 }}
                    </h2>
                    <p class="gd__lede gd__lede--light">
                        {{ S.detect.lede }}
                    </p>
                    <div class="fr-split fr-split--top gd-detect">
                        <figure class="gd-code">
                            <pre
                                class="gd-code__pre"
                                tabindex="0"
                                aria-label="Example search"
                            ><code
                                v-for="line in GD_SEARCH_SAMPLE"
                                :key="line"
                                class="gd-code__line"
                            >{{ line }}</code></pre>
                            <figcaption class="gd-code__caption">
                                {{ GD_SEARCH_CAPTION }}
                            </figcaption>
                        </figure>
                        <div>
                            <h3 class="gd__h3-sm gd__h3-sm--light">
                                {{ GD_SUBHEADS.search }}
                            </h3>
                            <ul class="gd-parts gd-parts--light">
                                <li
                                    v-for="p in GD_SEARCH"
                                    :key="p.title"
                                >
                                    <h4 class="gd__h4 gd__h4--light">
                                        {{ p.title }}
                                    </h4>
                                    <p class="fr-mutd">
                                        {{ p.body }}
                                    </p>
                                </li>
                            </ul>
                        </div>
                    </div>
                    <h3 class="gd__h3-lg">
                        {{ GD_SUBHEADS.ruleSources }}
                    </h3>
                    <ul class="fr-g5 gd__trust">
                        <li
                            v-for="p in GD_RULE_SOURCES"
                            :key="p.title"
                            class="gd__trust-item"
                        >
                            <h4 class="gd__h4 gd__h4--light">
                                {{ p.title }}
                            </h4>
                            <p class="fr-mutd">
                                {{ p.body }}
                            </p>
                        </li>
                    </ul>
                    <p class="gd__more gd__more--light">
                        {{ GD_RULE_CADENCE }}
                    </p>
                    <h3 class="gd__h3-lg">
                        {{ GD_SUBHEADS.alerts }}
                    </h3>
                    <p class="gd__lede gd__lede--light gd__alerts-lede">
                        {{ GD_ALERTS_LEDE }}
                    </p>
                    <GdDestinationMarks />
                    <p class="gd__more gd__more--light">
                        {{ GD_SENDS_NOTE }}
                    </p>
                    <ul class="gd-xref gd-xref--light">
                        <li
                            v-for="x in xrefsIn('detect')"
                            :key="x.id"
                        >
                            <RouterLink
                                :to="x.to"
                                @click="trackCrossLink(x.to)"
                            >
                                {{ x.text }}
                            </RouterLink>
                            <p>{{ x.line }}</p>
                        </li>
                    </ul>
                </div>
            </section>

            <!-- From alert to draft pull request -->
            <section
                :id="S.workflows.id"
                class="gd__sec mk-section"
                data-band="cream"
            >
                <div class="fr-wrap">
                    <p class="fr-ey fr-ey--teal">
                        {{ S.workflows.eyebrow }}
                    </p>
                    <h2 class="fr-h2">
                        {{ S.workflows.h2 }}
                    </h2>
                    <p class="gd__lede">
                        {{ S.workflows.lede }}
                    </p>
                    <div class="fr-split fr-split--top gd-workflows">
                        <div class="gd-workflows__copy">
                            <h3 class="gd__h3-sm">
                                {{ GD_SUBHEADS.levers }}
                            </h3>
                            <ul class="gd-levers">
                                <li
                                    v-for="l in GD_TRIGGER_LEVERS"
                                    :key="l.title"
                                >
                                    <strong>{{ l.title }}.</strong> {{ l.body }}
                                </li>
                            </ul>
                            <p class="gd__more">
                                {{ GD_TRIGGER_DESTINATIONS }}
                            </p>
                            <h3 class="gd__h3-sm gd-templates__head">
                                {{ GD_TEMPLATES.length }} templates
                            </h3>
                            <div
                                v-for="g in GD_TEMPLATE_GROUPS"
                                :key="g.id"
                                class="gd-templates__group"
                            >
                                <p class="gd-templates__label">
                                    {{ g.title }}
                                </p>
                                <ul class="gd-chips">
                                    <li
                                        v-for="t in templatesIn(g.id)"
                                        :key="t.id"
                                        class="gd-chip"
                                        :class="{ 'gd-chip--note': t.note }"
                                        :title="t.note"
                                    >
                                        {{ t.short }}
                                    </li>
                                </ul>
                                <p
                                    v-for="t in templatesIn(g.id).filter(x => x.note)"
                                    :key="t.id"
                                    class="gd-templates__note"
                                >
                                    <strong>{{ t.short }}.</strong> {{ t.note }}
                                </p>
                            </div>
                        </div>
                        <GdInvestigationLoop @interact="onInteract" />
                    </div>
                    <p class="gd__more">
                        {{ GD_CHAIN }}
                    </p>
                    <ul class="gd-xref">
                        <li
                            v-for="x in xrefsIn('workflows')"
                            :key="x.id"
                        >
                            <RouterLink
                                :to="x.to"
                                @click="trackCrossLink(x.to)"
                            >
                                {{ x.text }}
                            </RouterLink>
                            <p>{{ x.line }}</p>
                        </li>
                    </ul>
                </div>
            </section>

            <!-- What an agent can and cannot do -->
            <section
                :id="S.trust.id"
                class="gd__sec mk-section mk-section--ink"
                data-band="ink"
            >
                <div class="fr-wrap">
                    <p class="fr-ey fr-ey--mint">
                        {{ S.trust.eyebrow }}
                    </p>
                    <h2 class="fr-h2 fr-h2--light">
                        {{ S.trust.h2 }}
                    </h2>
                    <p class="gd__lede gd__lede--light">
                        {{ S.trust.lede }}
                    </p>
                    <ul class="fr-g4 gd__trust">
                        <li
                            v-for="t in GD_TRUST"
                            :key="t.title"
                            class="gd__trust-item"
                        >
                            <p
                                class="gd__glyph"
                                aria-hidden="true"
                            >
                                {{ t.glyph }}
                            </p>
                            <h3 class="gd__h3-sm gd__h3-sm--light">
                                {{ t.title }}
                            </h3>
                            <p class="fr-mutd">
                                {{ t.body }}
                            </p>
                        </li>
                    </ul>
                    <p class="gd__more gd__more--light">
                        {{ GD_TRUST_POINTERS.before }} <RouterLink
                            :to="GD_TRUST_POINTERS.factory.to"
                            @click="trackCrossLink(GD_TRUST_POINTERS.factory.to)"
                        >
                            {{ GD_TRUST_POINTERS.factory.text }}
                        </RouterLink>{{ GD_TRUST_POINTERS.after }}
                    </p>
                </div>
            </section>

            <!-- Packaging -->
            <section
                :id="S.packs.id"
                class="gd__sec mk-section"
                data-band="cream"
            >
                <div class="fr-wrap">
                    <p class="fr-ey fr-ey--teal">
                        {{ S.packs.eyebrow }}
                    </p>
                    <h2 class="fr-h2">
                        {{ S.packs.h2 }}
                    </h2>
                    <p class="gd__lede">
                        {{ S.packs.lede }}
                    </p>
                    <ul class="fr-g3 gd-packs">
                        <li
                            v-for="p in GD_PACKS"
                            :key="p.id"
                            class="fr-card gd-pack"
                        >
                            <h3 class="gd__h3-sm">
                                {{ p.name }}
                            </h3>
                            <p class="gd-pack__price">
                                {{ p.pricePerMonth }}
                            </p>
                            <p class="gd-pack__ingest">
                                {{ p.ingestPerDay }}
                            </p>
                            <ul class="gd-pack__limits">
                                <li>{{ p.queryBudgetPerDay }} query budget a day</li>
                                <li>{{ p.rules }} rules</li>
                                <li>{{ p.triggers }} triggers</li>
                                <li>{{ p.sends }} scheduled sends</li>
                            </ul>
                        </li>
                    </ul>
                    <p class="gd__more">
                        {{ GD_ENTERPRISE_LINE }} {{ GD_CAP_LINE }}
                    </p>
                    <p class="gd__more">
                        {{ GD_COMPARISON }}
                    </p>
                    <ul class="gd-xref">
                        <li
                            v-for="x in xrefsIn('packs')"
                            :key="x.id"
                        >
                            <RouterLink
                                :to="x.to"
                                @click="trackCrossLink(x.to)"
                            >
                                {{ x.text }}
                            </RouterLink>
                            <p>{{ x.line }}</p>
                        </li>
                    </ul>
                </div>
            </section>

            <!-- FAQ -->
            <section
                :id="S.faq.id"
                class="gd__sec mk-section mk-section--sand"
                data-band="sand"
            >
                <div class="fr-wrap">
                    <p class="fr-ey fr-ey--teal">
                        {{ S.faq.eyebrow }}
                    </p>
                    <h2 class="fr-h2">
                        {{ S.faq.h2 }}
                    </h2>
                    <div class="gd__faq">
                        <div
                            v-for="col in faqColumns"
                            :key="col[0].q"
                        >
                            <details
                                v-for="f in col"
                                :key="f.q"
                                :open="f.q === GD_FAQ[0].q"
                                @toggle="onFaqToggle(f.q, $event)"
                            >
                                <summary>{{ f.q }}</summary>
                                <p>{{ f.a }}</p>
                            </details>
                        </div>
                    </div>
                </div>
            </section>

            <!-- CTA -->
            <MkCta
                class="gd__cta"
                location="guardian_cta"
                :lede="GD_CTA.body"
                :docs-href="DOCS.siem"
                docs-label="Guardian SIEM documentation"
                docs-track="docs_guardian_footer"
            >
                <template #title>
                    {{ ctaTitle.lead }}<em>{{ ctaTitle.em }}</em>
                </template>
                <template #actions>
                    <button
                        type="button"
                        class="mk-cta__btn mk-cta__btn--sand get-demo"
                        @click="requestDemo"
                    >
                        Request a demo
                    </button>
                    <RouterLink
                        to="/pricing"
                        class="mk-cta__btn mk-cta__btn--ghost"
                        @click="trackCrossLink('/pricing')"
                    >
                        Pricing
                    </RouterLink>
                </template>
            </MkCta>
        </div>
    </SeoPageLayout>
</template>

<style scoped lang="scss">
@use "@styles/feature-redesign" as fr;
@use "@styles/marketing" as mk;

.gd {
    @include fr.root;
    @include fr.type;
    @include fr.hero;
    @include fr.layout;
    @include fr.parts;
    @include mk.section;
}

.gd__crumbs {
    margin-bottom: 28px;
    font-family: var(--font-mono);
    font-size: 12px;

    ol { display: flex; flex-wrap: wrap; gap: 6px; margin: 0; padding: 0; list-style: none; }
    li + li::before { content: '/'; margin-right: 6px; color: var(--vx-fg-on-dark-soft); }
    a { color: var(--vx-mint); }
    [aria-current='page'] { color: var(--vx-bone); }
}

.gd__hero { align-items: center; }
.gd__hero-copy { flex: 1 1 0; }
.gd__hero-req { margin: 18px 0 0; font-size: 15px; }
.gd__hero-visual { flex: 1 1 0; max-width: 680px; }

// The secondary hero action, the homepage's mint hero button with an arrow.
.gd .fr-hero__actions .gd__btn {
    display: inline-flex;
    align-items: center;
    gap: 10px;
    box-sizing: border-box;
    height: 62px;
    padding: 0 26px;
    border: 1.5px solid mk.mint(55%);
    border-radius: 6px;
    background: mk.mint(6%);
    color: var(--vx-mint);
    font-weight: 500;
    font-size: 20px;
    text-decoration: none;
    transition: background-color 0.2s ease, transform 0.2s ease;

    &:hover {
        background: mk.mint(14%);
        color: var(--vx-mint);
        text-decoration: none;
        transform: translateY(-1px);
    }

    &:focus-visible {
        outline: 2px solid var(--vx-mint);
        outline-offset: 3px;
    }

    @media (max-width: mk.$bp-sm) { height: 52px; padding: 0 20px; font-size: 17px; }
    @media (prefers-reduced-motion: reduce) { transition: none; &:hover { transform: none; } }
}

.gd__btn-arrow {
    flex: none;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.8;
    stroke-linecap: round;
    stroke-linejoin: round;
    transition: transform var(--motion-base) ease;

    .gd__btn:hover & { transform: translateX(3px); }

    @media (prefers-reduced-motion: reduce) { transition: none; .gd__btn:hover & { transform: none; } }
}

.gd__sec { scroll-margin-top: 80px; }

.gd__lede {
    max-width: 780px;
    margin: 18px 0 32px;
    font-size: 18px;
    line-height: 1.65;
    color: var(--vx-fg-muted);

    &--light { color: var(--vx-fg-on-dark-soft); }
}

.gd__more {
    max-width: 780px;
    margin: 24px 0 0;
    font-size: 16px;
    line-height: 1.65;
    color: var(--vx-fg-muted);

    &--light { color: var(--vx-fg-on-dark-soft); }
}

.mk-section--ink a { color: var(--vx-mint); }
.mk-section--ink a:hover { color: var(--vx-cream); }

.gd .gd__h3-sm {
    margin: 0;
    font-family: var(--font-sans);
    font-size: 1rem;
    font-weight: 600;
    line-height: 1.3;
    color: inherit;

    &--light { color: var(--vx-cream); }
}

.gd .gd__h3-lg {
    margin: 48px 0 0;
    font-family: mk.$display;
    font-size: 34px;
    font-weight: 400;
    line-height: 1.1;
    color: var(--vx-cream);

    @media (max-width: mk.$bp-sm) { font-size: 28px; }

    &--dark { color: var(--vx-ink); }

    + .gd__lede { margin-top: 10px; }
}

.gd .gd__h4 {
    margin: 0;
    font-family: var(--font-sans);
    font-size: 1rem;
    font-weight: 600;
    line-height: 1.3;
    color: var(--vx-ink);

    &--light { color: var(--vx-cream); }
}

.gd__block-links {
    display: flex;
    flex-wrap: wrap;
    gap: 4px 18px;
    margin-top: 0 !important;
    font-weight: 600;
}

.gd__glyph { margin-right: 6px; color: var(--vx-mint); }

// Already in your tables: five producers in a strip, each with its table in mono.
.gd-producers {
    display: grid;
    grid-template-columns: repeat(5, minmax(0, 1fr));
    gap: 14px;
    margin: 0;
    padding: 0;
    list-style: none;

    @media (max-width: 1100px) { grid-template-columns: repeat(3, minmax(0, 1fr)); }
    @media (max-width: 760px) { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    @media (max-width: 480px) { grid-template-columns: minmax(0, 1fr); }
}

.gd-producer {
    display: flex;
    flex-direction: column;
    gap: 10px;

    p { margin: 0; font-size: 15px; line-height: 1.6; }
    .gd__block-links { margin-top: auto !important; padding-top: 10px; border-top: 1px solid fr.ink(12%); }
}

.gd-producer__tables {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;

    code {
        padding: 2px 8px;
        border: 1px solid fr.ink(20%);
        border-radius: var(--radius-pill);
        font-family: var(--font-mono);
        font-size: 12px;
        color: var(--vx-ink);
    }
}

// The cross-reference row: a link and one or two sentences each.
.gd-xref {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
    gap: 18px 28px;
    margin: 32px 0 0;
    padding: 24px 0 0;
    border-top: 1px solid fr.ink(15%);
    list-style: none;

    a { font-weight: 600; color: mk.$mint-on-light; }
    p { margin: 6px 0 0; font-size: 14px; line-height: 1.6; color: var(--vx-fg-muted); }

    &--light {
        border-top-color: mk.mint(22%);

        a { color: var(--vx-mint); }
        p { color: var(--vx-fg-on-dark-soft); }
    }
}

// Sources: AWS and Cloudflare side by side, then the seven tables.
.gd-sources > div { flex: 1 1 0; }

.gd-parts {
    margin: 16px 0 0;
    padding: 0;
    list-style: none;

    li { padding: 12px 0; border-top: 1px solid fr.ink(12%); }
    p { margin: 4px 0 0; font-size: 15px; line-height: 1.6; }

    &--light li { border-top-color: mk.mint(22%); }
}

.gd-tables {
    display: grid;
    grid-template-columns: repeat(7, minmax(0, 1fr));
    gap: 10px;
    margin: 16px 0 0;
    padding: 0;
    list-style: none;

    @media (max-width: 1100px) { grid-template-columns: repeat(4, minmax(0, 1fr)); }
    @media (max-width: 760px) { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}

.gd-table {
    display: flex;
    flex-direction: column;
    gap: 6px;
    padding: 14px;

    code { font-family: var(--font-mono); font-size: 13px; color: mk.$mint-on-light; }
    span { font-size: 13px; line-height: 1.5; color: var(--vx-fg-muted); }
}

// Search and rules on ink: the sample query in a mono panel.
.gd-detect > * { flex: 1 1 0; }

.gd-code {
    margin: 0;
    padding: 20px 22px;
    border: 1px solid mk.mint(20%);
    border-radius: 14px;
    background: var(--vx-ink-3);
}

.gd-code__pre {
    margin: 0;
    overflow-x: auto;
    font-family: var(--font-mono);
    font-size: 14px;
    line-height: 1.7;
    color: var(--vx-bone);

    &:focus-visible {
        outline: 2px solid var(--vx-mint);
        outline-offset: 2px;
    }
}

// The app's global `code` style paints a dark colour and a chip; on the ink panel the lines take the pre's bone.
.gd-code__line {
    display: block;
    padding: 0;
    color: var(--vx-bone);
    background: none;
}

.gd-code__caption {
    margin: 14px 0 0;
    font-size: 13px;
    line-height: 1.5;
    color: var(--vx-fg-on-dark-soft);
}

.gd__trust {
    margin: 20px 0 0;
    padding: 0;
    list-style: none;
}

.gd__trust-item {
    padding: 18px;
    border: 1px solid fr.mint(22%);
    border-radius: 14px;
    background: var(--vx-ink-2);

    p { margin: 8px 0 0; font-size: 14px; line-height: 1.6; }
}

// Workflows: the levers and the template chips beside the loop.
.gd-workflows > * { flex: 1 1 0; min-width: 0; }

.gd-levers {
    margin: 12px 0 0;
    padding: 0;
    list-style: none;

    li { padding: 8px 0; border-top: 1px solid fr.ink(12%); font-size: 15px; line-height: 1.6; color: var(--vx-fg-muted); }
    strong { color: var(--vx-ink); }
}

.gd-templates__head { margin-top: 28px !important; }

.gd-templates__group { margin-top: 14px; }

.gd-templates__label {
    margin: 0 0 6px;
    font-family: var(--font-mono);
    font-size: 12px;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: mk.$mint-on-light;
}

.gd-chips {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin: 0;
    padding: 0;
    list-style: none;
}

.gd-chip {
    padding: 5px 11px;
    border: 1px solid fr.ink(20%);
    border-radius: var(--radius-pill);
    background: var(--vx-white);
    font-size: 13px;
    color: var(--vx-ink);

    &--note { border-color: color-mix(in srgb, var(--vx-sand-amber) 60%, transparent); background: color-mix(in srgb, var(--vx-sand-amber) 12%, transparent); }
}

.gd-templates__note {
    margin: 10px 0 0;
    font-size: 14px;
    line-height: 1.6;
    color: var(--vx-fg-muted);

    strong { color: var(--vx-ink); }
}

// Packs: three cards and an Enterprise line.
.gd-packs { margin: 0; padding: 0; list-style: none; }

.gd-pack {
    display: flex;
    flex-direction: column;
    gap: 6px;

    p { margin: 0; }
}

.gd-pack__price {
    font-family: mk.$display;
    font-size: 34px;
    line-height: 1.1;
    color: var(--vx-ink);
}

.gd-pack__ingest { font-size: 15px; font-weight: 600; color: mk.$mint-on-light; }

.gd-pack__limits {
    margin: 8px 0 0;
    padding: 10px 0 0;
    border-top: 1px solid fr.ink(12%);
    list-style: none;

    li { font-size: 14px; line-height: 1.7; color: var(--vx-fg-muted); }
}

.gd__faq {
    margin-top: 28px;
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 0 40px;
    align-items: start;

    details { border-top: 1px solid fr.ink(15%); }

    summary {
        display: flex;
        align-items: center;
        gap: 12px;
        min-height: 60px;
        padding: 8px 0;
        font-size: 18px;
        font-weight: 600;
        list-style: none;
        cursor: pointer;

        &::-webkit-details-marker { display: none; }
        &::after { content: '+'; margin-left: auto; font-family: var(--font-mono); font-size: 1.2rem; color: var(--vx-mint-strong); }
        &:focus-visible { outline: 2px solid var(--vx-mint-strong); outline-offset: 2px; }
    }

    details[open] summary::after { content: '\2212'; }

    p {
        margin: 0;
        padding: 0 0 20px;
        font-size: 15px;
        line-height: 1.6;
        color: var(--vx-fg-muted);
    }

    @media (max-width: 860px) { grid-template-columns: minmax(0, 1fr); }
}
</style>
