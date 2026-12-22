// The /pricing questions and the agent-capacity block share one source with the crawler
// copy. Every figure about a Keleustes Sandbox is held to the sizes the console sells.
import { describe, expect, it } from 'vitest'
import { PIX_SANDBOX_SIZES } from './pix-sandbox-sizes'
import { ENTERPRISE_ADDONS_RULE, PRO_EXTRA_KEY_CENTS, productBySlug } from './pricing-catalogue'
import { GUARDIAN_COMPARISON, GUARDIAN_PACKS, packLine } from './guardian-packs'
import { PRICING_CAPACITY, PRICING_FAQ, PRICING_HERO, PRICING_PERSONAS, guardianPackSentence, keysFaqAnswer, pricingFaqFor, sandboxCapacityCards, sandboxCapacitySentence } from './pricing-faq'

describe('agent capacity', () => {
    it('says 7, 14 and 28 agents at $85, $180 and $350 a month, and nothing else', () => {
        expect(sandboxCapacityCards().map(c => [c.label, c.price, c.agents])).toEqual([
            ['Small', '$85 a month', 'Up to 7 agents'],
            ['Medium', '$180 a month', 'Up to 14 agents'],
            ['Large', '$350 a month', 'Up to 28 agents'],
        ])
        expect(sandboxCapacitySentence()).toBe('Small $85 a month with up to 7 agents, Medium $180 a month with up to 14 agents and Large $350 a month with up to 28 agents')
    })

    it('reads every figure from the sandbox sizes', () => {
        const cards = sandboxCapacityCards()

        PIX_SANDBOX_SIZES.forEach((s, i) => {
            expect(cards[i].price).toBe(`$${s.priceCents / 100} a month`)
            expect(cards[i].agents).toBe(`Up to ${s.agents} agents`)
        })
    })

    it('agrees with the catalogue card for the Keleustes Sandbox', () => {
        const features = productBySlug('pix-sandbox')?.features.join(' ') ?? ''

        for (const s of PIX_SANDBOX_SIZES) expect(features).toContain(`up to ${s.agents} agents, $${s.priceCents / 100}`)
    })

    it('claims no benchmark, saving or comparison', () => {
        const text = JSON.stringify([PRICING_CAPACITY, sandboxCapacityCards(), PRICING_FAQ.find(f => f.question.startsWith('How many agents'))])

        expect(text).not.toMatch(/saves?\b|cheaper|per cent|%|faster|benchmark|ROI/i)
    })
})

describe('the Guardian card', () => {
    const card = productBySlug('guardian')

    it('starts at the smallest pack and links to the pack picker', () => {
        expect(card?.price).toBe('$599')
        expect(card?.pricePrefix).toBe('Starting at')
        expect(card?.ctaKind).toBe('link')
        expect(card?.link).toBe('/resolve/integrations?category=logs&buy=guardian')
        expect(card?.priceDetail).toContain('Business plan')
    })

    it('lists every pack with its daily ingest and price', () => {
        for (const p of GUARDIAN_PACKS) expect(card?.features).toContain(packLine(p))
        expect(card?.features).toContain('Guardian 25: 25 GB of logs a day, $2,490 a month')
    })

    it('cites the vendor list prices and works the smallest pack out per GB', () => {
        expect(card?.note).toBe(GUARDIAN_COMPARISON)
        expect(GUARDIAN_COMPARISON).toContain('vendor list prices, October 2026')
        expect(GUARDIAN_COMPARISON).toContain('Guardian 5 works out to about $4 per GB')
    })
})

describe('pricing questions', () => {
    it('has unique questions, and answers the sandbox capacity question', () => {
        expect(new Set(PRICING_FAQ.map(f => f.question)).size).toBe(PRICING_FAQ.length)

        const q = PRICING_FAQ.find(f => f.question.startsWith('How many agents can a Keleustes Sandbox run'))

        expect(q?.answer).toContain(sandboxCapacitySentence())
        expect(q?.link?.to).toBe('/features/keleustes-sandbox')
    })

    it('prices Guardian from its packs, as an add-on to Business', () => {
        expect(guardianPackSentence()).toBe('Guardian 5 is $599 a month for 5 GB a day, Guardian 25 is $2,490 for 25 GB and Guardian 100 is $8,900 for 100 GB')

        const q = PRICING_FAQ.find(f => f.question.startsWith('What does Guardian cost'))

        expect(q?.answer).toContain(guardianPackSentence())
        expect(q?.answer).toContain('add-on to the Business plan')
    })

    it('answers the add-on question and no longer sells Guardian Intel+ as standalone', () => {
        const q = PRICING_FAQ.find(f => f.question.startsWith('What are the add-ons'))

        expect(q?.answer).toContain('$125 a month')
        expect(q?.answer).toContain('$399 a month')
        expect(q?.answer).toContain(ENTERPRISE_ADDONS_RULE)
        expect(JSON.stringify(PRICING_FAQ)).not.toContain('Enterprise includes every add-on')
        expect(q?.link?.to).toBe('/resolve/billing#addons')
        expect(JSON.stringify(PRICING_FAQ)).not.toMatch(/standalone API|without a (Console|Resolve Platform) seat/i)
    })

    it('has Pro buy extra keys and Business keep ten', () => {
        const q = PRICING_FAQ.find(f => f.question.startsWith('Can my team share one API key'))

        expect(q?.answer).toContain('Pro includes one key')
        expect(q?.answer).toContain('Business includes ten keys')
        expect(q?.answer).toBe(keysFaqAnswer(PRO_EXTRA_KEY_CENTS))
        expect(q?.answer).toContain('$15 a key a month')
    })

    it('quotes the key price the config API reports, and changes no other answer', () => {
        const live = pricingFaqFor(1200)

        expect(live.find(f => f.question.startsWith('Can my team share'))?.answer).toContain('$12 a key a month')
        expect(live.filter(f => !f.question.startsWith('Can my team share'))).toEqual(PRICING_FAQ.filter(f => !f.question.startsWith('Can my team share')))
    })

    it('counts queries the way the VDB API docs do', () => {
        const a = PRICING_FAQ.find(f => f.question.startsWith('How is a "query" counted'))?.answer ?? ''

        expect(a).toContain('404 for an unknown CVE')
        expect(a).toContain('400 for a bad parameter')
        expect(a).toContain('neither does a 429')
        expect(a).not.toMatch(/rows returned|Failed and unauthenticated/)
    })

    it('promises no SLA it does not publish, and names the Resolve Platform, not the console', () => {
        const text = JSON.stringify(PRICING_FAQ)

        expect(PRICING_FAQ.find(f => f.question.startsWith('What is your refund policy'))?.answer).toContain('Refunds are on request, at our discretion')
        expect(text).not.toMatch(/documented SLA/)
        expect(text).not.toMatch(/in the console/)
    })

    it('says Guardian Intel+ works on any plan', () => {
        const a = PRICING_FAQ.find(f => f.question.startsWith('Does Guardian Intel+ need'))?.answer ?? ''

        expect(a).toMatch(/^It works on any plan, Community included\./)
        expect(a).toContain('detection rule feeds')
        expect(a).toContain('sensor provisioning')
        expect(a).toContain('attack surface')
    })

    it('writes no em or en dash and no curly quote', () => {
        expect(JSON.stringify([PRICING_FAQ, PRICING_CAPACITY, PRICING_HERO, PRICING_PERSONAS])).not.toMatch(/[–—‘’“”]/)
    })
})
