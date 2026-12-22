<script setup lang="ts">
import { getOtherPlatforms, getPrimaryPlatforms } from './platforms'
import type { CiCdPlatformMeta } from './platforms'

interface Props {
    currentSlug: string
}

const props = defineProps<Props>()

const related = computed<CiCdPlatformMeta[]>(() => {
    const primary = getPrimaryPlatforms().filter(p => p.routeSlug !== props.currentSlug)
    const others = getOtherPlatforms(props.currentSlug).filter(p => p.tier === 'secondary')

    return [...primary, ...others].slice(0, 8)
})
</script>

<template>
    <section
        class="tut-related mk-section"
        data-band="cream"
    >
        <div class="mk-wrap">
            <div class="tut-related__header">
                <p class="tut-related__label mk-ey">Other integrations</p>
                <h2 class="tut-related__heading mk-h2">Explore more platforms</h2>
            </div>
            <div class="tut-related__grid">
                <RouterLink
                    v-for="platform in related"
                    :key="platform.routeSlug"
                    :to="`/integrations/${platform.routeSlug}`"
                    class="tut-related__card"
                >
                    <img
                        :src="platform.icon"
                        :alt="platform.name"
                        class="tut-related__logo"
                        loading="lazy"
                    />
                    <span class="tut-related__name">{{ platform.name }}</span>
                    <VIcon icon="mdi-arrow-right" size="14" class="tut-related__arrow" />
                </RouterLink>
            </div>
            <div class="tut-related__all">
                <RouterLink to="/integrations" class="tut-related__all-link mk-lk">
                    View all 26 CI/CD integrations &rarr;
                </RouterLink>
            </div>
        </div>
    </section>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;

@include mk.section;
@include mk.wrap;
@include mk.type;

.tut-related__header {
    margin: 0 0 40px;
}

.tut-related__grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
    gap: 16px;
    margin-bottom: 32px;
}

.tut-related__card {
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

        .tut-related__arrow { opacity: 1; }
    }

    &:focus-visible { outline: 2px solid var(--vx-mint-strong); outline-offset: 3px; }

    @media (prefers-reduced-motion: reduce) {
        transition: none;

        &:hover { transform: none; }
    }
}

.tut-related__logo {
    width: 28px;
    height: 28px;
    object-fit: contain;
    flex-shrink: 0;
}

.tut-related__name {
    flex: 1;
    font-size: 15px;
    font-weight: 600;
    color: var(--vx-ink);
}

.tut-related__arrow {
    color: var(--vx-mint-strong);
    opacity: 0;
    transition: opacity 0.2s ease;
}

.tut-related__all {
    text-align: center;
}
</style>
