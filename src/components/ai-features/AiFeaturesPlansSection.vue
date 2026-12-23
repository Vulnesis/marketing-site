<script setup lang="ts">
// Every feature on the page by plan (#plans). It names plans, never prices:
// /pricing has those.
import MkBand from '@/components/marketing/mk-band.vue'
import { AI_PLANS, PLAN_ROWS } from '@shared/ai-features-copy'
import { useGA4 } from '@shared/ga4-client'

const ga4 = useGA4()

const trackPricing = (): void => {
    ga4.trackInteraction('cross_link_click', 'navigation', 'ai_features:/pricing')
}
</script>

<template>
    <MkBand id="plans">
        <div class="plans">
            <div class="aif-head-row">
                <div class="aif-head">
                    <span class="mk-ey">Plans</span>
                    <h2 class="mk-h2">
                        What each plan includes
                    </h2>
                    <p class="mk-lede">
                        Every plan includes everything in the plan before it.
                    </p>
                </div>
                <RouterLink
                    to="/pricing"
                    class="aif-btn aif-btn--ink"
                    @click="trackPricing"
                >
                    See the pricing page
                </RouterLink>
            </div>
            <div
                class="plans__scroll"
                tabindex="0"
                role="region"
                aria-label="AI features by plan"
            >
                <table class="plans__table">
                    <thead>
                        <tr>
                            <th scope="col">
                                What you get
                            </th>
                            <th
                                v-for="p in AI_PLANS"
                                :key="p"
                                scope="col"
                            >
                                {{ p }}
                            </th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr
                            v-for="r in PLAN_ROWS"
                            :key="r.what"
                        >
                            <th scope="row">
                                {{ r.what }}
                            </th>
                            <td
                                v-for="(c, i) in r.cells"
                                :key="AI_PLANS[i]"
                            >
                                <span
                                    v-if="c === true"
                                    class="plans__yes"
                                >
                                    <svg
                                        aria-hidden="true"
                                        width="18"
                                        height="18"
                                        viewBox="0 0 18 18"
                                        fill="none"
                                        stroke="currentColor"
                                        stroke-width="2.4"
                                        stroke-linecap="round"
                                        stroke-linejoin="round"
                                    ><path d="M3.500 9.500l3.700 3.700L14.500 5.500" /></svg>
                                    <span>Included</span>
                                </span>
                                <span
                                    v-else-if="c === false"
                                    class="plans__no"
                                >Not included</span>
                                <template v-else>
                                    {{ c }}
                                </template>
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>
            <p class="mk-body plans__note">
                Belai and Keleustes are open source and need no plan. pkg.go.dev API and AUR are free in the Package Firewall on every plan. A Keleustes Sandbox can be added to any plan.
            </p>
        </div>
    </MkBand>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;
@use "@styles/ai-features" as aif;

.plans { @include aif.section; }

.plans .plans__note { font-size: 15px; }

.plans__scroll {
    overflow-x: auto;
    border: 1px solid mk.$hair;
    border-radius: 14px;
    background: var(--vx-white);

    &:focus-visible { outline: 2px solid var(--vx-mint-strong); outline-offset: 3px; }
}

.plans__table {
    width: 100%;
    min-width: 860px;
    border-collapse: collapse;
    font-size: 15px;
    line-height: 1.4;
    text-align: left;

    th,
    td {
        width: 16%;
        padding: 15px 20px;
        border-bottom: 1px solid mk.$hair-soft;
        text-align: left;
    }

    th:first-child { width: 36%; }

    thead th {
        padding-block: 18px;
        background: mk.ink(6%);
        font-weight: 600;

        &:nth-child(2) { background: var(--vx-sand); }
    }

    tbody {
        th { font-weight: 500; }
        td:nth-child(2) { background: color-mix(in srgb, var(--vx-sand) 20%, var(--vx-white)); }

        tr:last-child > * { border-bottom: 0; }
    }
}

.plans__yes {
    display: flex;
    align-items: center;
    gap: 8px;
    font-weight: 600;

    svg { flex-shrink: 0; color: mk.$mint-on-light; }
}

.plans__no { color: var(--vx-fg-muted); }
</style>
