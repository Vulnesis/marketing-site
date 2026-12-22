// A Package Firewall write the server denies for a missing add-on is an error, never a success:
// HTTP 402, and an older server's HTTP 200 carrying the soft-denial marker, both mean nothing was saved.
import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { addonWriteDenial } from '@/shared/addon-write'
import { useVdbAuthStore } from './vdb-auth'

const respond = (body: unknown, status = 200): Response =>
    new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })

const fetchMock = vi.fn()

const DENIED_402 = { error: 'add-on required', addon: 'package_firewall', planLocked: true, _entitlements: { plan: 'teams', planLocked: true, addon: 'package_firewall' } }
const DENIED_SOFT = { planLocked: true, _entitlements: { plan: 'teams', addon: 'package_firewall', gated: [] } }

beforeEach(() => {
    setActivePinia(createPinia())
    fetchMock.mockReset()
    vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => vi.unstubAllGlobals())

const writes: [string, () => Promise<{ error?: string }>][] = [
    ['updatePackageFirewallConfig', () => useVdbAuthStore().updatePackageFirewallConfig({ enforcementMode: 'warn' })],
    ['createFirewallListEntry', () => useVdbAuthStore().createFirewallListEntry({ listType: 'deny', ecosystem: 'npm', packageName: 'x' } as never)],
    ['updateFirewallListEntry', () => useVdbAuthStore().updateFirewallListEntry('e1', { reason: 'r' } as never)],
    ['deleteFirewallListEntry', () => useVdbAuthStore().deleteFirewallListEntry('e1')],
    ['bulkFirewallListAction', () => useVdbAuthStore().bulkFirewallListAction(['e1'], 'delete')],
    ['setFirewallEcosystemPolicy', () => useVdbAuthStore().setFirewallEcosystemPolicy('npm', 'warn')],
    ['createFirewallMirror', () => useVdbAuthStore().createFirewallMirror({ ecosystem: 'npm', url: 'https://m.example' } as never)],
    ['updateFirewallMirror', () => useVdbAuthStore().updateFirewallMirror('m1', { isActive: false })],
    ['deleteFirewallMirror', () => useVdbAuthStore().deleteFirewallMirror('m1')],
    ['probeFirewallMirror', () => useVdbAuthStore().probeFirewallMirror('npm', 'https://m.example')],
]

describe.each(writes)('%s', (_name, write) => {
    it('reports an HTTP 402 as the add-on error', async () => {
        fetchMock.mockResolvedValue(respond(DENIED_402, 402))
        const r = await write()

        expect(r.error).toContain('Package Firewall is an add-on')
        expect(r.error).toContain('nothing was saved')
    })

    it('reports a 200 with planLocked as the add-on error, never success', async () => {
        fetchMock.mockResolvedValue(respond(DENIED_SOFT, 200))
        const r = await write()

        expect(r.error).toContain('Package Firewall is an add-on')
        expect(r).not.toHaveProperty('id')
        expect(r).not.toHaveProperty('data')
    })

    it('still succeeds on an ordinary 200 and keeps other failures\' own message', async () => {
        fetchMock.mockResolvedValue(respond({ ok: true, id: 'new-1' }, 200))
        expect((await write()).error).toBeUndefined()

        fetchMock.mockResolvedValue(respond({ error: 'url must be https' }, 400))
        expect((await write()).error).toContain('url must be https')
    })
})

describe('addonWriteDenial', () => {
    it('names the add-on from the body, falls back to the required plan, then to a generic line', () => {
        expect(addonWriteDenial(402, { addon: 'soc_intelligence' })).toContain('Guardian Intel+ is an add-on')
        expect(addonWriteDenial(200, { _entitlements: { addon: 'package_firewall', planLocked: true } })).toContain('Package Firewall is an add-on')
        expect(addonWriteDenial(200, { planLocked: true, requiredPlan: 'teams' })).toContain('needs the teams plan')
        expect(addonWriteDenial(402, null)).toContain('add-on or a higher plan')
    })

    it('is null for a write that was not denied', () => {
        expect(addonWriteDenial(200, { ok: true })).toBeNull()
        expect(addonWriteDenial(500, { error: 'boom' })).toBeNull()
        expect(addonWriteDenial(200, null)).toBeNull()
    })
})
