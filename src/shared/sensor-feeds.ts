// The rules behind a profile's rule feeds: the feed catalog the site serves,
// the org's own feeds and published Virtual Patching feeds, the threat
// intelligence connectors on /resolve/integrations, and the picker in the
// profile editor (rows, groups, filter, counts, defaults, toggling). Pure, so
// the picker, the Feeds lens, the drawer and the test share one definition.
// API: vdb-site docs/sensor-feeds-api.md. The catalog itself is the site's
// (handler/sensor_feed_catalog.go); this file never lists its feeds.

type Json = string | number | boolean | null | Json[] | { [k: string]: Json }

// ── wire shapes ─────────────────────────────────────────────────────────────

export type CatalogGroup = 'vulnetix' | 'community' | 'unavailable'
export type FeedFormat = 'stix' | 'iplist' | 'netset' | 'hosts' | 'mixed' | 'misp' | 'rss'
export type FeedStatus = 'never' | 'ok' | 'error'
export type FeedSource = 'url' | 'connector'

export interface CatalogFeed {
    id: string
    group: CatalogGroup
    name: string
    kind: string
    url: string
    format: string
    defaultOn: boolean

    /** From the site's last fetch; 0 when it does not know. */
    approxIndicators: number
    note: string
    unavailableReason: string
}

export interface OrgFeed {
    uuid: string
    ref: string
    name: string
    description: string
    url: string
    format: string
    source: FeedSource
    connectorUuid: string
    stream: string
    lastCheckAt: number
    lastStatus: FeedStatus
    lastIndicators: number
    lastError: string
    usedBy: number
    createdBy: string
    createdAt: number
    updatedAt: number
}

export interface PublishedRuleFeed {
    uuid: string
    name: string
    ref: string
    publishedAt: number
    usedBy: number
}

export interface OrgFeedsAnswer {
    feeds: OrgFeed[]
    publishedRuleFeeds: PublishedRuleFeed[]
}

export interface FeedBody {
    name: string
    description: string
    url: string
    format: FeedFormat
}

export interface FeedCheck {
    ok: boolean
    indicators: { ips: number, domains: number, urls: number, hashes: number }
    error: string
}

export interface Connector {
    uuid: string
    provider: string
    name: string
    baseUrl: string
    username: string
    hasSecret: boolean
    lastCheckAt: number
    lastStatus: FeedStatus
    lastError: string
    createdAt: number
}

export interface ConnectorBody {
    provider: string
    name: string
    baseUrl?: string
    username?: string

    /** Write-only. Left out of a PUT to keep the stored one. */
    secret?: string
}

export interface ConnectorStream {
    id: string
    name: string
    description: string
}

// ── references ──────────────────────────────────────────────────────────────

export const MAX_FEED_REFERENCES = 100

const SIGNED_FEED = /^https:\/\/vulnes\.is\/feeds\/[A-Za-z0-9-]+\/[A-Za-z0-9-]+$/
const CATALOG_REF = /^catalog:[A-Za-z0-9._-]+$/
const ORG_REF = /^org:[A-Za-z0-9-]+$/

export const catalogRef = (id: string): string => `catalog:${id}`
export const orgRef = (uuid: string): string => `org:${uuid}`

/** A signed Vulnesis rule feed URL, the only kind of feed whose rules may hold or block. */
export const isSignedFeedUrl = (s: string): boolean => SIGNED_FEED.test(s)

/** One of the three reference shapes the site accepts in config.feeds. */
export const isFeedReference = (s: string): boolean => isSignedFeedUrl(s) || CATALOG_REF.test(s) || ORG_REF.test(s)

/** The catalog entries a new profile starts with. */
export const defaultRefs = (catalog: readonly CatalogFeed[]): string[] =>
    catalog.filter(f => f.defaultOn && f.group !== 'unavailable').map(f => catalogRef(f.id))

/** Why a list of references would be refused, or '' when the site would take it. */
export const feedRefsError = (refs: readonly string[]): string => {
    if (refs.length > MAX_FEED_REFERENCES) return `At most ${MAX_FEED_REFERENCES} feeds. ${refs.length} are selected.`
    const bad = refs.find(r => !isFeedReference(r))

    return bad ? `Not a feed this profile can load: ${bad}` : ''
}

// ── formats ─────────────────────────────────────────────────────────────────

export const FEED_FORMATS: readonly FeedFormat[] = ['stix', 'iplist', 'netset', 'hosts', 'mixed', 'misp', 'rss']

export const FEED_FORMAT_LABELS: Record<FeedFormat, string> = {
    stix: 'STIX 2.1 bundle',
    iplist: 'IP list',
    netset: 'IP ranges (netset)',
    hosts: 'Hosts or domain list',
    mixed: 'Text with IPs and domains',
    misp: 'MISP event JSON',
    rss: 'RSS feed of IPs',
}

export const formatLabel = (format: string): string =>
    (FEED_FORMATS.includes(format as FeedFormat) ? FEED_FORMAT_LABELS[format as FeedFormat] : format || 'Unknown format')

/** What the picker's "Add a feed by URL" offers: a signed Vulnesis feed, or an org feed in one of the formats. */
export type AddFormat = 'signed' | FeedFormat

export const ADD_FORMATS: readonly AddFormat[] = ['signed', ...FEED_FORMATS]

export const addFormatLabel = (f: AddFormat): string => (f === 'signed' ? 'Vulnesis signed feed' : FEED_FORMAT_LABELS[f])

const isHttpsUrl = (s: string): boolean => {
    try {
        return new URL(s).protocol === 'https:'
    } catch {
        return false
    }
}

/** The check before adding a URL: a signed feed has its own shape, any other feed must be https. */
export const addUrlError = (url: string, format: AddFormat): string => {
    const u = url.trim()

    if (!u) return 'Enter the feed URL.'
    if (format === 'signed') {
        return isSignedFeedUrl(u) ? '' : 'A signed feed URL looks like https://vulnes.is/feeds/<org>/<feed>.'
    }

    return isHttpsUrl(u) ? '' : 'Feeds are fetched over https only.'
}

export interface FeedDraft {
    name: string
    description: string
    url: string
    format: FeedFormat
}

export type FeedDraftField = keyof FeedDraft

export const emptyFeedDraft = (): FeedDraft => ({ name: '', description: '', url: '', format: 'stix' })

export const feedDraft = (f: Pick<OrgFeed, 'name' | 'description' | 'url' | 'format'>): FeedDraft => ({
    name: f.name,
    description: f.description,
    url: f.url,
    format: FEED_FORMATS.includes(f.format as FeedFormat) ? f.format as FeedFormat : 'stix',
})

/** The org feed form's checks and body: a name, an https URL and a known format. */
export const feedBody = (d: FeedDraft): { body: FeedBody | null, errors: Partial<Record<FeedDraftField, string>> } => {
    const errors: Partial<Record<FeedDraftField, string>> = {}
    const name = d.name.trim()
    const url = d.url.trim()

    if (!name) errors.name = 'Give the feed a name.'
    else if (name.length > 120) errors.name = 'At most 120 characters.'
    if (!url) errors.url = 'Enter the feed URL.'
    else if (!isHttpsUrl(url)) errors.url = 'Feeds are fetched over https only.'
    if (!FEED_FORMATS.includes(d.format)) errors.format = 'Pick a format.'
    if (Object.keys(errors).length > 0) return { body: null, errors }

    return { errors, body: { name, description: d.description.trim(), url, format: d.format } }
}

/** A name for a feed added by URL alone: its host and last path part. */
export const feedNameFromUrl = (url: string): string => {
    try {
        const u = new URL(url.trim())
        const last = u.pathname.split('/').filter(Boolean).pop() ?? ''

        return last ? `${u.hostname}: ${last}` : u.hostname
    } catch {
        return url.trim()
    }
}

/** A check result in words: how much parsed, or why it failed. */
export const checkText = (c: FeedCheck): string => {
    if (!c.ok) return c.error ? `The check failed: ${c.error}` : 'The check failed.'
    const { ips, domains, urls, hashes } = c.indicators
    const total = ips + domains + urls + hashes

    if (total === 0) return 'The URL answered but no indicator parsed. Check the format.'
    const parts = [
        ips ? plural(ips, 'IP', 'IPs') : '',
        domains ? plural(domains, 'domain', 'domains') : '',
        urls ? plural(urls, 'URL', 'URLs') : '',
        hashes ? plural(hashes, 'hash', 'hashes') : '',
    ].filter(Boolean)

    return `Parsed ${plural(total, 'indicator', 'indicators')}: ${parts.join(', ')}.`
}

// ── words ───────────────────────────────────────────────────────────────────

const fmt = (n: number): string => n.toLocaleString('en-US')
const plural = (n: number, one: string, many: string): string => `${fmt(n)} ${n === 1 ? one : many}`

export type TrustBadge = 'signed' | 'vulnetix' | 'report' | 'unavailable' | 'unknown'

type PillTone = 'ok' | 'busy' | 'wait' | 'warn' | 'err' | 'muted'

export const TRUST_VIEW: Record<TrustBadge, { label: string, tone: PillTone }> = {
    signed: { label: 'Signed, can block', tone: 'ok' },
    vulnetix: { label: 'Vulnesis, report only', tone: 'muted' },
    report: { label: 'Report only', tone: 'muted' },
    unavailable: { label: 'Unavailable', tone: 'warn' },
    unknown: { label: 'Not listed', tone: 'warn' },
}

/** An org feed's last check in words: the line and the line under it. */
export const lastCheckView = (f: Pick<OrgFeed, 'lastStatus' | 'lastIndicators' | 'lastError' | 'lastCheckAt'>): { text: string, sub: string, tone: PillTone } => {
    if (f.lastStatus === 'ok') return { text: `Parsed ${plural(f.lastIndicators, 'indicator', 'indicators')}`, sub: '', tone: 'ok' }
    if (f.lastStatus === 'error') {
        return {
            text: f.lastError ? `Last check failed: ${f.lastError}` : 'Last check failed',
            sub: 'The site serves the last good copy, if it has one.',
            tone: 'err',
        }
    }

    return { text: 'Not checked yet', sub: 'Sensors load it after the first good fetch.', tone: 'muted' }
}

export const usedByText = (n: number): string => (n === 0 ? 'No profile' : plural(n, 'profile', 'profiles'))

// ── the picker ──────────────────────────────────────────────────────────────

export type PickerGroup = 'vulnetix' | 'org' | 'providers' | 'community' | 'unavailable' | 'other'
export type PickerScope = 'all' | 'vulnetix' | 'org' | 'providers' | 'community' | 'selected'

export const PICKER_SCOPES: readonly { value: PickerScope, label: string }[] = [
    { value: 'all', label: 'All' },
    { value: 'vulnetix', label: 'Vulnesis STIX' },
    { value: 'org', label: 'Your org' },
    { value: 'providers', label: 'Providers' },
    { value: 'community', label: 'Community' },
    { value: 'selected', label: 'Selected' },
]

export const PICKER_GROUPS: readonly { key: PickerGroup, title: string, blurb: string }[] = [
    {
        key: 'vulnetix',
        title: 'Vulnesis malware indicators (STIX 2.1)',
        blurb: 'Published by Vulnesis from malicious packages, per ecosystem. They are not signed yet, so they report only. On by default for a new profile.',
    },
    {
        key: 'org',
        title: 'Your org\'s feeds',
        blurb: 'Managed in the Feeds view. Virtual Patching feeds are signed and can block; feeds your org adds by URL report only.',
    },
    {
        key: 'providers',
        title: 'Connected providers',
        blurb: 'Paid and keyed intelligence connected on Integrations, Threat intelligence. Reported, never blocked.',
    },
    {
        key: 'community',
        title: 'Community blocklists',
        blurb: 'Public feeds the site fetches and parses for your sensors. Unsigned: reported, never blocked.',
    },
    {
        key: 'unavailable',
        title: 'Known but not usable today',
        blurb: 'Kept here so nobody adds them by URL and wonders why nothing loads.',
    },
    {
        key: 'other',
        title: 'Selected but no longer listed',
        blurb: 'This profile names these, but the site did not list them. Clear them before saving, or the site refuses the save.',
    },
]

export interface PickerRow {
    ref: string
    group: PickerGroup
    name: string
    kind: string
    url: string
    badge: TrustBadge
    disabled: boolean
    note: string

    /** Known indicator count, or null when the size is not a count (rules, not checked, unknown). */
    indicators: number | null
    size: string
    defaultOn: boolean
}

const catalogRow = (f: CatalogFeed): PickerRow => {
    const off = f.group === 'unavailable'

    return {
        ref: catalogRef(f.id),
        group: off ? 'unavailable' : f.group,
        name: f.name,
        kind: f.kind,
        url: f.url,
        badge: off ? 'unavailable' : f.group === 'vulnetix' ? 'vulnetix' : 'report',
        disabled: off,
        note: [f.unavailableReason, f.note].filter(Boolean).join(' '),
        indicators: f.approxIndicators > 0 ? f.approxIndicators : null,
        size: f.approxIndicators > 0 ? plural(f.approxIndicators, 'indicator', 'indicators') : 'Size not known yet',
        defaultOn: f.defaultOn && !off,
    }
}

const orgFeedRow = (f: OrgFeed, connectorNames: Readonly<Record<string, string>>): PickerRow => {
    const fromConnector = f.source === 'connector'
    const checked = f.lastStatus === 'ok'

    return {
        ref: f.ref || orgRef(f.uuid),
        group: fromConnector ? 'providers' : 'org',
        name: f.name,
        kind: formatLabel(f.format),
        url: fromConnector ? `${connectorNames[f.connectorUuid] ?? 'A retired connector'}, stream ${f.stream}` : f.url,
        badge: 'report',
        disabled: false,
        note: f.lastStatus === 'error' ? lastCheckView(f).text : '',
        indicators: checked ? f.lastIndicators : null,
        size: checked ? plural(f.lastIndicators, 'indicator', 'indicators') : f.lastStatus === 'error' ? 'Last check failed' : 'Not checked yet',
        defaultOn: false,
    }
}

const publishedRow = (f: PublishedRuleFeed): PickerRow => ({
    ref: f.ref,
    group: 'org',
    name: f.name || 'Virtual Patching feed',
    kind: 'Rules',
    url: f.ref,
    badge: 'signed',
    disabled: false,
    note: '',
    indicators: null,
    size: 'rules.json, signed',
    defaultOn: false,
})

/** A selected reference that nothing on the page lists, so it can still be seen and cleared. */
const strayRow = (ref: string): PickerRow => {
    const signed = isSignedFeedUrl(ref)

    return {
        ref,
        group: signed ? 'org' : 'other',
        name: signed ? 'Signed rule feed' : ref,
        kind: signed ? 'Rules' : '',
        url: signed ? ref : '',
        badge: signed ? 'signed' : 'unknown',
        disabled: false,
        note: signed ? 'Not one of your org\'s published feeds. The site accepts it only if Vulnesis publishes it for everyone.' : '',
        indicators: null,
        size: signed ? 'rules.json, signed' : '',
        defaultOn: false,
    }
}

export interface PickerSource {
    catalog: readonly CatalogFeed[]
    feeds: readonly OrgFeed[]
    published: readonly PublishedRuleFeed[]
    connectorNames?: Readonly<Record<string, string>>
}

/** Every row the picker can show, in group order, plus a row for each selected reference nothing lists. */
export const pickerRows = (src: PickerSource, selected: readonly string[]): PickerRow[] => {
    const rows: PickerRow[] = [
        ...src.catalog.map(catalogRow),
        ...src.published.map(publishedRow),
        ...src.feeds.map(f => orgFeedRow(f, src.connectorNames ?? {})),
    ]
    const known = new Set(rows.map(r => r.ref))
    const strays = [...new Set(selected)].filter(r => !known.has(r)).map(strayRow)
    const all = [...rows, ...strays]
    const order = PICKER_GROUPS.map(g => g.key)

    return all
        .map((r, i) => ({ r, i }))
        .sort((a, b) => order.indexOf(a.r.group) - order.indexOf(b.r.group) || a.i - b.i)
        .map(x => x.r)
}

const matchesQuery = (r: PickerRow, q: string): boolean =>
    `${r.name} ${r.url} ${r.kind} ${r.note} ${r.ref}`.toLowerCase().includes(q)

/** The rows the filter box and the scope chips leave on screen. */
export const filterRows = (rows: readonly PickerRow[], query: string, scope: PickerScope, selected: readonly string[]): PickerRow[] => {
    const q = query.trim().toLowerCase()
    const on = new Set(selected)

    return rows.filter(r => {
        if (scope === 'selected' && !on.has(r.ref)) return false
        if (scope !== 'all' && scope !== 'selected' && r.group !== scope) return false

        return !q || matchesQuery(r, q)
    })
}

export interface PickerGroupView {
    key: PickerGroup
    title: string
    blurb: string
    summary: string
    rows: PickerRow[]
    empty: boolean
}

/**
 * The groups to draw. A scope chip shows its own group only; All and Selected
 * show every group, except the "no longer listed" one, which appears only when
 * it holds something.
 */
export const groupRows = (all: readonly PickerRow[], shown: readonly PickerRow[], scope: PickerScope, selected: readonly string[]): PickerGroupView[] => {
    const on = new Set(selected)

    return PICKER_GROUPS
        .filter(g => (scope === 'all' || scope === 'selected' ? g.key !== 'other' || all.some(r => r.group === 'other') : g.key === scope))
        .map(g => {
            const mine = all.filter(r => r.group === g.key)
            const rows = shown.filter(r => r.group === g.key)
            const picked = mine.filter(r => !r.disabled && on.has(r.ref)).length

            return {
                ...g,
                summary: g.key === 'unavailable' ? plural(mine.length, 'feed', 'feeds') : `${fmt(picked)} of ${fmt(mine.length)} selected`,
                rows,
                empty: rows.length === 0,
            }
        })
}

export interface SelectionSummary {
    selected: number
    total: number
    indicators: number

    /** Selected feeds whose size is not a count. */
    unsized: number
    overLimit: boolean
}

export const selectionSummary = (rows: readonly PickerRow[], selected: readonly string[]): SelectionSummary => {
    const on = new Set(selected)
    const usable = rows.filter(r => !r.disabled)
    const picked = usable.filter(r => on.has(r.ref))

    return {
        selected: picked.length,
        total: usable.length,
        indicators: picked.reduce((sum, r) => sum + (r.indicators ?? 0), 0),
        unsized: picked.filter(r => r.indicators === null).length,
        overLimit: on.size > MAX_FEED_REFERENCES,
    }
}

/** "10,215 indicators plus 2 feeds of unknown size". */
export const indicatorText = (s: SelectionSummary): string => {
    const base = plural(s.indicators, 'indicator', 'indicators')

    return s.unsized ? `${base} plus ${plural(s.unsized, 'feed', 'feeds')} of unknown size` : base
}

const ordered = (refs: Iterable<string>): string[] => [...new Set(refs)]

/** One row on or off. A disabled row never turns on, but a selected one can always be cleared. */
export const toggleRef = (selected: readonly string[], row: Pick<PickerRow, 'ref' | 'disabled'>, on: boolean): string[] => {
    if (!on) return selected.filter(r => r !== row.ref)
    if (row.disabled || selected.includes(row.ref)) return [...selected]

    return [...selected, row.ref]
}

/** Select every usable row on screen. */
export const selectShown = (selected: readonly string[], shown: readonly PickerRow[]): string[] =>
    ordered([...selected, ...shown.filter(r => !r.disabled).map(r => r.ref)])

/** Clear every row on screen. */
export const clearShown = (selected: readonly string[], shown: readonly PickerRow[]): string[] => {
    const drop = new Set(shown.map(r => r.ref))

    return selected.filter(r => !drop.has(r))
}

/** Back to the catalog defaults; org and provider feeds are off by default. */
export const resetToDefaults = (rows: readonly PickerRow[]): string[] => rows.filter(r => r.defaultOn).map(r => r.ref)

/** On a narrow screen a group shows its first few rows until asked for the rest; a filter shows everything it found. */
export const PHONE_ROWS = 3

export const visibleInGroup = (rows: readonly PickerRow[], collapsed: boolean): { rows: PickerRow[], hidden: number } =>
    (collapsed && rows.length > PHONE_ROWS
        ? { rows: rows.slice(0, PHONE_ROWS), hidden: rows.length - PHONE_ROWS }
        : { rows: [...rows], hidden: 0 })

// ── threat intelligence providers ───────────────────────────────────────────

export type ConnectorAuth = 'bearer' | 'basic-or-bearer' | 'header-key'
export type BaseUrlRule = 'none' | 'required' | 'optional'
export type StreamRule = 'list' | 'enter' | 'list-and-enter'

export interface ThreatIntelProvider {

    /** The contract's provider value, also the card slug. */
    slug: string
    name: string
    logoSlug: string

    /** False for providers whose export is not confirmed: a coming soon card. */
    live: boolean
    what: string
    delivery: string
    auth: string
    covers: string
    secretLabel: string
    authKind: ConnectorAuth
    baseUrl: BaseUrlRule
    baseUrlHint: string
    streams: StreamRule

    /** What a stream id is called where the person types one. */
    streamLabel: string
    streamHint: string

    /** For a provider that is not live: what to use meanwhile. */
    meanwhile: string
}

const taxiiLike = {
    authKind: 'bearer' as ConnectorAuth,
    baseUrl: 'required' as BaseUrlRule,
    streams: 'list' as StreamRule,
    streamLabel: 'Collection',
    streamHint: '',
    meanwhile: '',
}

export const THREAT_INTEL_PROVIDERS: readonly ThreatIntelProvider[] = [
    {
        slug: 'feedly',
        name: 'Feedly Threat Intelligence',
        logoSlug: 'feedly',
        live: true,
        what: 'Indicators Feedly Leo extracted from the Folders, Web Alerts and Boards you choose, with their context.',
        delivery: 'STIX 2.1 bundle from the enterprise IoC API, per stream',
        auth: 'Enterprise API token (Bearer)',
        covers: 'IPs, domains, URLs, file hashes',
        secretLabel: 'Enterprise API token',
        authKind: 'bearer',
        baseUrl: 'none',
        baseUrlHint: '',
        streams: 'enter',
        streamLabel: 'Stream id',
        streamHint: 'The enterprise/... stream id of a Folder, Web Alert or Board, from its URL in Feedly',
        meanwhile: '',
    },
    {
        slug: 'abusech',
        name: 'abuse.ch',
        logoSlug: 'abusech',
        live: true,
        what: 'URLhaus, ThreatFox and MalwareBazaar, which stopped serving anonymous downloads.',
        delivery: 'abuse.ch APIs',
        auth: 'Free Auth-Key from the abuse.ch portal',
        covers: 'Malware URLs, C2 IPs and domains, file hashes',
        secretLabel: 'Auth-Key',
        authKind: 'header-key',
        baseUrl: 'none',
        baseUrlHint: '',
        streams: 'list',
        streamLabel: 'Stream',
        streamHint: '',
        meanwhile: '',
    },
    {
        ...taxiiLike,
        slug: 'taxii',
        name: 'TAXII 2.1 server',
        logoSlug: 'taxii',
        live: true,
        what: 'Any TAXII 2.1 server. You pick the collections to load after connecting.',
        delivery: 'TAXII 2.1, paginated',
        auth: 'Bearer token, or Basic user and key',
        covers: 'CrowdSec CTI, Pulsedive, OpenCTI, Trend Vision One and other TAXII servers',
        secretLabel: 'Token or password',
        authKind: 'basic-or-bearer',
        baseUrlHint: 'The discovery URL, such as https://taxii.example.org/taxii2/',
    },
    {
        ...taxiiLike,
        slug: 'crowdsec',
        name: 'CrowdSec CTI',
        logoSlug: 'crowdsec',
        live: true,
        what: 'CrowdSec premium blocklists and smoke data, beyond the free intelligence feed.',
        delivery: 'TAXII 2.1',
        auth: 'CTI API key',
        covers: 'Attacking IPs',
        secretLabel: 'CTI API key',
        baseUrlHint: 'The TAXII URL from your CrowdSec console',
    },
    {
        ...taxiiLike,
        slug: 'pulsedive',
        name: 'Pulsedive',
        logoSlug: 'pulsedive',
        live: true,
        what: 'Pulsedive feeds by threat and risk. A free account gets a test collection.',
        delivery: 'TAXII 2.1',
        auth: 'Basic: taxii2 and your API key',
        covers: 'IPs, domains, URLs',
        secretLabel: 'API key',
        baseUrl: 'optional',
        baseUrlHint: 'Leave empty for Pulsedive\'s own TAXII server',
    },
    {
        ...taxiiLike,
        slug: 'opencti',
        name: 'OpenCTI',
        logoSlug: 'opencti',
        live: true,
        what: 'Your own OpenCTI platform: share its TAXII collections with your sensors.',
        delivery: 'TAXII 2.1 at /taxii2/root',
        auth: 'User API token (Bearer)',
        covers: 'Whatever your collections hold',
        secretLabel: 'User API token',
        baseUrlHint: 'Your platform\'s URL, such as https://opencti.example.org/taxii2/root',
    },
    {
        slug: 'misp',
        name: 'MISP',
        logoSlug: 'misp',
        live: true,
        what: 'Your MISP instance: the events and tags you filter on.',
        delivery: 'restSearch with returnFormat stix2',
        auth: 'MISP auth key',
        covers: 'IPs, domains, URLs, hashes',
        secretLabel: 'Auth key',
        authKind: 'header-key',
        baseUrl: 'required',
        baseUrlHint: 'Your MISP instance, such as https://misp.example.org',
        streams: 'list-and-enter',
        streamLabel: 'Tag',
        streamHint: 'Load only events with this tag, such as tlp:white',
        meanwhile: '',
    },
    {
        slug: 'otx',
        name: 'AlienVault OTX',
        logoSlug: 'alienvault',
        live: true,
        what: 'Indicators from the OTX pulses you subscribe to.',
        delivery: 'OTX API, subscribed pulses',
        auth: 'OTX API key',
        covers: 'IPs, domains, URLs, hashes',
        secretLabel: 'OTX API key',
        authKind: 'header-key',
        baseUrl: 'none',
        baseUrlHint: '',
        streams: 'list',
        streamLabel: 'Stream',
        streamHint: '',
        meanwhile: '',
    },
    {
        ...taxiiLike,
        slug: 'trend',
        name: 'Trend Vision One',
        logoSlug: 'trend-micro',
        live: true,
        what: 'Trend threat intelligence feed for Vision One customers.',
        delivery: 'TAXII 2.1, regional URL',
        auth: 'Vision One API token (Bearer)',
        covers: 'IPs, domains, URLs, hashes',
        secretLabel: 'API token',
        baseUrlHint: 'The TAXII URL for your Vision One region',
    },
    {
        ...taxiiLike,
        slug: 'recorded-future',
        name: 'Recorded Future',
        logoSlug: 'recorded-future',
        live: false,
        what: 'Risk lists and intelligence. Listed once its export format is confirmed from Recorded Future documentation.',
        delivery: 'Not confirmed',
        auth: 'Not confirmed',
        covers: 'Not confirmed',
        secretLabel: '',
        baseUrlHint: '',
        meanwhile: 'Use TAXII 2.1 if your contract includes it.',
    },
    {
        ...taxiiLike,
        slug: 'mandiant',
        name: 'Mandiant (Google Threat Intelligence)',
        logoSlug: 'mandiant',
        live: false,
        what: 'Listed once its export format is confirmed from Google Threat Intelligence documentation.',
        delivery: 'Not confirmed',
        auth: 'Not confirmed',
        covers: 'Not confirmed',
        secretLabel: '',
        baseUrlHint: '',
        meanwhile: 'Use TAXII 2.1 if your contract includes it.',
    },
    {
        ...taxiiLike,
        slug: 'greynoise',
        name: 'GreyNoise',
        logoSlug: 'greynoise',
        live: false,
        what: 'Listed once its indicator export is confirmed from GreyNoise documentation.',
        delivery: 'Not confirmed',
        auth: 'Not confirmed',
        covers: 'Not confirmed',
        secretLabel: '',
        baseUrlHint: '',
        meanwhile: 'Not yet.',
    },
]

export const threatIntelProvider = (slug: string): ThreatIntelProvider | undefined => THREAT_INTEL_PROVIDERS.find(p => p.slug === slug)

export interface ConnectorDraft {
    name: string
    baseUrl: string
    username: string
    secret: string
}

export type ConnectorField = keyof ConnectorDraft

/**
 * The connector form's checks and body. A new connector needs its secret; an
 * edit with an empty secret keeps the stored one, so the body leaves it out.
 */
export const connectorBody = (p: ThreatIntelProvider, d: ConnectorDraft, editing: boolean): { body: ConnectorBody | null, errors: Partial<Record<ConnectorField, string>> } => {
    const errors: Partial<Record<ConnectorField, string>> = {}
    const baseUrl = d.baseUrl.trim()
    const secret = d.secret.trim()
    const username = d.username.trim()

    if (p.baseUrl === 'required' && !baseUrl) errors.baseUrl = 'This provider needs its URL.'
    else if (baseUrl && !isHttpsUrl(baseUrl)) errors.baseUrl = 'An https:// URL.'
    if (!editing && !secret) errors.secret = `Paste the ${p.secretLabel || 'key'}.`
    if (Object.keys(errors).length > 0) return { body: null, errors }

    return {
        errors,
        body: {
            provider: p.slug,
            name: d.name.trim() || p.name,
            ...(p.baseUrl !== 'none' && baseUrl ? { baseUrl } : {}),
            ...(p.authKind === 'basic-or-bearer' && username ? { username } : {}),
            ...(secret ? { secret } : {}),
        },
    }
}

/** A connector's state in words and a tone. */
export const connectorStatus = (c: Pick<Connector, 'lastStatus' | 'lastError'>): { label: string, tone: PillTone, means: string } => {
    if (c.lastStatus === 'ok') return { label: 'Working', tone: 'ok', means: 'The last fetch through it succeeded.' }
    if (c.lastStatus === 'error') return { label: 'Failing', tone: 'err', means: c.lastError ? `The last fetch failed: ${c.lastError}` : 'The last fetch failed.' }

    return { label: 'Not used yet', tone: 'muted', means: 'Nothing has been fetched through it yet.' }
}

/** The org feed already made from a stream, so the drawer says "Added" instead of offering it twice. */
export const feedForStream = (feeds: readonly OrgFeed[], connectorUuid: string, stream: string): OrgFeed | undefined =>
    feeds.find(f => f.source === 'connector' && f.connectorUuid === connectorUuid && f.stream === stream)

// ── parsing ─────────────────────────────────────────────────────────────────

const str = (v: Json | undefined): string => (typeof v === 'string' ? v : '')
const num = (v: Json | undefined): number => (typeof v === 'number' && Number.isFinite(v) ? v : 0)
const obj = (v: Json | undefined): Record<string, Json> =>
    (v !== null && v !== undefined && typeof v === 'object' && !Array.isArray(v) ? v : {})
const list = (v: Json | undefined): Json[] => (Array.isArray(v) ? v : [])

const CATALOG_GROUPS: readonly CatalogGroup[] = ['vulnetix', 'community', 'unavailable']
const STATUSES: readonly FeedStatus[] = ['never', 'ok', 'error']

const oneOf = <T extends string>(v: Json | undefined, options: readonly T[], fallback: T): T =>
    (options.includes(str(v) as T) ? str(v) as T : fallback)

export const parseCatalogFeed = (raw: Json | undefined): CatalogFeed | null => {
    const f = obj(raw)
    const id = str(f.id)

    if (!id) return null

    return {
        id,

        // A group this page does not know is drawn as unavailable, never as something that loads.
        group: oneOf(f.group, CATALOG_GROUPS, 'unavailable'),
        name: str(f.name) || id,
        kind: str(f.kind),
        url: str(f.url),
        format: str(f.format),
        defaultOn: f.defaultOn === true,
        approxIndicators: num(f.approxIndicators),
        note: str(f.note),
        unavailableReason: str(f.unavailableReason),
    }
}

export const parseCatalog = (body: Json | null | undefined): CatalogFeed[] =>
    list(obj(body ?? null).feeds).map(parseCatalogFeed).filter((f): f is CatalogFeed => f !== null)

export const parseOrgFeed = (raw: Json | undefined): OrgFeed | null => {
    const f = obj(raw)
    const uuid = str(f.uuid)

    if (!uuid) return null

    return {
        uuid,
        ref: str(f.ref) || orgRef(uuid),
        name: str(f.name),
        description: str(f.description),
        url: str(f.url),
        format: str(f.format),
        source: str(f.source) === 'connector' ? 'connector' : 'url',
        connectorUuid: str(f.connectorUuid),
        stream: str(f.stream),
        lastCheckAt: num(f.lastCheckAt),
        lastStatus: oneOf(f.lastStatus, STATUSES, 'never'),
        lastIndicators: num(f.lastIndicators),
        lastError: str(f.lastError),
        usedBy: num(f.usedBy),
        createdBy: str(f.createdBy),
        createdAt: num(f.createdAt),
        updatedAt: num(f.updatedAt),
    }
}

export const parsePublishedRuleFeed = (raw: Json | undefined): PublishedRuleFeed | null => {
    const f = obj(raw)
    const ref = str(f.ref)

    if (!isSignedFeedUrl(ref)) return null

    return { uuid: str(f.uuid), name: str(f.name), ref, publishedAt: num(f.publishedAt), usedBy: num(f.usedBy) }
}

export const parseOrgFeeds = (body: Json | null | undefined): OrgFeedsAnswer => {
    const b = obj(body ?? null)

    return {
        feeds: list(b.feeds).map(parseOrgFeed).filter((f): f is OrgFeed => f !== null),
        publishedRuleFeeds: list(b.publishedRuleFeeds).map(parsePublishedRuleFeed).filter((f): f is PublishedRuleFeed => f !== null),
    }
}

export const parseFeedCheck = (body: Json | null | undefined): FeedCheck => {
    const b = obj(body ?? null)
    const i = obj(b.indicators)

    return {
        ok: b.ok === true,
        indicators: { ips: num(i.ips), domains: num(i.domains), urls: num(i.urls), hashes: num(i.hashes) },
        error: str(b.error),
    }
}

export const parseConnector = (raw: Json | undefined): Connector | null => {
    const c = obj(raw)
    const uuid = str(c.uuid)

    if (!uuid) return null

    return {
        uuid,
        provider: str(c.provider),
        name: str(c.name),
        baseUrl: str(c.baseUrl),
        username: str(c.username),
        hasSecret: c.hasSecret === true,
        lastCheckAt: num(c.lastCheckAt),
        lastStatus: oneOf(c.lastStatus, STATUSES, 'never'),
        lastError: str(c.lastError),
        createdAt: num(c.createdAt),
    }
}

export const parseConnectors = (body: Json | null | undefined): Connector[] =>
    list(obj(body ?? null).connectors).map(parseConnector).filter((c): c is Connector => c !== null)

export const parseStreams = (body: Json | null | undefined): ConnectorStream[] =>
    list(obj(body ?? null).streams)
        .map(obj)
        .map(s => ({ id: str(s.id), name: str(s.name), description: str(s.description) }))
        .filter(s => s.id !== '')
