import { describe, expect, it } from 'vitest'
import { ADDONS_ANCHOR } from './addons'
import { packageFirewallEcosystems } from './package-firewall-config'
import featureTiers from './plan-feature-tiers.json'
import { ENTERPRISE_ADDONS_RULE, PRO_EXTRA_KEY_CENTS, comparisonRows, comparisonRowsFor, consoleTiers, personaById, productBySlug } from './pricing-catalogue'

describe('Community tier on the pricing page', () => {
    const community = consoleTiers.find(t => t.slug === 'console-community')

    it('keeps the free API key sign-up as its call to action', () => {
        expect(community?.ctaKind).toBe('register')
        expect(community?.cta).toBe('Get free API key →')
    })

    it('links to the page that explains what is free', () => {
        expect(community?.learnMore).toBe('/features/community')
        expect(community?.learnMoreLabel).toBeTruthy()
    })

    it('allows 50 queries a day, the figure the console strip shows', () => {
        expect(comparisonRows.find(r => r.label === 'Queries per day')?.values.community).toBe('50')
    })
})

describe('Business and Pro keys', () => {
    const tier = (slug: string) => consoleTiers.find(t => t.slug === slug)
    const keys = comparisonRows.find(r => r.label === 'API keys')

    it('sells Business at $450 with ten keys included and no per-key charge', () => {
        expect(tier('console-teams')?.price).toBe('$450')
        expect(tier('console-teams')?.priceDetail).toBe('10 API keys included')
        expect(keys?.values.teams).toBe('10 included')
    })

    it('offers the $15 per-key add-on on Pro only, from one constant', () => {
        expect(PRO_EXTRA_KEY_CENTS).toBe(1500)
        expect(tier('console-pro')?.priceDetail).toBe('1 API key, + $15 / key / month')
        expect(keys?.values.pro).toBe('1 (+$15/key)')
        expect(JSON.stringify(tier('console-teams'))).not.toMatch(/\/ key/)
        expect(JSON.stringify([consoleTiers, comparisonRows])).not.toContain('$25')
    })

    it('quotes the key price the config API reports in the table', () => {
        const live = comparisonRowsFor(1200)

        expect(live.find(r => r.label === 'API keys')?.values.pro).toBe('1 (+$12/key)')
        expect(live.filter(r => r.label !== 'API keys')).toEqual(comparisonRows.filter(r => r.label !== 'API keys'))
    })
})

describe('add-on cards', () => {
    it('sells Guardian Intel+ at $399 from Billing, with no sales form', () => {
        const soc = productBySlug('soc-intelligence')

        expect(soc?.price).toBe('$399')
        expect(soc?.ctaKind).toBe('link')
        expect(soc?.link).toBe(ADDONS_ANCHOR)
        expect(JSON.stringify(soc)).not.toMatch(/Talk to sales|Standalone/)
        expect(soc?.features.join(' ')).toMatch(/Detection rule feeds/)
        expect(soc?.features.join(' ')).toMatch(/Sensor provisioning/)
        expect(soc?.features.join(' ')).toMatch(/Attack surface/)
    })

    it('sells the Package Firewall at $125 from Billing, not as a Pro checkout', () => {
        const fw = productBySlug('firewall')

        expect(fw?.price).toBe('$125')
        expect(fw?.ctaKind).toBe('link')
        expect(fw?.link).toBe(ADDONS_ANCHOR)
        expect(fw?.plan).toBeNull()
        expect(fw?.priceDetail).toContain('pkg.go.dev API and AUR')
    })

    it('shows Package Firewall as an add-on on every tier, with the free note', () => {
        const row = comparisonRows.find(r => r.label === 'Package Firewall')

        expect(row?.note).toBe('pkg.go.dev API and AUR free')
        expect(row?.values.community).toBe('Add-on')
        expect(row?.values.pro).toBe('Add-on')
        expect(row?.values.teams).toBe('Add-on')
        expect(row?.values.enterprise).toBe('Included')
    })

    it('lists no registry on any tier card or in any comparison cell', () => {
        const names = packageFirewallEcosystems.filter(e => e.id !== 'go' && e.id !== 'arch').map(e => e.name)
        const tierText = JSON.stringify(consoleTiers.map(t => t.features))
        const cells = JSON.stringify(comparisonRows.filter(r => r.label === 'Package Firewall').map(r => r.values))

        for (const n of names) {
            expect(tierText, n).not.toContain(n)
            expect(cells, n).not.toContain(n)
        }
    })

    it('says the Keleustes Sandbox gets the Package Firewall only with the add-on', () => {
        const features = productBySlug('pix-sandbox')?.features.join(' ') ?? ''

        expect(features).toContain('Package Firewall with the add-on')
        expect(features).not.toContain('AI Firewall and Package Firewall configured on launch')
    })

    it('sells Deeper malware analysis at $65 from Billing, and Enterprise turns it on', () => {
        const p = productBySlug('malware-analysis')

        expect(p).toMatchObject({ name: 'Deeper malware analysis', price: '$65', ctaKind: 'link', link: ADDONS_ANCHOR, plan: null })
        expect(p?.features.join(' ')).toContain('500 files a month')
        expect(comparisonRows.find(r => r.label.startsWith('Deeper malware analysis'))?.values).toEqual({ community: 'Add-on', pro: 'Add-on', teams: 'Add-on', enterprise: 'Included, opt-in' })
        expect(JSON.stringify(p)).not.toMatch(/sandbox|model|score/i)
    })

    it('says Guardian Intel+ works on any plan, and Enterprise includes it and the Package Firewall', () => {
        const soc = productBySlug('soc-intelligence')

        expect(soc?.priceDetail).toContain('works on any Vulnesis plan')
        expect(comparisonRows.find(r => r.label.startsWith('Guardian Intel+'))?.note).toBe('Works on any plan')
        expect(ENTERPRISE_ADDONS_RULE).toBe('Enterprise includes Package Firewall, Guardian Intel+, Access Broker and the Self-hosted licence, and Deeper malware analysis when you turn it on; Guardian is an ingest pack on Business or Enterprise, quoted for Enterprise.')
        expect(productBySlug('guardian')?.features).toContain('Enterprise: an ingest pack on a quote')
    })

    it('sells Access Broker by active identity on Pro and Business, and Enterprise includes it', () => {
        const p = productBySlug('access-broker')

        expect(p).toMatchObject({ name: 'Access Broker', price: '$7', period: 'USD / month for each active identity', ctaKind: 'link', link: ADDONS_ANCHOR, learnMore: '/features/access-broker', plan: null })
        expect(p?.priceDetail).toBe('Add-on to Pro and Business, billed after use, tax added on top')
        expect(comparisonRows.find(r => r.label.startsWith('Access Broker'))).toMatchObject({
            note: '$7 a month for each active identity',
            values: { community: false, pro: 'Add-on', teams: 'Add-on', enterprise: 'Included' },
        })
        expect(JSON.stringify(p)).not.toMatch(/[–—]/)
    })

    it('counts the Package Firewall registries from the ecosystem list', () => {
        expect(productBySlug('firewall')?.desc).toContain(`One proxy for ${packageFirewallEcosystems.length - 1} registries and the pkg.go.dev API`)
        expect(productBySlug('firewall')?.desc).not.toMatch(/GOPROXY/)
    })

    it('writes no em or en dash', () => {
        expect(JSON.stringify([consoleTiers, comparisonRows, productBySlug('soc-intelligence'), productBySlug('firewall')])).not.toMatch(/[–—]/)
    })
})

describe('the reasons to upgrade', () => {
    const tiers = featureTiers as Record<string, string>
    const rowStarting = (s: string) => comparisonRows.find(r => r.label.startsWith(s))
    const index = (s: string) => comparisonRows.findIndex(r => r.label.startsWith(s))
    const pro = { community: false, pro: true, teams: true, enterprise: true }

    it('lists the Software Factory, Safe Harbour, exploit PoCs, compliance reports, cloud posture and Guardian near the top', () => {
        for (const s of ['Software Factory', 'Safe Harbour', 'Verified exploit', 'Compliance reports', 'Cloud posture', 'Guardian SIEM']) {
            expect(index(s), s).toBeGreaterThan(0)
            expect(index(s), s).toBeLessThan(index('CLI code scanner'))
        }
    })

    it('matches the server tiers', () => {
        expect(tiers['safe-harbour']).toBe('pro')
        expect(tiers['exploit-poc']).toBe('pro')
        expect(tiers['compliance-reports']).toBe('pro')
        expect(tiers['cloud-integrations']).toBe('pro')
        expect(tiers['software-factory']).toBe('pro')
        expect(tiers.guardian).toBe('teams')
        for (const s of ['Safe Harbour', 'Verified exploit', 'Compliance reports', 'Cloud posture']) expect(rowStarting(s)?.values, s).toEqual(pro)
        expect(rowStarting('Guardian SIEM')?.values).toMatchObject({ community: false, pro: false, teams: 'Add-on, from $599', enterprise: 'Add-on, quoted' })
    })

    it('gives Community one self-hosted Software Factory host, and Pro and up unlimited', () => {
        expect(rowStarting('Software Factory')?.values).toEqual({
            community: 'One self-hosted host, or a Keleustes Sandbox',
            pro: 'Unlimited self-hosted hosts',
            teams: 'Unlimited self-hosted hosts',
            enterprise: 'Unlimited self-hosted hosts',
        })
    })

    it('counts detection feeds once, per format', () => {
        expect(comparisonRows.filter(r => /^(Detection rule|Defence) feeds/.test(r.label)).map(r => r.label)).toEqual(['Defence feeds, per format (with Guardian Intel+)'])
        expect(new Set(comparisonRows.map(r => r.label)).size).toBe(comparisonRows.length)
    })

    it('recommends Business first to a small team', () => {
        expect(personaById('team')?.recommendedProducts[0]).toBe('console-teams')
    })
})
