import { describe, expect, it } from 'vitest'
import { pageUrls } from './seo-indexnow.mjs'

const files = {
    index: '<sitemapindex xmlns="x"><sitemap><loc>pages</loc></sitemap><sitemap><loc>data</loc></sitemap></sitemapindex>',
    pages: '<urlset><url><loc>https://www.vulnes.is/a</loc></url><url><loc>https://www.vulnes.is/b</loc></url></urlset>',
    data: '<urlset><url><loc>https://www.vulnes.is/b</loc></url><url><loc>https://www.vulnes.is/c</loc></url></urlset>',
}

const read = async url => files[url]

describe('pageUrls', () => {
    it('lists the pages behind a sitemap index, each once, not the sitemap files', async () => {
        expect(await pageUrls('index', read)).toEqual(['a', 'b', 'c'].map(p => `https://www.vulnes.is/${p}`))
    })

    it('reads a plain sitemap', async () => {
        expect(await pageUrls('pages', read)).toEqual(['a', 'b'].map(p => `https://www.vulnes.is/${p}`))
    })
})
