import { beforeEach } from 'vitest'
import { config as testUtilsConfig } from '@vue/test-utils'
import { clearMemory } from '@/lib/dashboard-cache/memory'
import { __setPurgeSink } from '@/lib/dashboard-cache/invalidate'
import { setBuiltinsForTest } from '@/composables/useBelaiBuiltins'
import { BUNDLE_FIXTURE } from '@/test/belai-builtins-fixture'
import { createMemoryStorage } from '@/test/helpers/storage'
import { resetConfigKinds } from '@/shared/config-as-code'

// CI runs Node 22, where happy-dom provides localStorage. Newer Node versions ship
// their own experimental `localStorage` global, which is undefined (and warns) unless
// --localstorage-file is given, and it shadows happy-dom's. Fall back to a small
// in-memory Storage so the same tests pass on both.
if (typeof globalThis.localStorage === 'undefined') {
    Object.defineProperty(globalThis, 'localStorage', {
        configurable: true,
        value: createMemoryStorage(),
    })
}

// Vuetify reads these browser APIs when a component mounts, and happy-dom ships
// none of them. They are inert stand-ins, enough for a component to mount and
// render: they never report a resize, a media match or a viewport change.
if (typeof globalThis.ResizeObserver === 'undefined') {
    globalThis.ResizeObserver = class ResizeObserver {
        observe(): void {}
        unobserve(): void {}
        disconnect(): void {}
    }
}

if (typeof window !== 'undefined' && typeof window.matchMedia !== 'function') {
    Object.defineProperty(window, 'matchMedia', {
        configurable: true,
        writable: true,
        value: (query: string): MediaQueryList => ({
            matches: false,
            media: query,
            onchange: null,
            addListener: () => {},
            removeListener: () => {},
            addEventListener: () => {},
            removeEventListener: () => {},
            dispatchEvent: () => false,
        }),
    })
}

if (typeof window !== 'undefined' && !window.visualViewport) {
    Object.defineProperty(window, 'visualViewport', {
        configurable: true,
        writable: true,
        value: {
            width: 1024,
            height: 768,
            offsetLeft: 0,
            offsetTop: 0,
            pageLeft: 0,
            pageTop: 0,
            scale: 1,
            addEventListener: () => {},
            removeEventListener: () => {},
            dispatchEvent: () => false,
        },
    })
}

// Many tests mount a component without registering Vuetify and without stubbing
// every v-* tag it uses, which is deliberate: they test the component's own
// markup. Vue then warns once per unresolved Vuetify tag per render, thousands of
// lines a run. That volume is not just noise: a console call still crossing to
// the main thread when a file's worker closes fails the run with an
// EnvironmentTeardownError although every test passed, and coverage makes that
// window wide enough to hit on most runs. Only unresolved *Vuetify* components
// (V followed by a capital) are dropped; every other warning, including an
// unresolved app component, is printed as Vue would print it.
const UNRESOLVED_VUETIFY = /^Failed to resolve component: V[A-Z]/

testUtilsConfig.global.config.warnHandler = (msg, _instance, trace) => {
    if (UNRESOLVED_VUETIFY.test(msg)) return
    console.warn(`[Vue warn]: ${msg}${trace ? `\n${trace}` : ''}`)
}

// The console's response cache is a module-global map, so it survives between
// tests in a file. Without this, the second test that mounts a cached page
// silently issues no request because the first one warmed the cache — which
// reads as "the assertion is flaky" rather than "the cache is shared".
beforeEach(() => {
    // The app reads Belai's builtins from GitHub through the Worker; a test gets a fixture bundle instead of a request.
    setBuiltinsForTest(BUNDLE_FIXTURE)
    clearMemory()
    __setPurgeSink(null)

    // Which kinds the config engine serves is read once and kept; a test starts without that answer.
    resetConfigKinds()
    guardConfigRoutes()
})

// The "as code" strip (VxAsCode) asks the config engine which kinds it serves. A page test that
// does not care gets "not served" for those routes instead of a refused connection to localhost;
// a test that stubs fetch itself replaces this and sees the calls.
function guardConfigRoutes(): void {
    const current = globalThis.fetch as typeof fetch & { __configGuard?: boolean }

    if (typeof current !== 'function' || current.__configGuard) return

    const guard = ((input: RequestInfo | URL, init?: RequestInit) =>
        String(input instanceof Request ? input.url : input).includes('/api/site/v1/config/')
            ? Promise.resolve(new Response('{}', { status: 404 }))
            : current(input, init)) as typeof fetch & { __configGuard?: boolean }

    guard.__configGuard = true
    globalThis.fetch = guard
}
