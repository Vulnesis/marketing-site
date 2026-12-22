// Plan entitlement helper for gating tier-restricted UI.
//
// Tiers: community < pro < teams < enterprise. `locked` (and `isPro`) are the
// original binary Pro helpers kept for back-compat. `locked` is true ONLY for
// a signed-in non-Pro user; anonymous visitors (e.g. the public Safe Patching
// marketing demo) are deliberately NOT locked so curated demos keep rendering.
// The tier-aware additions (`plan`, `meetsPlan`, `rank`) power the shared plan
// components (PlanGate / PlanExplainer / PlanPip / UpgradeCta).
import { computed } from 'vue'
import { useVdbAuthStore } from '@/stores/vdb-auth'
import type { TierKey } from '@shared/pricing-catalogue'
import { planMeets, planRank, tierLabels } from '@shared/plan-features'

const PRO_PLANS = ['pro', 'teams', 'enterprise']

export function useEntitlement() {
    const auth = useVdbAuthStore()
    const isAuthenticated = computed(() => auth.isAuthenticated)
    const plan = computed<TierKey>(() => (auth.plan || 'community') as TierKey)
    const isPro = computed(() => auth.isAuthenticated && PRO_PLANS.includes(auth.plan))
    const locked = computed(() => auth.isAuthenticated && !isPro.value)
    const rank = computed(() => planRank(plan.value))

    /** Whether the signed-in user meets a minimum tier. Anonymous never does. */
    function meetsPlan(min: TierKey): boolean {
        return auth.isAuthenticated && planMeets(plan.value, min)
    }

    /**
     * Gate state for a section requiring `min`:
     *   - 'granted'   → user meets the tier (show real data + granted pip)
     *   - 'locked'    → signed in but below the tier (blurred sample + upgrade)
     *   - 'anonymous' → not signed in (blurred sample + sign-in / see-plans)
     */
    function gateState(min: TierKey): 'granted' | 'locked' | 'anonymous' {
        if (!auth.isAuthenticated) return 'anonymous'

        return planMeets(plan.value, min) ? 'granted' : 'locked'
    }

    /** Display label for a tier (from the pricing catalogue). */
    function tierLabel(tier: TierKey): string {
        return tierLabels[tier] ?? tier
    }

    return { isAuthenticated, plan, isPro, locked, rank, meetsPlan, gateState, tierLabel }
}
