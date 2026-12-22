<script setup lang="ts">
import { useGA4 } from '@shared/ga4-client'
import MkHero from '@/components/marketing/mk-hero.vue'
import type { CiCdPlatformMeta } from './platforms'

interface Props {
    platform: CiCdPlatformMeta
}

defineProps<Props>()

const ga4 = useGA4()
const onCta = (e: Event): void => ga4.trackCtaClick('integration_tutorial_hero', e)
</script>

<template>
    <MkHero
        class="tut-hero"
        @click="onCta"
        :lede="platform.tagline"
    >
        <template #eyebrow>
            <div class="tut-hero__top">
                <span class="tut-hero__icon-wrap">
                    <img
                        :src="platform.icon"
                        :alt="platform.name"
                        class="tut-hero__icon"
                        loading="eager"
                    />
                </span>
                <nav
                    class="tut-hero__breadcrumb"
                    aria-label="Breadcrumb"
                >
                    <RouterLink to="/integrations" class="tut-hero__breadcrumb-link">Integrations</RouterLink>
                    <span class="tut-hero__breadcrumb-sep" aria-hidden="true">/</span>
                    <span class="tut-hero__breadcrumb-current">{{ platform.name }}</span>
                </nav>
            </div>
        </template>
        <template #title>
            <span class="tut-hero__headline-white">{{ platform.name }}</span>
            <br>
            <em class="tut-hero__headline-cyan">integration guide</em>
        </template>
        <template #actions>
            <a href="#quickstart" class="tut-hero__cta tut-hero__cta--primary mk-hero-btn mk-hero-btn--sand">
                Quick start &darr;
            </a>
            <RouterLink to="/request-a-demo" class="tut-hero__cta tut-hero__cta--secondary mk-hero-btn mk-hero-btn--mint">
                Request a demo &rarr;
            </RouterLink>
        </template>
    </MkHero>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;

.tut-hero__top {
    display: flex;
    align-items: center;
    gap: 16px;
    margin-bottom: 24px;
}

// The platform's own mark keeps its colours, so it sits on a white tile.
.tut-hero__icon-wrap {
    flex-shrink: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 56px;
    height: 56px;
    padding: 10px;
    border-radius: 14px;
    background: var(--vx-white);
}

.tut-hero__icon {
    width: 100%;
    height: 100%;
    object-fit: contain;
}

.tut-hero__breadcrumb {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 8px;
    font-family: mk.$mono;
    font-size: 12px;
    letter-spacing: 0.12em;
    text-transform: uppercase;
}

.tut-hero__breadcrumb-link {
    color: var(--vx-mint);
    text-decoration: none;

    &:hover { color: var(--vx-cream); }
}

.tut-hero__breadcrumb-sep { color: mk.$on-dark-faint; }
.tut-hero__breadcrumb-current { color: mk.$on-dark-body; }
</style>
