<script setup lang="ts">
// A marketing-page band that shows one or two product screenshots under a short
// heading. It exists so a feature page adds a real capture of the app with one
// element instead of re-implementing a frame (`.repo/marketing-screenshots.md`).
import MkBand from './mk-band.vue'
import MarketingShot from './marketing-shot.vue'
import type { BandTone } from '@shared/marketing-bands'

export interface ShowcaseShot {
    name: string
    alt: string
    width?: number
    height?: number

    /** Size of the capture for phones, see marketing-shot. */
    phone?: [number, number]
    frame?: 'window' | 'bare'
    caption?: string
    theme?: 'auto' | 'light' | 'dark'
}

withDefaults(defineProps<{
    shots: ShowcaseShot[]
    eyebrow?: string
    headline?: string
    lede?: string

    /** The band's ground (`src/shared/marketing-bands.ts`): cream, a sand pause or ink. */
    tone?: BandTone

    /** Drop the top padding when the band continues the one above it. */
    flush?: boolean
    id?: string
}>(), {
    eyebrow: '',
    headline: '',
    lede: '',
    tone: 'cream',
    flush: false,
    id: undefined,
})
</script>

<template>
    <MkBand
        :id="id"
        :tone="tone"
        :flush="flush"
        class="mshow"
    >
        <div
            v-if="headline"
            class="mshow__head"
        >
            <p
                v-if="eyebrow"
                class="mshow__eyebrow"
                :class="{ 'mshow__eyebrow--on-ink': tone === 'ink' }"
            >
                {{ eyebrow }}
            </p>
            <h2
                class="mshow__headline"
                :class="{ 'mshow__headline--on-ink': tone === 'ink' }"
            >
                {{ headline }}
            </h2>
            <p
                v-if="lede"
                class="mshow__lede"
                :class="{ 'mshow__lede--on-ink': tone === 'ink' }"
            >
                {{ lede }}
            </p>
        </div>
        <div
            class="mshow__shots"
            :class="{ 'mshow__shots--two': shots.length > 1 }"
        >
            <MarketingShot
                v-for="s in shots"
                :key="s.name"
                :name="s.name"
                :alt="s.alt"
                :width="s.width"
                :height="s.height"
                :frame="s.frame"
                :caption="s.caption"
                :theme="s.theme"
                :switchable="!s.theme || s.theme === 'auto'"
            />
        </div>
    </MkBand>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;

.mshow { scroll-margin-top: 90px; }

.mshow__head { margin-bottom: 40px; }

.mshow__eyebrow {
    margin: 0;
    font-family: mk.$mono;
    font-size: 12px;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    line-height: 1.4;
    color: mk.$mint-on-light;

    &--on-ink { color: var(--vx-mint); }
}

.mshow__headline {
    margin: 14px 0 0;
    max-width: 900px;
    font-family: mk.$display;
    font-weight: 400;
    font-size: 52px;
    line-height: 1.04;
    color: var(--vx-ink);

    &--on-ink { color: var(--vx-cream); }

    @media (max-width: mk.$bp-md) { font-size: 42px; }
    @media (max-width: mk.$bp-sm) { font-size: 34px; }
}

.mshow__lede {
    margin: 20px 0 0;
    max-width: 64ch;
    font-size: 18px;
    line-height: 1.65;
    color: var(--vx-fg-muted);

    &--on-ink { color: mk.$on-dark-body; }
}

.mshow__shots {
    display: grid;
    gap: 24px;

    &--two {
        grid-template-columns: repeat(2, minmax(0, 1fr));

        @media (max-width: mk.$bp-md) { grid-template-columns: minmax(0, 1fr); }
    }
}
</style>
