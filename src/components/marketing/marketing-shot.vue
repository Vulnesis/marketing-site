<script setup lang="ts">
// One product screenshot on a marketing page: the light or dark capture of the
// same app page, chosen from the page's current theme (a page that forces the
// light theme always gets the light capture). Files live in the marketing-images
// bucket as `<name>-light.webp` and `<name>-dark.webp` (`.repo/marketing-screenshots.md`).
import { computed, inject, ref } from 'vue'
import { useTheme } from 'vuetify'
import { MK_TONE_KEY } from '@shared/marketing-bands'

const props = withDefaults(defineProps<{

    /** File stem, for example `eu-ai-act-workspace`. */
    name: string

    /** What the screenshot shows, written for someone who cannot see it. */
    alt: string
    width?: number
    height?: number

    /**
     * Width and height of a second capture, taken in the phone layout of the app and stored as
     * `<name>-phone-<theme>.webp`. Phones get that one, because a desktop capture cannot be read there.
     */
    phone?: [number, number]

    /** `window` draws a browser bar (a device frame); `bare` is a section spotlight. */
    frame?: 'window' | 'bare'

    /** `auto` follows the page theme; pin a theme to show one capture regardless. */
    theme?: 'auto' | 'light' | 'dark'
    eager?: boolean
    caption?: string

    /** Adds a Light and Dark switch so a visitor can see the other capture (a page that forces light still offers dark). */
    switchable?: boolean
}>(), {
    width: 2880,
    height: 1800,
    phone: undefined,
    frame: 'window',
    theme: 'auto',
    eager: false,
    caption: '',
    switchable: false,
})

const { global } = useTheme()

// Inside an ink band the frame takes its dark form, as the homepage's frames do.
const onInk = inject(MK_TONE_KEY, `cream`) === `ink`

// The visitor's own choice wins over the page theme and over a pinned theme.
const chosen = ref<'light' | 'dark' | null>(null)

const variant = computed<'light' | 'dark'>(() => {
    if (chosen.value) return chosen.value
    if (props.theme !== 'auto') return props.theme

    return global.current.value.dark ? 'dark' : 'light'
})

const BASE = `https://vulnes.is/marketing/images`
const src = computed<string>(() => `${BASE}/${props.name}-${variant.value}.webp`)
const phoneSrc = computed<string>(() => `${BASE}/${props.name}-phone-${variant.value}.webp`)
</script>

<template>
    <figure
        class="ms"
        :class="{ 'ms--on-ink': onInk, 'ms--phone': phone }"
    >
        <div
            class="ms__frame"
            :class="`ms__frame--${frame}`"
        >
            <div
                v-if="frame === 'window'"
                class="ms__bar"
                aria-hidden="true"
            >
                <span class="ms__dot" />
                <span class="ms__dot" />
                <span class="ms__dot" />
            </div>
            <div
                v-if="switchable"
                class="ms__switch"
                :class="{ 'ms__switch--bare': frame === 'bare' }"
                role="group"
                aria-label="Screenshot theme"
            >
                <button
                    v-for="t in (['light', 'dark'] as const)"
                    :key="t"
                    type="button"
                    class="ms__opt"
                    :aria-pressed="variant === t"
                    @click="chosen = t"
                >
                    {{ t === 'light' ? 'Light' : 'Dark' }}
                </button>
            </div>
            <picture>
                <source
                    v-if="phone"
                    media="(max-width: 600px)"
                    :srcset="phoneSrc"
                    :width="phone[0]"
                    :height="phone[1]"
                >
                <img
                    v-zoom-image
                    :src="src"
                    :alt="alt"
                    :width="width"
                    :height="height"
                    :loading="eager ? 'eager' : 'lazy'"
                    class="ms__img"
                >
            </picture>
        </div>
        <figcaption
            v-if="caption"
            class="ms__caption"
        >
            {{ caption }}
        </figcaption>
    </figure>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;

.ms { margin: 0; }

.ms__switch {
    position: absolute;
    top: 3px;
    right: 8px;
    z-index: 1;
    display: inline-flex;
    gap: 2px;
    padding: 2px;
    border-radius: 8px;
    background: mk.ink(8%);
}

.ms__switch--bare {
    top: 10px;
    right: 10px;
    background: color-mix(in srgb, var(--vx-white) 90%, transparent);
    border: 1px solid mk.$hair;
}

// A phone capture fills its width with text, so the switch stands above it there.
@media (max-width: 600px) {
    .ms--phone .ms__switch {
        position: static;
        display: flex;
        width: max-content;
        margin: 8px 8px 4px auto;
    }
}

.ms__opt {
    min-width: 44px;
    min-height: 24px;
    padding: 0 0.6rem;
    font: inherit;
    font-size: 12px;
    font-weight: 600;
    color: var(--vx-fg-muted);
    background: transparent;
    border: 0;
    border-radius: 6px;
    cursor: pointer;

    &[aria-pressed='true'] { color: var(--vx-cream); background: var(--vx-ink); }
    &:focus-visible { outline: 2px solid var(--vx-mint-strong); outline-offset: 1px; }
}

.ms__frame {
    position: relative;
    overflow: hidden;
    border-radius: 12px;
    border: 1px solid mk.$hair;
    background: var(--vx-white);
    box-shadow: mk.$frame-shadow;
    transition: transform 0.25s ease;

    &:hover { transform: translateY(-2px); }
}

.ms__bar {
    display: flex;
    align-items: center;
    gap: 6px;
    height: 30px;
    padding: 0 12px;
    background: var(--vx-ink-05);
}

.ms__dot {
    width: 9px;
    height: 9px;
    border-radius: 50%;
    background: var(--vx-ink-20);
}

.ms__img { display: block; width: 100%; height: auto; }

.ms__caption {
    margin-top: 12px;
    font-size: 14px;
    line-height: 1.55;
    color: var(--vx-fg-muted);
    text-align: center;
}

.ms--on-ink {
    .ms__frame {
        background: var(--vx-ink-3);
        border-color: var(--vx-mint-30);
        box-shadow: 0 26px 70px color-mix(in srgb, var(--vx-black) 45%, transparent);
    }

    .ms__bar { background: var(--vx-ink-2); }
    .ms__dot { background: mk.bone(25%); }
    .ms__switch { background: mk.bone(12%); }
    .ms__opt { color: mk.$on-dark-body; }
    .ms__opt[aria-pressed='true'] { color: var(--vx-ink); background: var(--vx-mint); }
    .ms__caption { color: mk.$on-dark-body; }
}

@media (prefers-reduced-motion: reduce) {
    .ms__frame { transition: none; }
    .ms__frame:hover { transform: none; }
}
</style>
