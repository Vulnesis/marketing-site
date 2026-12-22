// The pages were written for a browser: many read window, document or
// localStorage while they set up. Prerendering gives them a document to read
// (happy-dom) so the HTML that ships is the page as a first-time visitor sees
// it before any data arrives. Nothing here runs in a browser.
//
// Requests are never sent from the build: a page that loads data shows its
// loading state in the HTML and fetches once it is in the browser.
import { Window } from 'happy-dom'
import Prism from 'prismjs'

const SITE = 'https://www.vulnes.is'

let win: Window | null = null

const install = (): Window => {
    const w = new Window({ url: `${SITE}/`, settings: { disableJavaScriptFileLoading: true, disableCSSFileLoading: true, disableComputedStyleRendering: true, navigation: { disableMainFrameNavigation: true, disableChildFrameNavigation: true } } })
    const g = globalThis as Record<string, unknown>

    for (const key of Object.getOwnPropertyNames(w)) {
        if (key in g || key === 'undefined' || /^(?:fetch|XMLHttpRequest|Request|Response|Headers|setTimeout|setInterval|clearTimeout|clearInterval|queueMicrotask|console|process|global|globalThis)$/.test(key)) continue
        try {
            Object.defineProperty(g, key, { configurable: true, get: () => (w as unknown as Record<string, unknown>)[key] })
        }
        catch { /* a name Node will not let go of: its own is fine */ }
    }
    for (const key of ['window', 'self', 'document', 'navigator', 'location', 'history', 'localStorage', 'sessionStorage'])
        Object.defineProperty(g, key, { configurable: true, get: () => (key === 'window' || key === 'self' ? w : (w as unknown as Record<string, unknown>)[key]) })

    // Prism's language files are plain scripts that extend a global Prism.
    g.Prism = Prism
    ;(w as unknown as Record<string, unknown>).Prism = Prism

    // No request leaves the build, and none ever settles: a page keeps its loading state.
    const never = () => new Promise<never>(() => {})

    g.fetch = never
    ;(w as unknown as Record<string, unknown>).fetch = never
    g.XMLHttpRequest = class { open() {} send() {} abort() {} setRequestHeader() {} addEventListener() {} removeEventListener() {} }

    // A timer a page starts must not keep the build alive.
    const { setTimeout: st, setInterval: si } = globalThis

    g.setTimeout = ((fn: () => void, ms?: number, ...a: unknown[]) => { const t = st(fn, ms, ...a); (t as { unref?: () => void }).unref?.(); return t }) as unknown
    g.setInterval = ((fn: () => void, ms?: number, ...a: unknown[]) => { const t = si(fn, ms, ...a); (t as { unref?: () => void }).unref?.(); return t }) as unknown
    process.on('unhandledRejection', () => {})

    return w
}

/** Point the build's document at the page about to be rendered. */
export const prerenderAt = (path: string): void => {
    win ??= install()
    win.happyDOM.setURL(`${SITE}${path}`)
    win.localStorage.clear()
    win.sessionStorage.clear()
}

if (import.meta.env.SSR) prerenderAt('/')
