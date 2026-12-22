import { describe, expect, it } from 'vitest'
import { FREE_FIREWALL_ECOSYSTEM_IDS } from './addons'
import { addonPackageFirewallEcosystems, freePackageFirewallEcosystems, packageFirewallEcosystems } from './package-firewall-config'

describe('package firewall ecosystems', () => {
    it('are free only for go-dev and aur, the ids the add-on contract names', () => {
        expect(freePackageFirewallEcosystems().map(e => e.id).sort()).toEqual([...FREE_FIREWALL_ECOSYSTEM_IDS].sort())
    })

    it('need the add-on for the Go proxy and Arch', () => {
        const byId = (id: string) => packageFirewallEcosystems.find(e => e.id === id)

        expect(byId('go')?.free).toBe(false)
        expect(byId('arch')?.free).toBe(false)
        expect(addonPackageFirewallEcosystems().length + freePackageFirewallEcosystems().length).toBe(packageFirewallEcosystems.length)
    })
})
