import { describe, expect, it } from 'vitest'
import { bandsOf, bandViolations, type PageBand } from './marketing-bands'

const rules = (bands: PageBand[]): string[] => bandViolations(bands).map(v => v.rule)

describe('bandViolations', () => {
    it('passes the homepage sequence', () => {
        const home: PageBand[] = [
            'hero',
            'sand',
            'cream',
            'cream',
            'cream',
            'ink',
            'cream',
            'cream',
            'cream',
            'sand',
            'ink',
            'cream',
            'ink',
            'cream',
            'cream',
            'sand',
            'cta',
        ]

        expect(bandViolations(home)).toEqual([])
    })

    it('passes a short feature page', () => {
        expect(rules(['hero', 'cream', 'ink', 'cream', 'sand', 'cta'])).toEqual([])
    })

    it('wants the hero first and the CTA last', () => {
        expect(rules(['cream', 'hero', 'cta'])).toContain('hero-first')
        expect(rules(['hero', 'cream', 'cta', 'cream'])).toContain('cta-last')
        expect(rules(['hero', 'cream'])).toEqual(['cta-last'])
    })

    it('wants a light band straight after the hero', () => {
        expect(rules(['hero', 'ink', 'cream', 'cream', 'cta'])).toContain('light-after-hero')
    })

    it('never lets two dark bands touch', () => {
        expect(rules(['hero', 'cream', 'ink', 'ink', 'cream', 'cream', 'cream', 'cta'])).toContain('ink-next-to-ink')
        expect(rules(['hero', 'cream', 'cream', 'ink', 'cta'])).toContain('ink-next-to-ink')
    })

    it('never lets two sand bands touch', () => {
        expect(rules(['hero', 'sand', 'sand', 'cream', 'cta'])).toContain('sand-next-to-sand')
    })

    it('keeps ink to one band in three', () => {
        expect(rules(['hero', 'cream', 'ink', 'cream', 'ink', 'cream', 'cta'])).toContain('too-much-ink')
        expect(rules(['hero', 'cream', 'ink', 'cream', 'cream', 'ink', 'cream', 'cta'])).toEqual([])
    })

    it('allows one ink band on a short page', () => {
        expect(rules(['hero', 'cream', 'ink', 'cream', 'cta'])).toEqual([])
    })

    it('says nothing about an empty page', () => {
        expect(bandViolations([])).toEqual([])
    })
})

describe('bandsOf', () => {
    it('reads data-band in document order and ignores unknown values', () => {
        const root = document.createElement('div')

        root.innerHTML = '<section data-band="hero"></section><section data-band="cream"><div data-band="white"></div></section><section data-band="cta"></section>'
        expect(bandsOf(root)).toEqual(['hero', 'cream', 'cta'])
    })
})
