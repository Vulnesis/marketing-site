// The public Virtual Patching and Countermeasures pages: each shows every format
// of its lane, keeps its tracking and structured data, runs no scroll effect, and
// writes no em dash.
import { mount } from '@vue/test-utils'
import { ref } from 'vue'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const track = vi.hoisted(() => ({ pageView: vi.fn(), event: vi.fn(), interaction: vi.fn() }))

vi.mock('@shared/ga4-client', () => ({
    useGA4: () => ({
        trackPageView: track.pageView,
        trackEvent: track.event,
        trackInteraction: track.interaction,
    }),
}))

vi.mock('vuetify', () => ({
    useTheme: () => ({ global: { name: ref('light'), current: ref({ dark: false }) } }),
}))

const stubs = {
    SeoPageLayout: { template: '<main><slot /></main>' },
    VContainer: { template: '<div><slot /></div>' },
    RouterLink: { props: ['to'], template: '<a :href="to"><slot /></a>' },
}

const mountPage = async (name: 'virtual-patching' | 'countermeasures') => {
    const Page = name === 'virtual-patching'
        ? (await import('./virtual-patching.vue')).default
        : (await import('./countermeasures.vue')).default

    return mount(Page, { global: { stubs } })
}

beforeEach(() => {
    vi.clearAllMocks()
    document.head.querySelectorAll('script[type="application/ld+json"]').forEach(s => s.remove())
})

describe.each([
    ['virtual-patching', ['Cloudflare WAF', 'AWS WAF', 'Snort', 'Suricata', 'ModSecurity', 'nginx', 'Layer 7 regex']],
    ['countermeasures', ['Sigma', 'YARA', 'STIX 2.1', 'OpenIOC']],
] as const)('%s page', (name, formatNames) => {
    it('names every format of its lane', async () => {
        const text = (await mountPage(name)).text()

        for (const f of formatNames) expect(text).toContain(f)
    })

    it('has one h1 and no em dash anywhere in its text', async () => {
        const w = await mountPage(name)

        expect(w.findAll('h1')).toHaveLength(1)
        expect(w.text()).not.toContain('—')
    })

    it('runs no scroll reveal', async () => {
        const w = await mountPage(name)

        expect(w.html()).not.toContain('reveal-on-scroll')
    })

    it('tracks the page view and adds, then removes, its structured data', async () => {
        const w = await mountPage(name)

        expect(track.pageView).toHaveBeenCalledWith(`/features/${name}`)

        const ld = document.head.querySelector('script[type="application/ld+json"]')

        expect(JSON.parse(ld!.textContent!)['@id']).toBe(`https://www.vulnes.is/features/${name}#webpage`)

        w.unmount()
        expect(document.head.querySelector('script[type="application/ld+json"]')).toBeNull()
    })

    it('tracks the register call to action and the link to the other lane', async () => {
        const w = await mountPage(name)
        const links = w.findAll('a')

        await links.find(a => a.attributes('href') === '/resolve/register')!.trigger('click')
        expect(track.event).toHaveBeenCalledWith('cta_click', expect.objectContaining({ action: 'register' }))

        const other = name === 'virtual-patching' ? '/features/countermeasures' : '/features/virtual-patching'

        await links.find(a => a.attributes('href') === other)!.trigger('click')
        expect(track.interaction).toHaveBeenCalledWith(
            'cross_link_click',
            'navigation',
            name === 'virtual-patching' ? 'countermeasures' : 'virtual-patching',
        )
    })
})

describe('virtual-patching diagrams', () => {
    it('draws the request path in order, with the application protected at the end', async () => {
        const w = await mountPage('virtual-patching')

        expect(w.findAll('.vp-path__name').map(n => n.text()))
            .toEqual(['Internet', 'Edge', 'Sensor', 'Web server', 'Your application'])
        expect(w.find('.vp-path__stop--end .vp-path__tag').text()).toBe('Protected')
    })

    it('states, per kind of exploit, which formats exist', async () => {
        const w = await mountPage('virtual-patching')
        const rows = w.findAll('.vp-matrix__table tbody tr').map(r => r.findAll('.vp-cell').map(c => c.text()))

        expect(rows).toEqual([
            ['Rule', 'Signature', 'None'],
            ['None', 'Signature', 'None'],
            ['None', 'None', 'Detection'],
            ['None', 'None', 'None'],
        ])
    })
})

describe('countermeasures diagrams', () => {
    it('tags each trace line with the format that catches it', async () => {
        const w = await mountPage('countermeasures')

        expect(w.findAll('.cm-trace__row').map(r => r.find('.cm-trace__pill').text().replace(/^\w\w\s*/, '')))
            .toEqual(['Sigma', 'YARA', 'YARA', 'OpenIOC', 'STIX 2.1'])
    })

    it('flows each format to the tool it loads into and what you can do', async () => {
        const w = await mountPage('countermeasures')

        expect(w.findAll('.cm-flow__outcome').map(o => o.text()))
            .toEqual(['Alert on it', 'Retro-hunt', 'Pivot on indicators', 'Sweep your hosts'])
    })
})
