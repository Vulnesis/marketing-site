<script setup lang="ts">
// Announcement article: Software Factory (26 October 2026), a launch showcase rather than a second
// feature page. It leads with our own factory's results, shows the console in pictures, and lists
// what ships in a sentence each with a link into the feature tour. The words come from
// @shared/sf-announcement, which the crawler copy in src/ssr/pages.ts renders from too. The hero
// picture is the feature page's own SVG; every capture is an image-only slot that draws nothing
// until its file loads.
import GetDemoButton from '@/components/marketing/GetDemoButton.vue'
import MkBand from '@/components/marketing/mk-band.vue'
import MkCta from '@/components/marketing/mk-cta.vue'
import MkHero from '@/components/marketing/mk-hero.vue'
import SeoPageLayout from '@/components/SeoPageLayout.vue'
import SfHeroLine from '@/components/software-factory/sf-hero-line.vue'
import SfShots from '@/components/software-factory/sf-shots.vue'
import { useGA4 } from '@shared/ga4-client'
import {
    SF_ARTICLE_CTA,
    SF_ARTICLE_DATE,
    SF_ARTICLE_DESC,
    SF_ARTICLE_GALLERY,
    SF_ARTICLE_HERO,
    SF_ARTICLE_KEYWORDS,
    SF_ARTICLE_PATH,
    SF_ARTICLE_PROOF,
    SF_ARTICLE_SECTIONS,
    SF_ARTICLE_SHOTS,
    SF_ARTICLE_TITLE,
} from '@shared/sf-announcement'
import { SF_PATH } from '@shared/software-factory'
import { onBeforeUnmount, onMounted, ref } from 'vue'

const ga4 = useGA4()
const LD_ID = `announcing-software-factory-ld`

// A gallery tile shows its caption only once its capture has loaded, so a missing file leaves no orphan words.
const shown = ref<string[]>([])

const onShown = (stems: string[]): void => {
    shown.value = [...shown.value, ...stems]
}

const trackLink = (target: string): void => {
    ga4.trackInteraction(`cross_link_click`, `navigation`, `article_software_factory:${target}`)
}

onMounted(() => {
    ga4.trackPageView(SF_ARTICLE_PATH)
    document.title = `${SF_ARTICLE_TITLE} | Vulnesis`
    document.getElementById(LD_ID)?.remove()

    const script = document.createElement(`script`)

    script.id = LD_ID
    script.type = `application/ld+json`
    script.textContent = JSON.stringify({
        '@context': `https://schema.org`,
        '@type': `Article`,
        headline: SF_ARTICLE_TITLE,
        description: SF_ARTICLE_DESC,
        keywords: SF_ARTICLE_KEYWORDS,
        datePublished: SF_ARTICLE_DATE,
        dateModified: SF_ARTICLE_DATE,
        url: `https://www.vulnes.is${SF_ARTICLE_PATH}`,
        image: `https://www.vulnes.is/images/og.png`,
        author: { '@type': `Organization`, name: `Vulnesis`, url: `https://www.vulnes.is` },
        publisher: { '@type': `Organization`, name: `Vulnesis`, url: `https://www.vulnes.is` },
        mainEntityOfPage: { '@type': `WebPage`, '@id': `https://www.vulnes.is${SF_ARTICLE_PATH}` },
    })
    document.head.appendChild(script)
})

onBeforeUnmount(() => {
    document.getElementById(LD_ID)?.remove()
})
</script>

<template>
    <SeoPageLayout
        :title="SF_ARTICLE_TITLE"
        :description="SF_ARTICLE_DESC"
        :keywords="SF_ARTICLE_KEYWORDS"
    >
        <MkHero
            :eyebrow="SF_ARTICLE_HERO.eyebrow"
            :lede="SF_ARTICLE_HERO.lede"
        >
            <template #title>
                {{ SF_ARTICLE_HERO.h1 }}
            </template>
            <template #actions>
                <GetDemoButton location="article_software_factory_hero" />
                <RouterLink
                    :to="SF_PATH"
                    class="mk-hero-btn mk-hero-btn--mint"
                    @click="trackLink('feature_tour')"
                >
                    The full feature tour
                </RouterLink>
            </template>
            <template #visual>
                <SfHeroLine />
            </template>
        </MkHero>

        <!-- The results band: the with and without comparison, four more figures, and the panel they were read from. -->
        <MkBand
            id="results"
            tone="sand"
            aria-labelledby="proof-h"
        >
            <p class="mk-ey">
                {{ SF_ARTICLE_PROOF.eyebrow }}
            </p>
            <h2
                id="proof-h"
                class="mk-h2 mk-h2--narrow"
            >
                {{ SF_ARTICLE_PROOF.h2 }}
            </h2>
            <p class="mk-lede">
                {{ SF_ARTICLE_PROOF.lede }}
            </p>
            <div class="proof__sides">
                <div
                    v-for="s in SF_ARTICLE_PROOF.sides"
                    :key="s.id"
                    class="proof__side"
                    :class="`proof__side--${s.id}`"
                >
                    <p class="proof__side-h">
                        {{ s.label }} <span class="proof__basis">{{ s.basis }}</span>
                    </p>
                    <dl>
                        <div
                            v-for="r in s.rows"
                            :key="r.k"
                        >
                            <dt>{{ r.k }}</dt>
                            <dd>{{ r.v }}</dd>
                        </div>
                    </dl>
                </div>
            </div>
            <ul class="proof__more">
                <li
                    v-for="m in SF_ARTICLE_PROOF.more"
                    :key="m.label"
                >
                    <span class="mk-stat">{{ m.figure }}</span>
                    <span>{{ m.label }}</span>
                </li>
            </ul>
            <figure
                class="proof__shot"
                :class="{ 'is-shown': SF_ARTICLE_PROOF.stems.some(s => shown.includes(s)) }"
            >
                <div class="proof__phones">
                    <SfShots
                        v-for="stem in SF_ARTICLE_PROOF.stems"
                        :key="stem"
                        :stems="[stem]"
                        @shown="onShown"
                    />
                </div>
                <figcaption>
                    {{ SF_ARTICLE_PROOF.caption }}
                </figcaption>
            </figure>
        </MkBand>

        <MkBand :wrap="false">
            <template
                v-for="(s, i) in SF_ARTICLE_SECTIONS"
                :key="s.id"
            >
                <div class="mk-wrap mk-wrap--prose">
                    <section
                        :id="s.id"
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
                        <p
                            v-if="s.note"
                            class="block__note"
                        >
                            {{ s.note }}
                        </p>
                        <ul
                            v-if="s.items"
                            class="block__items"
                        >
                            <li
                                v-for="it in s.items"
                                :key="it.title"
                            >
                                <h3 class="block__h3">
                                    {{ it.title }}
                                </h3>
                                <p class="block__p block__p--tight">
                                    {{ it.body }}
                                </p>
                                <RouterLink
                                    v-if="it.to"
                                    :to="it.to"
                                    class="block__more"
                                    @click="trackLink(it.to)"
                                >
                                    In the tour
                                </RouterLink>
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
                        <div
                            v-if="s.id === 'pix'"
                            class="block__phone"
                        >
                            <SfShots :stems="[SF_ARTICLE_SHOTS[0]]" />
                        </div>
                    </section>
                </div>

                <!-- The console in pictures breaks out of the prose measure to the full column. -->
                <div
                    v-if="i === 0"
                    class="mk-wrap"
                >
                    <section
                        id="console"
                        class="gallery"
                        aria-labelledby="gallery-h"
                    >
                        <p class="mk-ey">
                            {{ SF_ARTICLE_GALLERY.eyebrow }}
                        </p>
                        <h2
                            id="gallery-h"
                            class="block__h2"
                        >
                            {{ SF_ARTICLE_GALLERY.h2 }}
                        </h2>
                        <ul class="gallery__grid">
                            <li
                                v-for="g in SF_ARTICLE_GALLERY.shots"
                                :key="g.stem"
                                :class="{ 'is-shown': shown.includes(g.stem) }"
                            >
                                <SfShots
                                    :stems="[g.stem]"
                                    @shown="onShown"
                                />
                                <p class="gallery__cap">
                                    <RouterLink
                                        :to="g.to"
                                        @click="trackLink(g.to)"
                                    >
                                        {{ g.title }}
                                    </RouterLink>
                                    {{ g.line }}
                                </p>
                            </li>
                        </ul>
                    </section>
                </div>
            </template>
        </MkBand>

        <MkCta
            :lede="SF_ARTICLE_CTA.body"
            location="article_software_factory_cta"
            secondary-text="Pricing"
            secondary-to="/pricing"
        >
            <template #title>
                {{ SF_ARTICLE_CTA.h2 }}
            </template>
        </MkCta>
    </SeoPageLayout>
</template>

<style lang="scss" scoped>
@use "@styles/marketing" as mk;

@include mk.all;

// ── Results (sand) ─────────────────────────────────────
.proof__sides {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 20px;
    margin: 36px 0 0;

    @media (max-width: mk.$bp-sm) { grid-template-columns: minmax(0, 1fr); }
}

.proof__side {
    padding: 22px;
    border-radius: 14px;
    background: var(--vx-white);
    border: 1px solid mk.$hair-soft;
    border-top: 3px solid var(--vx-mint-strong);

    &--hand { border-top-color: var(--vx-sand-amber); }

    dl { display: grid; gap: 14px; margin: 16px 0 0; }
    dt { font-size: 14px; color: var(--vx-fg-muted); }

    dd {
        margin: 2px 0 0;
        font-family: mk.$display;
        font-weight: 400;
        font-size: 40px;
        line-height: 1.05;
        color: var(--vx-ink);
    }
}

.proof__side-h {
    margin: 0;
    font-size: 16px;
    font-weight: 600;
    color: var(--vx-ink);
}

.proof__basis {
    margin-left: 8px;
    font-family: mk.$mono;
    font-size: 12px;
    font-weight: 400;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: mk.$mint-on-light;

    .proof__side--hand & { color: var(--vx-fg-muted); }
}

.proof__more {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 20px;
    margin: 32px 0 0;
    padding: 0;
    list-style: none;

    li {
        display: flex;
        flex-direction: column;
        gap: 8px;
        padding-top: 18px;
        border-top: 1px solid mk.$hair;
        font-size: 14px;
        line-height: 1.5;
        color: var(--vx-fg-muted);
    }

    .mk-stat { color: mk.$mint-on-light; }

    @media (max-width: mk.$bp-md) { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}

.proof__shot {
    margin: 36px 0 0;

    &:not(.is-shown) { display: none; }

    figcaption { margin: 10px 0 0; font-size: 14px; color: var(--vx-fg-muted); }
}

.proof__phones {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 320px));
    gap: 24px;
    align-items: start;

    @media (max-width: mk.$bp-sm) { grid-template-columns: minmax(0, 320px); justify-content: center; }
}

// ── Body: prose at the reading measure ─────────────────
.block { margin: 0 0 64px; scroll-margin-top: 80px; }

.block__h2 {
    margin: 0 0 16px;
    font-family: mk.$display;
    font-weight: 400;
    font-size: 40px;
    line-height: 1.08;
    color: var(--vx-ink);

    @media (max-width: mk.$bp-sm) { font-size: 32px; }
}

.block__h3 {
    margin: 0;
    font-size: 16px;
    font-weight: 600;
    color: var(--vx-ink);
}

.block__p {
    margin: 0 0 18px;
    font-size: 17px;
    line-height: 1.7;
    color: var(--vx-fg-muted);

    &--tight { margin: 4px 0 0; font-size: 15px; line-height: 1.6; }
}

.block__note {
    margin: 0 0 18px;
    padding: 16px 18px;
    border-radius: 12px;
    background: var(--vx-sand-30);
    border: 1px solid mk.$hair-soft;
    font-size: 17px;
    line-height: 1.7;
    color: var(--vx-ink);
}

.block__items {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 16px;
    margin: 20px 0 0;
    padding: 0;
    list-style: none;

    li {
        display: flex;
        flex-direction: column;
        padding: 18px 20px;
        border-radius: 14px;
        background: var(--vx-white);
        border: 1px solid mk.$hair-soft;
    }

    @media (max-width: mk.$bp-sm) { grid-template-columns: minmax(0, 1fr); }
}

.block__more {
    margin-top: auto;
    padding-top: 8px;
    font-size: 14px;
    font-weight: 600;
    color: mk.$mint-on-light;

    &:hover { color: var(--vx-ink); }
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

.block__phone:not(:empty) { max-width: 320px; margin: 28px auto 0; }

// ── The console in pictures, two captures to a row ─────
.gallery { margin: 0 0 72px; scroll-margin-top: 80px; }

.gallery .block__h2 { margin-top: 14px; }

.gallery__grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 32px 28px;
    margin: 24px 0 0;
    padding: 0;
    list-style: none;

    li { min-width: 0; }
    li:not(.is-shown) { display: none; }

    @media (max-width: mk.$bp-sm) { grid-template-columns: minmax(0, 1fr); }
}

.gallery__cap {
    margin: 10px 0 0;
    font-size: 15px;
    line-height: 1.6;
    color: var(--vx-fg-muted);

    a {
        margin-right: 6px;
        font-weight: 600;
        color: var(--vx-ink);
    }
}
</style>
