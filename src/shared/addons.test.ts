import { describe, expect, it } from 'vitest'
import {
    ADDONS,
    ADDON_KINDS,
    FEATURE_ADDONS,
    FREE_FIREWALL_ECOSYSTEM_IDS,
    addonPriceLine,
    addonPriceWords,
    featureAddon,
    isAddonId,
    isFreeFirewallEcosystem,
} from './addons'
import * as FEATURE_ADDON_MAP from './plan-feature-addons.json'
import * as FEATURE_TIERS from './plan-feature-tiers.json'
import { packageFirewallEcosystems } from './package-firewall-config'
import { pagePlanFeatures } from './plan-features'

// Hyphenated keys cannot be named exports, so the catalogue is the module's default.
const map = ((FEATURE_ADDON_MAP as { default?: object }).default ?? FEATURE_ADDON_MAP) as Record<string, string>
const tiers = ((FEATURE_TIERS as { default?: object }).default ?? FEATURE_TIERS) as Record<string, string>

// A feature the add-on gates without a tier of its own: the Package Firewall registries are
// free of any plan floor, so vdb-site's FeatureMinTier has no row for them.
const NO_TIER = ['package-firewall-registries']

describe('plan-feature-addons.json', () => {
    it('names only add-ons that exist', () => {
        expect(Object.values(map).filter(kind => !ADDON_KINDS.includes(kind as typeof ADDON_KINDS[number]))).toEqual([])
    })

    it('keys every add-on feature by a feature the tier catalogue knows, bar the registries', () => {
        const unknown = Object.keys(map).filter(key => !(key in tiers) && !NO_TIER.includes(key))

        expect(unknown).toEqual([])
    })

    it('holds the contract map exactly', () => {
        expect(map).toEqual({
            'attack-surface': 'soc_intelligence',
            'detection-rule-feeds': 'soc_intelligence',
            'package-firewall-registries': 'package_firewall',
            'sensor-provisioning': 'soc_intelligence',
        })
    })

    it('pins sensor-provisioning to Pro in the tier catalogue, as the Go side does', () => {
        expect(tiers['sensor-provisioning']).toBe('pro')
    })

    it('is what featureAddon reads', () => {
        expect(featureAddon('attack-surface')).toBe('soc_intelligence')
        expect(featureAddon('package-firewall-registries')).toBe('package_firewall')
        expect(featureAddon('countermeasures')).toBeNull()
        expect(Object.keys(FEATURE_ADDONS)).toEqual(Object.keys(map))
    })

    it('is used by every plan section that names an add-on', () => {
        const sections = Object.values(pagePlanFeatures).flat().filter(s => s.addon && s.addon !== 'guardian')

        expect(sections.length).toBeGreaterThan(0)
        for (const s of sections) expect(map[s.key], s.key).toBe(s.addon)
    })
})

describe('add-on catalogue', () => {
    it('prices Package Firewall at $125, Guardian Intel+ at $399 and Deeper malware analysis at $65 a month', () => {
        expect(ADDONS.package_firewall.priceCents).toBe(12500)
        expect(ADDONS.soc_intelligence.priceCents).toBe(39900)
        expect(ADDONS.malscan_detonation.priceCents).toBe(6500)
        expect(addonPriceWords('package_firewall')).toBe('$125')
        expect(addonPriceLine('malscan_detonation')).toBe('$65 / mo')
        expect(addonPriceLine('soc_intelligence')).toBe('$399 / mo')
        expect(addonPriceLine('guardian')).toBe('From $599 / mo')
    })

    it('prices Access Broker at $7 a month for each active identity', () => {
        expect(ADDONS.access_broker.priceCents).toBe(700)
        expect(addonPriceLine('access_broker')).toBe('$7 per active identity / mo')
    })

    it('says what each unlocks', () => {
        expect(ADDONS.package_firewall.unlocks).toBe('Unlocks every registry beyond pkg.go.dev API and AUR.')
        expect(ADDONS.soc_intelligence.unlocks).toBe('Detection rules feeds, sensor provisioning and attack surface.')
        expect(ADDONS.malscan_detonation.unlocks).toContain('500 files a month')
    })

    it('recognises add-on ids', () => {
        expect(isAddonId('guardian')).toBe(true)
        expect(isAddonId('package_firewall')).toBe(true)
        expect(isAddonId('admin')).toBe(false)
        expect(isAddonId(null)).toBe(false)
    })
})

describe('free Package Firewall ecosystems', () => {
    it('are go-dev and aur only', () => {
        expect(FREE_FIREWALL_ECOSYSTEM_IDS).toEqual(['go-dev', 'aur'])
        expect(isFreeFirewallEcosystem('go-dev')).toBe(true)
        expect(isFreeFirewallEcosystem('aur')).toBe(true)
        for (const id of ['go', 'arch', 'homebrew', 'homebrew-bottle', 'npm', 'oci']) expect(isFreeFirewallEcosystem(id), id).toBe(false)
        expect(isFreeFirewallEcosystem(undefined)).toBe(false)
    })

    it('are the ecosystems the config marks free', () => {
        const free = packageFirewallEcosystems.filter(e => e.free).map(e => e.id).sort()

        expect(free).toEqual([...FREE_FIREWALL_ECOSYSTEM_IDS].sort())
    })
})

describe('addonHeldLine', () => {
    it('says whether the organisation holds the add-on, and never guesses', async () => {
        const { addonHeldLine } = await import('./addons')

        expect(addonHeldLine('read', true)).toEqual({ label: 'Active on this organisation', tone: 'ok' })
        expect(addonHeldLine('read', false)).toEqual({ label: 'Not on this organisation', tone: 'muted' })
        expect(addonHeldLine('failed', false).label).toBe('Could not check this organisation')
        expect(addonHeldLine('loading', false).label).toBe('Checking this organisation')
    })
})
