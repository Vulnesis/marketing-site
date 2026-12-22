<script setup lang="ts">
// Questions and answers in two columns on the sand band, the homepage's FAQ,
// marked up as a schema.org FAQPage so search engines can read the pairs.
import MkBand from './mk-band.vue'

export interface FaqItem {
    q: string
    a: string
}

withDefaults(defineProps<{
    items: FaqItem[]
    eyebrow?: string
    title?: string
    id?: string
}>(), {
    eyebrow: `FAQ`,
    title: `Questions people ask`,
    id: `faq`,
})
</script>

<template>
    <MkBand
        :id="id"
        tone="sand"
        class="mk-faq-band"
    >
        <span class="mk-faq__ey">{{ eyebrow }}</span>
        <h2 class="mk-faq__title">
            {{ title }}
        </h2>
        <dl
            class="mk-faq"
            itemscope
            itemtype="https://schema.org/FAQPage"
        >
            <div
                v-for="item in items"
                :key="item.q"
                class="mk-faq__item"
                itemscope
                itemprop="mainEntity"
                itemtype="https://schema.org/Question"
            >
                <dt
                    class="mk-faq__q"
                    itemprop="name"
                >
                    {{ item.q }}
                </dt>
                <dd
                    class="mk-faq__a"
                    itemscope
                    itemprop="acceptedAnswer"
                    itemtype="https://schema.org/Answer"
                >
                    <span itemprop="text">{{ item.a }}</span>
                </dd>
            </div>
        </dl>
    </MkBand>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;

// The FAQ band is a little shorter than the others, as on the homepage.
.mk-faq-band.mk-faq-band { padding: 96px 0; }

.mk-faq__ey {
    display: inline-block;
    font-family: mk.$mono;
    font-size: 12px;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: mk.$mint-on-light;
}

.mk-faq__title {
    font-family: mk.$display;
    font-weight: 400;
    font-size: 42px;
    line-height: 1.04;
    margin: 14px 0 0;
    color: var(--vx-ink);

    @media (max-width: mk.$bp-sm) { font-size: 34px; }
}

.mk-faq {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 28px 48px;
    margin: 36px 0 0;

    @media (max-width: mk.$bp-sm) { grid-template-columns: minmax(0, 1fr); }
}

.mk-faq__q {
    margin: 0 0 8px;
    font-size: 18px;
    font-weight: 600;
    color: var(--vx-ink);
}

.mk-faq__a {
    margin: 0;
    font-size: 15px;
    line-height: 1.6;
    color: var(--vx-fg-muted);
}
</style>
