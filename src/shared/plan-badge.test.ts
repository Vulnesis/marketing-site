// The plan badge in the console chrome names the tier, so the plan keyed
// `teams` reads Business (.repo/plan-tiers.md "Plan names").
import { describe, expect, it } from 'vitest'
import { planBadge } from './plan-features'

describe(`planBadge`, () => {
    it(`names each tier by its catalogue name`, () => {
        expect(planBadge(`teams`)).toBe(`BUSINESS`)
        expect(planBadge(`pro`)).toBe(`PRO`)
        expect(planBadge(`community`)).toBe(`COMMUNITY`)
        expect(planBadge(`enterprise`)).toBe(`ENTERPRISE`)
    })

    it(`reads a missing plan as Community and keeps an unknown key`, () => {
        expect(planBadge(``)).toBe(`COMMUNITY`)
        expect(planBadge(null)).toBe(`COMMUNITY`)
        expect(planBadge(`trial`)).toBe(`TRIAL`)
    })
})
