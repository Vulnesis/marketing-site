<script setup lang="ts">
import { useGA4 } from '@/shared/ga4-client'

const ga4 = useGA4()
</script>

<template>
    <section id="cta" class="vdb-cta-banner">
        <VContainer>
            <div class="vdb-cta-banner__inner">
                <h2 class="vdb-cta-banner__heading">
                    Get your API key in 60 seconds.
                </h2>
                <p class="vdb-cta-banner__sub">
                    Email address. Verify. Start querying. No sales call required.
                </p>
                <div class="vdb-cta-banner__actions">
                    <RouterLink to="/resolve/register" class="vdb-cta-banner__btn vdb-cta-banner__btn--primary" @click="ga4.trackInteraction('vdb_cta_click', 'conversion', 'get_free_api_key')">
                        Get free API key →
                    </RouterLink>
                    <a href="https://api-vdb.vulnes.is/v2/spec/ui" target="_blank" rel="noopener noreferrer" class="vdb-cta-banner__btn vdb-cta-banner__btn--secondary" @click="ga4.trackInteraction('vdb_cta_click', 'engagement', 'api_reference')">
                        View API Reference →
                    </a>
                </div>
            </div>
        </VContainer>
    </section>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;

// The CTA banner is an ink band in both themes, so it uses the non-flipping brand tokens.
$dark: var(--vx-ink-2);
$teal: var(--vx-mint);
$cyan: var(--vx-mint);

.vdb-cta-banner {
    background:
        radial-gradient(ellipse 80% 60% at 30% 50%, color-mix(in srgb, $cyan 8%, transparent) 0%, transparent 60%),
        radial-gradient(ellipse 60% 50% at 80% 40%, color-mix(in srgb, $cyan 5%, transparent) 0%, transparent 50%),
        $dark;
    padding: 72px 0;
}

.vdb-cta-banner__inner {
    text-align: center;
    max-width: 560px;
    margin: 0 auto;
}

.vdb-cta-banner__heading {
    font-family: mk.$display;
    font-size: clamp(1.8rem, 3vw, 2.4rem);
    font-weight: 700;
    color: var(--vx-white);
    line-height: 1.2;
    margin: 0 0 12px;
}

.vdb-cta-banner__sub {
    font-size: 0.95rem;
    color: rgba(255, 255, 255, 0.55);
    line-height: 1.6;
    margin: 0 0 32px;
}

.vdb-cta-banner__actions {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 12px;
    flex-wrap: wrap;
}

.vdb-cta-banner__btn {
    display: inline-flex;
    align-items: center;
    padding: 12px 24px;
    border-radius: 10px;
    font-size: 0.9rem;
    font-weight: 600;
    text-decoration: none;
    transition: opacity 0.2s ease, transform 0.2s ease;

    &:hover {
        opacity: 0.9;
        transform: translateY(-1px);
    }

    &--primary {
        background: $teal;
        color: var(--vx-ink);
    }

    &--secondary {
        background: rgba(255, 255, 255, 0.08);
        color: var(--vx-white);
        border: 1px solid rgba(255, 255, 255, 0.15);

        &:hover {
            background: rgba(255, 255, 255, 0.12);
        }
    }
}
</style>
