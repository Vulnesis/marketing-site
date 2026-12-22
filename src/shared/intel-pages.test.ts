import { describe, expect, it } from 'vitest'
import { BOUNTY_PAGES, intelPageFor, intelRedirectTarget, KEV_PAGES, pageForView, visibleViews } from './intel-pages'

describe('intel pages', () => {
    it('puts each view on exactly one page', () => {
        for (const pages of [KEV_PAGES, BOUNTY_PAGES]) {
            const views = pages.flatMap(p => p.views as string[])

            expect(new Set(views).size).toBe(views.length)
        }
        expect(KEV_PAGES.flatMap(p => p.views).sort()).toEqual(['catalog', 'overlap', 'trend'])
        expect(BOUNTY_PAGES.flatMap(p => p.views).sort()).toEqual(['cwe', 'overlap', 'platforms', 'programs'])
    })

    it('keeps the catalogue on /resolve/kev and moves the exposure to its own page', () => {
        expect(intelPageFor(KEV_PAGES, '/resolve/kev').views).toEqual(['catalog', 'trend'])
        expect(pageForView(KEV_PAGES, 'overlap')?.path).toBe('/resolve/kev-exposure')
    })

    it('sends an old bug bounty hash to the page that holds the view', () => {
        expect(pageForView(BOUNTY_PAGES, 'platforms')?.path).toBe('/resolve/bug-bounty-platforms')
        expect(pageForView(BOUNTY_PAGES, 'overlap')?.path).toBe('/resolve/bug-bounty-correlations')
        expect(pageForView(BOUNTY_PAGES, 'nonsense')).toBeNull()
    })

    it('hides the organisation views from a signed-out visitor', () => {
        const exposure = intelPageFor(KEV_PAGES, '/resolve/kev-exposure')

        expect(visibleViews(exposure, false)).toEqual([])
        expect(visibleViews(exposure, true)).toEqual(['overlap'])
        expect(visibleViews(intelPageFor(KEV_PAGES, '/resolve/kev'), false)).toEqual(['catalog', 'trend'])
    })

    it('falls back to the family\'s first page for an unknown path', () => {
        expect(intelPageFor(BOUNTY_PAGES, '/elsewhere').path).toBe('/resolve/bug-bounty')
    })
})

describe('intelRedirectTarget', () => {
    it('sends an old hash link to the page that holds the view, keeping the query', () => {
        expect(intelRedirectTarget({ path: '/resolve/kev', hash: '#overlap', query: { c: 'CVE-1' } }))
            .toEqual({ path: '/resolve/kev-exposure', hash: '#overlap', query: { c: 'CVE-1' } })
        expect(intelRedirectTarget({ path: '/resolve/bug-bounty', hash: '#cwe', query: {} })?.path).toBe('/resolve/bug-bounty-weaknesses')
    })

    it('leaves a link alone when it is on the right page, names no view, or is another page', () => {
        expect(intelRedirectTarget({ path: '/resolve/kev', hash: '#catalog', query: {} })).toBeNull()
        expect(intelRedirectTarget({ path: '/resolve/kev', hash: '', query: {} })).toBeNull()
        expect(intelRedirectTarget({ path: '/resolve/sca', hash: '#overlap', query: {} })).toBeNull()
    })
})
