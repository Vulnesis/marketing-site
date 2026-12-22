<script setup lang="ts">
// The one marketing hero, the homepage's: ink gradient with the drifting mint mesh,
// a mono eyebrow, a serif headline and the page's own diagram on the right. Without
// a `visual` slot it is the text-only hero articles and comparisons use.
import { useGA4 } from '@shared/ga4-client'
import { computed, useSlots } from 'vue'
import { useDarkChrome } from '@/composables/useDarkChrome'

const props = withDefaults(defineProps<{
    eyebrow?: string
    lede?: string

    /** A mono line under the lede: a date, a reading time, a version. */
    meta?: string
    id?: string

    /** The product's page on docs.vulnes.is, shown as the last hero action. */
    docsHref?: string
    docsLabel?: string

    /** GA4 label for a click on the docs action, e.g. docs_siem. */
    docsTrack?: string
}>(), {
    eyebrow: ``,
    lede: ``,
    meta: ``,
    id: `hero`,
    docsHref: ``,
    docsLabel: `Read the docs`,
    docsTrack: `docs`,
})

const slots = useSlots()
const hasVisual = computed<boolean>(() => !!slots.visual)
const ga4 = useGA4()

// The hero is always ink: its buttons take the dark theme's gold.
const darkChrome = useDarkChrome()

const trackDocs = (): void => {
    ga4.trackInteraction(`cross_link_click`, `navigation`, props.docsTrack)
}
</script>

<template>
    <section
        :id="id"
        class="mk-hero"
        :class="[{ 'mk-hero--text': !hasVisual }, darkChrome]"
        data-band="hero"
    >
        <div
            class="mk-hero__mesh"
            aria-hidden="true"
        />
        <div class="mk-hero__wrap">
            <div class="mk-hero__text">
                <span
                    v-if="eyebrow"
                    class="mk-hero__ey"
                >{{ eyebrow }}</span>
                <slot name="eyebrow" />
                <h1
                    class="mk-hero__title"
                    itemprop="headline"
                >
                    <slot name="title" />
                </h1>
                <p
                    v-if="lede"
                    class="mk-hero__lede"
                    itemprop="description"
                >
                    {{ lede }}
                </p>
                <slot name="lede" />
                <p
                    v-if="meta"
                    class="mk-hero__meta"
                >
                    {{ meta }}
                </p>
                <div
                    v-if="$slots.actions || docsHref"
                    class="mk-hero__actions"
                >
                    <slot name="actions" />
                    <a
                        v-if="docsHref"
                        :href="docsHref"
                        target="_blank"
                        rel="noopener noreferrer"
                        class="mk-hero__docs"
                        @click="trackDocs"
                    >{{ docsLabel }}</a>
                </div>
            </div>
            <div
                v-if="hasVisual"
                class="mk-hero__visual"
            >
                <slot name="visual" />
            </div>
        </div>
    </section>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;

.mk-hero {
    position: relative;
    overflow: hidden;
    background: var(--grad-card-dark);
    color: var(--vx-bone);
    padding: 48px 0 64px;

    @media (min-width: 1280px) { padding: 72px 0 88px; }

    &--text { padding: 72px 0 72px; }
}

.mk-hero__mesh {
    position: absolute;
    inset: 0;
    background:
        radial-gradient(ellipse 80% 60% at 20% 40%, mk.mint(12%) 0%, transparent 60%),
        radial-gradient(ellipse 60% 50% at 80% 60%, mk.mint(8%) 0%, transparent 50%),
        radial-gradient(ellipse 40% 40% at 50% 80%, color-mix(in srgb, var(--vx-mint-strong) 6%, transparent) 0%, transparent 40%);
    animation: mk-mesh-drift 20s ease-in-out infinite alternate;

    @media (prefers-reduced-motion: reduce) { animation: none; }
}

@keyframes mk-mesh-drift {
    0% { background-position: 0% 0%, 100% 100%, 50% 50%; }
    100% { background-position: 10% 20%, 90% 80%, 60% 30%; }
}

.mk-hero__wrap {
    position: relative;
    z-index: 1;
    max-width: 1360px;
    margin: 0 auto;
    padding: 0 40px;
    display: grid;
    grid-template-columns: minmax(0, 7fr) minmax(0, 5fr);
    gap: 48px;
    align-items: center;

    .mk-hero--text & { grid-template-columns: minmax(0, 1fr); }

    @media (max-width: mk.$bp-md) {
        grid-template-columns: minmax(0, 1fr);
        gap: 40px;
    }

    @media (max-width: mk.$bp-sm) { padding: 0 16px; }
}

.mk-hero__text {
    min-width: 0;

    .mk-hero--text & { max-width: 820px; }
}

.mk-hero__ey,
.mk-hero__text :slotted(.mk-hero__ey) {
    display: inline-block;
    margin-bottom: 16px;
    font-family: mk.$mono;
    font-size: 12px;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    line-height: 1.4;
    color: var(--vx-mint);
}

.mk-hero__title {
    font-family: mk.$display;
    font-size: clamp(2.5rem, 4.5vw, 3.8rem);
    font-weight: 400;
    line-height: 1.12;
    color: var(--vx-white);
    margin: 0 0 24px;
    text-wrap: balance;

    :slotted(em),
    :slotted(.text-accent) {
        font-style: normal;
        color: var(--vx-mint);
    }
}

.mk-hero__lede,
.mk-hero__text :slotted(.mk-hero__lede) {
    font-size: clamp(1.05rem, 1.8vw, 1.25rem);
    line-height: 1.65;
    color: color-mix(in srgb, var(--vx-white) 65%, transparent);
    max-width: 560px;
    margin: 0 0 32px;

    .mk-hero--text & { max-width: 680px; }
}

.mk-hero__meta {
    margin: -16px 0 32px;
    font-family: mk.$mono;
    font-size: 13px;
    color: mk.$on-dark-faint;
}

.mk-hero__actions {
    display: flex;
    align-items: flex-end;
    gap: 16px;
    flex-wrap: wrap;

    // The demo image has transparent space under and beside its button body, so the row
    // aligns on the bottom and trims that space to sit the other buttons level with it.
    :slotted(.hero-cta) { margin: 0 -13px -11px 0; }
}

.mk-hero__visual {
    position: relative;
    min-width: 0;
}

// Buttons placed in the actions slot, and the docs action the hero adds itself.
.mk-hero__docs,
.mk-hero__actions :slotted(.mk-hero-btn) {
    display: inline-flex;
    align-items: center;
    gap: 10px;
    box-sizing: border-box;
    height: 62px;
    padding: 0 26px;
    border-radius: 6px;
    border: 1.5px solid;
    font-size: 20px;
    font-weight: 500;
    text-decoration: none;
    transition: background-color 0.2s ease, transform 0.2s ease;

    &:hover { transform: translateY(-1px); }
    &:focus-visible { outline: 2px solid var(--vx-mint); outline-offset: 3px; }

    @media (max-width: mk.$bp-sm) { height: 52px; padding: 0 20px; font-size: 17px; }
    @media (prefers-reduced-motion: reduce) { transition: none; &:hover { transform: none; } }
}

.mk-hero__actions :slotted(.mk-hero-btn--sand) {
    color: var(--vx-cream);
    border-color: color-mix(in srgb, var(--vx-sand) 55%, transparent);
    background: color-mix(in srgb, var(--vx-sand) 6%, transparent);

    &:hover { background: color-mix(in srgb, var(--vx-sand) 14%, transparent); }
}

.mk-hero__docs,
.mk-hero__actions :slotted(.mk-hero-btn--mint) {
    color: var(--vx-mint);
    border-color: color-mix(in srgb, var(--vx-mint) 55%, transparent);
    background: color-mix(in srgb, var(--vx-mint) 6%, transparent);

    &:hover { background: color-mix(in srgb, var(--vx-mint) 14%, transparent); }
}
</style>
