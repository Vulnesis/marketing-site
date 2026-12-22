import { describe, expect, it } from 'vitest'
import { makeUuid } from './ids'

const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/

describe('makeUuid', () => {
    it('builds a well-formed version-4 UUID', () => {
        for (const id of [0, 1, 2, 255, 0xffffffffffff]) expect(makeUuid(id, 'launch')).toMatch(UUID_V4)
    })

    it('is stable for a pair, and differs by seed and by kind', () => {
        expect(makeUuid(1, 'launch')).toBe(makeUuid(1, 'launch'))
        expect(makeUuid(1, 'launch')).not.toBe(makeUuid(2, 'launch'))
        expect(makeUuid(1, 'launch')).not.toBe(makeUuid(1, 'avatar'))
    })

    it('refuses a seed that does not fit the node field', () => {
        expect(() => makeUuid(-1, 'host')).toThrow(RangeError)
        expect(() => makeUuid(1.5, 'host')).toThrow(RangeError)
        expect(() => makeUuid(2 ** 48, 'host')).toThrow(RangeError)
    })
})
