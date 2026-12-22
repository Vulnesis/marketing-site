// The KEV Watch and Bug Bounty pages, split by product (.repo/product-navigation.md).
// One page component per family renders every view; the route decides which of
// its views are on the page. The public catalogues are Community, an
// organisation's own exposure is Resolve, and the bug bounty correlation with
// the organisation's findings is Guardian. Old links that name a view by hash
// (/resolve/kev#overlap) are sent to the page that now holds it. Pure, with a test.

export type KevTab = 'overlap' | 'catalog' | 'trend'
export type BountyTab = 'overlap' | 'programs' | 'platforms' | 'cwe'

export interface IntelPage<V extends string> {
    path: string
    views: V[]

    /** The product the page belongs to, shown as its eyebrow. */
    eyebrow: 'Community' | 'Resolve' | 'Guardian'
    title: string
    subtitle: string
}

export const KEV_PAGES: IntelPage<KevTab>[] = [
    {
        path: '/resolve/kev',
        views: ['catalog', 'trend'],
        eyebrow: 'Community',
        title: 'KEV Watch',
        subtitle: 'The known exploited vulnerability catalogues, what was added and when, and which sources list each CVE.',
    },
    {
        path: '/resolve/kev-exposure',
        views: ['overlap'],
        eyebrow: 'Resolve',
        title: 'KEV Exposure',
        subtitle: 'The known exploited vulnerabilities your scanners have found, with the due date each catalogue sets.',
    },
]

export const BOUNTY_PAGES: IntelPage<BountyTab>[] = [
    {
        path: '/resolve/bug-bounty',
        views: ['programs'],
        eyebrow: 'Community',
        title: 'Bug Bounty: researchers and teams',
        subtitle: 'Who reports what across the public bug bounty record, and how much each programme pays.',
    },
    {
        path: '/resolve/bug-bounty-platforms',
        views: ['platforms'],
        eyebrow: 'Community',
        title: 'Bug Bounty: platforms and trends',
        subtitle: 'HackerOne, Bugcrowd, Intigriti and the rest, and how submissions move over time.',
    },
    {
        path: '/resolve/bug-bounty-weaknesses',
        views: ['cwe'],
        eyebrow: 'Community',
        title: 'Bug Bounty: weakness map',
        subtitle: 'Which weakness classes earn bounties, and how often.',
    },
    {
        path: '/resolve/bug-bounty-correlations',
        views: ['overlap'],
        eyebrow: 'Guardian',
        title: 'Bug Bounty correlations',
        subtitle: 'Bug bounty reports that name a CVE in your findings.',
    },
]

/** Views that read the organisation's own data and need a signed-in visitor. */
const SIGNED_IN_VIEWS = new Set<string>(['overlap'])

/** The page for `path`, or the family's first page for an unknown path. */
export const intelPageFor = <V extends string>(pages: IntelPage<V>[], path: string): IntelPage<V> =>
    pages.find(p => p.path === path) ?? pages[0]!

/** The views a visitor sees on a page: the signed-in ones only when signed in. */
export const visibleViews = <V extends string>(page: IntelPage<V>, signedIn: boolean): V[] =>
    page.views.filter(v => signedIn || !SIGNED_IN_VIEWS.has(v))

/** The page that holds `view`, for a hash that names a view this page does not show. */
export const pageForView = <V extends string>(pages: IntelPage<V>[], view: string): IntelPage<V> | null =>
    pages.find(p => (p.views as string[]).includes(view)) ?? null

interface IntelLocation {
    path: string
    hash: string
    query: Record<string, unknown>
}

/**
 * Where an old link to a KEV Watch or Bug Bounty view by hash now goes: the
 * page that holds the view, with the query and hash kept. Null when the link
 * is already on the right page, or names no view. Run as a router guard
 * (src/router/index.ts), before the page's own tabs read the hash.
 */
export const intelRedirectTarget = (to: IntelLocation): IntelLocation | null => {
    const view = to.hash.slice(1)

    for (const pages of [KEV_PAGES, BOUNTY_PAGES] as IntelPage<string>[][]) {
        if (!pages.some(p => p.path === to.path)) continue
        const owner = pageForView(pages, view)

        return owner && owner.path !== to.path ? { path: owner.path, query: to.query, hash: to.hash } : null
    }

    return null
}

/** The router guard for intelRedirectTarget. */
export const installIntelRedirect = (router: { beforeEach: (g: (to: IntelLocation) => IntelLocation | true) => void }): void => {
    router.beforeEach(to => intelRedirectTarget(to) ?? true)
}
