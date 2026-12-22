// Helpers for mounting a component against a real Vuetify, instead of stubbing
// every v-* tag.
//
// Stubbing Vuetify is how most tests here avoid its browser needs, and it is a
// poor stand-in: a stub renders what the test author guessed Vuetify renders, so
// a heading inside a VCardItem, a segmented control's roles or a dialog's
// teleport are never exercised. These helpers register the real components, give
// the app a router and a pinia, and wrap the component in VApp so layout-aware
// components (VNavigationDrawer) find the layout they inject.
//
// Needs `test.server.deps.inline: ['vuetify']` in vitest.config.ts and the
// browser stand-ins in src/test/setup.ts.
import { mount } from '@vue/test-utils'
import type { VueWrapper } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import type { Pinia } from 'pinia'
import type { Component } from 'vue'
import { computed, h } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'
import type { Router } from 'vue-router'
import { createVuetify } from 'vuetify'
// The ban on this import keeps the app tree-shaken by auto-importing what each
// template uses. A test mounts components that no test file imports by name, so it
// registers them all; nothing here ships.
// eslint-disable-next-line no-restricted-imports
import * as components from 'vuetify/components'
import * as directives from 'vuetify/directives'
import { IAC_LOCK } from '@/composables/usePlatformIac'

export interface TestApp {
    vuetify: ReturnType<typeof createVuetify>
    pinia: Pinia
    router: Router
}

export const createTestApp = async (path = '/'): Promise<TestApp> => {
    const pinia = createPinia()

    setActivePinia(pinia)

    const router = createRouter({
        history: createMemoryHistory(),
        routes: [{ path: '/:rest(.*)*', component: { render: () => h('div') } }],
    })

    await router.push(path)
    await router.isReady()

    return { vuetify: createVuetify({ components, directives }), pinia, router }
}

export interface MountOptions {
    props?: Record<string, unknown>
    stubs?: Record<string, Component | boolean>

    /** Mount as a page under AppShell whose Platform IaC kinds are managed with Drift protection on (true), or any `kind` list that is locked. */
    iacLocked?: boolean | string[]
    app: TestApp
}

// Mounts `component` inside VApp. The returned wrapper is the VApp's, so use
// `findComponent(component)` to reach the component under test.
export const mountReal = (component: Component, options: MountOptions): VueWrapper => {
    const { app, props = {}, stubs = {}, iacLocked = false } = options
    const lockedKinds = Array.isArray(iacLocked) ? iacLocked : []
    const all = iacLocked === true

    return mount({ render: () => h(components.VApp, null, () => h(component, props)) }, {
        global: {
            plugins: [app.vuetify, app.pinia, app.router],
            stubs,
            provide: { [IAC_LOCK as symbol]: { locked: computed(() => all), lockedFor: (kind?: string) => (kind ? all || lockedKinds.includes(kind) : all) } },
        },
        attachTo: document.body,
    })
}
