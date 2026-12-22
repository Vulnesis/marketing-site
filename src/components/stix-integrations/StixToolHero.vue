<script setup lang="ts">
import { useGA4 } from '@shared/ga4-client'
import type { StixToolMeta } from './stix-tools'

interface Props {
    tool: StixToolMeta
}

defineProps<Props>()

const ga4 = useGA4()
const onCta = (e: Event): void => ga4.trackCtaClick('stix_integration_hero', e)
</script>

<template>
    <section class="stix-hero" @click="onCta">
        <VContainer>
            <div class="stix-hero__breadcrumb">
                <RouterLink to="/integrations" class="stix-hero__breadcrumb-link">Integrations</RouterLink>
                <span class="stix-hero__breadcrumb-sep">/</span>
                <RouterLink to="/integrations/stix" class="stix-hero__breadcrumb-link">STIX Feeds</RouterLink>
                <span class="stix-hero__breadcrumb-sep">/</span>
                <span class="stix-hero__breadcrumb-current">{{ tool.name }}</span>
            </div>

            <div class="stix-hero__inner">
                <div class="stix-hero__icon-wrap">
                    <VIcon :icon="tool.icon" size="38" class="stix-hero__icon" />
                </div>
                <div>
                    <span class="stix-hero__chip">{{ tool.category }} · free STIX 2.1 feeds · 15-min refresh</span>
                    <h1 class="stix-hero__headline">
                        <span class="stix-hero__headline-white">{{ tool.name }}</span>
                        <br>
                        <span class="stix-hero__headline-cyan">STIX feed integration</span>
                    </h1>
                    <p class="stix-hero__sub">{{ tool.tagline }}</p>

                    <div class="stix-hero__ctas">
                        <a href="#setup" class="stix-hero__cta stix-hero__cta--primary">
                            Set it up &darr;
                        </a>
                        <RouterLink to="/articles/announcing-malscan" class="stix-hero__cta stix-hero__cta--secondary">
                            About the feeds &rarr;
                        </RouterLink>
                    </div>
                </div>
            </div>
        </VContainer>
    </section>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;

.stix-hero {
    background:
        radial-gradient(ellipse 80% 60% at 20% 80%, mk.mint(6%) 0%, transparent 60%),
        radial-gradient(ellipse 60% 50% at 80% 30%, mk.mint(4%) 0%, transparent 50%),
        var(--vx-ink-2);
    padding: 48px 0 72px;
}

.stix-hero__breadcrumb {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 32px;
    font-size: 0.82rem;
}

.stix-hero__breadcrumb-link {
    color: rgba(255, 255, 255, 0.5);
    text-decoration: none;
    transition: color 0.15s ease;

    &:hover { color: var(--vx-mint); }
}

.stix-hero__breadcrumb-sep {
    color: rgba(255, 255, 255, 0.25);
}

.stix-hero__breadcrumb-current {
    color: rgba(255, 255, 255, 0.8);
}

.stix-hero__inner {
    display: flex;
    align-items: flex-start;
    gap: 32px;

    @media (max-width: 600px) {
        flex-direction: column;
        gap: 20px;
    }
}

.stix-hero__icon-wrap {
    flex-shrink: 0;
    width: 72px;
    height: 72px;
    background: var(--vx-white);
    border-radius: 16px;
    display: flex;
    align-items: center;
    justify-content: center;

    @media (max-width: 600px) {
        width: 56px;
        height: 56px;
        border-radius: 12px;
    }
}

.stix-hero__icon {
    color: var(--vx-ink);
}

.stix-hero__chip {
    font-family: mk.$mono;
    display: inline-block;
    font-size: 0.7rem;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.12em;
    color: var(--vx-mint);
    border: 1px solid mk.mint(30%);
    border-radius: 100px;
    padding: 4px 12px;
    margin-bottom: 16px;
}

.stix-hero__headline {
    font-family: mk.$display;
    font-size: clamp(2rem, 4vw, 3rem);
    font-weight: 400;
    line-height: 1.1;
    margin: 0 0 16px;
}

.stix-hero__headline-white { color: var(--vx-white); }
.stix-hero__headline-cyan { color: var(--vx-mint); }

.stix-hero__sub {
    font-size: 1rem;
    color: rgba(255, 255, 255, 0.6);
    line-height: 1.6;
    max-width: 540px;
    margin: 0 0 28px;
}

.stix-hero__ctas {
    display: flex;
    align-items: center;
    gap: 12px;
    flex-wrap: wrap;
}

.stix-hero__cta {
    display: inline-flex;
    align-items: center;
    padding: 10px 22px;
    border-radius: 10px;
    font-size: 0.88rem;
    font-weight: 600;
    text-decoration: none;
    transition: opacity 0.2s ease, transform 0.2s ease;

    &:hover {
        opacity: 0.9;
        transform: translateY(-1px);
    }

    &--primary {
        background: var(--vx-mint);
        color: var(--vx-ink);
    }

    &--secondary {
        background: rgba(255, 255, 255, 0.08);
        color: var(--vx-white);
        border: 1px solid rgba(255, 255, 255, 0.15);

        &:hover { background: rgba(255, 255, 255, 0.12); }
    }
}
</style>
