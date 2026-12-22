import { describe, expect, it } from 'vitest'
import { DELIVERY_TIERS, tierModeOf, tierSummary, withTierMode } from './messaging-model'

describe(`delivery tiers`, () => {
    it(`follows the route's mode for a tier it does not name`, () => {
        expect(tierModeOf({ mode: `window`, minutes: 60 }, `info`)).toBe(`digest`)
        expect(tierModeOf({ mode: `daily`, hour: 9, tz: `UTC` }, `error`)).toBe(`digest`)
        expect(tierModeOf({ mode: `immediate` }, `error`)).toBe(`instant`)
    })

    it(`takes a tier's own setting`, () => {
        const d = { mode: `window` as const, minutes: 60, tiers: { needs_you: `instant` as const, info: `off` as const } }

        expect(tierModeOf(d, `needs_you`)).toBe(`instant`)
        expect(tierModeOf(d, `info`)).toBe(`off`)
        expect(tierModeOf(d, `warning`)).toBe(`digest`)
    })

    it(`sets one tier and keeps the rest`, () => {
        const d = withTierMode({ mode: `immediate`, tiers: { info: `off` } }, `warning`, `digest`)

        expect(d.tiers).toEqual({ info: `off`, warning: `digest` })
        expect(d.mode).toBe(`immediate`)
    })

    it(`summarises a route with tiers in words, loudest first`, () => {
        const d = { mode: `window` as const, minutes: 60, tiers: { needs_you: `instant` as const, info: `off` as const } }

        expect(tierSummary(d)).toBe(`Needs you at once · errors in the digest · warnings in the digest · updates off`)
        expect(tierSummary({ mode: `window`, minutes: 60 })).toBe(``)
    })

    it(`lists the four tiers the server knows`, () => {
        expect(DELIVERY_TIERS.map(t => t.tier)).toEqual([`needs_you`, `error`, `warning`, `info`])
    })
})
