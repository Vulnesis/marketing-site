import { describe, expect, it } from 'vitest'
import { decodeRolling, encodeRolling } from './rolling'

// Hand-rolled 32-bit LCG so the generated corpus is deterministic without
// pulling in fast-check, the same shape used across the repo's property tests.
// Math.imul keeps the multiply exact in 32 bits; the low bits of an LCG cycle
// quickly, so draws use the higher bits.
let seed = 7

const rnd = (n: number): number => {
    seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff

    return (seed >>> 8) % n
}

// A version string over the safe alphabet. `,`, whitespace and the range
// operators `<>=*|` are absent, so every element passes check().
const SAFE_ALPHABET = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz.+-'

const version = (): string => {
    let out = ''
    for (let i = 0, len = 1 + rnd(8); i < len; i++) out += SAFE_ALPHABET[rnd(SAFE_ALPHABET.length)]

    return out
}

const distinctList = (): string[] => [...new Set(Array.from({ length: rnd(6) }, version))]

// A comma-separated string decodeRolling accepts: each slot is a valid version
// or empty, optionally padded with whitespace, with commas between.
const messy = (): string => {
    const parts: string[] = []
    for (let i = 0, len = rnd(8); i < len; i++) {
        const v = rnd(4) === 0 ? '' : version()
        const pad = rnd(2) ? ' ' : ''
        parts.push(`${pad}${v}${pad}`)
    }

    return `${rnd(2) ? ' ' : ''}${parts.join(',')}${rnd(2) ? ' ' : ''}`
}

// A version with exactly one forbidden character spliced in: whitespace, a
// range operator or a comma.
const FORBIDDEN = [' ', '\t', '\n', '<', '>', '=', '*', '|', ',']

const badVersion = (): string => {
    const base = version()
    const at = rnd(base.length + 1)

    return base.slice(0, at) + FORBIDDEN[rnd(FORBIDDEN.length)] + base.slice(at)
}

describe('encodeRolling', () => {
    it('joins versions with a comma', () => {
        expect(encodeRolling(['0.17.0', '0.17.1rc1', '0.15.22'])).toBe('0.17.0,0.17.1rc1,0.15.22')
        expect(encodeRolling(['1.2.3'])).toBe('1.2.3')
        expect(encodeRolling([])).toBe('')
    })

    it('rejects an empty element, whitespace, range operators and a comma', () => {
        for (const bad of ['', ' ', '1.0 .0', '1.0.0\n', '>=1.0.0', '1.*', '1|2', '1=2', '1.0,0']) {
            expect(() => encodeRolling(['2.0.0', bad])).toThrow()
        }
    })
})

describe('decodeRolling', () => {
    it('round-trips an encoded list', () => {
        const list = ['0.17.0', '0.17.1rc1', '0.15.22', 'v1.2.3+build.5']

        expect(decodeRolling(encodeRolling(list))).toEqual(list)
    })

    it('trims, drops empties and keeps the first of a duplicate', () => {
        expect(decodeRolling(' 1.0.0 , ,2.0.0,1.0.0,,3.0.0 ')).toEqual(['1.0.0', '2.0.0', '3.0.0'])
    })

    it('is empty for an empty string', () => {
        expect(decodeRolling('')).toEqual([])
        expect(decodeRolling(' , ,')).toEqual([])
    })

    it('throws on an element with whitespace or an operator', () => {
        expect(() => decodeRolling('1.0.0,1 0')).toThrow()
        expect(() => decodeRolling('>=1.0.0')).toThrow()
        expect(() => decodeRolling('1.0.0,2.*')).toThrow()
        expect(() => decodeRolling('1|2')).toThrow()
    })
})

describe('rolling property tests', () => {
    it('round-trips every generated distinct list, preserving order', () => {
        seed = 2024

        for (let i = 0; i < 1000; i++) {
            const list = distinctList()

            expect(decodeRolling(encodeRolling(list)), `list ${JSON.stringify(list)}`).toEqual(list)
        }
    })

    it('is stable when a decoded list is re-encoded and decoded again', () => {
        // decodeRolling maps string -> list, so idempotence of decode is stated
        // over the normal form: re-encoding the decoded list and decoding again.
        seed = 7

        for (let i = 0; i < 1000; i++) {
            const s = messy()

            expect(decodeRolling(encodeRolling(decodeRolling(s))), `input ${JSON.stringify(s)}`).toEqual(decodeRolling(s))
        }
    })

    it('is idempotent to encode an already-clean list', () => {
        seed = 42

        for (let i = 0; i < 1000; i++) {
            const list = distinctList()

            expect(encodeRolling(decodeRolling(encodeRolling(list))), `list ${JSON.stringify(list)}`).toBe(encodeRolling(list))
        }
    })

    it('never throws decoding comma-free safe strings, commas or empties', () => {
        seed = 1337

        for (let i = 0; i < 1000; i++) expect(() => decodeRolling(version())).not.toThrow()

        expect(() => decodeRolling('')).not.toThrow()
        expect(() => decodeRolling(',,,')).not.toThrow()
        expect(() => decodeRolling(' , , ')).not.toThrow()
    })

    it('throws decoding any slot that carries a range operator, wherever it sits', () => {
        // Whitespace and commas are not used here: decode trims each slot and
        // splits on commas, so only an operator survives into check().
        seed = 4242

        for (let i = 0; i < 1000; i++) {
            const base = version()
            const at = rnd(base.length + 1)
            const bad = base.slice(0, at) + '<>=*|'[rnd(5)] + base.slice(at)

            expect(() => decodeRolling(`${version()},${bad}`), `slot ${JSON.stringify(bad)}`).toThrow(/range operator/)
        }
    })

    it('throws to encode a single element carrying whitespace, an operator or a comma', () => {
        seed = 99

        for (let i = 0; i < 1000; i++) {
            expect(() => encodeRolling([version()]), `iteration ${i}`).not.toThrow()
            expect(() => encodeRolling([badVersion()]), `iteration ${i}`).toThrow()
        }
    })
})
