// The paid add-ons and what they unlock. Four are Stripe subscriptions held in
// vdb-site's AddonSubscription table (Package Firewall, Guardian Intel+, Deeper malware analysis,
// Access Broker). Guardian is sold in packs by the Guardian Worker and is listed
// here for its copy only. `plan-feature-addons.json` is the byte copy of vdb-site's
// feature-to-add-on map, pinned by a test on each side.
//
// The page only displays what `GET /v1/billing/addons` says (useAddons.ts):
// Enterprise passes every check on the server, and the kill switch
// (`enforced`) is the server's.
import featureAddons from './plan-feature-addons.json'

/** The add-ons that are an AddonSubscription row. */
export type AddonKind = 'package_firewall' | 'soc_intelligence' | 'malscan_detonation' | 'access_broker'

/** Every add-on the console sells, Guardian included. */
export type AddonId = AddonKind | 'guardian'

export const ADDON_KINDS: AddonKind[] = ['package_firewall', 'soc_intelligence', 'malscan_detonation', 'access_broker']

export const ADDONS_ANCHOR = '/resolve/billing#addons'

/** Package Firewall ecosystems that need no add-on. Every other ecosystem does. */
export const FREE_FIREWALL_ECOSYSTEM_IDS: string[] = ['go-dev', 'aur']

export const isFreeFirewallEcosystem = (id: string | null | undefined): boolean =>
    !!id && FREE_FIREWALL_ECOSYSTEM_IDS.includes(id)

export interface AddonInfo {
    id: AddonId
    label: string

    /** USD cents a month; Guardian is sold in packs, so this is the smallest. */
    priceCents: number

    /** What it unlocks, one sentence. */
    unlocks: string

    /** The words in front of the price when it is not flat. */
    pricePrefix?: string

    /** What one price buys a month of, when it is billed by use and not flat. */
    per?: string
}

export const ADDONS: Record<AddonId, AddonInfo> = {
    package_firewall: {
        id: 'package_firewall',
        label: 'Package Firewall',
        priceCents: 12500,
        unlocks: 'Unlocks every registry beyond pkg.go.dev API and AUR.',
    },
    soc_intelligence: {
        id: 'soc_intelligence',
        label: 'Guardian Intel+',
        priceCents: 39900,
        unlocks: 'Detection rules feeds, sensor provisioning and attack surface.',
    },
    malscan_detonation: {
        id: 'malscan_detonation',
        label: 'Deeper malware analysis',
        priceCents: 6500,
        unlocks: 'Runs files you submit, away from your systems, to see what they do. 500 files a month.',
    },
    access_broker: {
        id: 'access_broker',
        label: 'Access Broker',
        priceCents: 700,
        per: 'active identity',
        unlocks: 'A sign-in, a check and a log in front of your apps and APIs. Billed after use, for each person or machine that signed in and was let through in the month.',
    },
    guardian: {
        id: 'guardian',
        label: 'Guardian',
        priceCents: 59900,
        pricePrefix: 'From',
        unlocks: 'The Vulnesis SIEM: AWS and Cloudflare logs searched, alerted on and investigated.',
    },
}

/** "$125": whole dollars, as the add-ons are priced. */
export const addonPriceWords = (id: AddonId): string => `$${Math.round(ADDONS[id].priceCents / 100).toLocaleString('en-US')}`

/** "$125 / mo", with "From" in front when the price is the smallest pack, or "$7 per active identity / mo". */
export const addonPriceLine = (id: AddonId): string => {
    const a = ADDONS[id]

    return `${a.pricePrefix ? `${a.pricePrefix} ` : ''}${addonPriceWords(id)}${a.per ? ` per ${a.per}` : ''} / mo`
}

export const isAddonId = (v: string | null | undefined): v is AddonId => !!v && v in ADDONS

export const addonLabel = (id: AddonId): string => ADDONS[id].label

/** The page-feature to add-on map (plan-feature-addons.json): a feature key is gated by at most one add-on. */
export const FEATURE_ADDONS: Record<string, AddonKind> = featureAddons as Record<string, AddonKind>

export const featureAddon = (feature: string): AddonKind | null => FEATURE_ADDONS[feature] ?? null

/** The words on a locked Package Firewall ecosystem. */
export const FIREWALL_REQUIRES_ADDON = 'Requires the Package Firewall add-on'

export const FIREWALL_FREE_NOTE = 'pkg.go.dev API and AUR are free on every plan.'

export type AddonHeld = { label: string; tone: 'ok' | 'muted' | 'warn' }

/**
 * Whether this organisation holds an add-on, in words, for "Plan tiers on this
 * page": so a buyer can see their purchase applied. `read` is the add-ons
 * answer's state; a failed or missing read says so, never "Not on".
 */
export const addonHeldLine = (read: 'idle' | 'loading' | 'read' | 'failed', entitled: boolean): AddonHeld => {
    if (read === 'failed') return { label: 'Could not check this organisation', tone: 'warn' }
    if (read !== 'read') return { label: 'Checking this organisation', tone: 'muted' }

    return entitled ? { label: 'Active on this organisation', tone: 'ok' } : { label: 'Not on this organisation', tone: 'muted' }
}
