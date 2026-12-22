<script setup lang="ts">
import { useGA4 } from '@shared/ga4-client'

const ga4 = useGA4()
const onCta = (e: Event): void => ga4.trackCtaClick('stix_integration_cta', e)
</script>

<template>
    <section class="stix-cta" @click="onCta">
        <VContainer>
            <div class="stix-cta__inner">
                <p class="stix-cta__eyebrow">Beyond the feeds</p>
                <h2 class="stix-cta__heading">The same intelligence runs Malscan and the Package Firewall.</h2>
                <p class="stix-cta__sub">
                    These indicators come from the supply-chain malware campaigns Vulnesis tracks. The Malscan engine
                    matches them against dependencies already installed on disk; the Package Firewall blocks the
                    packages that carry them at install time.
                </p>
                <div class="stix-cta__actions">
                    <RouterLink to="/articles/announcing-malscan" class="stix-cta__btn stix-cta__btn--primary">
                        Read the Malscan announcement
                    </RouterLink>
                    <RouterLink to="/resolve/register" class="stix-cta__btn stix-cta__btn--secondary">
                        Register to get a free API key
                    </RouterLink>
                    <RouterLink to="/articles/malware-intelligence" class="stix-cta__link">
                        Browse the campaigns behind the feeds →
                    </RouterLink>
                </div>
            </div>
        </VContainer>
    </section>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;

.stix-cta {
    background: linear-gradient(180deg, var(--vx-ink-2) 0%, var(--vx-ink) 100%);
    padding: 72px 0;
}

.stix-cta__inner {
    max-width: 760px;
    margin: 0 auto;
    text-align: center;
}

.stix-cta__eyebrow {
    font-family: mk.$mono;
    font-size: 0.7rem;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.14em;
    color: var(--vx-mint);
    margin: 0 0 12px;
}

.stix-cta__heading {
    font-family: mk.$display;
    font-size: clamp(1.7rem, 3.5vw, 2.3rem);
    font-weight: 400;
    color: var(--vx-cream);
    margin: 0 0 16px;
    line-height: 1.2;
}

.stix-cta__sub {
    font-size: 1rem;
    line-height: 1.7;
    color: rgba(255, 255, 255, 0.7);
    margin: 0 0 28px;
}

.stix-cta__actions {
    display: flex;
    justify-content: center;
    align-items: center;
    gap: 16px;
    flex-wrap: wrap;
}

.stix-cta__btn {
    display: inline-flex;
    align-items: center;
    padding: 11px 24px;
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

.stix-cta__link {
    color: rgba(255, 255, 255, 0.75);
    font-size: 0.9rem;
    text-decoration: none;
    border-bottom: 1px solid rgba(255, 255, 255, 0.25);

    &:hover { color: var(--vx-mint); }
}
</style>
