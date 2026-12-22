import { describe, expect, it } from 'vitest'
import {
    bytesToHex,
    createSignaturePayload,
    generateHmacSignature,
    hexToBytes,
    verifyHmacSignature,
} from './hmac'

// Hand-rolled 31-bit LCG, the same shape used across the repo's property tests,
// so the corpus is deterministic without pulling in fast-check. The choice
// reads the high bits: the low bits of this LCG cycle with a short period.
let seed = 11

const rnd = (n: number): number => {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff

    return Math.floor((seed / 0x80000000) * n)
}

const HEX = '0123456789abcdefABCDEF'

const hexOfBytes = (pairs: number): string => Array.from({ length: pairs * 2 }, () => HEX[rnd(HEX.length)]).join('')

const PRINTABLE = 'abcXYZ019 _-/:{}"\\é✓'

const text = (max: number): string => Array.from({ length: rnd(max + 1) }, () => PRINTABLE[rnd(PRINTABLE.length)]).join('')

const request = {
    method: 'POST',
    path: '/v1/scan',
    kid: 'kid-1',
    timestamp: 1_700_000_000,
    body: '{"a":1}',
    secretKey: 'secret',
}

describe('hexToBytes / bytesToHex', () => {
    it('round-trips any even-length hex string to its lower-case form', () => {
        for (let i = 0; i < 500; i++) {
            const hex = hexOfBytes(rnd(40))
            if (!hex) continue
            const bytes = hexToBytes(hex)

            expect(bytes).toHaveLength(hex.length / 2)
            expect(bytesToHex(bytes.buffer)).toBe(hex.toLowerCase())
        }
    })

    it('round-trips any byte array through hex', () => {
        for (let i = 0; i < 500; i++) {
            const bytes = new Uint8Array(Array.from({ length: rnd(64) }, () => rnd(256)))

            expect(bytesToHex(bytes.buffer)).toMatch(/^([0-9a-f]{2})*$/)
            if (bytes.length) expect([...hexToBytes(bytesToHex(bytes.buffer))]).toEqual([...bytes])
        }
    })

    it('throws on an empty hex string', () => {
        expect(() => hexToBytes('')).toThrow('Invalid hex string')
    })
})

describe('createSignaturePayload', () => {
    it('upper-cases the method and is deterministic', () => {
        const a = createSignaturePayload({ method: 'post', path: '/p', kid: 'k', timestamp: 1, body: 'x' })
        const b = createSignaturePayload({ method: 'post', path: '/p', kid: 'k', timestamp: 1, body: 'x' })

        expect(a).toEqual(b)
        expect(a.method).toBe('POST')
    })

    it.each(['POST', 'PUT', 'PATCH', 'DELETE'])('base64-encodes the body for %s', method => {
        expect(createSignaturePayload({ method, path: '/p', kid: 'k', timestamp: 1, body: 'héllo' }).body)
            .toBe(Buffer.from('héllo').toString('base64'))
    })

    it.each(['GET', 'HEAD', 'OPTIONS'])('drops the body for %s', method => {
        expect(createSignaturePayload({ method, path: '/p', kid: 'k', timestamp: 1, body: 'x' })).not.toHaveProperty('body')
    })

    it('drops an empty or missing body', () => {
        expect(createSignaturePayload({ method: 'POST', path: '/p', kid: 'k', timestamp: 1, body: '' })).not.toHaveProperty('body')
        expect(createSignaturePayload({ method: 'POST', path: '/p', kid: 'k', timestamp: 1 })).not.toHaveProperty('body')
    })
})

describe('generateHmacSignature / verifyHmacSignature', () => {
    it('signs with HMAC-SHA-512: 128 lower-case hex characters, timestamp echoed', async () => {
        const { signature, timestamp } = await generateHmacSignature(request)

        expect(signature).toMatch(/^[0-9a-f]{128}$/)
        expect(timestamp).toBe(request.timestamp)
    })

    it('verifies what it signed, for generated requests', async () => {
        for (let i = 0; i < 50; i++) {
            const req = {
                method: ['get', 'POST', 'put', 'DELETE'][rnd(4)],
                path: `/${text(12)}`,
                kid: text(8) || 'k',
                timestamp: rnd(2_000_000_000),
                body: rnd(2) ? text(40) : null,
                secretKey: text(16) || 's',
            }

            const { signature } = await generateHmacSignature(req)

            expect(await verifyHmacSignature({ ...req, signature })).toBe(true)
        }
    })

    it.each([
        ['body', { body: '{"a":2}' }],
        ['path', { path: '/v1/other' }],
        ['kid', { kid: 'kid-2' }],
        ['timestamp', { timestamp: request.timestamp + 1 }],
        ['secretKey', { secretKey: 'other' }],
        ['method', { method: 'PUT' }],
    ])('rejects a signature when the %s differs', async (_field, change) => {
        const { signature } = await generateHmacSignature(request)

        expect(await verifyHmacSignature({ ...request, ...change, signature })).toBe(false)
    })

    it('returns false, never throws, for a malformed signature', async () => {
        for (const signature of ['', 'zz', 'abc', 'not hex at all', '00'.repeat(63)]) {
            await expect(verifyHmacSignature({ ...request, signature })).resolves.toBe(false)
        }
    })

    it('requires a secret key', async () => {
        await expect(generateHmacSignature({ ...request, secretKey: '' })).rejects.toThrow('Secret key is required.')
        await expect(verifyHmacSignature({ ...request, secretKey: '', signature: 'ab' })).rejects.toThrow('Secret key is required.')
    })
})
