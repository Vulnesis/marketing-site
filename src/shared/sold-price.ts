// Business is sold at the catalogue price. The config API can still report the
// price Stripe holds as the product default, which may be the earlier price that
// is no longer sold, so a live Business price is shown only when the payload says
// it is the price on sale. Anything else keeps the catalogue price.

/** What a tier or product in GET /v1/config can say about which price is on sale. */
export interface SoldPriceClaim {
    sold?: boolean
    price_cents?: number | null
    prices?: { price_cents?: number | null; sold?: boolean }[]
}

/** True when the payload marks the price it reports as sold (itself, or an entry in `prices` with the same amount). */
export const isSoldPrice = (c: SoldPriceClaim): boolean => {
    if (c.sold === true) return true

    return Array.isArray(c.prices) && c.prices.some(p => p.sold === true && p.price_cents != null && p.price_cents === c.price_cents)
}
