// The site's router. Pages of this site are routes; every other path belongs to
// a product console or to the Worker on www.vulnes.is, so a link to one is
// written as its full address (src/url-map) and following it leaves the site.
import type { Router, RouterHistory } from 'vue-router'
import { createMemoryHistory, createRouter, createWebHistory } from 'vue-router'
import { hashScrollTarget } from '@/router/scroll'
import { setPageAddress } from '@/shared/ga4-client'
import { urlFor } from '@/url-map'
import { pages } from './routes'

const NOT_FOUND = 'not-found'

/**
 * Pages with a form for contact details. They carry no analytics tag, and a tag
 * stays in memory across a route change, so moving between one of these and any
 * other page is a full page load. The head script (site/layouts/shell.html) has
 * the same list.
 */
export const CONTACT_PAGES = ['/', '/pricing', '/request-a-demo', '/unsubscribe-newsletter']

const trim = (path: string): string => (path.length > 1 ? path.replace(/\/+$/, '') : path)
const pathOf = (ref: string): string => trim(ref.split(/[?#]/)[0] || '/')

// A path this site draws: a static page, or a dated archive page (`:name(\d…)`).
const STATIC = new Set(Object.keys(pages).filter(p => !p.includes(':')))
const DYNAMIC = Object.keys(pages).filter(p => p.includes(':')).map(p => new RegExp(`^${p.replace(/:\w+\(([^)]*)\)/g, '($1)')}$`))

export const isSitePath = (ref: string): boolean => {
    const path = pathOf(ref)

    return STATIC.has(path) || DYNAMIC.some(re => re.test(path))
}

/** Paths that have a prerendered page of their own. */
export const staticPaths = (): string[] => [...STATIC]

/** Links to another host are written whole, so the page's HTML carries the real address. */
const withFullLinks = (history: RouterHistory): RouterHistory => {
    const createHref = history.createHref.bind(history)

    return Object.assign(history, {
        createHref: (location: string) => (isSitePath(location) ? createHref(location) : urlFor(location)),
    })
}

export interface SiteRouterOptions {
    /** The path being prerendered. Unset in a browser, which reads the address bar. */
    path?: string
    leave?: (url: string) => void
}

export const createSiteRouter = ({ path, leave }: SiteRouterOptions = {}): Router => {
    const router = createRouter({
        history: withFullLinks(path === undefined ? createWebHistory() : createMemoryHistory()),
        routes: [
            ...Object.entries(pages).map(([p, component]) => ({ path: p, component })),
            { path: '/:pathMatch(.*)*', name: NOT_FOUND, component: () => import('@/pages/[...all].vue') },
        ],
        scrollBehavior(to, from, savedPosition) {
            // Same-path navigation (a query change) keeps its scroll position.
            if (to.path === from.path) return false

            return savedPosition ?? hashScrollTarget(to.hash)
        },
    })

    // A page this site does not draw is on another host: go there. The first
    // navigation is left alone so an unknown address shows this site's 404.
    router.beforeEach((to, from) => {
        if (from.matched.length === 0) return true

        const contact = (path: string): boolean => CONTACT_PAGES.includes(trim(path).toLowerCase())
        const stays = to.name !== NOT_FOUND

        if (stays && contact(to.path) === contact(from.path)) return true

        const go = leave ?? ((url: string) => window.location.assign(url))

        go(stays ? to.fullPath : urlFor(to.fullPath))

        return false
    })

    if (path === undefined) router.afterEach(setPageAddress)

    return router
}
