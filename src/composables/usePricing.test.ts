// The live-price overlay never shows Business at a price that is not on sale.
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { PRO_EXTRA_KEY_CENTS, productBySlug } from '@shared/pricing-catalogue'

const http = vi.hoisted(() => ({ get: vi.fn() }))
const startCheckout = vi.hoisted(() => vi.fn())
const push = vi.hoisted(() => vi.fn())

vi.mock('@axios', () => ({ default: http }))
vi.mock('@/stores/vdb-auth', () => ({ useVdbAuthStore: () => ({ startCheckout }) }))
vi.mock('@shared/ga4-client', () => ({ useGA4: () => ({ trackInteraction: vi.fn(), trackConversion: vi.fn(), trackEvent: vi.fn() }) }))
vi.mock('vue-router', () => ({ useRouter: () => ({ push }) }))

import { checkoutProductFor, usePricing } from './usePricing'

const business = () => productBySlug('console-teams')!

const priceOf = async (payload: Record<string, unknown>, slug = 'console-teams') => {
    http.get.mockResolvedValue({ data: payload })
    const p = usePricing()

    await p.loadConfig()

    return p.decorate(productBySlug(slug)!).price
}

beforeEach(() => http.get.mockReset())

describe('usePricing Business overlay', () => {
    it('keeps the catalogue price for a 25000 payload, whichever way the API sends it', async () => {
        expect(business().price).toBe('$450')
        expect(await priceOf({ tiers: [{ slug: 'teams', price_cents: 25000, period: 'month' }] })).toBe('$450')
        expect(await priceOf({ products: [{ slug: 'teams', price_cents: 25000, period: 'month' }] })).toBe('$450')
        expect(await priceOf({ products: [{ slug: 'console-teams', price_cents: 25000, prices: [{ price_cents: 45000, sold: true }] }] })).toBe('$450')
    })

    it('keeps the catalogue price when the API says nothing about what is sold, even at a price that looks right', async () => {
        expect(await priceOf({ tiers: [{ slug: 'teams', price_cents: 45000 }] })).toBe('$450')
    })

    it('overlays Business only when the API marks that exact price as sold', async () => {
        expect(await priceOf({ tiers: [{ slug: 'teams', price_cents: 49900, sold: true, period: 'month' }] })).toBe('$499')
        expect(await priceOf({ products: [{ slug: 'teams', price_cents: 49900, prices: [{ price_cents: 49900, sold: true }] }] })).toBe('$499')
    })

    it('still overlays the other tiers', async () => {
        expect(await priceOf({ tiers: [{ slug: 'pro', price_cents: 2500, period: 'month' }] }, 'console-pro')).toBe('$25')
    })
})

describe('usePricing Pro key price', () => {
    it('reads the extra-key price from the config API', async () => {
        http.get.mockResolvedValue({ data: { tiers: [{ slug: 'pro', price_cents: 2000, period: 'month', per_key_price_cents: 1500 }] } })
        const live = usePricing()

        await live.loadConfig()
        expect(live.perKeyCents.value).toBe(1500)
        expect(live.decorate(productBySlug('console-pro')!).priceDetail).toBe('1 API key, + $15 / key / month')
    })

    it('keeps the catalogue default when the config API sends no key price', async () => {
        http.get.mockResolvedValue({ data: { tiers: [{ slug: 'pro', price_cents: 2000, period: 'month' }] } })
        const offline = usePricing()

        await offline.loadConfig()
        expect(offline.perKeyCents.value).toBe(PRO_EXTRA_KEY_CENTS)
        expect(offline.decorate(productBySlug('console-pro')!).priceDetail).toBe('1 API key, + $15 / key / month')
    })

    it('follows a different price when Stripe reports one', async () => {
        http.get.mockResolvedValue({ data: { tiers: [{ slug: 'pro', price_cents: 2000, period: 'month', per_key_price_cents: 1200 }] } })
        const p = usePricing()

        await p.loadConfig()
        expect(p.perKeyCents.value).toBe(1200)
        expect(p.decorate(productBySlug('console-pro')!).priceDetail).toBe('1 API key, + $12 / key / month')
    })
})

describe('checkoutProductFor', () => {
    it('takes both names of Business, as the register page does', () => {
        expect(checkoutProductFor('business')?.slug).toBe('console-teams')
        expect(checkoutProductFor('teams')?.slug).toBe('console-teams')
        expect(checkoutProductFor('pro')?.slug).toBe('console-pro')
    })

    it('buys nothing for a plan without a checkout', () => {
        for (const raw of ['community', 'enterprise', 'pix_sandbox', 'data-dump', 'nope', '', undefined, null, ['pro']])
            expect(checkoutProductFor(raw), String(raw)).toBeUndefined()
    })
})

describe('runCta signed out', () => {
    it('hands the plan to the register page in the address and stores nothing', async () => {
        startCheckout.mockResolvedValue({ error: 'auth_required' })
        await usePricing().runCta(business())
        expect(startCheckout).toHaveBeenCalledWith('teams', window.location.origin)
        expect(push).toHaveBeenCalledWith('/resolve/register?plan=teams')
        expect(localStorage.length).toBe(0)
    })
})
