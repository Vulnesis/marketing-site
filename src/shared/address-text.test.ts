import { readFileSync } from 'node:fs'
import { malwareCampaignsData, malwareIntelTotals } from './malware-intel.data'
import withdrawn from './malware-intel.withdrawn.json'
import { findAddresses, hideAddresses } from './address-text'

// Our own source, so read as text: a field added later is checked too.
const text = (file: string) => readFileSync(`${__dirname}/${file}`, 'utf8')

// A failure names the place only: this output is public.
const lines = (source: string) => source.split('\n').flatMap((l, i) => findAddresses(l).length ? [i + 1] : [])

describe('campaign data', () => {
    it('holds no address', () => {
        expect(lines(text('malware-intel.data.ts'))).toEqual([])
    })

    it('names no account', () => {
        // Any key more must fail here. Accounts come back only from a list that somebody has checked.
        const keys = 'ecosystem,firstSeen,iocCount,iocs,keyCount,name,recordCount,slug,source,status,tier'
        const wrong = malwareCampaignsData.filter(c => Object.keys(c).sort().join() !== keys
            || /'@|operators/.test(c.name) || c.iocs.some(g => Object.keys(g).sort().join() !== 'iocType,total,values'
                || /email|author|account|actor|user|publisher|maintainer/.test(g.iocType)))

        expect(wrong.map(c => c.slug)).toEqual([])
        expect(Object.keys(malwareIntelTotals).sort().join()).toBe('campaigns,catalogued,curated,iocs,records')
    })

    it.each(['malware-intelligence', 'atomic-arch', 'malware-trends'])('the %s article shows no account from the data', page => {
        expect(text(`../pages/articles/${page}.vue`).match(/\.actors?\b|\bactors:|\bprofileUrl\b|\bACT_TEXT\b/g)).toBeNull()
    })

    it('shows nothing of a withdrawn record', () => {
        const gone = new Set(Object.values(withdrawn).flat().map(v => v.join(' ')))
        const shown = malwareCampaignsData.flatMap(c => c.iocs.flatMap(g => g.values.map(v => `${g.iocType} ${v}`)))

        expect(shown.filter(v => gone.has(v))).toEqual([])
    })

    it('has true totals', () => {
        const tier = (t: string) => malwareCampaignsData.filter(c => c.tier === t).length

        expect(malwareIntelTotals).toMatchObject({
            campaigns: malwareCampaignsData.length,
            curated: tier('curated'),
            catalogued: tier('catalogued'),
        })
    })

    it.each(['malware-intelligence', 'atomic-arch'])('the %s article holds no address but the list archive', page => {
        expect(lines(text(`../pages/articles/${page}.vue`).replaceAll(/lists\.archlinux\.org\/archives\/list\/[^/]+/g, ''))).toEqual([])
    })
})

describe('address text', () => {
    it.each(['jo@example.com', 'jo%40example.com', 'jo&#64;example.com', 'jo [at] example [dot] com', 'jo@example[.]com'])('finds %s', t => {
        expect(findAddresses(`by <${t}>.`)).toEqual([t])
    })

    it.each(['@scope/name@1.2.3', 'name@1.2.3-rc.one', 'git@example.com:a/b', 'https://key@example.com/1', 'logo@2x.png', '@scope'])('leaves %s', t => {
        expect(hideAddresses(t)).toBe(t)
    })

    it('gives the same address the same name', () => {
        expect(hideAddresses('a@example.com b@example.com A%40example[.]com')).toBe('address-not-shown-1 address-not-shown-2 address-not-shown-1')
    })
})
