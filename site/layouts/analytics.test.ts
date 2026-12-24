// What a page view may carry: the page's path, and the host of the page before.
import { existsSync, readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { CONTACT_PAGES, createSiteRouter } from '../app/router'
import { pages } from '../app/routes'
import { useGA4 } from '@/shared/ga4-client'
import { bodyTail, headFor } from './head'

// What a built page gets, not the template it comes from.
const html = bodyTail()
const script = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]!).find(s => s.includes('gtag'))!
const w = window as any
const OFF = 'ga-disable-G-NWBJE5RS0Q'

const visit = (address: string, referrer = ''): any[][] => {
    history.replaceState(null, '', address)
    vi.spyOn(document, 'referrer', 'get').mockReturnValue(referrer)
    vi.spyOn(document.head, 'appendChild').mockImplementation(n => n)
    // eslint-disable-next-line no-new-func
    new Function('gtag', script.replaceAll(/(?<![\w.])gtag\(/g, 'window.gtag('))()

    return (w.dataLayer ?? []).map((a: ArrayLike<unknown>) => Array.from(a))
}

beforeEach(() => { delete w.dataLayer; delete w.gtag; delete w[OFF] })
afterEach(() => { vi.restoreAllMocks(); delete w.dataLayer; delete w.gtag; delete w[OFF] })

describe('the analytics tag', () => {
    it('is only loaded by the script that checks the address', () => {
        expect(html.match(/googletagmanager\.com\/gtag/g)).toHaveLength(1)
        expect(html).not.toMatch(/<script[^>]+googletagmanager/)
        expect(headFor('/about')).toContain('<meta name="referrer" content="strict-origin">')
    })

    it('gets the path and, of the page before, the host', () => {
        const calls = visit('/platform?plan=pro&utm_source=news#plans', 'https://www.vulnes.is/resolve/repository?fullName=acme%2Fsecret')

        expect(calls.find(c => c[0] === 'set')?.[1]).toEqual({ page_location: `${location.origin}/platform`, page_referrer: 'https://www.vulnes.is/' })
        expect(calls.findIndex(c => c[0] === 'set')).toBeLessThan(calls.findIndex(c => c[0] === 'config'))
        expect(JSON.stringify(calls)).not.toMatch(/secret|plan=|utm_|#/)
    })

    it.each(['/platform?q=CVE-2024-3094', '/platform?utm_source=a&search=x', '/platform?redirect=%2Fresolve%2Flookup%3Fq%3Dx', '/platform#share=abc', '/x?next=/resolve/home&plan=pro'])('is not loaded for %s', address => {
        expect(visit(address)).toEqual([])
        expect(w.gtag).toBeUndefined()
        expect(document.head.appendChild).not.toHaveBeenCalled()
    })
})

describe('a signed-in visitor', () => {
    it('gets no tag on a public page either', () => {
        vi.spyOn(document, 'cookie', 'get').mockReturnValue('vx_theme=dark; vdb_token=x.y.z')
        expect(visit('/platform')).toEqual([])
        expect(document.head.appendChild).not.toHaveBeenCalled()
    })

    it('gets none with the session in storage only', () => {
        localStorage.setItem('vdb_user_jwt', 'x.y.z')
        expect(visit('/platform')).toEqual([])
        localStorage.removeItem('vdb_user_jwt')
        expect(visit('/platform')).not.toEqual([])
        expect(readFileSync(join(__dirname, '../../src/stores/vdb-auth.ts'), 'utf8')).toContain("STORAGE_KEY = 'vdb_user_jwt'")
    })
})

describe('a page that is already open', () => {
    it('stops the tag when the visitor signs in in another tab', () => {
        expect(visit('/platform')).not.toEqual([])
        expect(w[OFF]).toBe(false)
        localStorage.setItem('vdb_user_jwt', 'x.y.z')
        expect(w[OFF]).toBe(true)
        localStorage.removeItem('vdb_user_jwt')
        expect(w[OFF]).toBe(true)
    })

    it('stops it for a session cookie too', () => {
        visit('/platform')
        vi.spyOn(document, 'cookie', 'get').mockReturnValue('vdb_token=x.y.z')
        expect(w[OFF]).toBe(true)
    })

    it.each(['/articles?q=acme', '/articles#share=abc', '/pricing', '/'])('stops it once the address is %s, and leaves it off after', address => {
        visit('/platform')
        history.replaceState(null, '', address)
        expect(w[OFF]).toBe(true)
        history.replaceState(null, '', '/platform')
        expect(w[OFF]).toBe(true)
    })
})

describe('the end of a built page', () => {
    it('is the one inline script and the no-script notice', () => {
        expect(html.match(/<script\b/g)).toHaveLength(1)
        expect(html.trimStart().startsWith('<script>')).toBe(true)
        expect(html).toContain('<noscript>')
    })
})

describe('our own events', () => {
    it('carry no query or fragment', () => {
        w.gtag = vi.fn()
        history.replaceState(null, '', '/pricing?q=secret#frag')

        const ga4 = useGA4()

        ga4.trackPageView('/first')
        ga4.trackPageView('/404?q=secret')
        ga4.trackEvent('x', { page_location: window.location.href })
        ga4.trackCtaClick('hero', { target: Object.assign(document.createElement('a'), { href: '/pricing' }) } as any)
        expect(w.gtag.mock.calls.length).toBeGreaterThanOrEqual(3)
        expect(JSON.stringify(w.gtag.mock.calls)).not.toMatch(/secret|frag/)
    })

    it('name the new page after a route change', async () => {
        history.replaceState(null, '', '/about')
        w.gtag = vi.fn()

        const router = createSiteRouter()

        await router.push('/about')
        await router.push('/platform?plan=pro')
        expect(w.gtag).toHaveBeenLastCalledWith('set', { page_location: `${location.origin}/platform` })
    })
})

describe('a sign-in or signed-in page', () => {
    it.each(['/resolve/login?redirect=%2Fresolve%2Flookup%3Fq%3Dx', '/resolve/lookup?q=x', '/resolve/tea', '/resolve/account', '/registry'])('%s is a full page load, which leaves the tag behind', async address => {
        const leave = vi.fn()
        const router = createSiteRouter({ path: '/', leave })

        await router.push('/')
        await router.push(address)
        expect(leave).toHaveBeenCalledTimes(1)
        expect(router.currentRoute.value.path).toBe('/')
    })
})

describe('a page with a contact form', () => {
    // Every component a page reaches by a static or lazy import of ours.
    const SRC = resolve(__dirname, '../../src')
    const reached = (file: string, seen = new Set<string>()): Set<string> => {
        if (seen.has(file) || !existsSync(file)) return seen
        seen.add(file)
        for (const m of readFileSync(file, 'utf8').matchAll(/(?:from|import\()\s*['"]((?:@\/|\.)[^'"]+\.vue)['"]/g))
            reached(m[1]!.startsWith('@/') ? join(SRC, m[1]!.slice(2)) : resolve(dirname(file), m[1]!), seen)

        return seen
    }
    const routes = readFileSync(join(__dirname, '../app/routes.ts'), 'utf8')

    it('is on the list, whichever component holds the form', () => {
        const all = [...routes.matchAll(/"([^"]+)": \(\) => import\('@\/([^']+)'\)/g)]
        const found = all
            .filter(([, , file]) => [...reached(join(SRC, file!))].some(f => /type="(?:email|tel)"|autocomplete="(?:email|tel|name)"/.test(readFileSync(f, 'utf8'))))
            .map(([, path]) => path!)

        expect(all.length).toBe(Object.keys(pages).length)
        expect(found.sort()).toEqual([...CONTACT_PAGES].sort())
    })

    it.each([...CONTACT_PAGES, '/Pricing', '/Request-A-Demo/'])('%s loads no tag', path => {
        expect(visit(path)).toEqual([])
        expect(document.head.appendChild).not.toHaveBeenCalled()
    })

    it('is a full page load away from a page with the tag, both ways', async () => {
        const leave = vi.fn()
        const router = createSiteRouter({ path: '/', leave })

        await router.push('/about')
        await router.push('/request-a-demo?plan=pro')
        expect(leave).toHaveBeenLastCalledWith('/request-a-demo?plan=pro')
        await router.push('/platform')
        expect(leave).toHaveBeenCalledTimes(1)

        const from = createSiteRouter({ path: '/', leave })

        await from.push('/')
        await from.push('/pricing')
        expect(leave).toHaveBeenCalledTimes(1)
        await from.push('/Request-A-Demo')
        expect(leave).toHaveBeenCalledTimes(1)
        await from.push('/about')
        expect(leave).toHaveBeenLastCalledWith('/about')
    })
})
