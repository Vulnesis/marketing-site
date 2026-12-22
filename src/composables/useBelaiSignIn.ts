// Shared state for the two sign-ins that send the browser away and bring it back
// with a full page load, now both without an overlay (.repo/sandbox-silent-auth.md):
// the sandbox Worker's Authentik PKCE round trip (useSandboxWorker.signIn) and the
// Vulnesis session hand-off when a Belai call comes back 401 (BelaiSignInGate).
//
// The silent path (useSandboxKeepAlive) keeps the sandbox connection alive in a
// hidden iframe, so the redirect round trip is left for something the user asked
// for. When it does happen, the first paint after the return already knows a
// sign-in is finishing: `whenSandboxSignInSettled` holds the page's own data load
// until the token is stored.
import { ref } from 'vue'

export const PKCE_KEY = 'pix.sandbox.pkce'

/** The sandbox Worker's access token (and refresh token), kept for this tab only. */
export const TOKEN_KEY = 'pix.sandbox.token'

/** One automatic sandbox redirect sign-in per browser tab; a round trip that returns without a token must not loop. */
export const CONNECT_TRIED_KEY = 'pix.sandbox.connect-tried'

/** How many silent attempts this tab has made and when the last one ran (loop protection, src/shared/sandbox-connection.ts). */
export const SILENT_TRIED_KEY = 'pix.sandbox.silent-tried'

/** One automatic Vulnesis reconnect per browser tab, for the same reason. */
export const SESSION_TRIED_KEY = 'belai.session.reconnect-tried'

/** A browser that came back from Authentik with a code for a flow this tab started. */
const arrivalPending = (): boolean => {
    if (typeof window === 'undefined') return false
    try {
        const q = new URLSearchParams(window.location.search)

        return !!q.get('code') && !!q.get('state') && !!window.sessionStorage.getItem(PKCE_KEY)
    } catch {
        return false
    }
}

const arriving = arrivalPending()

/** True after a redirect round trip came back without a token. Pages say so in their own words. */
export const sandboxReturnFailed = ref(false)

let settle: () => void = () => undefined
const arrivalDone: Promise<void> = arriving ? new Promise<void>(resolve => { settle = resolve }) : Promise.resolve()

/** Resolves once a returning sandbox sign-in has stored its token (or failed); at once when there is none. */
export const whenSandboxSignInSettled = (): Promise<void> => arrivalDone

let started = false

/**
 * Finishes the PKCE flow on a return trip: swaps the code for a token, then
 * puts the URL back where the user was. `complete` is `completeSignIn` from
 * useSandboxWorker; `replace` is `router.replace`. Runs once.
 */
export const resumeSandboxSignIn = async (
    complete: (query: URLSearchParams) => Promise<string | null>,
    replace: (to: string) => Promise<unknown>,
): Promise<void> => {
    if (!arriving || started) return
    started = true

    const fallback = '/resolve/belai-hosts?tab=sandboxes'
    let back: string | null = null

    try {
        back = await complete(new URLSearchParams(window.location.search))
    } catch {
        back = null
    }

    if (back) {
        try { window.sessionStorage.removeItem(CONNECT_TRIED_KEY) } catch { /* private mode */ }
        sandboxReturnFailed.value = false
    } else {
        sandboxReturnFailed.value = true
    }
    await replace(back ?? fallback)
    settle()
}

// The 401 handler and the sign-out button share one store action (logout), so a
// signed-out Vulnesis session looks the same either way. A sign-out the user
// asked for must not be answered by signing them straight back in.
let intentionalSignOut = false

export const markIntentionalSignOut = (): void => {
    intentionalSignOut = true

    // Signing out of Vulnesis ends the sandbox sign-in with it: nothing renews it afterwards.
    try {
        window.sessionStorage.removeItem(TOKEN_KEY)
        window.sessionStorage.removeItem(SILENT_TRIED_KEY)
    } catch { /* private mode */ }
}
export const takeIntentionalSignOut = (): boolean => {
    const was = intentionalSignOut

    intentionalSignOut = false

    return was
}

/** Pages whose Belai calls use the Vulnesis session: the Belai pages and the Software Factory pages. */
export const isBelaiPath = (path: string): boolean => path.startsWith('/resolve/belai-') || path === '/resolve/factory' || path.startsWith('/resolve/factory-')
