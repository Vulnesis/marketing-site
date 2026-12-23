<script setup lang="ts">
import { useGA4 } from '@shared/ga4-client'

const ga4 = useGA4()

const track = (target: string): void => {
    ga4.trackInteraction('cta_click', 'engagement', `ai_features_footer_${target}`)
}
</script>

<template>
    <section
        id="cta"
        class="close"
        data-band="cta"
    >
        <div class="close__wrap">
            <h2 class="close__title">
                Start with the <em>free Community plan</em>
            </h2>
            <div class="aif-actions">
                <RouterLink
                    to="/resolve/register"
                    class="aif-btn aif-btn--gold"
                    @click="track('start_free')"
                >
                    Start free
                </RouterLink>
                <RouterLink
                    to="/request-a-demo"
                    class="aif-btn aif-btn--line"
                    @click="track('demo')"
                >
                    Request a demo
                </RouterLink>
            </div>
        </div>
    </section>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;
@use "@styles/ai-features" as aif;

.close {
    @include aif.buttons;

    padding: 104px 0;
    background: var(--vx-ink);

    @media (max-width: mk.$bp-sm) { padding: 72px 0; }
}

.close__wrap {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 40px;
    max-width: 1360px;
    margin: 0 auto;
    padding: 0 40px;

    @media (max-width: mk.$bp-sm) { padding: 0 16px; }
}

.close__title {
    flex: 1 1 560px;
    margin: 0;
    font-family: mk.$display;
    font-size: 52px;
    font-weight: 400;
    line-height: 1.04;
    text-wrap: balance;
    color: var(--vx-cream);

    em { display: inline-block; font-style: italic; color: var(--vx-mint); }

    @media (max-width: mk.$bp-md) { font-size: 42px; }
    @media (max-width: mk.$bp-sm) { flex-basis: 100%; font-size: 34px; }
}
</style>
