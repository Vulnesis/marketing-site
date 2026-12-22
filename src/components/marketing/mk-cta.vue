<script setup lang="ts">
// The closing band every marketing page ends on: ink to ink-2, centred, a serif
// headline with one italic mint phrase, then the demo request and a second link.
import { useGA4 } from '@shared/ga4-client'
import { useRouter } from 'vue-router'
import { useDarkChrome } from '@/composables/useDarkChrome'

const props = withDefaults(defineProps<{
    eyebrow?: string
    lede?: string

    /** Where the click came from, for GA4. */
    location?: string

    /** A second action; the default is "Start free". */
    secondaryText?: string
    secondaryTo?: string

    /** The product's page on docs.vulnes.is, shown under the actions. */
    docsHref?: string
    docsLabel?: string

    /** GA4 label for a click on the docs link, e.g. docs_siem_footer. */
    docsTrack?: string
    id?: string
}>(), {
    eyebrow: ``,
    lede: ``,
    location: `page_cta`,
    secondaryText: `Start free`,
    secondaryTo: `/features/community`,
    docsHref: ``,
    docsLabel: `Read the docs`,
    docsTrack: `docs_footer`,
    id: `cta`,
})

const router = useRouter()
const ga4 = useGA4()

// The CTA band is always ink: its buttons take the dark theme's gold.
const darkChrome = useDarkChrome()

const requestDemo = (): void => {
    router.push(`/request-a-demo`)
    ga4.trackInteraction(`demo_page_navigated`, `engagement`, props.location)
}

const trackSecondary = (): void => {
    ga4.trackInteraction(`cross_link_click`, `navigation`, props.secondaryTo)
}

const trackDocs = (): void => {
    ga4.trackInteraction(`cross_link_click`, `navigation`, props.docsTrack)
}
</script>

<template>
    <section
        :id="id"
        class="mk-cta"
        :class="darkChrome"
        data-band="cta"
    >
        <div class="mk-cta__inner">
            <span
                v-if="eyebrow"
                class="mk-cta__ey"
            >{{ eyebrow }}</span>
            <h2 class="mk-cta__title">
                <slot name="title" />
            </h2>
            <p
                v-if="lede"
                class="mk-cta__lede"
            >
                {{ lede }}
            </p>
            <slot />
            <div class="mk-cta__actions">
                <slot name="actions">
                    <button
                        type="button"
                        class="mk-cta__btn mk-cta__btn--sand get-demo"
                        @click="requestDemo"
                    >
                        Request a demo
                    </button>
                    <RouterLink
                        :to="secondaryTo"
                        class="mk-cta__btn mk-cta__btn--ghost"
                        @click="trackSecondary"
                    >
                        {{ secondaryText }}
                    </RouterLink>
                </slot>
            </div>
            <a
                v-if="docsHref"
                :href="docsHref"
                target="_blank"
                rel="noopener noreferrer"
                class="mk-cta__docs"
                @click="trackDocs"
            >{{ docsLabel }}</a>
        </div>
    </section>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;

.mk-cta {
    padding: 104px 0;
    background: linear-gradient(var(--vx-ink) 0%, var(--vx-ink-2) 100%);
    color: var(--vx-bone);

    @media (max-width: mk.$bp-sm) { padding: 72px 0; }
}

.mk-cta__inner {
    max-width: 1360px;
    margin: 0 auto;
    padding: 0 40px;
    text-align: center;

    @media (max-width: mk.$bp-sm) { padding: 0 16px; }
}

.mk-cta__ey {
    display: inline-block;
    font-family: mk.$mono;
    font-size: 12px;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: var(--vx-mint);
}

.mk-cta__title {
    font-family: mk.$display;
    font-weight: 400;
    font-size: 52px;
    line-height: 1.04;
    margin: 16px auto 0;
    max-width: 900px;
    color: var(--vx-cream);

    :slotted(em) { font-style: italic; color: var(--vx-mint); }

    @media (max-width: mk.$bp-md) { font-size: 42px; }
    @media (max-width: mk.$bp-sm) { font-size: 34px; }
}

.mk-cta__lede {
    max-width: 640px;
    margin: 18px auto 0;
    font-size: 18px;
    line-height: 1.65;
    color: mk.$on-dark-body;
}

.mk-cta__actions {
    display: flex;
    gap: 16px;
    align-items: center;
    justify-content: center;
    flex-wrap: wrap;
    margin-top: 28px;
}

.mk-cta__btn,
.mk-cta__actions :slotted(.mk-cta__btn) {
    display: inline-flex;
    align-items: center;
    min-height: 46px;
    padding: 0 22px;
    border-radius: 10px;
    border: 1px solid transparent;
    font: inherit;
    font-weight: 600;
    font-size: 15px;
    text-decoration: none;
    cursor: pointer;
    transition: filter 0.2s ease, transform 0.2s ease;

    &:hover { filter: brightness(1.08); transform: translateY(-1px); }
    &:focus-visible { outline: 2px solid var(--vx-mint); outline-offset: 3px; }

    @media (prefers-reduced-motion: reduce) { transition: none; &:hover { transform: none; } }
}

.mk-cta__btn--sand,
.mk-cta__actions :slotted(.mk-cta__btn--sand) { background: var(--vx-sand); color: var(--vx-ink); }

.mk-cta__btn--ghost,
.mk-cta__actions :slotted(.mk-cta__btn--ghost) { border-color: var(--vx-mint-40); color: var(--vx-mint); background: transparent; }

.mk-cta__docs {
    display: inline-block;
    margin-top: 20px;
    font-size: 15px;
    font-weight: 600;
    text-decoration: none;
    color: var(--vx-mint);

    &:hover { color: var(--vx-cream); }
    &:focus-visible { outline: 2px solid var(--vx-mint); outline-offset: 3px; }
}
</style>
