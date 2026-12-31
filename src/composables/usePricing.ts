// Pricing data + checkout orchestration shared by the pricing components.
// Fetches live Stripe prices from the config API and overlays them on the
// static catalogue, and routes checkout / register CTAs. Contact / EOI CTAs are
// left to the caller (they are page-level: they open the lead form).

import {
    PRO_EXTRA_KEY_CENTS,
    products as allProducts,
    productBySlug,
    proKeysDetail,
    type PricingProduct,
} from '@shared/pricing-catalogue'
import { planValueUsd, type ConfigTierPrice } from '@shared/checkout-analytics'
import { useGA4 } from '@shared/ga4-client'
import { isSoldPrice } from '@shared/sold-price'
import { useVdbAuthStore } from '@/stores/vdb-auth'
import axios from '@axios'
import { ref } from 'vue'
import { useRouter } from 'vue-router'

type PriceCells = { price?: string; period?: string; priceDetail?: string }

/** The product a /pricing?plan= link buys. Business is sold under that name; its key is teams. */
export function checkoutProductFor(raw: unknown): PricingProduct | undefined {
    const plan = raw === 'business' ? 'teams' : raw

    return allProducts.find(p => p.ctaKind === 'checkout' && p.plan === plan)
}

export function usePricing() {
    const ga4 = useGA4()
    const vdbAuth = useVdbAuthStore()
    const router = useRouter()

    const stripeEnabled = ref(true)
    const checkoutLoading = ref<string | null>(null)
    const checkoutError = ref('')
    const livePrices = ref<Record<string, PriceCells>>({})
    // The config tiers, kept for the checkout event value.
    let configTiers: ConfigTierPrice[] = []

    // The Pro extra-key price, from the config API when it answers. The FAQ and the
    // API keys row of the table read it, as the Pro card's price detail does.
    const perKeyCents = ref<number>(PRO_EXTRA_KEY_CENTS)

    function formatPrice(cents: number): string {
        return `$${Math.floor(cents / 100).toLocaleString()}`
    }

    function priceOverlay(c: { price_cents?: number | null; period?: string | null; price_detail?: string | null }): PriceCells {
        const out: PriceCells = {}
        if (c.price_cents != null && c.price_cents > 0) {
            out.price = formatPrice(c.price_cents)
            if (c.period) out.period = `USD / ${c.period}`
        } else if (c.price_cents === 0) {
            out.price = 'Free'
        }
        if (c.price_detail) out.priceDetail = c.price_detail

        return out
    }

    // Map a legacy `tiers` config slug to our catalogue console product slug.
    const tierSlugToProduct: Record<string, string> = {
        community: 'console-community',
        pro: 'console-pro',
        teams: 'console-teams',
        enterprise: 'console-enterprise',
    }

    // The add-ons are bought in Billing at their own prices (addons.ts), so a
    // product payload never overlays them: an older config still listing the
    // Package Firewall at its former Pro price must not show it.
    const ADDON_SLUGS = ['firewall', 'soc-intelligence', 'access-broker']

    // Business is sold at the catalogue's price ($450). The price the API reports
    // for `teams` can be the older `$250` price (the product default until the
    // new price is made the default), which is no longer sold, so the live value
    // is shown only when the payload marks it as the sold price. Otherwise the
    // static catalogue price stands.
    const BUSINESS_PRODUCT = 'console-teams'

    // Phase 2 grouped product payload (preferred): match by product slug or plan.
    function overlayFromProducts(list: any[], overlay: Record<string, PriceCells>) {
        for (const c of list) {
            if (ADDON_SLUGS.includes(c.slug)) continue
            const target = productBySlug(c.slug)?.slug
                ?? allProducts.find(p => p.plan && p.plan === c.slug)?.slug

            if (!target) continue
            if (target === BUSINESS_PRODUCT && !isSoldPrice(c)) continue
            overlay[target] = priceOverlay(c)
        }
    }

    // Legacy tier payload: map Console ladder slugs onto Console products.
    function overlayFromTiers(list: any[], overlay: Record<string, PriceCells>) {
        for (const t of list) {
            const target = tierSlugToProduct[t.slug]
            if (!target) continue
            if (target === BUSINESS_PRODUCT && !isSoldPrice(t)) continue
            overlay[target] = { ...overlay[target], ...priceOverlay(t) }

            // The per-key add-on is Pro's. Business includes ten keys and has none.
            if (t.slug === 'pro' && typeof t.per_key_price_cents === 'number' && t.per_key_price_cents > 0) {
                overlay[target].priceDetail = proKeysDetail(t.per_key_price_cents)
                perKeyCents.value = t.per_key_price_cents
            }
            if (t.slug === 'teams') delete overlay[target].priceDetail
        }
    }

    async function loadConfig() {
        try {
            const resp = await axios.get('/api/site/v1/config')
            if (resp.data?.stripe_enabled === false) stripeEnabled.value = false

            const overlay: Record<string, PriceCells> = {}
            if (Array.isArray(resp.data?.products)) overlayFromProducts(resp.data.products, overlay)
            if (Array.isArray(resp.data?.tiers)) {
                overlayFromTiers(resp.data.tiers, overlay)
                configTiers = resp.data.tiers
            }
            livePrices.value = overlay
        } catch {
            // Keep static catalogue prices on any failure.
        }
    }

    // Apply the live overlay to a product for display.
    function decorate(p: PricingProduct): PricingProduct {
        const live = livePrices.value[p.slug]
        if (!live) return p

        return {
            ...p,
            price: live.price ?? p.price,
            period: live.period ?? p.period,
            priceDetail: live.priceDetail ?? p.priceDetail,
        }
    }

    // Run a checkout / register CTA. Returns false if the product is not
    // self-serve (contact / eoi) so the caller can handle it instead.
    async function runCta(p: PricingProduct): Promise<boolean> {
        checkoutError.value = ''
        ga4.trackInteraction('pricing_cta_click', 'conversion', p.slug)

        if (p.ctaKind === 'register') {
            ga4.trackInteraction('pricing_free_register', 'conversion', p.slug)
            router.push('/resolve/register')

            return true
        }

        // A console page runs its own purchase (a Keleustes Sandbox needs a name and
        // the sandbox Worker, not the plain checkout).
        if (p.ctaKind === 'link') {
            router.push(p.link ?? '/resolve/billing')

            return true
        }

        if (p.ctaKind !== 'checkout') return false

        if (!stripeEnabled.value || !p.plan) {
            checkoutError.value = 'Online subscriptions are not available right now. Please contact support@vulnes.is to subscribe.'

            return true
        }

        checkoutLoading.value = p.slug

        const result = await vdbAuth.startCheckout(p.plan, window.location.origin)

        checkoutLoading.value = null

        if (result.checkoutUrl) {
            ga4.trackConversion('checkout_initiated', planValueUsd(p.plan, configTiers), 'USD', { plan: p.slug })
            window.location.href = result.checkoutUrl
        } else if (result.error === 'auth_required' || result.error?.includes('email is required')) {
            ga4.trackInteraction('pricing_register_required', 'conversion', p.slug)
            // The register page keeps the plan when the buyer starts the sign-up.
            router.push(`/resolve/register?plan=${p.plan}`)
        } else {
            ga4.trackEvent('checkout_failed', { event_category: 'conversion', plan: p.slug, reason: result.error })
            checkoutError.value = result.error || 'Something went wrong starting checkout. Please try again or contact support@vulnes.is for help.'
        }

        return true
    }

    return { stripeEnabled, checkoutLoading, checkoutError, perKeyCents, loadConfig, decorate, runCta }
}
