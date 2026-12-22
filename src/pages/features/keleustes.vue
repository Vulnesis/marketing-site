<script setup lang="ts">
// /features/keleustes: Keleustes, the open source desktop Software Factory. Every sentence and
// list comes from @shared/keleustes-marketing, which the crawler copy in src/ssr/pages.ts renders
// from too. The captures are real Keleustes screens (KELEUSTES_SHOTS) drawn through SfShots, so a
// slot draws nothing until its file loads. The fleet figure is shared with the Software Factory
// page's "Where it runs". Docs: .repo/keleustes-marketing.md.
import KeleustesFleet from '@/components/keleustes/keleustes-fleet.vue'
import MkBand from '@/components/marketing/mk-band.vue'
import MkCta from '@/components/marketing/mk-cta.vue'
import MkFaq from '@/components/marketing/mk-faq.vue'
import MkHero from '@/components/marketing/mk-hero.vue'
import { useMarketingHead } from '@/components/marketing/use-marketing-head'
import SeoPageLayout from '@/components/SeoPageLayout.vue'
import SfShots from '@/components/software-factory/sf-shots.vue'
import { useGA4 } from '@shared/ga4-client'
import {
    KELEUSTES_INSTALL_LINES,
    KELEUSTES_INSTALL_SH,
    KELEUSTES_PATH,
    KELEUSTES_REPO,
    KELEUSTES_SHOTS,
    KL_AGENT_MANAGE,
    KL_AGENT_NOTE,
    KL_AGENT_TIERS,
    KL_BETWEEN,
    KL_BREADCRUMB,
    KL_CTA,
    KL_DATA,
    KL_DESCRIPTION,
    KL_FAQ,
    KL_FORGES,
    KL_FORGE_POINTS,
    KL_HERO,
    KL_HOOK_POINTS,
    KL_INSTALL,
    KL_JOIN_FLOW,
    KL_JOIN_TERMINAL,
    KL_KEYWORDS,
    KL_LIBRARY,
    KL_MODEL_RUNTIMES,
    KL_MODEL_STEPS,
    KL_NAMES,
    KL_NOT_YET,
    KL_ORIGIN,
    KL_PLATFORMS,
    KL_SCREEN_GROUPS,
    KL_SECTIONS,
    KL_START,
    KL_TITLE,
    KL_TUNE,
    KL_TUNE_EXAMPLE,
    KL_TUNE_LIMITS,
    keleustesLd,
} from '@shared/keleustes-marketing'
import { onBeforeUnmount, onMounted, ref } from 'vue'

const LD_ID = `keleustes-ld`
const S = KL_SECTIONS
const ga4 = useGA4()

useMarketingHead({ title: KL_TITLE, description: KL_DESCRIPTION, path: KELEUSTES_PATH, origin: KL_ORIGIN, image: `${KL_ORIGIN}/images/og.png` })

const copied = ref(false)

const copyInstall = async (): Promise<void> => {
    try {
        await navigator.clipboard.writeText(KELEUSTES_INSTALL_SH)
        copied.value = true
        setTimeout(() => { copied.value = false }, 2000)
    }
    catch (e) {
        if (import.meta.env.DEV) console.warn(`Could not copy the install command`, e)
    }
    ga4.trackEvent(`feature_interaction`, { feature_name: `keleustes_install_copy`, page_location: window.location.href, page_title: document.title })
}

const trackLink = (target: string): void => {
    ga4.trackInteraction(`cross_link_click`, `navigation`, target)
}

onMounted(() => {
    ga4.trackPageView(KELEUSTES_PATH)
    document.getElementById(LD_ID)?.remove()

    const script = document.createElement(`script`)

    script.id = LD_ID
    script.type = `application/ld+json`
    script.textContent = JSON.stringify({ '@context': `https://schema.org`, '@graph': keleustesLd().map(node => Object.fromEntries(Object.entries(node).filter(([k]) => k !== `@context`))) })
    document.head.appendChild(script)
})

onBeforeUnmount(() => {
    document.getElementById(LD_ID)?.remove()
})
</script>

<template>
    <SeoPageLayout
        :title="KL_TITLE"
        :description="KL_DESCRIPTION"
        :keywords="KL_KEYWORDS"
    >
        <div
            class="kl"
            itemscope
            itemtype="https://schema.org/WebPage"
        >
            <MkHero :eyebrow="KL_HERO.eyebrow">
                <template #title>
                    {{ KL_HERO.lead }}<em>{{ KL_HERO.em }}</em>
                </template>
                <template #lede>
                    <p class="mk-hero__lede">
                        {{ KL_HERO.lede }}
                    </p>
                    <div class="kl__install">
                        <pre
                            class="kl__install-cmd"
                            aria-label="Install command"
                        ><span
                            v-for="(line, i) in KELEUSTES_INSTALL_LINES"
                            :key="line"
                            class="kl__install-line"
                        ><span
                            v-if="i === 0"
                            class="kl__prompt"
                            aria-hidden="true"
                        >$ </span>{{ line }}</span></pre>
                        <button
                            type="button"
                            class="kl__copy"
                            :aria-label="copied ? `Install command copied` : `Copy the install command`"
                            @click="copyInstall"
                        >
                            {{ copied ? `Copied` : `Copy` }}
                        </button>
                    </div>
                </template>
                <template #actions>
                    <a
                        href="#install"
                        class="mk-hero-btn mk-hero-btn--mint"
                        @click="trackLink('#install')"
                    >Other ways to install</a>
                    <a
                        :href="KELEUSTES_REPO"
                        class="mk-hero-btn mk-hero-btn--sand"
                        target="_blank"
                        rel="noopener noreferrer"
                        @click="trackLink(KELEUSTES_REPO)"
                    >Source on GitHub</a>
                </template>
                <template #visual>
                    <SfShots
                        :stems="['keleustes-sessions']"
                        :catalog="KELEUSTES_SHOTS"
                        eager
                    />
                    <p class="kl__name">
                        {{ KL_HERO.name }}
                    </p>
                </template>
            </MkHero>

            <nav
                class="kl__crumbs mk-wrap"
                aria-label="Breadcrumb"
            >
                <ol
                    itemscope
                    itemtype="https://schema.org/BreadcrumbList"
                >
                    <li
                        v-for="(b, i) in KL_BREADCRUMB"
                        :key="b.to"
                        itemprop="itemListElement"
                        itemscope
                        itemtype="https://schema.org/ListItem"
                    >
                        <RouterLink
                            v-if="i < KL_BREADCRUMB.length - 1"
                            :to="b.to"
                            itemprop="item"
                            @click="trackLink(b.to)"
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

            <MkBand :id="S.agents.id">
                <span class="mk-ey">{{ S.agents.eyebrow }}</span>
                <h2 class="mk-h2">
                    {{ S.agents.h2 }}
                </h2>
                <p class="mk-lede">
                    {{ S.agents.lede }}
                </p>
                <div class="kl__tiers">
                    <div
                        v-for="t in KL_AGENT_TIERS"
                        :key="t.title"
                        class="kl__tier"
                    >
                        <div>
                            <h3 class="mk-card__title">
                                {{ t.title }} <span class="kl__count">{{ t.agents.length }}</span>
                            </h3>
                            <p class="mk-card__desc">
                                {{ t.body }}
                            </p>
                        </div>
                        <ul class="kl__chips">
                            <li
                                v-for="c in t.agents"
                                :key="c"
                            >
                                {{ c }}
                            </li>
                        </ul>
                    </div>
                </div>
                <ul class="mk-g3 kl__groups">
                    <li
                        v-for="p in KL_AGENT_MANAGE"
                        :key="p.title"
                        class="mk-card"
                    >
                        <h3 class="mk-card__title">
                            {{ p.title }}
                        </h3>
                        <p class="mk-card__desc">
                            {{ p.body }}
                        </p>
                    </li>
                </ul>
                <p class="kl__note">
                    {{ KL_AGENT_NOTE }}
                </p>
            </MkBand>

            <MkBand
                :id="S.between.id"
                tone="sand"
            >
                <span class="mk-ey">{{ S.between.eyebrow }}</span>
                <h2 class="mk-h2">
                    {{ S.between.h2 }}
                </h2>
                <p class="mk-lede">
                    {{ S.between.lede }}
                </p>
                <ul class="mk-g4 kl__groups">
                    <li
                        v-for="p in KL_BETWEEN"
                        :key="p.title"
                        class="mk-card"
                    >
                        <h3 class="mk-card__title">
                            {{ p.title }}
                        </h3>
                        <p class="mk-card__desc">
                            {{ p.body }}
                        </p>
                    </li>
                </ul>
            </MkBand>

            <MkBand
                :id="S.models.id"
                tone="ink"
            >
                <span class="mk-ey mk-ey--mint">{{ S.models.eyebrow }}</span>
                <h2 class="mk-h2 mk-h2--on-dark">
                    {{ S.models.h2 }}
                </h2>
                <p class="mk-lede mk-lede--on-dark">
                    {{ S.models.lede }}
                </p>
                <ul class="kl__chips kl__chips--dark">
                    <li
                        v-for="c in KL_MODEL_RUNTIMES"
                        :key="c"
                    >
                        {{ c }}
                    </li>
                </ul>
                <ol class="kl__flow kl__flow--4">
                    <li
                        v-for="(f, i) in KL_MODEL_STEPS"
                        :key="f.step"
                    >
                        <span class="kl__flow-n">{{ i + 1 }} {{ f.step }}</span>
                        <p>{{ f.body }}</p>
                    </li>
                </ol>
            </MkBand>

            <MkBand>
                <div class="mk-split mk-split--top">
                    <div
                        :id="S.forges.id"
                        class="kl__col"
                    >
                        <span class="mk-ey">{{ S.forges.eyebrow }}</span>
                        <h2 class="mk-h2 kl__h2-sm">
                            {{ S.forges.h2 }}
                        </h2>
                        <p class="mk-lede">
                            {{ S.forges.lede }}
                        </p>
                        <ul class="kl__chips">
                            <li
                                v-for="c in KL_FORGES"
                                :key="c"
                            >
                                {{ c }}
                            </li>
                        </ul>
                        <ul class="kl__data">
                            <li
                                v-for="d in KL_FORGE_POINTS"
                                :key="d"
                            >
                                {{ d }}
                            </li>
                        </ul>
                    </div>
                    <div
                        :id="S.hooks.id"
                        class="kl__col"
                    >
                        <span class="mk-ey">{{ S.hooks.eyebrow }}</span>
                        <h2 class="mk-h2 kl__h2-sm">
                            {{ S.hooks.h2 }}
                        </h2>
                        <p class="mk-lede">
                            {{ S.hooks.lede }}
                        </p>
                        <ul class="kl__data">
                            <li
                                v-for="d in KL_HOOK_POINTS"
                                :key="d"
                            >
                                {{ d }}
                            </li>
                        </ul>
                    </div>
                </div>
            </MkBand>

            <MkBand
                :id="S.library.id"
                tone="sand"
            >
                <span class="mk-ey">{{ S.library.eyebrow }}</span>
                <h2 class="mk-h2">
                    {{ S.library.h2 }}
                </h2>
                <p class="mk-lede">
                    {{ S.library.lede }}
                </p>
                <ul class="mk-g3 kl__groups">
                    <li
                        v-for="p in KL_LIBRARY"
                        :key="p.title"
                        class="mk-card"
                    >
                        <h3 class="mk-card__title">
                            {{ p.title }}
                        </h3>
                        <p class="mk-card__desc">
                            {{ p.body }}
                        </p>
                    </li>
                </ul>
            </MkBand>

            <MkBand
                :id="S.tune.id"
                tone="ink"
            >
                <div class="mk-split mk-split--top">
                    <div class="kl__col">
                        <span class="mk-ey mk-ey--mint">{{ S.tune.eyebrow }}</span>
                        <h2 class="mk-h2 mk-h2--on-dark">
                            {{ S.tune.h2 }}
                        </h2>
                        <p class="mk-lede mk-lede--on-dark">
                            {{ S.tune.lede }}
                        </p>
                    </div>
                    <dl
                        class="kl__col kl__ask"
                        aria-label="An example exchange with Tune"
                    >
                        <div
                            v-for="l in KL_TUNE_EXAMPLE"
                            :key="l.text"
                        >
                            <dt>{{ l.who }}</dt>
                            <dd>{{ l.text }}</dd>
                        </div>
                    </dl>
                </div>
                <ul class="kl__flow kl__flow--4">
                    <li
                        v-for="p in KL_TUNE"
                        :key="p.title"
                    >
                        <h3 class="kl__flow-n">
                            {{ p.title }}
                        </h3>
                        <p>{{ p.body }}</p>
                    </li>
                </ul>
                <p class="kl__note kl__note--dark">
                    {{ KL_TUNE_LIMITS }}
                </p>
            </MkBand>

            <MkBand :id="S.join.id">
                <div class="mk-split mk-split--top">
                    <div class="kl__col">
                        <span class="mk-ey">{{ S.join.eyebrow }}</span>
                        <h2 class="mk-h2">
                            {{ S.join.h2 }}
                        </h2>
                        <p class="mk-lede">
                            {{ S.join.lede }}
                        </p>
                    </div>
                    <pre
                        class="mk-term kl__col kl__term"
                        aria-label="Terminal session joining a Belai host to Keleustes"
                    ><span
                        v-for="line in KL_JOIN_TERMINAL"
                        :key="line"
                        :class="line.startsWith('#') ? 'kl__term-note' : 'kl__term-cmd'"
                    >{{ line }}</span></pre>
                </div>
                <div class="kl__fleet">
                    <KeleustesFleet />
                </div>
            </MkBand>

            <MkBand
                :id="S.window.id"
                tone="sand"
            >
                <span class="mk-ey">{{ S.window.eyebrow }}</span>
                <h2 class="mk-h2">
                    {{ S.window.h2 }}
                </h2>
                <p class="mk-lede">
                    {{ S.window.lede }}
                </p>
                <ul class="mk-g4 kl__groups">
                    <li
                        v-for="g in KL_SCREEN_GROUPS"
                        :key="g.title"
                        class="mk-card kl__group"
                    >
                        <h3 class="mk-card__title">
                            {{ g.title }}
                        </h3>
                        <p class="mk-card__desc">
                            {{ g.body }}
                        </p>
                        <p class="kl__screens">
                            {{ g.screens.join(', ') }}
                        </p>
                    </li>
                </ul>
                <div class="kl__shots">
                    <SfShots
                        :stems="['keleustes-checkpoints', 'keleustes-templates', 'keleustes-fleet']"
                        :catalog="KELEUSTES_SHOTS"
                    />
                </div>
            </MkBand>

            <MkBand
                :id="S.connect.id"
                tone="ink"
            >
                <span class="mk-ey mk-ey--mint">{{ S.connect.eyebrow }}</span>
                <h2 class="mk-h2 mk-h2--on-dark">
                    {{ S.connect.h2 }}
                </h2>
                <p class="mk-lede mk-lede--on-dark">
                    {{ S.connect.lede }}
                </p>
                <ol class="kl__flow">
                    <li
                        v-for="(f, i) in KL_JOIN_FLOW"
                        :key="f.step"
                    >
                        <span class="kl__flow-n">{{ i + 1 }} {{ f.step }}</span>
                        <p>{{ f.body }}</p>
                    </li>
                </ol>
            </MkBand>

            <MkBand :id="S.install.id">
                <div class="mk-split mk-split--top">
                    <div class="kl__col">
                        <span class="mk-ey">{{ S.install.eyebrow }}</span>
                        <h2 class="mk-h2">
                            {{ S.install.h2 }}
                        </h2>
                        <div class="kl__table">
                            <table>
                                <thead>
                                    <tr>
                                        <th scope="col">
                                            Method
                                        </th>
                                        <th scope="col">
                                            Command
                                        </th>
                                    </tr>
                                </thead>
                                <tbody>
                                    <tr
                                        v-for="m in KL_INSTALL"
                                        :key="m.method"
                                    >
                                        <td>{{ m.method }}</td>
                                        <td><code>{{ m.command }}</code></td>
                                    </tr>
                                </tbody>
                            </table>
                        </div>
                        <p class="kl__note">
                            {{ KL_PLATFORMS }} {{ S.install.lede }}
                        </p>
                    </div>
                    <div
                        :id="S.data.id"
                        class="kl__col"
                    >
                        <span class="mk-ey">{{ S.data.eyebrow }}</span>
                        <h2 class="mk-h2 kl__h2-sm">
                            {{ S.data.h2 }}
                        </h2>
                        <ul class="kl__data">
                            <li
                                v-for="d in KL_DATA"
                                :key="d"
                            >
                                {{ d }}
                            </li>
                        </ul>
                        <p class="kl__note">
                            {{ KL_NOT_YET }}
                        </p>
                    </div>
                </div>
            </MkBand>

            <MkBand :id="S.names.id">
                <div class="mk-card kl__names">
                    <span class="mk-ey">{{ S.names.eyebrow }}</span>
                    <h2 class="mk-h2 kl__h2-sm">
                        {{ S.names.h2 }}
                    </h2>
                    <div class="mk-g2">
                        <div
                            v-for="n in KL_NAMES"
                            :key="n.title"
                        >
                            <h3 class="mk-card__title">
                                {{ n.title }}
                            </h3>
                            <p class="mk-card__desc">
                                {{ n.body }}
                                <RouterLink
                                    v-if="n.link"
                                    :to="n.link.to"
                                    @click="trackLink(n.link.to)"
                                >
                                    {{ n.link.text }}
                                </RouterLink>
                            </p>
                        </div>
                    </div>
                </div>
            </MkBand>

            <MkFaq
                :id="S.faq.id"
                :items="KL_FAQ"
                :eyebrow="S.faq.eyebrow"
                :title="S.faq.h2"
            />

            <MkCta
                location="keleustes_cta"
                :lede="KL_CTA.body"
            >
                <template #title>
                    {{ KL_CTA.h2.slice(0, -KL_CTA.em.length) }}<em>{{ KL_CTA.em }}</em>
                </template>
                <template #actions>
                    <a
                        :href="`#${S.install.id}`"
                        class="mk-cta__btn mk-cta__btn--sand"
                        @click="trackLink(KL_CTA.install.to)"
                    >
                        {{ KL_CTA.install.text }}
                    </a>
                    <RouterLink
                        :to="KL_START.sandbox.to"
                        class="mk-cta__btn mk-cta__btn--ghost"
                        @click="trackLink(KL_START.sandbox.to)"
                    >
                        {{ KL_START.sandbox.text }}
                    </RouterLink>
                    <RouterLink
                        :to="KL_START.demo.to"
                        class="mk-cta__btn mk-cta__btn--ghost"
                        @click="trackLink(KL_START.demo.to)"
                    >
                        {{ KL_START.demo.text }}
                    </RouterLink>
                </template>
            </MkCta>
        </div>
    </SeoPageLayout>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;

@include mk.all;

.kl {
    @include mk.root;
}

.kl__install {
    display: flex;
    align-items: flex-start;
    gap: 12px;
    max-width: 560px;
    margin: 0 0 32px;
    padding: 14px 10px 14px 18px;
    border-radius: 10px;
    background: var(--vx-ink);
    border: 1px solid var(--vx-mint-20);
}

.kl__install-cmd {
    flex: 1;
    min-width: 0;
    margin: 0;
    overflow-x: auto;
    font-family: mk.$mono;
    font-size: 13px;
    line-height: 1.75;
    color: var(--vx-bone);
    white-space: pre;
}

.kl__install-line { display: block; }
.kl__prompt { color: mk.$on-dark-faint; }

.kl__copy {
    flex-shrink: 0;
    min-width: 44px;
    min-height: 40px;
    padding: 0 12px;
    font: inherit;
    font-size: 13px;
    font-weight: 600;
    color: var(--vx-ink);
    background: var(--vx-mint);
    border: 0;
    border-radius: 8px;
    cursor: pointer;

    &:focus-visible { outline: 2px solid var(--vx-mint); outline-offset: 3px; }
}

.kl__name {
    margin: 16px 0 0;
    font-size: 14px;
    line-height: 1.55;
    color: mk.$on-dark-faint;
}

.kl__crumbs {
    padding-top: 20px;
    font-size: 13px;

    ol { display: flex; flex-wrap: wrap; gap: 6px; margin: 0; padding: 0; list-style: none; }
    li + li::before { content: '/'; margin-right: 6px; color: var(--vx-fg-muted); }
    a { color: mk.$mint-on-light; }
    span[aria-current] { color: var(--vx-fg-muted); }
}

.kl__col { flex: 1 1 0; min-width: 0; }

.kl__term {
    margin: 0;
    white-space: pre;

    span { display: block; }
}

.kl__term-note { color: mk.$on-dark-faint; }
.kl__term-cmd { color: var(--vx-bone); }

.kl__fleet { margin-top: 48px; }

.kl__tiers { margin-top: 32px; }

.kl__tier {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 2.4fr);
    gap: 16px 40px;
    padding: 24px 0;
    border-top: 1px solid mk.$hair;

    @media (max-width: mk.$bp-md) { grid-template-columns: minmax(0, 1fr); }

    .kl__chips { margin: 0; align-content: flex-start; }
}

.kl__count {
    margin-left: 6px;
    font-family: mk.$mono;
    font-size: 14px;
    color: mk.$mint-on-light;
}

.kl__chips {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin: 24px 0 0;
    padding: 0;
    list-style: none;

    li {
        padding: 6px 12px;
        font-size: 14px;
        line-height: 1.4;
        color: var(--vx-ink);
        background: var(--vx-white);
        border: 1px solid mk.$hair;
        border-radius: 8px;
    }

    &--dark li {
        color: var(--vx-bone);
        background: var(--vx-ink-2);
        border-color: var(--vx-hairline-on-dark);
    }
}

.kl__ask {
    margin: 0;
    padding: 24px;
    border-radius: 14px;
    background: var(--vx-ink-2);
    border: 1px solid var(--vx-hairline-on-dark);

    div { display: grid; grid-template-columns: 64px minmax(0, 1fr); gap: 16px; padding: 12px 0; }
    div + div { border-top: 1px solid var(--vx-hairline-on-dark); }
    dt { font-family: mk.$mono; font-size: 12px; line-height: 1.9; color: var(--vx-mint); }
    dd { margin: 0; font-size: 15px; line-height: 1.55; color: var(--vx-bone); }
}

.kl__groups {
    margin: 32px 0 0;
    padding: 0;
    list-style: none;
}

.kl__screens {
    margin: 12px 0 0;
    font-family: mk.$mono;
    font-size: 12px;
    line-height: 1.8;
    color: var(--vx-fg-muted);
}

.kl__shots {
    margin-top: 40px;

    :deep(.sfsh) {
        grid-template-columns: repeat(2, minmax(0, 1fr));

        @media (max-width: mk.$bp-md) { grid-template-columns: minmax(0, 1fr); }
    }

    :deep(.sfsh__item:first-child) {
        grid-column: 1 / -1;

        @media (max-width: mk.$bp-md) { grid-column: auto; }
    }
}

.kl__flow {
    display: grid;
    grid-template-columns: repeat(5, minmax(0, 1fr));
    gap: 12px;
    margin: 40px 0 0;
    padding: 0;
    list-style: none;

    &--4 { grid-template-columns: repeat(4, minmax(0, 1fr)); }

    @media (max-width: mk.$bp-md) { grid-template-columns: minmax(0, 1fr); }

    li {
        padding: 18px;
        border-radius: 12px;
        background: var(--vx-ink-2);
        border: 1px solid var(--vx-hairline-on-dark);
    }

    p { margin: 0; font-size: 14px; line-height: 1.55; color: mk.$on-dark-body; }
}

.kl__flow-n {
    display: block;
    margin-bottom: 8px;
    font-family: mk.$mono;
    font-size: 12px;
    color: var(--vx-mint);
}

.kl__table {
    margin-top: 24px;
    overflow-x: auto;
    border-radius: 12px;
    background: var(--vx-white);
    border: 1px solid mk.$hair;

    table { width: 100%; border-collapse: collapse; font-size: 14px; }

    th, td {
        padding: 14px 16px;
        text-align: left;
        vertical-align: top;
        border-bottom: 1px solid mk.$hair-soft;
    }

    tr:last-child td { border-bottom: 0; }

    th {
        font-family: mk.$mono;
        font-size: 11px;
        font-weight: 500;
        letter-spacing: 0.12em;
        text-transform: uppercase;
        color: var(--vx-fg-muted);
    }

    code { font-family: mk.$mono; font-size: 13px; overflow-wrap: anywhere; }
}

.kl__note {
    margin: 16px 0 0;
    font-size: 14px;
    line-height: 1.6;
    color: var(--vx-fg-muted);

    &--dark { max-width: 820px; color: mk.$on-dark-body; }
}

.kl .kl__h2-sm { font-size: clamp(2rem, 3.4vw, 2.5rem); }

.kl__data {
    display: flex;
    flex-direction: column;
    gap: 14px;
    margin: 24px 0 0;
    padding: 0;
    list-style: none;
    font-size: 15px;
    line-height: 1.6;
    color: var(--vx-fg-muted);

    li { padding-bottom: 14px; border-bottom: 1px solid mk.$hair-soft; }
    li:last-child { border-bottom: 0; }
}

.kl__names { padding: 40px; }
</style>
