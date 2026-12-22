import { describe, expect, it } from 'vitest'
import { getToolCategoryHints, TOOL_CATEGORIES, TOOL_CATEGORY_LABELS } from './tool-categories'

describe('tool categories', () => {
    it('maps a single-category tool page to its category', () => {
        expect(getToolCategoryHints('codeql')).toEqual(['sast'])
    })

    it('returns every category a tool is listed under, in category order', () => {
        expect(getToolCategoryHints('grype')).toEqual(['sca', 'container'])
    })

    it('returns only the categories that declare the page slug', () => {
        // Wiz is listed once, under cloud; the container catalogue deliberately
        // omits it (see the comment there), so it must not appear as container.
        expect(getToolCategoryHints('wiz')).toEqual(['cloud'])
    })

    it('returns an empty array for an unknown page slug', () => {
        expect(getToolCategoryHints('does-not-exist')).toEqual([])
    })

    it('ignores a listing that has no pageSlug even when its slug matches', () => {
        // Ruff appears in both sast and compilers, but the compilers entry has no
        // pageSlug (its slug is still 'ruff'), so only sast declares this page.
        expect(getToolCategoryHints('ruff')).toEqual(['sast'])
    })

    it('matches on the page slug, never on the vendor slug', () => {
        // Grype is listed with slug 'anchore' and pageSlug 'grype'.
        expect(getToolCategoryHints('anchore')).toEqual([])
    })

    it('keeps category ids unique', () => {
        const ids = TOOL_CATEGORIES.map(c => c.id)

        expect(new Set(ids).size).toBe(ids.length)
    })

    it('gives every category exactly one label', () => {
        expect(Object.keys(TOOL_CATEGORY_LABELS).sort()).toEqual(TOOL_CATEGORIES.map(c => c.id).sort())
    })
})
