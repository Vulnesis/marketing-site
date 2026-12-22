// The shared marketing pieces carry the page's structure: one h1 in the hero, a
// data-band on every band so the sequence rules can read a rendered page, and a
// closing CTA whose demo button the page tests count.
import { mount } from '@vue/test-utils'
import { h } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'
import { describe, expect, it, vi } from 'vitest'
import { bandsOf, bandViolations } from '@shared/marketing-bands'
import MkBand from './mk-band.vue'
import MkCta from './mk-cta.vue'
import MkFaq from './mk-faq.vue'
import MkHero from './mk-hero.vue'
import MkInk from './mk-ink.vue'

const trackInteraction = vi.fn()

vi.mock('@shared/ga4-client', () => ({ useGA4: () => ({ trackInteraction }) }))

const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/:rest(.*)*', component: { render: () => h('div') } }],
})

const global = { plugins: [router] }

describe('MkHero', () => {
    it('renders one h1 with the title slot and a mint word', () => {
        const w = mount(MkHero, {
            global,
            props: { eyebrow: 'Resolve Platform', lede: 'What it does.' },
            slots: { title: 'Fix what is <em>reachable</em> first' },
        })

        expect(w.findAll('h1')).toHaveLength(1)
        expect(w.find('h1').text()).toBe('Fix what is reachable first')
        expect(w.find('h1 em').text()).toBe('reachable')
        expect(w.find('.mk-hero__ey').text()).toBe('Resolve Platform')
        expect(w.attributes('data-band')).toBe('hero')
    })

    it('is text only without a visual slot and a split with one', () => {
        const text = mount(MkHero, { global, slots: { title: 'A' } })
        const split = mount(MkHero, { global, slots: { title: 'A', visual: '<svg role="img" aria-label="x"></svg>' } })

        expect(text.classes()).toContain('mk-hero--text')
        expect(text.find('.mk-hero__visual').exists()).toBe(false)
        expect(split.classes()).not.toContain('mk-hero--text')
        expect(split.find('.mk-hero__visual svg').exists()).toBe(true)
    })

    it('shows the meta line only when given', () => {
        expect(mount(MkHero, { global, slots: { title: 'A' } }).find('.mk-hero__meta').exists()).toBe(false)
        expect(mount(MkHero, { global, props: { meta: '27 October 2026' }, slots: { title: 'A' } }).find('.mk-hero__meta').text()).toBe('27 October 2026')
    })
})

describe('MkBand', () => {
    it('marks its tone and padding modifiers', () => {
        const ink = mount(MkBand, { props: { tone: 'ink', id: 'proof' }, slots: { default: 'x' } })
        const flush = mount(MkBand, { props: { flush: true, short: true }, slots: { default: 'x' } })

        expect(ink.attributes('data-band')).toBe('ink')
        expect(ink.attributes('id')).toBe('proof')
        expect(ink.classes()).toContain('mk-section--ink')
        expect(flush.attributes('data-band')).toBe('cream')
        expect(flush.classes()).toContain('mk-section--flush-top')
        expect(flush.classes()).not.toContain('mk-section--short-top')
    })

    it('wraps the slot in the column unless told not to', () => {
        expect(mount(MkBand, { slots: { default: '<p>x</p>' } }).find('.mk-wrap p').exists()).toBe(true)
        expect(mount(MkBand, { props: { wrap: false }, slots: { default: '<p>x</p>' } }).find('.mk-wrap').exists()).toBe(false)
    })
})

describe('MkCta', () => {
    it('offers the demo request and a second link by default', () => {
        const w = mount(MkCta, { global, props: { lede: 'Talk to us.' }, slots: { title: '<em>Ready</em> to start?' } })

        expect(w.attributes('data-band')).toBe('cta')
        expect(w.find('h2 em').text()).toBe('Ready')
        expect(w.findAll('.get-demo')).toHaveLength(1)
        expect(w.find('a').attributes('href')).toBe('/features/community')
    })

    it('records a click on the second link', async () => {
        const w = mount(MkCta, { global, props: { secondaryTo: '/pricing', secondaryText: 'Pricing' }, slots: { title: 'Go' } })

        await w.find('a').trigger('click')
        expect(trackInteraction).toHaveBeenCalledWith('cross_link_click', 'navigation', '/pricing')
    })
})

describe('docs links on the hero and the closing band', () => {
    it('adds a docs action to the hero and records the click', async () => {
        const w = mount(MkHero, { global, props: { docsHref: 'https://docs.vulnes.is/siem/', docsLabel: 'Guardian SIEM docs', docsTrack: 'docs_siem' }, slots: { title: 'A' } })
        const a = w.find('.mk-hero__actions a.mk-hero__docs')

        expect(a.attributes('href')).toBe('https://docs.vulnes.is/siem/')
        expect(a.attributes('target')).toBe('_blank')
        expect(a.text()).toBe('Guardian SIEM docs')
        await a.trigger('click')
        expect(trackInteraction).toHaveBeenCalledWith('cross_link_click', 'navigation', 'docs_siem')
    })

    it('adds a docs link under the closing actions', async () => {
        const w = mount(MkCta, { global, props: { docsHref: 'https://docs.vulnes.is/sca/', docsLabel: 'SCA documentation', docsTrack: 'docs_sca_footer' }, slots: { title: 'Go' } })
        const a = w.find('a.mk-cta__docs')

        expect(a.attributes('href')).toBe('https://docs.vulnes.is/sca/')
        expect(a.text()).toBe('SCA documentation')
        await a.trigger('click')
        expect(trackInteraction).toHaveBeenCalledWith('cross_link_click', 'navigation', 'docs_sca_footer')
    })

    it('shows neither without a docs href', () => {
        expect(mount(MkHero, { global, slots: { title: 'A' } }).find('.mk-hero__docs').exists()).toBe(false)
        expect(mount(MkCta, { global, slots: { title: 'A' } }).find('.mk-cta__docs').exists()).toBe(false)
    })
})

describe('MkFaq', () => {
    it('renders every question on the sand band', () => {
        const w = mount(MkFaq, { props: { items: [{ q: 'Is it free?', a: 'The community edition is.' }, { q: 'Where?', a: 'Anywhere.' }] } })

        expect(w.attributes('data-band')).toBe('sand')
        expect(w.findAll('dt').map(d => d.text())).toEqual(['Is it free?', 'Where?'])
        expect(w.find('[itemtype="https://schema.org/FAQPage"]').exists()).toBe(true)
        expect(w.findAll('[itemprop="mainEntity"]')).toHaveLength(2)
        expect(w.find('[itemprop="acceptedAnswer"] [itemprop="text"]').text()).toBe('The community edition is.')
    })
})

describe('a page built from the pieces', () => {
    it('reads back as a sequence that passes the band rules', () => {
        const Page = {
            render: () => h('div', [
                h(MkHero, null, { title: () => 'Title' }),
                h(MkBand, { tone: 'cream' }, () => 'a'),
                h(MkBand, { tone: 'ink' }, () => 'b'),
                h(MkBand, { tone: 'cream' }, () => 'c'),
                h(MkFaq, { items: [{ q: 'q', a: 'a' }] }),
                h(MkCta, null, { title: () => 'Go' }),
            ]),
        }

        const w = mount(Page, { global })
        const bands = bandsOf(w.element)

        expect(bands).toEqual(['hero', 'cream', 'ink', 'cream', 'sand', 'cta'])
        expect(bandViolations(bands)).toEqual([])
    })
})

describe('MkInk', () => {
    it('renders its slot in the requested element', () => {
        const w = mount(MkInk, { props: { tag: 'section' }, slots: { default: '<p>x</p>' } })

        expect(w.element.tagName).toBe('SECTION')
        expect(w.find('p').text()).toBe('x')
    })
})
