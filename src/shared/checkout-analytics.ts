// The value GA4 reports with a plan checkout and purchase.
//
// The value is the plan's monthly price from GET /v1/config, or the catalogue
// price when the config has no sold price for it (the same rule the pricing page
// uses for Business). The plan itself is remembered across the Stripe round trip
// by rememberCheckoutPlan in ga4-client.ts.

import { products } from './pricing-catalogue'
import { isSoldPrice, type SoldPriceClaim } from './sold-price'

/** A tier from GET /v1/config, as far as the value needs it. */
export interface ConfigTierPrice extends SoldPriceClaim {
    slug: string
}

// The catalogue price for a plan key ("$450" -> 450), undefined when it is not a number.
function cataloguePriceUsd(plan: string): number | undefined {
    const price = products.find(p => p.plan === plan)?.price
    const n = price ? Number(price.replace(/[^0-9.]/g, '')) : Number.NaN

    return Number.isFinite(n) && n > 0 ? n : undefined
}

/**
 * The monthly price in USD for a plan key (`pro`, `teams`), from the config
 * tiers when they carry a sold price, else from the catalogue. Business (`teams`)
 * uses the live price only when the payload marks it as sold.
 */
export function planValueUsd(plan: string | null | undefined, tiers: ConfigTierPrice[] = []): number | undefined {
    if (!plan) return undefined
    const tier = tiers.find(t => t.slug === plan)
    const cents = tier?.price_cents

    if (tier && cents != null && cents > 0 && (plan !== 'teams' || isSoldPrice(tier))) return cents / 100

    return cataloguePriceUsd(plan)
}
