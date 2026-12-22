// An article about a product ends with a Documentation list read from
// ArticleMeta.docs; every other page renders without one.
import { mount } from '@vue/test-utils'
import { h } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'
import { describe, expect, it, vi } from 'vitest'
import SeoPageLayout from './SeoPageLayout.vue'

const trackInteraction = vi.fn()
const trackEvent = vi.fn()

vi.mock('@shared/ga4-client', () => ({ useGA4: () => ({ trackInteraction, trackEvent }) }))

const stubs = { NavigationHeader: true, SiteFooter: true }

async function mountAt(path: string) {
    const router = createRouter({
        history: createMemoryHistory(),
        routes: [{ path: '/:rest(.*)*', component: { render: () => h('div') } }],
    })

    await router.push(path)

    return mount(SeoPageLayout, {
        props: { title: 'T', description: 'D' },
        slots: { default: '<p>Body</p>' },
        global: { plugins: [router], stubs },
    })
}

describe('SeoPageLayout', () => {
    it('lists the docs for a product article', async () => {
        const w = await mountAt('/articles/announcing-mcp-server')
        const links = w.findAll('.article-docs a')

        expect(w.find('.article-docs h2').text()).toBe('Documentation')
        expect(links.map(a => a.attributes('href'))).toEqual([
            'https://docs.vulnes.is/mcp-server/',
            'https://docs.vulnes.is/mcp-server/get-started/quickstart/',
        ])
        expect(links[0].attributes('rel')).toBe('noopener noreferrer')

        await links[0].trigger('click')
        expect(trackInteraction).toHaveBeenCalledWith('cross_link_click', 'navigation', 'https://docs.vulnes.is/mcp-server/')
    })

    it('renders no docs list on a research piece or a non-article page', async () => {
        expect((await mountAt('/articles/patch-tuesday')).find('.article-docs').exists()).toBe(false)
        expect((await mountAt('/pricing')).find('.article-docs').exists()).toBe(false)
    })

    it('reports scroll depth on a feature page only', async () => {
        const root = document.documentElement
        const scrollMarks = () => trackEvent.mock.calls.map(c => c[0]).filter((n: string) => n.startsWith('scroll_depth_'))

        Object.defineProperty(root, 'scrollHeight', { configurable: true, value: 4000 })
        Object.defineProperty(root, 'clientHeight', { configurable: true, value: 1000 })
        root.scrollTop = 1600

        const pricing = await mountAt('/pricing')

        window.dispatchEvent(new Event('scroll'))
        expect(scrollMarks()).toEqual([])
        pricing.unmount()

        const feature = await mountAt('/features/guardian')

        window.dispatchEvent(new Event('scroll'))
        window.dispatchEvent(new Event('scroll'))
        expect(scrollMarks()).toEqual(['scroll_depth_25', 'scroll_depth_50'])
        feature.unmount()
        root.scrollTop = 0
    })

    it('renders without a router', () => {
        const w = mount(SeoPageLayout, { props: { title: 'T', description: 'D' }, global: { stubs } })

        expect(w.find('.article-docs').exists()).toBe(false)
    })
})
