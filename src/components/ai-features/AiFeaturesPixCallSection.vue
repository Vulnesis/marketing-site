<script setup lang="ts">
// Strix Personal Assistant on /features/ai (#pix-call): the Software Factory on a phone call.
// The words come from @shared/pix-pocket, which the crawler copy in src/ssr/pages.ts reads
// too. The copy and its four points sit beside three staggered phones; each phone is an
// image-only slot that draws nothing until its capture loads, and the column collapses when
// none has loaded.
import SfShots from '@/components/software-factory/sf-shots.vue'
import { PIX_AI_BAND, PIX_PHONES } from '@shared/pix-pocket'
import { useGA4 } from '@shared/ga4-client'
import { ref } from 'vue'

const ga4 = useGA4()

const phones = [PIX_PHONES.readback, PIX_PHONES.controls, PIX_PHONES.savings]
const shown = ref<string[]>([])

const onShown = (stems: string[]): void => {
    shown.value = [...shown.value, ...stems]
}

const trackArticle = (): void => {
    ga4.trackInteraction(`cross_link_click`, `navigation`, `ai_features_pix_personal_assistant`)
}
</script>

<template>
    <section
        id="pix-call"
        class="aif-pix mk-section mk-section--ink"
        data-band="ink"
    >
        <div class="fr-wrap">
            <div
                class="aif-pix__panel"
                :class="{ 'has-phones': shown.length > 0 }"
            >
                <div class="aif-pix__copy">
                    <p class="fr-ey fr-ey--mint">
                        {{ PIX_AI_BAND.eyebrow }}
                    </p>
                    <h2 class="fr-h2 fr-h2--light fr-h2--md">
                        {{ PIX_AI_BAND.h2 }}
                    </h2>
                    <p class="fr-mutd aif-pix__lede">
                        {{ PIX_AI_BAND.lede }}
                    </p>
                    <ul class="aif-pix__points">
                        <li
                            v-for="(p, i) in PIX_AI_BAND.points"
                            :key="p.title"
                            class="aif-pix__point"
                            :class="{ 'aif-pix__point--stop': i === PIX_AI_BAND.points.length - 1 }"
                        >
                            <h3 class="aif-pix__title">
                                {{ p.title }}
                            </h3>
                            <p class="aif-pix__body">
                                {{ p.body }}
                            </p>
                        </li>
                    </ul>
                    <RouterLink
                        :to="PIX_AI_BAND.link.to"
                        class="fr-link fr-link--mint aif-pix__link"
                        @click="trackArticle"
                    >
                        {{ PIX_AI_BAND.link.text }}
                    </RouterLink>
                </div>
                <div class="aif-pix__phones">
                    <figure
                        v-for="(p, i) in phones"
                        :key="p.stem"
                        class="aif-pix__phone"
                        :class="[`aif-pix__phone--${i + 1}`, { 'is-shown': shown.includes(p.stem) }]"
                    >
                        <SfShots
                            :stems="[p.stem]"
                            @shown="onShown"
                        />
                        <figcaption v-if="shown.includes(p.stem)">
                            <strong>{{ p.lead }}</strong> {{ p.caption }}
                        </figcaption>
                    </figure>
                </div>
            </div>
        </div>
    </section>
</template>

<style scoped lang="scss">
@use "@styles/feature-redesign" as fr;
@use "@styles/marketing" as mk;

@include mk.section;

.aif-pix {
    @include fr.type;
    @include fr.layout;
    @include fr.parts;
}

.aif-pix__panel {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 48px;

    &.has-phones { grid-template-columns: minmax(0, 1fr) minmax(0, 520px); }

    @media (max-width: 1100px) { &.has-phones { grid-template-columns: minmax(0, 1fr); } }
}

.aif-pix__copy { display: flex; flex-direction: column; min-width: 0; }

.aif-pix__lede {
    max-width: 680px;
    margin: 14px 0 0;
    font-size: 16px;
    line-height: 1.65;
}

.aif-pix__points {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 12px;
    margin: 28px 0 0;
    padding: 0;
    list-style: none;

    @media (max-width: 560px) { grid-template-columns: minmax(0, 1fr); }
}

.aif-pix__point {
    padding: 18px;
    border: 1px solid fr.mint(20%);
    border-radius: 14px;
    background: var(--vx-ink-2);

    &--stop {
        border-color: color-mix(in srgb, var(--vx-coral) 50%, transparent);
        background: color-mix(in srgb, var(--vx-coral) 10%, var(--vx-ink-2));

        .aif-pix__title { color: var(--vx-coral); }
    }
}

.aif-pix__title {
    margin: 0;
    font-family: fr.$sans;
    font-size: 15px;
    font-weight: 600;
    color: var(--vx-cream);
}

.aif-pix__body {
    margin: 6px 0 0;
    font-size: 14px;
    line-height: 1.55;
    color: var(--vx-fg-on-dark-soft);
}

.aif-pix .aif-pix__link { margin-top: 26px; }

// Three phones, each set a little lower than the one before, as on a desk.
.aif-pix__phones {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 14px;
    align-items: start;

    .aif-pix__panel:not(.has-phones) & { display: none; }

    @media (max-width: 560px) { grid-template-columns: minmax(0, 1fr); max-width: 300px; margin-inline: auto; }
}

.aif-pix__phone {
    margin: 0;

    &:not(.is-shown) { display: none; }
    &--2 { margin-top: 48px; }
    &--3 { margin-top: 96px; }

    @media (max-width: 560px) { &--2, &--3 { margin-top: 0; } }

    figcaption {
        margin: 10px 0 0;
        font-size: 13px;
        line-height: 1.45;
        color: var(--vx-fg-on-dark-soft);

        strong { color: var(--vx-cream); }
    }
}
</style>
