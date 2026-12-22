// The app draws icons only from the build's bundle (src/@iconify/icons-bundle.js,
// .repo/asset-delivery.md) and never asks the Iconify API for one: a third-party
// request on the render path is a reliability and privacy cost, and an icon that
// arrives late shifts the layout. In production the API transport is replaced by
// one that refuses, so an icon missing from the bundle is not drawn. In
// development the API still answers, and each icon it is asked for is logged, so
// a name the bundle scan cannot see (scripts/icon-usage.mjs) shows up before it
// ships as a blank.

import { _api } from '@iconify/vue'

type IconifyFetch = typeof fetch

export const refusingFetch: IconifyFetch = (input: RequestInfo | URL) =>
    Promise.reject(new Error(`Iconify API disabled: ${String(input)}`))

export const loggingFetch = (inner: typeof fetch): IconifyFetch => (input: RequestInfo | URL, init?: RequestInit) => {
    if (import.meta.env.DEV) console.warn(`[icons] not in the bundle, fetched from the Iconify API: ${String(input)}. Write the icon name in full in src/ so the bundle includes it.`)

    return inner(input, init)
}

export const setupIconifyOffline = (dev: boolean = import.meta.env.DEV): void => {
    _api.setFetch(dev ? loggingFetch(fetch.bind(globalThis)) : refusingFetch)
}
