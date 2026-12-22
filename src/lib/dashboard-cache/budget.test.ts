import { describe, expect, it } from 'vitest'
import { approxBytes, isPersistable, MAX_ENTRY_BYTES, selectEvictions } from './budget'

const row = (k: string, u: number, b: number) => ({ k, u, b })

describe('approxBytes', () => {
    it('sizes a payload and treats an unserialisable one as too big', () => {
        expect(approxBytes({ a: 1 })).toBe(JSON.stringify({ a: 1 }).length)
        expect(approxBytes(undefined)).toBe(0)

        const cyclic: Record<string, unknown> = {}

        cyclic.self = cyclic

        expect(isPersistable(approxBytes(cyclic))).toBe(false)
    })

    it('excludes an oversized payload from persistence', () => {
        expect(isPersistable(MAX_ENTRY_BYTES)).toBe(true)
        expect(isPersistable(MAX_ENTRY_BYTES + 1)).toBe(false)
    })
})

describe('selectEvictions', () => {
    it('evicts nothing while within both caps', () => {
        const rows = [row('a', 3, 10), row('b', 1, 10)]

        expect(selectEvictions(rows, { maxEntries: 5, maxBytes: 100 })).toEqual([])
    })

    it('drops least-recently-used first to satisfy the entry cap', () => {
        const rows = [row('new', 300, 10), row('old', 100, 10), row('mid', 200, 10)]

        expect(selectEvictions(rows, { maxEntries: 2, maxBytes: 1000 })).toEqual(['old'])
    })

    it('keeps dropping until the byte cap is satisfied', () => {
        const rows = [row('a', 100, 500), row('b', 200, 500), row('c', 300, 500)]

        // Only one 500-byte row may survive.
        expect(selectEvictions(rows, { maxEntries: 99, maxBytes: 500 })).toEqual(['a', 'b'])
    })

    it('ranks by last-used, not by fetched-at order', () => {
        // 'stale-but-watched' was fetched first but is used most: it survives.
        const rows = [row('stale-but-watched', 900, 10), row('fresh-but-ignored', 100, 10)]

        expect(selectEvictions(rows, { maxEntries: 1, maxBytes: 1000 })).toEqual(['fresh-but-ignored'])
    })
})
