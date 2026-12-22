<script setup lang="ts">
// The "Request a demo" button from the home page hero, shared so every marketing
// page that shows it uses the same look. It is a real link to /request-a-demo with
// real text (it can be opened in a new tab and a keyboard user sees its focus), drawn like
// the old image: a sand-to-mint label with the Vulnesis mark on an offset mint tab.
// It records the click against the page that carries it.
import { useGA4 } from '@shared/ga4-client'

interface Props {
    location?: string
}

const props = withDefaults(defineProps<Props>(), {
    location: 'homepage_cta',
})

const ga4 = useGA4()

const track = (): void => {
    ga4.trackInteraction('demo_page_navigated', 'engagement', props.location)
}
</script>

<template>
    <RouterLink
        to="/request-a-demo"
        class="hero-cta"
        @click="track"
    >
        <span class="hero-cta__label">Request a demo</span>
        <span class="hero-cta__tab" aria-hidden="true">
            <span class="hero-cta__mark" />
        </span>
    </RouterLink>
</template>

<style scoped lang="scss">
// The label is 62px tall, the height of the outlined hero buttons beside it, so a
// row aligned on its bottom edge sits level. The tab rises above its top right corner.
.hero-cta {
    position: relative;
    display: inline-block;
    padding: 40px 34px 0 0;
    text-decoration: none;
    line-height: 0;
    transition: filter 0.25s ease, transform 0.2s ease;

    &:hover {
        filter: brightness(1.06) drop-shadow(0 4px 16px rgba(255, 196, 0, 0.45));
        transform: translateY(-2px);
    }

    &:focus-visible {
        outline: 2px solid var(--vx-mint);
        outline-offset: 4px;
        border-radius: 12px;
    }
}

.hero-cta__label {
    display: inline-flex;
    align-items: center;
    box-sizing: border-box;
    height: 62px;
    padding: 0 30px;
    border-radius: 10px;
    border: 1px solid rgba(5, 8, 13, 0.18);
    background: linear-gradient(90deg, var(--vx-sand) 0%, color-mix(in srgb, var(--vx-sand) 55%, var(--vx-mint)) 60%, var(--vx-mint) 100%);
    color: var(--vx-ink);
    font-size: 20px;
    font-weight: 500;
    line-height: 1.1;
    white-space: nowrap;
}

.hero-cta__tab {
    position: absolute;
    top: 0;
    right: 0;
    width: 44px;
    height: 44px;
    border-radius: 8px;
    border: 1px solid rgba(5, 8, 13, 0.18);
    background: linear-gradient(135deg, color-mix(in srgb, var(--vx-mint) 70%, white), var(--vx-mint));
    display: flex;
    align-items: center;
    justify-content: center;
}

.hero-cta__mark {
    width: 22px;
    height: 22px;
    background-color: var(--vx-ink);
    -webkit-mask-image: url('/images/vulnesis-logo-white.svg');
    mask-image: url('/images/vulnesis-logo-white.svg');
    -webkit-mask-size: contain;
    mask-size: contain;
    -webkit-mask-repeat: no-repeat;
    mask-repeat: no-repeat;
    -webkit-mask-position: center;
    mask-position: center;
}

@media (max-width: 640px) {
    .hero-cta__label {
        height: 52px;
        padding: 0 22px;
        font-size: 17px;
    }
}

@media (prefers-reduced-motion: reduce) {
    .hero-cta {
        transition: none;

        &:hover { transform: none; }
    }
}
</style>
