import { describe, expect, it } from 'vitest'
import {
    AI_ALL_OFF, AI_ALL_ON, callUnavailable, capabilitiesFromWire, combineCaps, decisionModelPickable, filterByCapabilities, platformAllows, platformSwitchOf, providerPromptText,
} from './ai-capabilities'

const CF_OFF = { cloudflareAi: false, typesafeAi: true }
const TS_OFF = { cloudflareAi: true, typesafeAi: false }

describe('callUnavailable', () => {
    it('says unavailable only after a read that found Cloudflare AI off', () => {
        expect(callUnavailable(false, AI_ALL_OFF)).toBe(false)
        expect(callUnavailable(true, CF_OFF)).toBe(true)
        expect(callUnavailable(true, TS_OFF)).toBe(false)
        expect(callUnavailable(true, AI_ALL_ON)).toBe(false)
    })
})

describe('platformSwitchOf', () => {
    it('puts Strix Smart, Strix Fast, Clef and the builtin provider under Cloudflare AI', () => {
        for (const v of [`pix-smart`, `pix-fast`, `clef`, `clef-flash`, `builtin/pix-smart`, `Builtin/anything`]) expect(platformSwitchOf(v)).toBe(`cloudflare`)
    })

    it('puts Jev under TypeSafe AI', () => {
        expect(platformSwitchOf(`jev`)).toBe(`typesafe`)
    })

    it('never governs a vault entry, Tev1, a custom endpoint or a provider model', () => {
        for (const v of [`vault:my-clef`, `vault:jev`, `tev1`, `openai/gpt-5`, `anthropic/claude`, ``, null, undefined]) expect(platformSwitchOf(v)).toBeNull()
    })
})

describe('platformAllows', () => {
    it('removes only the platform models whose switch is off', () => {
        expect(platformAllows(`pix-smart`, CF_OFF)).toBe(false)
        expect(platformAllows(`clef`, CF_OFF)).toBe(false)
        expect(platformAllows(`jev`, CF_OFF)).toBe(true)
        expect(platformAllows(`jev`, TS_OFF)).toBe(false)
        expect(platformAllows(`pix-fast`, TS_OFF)).toBe(true)
    })

    it('keeps the user’s own providers selectable with both switches off', () => {
        for (const v of [`vault:clef`, `vault:jev`, `tev1`, `openai/gpt-5`]) expect(platformAllows(v, AI_ALL_OFF)).toBe(true)
    })

    it('allows everything while both are on', () => {
        expect(platformAllows(`pix-smart`, AI_ALL_ON)).toBe(true)
        expect(filterByCapabilities([`pix-smart`, `jev`, `vault:x`], v => v, AI_ALL_ON)).toEqual([`pix-smart`, `jev`, `vault:x`])
    })

    it('filters a list', () => {
        expect(filterByCapabilities([`pix-smart`, `jev`, `vault:x`, `tev1`], v => v, AI_ALL_OFF)).toEqual([`vault:x`, `tev1`])
    })
})

describe('capabilitiesFromWire', () => {
    it('reads each switch and treats anything missing as on', () => {
        expect(capabilitiesFromWire({ cloudflareAi: false, typesafeAi: true })).toEqual(CF_OFF)
        expect(capabilitiesFromWire({})).toEqual(AI_ALL_ON)
        expect(capabilitiesFromWire(null)).toEqual(AI_ALL_ON)
    })

    it('combines two readings so either one saying off wins', () => {
        expect(combineCaps(AI_ALL_ON, CF_OFF)).toEqual(CF_OFF)
        expect(combineCaps(CF_OFF, TS_OFF)).toEqual(AI_ALL_OFF)
    })
})

describe('decisionModelPickable', () => {
    it('follows the switches for the platform models', () => {
        expect(decisionModelPickable(`clef`, CF_OFF, [])).toBe(false)
        expect(decisionModelPickable(`jev`, TS_OFF, [])).toBe(false)
        expect(decisionModelPickable(`clef`, AI_ALL_ON, [])).toBe(true)
    })

    it('keeps a model the person’s own vault key reaches', () => {
        expect(decisionModelPickable(`clef`, CF_OFF, [`cloudflare-workers-ai`])).toBe(true)
        expect(decisionModelPickable(`jev`, TS_OFF, [`typesafe`])).toBe(true)
    })

    it('offers Tev1 only with a Together key, whatever the switches say', () => {
        expect(decisionModelPickable(`tev1`, AI_ALL_OFF, [])).toBe(false)
        expect(decisionModelPickable(`tev1`, AI_ALL_OFF, [`together`])).toBe(true)
    })
})

describe('providerPromptText', () => {
    it('asks for a systemone-compatible provider for a decision model', () => {
        const t = providerPromptText(`decision`)

        expect(t.title).toMatch(/systemone-compatible provider/i)
        expect(t.body).toMatch(/Tev1/)
        expect(t.body).toMatch(/Clef/)
        expect(t.body).toMatch(/custom/i)
    })
})
