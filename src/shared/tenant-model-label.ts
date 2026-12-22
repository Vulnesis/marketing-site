// The name a tenant reads for a model call. The platform runs Strix Smart, Strix
// Fast and the System One decision models on Cloudflare Workers AI; a tenant
// page shows those labels, never the Workers AI id or provider behind them. A
// tenant's own provider (its AI Gateway, a vault key) is theirs to see and
// passes through.
//
// vdb-site renames at the source (api/internal/tenantmodel); this is the same
// rule for rows stored before that, transcript meta and older servers. Both
// run the cases in tenant-model-labels.golden.json (vdb-site
// api/internal/tenantmodel/testdata/labels.json). Change them together.
// .repo/tenant-model-labels.md

/** Each platform model id that serves a Strix label, to that label. */
export type TenantRanks = Record<string, string>

export const BUILTIN_PROVIDER = `builtin`
export const SYSTEM_ONE_PROVIDER = `vulnetix`
export const PIX_SMART = `pix-smart`
export const PIX_FAST = `pix-fast`

/** Strix Call: the voice coordinator (StrixCommander) and its tools. */
export const PIX_ASSISTANT = `pix-assistant`

/**
 * The label of a platform model no ranking and no recorded tier names: a
 * flash, fast, lite or mini model served Strix Fast, anything else Strix Smart. A
 * tenant always reads one of the products, never a bare "Strix".
 */
const guessLabel = (model: string): string => ([`flash`, `fast`, `lite`, `mini`].some(w => model.toLowerCase().includes(w)) ? PIX_FAST : PIX_SMART)

const PIX_ASSISTANT_NAMES = new Set([`pix-call`, `pixcall`, `pix-assistant`, `pixcommander`, `call`])

// The slugs the platform records for its own inference. The sandbox's
// cloudflare-workers-ai binding answers only the models the platform allows
// (Clef), so it is never a tenant key; a tenant's own Cloudflare account comes
// in as cloudflare-ai-gateway, which is not here.
const PLATFORM_PROVIDERS = new Set([
    ``,
    `builtin`,
    `pix`,
    `workers-ai`,
    `workersai`,
    `cloudflare-workers-ai`,
    `cf`,
    `cloudflare`,
    `vulnetix`,
    `systemone`,
    `system-one`,
    `pix-smart`,
    `pix-fast`,
    `clef`,
    `clef-flash`,
    `jev`,
    `tev1`,
])

const WORKERS_AI_SLUGS = new Set([`workers-ai`, `workersai`, `cloudflare-workers-ai`, `cf`, `cloudflare`])

const rankLabel = (ranks: TenantRanks | undefined, model: string): string | undefined => {
    if (!ranks) return undefined
    if (ranks[model]) return ranks[model]
    const at = model.indexOf(`@cf/`)

    return at > 0 ? ranks[model.slice(at)] : undefined
}

/** Whether a provider slug is the platform's own. */
export const isPlatformProvider = (provider: string | null | undefined): boolean => PLATFORM_PROVIDERS.has((provider ?? ``).trim().toLowerCase())

/** The System One family of a model id ("clef-flash", "clef", "jev", "tev1"), or "" when none. */
export const systemOneModel = (model: string | null | undefined): string => {
    let m = (model ?? ``).trim().toLowerCase()

    for (const p of [`cf/`, `workers-ai/`, `@cf/cloudflare/`]) if (m.startsWith(p)) m = m.slice(p.length)
    if (m.startsWith(`clef-flash`) || m.startsWith(`clef_flash`)) return `clef-flash`
    if (m.startsWith(`clef`)) return `clef`
    if (m.startsWith(`tev`)) return `tev1`
    if (m.startsWith(`jev`)) return `jev`

    return ``
}

/** A stored provider with no model beside it: the platform's Workers AI slugs read as System One. */
export const tenantProviderValue = (provider: string): string => (WORKERS_AI_SLUGS.has(provider.trim().toLowerCase()) ? SYSTEM_ONE_PROVIDER : provider)

/** The provider and model a tenant reads for a call. `tier` is the Strix tier the Worker recorded, or "". */
export const tenantLabel = (provider: string | null | undefined, model: string | null | undefined, tier = ``, ranks?: TenantRanks): [string, string] => {
    const rawP = provider ?? ``
    const rawM = model ?? ``
    const t = tier.trim().toLowerCase()

    if (t === `smart`) return [BUILTIN_PROVIDER, PIX_SMART]
    if (t === `fast`) return [BUILTIN_PROVIDER, PIX_FAST]

    const p = rawP.trim().toLowerCase()
    const m = rawM.trim()

    if (PIX_ASSISTANT_NAMES.has(p) || PIX_ASSISTANT_NAMES.has(m.toLowerCase())) return [BUILTIN_PROVIDER, PIX_ASSISTANT]

    // A Workers AI id that has served a Strix label reads as that label on any route, the AI Gateway included.
    const ranked = m.includes(`@cf/`) && !systemOneModel(m) ? rankLabel(ranks, m) : undefined

    if (ranked) return [BUILTIN_PROVIDER, ranked]
    if (!PLATFORM_PROVIDERS.has(p)) return [rawP, rawM]

    const fam = systemOneModel(m)

    if (fam) return [SYSTEM_ONE_PROVIDER, fam]
    if (p === BUILTIN_PROVIDER && (m === PIX_SMART || m === PIX_FAST)) return [BUILTIN_PROVIDER, m]
    if (p === PIX_SMART || p === PIX_FAST) return [BUILTIN_PROVIDER, p]
    if ([`clef`, `clef-flash`, `jev`, `tev1`].includes(p)) return [SYSTEM_ONE_PROVIDER, p]
    if (m.startsWith(`@cf/`) || m.startsWith(`cf/`) || m === `pix`) return [BUILTIN_PROVIDER, guessLabel(m)]
    if (m === `` && tenantProviderValue(p) === SYSTEM_ONE_PROVIDER) return [SYSTEM_ONE_PROVIDER, ``]

    return [rawP, rawM]
}

/** A stored model with no provider beside it: a System One Workers AI id reads as its family, a ranked Strix id as its label. */
export const tenantModelValue = (model: string, ranks?: TenantRanks): string => {
    const fam = systemOneModel(model)

    if (fam && model.includes(`@cf/`)) return fam

    const ranked = rankLabel(ranks, model.trim())

    if (ranked) return ranked

    const m = model.trim().toLowerCase()

    if (m === `pix`) return PIX_SMART
    if (PIX_ASSISTANT_NAMES.has(m)) return PIX_ASSISTANT

    return model
}

const MODEL_NAMES: Record<string, string> = {
    'pix-smart': `Strix Smart`,
    'pix-fast': `Strix Fast`,
    'pix-assistant': `Strix Assistant`,
    'clef-flash': `Clef Flash`,
    'clef': `Clef`,
    'jev': `Jev`,
    'tev1': `Tev1`,
}

/** What a person reads for a provider: "Strix" and "System One" for the platform's, the slug otherwise. */
export const tenantProviderName = (provider: string | null | undefined): string => {
    const [p] = tenantLabel(provider, ``)
    const v = tenantProviderValue(p)

    if (v === BUILTIN_PROVIDER || v === `pix`) return `Strix`
    if (v === SYSTEM_ONE_PROVIDER) return `System One`

    return v
}

/** What a person reads for a model: "Strix Smart", "Clef Flash", "System One" and so on for the platform's, the id otherwise. */
export const tenantModelName = (provider: string | null | undefined, model: string | null | undefined, ranks?: TenantRanks): string => {
    const [p, m] = tenantLabel(provider, model, ``, ranks)
    const value = provider ? m : tenantModelValue(m, ranks)
    const named = MODEL_NAMES[value.toLowerCase()]

    if (named) return named
    if (p === SYSTEM_ONE_PROVIDER && !value) return `System One`

    return value
}

/** A "provider/model" usage key as a person reads it ("builtin/pix-smart" is "Strix Smart"). */
export const tenantKeyName = (key: string, ranks?: TenantRanks): string => {
    const at = key.indexOf(`/`)

    if (at < 0) return tenantModelName(``, key, ranks) || key

    const provider = key.slice(0, at)

    // A tenant's own provider stays in the key ("groq/x").
    if (!isPlatformProvider(provider)) return key

    return tenantModelName(provider, key.slice(at + 1), ranks) || tenantProviderName(provider)
}
