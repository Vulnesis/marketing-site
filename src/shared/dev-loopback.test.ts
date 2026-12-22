import { beforeEach, describe, expect, it } from 'vitest'
import {
    DEV_LOOPBACK_VERIFIER_KEY,
    beginDevLoopback,
    canUseDevLoopback,
    devLoopbackChallengeFor,
    devLoopbackRedirectUri,
    isLocalhostAuthOrigin,
    takeDevLoopbackVerifier,
} from './dev-loopback'

const LOOPBACK = 'http://localhost:5173'
const PRODUCTION = 'https://www.vulnes.is'

describe('isLocalhostAuthOrigin', () => {
    it.each(['http://localhost:5173', 'http://127.0.0.1:5173', 'http://[::1]:5173', 'http://localhost'])(
        'accepts %s',
        origin => expect(isLocalhostAuthOrigin(origin)).toBe(true),
    )

    it.each([PRODUCTION, 'https://vdb-account.vulnes.is', 'http://localhost.evil.com', 'not a url', ''])(
        'rejects %s',
        origin => expect(isLocalhostAuthOrigin(origin)).toBe(false),
    )
})

describe('devLoopbackRedirectUri', () => {
    it('returns the callback URL on a loopback origin', () => {
        expect(devLoopbackRedirectUri(LOOPBACK)).toBe('http://localhost:5173/resolve/auth-callback')
    })

    it('returns null on a production origin, so production never requests a dev redirect', () => {
        expect(devLoopbackRedirectUri(PRODUCTION)).toBeNull()
    })

    it('returns null on junk', () => {
        expect(devLoopbackRedirectUri('not a url')).toBeNull()
    })
})

describe('devLoopbackChallengeFor', () => {
    it('produces the RFC 7636 S256 test vector', async () => {
        // RFC 7636 Appendix B.
        await expect(devLoopbackChallengeFor('dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk'))
            .resolves.toBe('E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM')
    })

    it('is a 43-char base64url digest with no padding', async () => {
        const challenge = await devLoopbackChallengeFor('a'.repeat(43))

        expect(challenge).toHaveLength(43)
        expect(challenge).toMatch(/^[A-Za-z0-9_-]{43}$/)
    })
})

describe('beginDevLoopback', () => {
    beforeEach(() => sessionStorage.clear())

    it('mints a verifier, stores it, and returns a matching challenge', async () => {
        const started = await beginDevLoopback(LOOPBACK)

        expect(started).not.toBeNull()
        expect(started!.redirect).toBe('http://localhost:5173/resolve/auth-callback')

        const verifier = sessionStorage.getItem(DEV_LOOPBACK_VERIFIER_KEY)
        expect(verifier).toMatch(/^[A-Za-z0-9_-]{43}$/)
        await expect(devLoopbackChallengeFor(verifier!)).resolves.toBe(started!.challenge)
    })

    it('is a no-op on a production origin and stores nothing', async () => {
        await expect(beginDevLoopback(PRODUCTION)).resolves.toBeNull()
        expect(sessionStorage.getItem(DEV_LOOPBACK_VERIFIER_KEY)).toBeNull()
    })

    it('mints a fresh verifier each time', async () => {
        const first = await beginDevLoopback(LOOPBACK)
        const firstVerifier = sessionStorage.getItem(DEV_LOOPBACK_VERIFIER_KEY)
        const second = await beginDevLoopback(LOOPBACK)

        expect(second!.challenge).not.toBe(first!.challenge)
        expect(sessionStorage.getItem(DEV_LOOPBACK_VERIFIER_KEY)).not.toBe(firstVerifier)
    })
})

describe('takeDevLoopbackVerifier', () => {
    beforeEach(() => sessionStorage.clear())

    // One attempt per initiation: a failed exchange must not be retryable, and a
    // leftover verifier must not make a later unsolicited code redeemable.
    it('clears the verifier as it reads it', async () => {
        await beginDevLoopback(LOOPBACK)

        expect(takeDevLoopbackVerifier()).toMatch(/^[A-Za-z0-9_-]{43}$/)
        expect(takeDevLoopbackVerifier()).toBeNull()
        expect(sessionStorage.getItem(DEV_LOOPBACK_VERIFIER_KEY)).toBeNull()
    })

    it('returns null when nothing was stored, the unsolicited-code case', () => {
        expect(takeDevLoopbackVerifier()).toBeNull()
    })
})

describe('canUseDevLoopback', () => {
    it('is gated on the origin as well as the build', () => {
        expect(canUseDevLoopback(PRODUCTION)).toBe(false)
        // import.meta.env.DEV is true under vitest, so a loopback origin passes.
        expect(canUseDevLoopback(LOOPBACK)).toBe(import.meta.env.DEV)
    })
})
