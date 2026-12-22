import { describe, expect, it } from 'vitest'
import { parsePlanMarkers } from './usePlanMarkers'

describe('parsePlanMarkers add-on marker', () => {
    it('reads the add-on a soft denial names', () => {
        const m = parsePlanMarkers({ planLocked: true, requiredPlan: 'pro', _entitlements: { plan: 'pro', gated: [], addon: 'soc_intelligence' } })

        expect(m.addon).toBe('soc_intelligence')
        expect(m.planLocked).toBe(true)
    })

    it('reads a top-level marker too, and package_firewall', () => {
        expect(parsePlanMarkers({ planLocked: true, addon: 'package_firewall' }).addon).toBe('package_firewall')
    })

    it('ignores an add-on it does not know, and is null without one', () => {
        expect(parsePlanMarkers({ _entitlements: { plan: 'pro', gated: [], addon: 'admin' } }).addon).toBeNull()
        expect(parsePlanMarkers({ _entitlements: { plan: 'pro', gated: [] } }).addon).toBeNull()
        expect(parsePlanMarkers(null).addon).toBeNull()
    })
})
