<script setup lang="ts">
import MkBand from '@/components/marketing/mk-band.vue'
import { getRelatedTools } from './tools'

interface Props {
    currentSlug: string
}

const props = defineProps<Props>()

const related = computed(() => getRelatedTools(props.currentSlug))

const iconPath = (slug: string): string => `/icons/tools/${slug}.svg`
</script>

<template>
    <MkBand class="sast-related">
        <div class="sast-related__header">
            <p class="sast-related__label">Related tools</p>
            <h2 class="sast-related__heading">More SAST tools</h2>
        </div>

        <div class="sast-related__grid">
            <RouterLink
                v-for="tool in related"
                :key="tool.slug"
                :to="`/tools/${tool.slug}`"
                class="sast-related__card"
            >
                <img
                    :src="iconPath(tool.iconSlug)"
                    :alt="tool.name"
                    class="sast-related__logo"
                    loading="lazy"
                />
                <span class="sast-related__name">{{ tool.name }}</span>
                <VIcon icon="mdi-arrow-right" size="14" class="sast-related__arrow" />
            </RouterLink>
        </div>

        <div class="sast-related__all">
            <RouterLink to="/integrations" class="sast-related__all-link">
                View all integrations &rarr;
            </RouterLink>
        </div>
    </MkBand>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;

.sast-related__header {
    margin: 0 0 40px;
}

.sast-related__label {
    font-family: mk.$mono;
    font-size: 12px;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    line-height: 1.4;
    color: mk.$mint-on-light;
    margin: 0;
}

.sast-related__heading {
    font-family: mk.$display;
    font-weight: 400;
    font-size: 52px;
    line-height: 1.04;
    color: var(--vx-ink);
    margin: 14px 0 0;

    @media (max-width: mk.$bp-md) { font-size: 42px; }
    @media (max-width: mk.$bp-sm) { font-size: 34px; }
}

.sast-related__grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
    gap: 16px;
    margin-bottom: 32px;
}

.sast-related__card {
    display: flex;
    align-items: center;
    gap: 12px;
    background: var(--vx-white);
    border: 1px solid mk.$hair-soft;
    border-radius: 14px;
    padding: 16px 18px;
    text-decoration: none;
    transition: transform 0.2s ease, box-shadow 0.2s ease;

    &:hover {
        transform: translateY(-2px);
        box-shadow: var(--shadow-pop);

        .sast-related__arrow { opacity: 1; }
    }

    &:focus-visible { outline: 2px solid var(--vx-mint-strong); outline-offset: 3px; }

    @media (prefers-reduced-motion: reduce) {
        transition: none;

        &:hover { transform: none; }
    }
}

.sast-related__logo {
    width: 28px;
    height: 28px;
    object-fit: contain;
    flex-shrink: 0;
}

.sast-related__name {
    flex: 1;
    font-size: 15px;
    font-weight: 600;
    color: var(--vx-ink);
}

.sast-related__arrow {
    color: var(--vx-mint-strong);
    opacity: 0;
    transition: opacity 0.2s ease;
}

.sast-related__all {
    text-align: center;
}

.sast-related__all-link {
    font-size: 15px;
    font-weight: 600;
    color: mk.$mint-on-light;
    text-decoration: none;

    &:hover { color: var(--vx-ink); }
}
</style>
