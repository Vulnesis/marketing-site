<script setup lang="ts">
// The category index on the home page. Every word is in the prerendered page: a closed
// row or group is hidden with CSS, never left out. On a desktop each column keeps one
// category open. On a phone the groups fold, and an open group shows all its answers, so
// the rows stop being controls there.
import { useMediaQuery } from '@vueuse/core'
import { HOME_CATEGORIES, HOME_CATEGORY_COLUMNS, HOME_CATEGORY_GROUP_OPEN, HOME_CATEGORY_OPEN } from '@shared/home-categories'
import { useGA4 } from '@shared/ga4-client'
import { ref } from 'vue'

const ga4 = useGA4()
const isPhone = useMediaQuery('(max-width: 640px)', { ssrWidth: 1280 })
const open = ref<(string | null)[]>([...HOME_CATEGORY_OPEN])
const openGroup = ref<string | null>(HOME_CATEGORY_GROUP_OPEN)

const toggle = (column: number, abbr: string): void => {
    const next = open.value[column] === abbr ? null : abbr

    open.value[column] = next
    if (next) ga4.trackInteraction('home_category_open', 'engagement', next)
}

const toggleGroup = (id: string): void => {
    openGroup.value = openGroup.value === id ? null : id
}

const trackLink = (abbr: string): void => {
    ga4.trackInteraction('home_link_click', 'navigation', `categories:${abbr}`)
}

const slug = (abbr: string): string => abbr.toLowerCase().replace(/[^a-z0-9]+/g, '-')
</script>

<template>
    <div class="hc">
        <div class="hc__head">
            <div class="hc__title">
                <span class="hc__eyebrow">{{ HOME_CATEGORIES.eyebrow }}</span>
                <h2 class="hc__h2">{{ HOME_CATEGORIES.h2 }}</h2>
            </div>
            <p class="hc__lede">{{ HOME_CATEGORIES.lede }}</p>
        </div>
        <div class="hc__columns">
            <div v-for="(groups, column) in HOME_CATEGORY_COLUMNS" :key="column" class="hc__column">
                <div v-for="g in groups" :key="g.id" class="hc__group" :class="{ 'hc__group--open': openGroup === g.id }">
                    <h3 class="hc__group-title">
                        <button
                            type="button"
                            class="hc__group-button"
                            :disabled="!isPhone"
                            :aria-expanded="isPhone ? openGroup === g.id : undefined"
                            :aria-controls="`category-group-${g.id}`"
                            @click="toggleGroup(g.id)"
                        >
                            <span class="hc__group-name">{{ g.title }}</span>
                            <span class="hc__product">{{ g.product }}</span>
                            <span class="hc__sign hc__sign--group" aria-hidden="true" />
                        </button>
                    </h3>
                    <p class="hc__acronyms" aria-hidden="true" @click="toggleGroup(g.id)">
                        <span v-for="c in g.items" :key="c.abbr" :data-abbr="c.abbr" />
                    </p>
                    <div :id="`category-group-${g.id}`" class="hc__items">
                        <div v-for="c in g.items" :key="c.abbr" class="hc__item" :class="{ 'hc__item--open': open[column] === c.abbr }">
                            <h4 class="hc__item-title">
                                <button
                                    type="button"
                                    class="hc__row"
                                    :disabled="isPhone"
                                    :aria-expanded="isPhone ? undefined : open[column] === c.abbr"
                                    :aria-controls="`category-${slug(c.abbr)}`"
                                    @click="toggle(column, c.abbr)"
                                >
                                    <span class="hc__abbr">{{ c.abbr }}</span>
                                    <span class="hc__full">{{ c.full }}</span>
                                    <span class="hc__sign" aria-hidden="true" />
                                </button>
                            </h4>
                            <div :id="`category-${slug(c.abbr)}`" class="hc__answer">
                                <p class="hc__desc">{{ c.description }}</p>
                                <RouterLink v-if="c.link.to" :to="c.link.to" class="hc__link" @click="trackLink(c.abbr)">{{ c.link.text }}</RouterLink>
                                <a v-else :href="c.link.href" class="hc__link" @click="trackLink(c.abbr)">{{ c.link.text }}</a>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </div>
</template>

<style lang="scss" scoped>
@use "@styles/marketing" as mk;

$hair: color-mix(in srgb, var(--vx-ink) 14%, transparent);

.hc__head {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-end;
    justify-content: space-between;
    gap: 20px 40px;
}

.hc__title { flex: 1 1 560px; min-width: 0; }

.hc__eyebrow {
    font-family: var(--font-mono);
    font-size: 12px;
    line-height: 1.4;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: color-mix(in srgb, var(--vx-mint-strong) 82%, var(--vx-ink));
}

.hc__h2 {
    margin: 14px 0 0;
    font-family: mk.$display;
    font-size: 52px;
    font-weight: 400;
    line-height: 1.04;
    color: var(--vx-ink);
}

.hc__lede {
    flex: 0 1 400px;
    margin: 0;
    font-size: 18px;
    line-height: 1.55;
    color: var(--vx-fg-muted);
}

.hc__columns {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 40px;
    align-items: start;
    margin-top: 56px;
}

.hc__column { display: grid; gap: 40px; min-width: 0; }
.hc__group { min-width: 0; border-top: 2px solid var(--vx-ink); }
.hc__group-title, .hc__item-title { margin: 0; font: inherit; }

.hc__group-button,
.hc__row {
    width: 100%;
    margin: 0;
    border: 0;
    background: none;
    font: inherit;
    text-align: left;
    color: inherit;
    cursor: pointer;

    &:disabled { cursor: inherit; }
    &:focus-visible { outline: 2px solid var(--vx-mint-strong); outline-offset: 2px; }
}

.hc__group-button {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 12px;
    padding: 12px 0 8px;
}

.hc__group-name { font-size: 16px; font-weight: 600; line-height: 22px; color: var(--vx-ink); }
.hc__product { font-size: 13px; line-height: 18px; text-align: right; color: var(--vx-fg-muted); }
.hc__acronyms, .hc__sign--group { display: none; }

.hc__row {
    display: grid;
    grid-template-columns: 106px minmax(0, 1fr) 12px;
    gap: 10px;
    align-items: center;
    min-height: 52px;
    padding: 6px 0;
    border-top: 1px solid $hair;

    &:hover:not(:disabled) { background: var(--vx-ink-05); }
}

.hc__abbr {
    font-family: mk.$display;
    font-size: 28px;
    line-height: 30px;
    white-space: nowrap;
    color: var(--vx-ink);
}

.hc__full { font-size: 14px; font-weight: 500; line-height: 18px; color: var(--vx-ink); }

// A plus, and a minus once open.
.hc__sign {
    position: relative;
    width: 12px;
    height: 12px;
    color: color-mix(in srgb, var(--vx-ink) 60%, transparent);

    &::before,
    &::after {
        content: "";
        position: absolute;
        inset: 5px 0 auto;
        height: 2px;
        background: currentcolor;
    }

    &::after { transform: rotate(90deg); }
}

.hc__answer { display: none; }

.hc__desc {
    margin: 4px 0 8px;
    font-size: 15px;
    line-height: 1.5;
    color: color-mix(in srgb, var(--vx-bone) 85%, transparent);
}

.hc__link {
    font-size: 15px;
    font-weight: 600;
    line-height: 22px;
    text-decoration: none;
    color: var(--vx-mint);

    &:hover { color: var(--vx-cream); }
    &:focus-visible { outline: 2px solid var(--vx-mint); outline-offset: 2px; }
}

@media (min-width: 641px) {
    .hc__item--open {
        margin-inline: -14px;
        padding: 6px 14px 16px;
        border-radius: 10px;
        background: var(--vx-ink);

        .hc__row { border-top-color: transparent; }
        .hc__row:hover:not(:disabled) { background: none; }
        .hc__row:focus-visible { outline-color: var(--vx-mint); }
        .hc__abbr { color: var(--vx-mint); }
        .hc__full { color: var(--vx-cream); }
        .hc__sign { color: color-mix(in srgb, var(--vx-bone) 75%, transparent); }
        .hc__sign::after { display: none; }
        .hc__answer { display: block; }
    }
}

@media (max-width: 1100px) {
    .hc__columns { grid-template-columns: repeat(2, minmax(0, 1fr)); }

    .hc__column:last-child {
        grid-column: 1 / -1;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        align-items: start;
    }
}

@media (max-width: 980px) {
    .hc__h2 { font-size: 42px; }
}

@media (max-width: 640px) {
    .hc__title { flex-basis: 100%; }
    .hc__eyebrow { letter-spacing: 0.08em; }
    .hc__h2 { font-size: 36px; }
    .hc__columns { margin-top: 32px; }

    .hc__columns,
    .hc__column,
    .hc__column:last-child { grid-template-columns: minmax(0, 1fr); gap: 0; }

    .hc__product { display: none; }
    .hc__group-button { align-items: center; min-height: 48px; padding: 12px 0 8px; }
    .hc__sign--group { display: block; flex: none; }

    // Drawn from data-abbr, so the page's text has each acronym once.
    .hc__acronyms {
        display: flex;
        flex-wrap: wrap;
        gap: 2px 14px;
        margin: 0;
        padding-bottom: 16px;
        font-family: mk.$display;
        font-size: 24px;
        line-height: 30px;
        color: var(--vx-ink);

        span { white-space: nowrap; }
        span::before { content: attr(data-abbr); }
    }

    .hc__items { display: none; }

    .hc__group--open {
        .hc__acronyms { display: none; }
        .hc__sign--group::after { display: none; }

        .hc__items {
            display: block;
            margin: 0 -8px 20px;
            padding: 4px 16px 8px;
            border-radius: 10px;
            background: var(--vx-ink);
        }
    }

    .hc__item + .hc__item { border-top: 1px solid var(--vx-hairline-on-dark); }
    .hc__row { display: block; min-height: 0; padding: 14px 0 0; border: 0; }
    .hc__row .hc__sign { display: none; }
    .hc__abbr { display: block; color: var(--vx-mint); }
    .hc__full { display: block; margin-top: 4px; font-size: 15px; font-weight: 600; line-height: 20px; color: var(--vx-cream); }
    .hc__answer { display: block; }
    .hc__desc { margin: 6px 0 0; }
    .hc__link { display: inline-flex; align-items: center; min-height: 44px; }
}
</style>
