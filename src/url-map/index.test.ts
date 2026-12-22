import { describe, expect, it } from 'vitest'
import { HASH_TABS, HOSTS, LEGACY, ROUTES, toInternal, hashRedirect, hostKeyOf, isLocal, legacyFor, linkFor, locate, redirectRules, resolveRef, routesFor, urlFor } from './index'
import type { HostKey } from './index'

describe('the table', () => {
    it('gives every page one address: no two old paths share a host and path', () => {
        const seen = new Map<string, string>()

        for (const [key, [host, path]] of Object.entries(ROUTES)) {
            const address = `${host}${path}`
            expect(seen.get(address), `${key} and ${seen.get(address)} both map to ${address}`).toBeUndefined()
            seen.set(address, key)
        }
    })

    it('keeps the parameters of a path', () => {
        const names = (p: string) => p.split('/').filter(s => s.startsWith(':')).sort()

        for (const [key, [, path]] of Object.entries(ROUTES)) expect(names(path), key).toEqual(names(key))
    })

    it('leaves a www page where it was', () => {
        for (const [key, [host, path]] of Object.entries(ROUTES)) {
            if (host === 'www') expect(path, key).toBe(key)
        }
    })

    it('moves every other page off /resolve', () => {
        for (const [key, [host, path]] of Object.entries(ROUTES)) {
            if (host !== 'www') expect(path.startsWith('/resolve'), key).toBe(false)
        }
    })

    it('names only real pages and hosts in the tab and legacy tables', () => {
        for (const [key, tabs] of Object.entries(HASH_TABS)) {
            expect(ROUTES[key], key).toBeDefined()
            for (const path of Object.values(tabs)) expect(path.startsWith('/'), `${key} ${path}`).toBe(true)
        }

        for (const host of Object.values(LEGACY)) expect(HOSTS[host]).toBeDefined()
    })

    it('does not let a tab page collide with another page of its host', () => {
        for (const host of Object.keys(HOSTS) as HostKey[]) {
            const paths = routesFor(host).map(r => r.path)
            expect(new Set(paths).size, host).toBe(paths.length)
        }
    })
})

describe('locate', () => {
    it('finds a moved page', () => {
        expect(locate('/resolve/factory-board')).toEqual({ host: 'factory', path: '/board', key: '/resolve/factory-board' })
        expect(locate('/resolve/guardian/rules')).toMatchObject({ host: 'guardian', path: '/rules' })
        expect(locate('/resolve/home')).toMatchObject({ host: 'resolve', path: '/' })
    })

    it('fills in parameters', () => {
        expect(locate('/resolve/sca/finding/abc-123')).toMatchObject({ host: 'resolve', path: '/sca/finding/abc-123' })
        expect(locate('/resolve/admin-review-batch/9f')).toMatchObject({ host: 'admin', path: '/review/batch/9f' })
        expect(locate('/resolve/safe-harbour/image/u1/migrate')).toMatchObject({ path: '/safe-harbour/image/u1/migrate' })
    })

    it('prefers a fixed segment to a parameter', () => {
        expect(locate('/resolve/campaigns/new')).toMatchObject({ path: '/campaigns/new', key: '/resolve/campaigns/new' })
        expect(locate('/resolve/scanner-results/finding/f1').key).toBe('/resolve/scanner-results/finding/:findingUuid')
        expect(locate('/resolve/scanner-results/s1').key).toBe('/resolve/scanner-results/:snapshotUuid')
    })

    it('ignores a trailing slash', () => {
        expect(locate('/resolve/findings/')).toMatchObject({ host: 'resolve', path: '/findings' })
    })

    it('keeps account, sign-in and Community pages on www', () => {
        for (const p of ['/resolve/login', '/resolve/billing', '/resolve/lookup', '/resolve/tea/product/u1', '/resolve/kev']) {
            expect(locate(p)).toMatchObject({ host: 'www', path: p })
        }
    })

    it('answers www for anything the table does not name', () => {
        expect(locate('/pricing')).toEqual({ host: 'www', path: '/pricing', key: '/pricing' })
        expect(locate('/vdb/CVE-2024-3094')).toMatchObject({ host: 'www' })
        expect(locate('/resolve/no-such-page')).toMatchObject({ host: 'www', path: '/resolve/no-such-page' })
    })

    it('sends a retired path to the console that still redirects it, path kept', () => {
        expect(locate('/resolve/belai-kanban-triage')).toMatchObject({ host: 'factory', path: '/resolve/belai-kanban-triage' })
        expect(locate('/resolve/container-curation/image/u1')).toMatchObject({ host: 'resolve', path: '/resolve/container-curation/image/u1' })
        expect(locate('/resolve/admin-addons')).toMatchObject({ host: 'admin', path: '/resolve/admin-addons' })
    })

    it('tries a real admin page before the admin wildcard', () => {
        expect(locate('/resolve/admin-org')).toMatchObject({ host: 'admin', path: '/organisations' })
    })
})

describe('urlFor', () => {
    it('builds an absolute URL with the query and hash', () => {
        expect(urlFor('/resolve/factory-board?lane=review')).toBe('https://factory.vulnes.is/board?lane=review')
        expect(urlFor('/resolve/billing#addons')).toBe('https://www.vulnes.is/resolve/billing#addons')
        expect(urlFor('/resolve/belai-hosts?tab=sandboxes&checkout=small')).toBe('https://factory.vulnes.is/settings/machines?tab=sandboxes&checkout=small')
        expect(urlFor('/resolve/integrations?category=logs&buy=guardian')).toBe('https://resolve.vulnes.is/settings/integrations?category=logs&buy=guardian')
    })

    it('turns a tab hash into the tab page', () => {
        expect(urlFor('/resolve/package-firewall#curation')).toBe('https://package-firewall.vulnes.is/curation')
        expect(urlFor('/resolve/ai-firewall#govern')).toBe('https://ai-firewall.vulnes.is/govern')
        expect(urlFor('/resolve/ai-firewall')).toBe('https://ai-firewall.vulnes.is/')
    })

    it('follows a hash from before the tabs were split', () => {
        expect(urlFor('/resolve/ai-firewall#byok')).toBe('https://ai-firewall.vulnes.is/connect')
        expect(urlFor('/resolve/ai-firewall#agents')).toBe('https://ai-firewall.vulnes.is/mcp')
    })

    it('keeps a hash that names no tab', () => {
        expect(urlFor('/resolve/package-firewall#how-it-works')).toBe('https://package-firewall.vulnes.is/#how-it-works')
        expect(resolveRef('/resolve/package-firewall?x=1#how-it-works')).toMatchObject({ query: 'x=1', hash: 'how-it-works' })
    })

    it('does not read a prototype name as a tab', () => {
        expect(urlFor('/resolve/ai-firewall#constructor')).toBe('https://ai-firewall.vulnes.is/#constructor')
    })
})

describe('links inside a console', () => {
    it('is a router path on the page\'s own host and a URL elsewhere', () => {
        expect(linkFor('/resolve/factory-board?lane=review', 'factory')).toEqual({ local: true, to: '/board?lane=review' })
        expect(linkFor('/resolve/vault', 'factory')).toEqual({ local: false, href: 'https://resolve.vulnes.is/settings/vault' })
        expect(linkFor('/resolve/billing#addons', 'packageFirewall')).toEqual({ local: false, href: 'https://www.vulnes.is/resolve/billing#addons' })
        expect(isLocal('/resolve/malware-curation', 'packageFirewall')).toBe(true)
        expect(isLocal('/resolve/malware-curation', 'resolve')).toBe(false)
    })

    it('knows a console by its hostname', () => {
        expect(hostKeyOf('siem.vulnes.is')).toBe('guardian')
        expect(hostKeyOf('WWW.vulnes.is')).toBe('www')
        expect(hostKeyOf('guardian.vulnes.is')).toBeNull()
    })
})

describe('a console\'s routes', () => {
    it('lists a product\'s pages with its tab pages', () => {
        expect(routesFor('aiFirewall').map(r => r.path)).toEqual(['/', '/connect', '/govern', '/guardrails', '/mcp', '/tools', '/clients', '/skills', '/request-log'])
        expect(routesFor('packageFirewall').map(r => r.path)).toEqual(['/', '/policies', '/curation', '/mirrors', '/malware-curation', '/decision-log'])
    })

    it('keeps the Guardian Intel+ pages with Guardian', () => {
        for (const p of ['/resolve/sensor', '/resolve/sensor-provisioning', '/resolve/attack-surface', '/resolve/api-specs', '/resolve/intel-feeds']) {
            expect(locate(p).host, p).toBe('guardian')
        }
        expect(urlFor('/resolve/sensor-provisioning')).toBe('https://siem.vulnes.is/settings/sensor-provisioning')
    })

    it('gives every product a home at /', () => {
        for (const host of ['resolve', 'factory', 'guardian', 'packageFirewall', 'aiFirewall', 'admin'] as HostKey[]) {
            expect(routesFor(host).some(r => r.path === '/'), host).toBe(true)
        }
    })

    it('hands each console its retired paths', () => {
        expect(legacyFor('factory')).toContain('/resolve/belai-sandboxes')
        expect(legacyFor('resolve')).toEqual(['/resolve/curator', '/resolve/container-curation*', '/resolve/compute'])
    })

    it('finishes a tab link that arrived as a hash', () => {
        expect(hashRedirect('packageFirewall', '/', '#curation')).toBe('/curation')
        expect(hashRedirect('aiFirewall', '/', '#byok')).toBe('/connect')
        expect(hashRedirect('aiFirewall', '/', '#overview')).toBeNull()
        expect(hashRedirect('aiFirewall', '/', '#no-such-tab')).toBeNull()
        expect(hashRedirect('aiFirewall', '/govern', '#connect')).toBeNull()
        expect(hashRedirect('resolve', '/', '#curation')).toBeNull()
    })
})

describe('the www redirects', () => {
    const rules = redirectRules()

    it('has one rule for every page that left www and none for a page that stayed', () => {
        const moved = Object.entries(ROUTES).filter(([, [h]]) => h !== 'www').map(([k]) => k)

        expect(rules.filter(r => !r.keepPath).map(r => r.from).sort()).toEqual(moved.sort())
        expect(rules.some(r => r.from === '/resolve/billing' || r.from === '/resolve/login')).toBe(false)
    })

    it('never redirects to www', () => {
        for (const r of rules) expect(r.toHost, r.from).not.toBe(HOSTS.www)
    })

    it('keeps the old path for a retired page', () => {
        expect(rules.find(r => r.from === '/resolve/belai-kanban*')).toMatchObject({ toHost: 'factory.vulnes.is', keepPath: true })
    })
})

describe('toInternal', () => {
    it('reads a console address back to the old path', () => {
        expect(toInternal('factory', '/board?lane=review')).toBe('/resolve/factory-board?lane=review')
        expect(toInternal('factory', '/')).toBe('/resolve/factory-home')
        expect(toInternal('guardian', '/search')).toBe('/resolve/guardian')
        expect(toInternal('resolve', '/sca/finding/f1#evidence')).toBe('/resolve/sca/finding/f1#evidence')
        expect(toInternal('admin', '/review/batch/9f')).toBe('/resolve/admin-review-batch/9f')
    })

    it('reads a tab page as its page and hash', () => {
        expect(toInternal('aiFirewall', '/govern')).toBe('/resolve/ai-firewall#govern')
        expect(toInternal('aiFirewall', '/')).toBe('/resolve/ai-firewall')
        expect(toInternal('packageFirewall', '/curation?pkg=left-pad')).toBe('/resolve/package-firewall?pkg=left-pad#curation')
    })

    it('leaves an address it does not know, so an old path still finds its page', () => {
        expect(toInternal('factory', '/resolve/belai-kanban?x=1')).toBe('/resolve/belai-kanban?x=1')
        expect(toInternal('factory', '/resolve/factory-board')).toBe('/resolve/factory-board')
        expect(toInternal('www', '/resolve/billing#addons')).toBe('/resolve/billing#addons')
        expect(toInternal('www', '/pricing')).toBe('/pricing')
    })

    it('round-trips every page and tab of every console', () => {
        for (const host of Object.keys(HOSTS) as HostKey[]) {
            for (const [key, [h]] of Object.entries(ROUTES)) {
                if (h !== host) continue
                const sample = key.replace(/:(\w+)/g, 'v-$1')
                for (const ref of [sample, ...Object.keys(HASH_TABS[key] ?? {}).map(t => `${sample}#${t}`)]) {
                    const link = linkFor(ref, host)
                    expect(link.local, ref).toBe(true)
                    if (link.local) expect(resolveRef(toInternal(host, link.to)), ref).toMatchObject({ host, path: resolveRef(ref).path })
                }
            }
        }
    })
})
