import { describe, expect, it } from 'vitest'
import {
    allKeywords,
    allTags,
    articleByPath,
    articles,
    articlesBySlug,
    buildTile,
    upcomingVendorArchives,
    VENDOR_MDI_MAP,
    VENDOR_SVG_MAP,
    vendorArchives,
} from './articles'
import docsSlugs from './docs-slugs.json'

describe('articles manifest', () => {
    it('gives every article a unique slug and path', () => {
        const slugs = articles.map(a => a.slug)
        const paths = articles.map(a => a.path)

        expect(new Set(slugs).size).toBe(slugs.length)
        expect(new Set(paths).size).toBe(paths.length)
    })

    it('routes every article under /articles/', () => {
        for (const a of articles) {
            expect(a.path.startsWith('/articles/'), a.path).toBe(true)
        }
    })

    it('marks featured as a boolean', () => {
        for (const a of articles) {
            expect(typeof a.featured, a.slug).toBe('boolean')
        }
    })
})

describe('articleByPath', () => {
    it('returns the article whose path matches', () => {
        expect(articleByPath('/articles/patch-tuesday')?.slug).toBe('patch-tuesday')
    })

    it('returns undefined for an unknown path', () => {
        expect(articleByPath('/articles/does-not-exist')).toBeUndefined()
    })
})

describe('articlesBySlug', () => {
    it('looks up every article by its slug', () => {
        for (const a of articles) {
            expect(articlesBySlug[a.slug]).toBe(a)
        }
    })
})

describe('vendorArchives', () => {
    it('returns only articles with a vendor', () => {
        const archives = vendorArchives()

        expect(archives.length).toBeGreaterThan(0)
        expect(archives.length).toBeLessThan(articles.length)
        for (const a of archives) expect(a.vendor).toBeTruthy()
    })

    it('never returns an empty-vendor entry', () => {
        for (const a of vendorArchives()) {
            expect((a.vendor ?? '').trim()).not.toBe('')
        }
    })

    it('gives every vendor an mdi or svg icon, never a letter mark', () => {
        for (const a of vendorArchives()) {
            const vendor = a.vendor ?? ''
            const hasIcon = VENDOR_MDI_MAP[vendor] !== undefined || VENDOR_SVG_MAP[vendor] !== undefined

            expect(hasIcon, vendor).toBe(true)
        }
    })

    it('gives every upcoming vendor tile an mdi or svg icon too', () => {
        for (const { vendor } of upcomingVendorArchives) {
            const hasIcon = VENDOR_MDI_MAP[vendor] !== undefined || VENDOR_SVG_MAP[vendor] !== undefined

            expect(hasIcon, vendor).toBe(true)
        }
    })
})

describe('allKeywords', () => {
    it('is unique, sorted and covers the manifest keywords', () => {
        const keywords = allKeywords()

        expect(new Set(keywords).size).toBe(keywords.length)
        expect(keywords).toEqual([...keywords].sort((x, y) => x.localeCompare(y)))

        for (const a of articles) {
            for (const keyword of a.keywords.split(',').map(s => s.trim()).filter(Boolean)) {
                expect(keywords, keyword).toContain(keyword)
            }
        }
    })
})

describe('allTags', () => {
    it('is unique, sorted and covers the manifest tags', () => {
        const tags = allTags()

        expect(new Set(tags).size).toBe(tags.length)
        expect(tags).toEqual([...tags].sort((x, y) => x.localeCompare(y)))

        for (const a of articles) {
            for (const tag of a.tags) expect(tags, tag).toContain(tag)
        }
    })
})

describe('buildTile', () => {
    it('uses the display name when the vendor has one', () => {
        expect(buildTile('Microsoft').label).toBe('Microsoft Patch Tuesday')
    })

    it('falls back to the vendor name', () => {
        expect(buildTile('Apple').label).toBe('Apple')
    })

    it('passes to, mdi, svg and soon through', () => {
        expect(buildTile('Microsoft', '/articles/patch-tuesday', true)).toEqual({
            name: 'Microsoft',
            label: 'Microsoft Patch Tuesday',
            to: '/articles/patch-tuesday',
            mdi: 'mdi-microsoft',
            svg: undefined,
            soon: true,
        })
        expect(buildTile('Cloudflare').svg).toBeTruthy()
    })
})

describe('article docs links', () => {
    const slugs = new Set<string>(docsSlugs)

    it('gives every product announcement at least one docs link', () => {
        const missing = articles
            .filter(a => a.category === 'Product' && !a.path.includes('archive'))
            .filter(a => !a.docs?.length)
            .map(a => a.path)

        expect(missing).toEqual([])
    })

    it('gives research and vendor archive pieces none', () => {
        const withDocs = articles.filter(a => a.vendor || a.path.endsWith('-archive') || a.path === '/articles/patch-tuesday').filter(a => a.docs?.length)

        expect(withDocs.map(a => a.path)).toEqual([])
    })

    it('points every docs link at a page that exists', () => {
        for (const a of articles) {
            for (const d of a.docs ?? []) {
                expect(d.href.startsWith('https://docs.vulnes.is/'), d.href).toBe(true)
                expect(slugs.has(d.href.replace('https://docs.vulnes.is', '')), `${a.path} ${d.href}`).toBe(true)
                expect(d.label).not.toMatch(/—/)
            }
        }
    })
})
