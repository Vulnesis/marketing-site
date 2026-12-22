// Parses the soft plan-gating markers both backends attach to responses:
//
//   _entitlements: { plan, gated: [{ feature, requiredPlan, paths? }] }
//   planLocked:    true   (+ feature, requiredPlan) for wholly-gated endpoints
//
// The frontend uses these as the authoritative signal of what the server
// withheld; the static registry in plan-features.ts is the fallback for the
// anonymous case (no request made / no token).

import type { TierKey } from '@shared/pricing-catalogue'
import { ADDON_KINDS, type AddonKind } from '@shared/addons'

export type PlanMarkerPlan = TierKey | 'anonymous'
export type JsonPrimitive = string | number | boolean | null
export type JsonValue = JsonPrimitive | JsonObject | JsonValue[]

export interface JsonObject {
    [key: string]: JsonValue | undefined
}

export interface GatedFeature {
    feature: string
    requiredPlan: TierKey
    paths?: string[]
}

export interface PlanMarkers {

    /** Caller plan the server resolved: a tier, or 'anonymous'. */
    plan: PlanMarkerPlan

    /** Features the server withheld from this response. */
    gatedFeatures: GatedFeature[]

    /** True when the whole endpoint returned a marker-only body. */
    planLocked: boolean

    /** The required tier for a wholly-locked endpoint, when present. */
    requiredPlan: TierKey | null

    /** The add-on a soft denial names (`_entitlements.addon`): the data is withheld until it is bought, whatever the plan. */
    addon: AddonKind | null
}

const EMPTY: PlanMarkers = { plan: 'community', gatedFeatures: [], planLocked: false, requiredPlan: null, addon: null }

export const isJsonObject = (value: JsonValue | null | undefined): value is JsonObject =>
    typeof value === 'object' && value !== null && !Array.isArray(value)

const isTierKey = (value: JsonValue | undefined): value is TierKey =>
    value === 'community' || value === 'pro' || value === 'teams' || value === 'enterprise'

const asPlanMarkerPlan = (value: JsonValue | undefined): PlanMarkerPlan =>
    value === 'anonymous' || isTierKey(value) ? value : 'community'

const asTierKey = (value: JsonValue | undefined, fallback: TierKey): TierKey =>
    isTierKey(value) ? value : fallback

const asAddonKind = (value: JsonValue | undefined): AddonKind | null =>
    typeof value === 'string' && (ADDON_KINDS as string[]).includes(value) ? value as AddonKind : null

const asStringArray = (value: JsonValue | undefined): string[] | undefined => {
    if (!Array.isArray(value)) return undefined

    return value.filter((item): item is string => typeof item === 'string')
}

/** Extract plan markers from any response body (object or wrapped { data }). */
export function parsePlanMarkers(body: JsonValue | null | undefined): PlanMarkers {
    if (!isJsonObject(body)) return { ...EMPTY }
    const b = body

    const ent = b._entitlements
    const entObject = isJsonObject(ent) ? ent : null

    const gatedFeatures: GatedFeature[] = Array.isArray(entObject?.gated)
        ? entObject.gated.filter(isJsonObject).map(g => ({
            feature: typeof g.feature === 'string' ? g.feature : '',
            requiredPlan: asTierKey(g.requiredPlan, 'pro'),
            paths: asStringArray(g.paths),
        })).filter(g => g.feature.length > 0)
        : []

    const planLocked = b.planLocked === true

    const requiredPlan: TierKey | null = planLocked
        ? asTierKey(b.requiredPlan, gatedFeatures[0]?.requiredPlan ?? 'pro')
        : (gatedFeatures[0]?.requiredPlan ?? null)

    return {
        plan: asPlanMarkerPlan(entObject?.plan),
        gatedFeatures,
        planLocked,
        requiredPlan,
        addon: asAddonKind(entObject?.addon) ?? asAddonKind(b.addon),
    }
}

/** Whether a specific feature key was gated in this response body. */
export function isFeatureGated(body: JsonValue | null | undefined, feature: string): boolean {
    const m = parsePlanMarkers(body)
    if (m.planLocked && m.gatedFeatures.length === 0) return true

    return m.gatedFeatures.some(g => g.feature === feature)
}

/** Convenience composable wrapper. */
export function usePlanMarkers() {
    return { parsePlanMarkers, isFeatureGated }
}
