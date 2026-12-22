/**
 * Loopback dev sign-in, the browser half.
 *
 * A developer running Vite on http://localhost:5173 signs in through the real
 * Authentik login, but the resulting vdb_token cookie is scoped to
 * .vulnes.is and unreadable from a loopback origin. So the OIDC callback
 * hands the SPA a single-use, 60-second code instead, and the SPA trades it for
 * the session JWT at POST /api/site/v1/auth/dev/exchange.
 *
 * The code alone is useless: redeeming it needs the verifier, which is generated
 * here and never leaves sessionStorage on the origin that started the flow
 * (RFC 7636 style). That is what stops a hostile process bound to the dev port
 * from completing a flow it intercepted, and it is why an unsolicited code
 * arriving at a real dev server is discarded rather than redeemed.
 *
 * sessionStorage, not localStorage: the verifier dies with the tab, so a stale
 * one cannot sit around making a later unsolicited code redeemable.
 *
 * Every entry point here is DEV-gated and loopback-origin-gated, so none of it
 * ships in the production bundle.
 */
export const DEV_LOOPBACK_VERIFIER_KEY = 'vdb_dev_loopback_verifier'
export const DEV_LOOPBACK_CALLBACK_PATH = '/resolve/auth-callback'

/**
 * Loopback origins the dev sign-in may run from. Lives here rather than in the
 * auth store so the dependency runs one way: the store imports this module, not
 * the reverse. The store re-exports it for existing callers.
 */
export const isLocalhostAuthOrigin = (origin: string): boolean => {
    try {
        const url = new URL(origin)

        return (
            (url.protocol === 'http:' || url.protocol === 'https:')
            && (url.hostname === 'localhost' || url.hostname === '127.0.0.1' || url.hostname === '[::1]' || url.hostname === '::1')
        )
    }
    catch {
        return false
    }
}

const base64Url = (bytes: Uint8Array): string => {
    let out = ''
    for (const b of bytes) out += String.fromCharCode(b)

    return btoa(out).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

/**
 * True only in a dev build served from a loopback origin.
 *
 * Note every entry point below repeats `if (!import.meta.env.DEV) return` as its
 * FIRST statement rather than delegating the check here. That is deliberate: an
 * early return on a literal `false` is something the bundler can fold away, so
 * the dev strings are dropped from the production bundle entirely. Hiding the
 * check behind a call leaves the code shipped-but-inert, which is weaker and is
 * asserted against in dev-loopback.test.ts's sibling build check.
 */
export const canUseDevLoopback = (origin: string): boolean =>
    import.meta.env.DEV && isLocalhostAuthOrigin(origin)

/**
 * The redirect target handed to the API, or null when this is not a loopback dev
 * context. The API independently allowlists scheme, host, port and path, so this
 * is a convenience rather than the security boundary.
 */
export const devLoopbackRedirectUri = (origin: string): string | null => {
    if (!import.meta.env.DEV) return null
    if (!isLocalhostAuthOrigin(origin)) return null

    try {
        return new URL(DEV_LOOPBACK_CALLBACK_PATH, origin).toString()
    }
    catch {
        return null
    }
}

/** base64url(sha256(verifier)), the S256 challenge. */
export const devLoopbackChallengeFor = async (verifier: string): Promise<string> => {
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier))

    return base64Url(new Uint8Array(digest))
}

/**
 * Mint a verifier, stash it for the exchange, and return the parameters to add
 * to /auth/oidc/start. Returns null outside a loopback dev context.
 */
export const beginDevLoopback = async (
    origin: string,
): Promise<{ redirect: string; challenge: string } | null> => {
    if (!import.meta.env.DEV) return null

    const redirect = devLoopbackRedirectUri(origin)
    if (!redirect) return null

    const verifier = base64Url(crypto.getRandomValues(new Uint8Array(32)))
    const challenge = await devLoopbackChallengeFor(verifier)

    try {
        sessionStorage.setItem(DEV_LOOPBACK_VERIFIER_KEY, verifier)
    }
    catch {
        // Private mode or a storage-disabled context: fall back to the normal
        // production redirect rather than starting a flow we cannot finish.
        return null
    }

    return { redirect, challenge }
}

/**
 * Read and immediately clear the verifier, one attempt per initiation, so a
 * failed exchange cannot be retried with the same one.
 */
export const takeDevLoopbackVerifier = (): string | null => {
    if (!import.meta.env.DEV) return null

    try {
        const verifier = sessionStorage.getItem(DEV_LOOPBACK_VERIFIER_KEY)
        sessionStorage.removeItem(DEV_LOOPBACK_VERIFIER_KEY)

        return verifier
    }
    catch {
        return null
    }
}

/**
 * Append the dev-loopback parameters to an /auth/oidc/start query when this is a
 * loopback dev context. No-op in production, which is what keeps the production
 * bundle free of them.
 */
export const applyDevLoopbackParams = async (params: URLSearchParams, origin: string): Promise<void> => {
    if (!import.meta.env.DEV) return

    const started = await beginDevLoopback(origin)
    if (!started) return

    params.set('dev_redirect', started.redirect)
    params.set('dev_challenge', started.challenge)
}
