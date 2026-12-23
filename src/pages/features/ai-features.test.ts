// /features/ai: the plan claims agree with each other, no price is written, the
// anchors other pages link to exist, and the two interactive diagrams work.
import { flushPromises, mount } from '@vue/test-utils'
import { ref } from 'vue'
import { describe, expect, it, vi } from 'vitest'
import { AI_PAGE, AI_PLANS, FIREWALL_CASES, HERO_FEATURES, PLAN_ROWS } from '@shared/ai-features-copy'
import { bandsOf, bandViolations } from '@shared/marketing-bands'
import head from '../../../site/data/head.json'
import AiFeatures from './ai-features.vue'

vi.mock('@shared/ga4-client', () => ({
    useGA4: () => ({ trackPageView: vi.fn(), trackEvent: vi.fn(), trackInteraction: vi.fn() }),
}))

vi.mock('vuetify', () => ({
    useTheme: () => ({ global: { name: ref('light'), current: ref({ dark: false }) } }),
}))

const page = () => mount(AiFeatures, {
    global: {
        stubs: {
            SeoPageLayout: { template: '<main><slot /></main>' },
            RouterLink: { props: ['to'], template: '<a :href="to"><slot /></a>' },
        },
        directives: { zoomImage: () => {} },
    },
})

describe('/features/ai', () => {
    it('keeps the anchors other pages link to', () => {
        const w = page()

        for (const id of ['agents', 'mcp-server', 'belai', 'ai-firewall', 'triage', 'pix-call', 'pix-sandbox', 'inventory', 'compliance', 'plans'])
            expect(w.findAll(`[id="${id}"]`), id).toHaveLength(1)
    })

    it('follows the band rules and has one h1', () => {
        const w = page()

        expect(bandViolations(bandsOf(w.element.parentElement ?? w.element))).toEqual([])
        expect(w.findAll('h1')).toHaveLength(1)
    })

    it('names plans and links to pricing without a price', () => {
        const w = page()

        expect(w.text()).not.toMatch(/[$€£]\s?\d|per month|a month|\/mo\b/i)
        expect(w.find('a[href="/pricing"]').exists()).toBe(true)
    })

    it('writes no em or en dash', () => {
        expect(page().text()).not.toMatch(/[–—]/)
    })

    it('shows what each plan includes as the visitor picks one', async () => {
        const w = page()
        const included = () => w.findAll('.picker__row--in').length

        for (const [i, plan] of AI_PLANS.entries()) {
            const button = w.findAll('.picker__plan')[i]

            await button.trigger('click')
            expect(button.text()).toBe(plan)
            expect(button.attributes('aria-pressed')).toBe('true')
            expect(included()).toBe(HERO_FEATURES.filter(f => f.from <= i).length)
        }
        expect(included()).toBe(HERO_FEATURES.length)
    })

    it('says the same about a feature in the picker and in the table', () => {
        const pairs = [
            ['Provider and model policy', 'Provider and model policy, decision logs'],
            ['EU AI Act, NIST AI RMF and ISO/IEC 42001 reports', 'AI compliance reports and exports'],
            ['Personal data redaction and content rules', 'Content rules and personal data redaction'],
            ['Agent tool rules and approvals', 'Agent rules and approvals'],
            ['Package Firewall on every supported registry', 'Package Firewall, every supported registry'],
        ]

        for (const [hero, row] of pairs) {
            const from = HERO_FEATURES.find(f => f.what === hero)?.from
            const first = PLAN_ROWS.find(r => r.what === row)?.cells.findIndex(c => c === true)

            expect(first, row).toBe(from)
        }
    })

    it('runs each example request through the firewall checks', async () => {
        const w = page()

        for (const [i, c] of FIREWALL_CASES.entries()) {
            await w.findAll('.demo__case')[i].trigger('click')
            await flushPromises()
            expect(w.find('.demo__sent').text()).toBe(c.sent)
            expect(w.find('.demo__out').text()).toBe(c.out)
            expect(w.findAll('.gate__verdict').map(v => v.text().replace(/^[✓✕!]\s*/, ''))).toEqual(c.verdicts)
        }
    })

    it('has the same title, description and keywords in the prerendered head', () => {
        const entry = (head as unknown as Record<string, { title: string, description: string, keywords: string }>)['/features/ai']

        expect(entry.title).toBe(`${AI_PAGE.title} | Vulnesis`)
        expect(entry.description).toBe(AI_PAGE.description)
        expect(entry.keywords).toBe(AI_PAGE.keywords)
        expect(AI_PAGE.description.length).toBeLessThanOrEqual(160)
    })
})
