import { describe, expect, it } from 'vitest'
import { BENCHMARK, benchmarkPct, categoriesWriting, SAST_SAMPLES, SCAN_CATEGORIES, SCAN_OVERVIEW } from './code-scanner-content'

const EM_DASH = '—'

describe('code scanner content', () => {
    it('has twelve categories with unique ids', () => {
        expect(SCAN_CATEGORIES).toHaveLength(12)
        expect(new Set(SCAN_CATEGORIES.map(c => c.id)).size).toBe(12)
    })

    it('gives nine categories a feature page of their own, as the overview says', () => {
        expect(SCAN_CATEGORIES.filter(c => c.to)).toHaveLength(9)
        expect(SCAN_OVERVIEW.description).toContain('Nine have a page of their own')
    })

    it('writes every category to at least one artefact', () => {
        for (const c of SCAN_CATEGORIES) expect(c.artefacts.length).toBeGreaterThan(0)
    })

    it('routes only malware to the exit code gate', () => {
        expect(categoriesWriting('exit').map(c => c.id)).toEqual(['malware'])
        expect(categoriesWriting('vex').map(c => c.id)).toEqual(['vex'])
    })

    it('keeps em dashes out of every piece of copy', () => {
        const copy = [
            ...SCAN_CATEGORIES.flatMap(c => [c.title, c.description, ...c.features]),
            ...SAST_SAMPLES.map(s => s.title),
            SCAN_OVERVIEW.title,
            SCAN_OVERVIEW.description,
        ]

        for (const s of copy) expect(s).not.toContain(EM_DASH)
    })

    it('orders the benchmark from highest to lowest and keeps 19 scanners', () => {
        expect(BENCHMARK).toHaveLength(19)
        for (let i = 1; i < BENCHMARK.length; i++) expect(BENCHMARK[i - 1].score).toBeGreaterThanOrEqual(BENCHMARK[i].score)
    })

    it('computes the published percentages', () => {
        expect(benchmarkPct(98)).toBe(74.2)
        expect(benchmarkPct(26)).toBe(19.7)
        expect(benchmarkPct(4)).toBe(3)
    })
})
