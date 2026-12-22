<script setup lang="ts">
// Announcement article: Strix Personal Assistant (27 October 2026), the Software Factory from a
// phone, told as a day of calls. The hero and limits come from @shared/pix-pocket, the figures
// and the ten chapters from @shared/pix-story, and the crawler copy in src/ssr/pages.ts renders
// from both, so a visitor and a crawler read the same article. Every capture is an image-only
// slot that draws nothing until its file loads; the stops diagram is the one the Software
// Factory page shows.
import GetDemoButton from '@/components/marketing/GetDemoButton.vue'
import MkBand from '@/components/marketing/mk-band.vue'
import MkCta from '@/components/marketing/mk-cta.vue'
import MkHero from '@/components/marketing/mk-hero.vue'
import SeoPageLayout from '@/components/SeoPageLayout.vue'
import SfPixChapter from '@/components/software-factory/sf-pix-chapter.vue'
import SfShots from '@/components/software-factory/sf-shots.vue'
import { useGA4 } from '@shared/ga4-client'
import {
    PIX_PA_CTA,
    PIX_PA_DATE,
    PIX_PA_DESC,
    PIX_PA_HERO,
    PIX_PA_KEYWORDS,
    PIX_PA_PATH,
    PIX_PA_SECTIONS,
    PIX_PA_OG_IMAGE,
    PIX_PA_TITLE,
    PIX_HERO_CALLOUTS,
    PIX_HERO_VERBS,
    PIX_PHONES,
} from '@shared/pix-pocket'
import { PIX_CHAPTERS, PIX_STORY_INTRO, PIX_STORY_STATS } from '@shared/pix-story'
import { SF_PATH } from '@shared/software-factory'
import { onBeforeUnmount, onMounted, ref } from 'vue'

const ga4 = useGA4()
const LD_ID = `pix-personal-assistant-ld`

// The callouts point at the hero phone, so they show only once its capture has loaded.
const heroShown = ref<boolean>(false)

const trackLink = (target: string): void => {
    ga4.trackInteraction(`cross_link_click`, `navigation`, `article_pix_personal_assistant:${target}`)
}

const onInteract = (name: string, detail: string): void => {
    ga4.trackEvent(`feature_interaction`, {
        feature_name: `pix_personal_assistant_${name}`,
        detail,
        page_location: window.location.href,
        page_title: document.title,
    })
}

onMounted(() => {
    ga4.trackPageView(PIX_PA_PATH)
    document.title = `${PIX_PA_TITLE} | Vulnesis`
    document.getElementById(LD_ID)?.remove()

    const script = document.createElement(`script`)

    script.id = LD_ID
    script.type = `application/ld+json`
    script.textContent = JSON.stringify({
        '@context': `https://schema.org`,
        '@type': `Article`,
        headline: PIX_PA_TITLE,
        description: PIX_PA_DESC,
        keywords: PIX_PA_KEYWORDS,
        datePublished: PIX_PA_DATE,
        dateModified: PIX_PA_DATE,
        url: `https://www.vulnes.is${PIX_PA_PATH}`,
        image: `https://www.vulnes.is${PIX_PA_OG_IMAGE}`,
        author: { '@type': `Organization`, name: `Vulnesis`, url: `https://www.vulnes.is` },
        publisher: { '@type': `Organization`, name: `Vulnesis`, url: `https://www.vulnes.is` },
        mainEntityOfPage: { '@type': `WebPage`, '@id': `https://www.vulnes.is${PIX_PA_PATH}` },
    })
    document.head.appendChild(script)
})

onBeforeUnmount(() => {
    document.getElementById(LD_ID)?.remove()
})
</script>

<template>
    <SeoPageLayout
        :title="PIX_PA_TITLE"
        :description="PIX_PA_DESC"
        :keywords="PIX_PA_KEYWORDS"
    >
        <MkHero
            :eyebrow="PIX_PA_HERO.eyebrow"
            :lede="PIX_PA_HERO.lede"
        >
            <template #title>
                {{ PIX_PA_HERO.h1 }}
            </template>
            <template #lede>
                <ul
                    class="hero__verbs"
                    aria-label="What a call does"
                >
                    <li
                        v-for="v in PIX_HERO_VERBS"
                        :key="v.label"
                        :class="{ 'is-stop': v.stop }"
                    >
                        {{ v.label }}
                    </li>
                </ul>
            </template>
            <template #actions>
                <GetDemoButton location="article_pix_personal_assistant_hero" />
                <RouterLink
                    :to="`${SF_PATH}#call`"
                    class="mk-hero-btn mk-hero-btn--mint"
                    @click="trackLink('feature_tour')"
                >
                    Strix Call in the feature tour
                </RouterLink>
            </template>
            <template #visual>
                <div
                    class="hero__figure"
                    :class="{ 'is-shown': heroShown }"
                >
                    <SfShots
                        :stems="[PIX_PHONES.readback.stem]"
                        eager
                        @shown="heroShown = true"
                    />
                    <template v-if="heroShown">
                        <p
                            v-for="(c, i) in PIX_HERO_CALLOUTS"
                            :key="c"
                            class="hero__callout"
                            :class="`hero__callout--${i + 1}`"
                        >
                            <span>0{{ i + 1 }}</span> {{ c }}
                        </p>
                    </template>
                </div>
            </template>
        </MkHero>

        <!-- The four results, each a figure that a capture below shows. -->
        <MkBand
            tone="sand"
            class="stats"
            aria-label="Results"
        >
            <ul class="stats__list">
                <li
                    v-for="s in PIX_STORY_STATS.items"
                    :key="s.label"
                >
                    <span class="mk-stat stats__fig">{{ s.figure }}</span>
                    <span class="stats__label">{{ s.label }}</span>
                </li>
            </ul>
            <p class="stats__caption">
                {{ PIX_STORY_STATS.caption }}
            </p>
        </MkBand>

        <!-- The story: an intro with the index of the day, then one block per chapter. -->
        <MkBand class="story">
            <section
                class="story__intro"
                aria-labelledby="story-h"
            >
                <p class="mk-ey">
                    {{ PIX_STORY_INTRO.eyebrow }}
                </p>
                <h2
                    id="story-h"
                    class="mk-h2 mk-h2--narrow"
                >
                    {{ PIX_STORY_INTRO.h2 }}
                </h2>
                <p class="mk-lede">
                    {{ PIX_STORY_INTRO.lede }}
                </p>
                <nav aria-label="The day, step by step">
                    <ol class="story__index">
                        <li
                            v-for="c in PIX_CHAPTERS"
                            :key="c.id"
                        >
                            <a :href="`#${c.id}`">
                                <span class="story__index-n">{{ c.n }}</span>
                                <span class="story__index-when">{{ c.when }}</span>
                                <span class="story__index-h">{{ c.h2 }}</span>
                            </a>
                        </li>
                    </ol>
                </nav>
            </section>

            <div
                v-for="c in PIX_CHAPTERS"
                :key="c.id"
                class="story__band"
            >
                <SfPixChapter
                    :chapter="c"
                    @interact="onInteract"
                    @link="trackLink"
                />
            </div>
        </MkBand>

        <MkBand :wrap="false">
            <div class="mk-wrap mk-wrap--prose">
                <section
                    v-for="s in PIX_PA_SECTIONS"
                    :id="s.id"
                    :key="s.id"
                    class="block"
                >
                    <h2 class="block__h2">
                        {{ s.h2 }}
                    </h2>
                    <p
                        v-for="p in s.paragraphs"
                        :key="p"
                        class="block__p"
                    >
                        {{ p }}
                    </p>
                    <ul
                        v-if="s.items"
                        class="block__items"
                    >
                        <li
                            v-for="i in s.items"
                            :key="i.title"
                        >
                            <h3 class="block__h3">
                                {{ i.title }}
                            </h3>
                            <p class="block__p block__p--tight">
                                {{ i.body }}
                            </p>
                        </li>
                    </ul>
                    <p
                        v-if="s.links"
                        class="block__links"
                    >
                        <RouterLink
                            v-for="l in s.links"
                            :key="l.to"
                            :to="l.to"
                            @click="trackLink(l.to)"
                        >
                            {{ l.text }}
                        </RouterLink>
                    </p>
                </section>
            </div>
        </MkBand>

        <MkCta
            :lede="PIX_PA_CTA.body"
            location="article_pix_personal_assistant_cta"
            secondary-text="Software Factory"
            :secondary-to="SF_PATH"
        >
            <template #title>
                {{ PIX_PA_CTA.h2 }}
            </template>
        </MkCta>
    </SeoPageLayout>
</template>

<style lang="scss" scoped>
@use "@styles/marketing" as mk;

@include mk.all;

// ── Hero ───────────────────────────────────────────────
// The phone keeps a phone's width in the visual column, centred.
.hero__figure {
    position: relative;
    max-width: 340px;
    margin-inline: auto;

    &:not(.is-shown) { display: none; }
}

// Two labels on the phone: the read-back sits on the left edge, the yes on the right.
.hero__callout {
    position: absolute;
    display: flex;
    align-items: center;
    gap: 8px;
    margin: 0;
    padding: 8px 14px;
    border-radius: 999px;
    font-size: 14px;
    font-weight: 600;
    white-space: nowrap;
    color: var(--vx-ink);
    box-shadow: var(--shadow-pop);

    span { font-family: mk.$mono; font-size: 12px; }

    &--1 { left: -48px; top: 32%; background: var(--vx-cream); }
    &--2 { right: -36px; top: 62%; background: var(--vx-mint); }

    @media (max-width: mk.$bp-md) {
        &--1 { left: -8px; }
        &--2 { right: -8px; }
    }
}

.hero__verbs {
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
    max-width: 680px;
    margin: -8px 0 32px;
    padding: 0;
    list-style: none;

    li {
        padding: 6px 14px;
        border: 1px solid mk.mint(30%);
        border-radius: 999px;
        font-family: mk.$mono;
        font-size: 12px;
        letter-spacing: 0.12em;
        text-transform: uppercase;
        color: var(--vx-bone);
    }

    li.is-stop {
        border-color: var(--vx-coral-30);
        color: var(--vx-coral);
    }
}

// ── Results (sand) ─────────────────────────────────────
.stats__list {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 20px;
    margin: 0;
    padding: 0;
    list-style: none;

    li {
        display: flex;
        flex-direction: column;
        gap: 10px;
        padding-top: 18px;
        border-top: 1px solid mk.$hair;
    }

    @media (max-width: mk.$bp-md) { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}

.stats__fig { color: mk.$mint-on-light; }

.stats__label {
    font-size: 15px;
    line-height: 1.5;
    color: var(--vx-fg-muted);
}

.stats__caption {
    margin: 24px 0 0;
    font-family: mk.$mono;
    font-size: 12px;
    color: var(--vx-fg-muted);
}

// ── Story ──────────────────────────────────────────────
.story__intro { padding-bottom: 48px; }

.story__index {
    display: grid;
    grid-template-columns: repeat(5, minmax(0, 1fr));
    gap: 12px;
    margin: 32px 0 0;
    padding: 0;
    list-style: none;

    @media (max-width: mk.$bp-md) { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    @media (max-width: mk.$bp-sm) { grid-template-columns: minmax(0, 1fr); }

    a {
        display: flex;
        flex-direction: column;
        gap: 4px;
        height: 100%;
        box-sizing: border-box;
        padding: 14px;
        border: 1px solid mk.$hair-soft;
        border-radius: 14px;
        background: var(--vx-white);
        color: var(--vx-ink);
        text-decoration: none;
        transition: transform 0.2s ease, box-shadow 0.2s ease;

        &:hover { transform: translateY(-2px); box-shadow: var(--shadow-pop); }
        &:focus-visible { outline: 2px solid var(--vx-mint-strong); outline-offset: 2px; }

        @media (prefers-reduced-motion: reduce) {
            transition: none;

            &:hover { transform: none; }
        }
    }
}

.story__index-n {
    font-family: mk.$mono;
    font-size: 12px;
    color: mk.$mint-on-light;
}

.story__index-when {
    font-family: mk.$mono;
    font-size: 11px;
    color: var(--vx-fg-muted);
}

.story__index-h { font-size: 15px; font-weight: 600; line-height: 1.3; }

// Each chapter starts on a hairline, inside the one cream band.
.story__band {
    padding: 72px 0;
    border-top: 1px solid mk.$hair-soft;

    &:last-child { padding-bottom: 0; }

    @media (max-width: mk.$bp-sm) { padding: 48px 0; }
}

// ── Body: prose at the reading measure ─────────────────
.block { margin-bottom: 56px; scroll-margin-top: 80px; }

.block__h2 {
    margin: 0 0 16px;
    font-family: mk.$display;
    font-weight: 400;
    font-size: 40px;
    line-height: 1.08;
    color: var(--vx-ink);

    @media (max-width: mk.$bp-sm) { font-size: 32px; }
}

.block__h3 { margin: 0; font-size: 16px; font-weight: 600; }

.block__p {
    margin: 0 0 18px;
    font-size: 17px;
    line-height: 1.7;
    color: var(--vx-fg-muted);

    &--tight { margin: 4px 0 0; font-size: 15px; line-height: 1.6; }
}

.block__items {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 16px;
    margin: 20px 0 0;
    padding: 0;
    list-style: none;

    li {
        padding: 18px 20px;
        border: 1px solid mk.$hair-soft;
        border-radius: 14px;
        background: var(--vx-white);
    }

    @media (max-width: mk.$bp-sm) { grid-template-columns: minmax(0, 1fr); }
}

.block__links {
    display: flex;
    flex-wrap: wrap;
    gap: 6px 20px;
    margin: 20px 0 0;
    font-weight: 600;

    a {
        color: mk.$mint-on-light;

        &:hover { color: var(--vx-ink); }
    }
}
</style>
