// Route prefetch (.repo/asset-delivery.md): every route is a lazy chunk, so the
// first click on a link waits for its JS and CSS. When the pointer rests on a
// same-origin link (or it takes focus, or a finger lands on it), this asks the
// route's component loaders for their chunks, so the click that usually follows
// finds them in the module cache. It never runs on idle: a prefetch nobody asked
// for is bandwidth the visitor did not choose to spend.
//
// Skipped when the visitor has asked to save data or is on a 2G-class link.
//
// A prefetch that fails is dropped. After a release an old tab's prefetch asks
// for a chunk the deploy no longer has, and Vite reports that as
// vite:preloadError; stale-chunk-reload.ts asks isPrefetching() and leaves the
// reload to the click itself, so hovering never reloads the page under a reader.

import type { Router } from 'vue-router'

type Loader = () => Promise<unknown>

export const HOVER_DELAY_MS = 65

let inFlight = 0

export const isPrefetching = (): boolean => inFlight > 0

interface NetworkInformationLike { saveData?: boolean; effectiveType?: string }

export const prefetchAllowed = (connection: NetworkInformationLike | undefined): boolean =>
    !connection?.saveData && !/(^|-)2g$/.test(connection?.effectiveType ?? '')

// The same-origin path an anchor leads to, or null for anything not an in-app
// page: other origins, downloads, new-tab links' fragments on this page.
export const linkTarget = (a: HTMLAnchorElement, origin: string, currentPath: string): string | null => {
    if (a.hasAttribute('download')) return null
    let url: URL
    try {
        url = new URL(a.href, origin)
    }
    catch {
        return null
    }
    if (url.origin !== origin) return null
    if (url.pathname.startsWith('/api/') || url.pathname.startsWith('/assets/')) return null
    if (url.pathname === currentPath) return null

    return `${url.pathname}${url.search}`
}

// The lazy loaders of the records a path matches, not yet resolved by the router.
export const loadersFor = (router: Router, path: string): Loader[] => {
    const resolved = router.resolve(path)
    const out: Loader[] = []
    for (const record of resolved.matched) {
        for (const c of Object.values(record.components ?? {})) {
            if (typeof c === 'function' && !('__vccOpts' in c) && !('setup' in c) && !('render' in c)) out.push(c as Loader)
        }
    }

    return out
}

export const createPrefetcher = (router: Router) => {
    const done = new Set<string>()

    return async (path: string): Promise<void> => {
        if (done.has(path)) return
        done.add(path)
        const loaders = loadersFor(router, path)
        if (!loaders.length) return
        inFlight++
        try {
            await Promise.allSettled(loaders.map(load => load()))
        }
        finally {
            inFlight--
        }
    }
}

export const setupRoutePrefetch = (router: Router, win: Window = window): void => {
    const connection = (win.navigator as Navigator & { connection?: NetworkInformationLike }).connection
    if (!prefetchAllowed(connection)) return
    const prefetch = createPrefetcher(router)
    const targetOf = (e: Event): string | null => {
        const a = (e.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null

        return a ? linkTarget(a, win.location.origin, win.location.pathname) : null
    }
    let timer: ReturnType<typeof setTimeout> | undefined
    win.document.addEventListener('pointerover', (e: Event): void => {
        const path = targetOf(e)
        clearTimeout(timer)
        if (path) timer = setTimeout(() => { void prefetch(path) }, HOVER_DELAY_MS)
    }, { passive: true })
    win.document.addEventListener('pointerout', (): void => clearTimeout(timer), { passive: true })
    for (const type of ['focusin', 'touchstart'] as const) {
        win.document.addEventListener(type, (e: Event): void => {
            const path = targetOf(e)
            if (path) void prefetch(path)
        }, { passive: true })
    }
}
