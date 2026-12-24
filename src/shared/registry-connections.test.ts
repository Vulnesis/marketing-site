import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import {
    REGISTRY_PROVIDERS,
    registryConnectBody,
    registryImagePath,
    registryRows,
    registryStatus,
    type RegistryConnectionView,
} from './registry-connections'

// vdb-site api/internal/registryconn/providers.json is the source; this file is
// a byte copy, pinned by the same digest in registryconn_test.go. Change both
// files and both digests together.
const PROVIDERS_SHA256 = `2b44a0cbc08db972195a680a32e850f7f2b6cdc74d3d59fb246906bcfec8dad9`

const view = (id: string, extra: Partial<RegistryConnectionView> = {}): RegistryConnectionView => {
    const p = REGISTRY_PROVIDERS.find(x => x.id === id)
    if (!p) throw new Error(`no provider ${id}`)

    return { ...p, connected: false, lastVerifiedAt: null, lastError: null, ...extra }
}

describe(`registry connections`, () => {
    it(`keeps the providers file a byte copy of vdb-site's`, () => {
        const raw = readFileSync(join(__dirname, `registry-providers.json`))

        expect(createHash(`sha256`).update(raw).digest(`hex`)).toBe(PROVIDERS_SHA256)
        expect(REGISTRY_PROVIDERS.map(p => p.id)).toEqual([
            `chainguard`, `docker-hardened-images`, `echo`, `ironbank`, `minimus`, `nvidia-ngc`, `root-io`, `suse-app-collection`,
        ])
    })

    it(`asks Chainguard for the organisation's namespace and nobody else`, () => {
        const cg = view(`chainguard`)

        expect(registryConnectBody(cg, { username: `u`, password: `p`, namespace: `` })).toEqual({
            error: `Organisation name is required: the path cgr.dev serves your images under`,
        })
        expect(registryConnectBody(cg, { username: ` u `, password: ` p `, namespace: ` Acme.COM ` })).toEqual({
            body: { username: `u`, password: `p`, namespace: `acme.com` },
        })
        expect(registryConnectBody(view(`echo`), { username: `u`, password: `p`, namespace: `ignored` })).toEqual({
            body: { username: `u`, password: `p`, namespace: `` },
        })
    })

    it(`sends NGC's fixed username and requires the key`, () => {
        const ngc = view(`nvidia-ngc`)

        expect(registryConnectBody(ngc, { username: ``, password: `k`, namespace: `` })).toEqual({
            body: { username: `$oauthtoken`, password: `k`, namespace: `` },
        })
        expect(registryConnectBody(ngc, { username: ``, password: ` `, namespace: `` })).toEqual({ error: `NGC API key is required` })
    })

    it(`shows a closed registry only while it is connected`, () => {
        const closed = view(`minimus`)

        expect(closed.ended).toBeTruthy()
        expect(registryRows([]).map(r => r.id)).not.toContain(`minimus`)
        expect(registryRows([{ ...closed, connected: true }]).map(r => r.id)).toContain(`minimus`)
        expect(registryStatus({ ...closed, connected: true, lastError: `x` })).toEqual({ tone: `muted`, label: `Service ended` })
    })

    it(`says a state in words`, () => {
        expect(registryStatus(view(`echo`))).toEqual({ tone: `muted`, label: `Not connected` })
        expect(registryStatus(view(`echo`, { connected: true, lastVerifiedAt: 1 }))).toEqual({ tone: `ok`, label: `Connected` })
        expect(registryStatus(view(`echo`, { connected: true, lastError: `refused` }))).toEqual({ tone: `warn`, label: `Needs attention` })
    })

    it(`names where the organisation's images live`, () => {
        expect(registryImagePath(view(`chainguard`, { connected: true, namespace: `acme.com` }))).toBe(`cgr.dev/acme.com/<image>`)
        expect(registryImagePath(view(`chainguard`))).toBe(`cgr.dev/<organisation name>/<image>`)
        expect(registryImagePath(view(`echo`))).toBe(`reg.echohq.com/<image>`)
    })

    it(`lists every open provider, connected or not`, () => {
        const open = REGISTRY_PROVIDERS.filter(p => !p.ended)
        const rows = registryRows([view(`echo`, { connected: true, username: `bot` })])

        expect(rows).toHaveLength(open.length)
        expect(rows.find(r => r.id === `echo`)?.connected).toBe(true)
        expect(rows.find(r => r.id === `chainguard`)?.connected).toBe(false)
        expect(registryRows(null)).toHaveLength(open.length)
    })
})
