// The single-page app had one router that any module could import. This site's
// router is made per page (site/app/router.ts), and the one caller left here
// (the VDB console's "open as JSON") only ever goes to the Lookup page, which
// is not part of this site. So this stands in for the old module and leaves.
import { urlFor } from '@/url-map'

type Query = Record<string, string | null | undefined | (string | null)[]>

const href = (to: string | { path: string; query?: Query }): string => {
    if (typeof to === 'string') return urlFor(to)

    const qs = new URLSearchParams()
    for (const [k, v] of Object.entries(to.query ?? {})) {
        for (const one of Array.isArray(v) ? v : [v]) if (one != null) qs.append(k, one)
    }

    const s = qs.toString()

    return urlFor(s ? `${to.path}?${s}` : to.path)
}

const leave = async (to: string | { path: string; query?: Query }): Promise<void> => {
    window.location.assign(href(to))
}

export default {
    currentRoute: {
        get value() {
            return { path: window.location.pathname, query: Object.fromEntries(new URLSearchParams(window.location.search)) as Query }
        },
    },
    push: leave,
    replace: leave,
}
