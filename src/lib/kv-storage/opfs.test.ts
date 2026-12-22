import { describe, expect, it } from 'vitest'
import { decodePath, encodePath } from './opfs'

// Deterministic PRNG so the property tests are reproducible without pulling in
// a fast-check dependency. Mulberry32 returns floats in [0, 1).
function mulberry32(seed: number): () => number {
    return () => {
        seed |= 0
        seed = (seed + 0x6d2b79f5) | 0
        let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296
    }
}

// Characters that stress the encoder: slashes, spaces, non-ASCII, percent
// signs, and other URI reserved characters.
const ALPHABET = [
    '/',
    ' ',
    '%',
    '~',
    'a',
    'Z',
    '0',
    '9',
    '-',
    '_',
    '.',
    '!',
    '*',
    "'",
    '(',
    ')',
    ':',
    '@',
    '&',
    '=',
    '+',
    '$',
    ',',
    '?',
    '#',
    '[',
    ']',
    'é',
    '你',
    '🙂',
    '\u0000',
]

function randomPath(rand: () => number, maxLength: number): string {
    const length = 1 + Math.floor(rand() * maxLength)
    let out = ''
    for (let i = 0; i < length; i++) {
        out += ALPHABET[Math.floor(rand() * ALPHABET.length)]
    }
    return out
}

describe('encodePath/decodePath', () => {
    it('round-trips arbitrary pseudo-paths', () => {
        const rand = mulberry32(0x6ab373)
        const fixed = [
            '~/projects/my-app/vuln.json',
            'a/b/c',
            'plain',
            'with space/and/slash',
            'percent%20sign',
            'unicode/é你🙂',
            'reserved/!*\'()',
            'colon:@/amp&/eq=/plus+',
            'query?/hash#',
        ]
        const paths = [
            ...fixed,
            ...Array.from({ length: 1000 }, () => randomPath(rand, 80)),
            ...Array.from({ length: 20 }, () => randomPath(rand, 2000)),
        ]

        for (const p of paths) {
            expect(decodePath(encodePath(p))).toBe(p)
        }
    })

    it('never encodes a slash into the filename', () => {
        const rand = mulberry32(0xdeadbeef)
        const paths = [
            ...Array.from({ length: 1000 }, () => randomPath(rand, 100)),
            ...Array.from({ length: 20 }, () => randomPath(rand, 2000)),
        ]

        for (const p of paths) {
            expect(encodePath(p)).not.toContain('/')
        }
    })

    it('returns malformed input unchanged without throwing', () => {
        const malformed = ['%', '%ZZ', '%E0%A4', '%E0%A4%B', '%C0', '%u0000']

        for (const name of malformed) {
            expect(() => decodePath(name)).not.toThrow()
            expect(decodePath(name)).toBe(name)
        }
    })

    it('does not throw for any well-formed string to either function', () => {
        const rand = mulberry32(0x0badf00d)
        const inputs = [
            ...Array.from({ length: 500 }, () => randomPath(rand, 50)),
            ...Array.from({ length: 100 }, () => randomPath(rand, 10).replace(/[^%]/g, '%')),
        ]

        for (const input of inputs) {
            expect(() => encodePath(input)).not.toThrow()
            expect(() => decodePath(input)).not.toThrow()
        }
    })

    it('throws a URIError when encoding a lone surrogate, and decodes any string', () => {
        // encodePath is a bare encodeURIComponent, which rejects strings that are
        // not well-formed UTF-16. Pinned so a change to that is a deliberate one;
        // decodePath, by contrast, falls back to the raw name.
        for (const lone of ['\uD800', 'a\uDC00b', '\uDBFF/x']) {
            expect(() => encodePath(lone)).toThrow(URIError)
            expect(decodePath(lone)).toBe(lone)
        }
    })
})
