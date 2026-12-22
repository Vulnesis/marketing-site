import type { Router } from 'vue-router'
import { isPrefetching } from '@/plugins/route-prefetch'

// After a release, open tabs still run the old bundle and ask for chunk hashes the new
// deploy no longer has. The failed import is the signal that a release happened, so the
// fix is one full page load to where the user was going. See .repo/stale-chunk-reload.md.

const RELOAD_KEY = `vx-chunk-reload`
const RELOAD_GUARD_MS = 10_000

const CHUNK_ERROR_PATTERNS: RegExp[] = [
    /Failed to fetch dynamically imported module/i, // Chromium
    /error loading dynamically imported module/i, // Firefox
    /Importing a module script failed/i, // Safari
    /is not a valid JavaScript MIME type/i,
    /Unable to preload CSS/i, // Vite, when preventDefault was not called on vite:preloadError
]

export const isChunkLoadError = (err: Error): boolean =>
    CHUNK_ERROR_PATTERNS.some(pattern => pattern.test(err?.message ?? ``))

const readLastReload = (): number => {
    try {
        return Number(sessionStorage.getItem(RELOAD_KEY)) || 0
    }
    catch {
        return 0
    }
}

const writeLastReload = (at: number): void => {
    try {
        sessionStorage.setItem(RELOAD_KEY, String(at))
    }
    catch {
        // Storage blocked: the reload still happens, only the loop guard is lost.
    }
}

// Reloads at most once per guard window, so a real outage does not loop the page.
export const reloadOnce = (
    targetPath: string,
    navigate: (path: string) => void = (path: string): void => window.location.assign(path),
): boolean => {
    const now = Date.now()
    if (now - readLastReload() < RELOAD_GUARD_MS) {
        return false
    }
    writeLastReload(now)
    navigate(targetPath)

    return true
}

const currentPath = (): string =>
    `${window.location.pathname}${window.location.search}${window.location.hash}`

export const setupStaleChunkReload = (router: Router): void => {
    // A route's CSS preload fails before its JS import does, and Vite reports it through
    // vite:preloadError, which has no route. Remember where a navigation is heading so
    // that reload lands on the clicked route, not the page being left.
    let pendingTarget: string | null = null
    router.beforeEach((to): void => {
        pendingTarget = to.fullPath
    })
    router.afterEach((): void => {
        pendingTarget = null
    })

    router.onError((err: Error, to): void => {
        pendingTarget = null
        if (!isChunkLoadError(err)) {
            return
        }
        if (import.meta.env.DEV) console.warn(`[stale-chunk-reload] route chunk failed, reloading to ${to.fullPath}`, err)
        reloadOnce(to.fullPath)
    })

    window.addEventListener(`vite:preloadError`, (event: Event): void => {
        // A hover prefetch (route-prefetch.ts) for a chunk an old tab's bundle names
        // but the deploy no longer has: do not reload under the reader. The click
        // that follows navigates, fails the same way, and reloads to its route.
        if (pendingTarget === null && isPrefetching()) {
            event.preventDefault()

            return
        }
        if (import.meta.env.DEV) console.warn(`[stale-chunk-reload] vite preload failed, reloading`, event)
        if (reloadOnce(pendingTarget ?? currentPath())) {
            event.preventDefault()
        }
    })
}
