<script setup lang="ts">
// /features/software-factory: the automation layer on the Vulnesis GitHub App and the Strix
// Sandbox, sold as a line that turns work into verified pull requests. Every list, rule and
// sentence comes from @shared/software-factory, which the crawler copy in src/ssr/pages.ts
// renders from too, so people and crawlers read the same page. The diagrams are components
// in src/components/software-factory/ (the directory is not called `logs`: .gitignore drops
// `**/logs`). Console captures (SfShots) are cropped dark-theme images from the marketing bucket;
// a slot draws nothing if its file does not load. The Safe Harbour callout shows the live Agentic Fix
// session (sh-strix-checks-session from SH_SHOTS, through SfShots so nothing draws until it loads). Docs: .repo/software-factory-marketing.md and
// .repo/software-factory.md. "Meet the agents" (SfAgentRoster) reads @shared/agent-roster, and
// "Where it runs" shows Keleustes, the desktop factory (KeleustesFleet, a keleustes-ask capture).
import KeleustesFleet from '@/components/keleustes/keleustes-fleet.vue'
import MkCta from '@/components/marketing/mk-cta.vue'
import SeoPageLayout from '@/components/SeoPageLayout.vue'
import SfAgentRoster from '@/components/software-factory/sf-agent-roster.vue'
import SfAuditChain from '@/components/software-factory/sf-audit-chain.vue'
import SfAutonomyLadder from '@/components/software-factory/sf-autonomy-ladder.vue'
import SfBudgetNest from '@/components/software-factory/sf-budget-nest.vue'
import SfCheckpointQueue from '@/components/software-factory/sf-checkpoint-queue.vue'
import SfConflictAttempts from '@/components/software-factory/sf-conflict-attempts.vue'
import SfCrewBoard from '@/components/software-factory/sf-crew-board.vue'
import SfDecisionScale from '@/components/software-factory/sf-decision-scale.vue'
import SfFloorDiagram from '@/components/software-factory/sf-floor-diagram.vue'
import SfHeroLine from '@/components/software-factory/sf-hero-line.vue'
import SfPhoneStrip from '@/components/software-factory/sf-phone-strip.vue'
import SfShots from '@/components/software-factory/sf-shots.vue'
import SfStopRings from '@/components/software-factory/sf-stop-rings.vue'
import SfTemplatePicker from '@/components/software-factory/sf-template-picker.vue'
import { useSfHead } from '@/components/software-factory/use-sf-head'
import { useGA4 } from '@shared/ga4-client'
import { KELEUSTES_SHOTS } from '@shared/keleustes-marketing'
import { SH_SHOTS } from '@shared/safe-harbour-marketing'
import { PIX_PHONE_STRIP, PIX_SF_BLOCK, PIX_STOPS, PIX_STOP_PLACE_TAG, PIX_STOP_REACH_ORDER, type PixStop } from '@shared/pix-pocket'
import {
    BOARD_NOTES,
    CALL_PARTS,
    CHECKPOINT_PARTS,
    CONFLICT_PARTS,
    SF_DELIVERY_BASES,
    DELIVERY_PARTS,
    MEMORY_PARTS,
    SF_JOIN_STEPS,
    SF_START_WAYS,
    SF_BREADCRUMB,
    SF_CAPABILITIES,
    SF_CTA,
    SF_DESCRIPTION,
    SF_EXTERNAL_LINKS,
    SF_FAQ,
    SF_HERO,
    SF_KEYWORDS,
    SF_PATH,
    SF_SECTIONS,
    SF_START,
    SF_TITLE,
    SF_WHY,
    SF_WHY_DOORS,
    SF_WHY_STAGES,
    TEMPLATE_COUNT_CLAIM,
    TRANSPARENCY_PARTS,
    TRUST_ITEMS,
    softwareFactoryGraph,
    SF_SAFE_HARBOUR,
} from '@shared/software-factory'
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { DOCS } from '@/shared/docs-links'

const LD_ID = `software-factory-ld`

const ga4 = useGA4()
const router = useRouter()
useSfHead()

const S = SF_SECTIONS
const stopPlaces = PIX_STOP_REACH_ORDER.map(id => PIX_STOPS.find(s => s.id === id)).filter((s): s is PixStop => !!s)
const faqColumns = [SF_FAQ.slice(0, Math.ceil(SF_FAQ.length / 2)), SF_FAQ.slice(Math.ceil(SF_FAQ.length / 2))]
const externalLink = (text: string): string => SF_EXTERNAL_LINKS.find(l => l.text === text)?.href ?? ``

const trackCrossLink = (target: string): void => {
    ga4.trackInteraction(`cross_link_click`, `navigation`, target)
}

// A phone's caption in the opener shows only once its capture has loaded, so a missing file leaves no orphan caption.
const phonesShown = ref<string[]>([])

const onPhoneShown = (stems: string[]): void => {
    phonesShown.value = [...phonesShown.value, ...stems]
}

// The closing headline with its last phrase in the CTA's mint italic; the words stay SF_CTA.h2.
const CTA_EM = `one of your repositories`

const ctaTitle = SF_CTA.h2.endsWith(CTA_EM)
    ? { lead: SF_CTA.h2.slice(0, -CTA_EM.length), em: CTA_EM }
    : { lead: SF_CTA.h2, em: `` }

const requestDemo = (location: string): void => {
    router.push(SF_START.demo.to)
    ga4.trackInteraction(`demo_page_navigated`, `engagement`, location)
}

// "Run it free on your machine" opens the Keleustes page.
const trackStartFree = (location: string): void => {
    ga4.trackInteraction(`start_free_clicked`, `engagement`, location)
}

const onInteract = (name: string, detail: string): void => {
    ga4.trackEvent(`feature_interaction`, {
        feature_name: `software_factory_${name}`,
        detail,
        page_location: window.location.href,
        page_title: document.title,
    })
}

const onFaqToggle = (q: string, e: Event): void => {
    if ((e.target as HTMLDetailsElement).open) onInteract(`faq`, q)
}

onMounted(() => {
    ga4.trackPageView(SF_PATH)

    document.getElementById(LD_ID)?.remove()

    const script = document.createElement(`script`)

    script.id = LD_ID
    script.type = `application/ld+json`
    script.textContent = JSON.stringify(softwareFactoryGraph())
    document.head.appendChild(script)
})

onBeforeUnmount(() => {
    document.getElementById(LD_ID)?.remove()
})
</script>

<template>
    <SeoPageLayout
        :title="SF_TITLE"
        :description="SF_DESCRIPTION"
        :keywords="SF_KEYWORDS"
    >
        <div
            class="sf"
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
                        class="sf__crumbs"
                        aria-label="Breadcrumb"
                    >
                        <ol
                            itemscope
                            itemtype="https://schema.org/BreadcrumbList"
                        >
                            <li
                                v-for="(b, i) in SF_BREADCRUMB"
                                :key="b.to"
                                itemprop="itemListElement"
                                itemscope
                                itemtype="https://schema.org/ListItem"
                            >
                                <RouterLink
                                    v-if="i < SF_BREADCRUMB.length - 1"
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
                    <div class="fr-split sf__hero">
                        <div class="sf__hero-copy">
                            <p class="fr-ey fr-ey--mint">
                                {{ SF_HERO.eyebrow }}
                            </p>
                            <h1
                                class="fr-h1"
                                itemprop="headline"
                            >
                                {{ SF_HERO.h1 }}
                            </h1>
                            <p
                                class="fr-lede fr-mutd"
                                itemprop="description"
                            >
                                {{ SF_HERO.lede }}
                            </p>
                            <div class="fr-hero__actions">
                                <RouterLink
                                    :to="SF_START.free.to"
                                    class="sf__btn sf__btn--sand"
                                    @click="trackStartFree('software_factory_hero')"
                                >
                                    {{ SF_START.free.text }}
                                </RouterLink>
                                <RouterLink
                                    :to="SF_START.sandbox.to"
                                    class="sf__btn"
                                    @click="trackCrossLink(SF_START.sandbox.to)"
                                >
                                    {{ SF_START.sandbox.text }}
                                    <svg
                                        class="sf__btn-arrow"
                                        viewBox="0 0 20 20"
                                        width="18"
                                        height="18"
                                        aria-hidden="true"
                                        focusable="false"
                                    >
                                        <path d="M4 10 H15 M10.5 5.5 L15 10 L10.5 14.5" />
                                    </svg>
                                </RouterLink>
                                <a
                                    :href="SF_START.demo.to"
                                    class="get-demo"
                                    @click.prevent="requestDemo('software_factory_hero')"
                                >{{ SF_START.demo.text }}</a>
                            </div>
                            <p class="sf__start-note">
                                {{ SF_START.note }}
                            </p>
                        </div>
                        <div class="sf__hero-visual">
                            <SfHeroLine />
                        </div>
                    </div>
                </div>
            </header>

            <!--
              Why teams start here: the two ways in, what changes as a team keeps using it, and what the
              security team gets. Strix on a live call and what the factory did flank it on a wide screen,
              as on the home page band, and sit side by side under it below 1280px.
            -->
            <section
                :id="S.why.id"
                class="sf__sec mk-section mk-section--sand"
                data-band="sand"
            >
                <div class="sf-why">
                    <div class="sf-why__main">
                        <p class="fr-ey fr-ey--teal">
                            {{ S.why.eyebrow }}
                        </p>
                        <h2 class="fr-h2">
                            {{ S.why.h2 }}
                        </h2>
                        <p class="sf__lede">
                            {{ S.why.lede }}
                        </p>
                        <ul class="sf-why__doors">
                            <li
                                v-for="d in SF_WHY_DOORS"
                                :key="d.title"
                                class="fr-card sf-why__door"
                            >
                                <span class="sf-why__who">{{ d.who }}</span>
                                <h3 class="sf__h3-sm">
                                    {{ d.title }}
                                </h3>
                                <p class="fr-mut">
                                    {{ d.body }}
                                </p>
                                <p class="sf__need">
                                    <span class="sf__need-label">The problem</span> {{ d.problem }}
                                </p>
                                <p class="sf__block-links">
                                    <RouterLink
                                        :to="d.link.to"
                                        @click="trackCrossLink(d.link.to)"
                                    >
                                        {{ d.link.text }}
                                    </RouterLink>
                                </p>
                            </li>
                        </ul>
                        <ol class="sf-why__stages">
                            <li
                                v-for="st in SF_WHY_STAGES"
                                :key="st.when"
                            >
                                <span class="sf-why__when">{{ st.when }}</span>
                                <h3 class="sf__h3-sm">
                                    {{ st.title }}
                                </h3>
                                <p>{{ st.body }}</p>
                            </li>
                        </ol>
                        <p class="sf-why__close">
                            {{ SF_WHY.close }}
                        </p>
                        <div class="sf-why__security">
                            <h3 class="sf__h3-sm">
                                {{ SF_WHY.security.h3 }}
                            </h3>
                            <p>{{ SF_WHY.security.body }}</p>
                            <p class="sf__block-links">
                                <RouterLink
                                    :to="SF_WHY.security.link.to"
                                    @click="trackCrossLink(SF_WHY.security.link.to)"
                                >
                                    {{ SF_WHY.security.link.text }}
                                </RouterLink>
                            </p>
                        </div>
                        <p class="sf-why__roots">
                            {{ SF_WHY.roots }}
                        </p>
                    </div>
                    <figure
                        v-for="(phone, i) in SF_WHY.phones"
                        :key="phone.stem"
                        class="sf-why__phone"
                        :class="i === 0 ? 'sf-why__phone--left' : 'sf-why__phone--right'"
                    >
                        <SfShots
                            :stems="[phone.stem]"
                            @shown="onPhoneShown"
                        />
                        <figcaption
                            v-if="phonesShown.includes(phone.stem)"
                            class="sf-why__caption"
                        >
                            <strong>{{ phone.lead }}</strong> {{ phone.caption }}
                        </figcaption>
                    </figure>
                </div>
            </section>

            <!-- What you get: the building blocks, grouped by the problem they solve -->
            <section
                :id="S.overview.id"
                class="sf__sec mk-section"
                data-band="cream"
            >
                <div class="fr-wrap">
                    <p class="fr-ey fr-ey--teal">
                        {{ S.overview.eyebrow }}
                    </p>
                    <h2 class="fr-h2">
                        {{ S.overview.h2 }}
                    </h2>
                    <p class="sf__lede">
                        {{ S.overview.lede }}
                    </p>
                    <div
                        v-for="g in SF_CAPABILITIES"
                        :key="g.id"
                        class="sf__group"
                    >
                        <h3 class="sf__h3-lg sf__h3-lg--dark">
                            {{ g.title }}
                        </h3>
                        <ul
                            class="sf__blocks"
                            :class="`sf__blocks--${g.blocks.length}`"
                        >
                            <li
                                v-for="b in g.blocks"
                                :key="b.name"
                                class="fr-card sf__block"
                            >
                                <h4 class="sf__h4">
                                    {{ b.name }}
                                </h4>
                                <p class="sf__does">
                                    {{ b.does }}
                                </p>
                                <p class="sf__need">
                                    <span class="sf__need-label">The problem</span> {{ b.need }}
                                </p>
                                <p
                                    v-if="b.links"
                                    class="sf__block-links"
                                >
                                    <RouterLink
                                        v-for="l in b.links"
                                        :key="l.to"
                                        :to="l.to"
                                        @click="trackCrossLink(l.to)"
                                    >
                                        {{ l.text }}
                                    </RouterLink>
                                </p>
                            </li>
                        </ul>
                    </div>
                    <div class="sf__shots">
                        <SfShots :stems="['sf-repos']" />
                    </div>
                    <aside
                        class="fr-card sf__sh"
                        aria-labelledby="sf-sh-title"
                    >
                        <h3
                            id="sf-sh-title"
                            class="sf__h3-sm"
                        >
                            {{ SF_SAFE_HARBOUR.h3 }}
                        </h3>
                        <p class="fr-mut">
                            {{ SF_SAFE_HARBOUR.body }}
                        </p>
                        <ul class="sf__sh-items">
                            <li
                                v-for="item in SF_SAFE_HARBOUR.items"
                                :key="item.title"
                            >
                                <strong>{{ item.title }}.</strong> {{ item.body }}
                            </li>
                        </ul>
                        <div class="sf__sh-shot">
                            <SfShots
                                :stems="['sh-strix-checks-session']"
                                :catalog="SH_SHOTS"
                            />
                        </div>
                        <RouterLink
                            :to="SF_SAFE_HARBOUR.link.to"
                            @click="trackCrossLink(SF_SAFE_HARBOUR.link.to)"
                        >
                            {{ SF_SAFE_HARBOUR.link.text }} &rarr;
                        </RouterLink>
                    </aside>
                </div>
            </section>

            <!-- Factory floor -->
            <section
                :id="S.floor.id"
                class="sf__sec mk-section mk-section--ink"
                data-band="ink"
            >
                <div class="fr-wrap">
                    <p class="fr-ey fr-ey--mint">
                        {{ S.floor.eyebrow }}
                    </p>
                    <h2 class="fr-h2 fr-h2--light">
                        {{ S.floor.h2 }}
                    </h2>
                    <p class="sf__lede sf__lede--light">
                        {{ S.floor.lede }}
                    </p>
                    <SfFloorDiagram @interact="onInteract" />
                </div>
            </section>

            <!-- System One decisions -->
            <section
                :id="S.decisions.id"
                class="sf__sec mk-section"
                data-band="cream"
            >
                <div class="fr-wrap">
                    <p class="fr-ey fr-ey--teal">
                        {{ S.decisions.eyebrow }}
                    </p>
                    <h2 class="fr-h2">
                        {{ S.decisions.h2 }}
                    </h2>
                    <p class="sf__lede">
                        {{ S.decisions.lede }}
                    </p>
                    <SfDecisionScale @interact="onInteract" />
                    <p class="sf__more">
                        A decision never replaces a gate. The <RouterLink
                            to="/features/quality-gate"
                            @click="trackCrossLink('/features/quality-gate')"
                        >
                            quality gate
                        </RouterLink> and the <RouterLink
                            to="/features/jails"
                            @click="trackCrossLink('/features/jails')"
                        >
                            release jail
                        </RouterLink> are plain rules, so a confident model cannot talk its way past them.
                    </p>
                </div>
            </section>

            <!-- Workflows and templates -->
            <section
                :id="S.workflows.id"
                class="sf__sec mk-section"
                data-band="cream"
            >
                <div class="fr-wrap">
                    <p class="fr-ey fr-ey--teal">
                        {{ S.workflows.eyebrow }}
                    </p>
                    <h2 class="fr-h2">
                        {{ S.workflows.h2 }}
                    </h2>
                    <p class="sf__lede">
                        {{ S.workflows.lede }}
                    </p>
                    <SfTemplatePicker @interact="onInteract" />
                    <p class="sf__more">
                        The {{ TEMPLATE_COUNT_CLAIM }} templates that change code end in a draft pull request for a person to review. Scan nodes run the same scanners as the <RouterLink
                            to="/features/code-scanner"
                            @click="trackCrossLink('/features/code-scanner')"
                        >
                            Vulnesis code scanner
                        </RouterLink>, and the outputs include SBOMs in <a
                            :href="externalLink('CycloneDX')"
                            target="_blank"
                            rel="noopener noreferrer"
                        >CycloneDX</a> and statements in <a
                            :href="externalLink('OpenVEX')"
                            target="_blank"
                            rel="noopener noreferrer"
                        >OpenVEX</a>.
                    </p>
                    <div class="sf__shots">
                        <SfShots :stems="['sf-workflow-builder-v2', 'sf-templates-v2']" />
                    </div>
                </div>
            </section>

            <!-- Crews and the board -->
            <section
                :id="S.crews.id"
                class="sf__sec mk-section"
                data-band="cream"
            >
                <div class="fr-wrap">
                    <p class="fr-ey fr-ey--teal">
                        {{ S.crews.eyebrow }}
                    </p>
                    <h2 class="fr-h2">
                        {{ S.crews.h2 }}
                    </h2>
                    <p class="sf__lede">
                        {{ S.crews.lede }}
                    </p>
                    <h3 class="sf__h3-lg sf__h3-lg--dark">
                        The board and the crews
                    </h3>
                    <SfCrewBoard @interact="onInteract" />
                    <ul class="fr-g3 sf__notes">
                        <li
                            v-for="n in BOARD_NOTES"
                            :key="n.title"
                            class="fr-card"
                        >
                            <h3 class="sf__h3-sm">
                                {{ n.title }}
                            </h3>
                            <p class="fr-mut">
                                {{ n.body }}
                            </p>
                        </li>
                    </ul>
                    <p class="sf__more">
                        Agents and crews are kept in your Library. The <RouterLink
                            to="/registry"
                            @click="trackCrossLink('/registry')"
                        >
                            Registry
                        </RouterLink> lists the agents, crews, skills and prompts that other organisations publish, and a workflow can follow one by reference.
                    </p>
                    <div class="sf__shots">
                        <SfShots :stems="['sf-board']" />
                    </div>
                </div>
            </section>

            <!-- Meet the agents: every built-in agent, by the problem it solves -->
            <section
                id="agents"
                class="sf__sec mk-section mk-section--sand"
                data-band="sand"
            >
                <div class="fr-wrap">
                    <SfAgentRoster @interact="onInteract" />
                </div>
            </section>

            <!-- Checkpoints and Needs you -->
            <section
                :id="S.checkpoints.id"
                class="sf__sec mk-section mk-section--ink"
                data-band="ink"
            >
                <div class="fr-wrap">
                    <p class="fr-ey fr-ey--mint">
                        {{ S.checkpoints.eyebrow }}
                    </p>
                    <h2 class="fr-h2 fr-h2--light">
                        {{ S.checkpoints.h2 }}
                    </h2>
                    <p class="sf__lede sf__lede--light">
                        {{ S.checkpoints.lede }}
                    </p>
                    <SfCheckpointQueue @interact="onInteract" />
                    <ul class="fr-g3 sf__trust sf__parts">
                        <li
                            v-for="p in CHECKPOINT_PARTS"
                            :key="p.title"
                            class="sf__trust-item"
                        >
                            <h3 class="sf__h3-sm sf__h3-sm--light">
                                {{ p.title }}
                            </h3>
                            <p class="fr-mutd">
                                {{ p.body }}
                            </p>
                        </li>
                    </ul>
                    <div class="sf__shots">
                        <SfShots :stems="['sf-needs-you', 'sf-checkpoints']" />
                    </div>
                </div>
            </section>

            <!-- Delivery -->
            <section
                :id="S.delivery.id"
                class="sf__sec mk-section"
                data-band="cream"
            >
                <div class="fr-wrap">
                    <p class="fr-ey fr-ey--teal">
                        {{ S.delivery.eyebrow }}
                    </p>
                    <h2 class="fr-h2">
                        {{ S.delivery.h2 }}
                    </h2>
                    <p class="sf__lede">
                        {{ S.delivery.lede }}
                    </p>
                    <ul class="fr-g3 sf__basis">
                        <li
                            v-for="b in SF_DELIVERY_BASES"
                            :key="b.id"
                            class="fr-card"
                        >
                            <p class="sf__glyph">
                                <span aria-hidden="true">{{ b.glyph }}</span> {{ b.word }}
                            </p>
                            <p class="sf__does">
                                {{ b.body }}
                            </p>
                            <p class="sf__need">
                                <span class="sf__need-label">For example</span> {{ b.example }}
                            </p>
                        </li>
                    </ul>
                    <ul class="fr-g4 sf__notes">
                        <li
                            v-for="p in DELIVERY_PARTS"
                            :key="p.title"
                            class="fr-card"
                        >
                            <h3 class="sf__h3-sm">
                                {{ p.title }}
                            </h3>
                            <p class="fr-mut">
                                {{ p.body }}
                            </p>
                        </li>
                    </ul>
                    <div class="sf__shots">
                        <SfShots :stems="['sf-delivery']" />
                    </div>
                </div>
            </section>

            <!-- Merge conflicts -->
            <section
                :id="S.conflicts.id"
                class="sf__sec mk-section"
                data-band="cream"
            >
                <div class="fr-wrap">
                    <p class="fr-ey fr-ey--teal">
                        {{ S.conflicts.eyebrow }}
                    </p>
                    <h2 class="fr-h2">
                        {{ S.conflicts.h2 }}
                    </h2>
                    <p class="sf__lede">
                        {{ S.conflicts.lede }}
                    </p>
                    <SfConflictAttempts @interact="onInteract" />
                    <ul class="fr-g3 sf__trust sf__parts">
                        <li
                            v-for="p in CONFLICT_PARTS"
                            :key="p.title"
                            class="fr-card sf__part"
                        >
                            <h3 class="sf__h3-sm">
                                {{ p.title }}
                            </h3>
                            <p class="fr-mut">
                                {{ p.body }}
                            </p>
                        </li>
                    </ul>
                    <div class="sf__shots">
                        <SfShots :stems="['sf-conflicts']" />
                    </div>
                </div>
            </section>

            <!-- A2A and memory -->
            <section
                :id="S.memory.id"
                class="sf__sec mk-section"
                data-band="cream"
            >
                <div class="fr-wrap">
                    <p class="fr-ey fr-ey--teal">
                        {{ S.memory.eyebrow }}
                    </p>
                    <h2 class="fr-h2">
                        {{ S.memory.h2 }}
                    </h2>
                    <p class="sf__lede">
                        {{ S.memory.lede }}
                    </p>
                    <ul class="fr-g3 sf__notes">
                        <li
                            v-for="p in MEMORY_PARTS"
                            :key="p.title"
                            class="fr-card"
                        >
                            <h3 class="sf__h3-sm">
                                {{ p.title }}
                            </h3>
                            <p class="fr-mut">
                                {{ p.body }}
                            </p>
                        </li>
                    </ul>
                    <div class="sf__shots">
                        <SfShots :stems="['sf-memory']" />
                    </div>
                </div>
            </section>

            <!-- Security and proof -->
            <section
                :id="S.security.id"
                class="sf__sec mk-section mk-section--ink"
                data-band="ink"
            >
                <div class="fr-wrap">
                    <p class="fr-ey fr-ey--mint">
                        {{ S.security.eyebrow }}
                    </p>
                    <h2 class="fr-h2 fr-h2--light">
                        {{ S.security.h2 }}
                    </h2>
                    <p class="sf__lede sf__lede--light">
                        {{ S.security.lede }}
                    </p>
                    <ul class="fr-g4 sf__trust">
                        <li
                            v-for="t in TRUST_ITEMS"
                            :key="t.title"
                            class="sf__trust-item"
                        >
                            <h3 class="sf__h3-sm sf__h3-sm--light">
                                <RouterLink
                                    v-if="t.to"
                                    :to="t.to"
                                    @click="trackCrossLink(t.to)"
                                >
                                    {{ t.title }}
                                </RouterLink>
                                <a
                                    v-else
                                    :href="t.href"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    @click="trackCrossLink(t.href ?? '')"
                                >{{ t.title }}</a>
                            </h3>
                            <p class="fr-mutd">
                                {{ t.body }}
                            </p>
                        </li>
                    </ul>
                    <p class="sf__more sf__more--light">
                        Provenance is measured against the <a
                            :href="externalLink('SLSA specification')"
                            target="_blank"
                            rel="noopener noreferrer"
                        >SLSA specification</a>. Publishing is covered in <RouterLink
                            to="/features/transparency-exchange"
                            @click="trackCrossLink('/features/transparency-exchange')"
                        >
                            Transparency Exchange
                        </RouterLink>.
                    </p>
                    <div class="sf__shots">
                        <SfShots :stems="['sf-trust']" />
                    </div>
                </div>
            </section>

            <!-- Budgets -->
            <section
                :id="S.budgets.id"
                class="sf__sec mk-section"
                data-band="cream"
            >
                <div class="fr-wrap">
                    <p class="fr-ey fr-ey--teal">
                        {{ S.budgets.eyebrow }}
                    </p>
                    <h2 class="fr-h2">
                        {{ S.budgets.h2 }}
                    </h2>
                    <p class="sf__lede">
                        {{ S.budgets.lede }}
                    </p>
                    <SfBudgetNest @interact="onInteract" />
                    <div class="sf__shots">
                        <SfShots :stems="['sf-budgets-v2']" />
                    </div>

                    <h3 class="sf__h3-lg sf__h3-lg--dark">
                        Autonomy limits and the kill switch
                    </h3>
                    <p class="sf__lede">
                        You set how far the factory may go on its own. Limiting what an agent may do without a person is the control the <a
                            :href="externalLink('OWASP Top 10 for LLM applications')"
                            target="_blank"
                            rel="noopener noreferrer"
                        >OWASP Top 10 for LLM applications</a> asks for under excessive agency.
                    </p>
                    <SfAutonomyLadder @interact="onInteract" />
                    <div class="sf__shots">
                        <SfShots :stems="['sf-settings-v2']" />
                    </div>
                </div>
            </section>

            <!-- Transparency -->
            <section
                :id="S.transparency.id"
                class="sf__sec mk-section"
                data-band="cream"
            >
                <div class="fr-wrap">
                    <p class="fr-ey fr-ey--teal">
                        {{ S.transparency.eyebrow }}
                    </p>
                    <h2 class="fr-h2">
                        {{ S.transparency.h2 }}
                    </h2>
                    <p class="sf__lede">
                        {{ S.transparency.lede }}
                    </p>

                    <h3 class="sf__h3-lg sf__h3-lg--dark">
                        Event stream and run traces
                    </h3>
                    <p class="sf__lede">
                        {{ TRANSPARENCY_PARTS[0].body }} {{ TRANSPARENCY_PARTS[1].body }}
                    </p>
                    <div class="sf__shots">
                        <SfShots :stems="['sf-events-v2']" />
                    </div>

                    <h3 class="sf__h3-lg sf__h3-lg--dark">
                        Tamper-evident audit ledger
                    </h3>
                    <p class="sf__lede">
                        {{ TRANSPARENCY_PARTS[2].body }}
                    </p>
                    <SfAuditChain @interact="onInteract" />
                </div>
            </section>

            <!-- Call Strix -->
            <section
                :id="S.call.id"
                class="sf__sec mk-section"
                data-band="cream"
            >
                <div class="fr-wrap">
                    <p class="fr-ey fr-ey--teal">
                        {{ S.call.eyebrow }}
                    </p>
                    <h2 class="fr-h2">
                        {{ S.call.h2 }}
                    </h2>
                    <p class="sf__lede">
                        {{ S.call.lede }}
                    </p>
                    <div class="sf__call">
                        <ul class="fr-g3 sf__notes sf__call-parts">
                            <li
                                v-for="p in CALL_PARTS"
                                :key="p.title"
                                class="fr-card"
                            >
                                <h3 class="sf__h3-sm">
                                    {{ p.title }}
                                </h3>
                                <p class="fr-mut">
                                    {{ p.body }}
                                </p>
                            </li>
                        </ul>
                        <div class="sf__call-media">
                            <SfShots :stems="['sf-call-strix']" />
                        </div>
                    </div>

                    <h3 class="sf__h3-lg sf__h3-lg--dark">
                        {{ PIX_SF_BLOCK.h3 }}
                    </h3>
                    <p class="sf__lede">
                        {{ PIX_SF_BLOCK.lede }}
                    </p>
                    <SfPhoneStrip :phones="PIX_PHONE_STRIP" />

                    <h3 class="sf__h3-lg sf__h3-lg--dark">
                        {{ PIX_SF_BLOCK.stopsH3 }}
                    </h3>
                    <p class="sf__lede">
                        {{ PIX_SF_BLOCK.stopsLede }}
                    </p>
                    <ol
                        class="sf__places"
                        :aria-label="PIX_SF_BLOCK.placesLabel"
                    >
                        <li
                            v-for="s in stopPlaces"
                            :key="s.id"
                            :class="`sf__place sf__place--${s.where}`"
                        >
                            <span class="sf__place-tag">{{ PIX_STOP_PLACE_TAG[s.where] }}</span>
                            <span class="sf__place-name">{{ s.label }}</span>
                        </li>
                    </ol>
                    <SfStopRings @interact="onInteract" />
                    <p class="sf__more">
                        <RouterLink
                            :to="PIX_SF_BLOCK.link.to"
                            @click="trackCrossLink(PIX_SF_BLOCK.link.to)"
                        >
                            {{ PIX_SF_BLOCK.link.text }}
                        </RouterLink>
                    </p>
                </div>
            </section>

            <!-- Where it runs: Keleustes on a desktop, the Resolve Platform, or a Keleustes Sandbox -->
            <section
                :id="S.sandbox.id"
                class="sf__sec mk-section mk-section--ink"
                data-band="ink"
            >
                <div class="fr-wrap">
                    <p class="fr-ey fr-ey--mint">
                        {{ S.sandbox.eyebrow }}
                    </p>
                    <h2 class="fr-h2 fr-h2--light">
                        {{ S.sandbox.h2 }}
                    </h2>
                    <p class="sf__lede sf__lede--light">
                        {{ S.sandbox.lede }}
                    </p>
                    <div class="sf__fleet-fig">
                        <KeleustesFleet />
                    </div>
                    <ol class="sf__join">
                        <li
                            v-for="(st, i) in SF_JOIN_STEPS"
                            :key="st.title"
                        >
                            <span class="sf__join-n">{{ String(i + 1).padStart(2, '0') }}</span>
                            <h3 class="sf__h3-sm sf__h3-sm--light">
                                {{ st.title }}
                            </h3>
                            <p class="fr-mutd">
                                {{ st.body }}
                            </p>
                            <code class="sf__join-code">{{ st.code }}</code>
                        </li>
                    </ol>
                    <div class="sf__shots">
                        <SfShots
                            :stems="['keleustes-ask']"
                            :catalog="KELEUSTES_SHOTS"
                        />
                    </div>
                    <ul class="fr-chips sf__links">
                        <li>
                            <RouterLink
                                class="fr-chip"
                                :to="SF_START.free.to"
                                @click="trackCrossLink(SF_START.free.to)"
                            >
                                Keleustes
                            </RouterLink>
                        </li>
                        <li>
                            <RouterLink
                                class="fr-chip"
                                to="/features/keleustes-sandbox"
                                @click="trackCrossLink('/features/keleustes-sandbox')"
                            >
                                The Keleustes Sandbox
                            </RouterLink>
                        </li>
                        <li>
                            <RouterLink
                                class="fr-chip"
                                to="/articles/announcing-keleustes-sandbox"
                                @click="trackCrossLink('/articles/announcing-keleustes-sandbox')"
                            >
                                Announcing the Keleustes Sandbox
                            </RouterLink>
                        </li>
                        <li>
                            <RouterLink
                                class="fr-chip"
                                to="/articles/announcing-strix"
                                @click="trackCrossLink('/articles/announcing-strix')"
                            >
                                Announcing Strix
                            </RouterLink>
                        </li>
                        <li>
                            <RouterLink
                                class="fr-chip"
                                to="/features/package-firewall"
                                @click="trackCrossLink('/features/package-firewall')"
                            >
                                Package Firewall
                            </RouterLink>
                        </li>
                        <li>
                            <RouterLink
                                class="fr-chip"
                                to="/features/ai-firewall"
                                @click="trackCrossLink('/features/ai-firewall')"
                            >
                                AI Firewall
                            </RouterLink>
                        </li>
                    </ul>
                </div>
            </section>

            <!-- Three ways to start -->
            <section
                :id="S.start.id"
                class="sf__sec mk-section"
                data-band="cream"
            >
                <div class="fr-wrap">
                    <p class="fr-ey fr-ey--teal">
                        {{ S.start.eyebrow }}
                    </p>
                    <h2 class="fr-h2">
                        {{ S.start.h2 }}
                    </h2>
                    <p class="sf__lede">
                        {{ S.start.lede }}
                    </p>
                    <ul class="fr-g3 sf__ways">
                        <li
                            v-for="w in SF_START_WAYS"
                            :key="w.id"
                            class="fr-card sf__way"
                        >
                            <span class="sf-why__who">{{ w.eyebrow }}</span>
                            <h3 class="sf__way-title">
                                {{ w.title }}
                            </h3>
                            <p class="fr-mut">
                                {{ w.body }}
                            </p>
                            <ul class="sf__way-points">
                                <li
                                    v-for="pt in w.points"
                                    :key="pt"
                                >
                                    {{ pt }}
                                </li>
                            </ul>
                            <p class="sf__block-links sf__way-link">
                                <RouterLink
                                    v-if="w.link.to"
                                    :to="w.link.to"
                                    @click="trackCrossLink(w.link.to)"
                                >
                                    {{ w.link.text }}
                                </RouterLink>
                                <a
                                    v-else
                                    :href="w.link.href"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    @click="trackCrossLink(w.link.href ?? '')"
                                >{{ w.link.text }}</a>
                            </p>
                        </li>
                    </ul>
                </div>
            </section>

            <!-- FAQ -->
            <section
                :id="S.faq.id"
                class="sf__sec mk-section mk-section--sand"
                data-band="sand"
            >
                <div class="fr-wrap">
                    <p class="fr-ey fr-ey--teal">
                        {{ S.faq.eyebrow }}
                    </p>
                    <h2 class="fr-h2">
                        {{ S.faq.h2 }}
                    </h2>
                    <div class="sf__faq">
                        <div
                            v-for="col in faqColumns"
                            :key="col[0].q"
                        >
                            <details
                                v-for="f in col"
                                :key="f.q"
                                :open="f.q === SF_FAQ[0].q"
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
                class="sf__cta"
                location="software_factory_cta"
                :lede="SF_CTA.body"
                :docs-href="DOCS.softwareFactory"
                docs-label="Software Factory documentation"
                docs-track="docs_software_factory_footer"
            >
                <template #title>
                    {{ ctaTitle.lead }}<em>{{ ctaTitle.em }}</em>
                </template>
                <template #actions>
                    <RouterLink
                        :to="SF_START.free.to"
                        class="mk-cta__btn mk-cta__btn--sand"
                        @click="trackStartFree('software_factory_cta')"
                    >
                        {{ SF_START.free.text }}
                    </RouterLink>
                    <RouterLink
                        :to="SF_START.sandbox.to"
                        class="mk-cta__btn mk-cta__btn--ghost"
                        @click="trackCrossLink(SF_START.sandbox.to)"
                    >
                        {{ SF_START.sandbox.text }}
                    </RouterLink>
                    <button
                        type="button"
                        class="mk-cta__btn mk-cta__btn--ghost get-demo"
                        @click="requestDemo('software_factory_cta')"
                    >
                        {{ SF_START.demo.text }}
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

.sf {
    @include fr.root;
    @include fr.type;
    @include fr.hero;
    @include fr.layout;
    @include fr.parts;
    @include mk.section;
}

.sf__crumbs {
    margin-bottom: 28px;
    font-family: var(--font-mono);
    font-size: 12px;

    ol { display: flex; flex-wrap: wrap; gap: 6px; margin: 0; padding: 0; list-style: none; }
    li + li::before { content: '/'; margin-right: 6px; color: var(--vx-fg-on-dark-soft); }
    a { color: var(--vx-mint); }
    [aria-current='page'] { color: var(--vx-bone); }
}

.sf__hero { align-items: center; }
.sf__hero-copy { flex: 1 1 0; }
.sf__hero-visual { flex: 1 1 0; max-width: 640px; }

// The secondary hero action, the homepage's mint hero button (mk-hero-btn--mint) with an arrow.
.sf .fr-hero__actions .sf__btn {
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

// The primary start action: free on your own machine, solid sand like the closing button.
.sf .fr-hero__actions .sf__btn--sand {
    border-color: var(--vx-sand);
    background: var(--vx-sand);
    color: var(--vx-ink);

    &:hover { background: var(--vx-sand); color: var(--vx-ink); }
}

.sf__start-note {
    margin: 14px 0 0;
    color: var(--vx-fg-on-dark-soft);
    font-size: 14px;
}

.sf__btn-arrow {
    flex: none;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.8;
    stroke-linecap: round;
    stroke-linejoin: round;
    transition: transform var(--motion-base) ease;

    .sf__btn:hover & { transform: translateX(3px); }

    @media (prefers-reduced-motion: reduce) { transition: none; .sf__btn:hover & { transform: none; } }
}

.sf__sec { scroll-margin-top: 80px; }

// Why teams start here: the home page band's shape. The copy runs in the middle and the two phones
// flank it at 1280px and wider; below that they sit side by side under the copy. Each capture keeps
// its own shape, so the two frames can differ in height.
.sf-why {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    grid-template-areas: "main main" "left right";
    gap: 56px 32px;
    max-width: 1560px;
    margin: 0 auto;
    padding: 0 40px;

    @media (min-width: 1280px) {
        grid-template-columns: clamp(200px, 16vw, 260px) minmax(0, 1fr) clamp(200px, 16vw, 260px);
        grid-template-areas: "left main right";
        align-items: start;
    }

    @media (max-width: mk.$bp-sm) { padding: 0 16px; gap: 40px 16px; }
}

.sf-why__main {
    grid-area: main;
    min-width: 0;

    > .sf__lede { margin-bottom: 0; }
}

.sf-why__doors {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 16px;
    margin: 36px 0 0;
    padding: 0;
    list-style: none;

    @media (max-width: 760px) { grid-template-columns: minmax(0, 1fr); }
}

.sf-why__door {
    display: flex;
    flex-direction: column;
    gap: 10px;

    p { margin: 0; font-size: 15px; line-height: 1.6; }
}

.sf .sf-why__door .sf__h3-sm { font-size: 1.2rem; }

.sf-why__who,
.sf-why__when {
    font-family: var(--font-mono);
    font-size: 12px;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: mk.$mint-on-light;
}

// The stages are a sequence in time, so they read left to right with a rule above each.
.sf-why__stages {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 24px 32px;
    margin: 44px 0 0;
    padding: 0;
    list-style: none;

    li { display: flex; flex-direction: column; gap: 6px; padding-top: 16px; border-top: 1px solid fr.ink(15%); }
    p { margin: 0; font-size: 15px; line-height: 1.55; color: var(--vx-fg-muted); }

    @media (max-width: 860px) { grid-template-columns: minmax(0, 1fr); }
}

.sf-why__close {
    max-width: 780px;
    margin: 28px 0 0;
    font-size: 17px;
    line-height: 1.6;
    color: var(--vx-ink);
}

// The security team's paragraph on the ink of the hero, so it reads as its own audience.
.sf-why__security {
    display: flex;
    flex-direction: column;
    gap: 10px;
    margin-top: 40px;
    padding: 24px;
    border-radius: 14px;
    background: var(--vx-ink);
    color: var(--vx-bone);

    p { margin: 0; font-size: 15px; line-height: 1.65; color: var(--vx-fg-on-dark-soft); }
    a { color: var(--vx-mint); }
    a:hover { color: var(--vx-cream); }
}

.sf .sf-why__security .sf__h3-sm { font-size: 1.2rem; color: var(--vx-cream); }

.sf-why__roots {
    max-width: 780px;
    margin: 24px 0 0;
    font-size: 14px;
    line-height: 1.65;
    color: var(--vx-fg-muted);
}

.sf-why__phone {
    min-width: 0;
    width: 100%;
    max-width: 260px;
    margin: 0;

    &--left { grid-area: left; justify-self: end; }
    &--right { grid-area: right; justify-self: start; }

    :deep(.sfsh__item--portrait) { max-width: none; }

    :deep(.ms__frame) {
        padding: 10px;
        border: 0;
        border-radius: 40px;
        background: var(--vx-ink-3);
        box-shadow: 0 30px 60px color-mix(in srgb, var(--vx-ink) 28%, transparent), 0 0 0 1px color-mix(in srgb, var(--vx-ink) 12%, transparent);
    }

    :deep(.ms__img) { border-radius: 30px; }

    @media (min-width: 1280px) { max-width: none; padding-top: 72px; }

    @media (max-width: mk.$bp-sm) {
        :deep(.ms__frame) { padding: 6px; border-radius: 26px; }
        :deep(.ms__img) { border-radius: 20px; }
    }
}

.sf-why__caption {
    margin-top: 16px;
    font-size: 14px;
    line-height: 1.5;
    color: var(--vx-fg-muted);

    strong { color: var(--vx-ink); font-weight: 600; }
}

.sf__lede {
    max-width: 780px;
    margin: 18px 0 32px;
    font-size: 18px;
    line-height: 1.65;
    color: var(--vx-fg-muted);

    &--light { color: var(--vx-fg-on-dark-soft); }
}

.sf__more {
    max-width: 780px;
    margin: 24px 0 0;
    font-size: 16px;
    line-height: 1.65;
    color: var(--vx-fg-muted);

    &--light { color: var(--vx-fg-on-dark-soft); }
}

.mk-section--ink a { color: var(--vx-mint); }
.mk-section--ink a:hover { color: var(--vx-cream); }

.sf__group { margin-top: 12px; }

.sf__sh {
    margin-top: 40px;

    .sf__sh-items {
        margin: 12px 0 16px;
        padding-left: 20px;
        line-height: 1.6;

        li { margin-bottom: 6px; }
    }

    .sf__sh-shot:not(:empty) { margin: 8px 0 20px; }
}

.sf__blocks {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 14px;
    margin: 16px 0 0;
    padding: 0;
    list-style: none;

    &--4 { grid-template-columns: repeat(4, minmax(0, 1fr)); }

    @media (max-width: 1100px) { &--4 { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
    @media (max-width: 860px) { &, &--4 { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
    @media (max-width: 640px) { &, &--4 { grid-template-columns: minmax(0, 1fr); } }
}

.sf__block {
    display: flex;
    flex-direction: column;
    gap: 10px;

    p { margin: 0; font-size: 15px; line-height: 1.6; }
}

.sf .sf__h4 {
    margin: 0;
    font-family: var(--font-sans);
    font-size: 1.1rem;
    font-weight: 600;
    line-height: 1.25;
    letter-spacing: -0.01em;
    color: var(--vx-ink);
}

.sf__does { color: var(--vx-fg-muted); }

.sf__need {
    margin-top: auto !important;
    padding-top: 10px;
    border-top: 1px solid fr.ink(12%);
    color: var(--vx-ink);
}

.sf__need-label {
    display: block;
    margin-bottom: 2px;
    font-family: var(--font-mono);
    font-size: 12px;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: mk.$mint-on-light;
}

.sf__block-links {
    display: flex;
    flex-wrap: wrap;
    gap: 4px 14px;
    margin-top: 0 !important;
    font-weight: 600;
}

.sf__notes {
    margin: 28px 0 0;
    padding: 0;
    list-style: none;

    p { margin: 6px 0 0; font-size: 14px; line-height: 1.6; }
}

.sf .sf__h3-sm {
    margin: 0;
    font-family: var(--font-sans);
    font-size: 1rem;
    font-weight: 600;
    line-height: 1.3;
    color: inherit;

    &--light a { color: var(--vx-cream); }
}

.sf .sf__h3-lg {
    margin: 56px 0 0;
    font-family: mk.$display;
    font-size: 34px;
    font-weight: 400;
    line-height: 1.1;
    color: var(--vx-cream);

    @media (max-width: mk.$bp-sm) { font-size: 28px; }

    &--dark { color: var(--vx-ink); }

    + .sf__lede { margin-top: 10px; }
}

.sf__trust {
    margin: 0;
    padding: 0;
    list-style: none;
}

// Where it runs: the fleet figure, then the three join steps in time order.
.sf__fleet-fig { margin-top: 48px; }

.sf__join {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 24px 32px;
    margin: 40px 0 0;
    padding: 0;
    list-style: none;

    @media (max-width: mk.$bp-md) { grid-template-columns: minmax(0, 1fr); }

    > li { display: flex; flex-direction: column; gap: 6px; min-width: 0; }
    p { margin: 0; font-size: 14px; line-height: 1.6; }
}

.sf__join-n {
    font-family: var(--font-mono);
    font-size: 12px;
    color: var(--vx-mint);
}

.sf__join-code {
    margin-top: 4px;
    padding: 6px 10px;
    overflow-x: auto;
    font-family: var(--font-mono);
    font-size: 12px;
    white-space: nowrap;
    color: var(--vx-bone);
    background: var(--vx-ink-2);
    border: 1px solid var(--vx-hairline-on-dark);
    border-radius: 6px;
}

// Three ways to start: equal cards, the link pinned to the bottom.
.sf__ways {
    margin: 32px 0 0;
    padding: 0;
    list-style: none;
}

.sf__way {
    display: flex;
    flex-direction: column;
    gap: 12px;

    p { margin: 0; font-size: 15px; line-height: 1.6; }
}

.sf .sf__way-title {
    margin: 0;
    font-family: mk.$display;
    font-size: 32px;
    font-weight: 400;
    line-height: 1.1;
    color: var(--vx-ink);
}

.sf__way-points {
    margin: 0;
    padding-left: 18px;
    font-size: 14px;
    line-height: 1.8;
    color: var(--vx-fg-muted);
}

.sf__way-link { margin-top: auto !important; padding-top: 8px; }

.sf__basis {
    margin: 0;
    padding: 0;
    list-style: none;

    > li { display: flex; flex-direction: column; gap: 10px; }
    p { margin: 0; font-size: 15px; line-height: 1.6; }
}

.sf__glyph {
    font-size: 1.15rem !important;
    font-weight: 600;
    color: var(--vx-ink);

    span { margin-right: 4px; color: mk.$mint-on-light; }
}

.sf__parts { margin-top: 28px; }

.sf__trust-item {
    padding: 18px;
    border: 1px solid fr.mint(22%);
    border-radius: 14px;
    background: var(--vx-ink-2);

    p { margin: 8px 0 0; font-size: 14px; line-height: 1.6; }
}

// The same parts on a cream band: white cards.
.sf__part p { margin: 8px 0 0; font-size: 14px; line-height: 1.6; }

.sf__shots:not(:empty) { margin-top: 32px; }

// Call Strix: the capability cards, with the phone capture beside them once it has loaded. Without the capture the
// cards keep the plain three column grid, so there is never an empty column.
.sf__call:has([data-sf-shots]) {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 340px;
    gap: 40px;
    align-items: start;

    .sf__call-parts { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .sf__call-media { position: sticky; top: 96px; }

    @media (max-width: 1000px) {
        grid-template-columns: minmax(0, 1fr);

        .sf__call-media { position: static; }
    }

    @media (max-width: 640px) {
        .sf__call-parts { grid-template-columns: minmax(0, 1fr); }
    }
}

// The five stops from narrowest to widest reach, each tagged with where it lives. Voice is mint, a console
// press is sand, and the one that destroys the container is coral; the tag says it in words too.
.sf__places {
    display: grid;
    grid-template-columns: repeat(5, minmax(0, 1fr));
    gap: 10px;
    margin: 0 0 24px;
    padding: 0;
    list-style: none;

    @media (max-width: 900px) { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    @media (max-width: 480px) { grid-template-columns: minmax(0, 1fr); }
}

.sf__place {
    display: flex;
    flex-direction: column;
    gap: 6px;
    padding: 14px;
    border: 1px solid color-mix(in srgb, var(--vx-sand-amber) 45%, transparent);
    border-radius: 12px;
    background: color-mix(in srgb, var(--vx-sand-amber) 10%, transparent);

    &--voice { border-color: fr.mint(45%); background: fr.mint(10%); }
    &--sandboxes { border-color: color-mix(in srgb, var(--vx-coral) 45%, transparent); background: color-mix(in srgb, var(--vx-coral) 8%, transparent); }
}

.sf__place-tag {
    font-family: var(--font-mono);
    font-size: 11px;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: var(--vx-fg-muted);
}

.sf__place-name { font-size: 15px; font-weight: 600; color: var(--vx-ink); }

.sf__links {
    margin-top: 8px;
}

.sf__faq {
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
