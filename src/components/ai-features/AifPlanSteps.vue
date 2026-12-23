<script setup lang="ts">
// "What each plan adds": one card per plan, each standing a little taller than
// the one before it. Every card says in words how it builds on the last.
import { inject } from 'vue'
import { AI_PLAN_BASE, AI_PLANS, type PlanIcon, type PlanSteps } from '@shared/ai-features-copy'
import { MK_TONE_KEY } from '@shared/marketing-bands'

defineProps<{ steps: PlanSteps }>()

const onInk = inject(MK_TONE_KEY, 'cream') === 'ink'

const ICONS: Record<PlanIcon, string> = {
    shield: 'M12 3l8 3v6c0 4.5-3.2 7.8-8 9-4.8-1.2-8-4.5-8-9V6zM8.500 12l2.500 2.500 4.500-5',
    search: 'M4 11a7 7 0 1 0 14 0a7 7 0 1 0-14 0M16 16l5 5',
    sliders: 'M4 7h9M17 7h3M4 17h3M11 17h9M13 7a2 2 0 1 0 4 0a2 2 0 1 0-4 0M7 17a2 2 0 1 0 4 0a2 2 0 1 0-4 0',
    box: 'M12 3l8 4.500v9L12 21l-8-4.500v-9zM4 7.500l8 4.500 8-4.500M12 12v9',
    laptop: 'M6.500 5h11A1.500 1.500 0 0 1 19 6.500V15H5V6.500A1.500 1.500 0 0 1 6.500 5zM2 19h20',
    servers: 'M5.500 4h13A1.500 1.500 0 0 1 20 5.500V11H4V5.500A1.500 1.500 0 0 1 5.500 4zM4 13h16v5.500a1.500 1.500 0 0 1-1.500 1.500h-13A1.500 1.500 0 0 1 4 18.500zM8 7.500h.01M8 16.500h.01',
    person: 'M6 8a4 4 0 1 0 8 0a4 4 0 1 0-8 0M3 20c.5-4 3-6 7-6 1.500 0 2.800.3 3.800.8M15 18l2.200 2.200L21.500 16',
    gateway: 'M3 12h5M16 12h5M18 9l3 3-3 3M9.500 5h5A1.500 1.500 0 0 1 16 6.500v11a1.500 1.500 0 0 1-1.500 1.500h-5A1.500 1.500 0 0 1 8 17.500v-11A1.500 1.500 0 0 1 9.500 5z',
    list: 'M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01',
    report: 'M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6',
    home: 'M4 11l8-7 8 7M6 9.500V20h12V9.500M10 20v-6h4v6',
}
</script>

<template>
    <div
        class="steps"
        :class="{ 'steps--ink': onInk }"
    >
        <h3 class="steps__title">
            What each plan adds
        </h3>
        <ol class="steps__list">
            <li
                v-for="(s, i) in steps"
                :key="AI_PLANS[i]"
                class="step"
                :class="`step--${i}`"
            >
                <div class="step__top">
                    <span class="step__plan">{{ AI_PLANS[i] }}</span>
                    <svg
                        class="step__icon"
                        aria-hidden="true"
                        width="26"
                        height="26"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        stroke-width="1.8"
                        stroke-linecap="round"
                        stroke-linejoin="round"
                    ><path :d="ICONS[s.icon]" /></svg>
                </div>
                <span class="step__base">{{ AI_PLAN_BASE[i] }}</span>
                <strong class="step__name">{{ s.title }}</strong>
                <span class="step__body">{{ s.body }}</span>
            </li>
        </ol>
    </div>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;

.steps {
    display: flex;
    flex-direction: column;
    gap: 14px;
}

.steps__title {
    margin: 0;
    font-family: mk.$sans;
    font-size: 17px;
    font-weight: 600;
    line-height: 1.3;
    color: var(--vx-ink);
}

.steps__list {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 10px;
    margin: 0;
    padding: 0;
    list-style: none;

    @media (max-width: mk.$bp-md) { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    @media (max-width: mk.$bp-sm) { grid-template-columns: minmax(0, 1fr); }
}

.step {
    display: flex;
    flex-direction: column;
    gap: 10px;
    box-sizing: border-box;
    padding: 20px 22px 24px;
    border: 1px solid mk.$hair-soft;
    border-radius: 14px;
    background: var(--vx-white);
    color: var(--vx-ink);
}

@media (min-width: #{mk.$bp-md + 1px}) {
    .step--0 { margin-top: 72px; }
    .step--1 { margin-top: 48px; }
    .step--2 { margin-top: 24px; }
}

.step__top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
}

.step__plan {
    font-family: mk.$mono;
    font-size: 12px;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: mk.$mint-on-light;
}

.step__icon { flex-shrink: 0; color: var(--vx-mint-strong); }

.step__base {
    font-size: 13px;
    line-height: 1.4;
    color: var(--vx-fg-muted);
}

.step__name {
    font-size: 17px;
    font-weight: 600;
    line-height: 1.3;
}

.step__body {
    font-size: 14px;
    line-height: 1.55;
    color: var(--vx-fg-muted);
}

.steps--ink {
    .steps__title { color: var(--vx-cream); }

    .step {
        background: var(--vx-ink-2);
        border-color: var(--vx-hairline-on-dark);
        color: var(--vx-cream);
    }

    .step__plan,
    .step__icon { color: var(--vx-mint); }

    .step__base,
    .step__body { color: var(--vx-fg-on-dark-soft); }
}

// The free step is the one to try first, so it is filled on both grounds.
.steps .step--0 {
    background: var(--vx-sand);
    border-color: var(--vx-sand);
    color: var(--vx-ink);

    .step__plan,
    .step__icon { color: var(--vx-ink); }

    .step__base,
    .step__body { color: var(--vx-ink-80); }
}
</style>
