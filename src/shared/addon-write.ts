// A write that the server refused for a missing add-on or plan is not a write
// that happened. The server answers a denied write with HTTP 402
// (`{"error":"add-on required","addon":"<kind>","planLocked":true,...}`); an older
// server, and every read, answers HTTP 200 with the soft-denial marker
// (`planLocked: true` or `_entitlements.addon`) and the data withheld. Both mean
// "nothing was saved", so a store function turns either into an error with the
// add-on's name and never reports success.
import { ADDONS, ADDON_KINDS, type AddonKind } from './addons'

interface DenialBody {
    error?: unknown
    addon?: unknown
    planLocked?: unknown
    requiredPlan?: unknown
    _entitlements?: { addon?: unknown; planLocked?: unknown } | null
}

const asKind = (v: unknown): AddonKind | null =>
    typeof v === 'string' && (ADDON_KINDS as string[]).includes(v) ? v as AddonKind : null

/** The add-on a denial body names, if it names one. */
export const deniedAddon = (body: unknown): AddonKind | null => {
    if (typeof body !== 'object' || body === null) return null
    const b = body as DenialBody

    return asKind(b.addon) ?? asKind(b._entitlements?.addon)
}

/**
 * The error message when a write was denied: any HTTP 402, or a body carrying
 * `planLocked` (at the top or under `_entitlements`). Null when the write was not
 * denied, so the caller continues with its own status handling.
 */
export const addonWriteDenial = (status: number, body: unknown): string | null => {
    const b = (typeof body === 'object' && body !== null ? body : {}) as DenialBody
    const locked = b.planLocked === true || b._entitlements?.planLocked === true

    if (status !== 402 && !locked) return null
    const kind = deniedAddon(body)

    if (kind) return `${ADDONS[kind].label} is an add-on this organization has not bought, so nothing was saved. Add it in Billing, then try again.`
    if (typeof b.requiredPlan === 'string' && b.requiredPlan) return `This needs the ${b.requiredPlan} plan or above, so nothing was saved.`

    return 'This needs an add-on or a higher plan this organization does not have, so nothing was saved.'
}
