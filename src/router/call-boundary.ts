/**
 * /call is a document of its own (Strix Call, .repo/pix-call.md).
 *
 * A page's Content-Security-Policy and Permissions-Policy come from the response
 * that loaded the document, not from the route a single-page app shows. /call
 * needs headers the rest of the site must not have: `blob:` scripts for the
 * voice client's audio worklet, and the microphone (the rest of the site
 * denies it, `public/_headers`). So a client-side move into /call would run it
 * under the console's headers (worklet blocked, microphone denied), and a
 * client-side move out would leave the console running under /call's looser ones.
 *
 * This guard turns either crossing into a full page load, whatever started it:
 * the header icon, the redirect after signing in, a link. The first navigation
 * of a page load is left alone (the document just loaded is the right one).
 *
 * It is not the stale-chunk reload (src/plugins/stale-chunk-reload.ts), which
 * does one reload after a release and stays the only handler of that case.
 */
import { START_LOCATION, type RouteLocationNormalized, type Router } from 'vue-router'

export const CALL_PATH = `/call`

/** True when moving from one route to the other crosses the /call document boundary. */
export const crossesCallBoundary = (from: Pick<RouteLocationNormalized, `path`>, to: Pick<RouteLocationNormalized, `path`>, initial: boolean): boolean =>
    !initial && (to.path === CALL_PATH) !== (from.path === CALL_PATH)

export const installCallBoundary = (router: Router, load: (href: string) => void = href => window.location.assign(href)): void => {
    router.beforeEach((to, from) => {
        if (!crossesCallBoundary(from, to, from === START_LOCATION)) return true
        load(router.resolve(to).href)

        return false
    })
}
