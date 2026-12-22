import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { decodeVdbJwtPayload, formatApiError, isCurrentVdbJwt, isLocalhostAuthOrigin, shouldHydrateFromLocalhostSession, useVdbAuthStore } from './vdb-auth'
import { installMemoryLocalStorage } from '@/test/helpers/storage'

interface TestJwtClaims {
    iss?: string
    sub?: string
    orgId?: string
    exp?: number
    iat?: number
    accessKey?: string
}

const base64Url = (value: string): string => (
    btoa(value)
        .replace(/\+/g, '-')
        .replace(/\//g, '_')
        .replace(/=+$/g, '')
)

const jwtWithClaims = (claims: TestJwtClaims): string => (
    `${base64Url(JSON.stringify({ alg: 'HS512', typ: 'JWT' }))}.${base64Url(JSON.stringify(claims))}.signature`
)

describe('formatApiError', () => {
    it('uses the maintenance message instead of the raw maintenance code', () => {
        expect(formatApiError({
            error: 'maintenance_mode',
            message: 'Write actions are paused for a DB backup.',
        }, 'fallback')).toBe('Write actions are paused for a DB backup.')
    })

    it('falls back to normal message, error, and fallback precedence', () => {
        expect(formatApiError({ message: 'human message', error: 'code' }, 'fallback')).toBe('human message')
        expect(formatApiError({ error: 'code' }, 'fallback')).toBe('code')
        expect(formatApiError({}, 'fallback')).toBe('fallback')
    })
})

describe('localhost auth helpers', () => {
    it.each([
        'http://localhost:5173',
        'http://127.0.0.1:5173',
        'http://[::1]:5173',
    ])('accepts loopback origin %s', origin => {
        expect(isLocalhostAuthOrigin(origin)).toBe(true)
    })

    it.each([
        'https://www.vulnes.is',
        'https://vdb-account.vulnes.is',
        'not a url',
    ])('rejects non-local origin %s', origin => {
        expect(isLocalhostAuthOrigin(origin)).toBe(false)
    })

    it('accepts current Vulnesis session JWT payloads', () => {
        const token = jwtWithClaims({
            iss: 'urn:vulnetix:vdb',
            sub: 'urn:uuid:org-1',
            orgId: 'org-1',
            accessKey: 'org-1',
            exp: Math.floor(Date.now() / 1000) + 3600,
        })

        expect(isCurrentVdbJwt(token)).toBe(true)
        expect(decodeVdbJwtPayload(token)?.orgId).toBe('org-1')
    })

    it('rejects expired or mismatched Vulnesis session JWT payloads', () => {
        const expired = jwtWithClaims({
            iss: 'urn:vulnetix:vdb',
            sub: 'urn:uuid:org-1',
            orgId: 'org-1',
            exp: Math.floor(Date.now() / 1000) - 1,
        })
        const mismatchedSubject = jwtWithClaims({
            iss: 'urn:vulnetix:vdb',
            sub: 'urn:uuid:org-2',
            orgId: 'org-1',
            exp: Math.floor(Date.now() / 1000) + 3600,
        })
        const wrongIssuer = jwtWithClaims({
            iss: 'https://auth.vulnes.is',
            sub: 'urn:uuid:org-1',
            orgId: 'org-1',
            exp: Math.floor(Date.now() / 1000) + 3600,
        })

        expect(isCurrentVdbJwt(expired)).toBe(false)
        expect(decodeVdbJwtPayload(mismatchedSubject)).toBeNull()
        expect(decodeVdbJwtPayload(wrongIssuer)).toBeNull()
    })
})

// Signing out of the app used to be a purely local affair, which left the
// Authentik SSO session running: the next "sign in" went straight through
// without a prompt, so the user was never really signed out. These cover the two
// halves of the fix, and the line between them.
describe('sign-out', () => {
    const validJwt = (): string => jwtWithClaims({
        iss: 'urn:vulnetix:vdb',
        sub: 'urn:uuid:org-1',
        orgId: 'org-1',
        accessKey: 'org-1',
        exp: Math.floor(Date.now() / 1000) + 3600,
    })

    let fetchMock: ReturnType<typeof vi.fn>

    // The test environment ships no localStorage, and these tests are about the
    // JWT actually being gone afterwards, so back it with a real in-memory
    // store rather than a no-op mock, which would let a broken purge pass.
    installMemoryLocalStorage()

    beforeEach(() => {
        setActivePinia(createPinia())
        localStorage.clear()
        fetchMock = vi.fn().mockResolvedValue({ ok: true, status: 204, json: async () => ({}) })
        vi.stubGlobal('fetch', fetchMock)
    })

    afterEach(() => {
        vi.unstubAllGlobals()
    })

    it('calls the logout endpoint while the token is still there, then clears', async () => {
        const auth = useVdbAuthStore()
        const token = validJwt()
        auth.storeJwt(token)

        await auth.signOut()

        expect(fetchMock).toHaveBeenCalledTimes(1)
        const [url, init] = fetchMock.mock.calls[0]
        expect(url).toBe('/api/site/v1/auth/logout')
        expect(init.method).toBe('POST')
        // Ordering is the whole contract: purging first would send an
        // unauthenticated request and the session would survive.
        expect(init.headers).toEqual({ Authorization: `Bearer ${token}` })
        // The HttpOnly vdb_oidc cookie names the session to end, so it has to ride along.
        expect(init.credentials).toBe('include')

        expect(auth.isAuthenticated).toBe(false)
        expect(localStorage.getItem('vdb_user_jwt')).toBeNull()
    })

    it('still signs out locally when the endpoint is unreachable', async () => {
        const auth = useVdbAuthStore()
        auth.storeJwt(validJwt())
        fetchMock.mockRejectedValue(new Error('network down'))

        await auth.signOut()

        expect(auth.isAuthenticated).toBe(false)
        expect(localStorage.getItem('vdb_user_jwt')).toBeNull()
    })

    // logout() is the reactive 401 handler for ~50 call sites. If it ever starts
    // talking to the network, one transient 401 will sign the user out of every
    // Vulnesis application at once.
    it('logout() touches nothing but local state', () => {
        const auth = useVdbAuthStore()
        auth.storeJwt(validJwt())

        auth.logout()

        expect(fetchMock).not.toHaveBeenCalled()
        expect(auth.isAuthenticated).toBe(false)
    })

    // hydrateFromCookie() reads vdb_token, so a logout that left it behind could
    // be undone by the next visit to /resolve/auth-callback.
    it('logout() expires the vdb_token cookie', () => {
        document.cookie = 'vdb_token=stale; Path=/'
        expect(document.cookie).toContain('vdb_token=stale')

        const auth = useVdbAuthStore()
        auth.logout()

        expect(document.cookie).not.toContain('vdb_token=stale')
    })

    it('revokeAllSessions() clears locally once the server confirms', async () => {
        const auth = useVdbAuthStore()
        auth.storeJwt(validJwt())
        fetchMock.mockResolvedValue({ ok: true, status: 200, json: async () => ({ revoked: 2, failed: 0 }) })

        const res = await auth.revokeAllSessions()

        expect(res.error).toBeUndefined()
        const [url, init] = fetchMock.mock.calls[0]
        expect(url).toBe('/api/site/v1/account/sessions')
        expect(init.method).toBe('DELETE')
        expect(auth.isAuthenticated).toBe(false)
    })

    it('revokeAllSessions() keeps the session when the server refuses', async () => {
        const auth = useVdbAuthStore()
        auth.storeJwt(validJwt())
        fetchMock.mockResolvedValue({ ok: false, status: 502, json: async () => ({ error: 'identity provider unavailable' }) })

        const res = await auth.revokeAllSessions()

        expect(res.error).toBe('identity provider unavailable')
        // Nothing was revoked, so pretending they are signed out would be a lie.
        expect(auth.isAuthenticated).toBe(true)
    })
})

describe('shouldHydrateFromLocalhostSession', () => {
    const LOOPBACK = 'http://localhost:5173'

    it('hydrates only when there is no session to protect', () => {
        expect(shouldHydrateFromLocalhostSession(false, true, LOOPBACK)).toBe(true)
    })

    // The regression: a stale .dev-session-token must never overwrite a session
    // the developer just obtained through loopback OIDC.
    it('refuses to override an existing current session', () => {
        expect(shouldHydrateFromLocalhostSession(true, true, LOOPBACK)).toBe(false)
    })

    it('never hydrates outside a dev build', () => {
        expect(shouldHydrateFromLocalhostSession(false, false, LOOPBACK)).toBe(false)
    })

    it('never hydrates from a production origin', () => {
        expect(shouldHydrateFromLocalhostSession(false, true, 'https://www.vulnes.is')).toBe(false)
    })
})
