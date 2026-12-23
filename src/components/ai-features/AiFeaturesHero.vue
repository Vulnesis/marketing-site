<script setup lang="ts">
// The /features/ai hero: what the features do, and a plan picker that shows
// which of them each plan includes.
import { computed, ref } from 'vue'
import { AI_PLANS, HERO_FEATURES } from '@shared/ai-features-copy'
import { useGA4 } from '@shared/ga4-client'

const ga4 = useGA4()
const plan = ref(0)

const rows = computed(() => HERO_FEATURES.map(f => {
    const included = f.from <= plan.value

    return {
        key: f.what,
        what: f.then && plan.value > f.from ? f.then : f.what,
        included,
        label: included ? 'Included' : f.lockedLabel ?? AI_PLANS[f.from],
    }
}))

const pick = (i: number): void => {
    plan.value = i
    ga4.trackInteraction('feature_interaction', 'engagement', `ai_features_plan_${AI_PLANS[i].toLowerCase()}`)
}

const track = (target: string): void => {
    ga4.trackInteraction('cta_click', 'engagement', `ai_features_hero_${target}`)
}
</script>

<template>
    <section
        class="aih"
        data-band="hero"
    >
        <div class="aih__wrap">
            <div class="aih__copy">
                <p class="aih__eyebrow">
                    AI features
                </p>
                <h1 class="aih__title">
                    Secure your coding agents and govern every model call
                </h1>
                <p class="aih__lede">
                    Block malicious packages, redact personal data before it reaches a provider, turn findings into pull requests, and report on the AI you run. Free to start on the Community plan.
                </p>
                <div class="aif-actions">
                    <RouterLink
                        to="/resolve/register"
                        class="aif-btn aif-btn--gold"
                        @click="track('start_free')"
                    >
                        Start free
                    </RouterLink>
                    <a
                        href="#plans"
                        class="aif-btn aif-btn--line"
                        @click="track('compare_plans')"
                    >Compare plans</a>
                </div>
            </div>
            <div class="picker">
                <h2 class="picker__title">
                    What you get on each plan
                </h2>
                <div
                    role="group"
                    aria-label="Plan"
                    class="picker__plans"
                >
                    <button
                        v-for="(p, i) in AI_PLANS"
                        :key="p"
                        type="button"
                        class="picker__plan"
                        :aria-pressed="plan === i"
                        @click="pick(i)"
                    >
                        {{ p }}
                    </button>
                </div>
                <ul
                    class="picker__rows"
                    aria-live="polite"
                >
                    <li
                        v-for="r in rows"
                        :key="r.key"
                        class="picker__row"
                        :class="{ 'picker__row--in': r.included }"
                    >
                        <svg
                            aria-hidden="true"
                            width="22"
                            height="22"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            :stroke-width="r.included ? 2.6 : 1.8"
                            stroke-linecap="round"
                            stroke-linejoin="round"
                        ><path :d="r.included ? 'M4 12.5l5 5L20 6.5' : 'M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 0 1 7 0v3'" /></svg>
                        <span class="picker__what">{{ r.what }}</span>
                        <span class="picker__label">{{ r.label }}</span>
                    </li>
                </ul>
            </div>
        </div>
    </section>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;
@use "@styles/ai-features" as aif;

.aih {
    @include aif.buttons;

    padding: 88px 0 104px;
    background: var(--vx-ink);
    color: var(--vx-bone);

    @media (max-width: mk.$bp-sm) { padding: 72px 0; }
}

.aih__wrap {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 56px;
    max-width: 1360px;
    margin: 0 auto;
    padding: 0 40px;

    @media (max-width: mk.$bp-sm) { padding: 0 16px; }
}

.aih__copy {
    display: flex;
    flex: 1 1 440px;
    flex-direction: column;
    gap: 24px;
    min-width: 0;
}

.aih__eyebrow {
    margin: 0;
    font-family: mk.$mono;
    font-size: 12px;
    line-height: 1.4;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: var(--vx-mint);
}

.aih__title {
    margin: 0;
    font-family: mk.$display;
    font-size: 66px;
    font-weight: 400;
    line-height: 1.04;
    text-wrap: balance;
    color: var(--vx-white);

    @media (max-width: mk.$bp-sm) { font-size: 44px; }
}

.aih__lede {
    max-width: 46ch;
    margin: 0;
    font-size: 18px;
    line-height: 1.6;
    color: mk.$on-dark-body;
}

.picker {
    display: flex;
    flex: 1 1 560px;
    flex-direction: column;
    gap: 12px;
    box-sizing: border-box;
    min-width: 0;
    padding: 28px;
    border: 1px solid var(--vx-mint-20);
    border-radius: 20px;
    background: var(--vx-ink-2);

    @media (max-width: mk.$bp-sm) { flex-basis: 100%; padding: 18px; }
}

.picker__title {
    margin: 0;
    font-family: mk.$sans;
    font-size: 17px;
    font-weight: 600;
    line-height: 1.4;
    color: var(--vx-cream);
}

.picker__plans {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 4px;
    padding: 4px;
    border-radius: 10px;
    background: var(--vx-ink);

    @media (max-width: mk.$bp-sm) { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}

.picker__plan {
    min-height: 44px;
    padding: 0 6px;
    border: 0;
    border-radius: 8px;
    background: transparent;
    font: inherit;
    font-size: 14px;
    font-weight: 600;
    color: var(--vx-bone);
    cursor: pointer;

    &:hover { background: var(--vx-mint-12); }
    &[aria-pressed='true'] { background: var(--vx-mint); color: var(--vx-ink); }
    &:focus-visible { outline: 2px solid var(--vx-mint); outline-offset: 3px; }
}

.picker__rows {
    margin: 8px 0 0;
    padding: 0;
    list-style: none;
}

.picker__row {
    display: grid;
    grid-template-columns: 24px minmax(0, 1fr) auto;
    align-items: center;
    gap: 14px;
    box-sizing: border-box;
    min-height: 48px;
    padding: 8px 0;
    border-top: 1px solid var(--vx-hairline-on-dark);
    color: mk.bone(70%);

    &--in {
        color: var(--vx-mint);

        .picker__what { color: var(--vx-cream); }
    }
}

.picker__what {
    font-size: 15px;
    font-weight: 500;
    line-height: 1.35;
}

.picker__label {
    font-size: 13px;
    font-weight: 600;
}
</style>
