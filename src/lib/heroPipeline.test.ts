import { describe, expect, it } from 'vitest'
import { heroActionPool, heroContextChips, heroIntelChips, rotateWindow } from './heroPipeline'

describe('rotateWindow', () => {
    const pool = ['a', 'b', 'c', 'd', 'e']

    it('returns the first N items at offset 0', () => {
        expect(rotateWindow(pool, 0, 3)).toEqual(['a', 'b', 'c'])
    })

    it('advances and wraps around the pool', () => {
        expect(rotateWindow(pool, 3, 3)).toEqual(['d', 'e', 'a'])
        expect(rotateWindow(pool, 5, 3)).toEqual(['a', 'b', 'c'])
    })

    it('never repeats an item within one window', () => {
        for (let offset = 0; offset < 12; offset++) {
            const win = rotateWindow(pool, offset, 4)
            expect(new Set(win).size).toBe(win.length)
        }
    })

    it('clamps window size to pool length', () => {
        expect(rotateWindow(['x'], 2, 3)).toEqual(['x'])
    })

    it('handles empty pools and non-positive sizes', () => {
        expect(rotateWindow([], 1, 3)).toEqual([])
        expect(rotateWindow(pool, 1, 0)).toEqual([])
    })
})

describe('hero pools', () => {
    it('pools are larger than their visible windows (4 / 3 / 4)', () => {
        expect(heroIntelChips.length).toBeGreaterThan(4)
        expect(heroContextChips.length).toBeGreaterThan(3)
        expect(heroActionPool.length).toBeGreaterThan(4)
    })

    it('action rows have unique subjects (used as v-for keys)', () => {
        const subjects = heroActionPool.map(a => a.subject)
        expect(new Set(subjects).size).toBe(subjects.length)
    })

    it('intel chips have unique keys; tool chips carry slugs, intel chips mdi icons', () => {
        const keys = heroIntelChips.map(c => c.key)
        expect(new Set(keys).size).toBe(keys.length)
        for (const c of heroIntelChips) {
            if (c.kind === 'tool') expect(c.slug).toBeTruthy()
            else expect(c.icon).toMatch(/^mdi-/)
        }
    })
})
