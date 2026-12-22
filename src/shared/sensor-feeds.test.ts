import { describe, expect, it } from 'vitest'
import {
    addUrlError, checkText, emptyFeedDraft, feedBody, feedDraft, clearShown, connectorBody, connectorStatus, defaultRefs, feedForStream, feedNameFromUrl,
    feedRefsError, filterRows, formatLabel, groupRows, indicatorText, isFeedReference, isSignedFeedUrl, lastCheckView,
    MAX_FEED_REFERENCES, parseCatalog, parseConnectors, parseFeedCheck, parseOrgFeeds, parseStreams, PHONE_ROWS,
    PICKER_GROUPS, pickerRows, resetToDefaults, selectionSummary, selectShown, THREAT_INTEL_PROVIDERS, threatIntelProvider,
    toggleRef, TRUST_VIEW, usedByText, visibleInGroup,
    type CatalogFeed, type OrgFeed, type PickerSource, type PublishedRuleFeed,
} from './sensor-feeds'

// A small stand-in for GET /v1/runtime/feeds/catalog. The real list is the site's.
const CATALOG: CatalogFeed[] = [
    { id: 'vx-generic-dns', group: 'vulnetix', name: 'Generic: malware domains', kind: 'DNS', url: 'https://vulnes.is/malscan-stix/generic/dns.stix.json', format: 'stix', defaultOn: true, approxIndicators: 8846, note: '', unavailableReason: '' },
    { id: 'vx-npm-urls', group: 'vulnetix', name: 'npm: URLs', kind: 'URLs', url: 'https://vulnes.is/malscan-stix/npm/urls.stix.json', format: 'stix', defaultOn: true, approxIndicators: 367, note: '', unavailableReason: '' },
    { id: 'phishing-army', group: 'community', name: 'Phishing Army blocklist', kind: 'DNS', url: 'https://phishing.army/download/phishing_army_blocklist.txt', format: 'hosts', defaultOn: false, approxIndicators: 151725, note: '', unavailableReason: '' },
    { id: 'crowdsec', group: 'community', name: 'CrowdSec free intelligence', kind: 'IPs', url: 'https://feeds.crowdsec.net/free.json', format: 'mixed', defaultOn: false, approxIndicators: 0, note: 'Benign scanner reputation is dropped before loading', unavailableReason: '' },
    { id: 'urlhaus', group: 'unavailable', name: 'URLhaus hosts (abuse.ch)', kind: 'DNS', url: 'https://urlhaus.abuse.ch/downloads/hostfile/', format: 'hosts', defaultOn: true, approxIndicators: 0, note: '', unavailableReason: 'abuse.ch retired anonymous downloads. Use the abuse.ch connector.' },
]

const orgFeed = (over: Partial<OrgFeed>): OrgFeed => ({
    uuid: 'f1', ref: 'org:f1', name: 'SOC blocklist', description: '', url: 'https://intel.example.org/block.txt', format: 'iplist',
    source: 'url', connectorUuid: '', stream: '', lastCheckAt: 1, lastStatus: 'ok', lastIndicators: 120, lastError: '',
    usedBy: 2, createdBy: 'a@b.io', createdAt: 1, updatedAt: 1, ...over,
})

const PUBLISHED: PublishedRuleFeed[] = [{ uuid: 'r1', name: 'Edge rules', ref: 'https://vulnes.is/feeds/o1/r1', publishedAt: 5, usedBy: 1 }]

const SRC: PickerSource = {
    catalog: CATALOG,
    feeds: [
        orgFeed({}),
        orgFeed({ uuid: 'f2', ref: 'org:f2', name: 'Feedly: Ransomware board', source: 'connector', connectorUuid: 'c1', stream: 'enterprise/x/category/y', url: '', format: 'stix', lastStatus: 'never', lastIndicators: 0 }),
    ],
    published: PUBLISHED,
    connectorNames: { c1: 'Feedly' },
}

describe('references', () => {
    it('accepts the three shapes the site takes and nothing else', () => {
        expect(['https://vulnes.is/feeds/o1/f1', 'catalog:vx-npm-dns', 'org:5b0c-11'].every(isFeedReference)).toBe(true)
        expect(['http://vulnes.is/feeds/o/f', 'https://example.org/list.txt', 'catalog:', 'org:', 'vx-npm-dns', 'https://vulnes.is/feeds/o'].some(isFeedReference)).toBe(false)
        expect(isSignedFeedUrl('https://vulnes.is/feeds/o1/f1')).toBe(true)
    })

    it('caps a profile at 100 references and names a bad one', () => {
        expect(feedRefsError(Array.from({ length: MAX_FEED_REFERENCES }, (_, i) => `catalog:f${i}`))).toBe('')
        expect(feedRefsError(Array.from({ length: MAX_FEED_REFERENCES + 1 }, (_, i) => `catalog:f${i}`))).toContain('At most 100')
        expect(feedRefsError(['catalog:a', 'https://example.org/x'])).toContain('https://example.org/x')
    })

    it('starts a new profile on the catalog defaults, never an unavailable feed', () => {
        expect(defaultRefs(CATALOG)).toEqual(['catalog:vx-generic-dns', 'catalog:vx-npm-urls'])
    })
})

describe('picker rows', () => {
    const rows = pickerRows(SRC, [])

    it('puts every row in its group, in group order', () => {
        expect(rows.map(r => [r.ref, r.group])).toEqual([
            ['catalog:vx-generic-dns', 'vulnetix'],
            ['catalog:vx-npm-urls', 'vulnetix'],
            ['https://vulnes.is/feeds/o1/r1', 'org'],
            ['org:f1', 'org'],
            ['org:f2', 'providers'],
            ['catalog:phishing-army', 'community'],
            ['catalog:crowdsec', 'community'],
            ['catalog:urlhaus', 'unavailable'],
        ])
    })

    it('says only the org\'s signed feeds can block', () => {
        const badge = Object.fromEntries(rows.map(r => [r.ref, r.badge]))

        expect(badge['https://vulnes.is/feeds/o1/r1']).toBe('signed')
        expect(badge['catalog:vx-generic-dns']).toBe('vulnetix')
        expect(badge['catalog:phishing-army']).toBe('report')
        expect(badge['org:f1']).toBe('report')
        expect(badge['org:f2']).toBe('report')
        expect(badge['catalog:urlhaus']).toBe('unavailable')
        expect(rows.filter(r => r.badge === 'signed').every(r => TRUST_VIEW[r.badge].label === 'Signed, can block')).toBe(true)
    })

    it('disables an unavailable feed and gives its reason', () => {
        const urlhaus = rows.find(r => r.ref === 'catalog:urlhaus')!

        expect(urlhaus.disabled).toBe(true)
        expect(urlhaus.defaultOn).toBe(false)
        expect(urlhaus.note).toContain('abuse.ch connector')
    })

    it('sizes a row by what is known, never a made-up count', () => {
        const size = Object.fromEntries(rows.map(r => [r.ref, [r.size, r.indicators]]))

        expect(size['catalog:vx-generic-dns']).toEqual(['8,846 indicators', 8846])
        expect(size['catalog:crowdsec']).toEqual(['Size not known yet', null])
        expect(size['org:f1']).toEqual(['120 indicators', 120])
        expect(size['org:f2']).toEqual(['Not checked yet', null])
        expect(size['https://vulnes.is/feeds/o1/r1']).toEqual(['rules.json, signed', null])
    })

    it('names the connector a provider feed comes from', () => {
        expect(rows.find(r => r.ref === 'org:f2')!.url).toBe('Feedly, stream enterprise/x/category/y')
        expect(pickerRows({ ...SRC, connectorNames: {} }, []).find(r => r.ref === 'org:f2')!.url).toContain('A retired connector')
    })

    it('keeps a selected reference nothing lists, so it can be cleared', () => {
        const withStrays = pickerRows(SRC, ['catalog:gone', 'https://vulnes.is/feeds/everyone/f9'])
        const gone = withStrays.find(r => r.ref === 'catalog:gone')!
        const signed = withStrays.find(r => r.ref === 'https://vulnes.is/feeds/everyone/f9')!

        expect(gone.group).toBe('other')
        expect(gone.badge).toBe('unknown')
        expect(signed.group).toBe('org')
        expect(signed.badge).toBe('signed')
        expect(withStrays.at(-1)!.ref).toBe('catalog:gone')
    })
})

describe('filter and groups', () => {
    const rows = pickerRows(SRC, [])

    it('filters by name, URL, kind, note or reference, ignoring case', () => {
        expect(filterRows(rows, 'NPM', 'all', []).map(r => r.ref)).toEqual(['catalog:vx-npm-urls'])
        expect(filterRows(rows, 'phishing.army', 'all', []).map(r => r.ref)).toEqual(['catalog:phishing-army'])
        expect(filterRows(rows, 'benign', 'all', []).map(r => r.ref)).toEqual(['catalog:crowdsec'])
        expect(filterRows(rows, 'feedly', 'all', []).map(r => r.ref)).toEqual(['org:f2'])
        expect(filterRows(rows, '  ', 'all', [])).toHaveLength(rows.length)
    })

    it('narrows to one group, or to what is selected', () => {
        expect(filterRows(rows, '', 'community', []).every(r => r.group === 'community')).toBe(true)
        expect(filterRows(rows, '', 'selected', ['org:f1', 'catalog:urlhaus']).map(r => r.ref)).toEqual(['org:f1', 'catalog:urlhaus'])
    })

    it('draws every group for All, one group for a chip, and the stray group only when it holds something', () => {
        expect(groupRows(rows, rows, 'all', []).map(g => g.key)).toEqual(['vulnetix', 'org', 'providers', 'community', 'unavailable'])
        expect(groupRows(rows, rows, 'org', []).map(g => g.key)).toEqual(['org'])
        const strays = pickerRows(SRC, ['catalog:gone'])

        expect(groupRows(strays, strays, 'selected', ['catalog:gone']).map(g => g.key)).toContain('other')
    })

    it('counts a group\'s selection over all its rows, not only the shown ones', () => {
        const selected = ['catalog:vx-generic-dns', 'catalog:vx-npm-urls']
        const shown = filterRows(rows, 'npm', 'all', selected)
        const groups = groupRows(rows, shown, 'all', selected)
        const vx = groups.find(g => g.key === 'vulnetix')!

        expect(vx.summary).toBe('2 of 2 selected')
        expect(vx.rows.map(r => r.ref)).toEqual(['catalog:vx-npm-urls'])
        expect(groups.find(g => g.key === 'community')!.empty).toBe(true)
        expect(groups.find(g => g.key === 'unavailable')!.summary).toBe('1 feed')
    })

    it('has words for every group, without dashes', () => {
        for (const g of PICKER_GROUPS) {
            expect(g.title.length).toBeGreaterThan(0)
            expect(`${g.title} ${g.blurb}`).not.toMatch(/[\u2013\u2014]/)
        }
    })
})

describe('selection', () => {
    const rows = pickerRows(SRC, [])

    it('counts usable feeds and known indicators, and says how many have no count', () => {
        const s = selectionSummary(rows, ['catalog:vx-generic-dns', 'catalog:crowdsec', 'org:f1', 'catalog:urlhaus'])

        expect(s).toEqual({ selected: 3, total: 7, indicators: 8966, unsized: 1, overLimit: false })
        expect(indicatorText(s)).toBe('8,966 indicators plus 1 feed of unknown size')
        expect(indicatorText({ ...s, unsized: 0, indicators: 1 })).toBe('1 indicator')
    })

    it('flags a selection over the limit', () => {
        expect(selectionSummary(rows, Array.from({ length: 101 }, (_, i) => `catalog:f${i}`)).overLimit).toBe(true)
    })

    it('toggles one row, never turning on an unavailable one, but always clearing', () => {
        const urlhaus = rows.find(r => r.ref === 'catalog:urlhaus')!

        expect(toggleRef([], rows[0]!, true)).toEqual(['catalog:vx-generic-dns'])
        expect(toggleRef(['catalog:vx-generic-dns'], rows[0]!, true)).toEqual(['catalog:vx-generic-dns'])
        expect(toggleRef(['a', 'catalog:vx-generic-dns'], rows[0]!, false)).toEqual(['a'])
        expect(toggleRef([], urlhaus, true)).toEqual([])
        expect(toggleRef(['catalog:urlhaus'], urlhaus, false)).toEqual([])
    })

    it('selects and clears only what is shown', () => {
        const community = filterRows(rows, '', 'community', [])
        const sel = selectShown(['org:f1'], community)

        expect(sel).toEqual(['org:f1', 'catalog:phishing-army', 'catalog:crowdsec'])
        expect(selectShown(sel, filterRows(rows, '', 'all', []))).not.toContain('catalog:urlhaus')
        expect(clearShown(sel, community)).toEqual(['org:f1'])
    })

    it('resets to the catalog defaults', () => {
        expect(resetToDefaults(rows)).toEqual(['catalog:vx-generic-dns', 'catalog:vx-npm-urls'])
    })

    it('collapses a long group on a phone', () => {
        expect(visibleInGroup(rows, true)).toMatchObject({ hidden: rows.length - PHONE_ROWS })
        expect(visibleInGroup(rows, true).rows).toHaveLength(PHONE_ROWS)
        expect(visibleInGroup(rows, false)).toMatchObject({ hidden: 0 })
        expect(visibleInGroup(rows.slice(0, 2), true)).toMatchObject({ hidden: 0 })
    })
})

describe('adding a feed', () => {
    it('checks a URL against the format it was given', () => {
        expect(addUrlError('', 'iplist')).toContain('Enter')
        expect(addUrlError('http://example.org/x', 'iplist')).toContain('https')
        expect(addUrlError('https://example.org/x', 'iplist')).toBe('')
        expect(addUrlError('https://example.org/x', 'signed')).toContain('vulnes.is/feeds')
        expect(addUrlError('https://vulnes.is/feeds/o/f', 'signed')).toBe('')
    })

    it('checks the org feed form', () => {
        expect(Object.keys(feedBody(emptyFeedDraft()).errors).sort()).toEqual(['name', 'url'])
        expect(feedBody({ ...emptyFeedDraft(), name: 'x', url: 'http://a.io' }).errors.url).toContain('https')
        expect(feedBody({ name: ' SOC ', description: ' d ', url: ' https://a.io/l.txt ', format: 'iplist' }).body)
            .toEqual({ name: 'SOC', description: 'd', url: 'https://a.io/l.txt', format: 'iplist' })
        expect(feedDraft(orgFeed({ format: 'csv' })).format).toBe('stix')
    })

    it('names a feed from its URL', () => {
        expect(feedNameFromUrl('https://intel.example.org/lists/block.txt')).toBe('intel.example.org: block.txt')
        expect(feedNameFromUrl('https://intel.example.org/')).toBe('intel.example.org')
        expect(feedNameFromUrl('nonsense')).toBe('nonsense')
    })

    it('says what a check parsed, or why it failed', () => {
        expect(checkText({ ok: true, indicators: { ips: 2, domains: 1, urls: 0, hashes: 0 }, error: '' })).toBe('Parsed 3 indicators: 2 IPs, 1 domain.')
        expect(checkText({ ok: true, indicators: { ips: 0, domains: 0, urls: 0, hashes: 0 }, error: '' })).toContain('no indicator parsed')
        expect(checkText({ ok: false, indicators: { ips: 0, domains: 0, urls: 0, hashes: 0 }, error: 'HTTP 404' })).toBe('The check failed: HTTP 404')
    })

    it('labels formats, keeping one it does not know', () => {
        expect(formatLabel('stix')).toBe('STIX 2.1 bundle')
        expect(formatLabel('csv')).toBe('csv')
        expect(formatLabel('')).toBe('Unknown format')
    })
})

describe('org feed words', () => {
    it('says what the last check found', () => {
        expect(lastCheckView(orgFeed({})).text).toBe('Parsed 120 indicators')
        expect(lastCheckView(orgFeed({ lastStatus: 'error', lastError: 'HTTP 404' }))).toMatchObject({ text: 'Last check failed: HTTP 404', tone: 'err' })
        expect(lastCheckView(orgFeed({ lastStatus: 'never' })).text).toBe('Not checked yet')
    })

    it('counts the profiles that use a feed', () => {
        expect(usedByText(0)).toBe('No profile')
        expect(usedByText(1)).toBe('1 profile')
        expect(usedByText(3)).toBe('3 profiles')
    })
})

describe('threat intelligence providers', () => {
    it('uses the contract\'s provider values for every connectable card', () => {
        expect(THREAT_INTEL_PROVIDERS.filter(p => p.live).map(p => p.slug)).toEqual(['feedly', 'abusech', 'taxii', 'crowdsec', 'pulsedive', 'opencti', 'misp', 'otx', 'trend'])
        expect(THREAT_INTEL_PROVIDERS.filter(p => !p.live).map(p => p.slug)).toEqual(['recorded-future', 'mandiant', 'greynoise'])
        for (const p of THREAT_INTEL_PROVIDERS) {
            expect(`${p.what} ${p.delivery} ${p.auth} ${p.covers} ${p.meanwhile}`).not.toMatch(/[\u2013\u2014[\]]/)
            if (p.live) expect(p.secretLabel.length).toBeGreaterThan(0)
            else expect(p.meanwhile.length).toBeGreaterThan(0)
        }
    })

    it('asks for a stream id where the provider cannot list them', () => {
        expect(threatIntelProvider('feedly')?.streams).toBe('enter')
        expect(threatIntelProvider('misp')?.streams).toBe('list-and-enter')
        expect(threatIntelProvider('taxii')?.streams).toBe('list')
    })

    it('builds a connector body: URL where needed, user only for Basic, secret write-only', () => {
        const taxii = threatIntelProvider('taxii')!
        const feedly = threatIntelProvider('feedly')!
        const pulsedive = threatIntelProvider('pulsedive')!

        expect(connectorBody(taxii, { name: '', baseUrl: '', username: '', secret: 's' }, false).errors.baseUrl).toBeDefined()
        expect(connectorBody(taxii, { name: '', baseUrl: 'http://t.io', username: '', secret: 's' }, false).errors.baseUrl).toContain('https')
        expect(connectorBody(taxii, { name: ' ', baseUrl: 'https://t.io/taxii2/', username: 'me', secret: ' s ' }, false).body)
            .toEqual({ provider: 'taxii', name: 'TAXII 2.1 server', baseUrl: 'https://t.io/taxii2/', username: 'me', secret: 's' })
        expect(connectorBody(feedly, { name: 'Feedly', baseUrl: 'https://ignored', username: 'ignored', secret: '' }, false).errors.secret).toContain('Enterprise API token')
        expect(connectorBody(feedly, { name: 'Feedly', baseUrl: 'https://ignored', username: 'ignored', secret: '' }, true).body)
            .toEqual({ provider: 'feedly', name: 'Feedly' })
        expect(connectorBody(pulsedive, { name: 'P', baseUrl: '', username: '', secret: 'k' }, false).body).toEqual({ provider: 'pulsedive', name: 'P', secret: 'k' })
    })

    it('says how a connector is doing', () => {
        expect(connectorStatus({ lastStatus: 'ok', lastError: '' }).label).toBe('Working')
        expect(connectorStatus({ lastStatus: 'error', lastError: '401' }).means).toContain('401')
        expect(connectorStatus({ lastStatus: 'never', lastError: '' }).tone).toBe('muted')
    })

    it('finds the feed already made from a stream', () => {
        const feeds = SRC.feeds

        expect(feedForStream(feeds, 'c1', 'enterprise/x/category/y')?.uuid).toBe('f2')
        expect(feedForStream(feeds, 'c1', 'other')).toBeUndefined()
    })
})

describe('parsing', () => {
    it('reads the catalog, drawing an unknown group as unavailable', () => {
        const feeds = parseCatalog({ feeds: [
            { id: 'a', group: 'vulnetix', name: 'A', kind: 'DNS', url: 'https://x', format: 'stix', defaultOn: true, approxIndicators: 3, note: '', unavailableReason: '' },
            { id: 'b', group: 'paid' },
            { name: 'no id' },
        ] })

        expect(feeds.map(f => [f.id, f.group, f.defaultOn])).toEqual([['a', 'vulnetix', true], ['b', 'unavailable', false]])
        expect(parseCatalog(null)).toEqual([])
    })

    it('reads org feeds and published rule feeds', () => {
        const a = parseOrgFeeds({
            feeds: [{ uuid: 'u1', name: 'N', source: 'connector', lastStatus: 'weird' }, { name: 'no uuid' }],
            publishedRuleFeeds: [{ uuid: 'r', name: 'R', ref: 'https://vulnes.is/feeds/o/r', publishedAt: 9, usedBy: 0 }, { ref: 'https://evil.example/feeds/o/r' }],
        })

        expect(a.feeds).toHaveLength(1)
        expect(a.feeds[0]).toMatchObject({ ref: 'org:u1', source: 'connector', lastStatus: 'never' })
        expect(a.publishedRuleFeeds.map(f => f.ref)).toEqual(['https://vulnes.is/feeds/o/r'])
    })

    it('reads a check, connectors and streams', () => {
        expect(parseFeedCheck({ ok: true, indicators: { ips: 4 } })).toEqual({ ok: true, indicators: { ips: 4, domains: 0, urls: 0, hashes: 0 }, error: '' })
        expect(parseConnectors({ connectors: [{ uuid: 'c', provider: 'otx', hasSecret: true, lastStatus: 'ok' }, {}] })).toMatchObject([{ uuid: 'c', provider: 'otx', hasSecret: true, lastStatus: 'ok' }])
        expect(parseStreams({ streams: [{ id: 'urlhaus-recent', name: 'URLhaus' }, { name: 'no id' }] })).toEqual([{ id: 'urlhaus-recent', name: 'URLhaus', description: '' }])
    })
})
