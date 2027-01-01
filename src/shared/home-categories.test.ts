import { mount, RouterLinkStub } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import HomeCategories from '@/components/home/HomeCategories.vue'
import { HOME_CATEGORIES, HOME_CATEGORY_COLUMNS, HOME_CATEGORY_COUNT, HOME_CATEGORY_GROUP_OPEN, HOME_CATEGORY_OPEN } from './home-categories'

const groups = HOME_CATEGORY_COLUMNS.flat()
const items = groups.flatMap(g => g.items)

describe('home categories', () => {
    it('names each category and group once', () => {
        expect(new Set(items.map(c => c.abbr)).size).toBe(items.length)
        expect(new Set(groups.map(g => g.id)).size).toBe(groups.length)
    })

    it('counts what it shows', () => {
        expect(HOME_CATEGORY_COUNT).toBe(items.length)
        expect(HOME_CATEGORIES.eyebrow).toContain(`${items.length} security categories`)
    })

    it('links each category to one place', () => {
        for (const c of items) expect([c.link.to, c.link.href].filter(Boolean), c.abbr).toHaveLength(1)
    })

    it('opens a category that is in its own column, and a group that exists', () => {
        HOME_CATEGORY_COLUMNS.forEach((column, i) => {
            expect(column.flatMap(g => g.items).map(c => c.abbr)).toContain(HOME_CATEGORY_OPEN[i])
        })
        expect(groups.map(g => g.id)).toContain(HOME_CATEGORY_GROUP_OPEN)
    })
})

describe('HomeCategories', () => {
    const render = () => mount(HomeCategories, { global: { stubs: { RouterLink: RouterLinkStub } } })

    it('keeps every category and its answer in the page, open or not', () => {
        const text = render().text()

        for (const c of items) {
            expect(text).toContain(c.full)
            expect(text).toContain(c.description)
        }
    })

    it('keeps one category open in a column and leaves the other columns alone', async () => {
        const page = render()
        const opened = () => page.findAll('.hc__item--open .hc__abbr').map(e => e.text())

        expect(opened()).toEqual(HOME_CATEGORY_OPEN)
        await page.findAll('.hc__row')[0].trigger('click')
        expect(opened()).toEqual(['ASPM', ...HOME_CATEGORY_OPEN.slice(1)])
        expect(page.findAll('.hc__row')[0].attributes('aria-expanded')).toBe('true')
        await page.findAll('.hc__row')[0].trigger('click')
        expect(opened()).toEqual(HOME_CATEGORY_OPEN.slice(1))
    })
})
