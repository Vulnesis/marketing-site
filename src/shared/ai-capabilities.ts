// The two platform AI switches, as the console reads them (.repo/admin-ai-switches.md).
//
// Cloudflare AI covers Workers AI, the AI Gateway, Clef and Strix Smart / Strix Fast / Strix Assistant called with the
// platform's own credentials; TypeSafe AI covers Jev. An administrator sets each one on /resolve/admin-ai and the
// platform reads it on every inference, so the console reads it fresh too (GET /ai/capabilities is never cached).
//
// A switch only governs the platform's credentials. A model the user reaches through a provider in their own vault
// (`vault:<entry>`, their own Cloudflare account, their own TypeSafe key, Together AI's Tev1, a custom endpoint) is
// never blocked and stays selectable while its switch is off.

export interface AiCapabilities {
    /** Strix Smart, Strix Fast, Strix Assistant and Clef on the platform's Cloudflare account. */
    cloudflareAi: boolean

    /** Jev on the platform's TypeSafe key. */
    typesafeAi: boolean
}

/** What a page assumes before the first read, and for an API that predates the switches. */
export const AI_ALL_ON: AiCapabilities = { cloudflareAi: true, typesafeAi: true }

/** What a failed read means: nothing platform-hosted is offered, the safe side of an unreadable switch. */
export const AI_ALL_OFF: AiCapabilities = { cloudflareAi: false, typesafeAi: false }

/** The answer of GET /ai/capabilities, with anything missing read as on (an older API has no switches). */
export const capabilitiesFromWire = (raw: unknown): AiCapabilities => {
    const r = (raw && typeof raw === `object` ? raw : {}) as { cloudflareAi?: unknown; typesafeAi?: unknown }

    return { cloudflareAi: r.cloudflareAi !== false, typesafeAi: r.typesafeAi !== false }
}

/** Whether /call says Strix Assistant is unavailable: only once the switches were read, and Cloudflare AI is off. */
export const callUnavailable = (loaded: boolean, caps: AiCapabilities): boolean => loaded && !caps.cloudflareAi

/** Platform labels and adapters that run on the platform's Cloudflare account. */
const CLOUDFLARE_PLATFORM = new Set([`pix-smart`, `pix-fast`, `pix`, `pix-assistant`, `clef`, `clef-flash`, `builtin`, `builtin/pix-smart`, `builtin/pix-fast`])

/** Platform adapters that run on the platform's TypeSafe key. */
const TYPESAFE_PLATFORM = new Set([`jev`])

export type PlatformSwitch = `cloudflare` | `typesafe`

/**
 * Which switch governs a model, adapter or provider value, or null when none does. A `vault:` value is the user's
 * own provider and is never governed. `builtin/pix-smart` and a bare `pix-fast` are the platform's Cloudflare models;
 * `jev` is the platform's TypeSafe decision model.
 */
export const platformSwitchOf = (value: string | null | undefined): PlatformSwitch | null => {
    const v = (value ?? ``).trim().toLowerCase()

    if (!v || v.startsWith(`vault:`)) return null
    if (CLOUDFLARE_PLATFORM.has(v) || v.startsWith(`builtin/`)) return `cloudflare`
    if (TYPESAFE_PLATFORM.has(v)) return `typesafe`

    return null
}

/** Whether a value may be offered or kept selected under the switches. */
export const platformAllows = (value: string | null | undefined, caps: AiCapabilities): boolean => {
    const s = platformSwitchOf(value)

    if (s === `cloudflare`) return caps.cloudflareAi
    if (s === `typesafe`) return caps.typesafeAi

    return true
}

/** Keeps the items whose value the switches allow; the user's own providers always stay. */
export const filterByCapabilities = <T>(items: readonly T[], valueOf: (item: T) => string, caps: AiCapabilities): T[] =>
    items.filter(i => platformAllows(valueOf(i), caps))

/** Why a platform value is not offered, in the words a person reads. */
export const switchOffReason = (value: string | null | undefined): string => {
    const s = platformSwitchOf(value)

    if (s === `cloudflare`) return `Strix models are switched off for the platform. Add a provider to your vault to use your own models.`
    if (s === `typesafe`) return `Jev is switched off for the platform. Add your own TypeSafe key, or another systemone provider, to your vault.`

    return ``
}

/** Vault provider slugs that give a person their OWN Clef (a Cloudflare account of theirs). */
export const OWN_CLEF_KEYS: readonly string[] = [`cloudflare-workers-ai`, `cloudflare-ai-gateway`]

/** Vault provider slugs that give a person their OWN Jev (a TypeSafe key of theirs). */
export const OWN_JEV_KEYS: readonly string[] = [`typesafe`, `jev`]

export type DecisionModel = `clef` | `jev` | `tev1`

/**
 * Whether a decision model can be picked: the platform's Clef needs Cloudflare AI on and the platform's Jev needs
 * TypeSafe AI on, unless the person's vault holds their own key for it. Tev1 runs on the person's Together key and is
 * governed by neither switch.
 */
export const decisionModelPickable = (model: DecisionModel, caps: AiCapabilities, vaultKeys: readonly string[]): boolean => {
    if (model === `clef`) return caps.cloudflareAi || vaultKeys.some(k => OWN_CLEF_KEYS.includes(k))
    if (model === `jev`) return caps.typesafeAi || vaultKeys.some(k => OWN_JEV_KEYS.includes(k))

    return vaultKeys.includes(`together`)
}

/** The pages and kinds of selection that fall back to a provider the user must add. */
export type ProviderPrompt = `model` | `decision`

/** The words of the empty state: what the selection is missing, and what to add. */
export const providerPromptText = (kind: ProviderPrompt): { title: string; body: string; action: string } =>
    kind === `decision`
        ? {
            title: `Add a systemone-compatible provider`,
            body: `No decision model is available. Add Together AI (Tev1), your own Cloudflare account (Clef), your own TypeSafe key (Jev) or a custom systemone endpoint to your vault, and it appears here.`,
            action: `Add a provider`,
        }
        : {
            title: `Add a provider to choose a model`,
            body: `Strix models are switched off for the platform and none of your providers is set up. Add a provider key to your vault and its models appear here.`,
            action: `Add a provider`,
        }

/** Where the empty state sends the person: the vault's Add provider key dialog. */
export const ADD_PROVIDER_HREF = `/resolve/vault?add=key`

/** Both readings must allow a platform value: the page's own fresh read, and the list it was handed (which the server already filtered). */
export const combineCaps = (a: AiCapabilities, b: AiCapabilities): AiCapabilities => ({
    cloudflareAi: a.cloudflareAi && b.cloudflareAi,
    typesafeAi: a.typesafeAi && b.typesafeAi,
})
