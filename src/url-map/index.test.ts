import { describe, expect, it } from 'vitest'
import { HASH_TABS, HOSTS, LEGACY, QUERY_PAGES, ROUTES, toInternal, hashRedirect, hostKeyOf, isLocal, legacyFor, linkFor, locate, redirectRules, resolveRef, routesFor, urlFor } from './index'
import type { HostKey } from './index'

describe('the table', () => {
    it('gives every page one address: no two old paths share a host and path', () => {
        const seen = new Map<string, string>()

        for (const [key, [host, path]] of Object.entries(ROUTES)) {
            // Named by the query, so it shares the address on purpose (below).
            if (QUERY_PAGES[key]) continue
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
            const paths = routesFor(host).filter(r => !QUERY_PAGES[r.key]).map(r => r.path)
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

    it('gives each firewall job its own address', () => {
        expect(urlFor('/resolve/package-firewall')).toBe('https://package-firewall.vulnes.is/')
        expect(urlFor('/resolve/package-firewall-lists?pkg=npm%3Aleft-pad&add=deny')).toBe('https://package-firewall.vulnes.is/lists?pkg=npm%3Aleft-pad&add=deny')
        expect(urlFor('/resolve/package-firewall-requests?decision=BLOCK')).toBe('https://package-firewall.vulnes.is/requests?decision=BLOCK')
        expect(urlFor('/resolve/ai-firewall')).toBe('https://ai-firewall.vulnes.is/')
        expect(urlFor('/resolve/ai-firewall-approvals?kind=mcp')).toBe('https://ai-firewall.vulnes.is/approvals?kind=mcp')
        expect(urlFor('/resolve/ai-firewall-requests')).toBe('https://ai-firewall.vulnes.is/requests')
    })

    it('keeps a hash: no page has a tab in its hash', () => {
        expect(HASH_TABS).toEqual({})
        expect(urlFor('/resolve/package-firewall#how-it-works')).toBe('https://package-firewall.vulnes.is/#how-it-works')
        expect(resolveRef('/resolve/package-firewall?x=1#how-it-works')).toMatchObject({ query: 'x=1', hash: 'how-it-works' })
        expect(urlFor('/resolve/ai-firewall#constructor')).toBe('https://ai-firewall.vulnes.is/#constructor')
    })
})

// A clean break: the tab addresses, their hashes and the older aliases are gone,
// with no redirect on the firewall hosts or from www.
describe('the firewall addresses that were removed', () => {
    const GONE_KEYS = ['/resolve/package-firewall-logs', '/resolve/malware-curation', '/resolve/ai-firewall-logs']
    const GONE_PATHS = ['/policies', '/curation', '/mirrors', '/decision-log', '/malware-curation', '/govern', '/guardrails', '/mcp', '/tools', '/clients', '/skills', '/request-log']
    const GONE_HASHES = ['overview', 'policies', 'curation', 'mirrors', 'connect', 'govern', 'guardrails', 'mcp', 'tools', 'clients', 'skills', 'usage', 'byok', 'providers', 'models', 'context', 'agents']
    const firewalls: HostKey[] = ['packageFirewall', 'aiFirewall']

    it('are not pages of any host', () => {
        for (const key of GONE_KEYS) {
            expect(ROUTES[key], key).toBeUndefined()
            expect(locate(key), key).toEqual({ host: 'www', path: key, key })
            expect(redirectRules().some(r => r.from === key), key).toBe(false)
            for (const host of firewalls) expect(isLocal(key, host), `${key} on ${host}`).toBe(false)
        }
    })

    it('are not addresses on the firewall hosts', () => {
        for (const host of firewalls) {
            const served = routesFor(host).map(r => r.path)

            for (const path of GONE_PATHS) {
                expect(served, `${host} ${path}`).not.toContain(path)
                expect(toInternal(host, path), `${host} ${path}`).toBe(path)
                expect(toInternal(host, `${path}?x=1`), `${host} ${path}`).toBe(`${path}?x=1`)
            }
        }
    })

    it('are not tabs: a hash is left alone and nothing redirects it', () => {
        for (const [home, host] of [['/resolve/package-firewall', 'packageFirewall'], ['/resolve/ai-firewall', 'aiFirewall']] as [string, HostKey][]) {
            for (const hash of GONE_HASHES) {
                expect(resolveRef(`${home}#${hash}`), `${home}#${hash}`).toMatchObject({ host, path: '/', hash })
                expect(hashRedirect(host, '/', `#${hash}`), `${host} #${hash}`).toBeNull()
            }
        }
    })
})

describe('links inside a console', () => {
    it('is a router path on the page\'s own host and a URL elsewhere', () => {
        expect(linkFor('/resolve/factory-board?lane=review', 'factory')).toEqual({ local: true, to: '/board?lane=review' })
        expect(linkFor('/resolve/vault', 'factory')).toEqual({ local: false, href: 'https://resolve.vulnes.is/settings/vault' })
        expect(linkFor('/resolve/billing#addons', 'packageFirewall')).toEqual({ local: false, href: 'https://www.vulnes.is/resolve/billing#addons' })
        expect(isLocal('/resolve/malware-verdicts', 'malscan')).toBe(true)
        expect(isLocal('/resolve/malware-verdicts', 'packageFirewall')).toBe(false)
    })

    it('knows a console by its hostname', () => {
        expect(hostKeyOf('siem.vulnes.is')).toBe('guardian')
        expect(hostKeyOf('WWW.vulnes.is')).toBe('www')
        expect(hostKeyOf('guardian.vulnes.is')).toBeNull()
    })
})

describe('a console\'s routes', () => {
    it('lists a product\'s pages, one for each job', () => {
        expect(routesFor('aiFirewall')).toEqual([
            { path: '/', key: '/resolve/ai-firewall' },
            { path: '/connect', key: '/resolve/ai-firewall-connect' },
            { path: '/models', key: '/resolve/ai-firewall-models' },
            { path: '/content-rules', key: '/resolve/ai-firewall-content-rules' },
            { path: '/agents', key: '/resolve/ai-firewall-agents' },
            { path: '/agent-rules', key: '/resolve/ai-firewall-agent-rules' },
            { path: '/agent-rules/mcp-servers', key: '/resolve/ai-firewall-agent-rules-mcp' },
            { path: '/agent-rules/tools', key: '/resolve/ai-firewall-agent-rules-tools' },
            { path: '/agent-rules/skills', key: '/resolve/ai-firewall-agent-rules-skills' },
            { path: '/agent-rules/clients', key: '/resolve/ai-firewall-agent-rules-clients' },
            { path: '/agents/mcp-servers', key: '/resolve/ai-firewall-agents-mcp' },
            { path: '/agents/tools', key: '/resolve/ai-firewall-agents-tools' },
            { path: '/agents/skills', key: '/resolve/ai-firewall-agents-skills' },
            { path: '/agents/clients', key: '/resolve/ai-firewall-agents-clients' },
            { path: '/approvals', key: '/resolve/ai-firewall-approvals' },
            { path: '/approvals/history', key: '/resolve/ai-firewall-approvals-history' },
            { path: '/requests', key: '/resolve/ai-firewall-requests' },
        ])
        expect(routesFor('packageFirewall')).toEqual([
            { path: '/', key: '/resolve/package-firewall' },
            { path: '/requests', key: '/resolve/package-firewall-requests' },
            { path: '/review', key: '/resolve/package-firewall-review' },
            { path: '/review/blocked', key: '/resolve/package-firewall-review-blocked' },
            { path: '/review/due', key: '/resolve/package-firewall-review-due' },
            { path: '/review/warned', key: '/resolve/package-firewall-review-warned' },
            { path: '/review/unused', key: '/resolve/package-firewall-review-unused' },
            { path: '/rules', key: '/resolve/package-firewall-rules' },
            { path: '/rules/signals', key: '/resolve/package-firewall-rules-signals' },
            { path: '/rules/thresholds', key: '/resolve/package-firewall-rules-thresholds' },
            { path: '/rules/timing', key: '/resolve/package-firewall-rules-timing' },
            { path: '/lists', key: '/resolve/package-firewall-lists' },
            { path: '/lists/deny', key: '/resolve/package-firewall-lists-deny' },
            { path: '/registries', key: '/resolve/package-firewall-registries' },
            { path: '/setup', key: '/resolve/package-firewall-setup' },
        ])
    })

    it('gives Malscan its pages, the ones that moved from the other consoles included', () => {
        expect(routesFor('malscan')).toEqual([
            { path: '/', key: '/resolve/malscan' },
            { path: '/scans', key: '/resolve/malscan-scans' },
            { path: '/case', key: '/resolve/malscan-case' },
            { path: '/case', key: '/resolve/malware-threat' },
            { path: '/analysis-model', key: '/resolve/malscan-analysis-model' },
            { path: '/deeper-analysis', key: '/resolve/malscan-deeper-analysis' },
            { path: '/setup', key: '/resolve/malscan-setup' },
            { path: '/files', key: '/resolve/malscan-files' },
            { path: '/hunt', key: '/resolve/malscan-hunt' },
            { path: '/actors', key: '/resolve/malscan-actors' },
            { path: '/attacks', key: '/resolve/malscan-attacks' },
            { path: '/rules', key: '/resolve/malscan-rules' },
            { path: '/blocks', key: '/resolve/malscan-blocks' },
            { path: '/exposed', key: '/resolve/malscan-exposed' },
            { path: '/removals', key: '/resolve/malscan-removals' },
            { path: '/detections', key: '/resolve/malware' },
            { path: '/actor', key: '/resolve/threat-actor' },
            { path: '/verdicts', key: '/resolve/malware-verdicts' },
            { path: '/indicators', key: '/resolve/malware-verdicts-indicators' },
            { path: '/activity', key: '/resolve/malware-verdicts-activity' },
            { path: '/published-indicators', key: '/resolve/stix-catalog' },
        ])
        expect(urlFor('/resolve/malscan-case?id=s1')).toBe('https://malscan.vulnes.is/case?id=s1')
        expect(urlFor('/resolve/malware-threat?cveId=MAL-1&source=osv')).toBe('https://malscan.vulnes.is/case?cveId=MAL-1&source=osv')
        expect(urlFor('/resolve/malware-verdicts')).toBe('https://malscan.vulnes.is/verdicts')
    })

    it('gives Access Broker its pages, on its console and not on the service', () => {
        expect(routesFor('accessBroker')).toEqual([
            { path: '/', key: '/resolve/access-broker' },
            { path: '/my-apps', key: '/resolve/access-broker-my-apps' },
            { path: '/requests', key: '/resolve/access-broker-requests' },
            { path: '/identities', key: '/resolve/access-broker-identities' },
            { path: '/rules', key: '/resolve/access-broker-rules' },
            { path: '/apps', key: '/resolve/access-broker-apps' },
            { path: '/logs', key: '/resolve/access-broker-logs' },
            { path: '/providers', key: '/resolve/access-broker-providers' },
            { path: '/methods', key: '/resolve/access-broker-methods' },
            { path: '/allow-lists', key: '/resolve/access-broker-allow-lists' },
            { path: '/deny-lists', key: '/resolve/access-broker-deny-lists' },
            { path: '/list', key: '/resolve/access-broker-list' },
            { path: '/settings', key: '/resolve/access-broker-settings' },
            { path: '/platform-iac', key: '/resolve/access-broker-platform-iac' },
            { path: '/platform-drift', key: '/resolve/access-broker-platform-drift' },
        ])
        expect(urlFor('/resolve/access-broker-requests?state=open')).toBe('https://access-broker.vulnes.is/requests?state=open')
    })

    it('tells the two pages at /case apart by the query', () => {
        expect(toInternal('malscan', '/case?id=s1')).toBe('/resolve/malscan-case?id=s1')
        expect(toInternal('malscan', '/case?cveId=MAL-1&source=osv#x')).toBe('/resolve/malware-threat?cveId=MAL-1&source=osv#x')
        expect(toInternal('malscan', '/case/?cveId=MAL-1')).toBe('/resolve/malware-threat?cveId=MAL-1')
        expect(toInternal('malscan', '/case?id=s1&cveId=MAL-1')).toBe('/resolve/malscan-case?id=s1&cveId=MAL-1')
        expect(toInternal('malscan', '/case')).toBe('/resolve/malscan-case')
        expect(toInternal('malscan', '/case?cveIdx=1')).toBe('/resolve/malscan-case?cveIdx=1')

        for (const [key, name] of Object.entries(QUERY_PAGES)) {
            const [host, path] = ROUTES[key]!
            const other = Object.entries(ROUTES).filter(([k, [h, p]]) => k !== key && h === host && p === path)

            expect(other.length, `${key} shares its address with one page`).toBe(1)
            expect(toInternal(host, `${path}?${name}=1`)).toBe(`${key}?${name}=1`)
        }
    })

    it('keeps the Guardian Intel+ pages with Guardian', () => {
        for (const p of ['/resolve/sensor', '/resolve/sensor-provisioning', '/resolve/attack-surface', '/resolve/api-specs', '/resolve/intel-feeds']) {
            expect(locate(p).host, p).toBe('guardian')
        }
        expect(urlFor('/resolve/sensor-provisioning')).toBe('https://siem.vulnes.is/settings/sensor-provisioning')
    })

    it('gives every product a home at /', () => {
        for (const host of ['resolve', 'factory', 'guardian', 'packageFirewall', 'aiFirewall', 'malscan', 'accessBroker', 'admin'] as HostKey[]) {
            expect(routesFor(host).some(r => r.path === '/'), host).toBe(true)
        }
    })

    it('hands each console its retired paths', () => {
        expect(legacyFor('factory')).toContain('/resolve/belai-sandboxes')
        expect(legacyFor('resolve')).toEqual(['/resolve/curator', '/resolve/container-curation*', '/resolve/compute'])
    })

    it('has no tab hash to finish', () => {
        expect(hashRedirect('aiFirewall', '/', '#no-such-tab')).toBeNull()
        expect(hashRedirect('aiFirewall', '/', '')).toBeNull()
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

    it('reads a firewall page as its own key, query and hash kept', () => {
        expect(toInternal('aiFirewall', '/models')).toBe('/resolve/ai-firewall-models')
        expect(toInternal('aiFirewall', '/')).toBe('/resolve/ai-firewall')
        expect(toInternal('aiFirewall', '/requests')).toBe('/resolve/ai-firewall-requests')
        expect(toInternal('packageFirewall', '/lists?pkg=left-pad#npm')).toBe('/resolve/package-firewall-lists?pkg=left-pad#npm')
        expect(toInternal('packageFirewall', '/requests')).toBe('/resolve/package-firewall-requests')
        expect(toInternal('packageFirewall', '/')).toBe('/resolve/package-firewall')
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
