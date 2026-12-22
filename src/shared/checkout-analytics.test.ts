import { afterEach, describe, expect, it } from 'vitest'
import { products } from './pricing-catalogue'
import { planValueUsd } from './checkout-analytics'
import { CHECKOUT_PLAN_KEY, rememberCheckoutPlan, takeCheckoutPlan } from './ga4-client'

const cataloguePrice = (plan: string): number =>
    Number(products.find(p => p.plan === plan)!.price!.replace(/[^0-9.]/g, ''))

describe('checkout analytics', () => {
    afterEach(() => sessionStorage.clear())

    it('remembers the checkout plan once', () => {
        rememberCheckoutPlan('pro')
        expect(sessionStorage.getItem(CHECKOUT_PLAN_KEY)).toBe('pro')
        expect(takeCheckoutPlan()).toBe('pro')
        expect(takeCheckoutPlan()).toBeNull()
    })

    it('takes the value from the config tier', () => {
        expect(planValueUsd('pro', [{ slug: 'pro', price_cents: 2000 }])).toBe(20)
    })

    it('uses the catalogue price for Business unless the config marks its price sold', () => {
        expect(planValueUsd('teams', [{ slug: 'teams', price_cents: 25000 }])).toBe(cataloguePrice('teams'))
        expect(planValueUsd('teams', [{ slug: 'teams', price_cents: 45000, sold: true }])).toBe(450)
    })

    it('falls back to the catalogue without config, and has no value for an unknown or missing plan', () => {
        expect(planValueUsd('pro')).toBe(cataloguePrice('pro'))
        expect(planValueUsd('nope')).toBeUndefined()
        expect(planValueUsd(null)).toBeUndefined()
    })
})
