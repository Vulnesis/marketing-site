import { describe, expect, it } from 'vitest'
import { tenantKeyName, tenantLabel, tenantModelName, tenantModelValue, tenantProviderName, tenantProviderValue } from './tenant-model-label'

interface Golden {
    ranks: Record<string, string>
    label: { provider: string; model: string; tier: string; want: [string, string] }[]
    model: { in: string; want: string }[]
    provider: { in: string; want: string }[]
}

/** The cases shared with vdb-site (api/internal/tenantmodel/testdata/labels.json); read as a glob so the test needs no JSON module flag. */
const golden = Object.values(import.meta.glob('./tenant-model-labels.golden.json', { eager: true, import: 'default' }))[0] as Golden

describe(`tenant model labels (golden)`, () => {
    const ranks = golden.ranks

    it.each(golden.label)(`labels $provider $model $tier`, c => {
        expect(tenantLabel(c.provider, c.model, c.tier, ranks)).toEqual(c.want)
    })
    it.each(golden.model)(`labels the model value $in`, c => {
        expect(tenantModelValue(c.in, ranks)).toBe(c.want)
    })
    it.each(golden.provider)(`labels the provider value $in`, c => {
        expect(tenantProviderValue(c.in)).toBe(c.want)
    })
})

describe(`tenant model names`, () => {
    it(`names the platform models by product`, () => {
        expect(tenantModelName(`workers-ai`, `@cf/cloudflare/clef-flash`)).toBe(`Clef Flash`)
        expect(tenantModelName(`clef-flash`, `cf/@cf/cloudflare/clef-flash`)).toBe(`Clef Flash`)
        expect(tenantModelName(`builtin`, `pix-smart`)).toBe(`Strix Smart`)
        expect(tenantModelName(`workers-ai`, `@cf/meta/retired`)).toBe(`Strix Smart`)
        expect(tenantModelName(`workers-ai`, `@cf/meta/retired-flash`)).toBe(`Strix Fast`)
        expect(tenantModelName(`pix-call`, ``)).toBe(`Strix Assistant`)
        expect(tenantModelName(`cloudflare-workers-ai`, ``)).toBe(`System One`)
        expect(tenantModelName(``, `@cf/cloudflare/clef`)).toBe(`Clef`)
        expect(tenantModelName(``, `pix-fast`)).toBe(`Strix Fast`)
    })
    it(`keeps a tenant's own model`, () => {
        expect(tenantModelName(`cloudflare-ai-gateway`, `@cf/google/gemma-4-26b-a4b-it`)).toBe(`@cf/google/gemma-4-26b-a4b-it`)
        expect(tenantModelName(`anthropic`, `claude-sonnet-4`)).toBe(`claude-sonnet-4`)
    })
    it(`names providers`, () => {
        expect(tenantProviderName(`builtin`)).toBe(`Strix`)
        expect(tenantProviderName(`cloudflare-workers-ai`)).toBe(`System One`)
        expect(tenantProviderName(`clef-flash`)).toBe(`System One`)
        expect(tenantProviderName(`ai-gateway`)).toBe(`ai-gateway`)
        expect(tenantProviderName(`anthropic`)).toBe(`anthropic`)
    })
    it(`names usage keys`, () => {
        expect(tenantKeyName(`builtin/pix-smart`)).toBe(`Strix Smart`)
        expect(tenantKeyName(`pix-fast`)).toBe(`Strix Fast`)
        expect(tenantKeyName(`cloudflare-workers-ai/@cf/cloudflare/clef`)).toBe(`Clef`)
        expect(tenantKeyName(`vulnetix`)).toBe(`vulnetix`)
        expect(tenantKeyName(`anthropic/claude-sonnet-4`)).toBe(`anthropic/claude-sonnet-4`)
    })
})
