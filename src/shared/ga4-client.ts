/**
 * Google Analytics 4 Client
 * Frontend implementation for tracking events
 */

/** The GA4 property index.html configures. Keep the two in step. */
export const GA4_MEASUREMENT_ID = 'G-NWBJE5RS0Q'

/** sessionStorage key for the plan a checkout was started for. */
export const CHECKOUT_PLAN_KEY = 'vx_checkout_plan'

/** sessionStorage key for what the visitor asked for before the OIDC round trip. */
export const AUTH_INTENT_KEY = 'vx_auth_intent'

export type AuthAction = 'register' | 'login'

export interface AuthIntent {
    action: AuthAction
    method: string
}

/** Remember the plan a checkout was started for, so the return page can report it. */
export function rememberCheckoutPlan(plan: string): void {
    try {
        sessionStorage.setItem(CHECKOUT_PLAN_KEY, plan)
    }
    catch { /* blocked storage: the purchase goes without a plan */ }
}

/** Read and clear the remembered checkout plan. */
export function takeCheckoutPlan(): string | null {
    try {
        const plan = sessionStorage.getItem(CHECKOUT_PLAN_KEY)

        sessionStorage.removeItem(CHECKOUT_PLAN_KEY)

        return plan
    }
    catch {
        return null
    }
}

/** Remember whether the visitor started from register or sign in, and with which provider. */
export function rememberAuthIntent(intent: AuthIntent): void {
    try {
        sessionStorage.setItem(AUTH_INTENT_KEY, JSON.stringify(intent))
    }
    catch { /* blocked storage: the callback reports a login */ }
}

/** Read and clear the remembered auth intent. */
export function takeAuthIntent(): AuthIntent | null {
    try {
        const raw = sessionStorage.getItem(AUTH_INTENT_KEY)

        sessionStorage.removeItem(AUTH_INTENT_KEY)
        if (!raw) return null
        const v = JSON.parse(raw)

        if ((v?.action === 'register' || v?.action === 'login') && typeof v.method === 'string') return { action: v.action, method: v.method }

        return null
    }
    catch {
        return null
    }
}

// gtag('config') in index.html already sends a page_view for the URL the visit
// lands on. A page's own trackPageView for that same URL would count it twice,
// so the first manual page view of the landing path is skipped; every later one
// (an SPA navigation) is sent.
let landingPath: string | null = typeof window !== 'undefined' ? window.location.pathname : null

/** Test hook: forget or reset the landing path. */
export function resetLandingPageView(path: string | null = null): void {
    landingPath = path
}

/** An address as analytics may have it: without its query and fragment. */
export const plainAddress = (address: string): string => address.split(/[?#]/)[0] ?? ''

/** Give the tag the new page's address after a route change; its own events (scroll, clicks) use it. */
export function setPageAddress(): void {
    if (typeof window === 'undefined' || !(window as any).gtag) return

    // Read at once: an address the tag must not see switches it off for good, before the next one.
    if ((window as any)[`ga-disable-${GA4_MEASUREMENT_ID}`] !== true) (window as any).gtag('set', { page_location: plainAddress(window.location.href) })
}

export function useGA4() {
    const trackEvent = (eventName: string, params?: Record<string, any>) => {
        if (typeof window !== 'undefined' && (window as any).gtag) {
            const sent = typeof params?.page_location === 'string' ? { ...params, page_location: plainAddress(params.page_location) } : params

            ;(window as any).gtag('event', eventName, sent)
        }
    }

    const trackPageView = (path: string) => {
        if (typeof window !== 'undefined' && (window as any).gtag) {
            const landing = landingPath

            landingPath = null
            if (landing !== null && path.split(/[?#]/)[0] === landing && window.location.pathname === landing) return

            (window as any).gtag('event', 'page_view', {
                send_to: GA4_MEASUREMENT_ID,
                page_path: plainAddress(path),
                page_location: plainAddress(window.location.href),
                page_title: document.title,
            })
        }
    }

    const trackInteraction = (action: string, category: string, label?: string) => {
        const params: Record<string, any> = {
            event_category: category,
        }

        if (label) {
            params.event_label = label
        }
        trackEvent(action, params)
    }

    const trackAuth = (method: string, action: string, success: boolean = true) => {
        trackEvent(`${action}_${success ? 'success' : 'failure'}`, {
            event_category: 'authentication',
            method,
            success,
        })
    }

    const trackConversion = (conversionName: string, value?: number, currency?: string, additionalParams?: Record<string, any>) => {
        trackEvent(conversionName, { value, currency, ...additionalParams })
    }

    // A delegated click handler for a block of CTAs: put it on the block's root
    // and every link or button clicked inside it sends cta_click with where it
    // sits. Breadcrumb links are navigation, not a call to action.
    const trackCtaClick = (location: string, e: Event) => {
        const link = (e.target as Element | null)?.closest?.('a, button')

        if (!link || link.closest('[class*="breadcrumb"]')) return
        trackEvent('cta_click', {
            button_location: location,
            link_text: (link.textContent ?? '').replace(/\s+/g, ' ').trim(),
            link_url: link.getAttribute('href') ?? '',
            page_location: window.location.href,
        })
    }

    return {
        trackEvent,
        trackPageView,
        trackInteraction,
        trackAuth,
        trackConversion,
        trackCtaClick,
    }
}
