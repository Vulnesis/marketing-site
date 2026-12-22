import { flushPromises, shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const pages = {
    ...import.meta.glob<{ default: object }>('../components/articles/*MonthlyHistory.vue'),
    ...import.meta.glob<{ default: object }>('../components/articles/PatchTuesdayHistory.vue'),
}

const many = <T>(n: number, make: (i: number) => T): T[] => Array.from({ length: n }, (_, i) => make(i))

// Every vendor's field names at once, so one month fits all of the archives.
const detail = {
    month: '2026-12', dateSlug: '2026-12-08', title: 'December 2026', releaseDate: 0,
    advisoryCount: 60, rhsaCount: 60, cveCount: 60, exploitedCount: 0, severityCounts: {}, sourceBreakdown: {},
    advisories: many(60, i => ({
        advisoryId: `ADV-${i}`, rhsaId: `ADV-${i}`, cveId: `CVE-2026-${1000 + i}`, trackingId: `T-${i}`, kind: 'x', type: 'RHSA',
        severity: 'High', datePublished: 1_797_843_386_000 - i * 1000, isExploited: false, advisoryUrl: 'https://example.com',
        cveAliases: many(30, n => `CVE-2026-${i}-${n}`),
        products: many(30, n => ({ productName: `p${n}`, status: 'fixed' })),
        productFamilies: [{ familyName: 'f', products: many(30, n => ({ csafProductId: `p${n}`, productName: `p${n}`, status: 'fixed', versions: [] })) }],
    })),
}

describe('vendor archives', () => {
    beforeEach(() => {
        setActivePinia(createPinia())
        vi.stubGlobal('fetch', vi.fn(async () => new Response('{}', { status: 404 })))
        Element.prototype.scrollIntoView = vi.fn()
    })
    afterEach(() => { window.location.hash = '' })

    it('covers every archive', () => { expect(Object.keys(pages)).toHaveLength(12) })

    it.each(Object.keys(pages))('%s draws a busy month in steps', async path => {
        const { default: page } = await pages[path]()
        const w = shallowMount(page, { props: { detail } as never, global: { stubs: { ArchiveShowMore: false, VBtn: { template: '<button><slot /></button>' } } } })
        await flushPromises()

        const cards = () => w.findAll('article.pt-advisory')
        expect(cards()).toHaveLength(25)
        expect(cards()[0].findAll('tbody tr')).toHaveLength(10)

        await cards()[0].findAll('button').find(b => b.text() === 'Show all 30 products')!.trigger('click')
        expect(cards()[0].findAll('tbody tr')).toHaveLength(30)
        expect(cards()[1].findAll('tbody tr')).toHaveLength(10)

        const last = cards()[24].attributes('id')
        await w.findAll('button').find(b => b.text() === 'Show 25 more')!.trigger('click')
        expect(cards()).toHaveLength(50)
        expect(w.text()).toContain('10 of 60 advisories not shown yet')

        // A link to an advisory that is not in the first step still finds it.
        const linked = cards()[40].attributes('id')!
        expect(linked).not.toBe(last)
        w.unmount()
        window.location.hash = `#${linked}`
        const again = shallowMount(page, { props: { detail } as never })
        await flushPromises()
        expect(again.findAll('article.pt-advisory').map(c => c.attributes('id'))).toContain(linked)
        expect(again.findAll('article.pt-advisory')).toHaveLength(26)
        again.unmount()
    })
})
