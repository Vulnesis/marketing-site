import { describe, expect, it } from 'vitest'
import { callHref, canCallPix, hasActiveHost, shouldConnectOnLoad } from './call-access'

describe(`shouldConnectOnLoad`, () => {
    it(`connects in the installed app when the launcher asked`, () => {
        expect(shouldConnectOnLoad({ asked: true, standalone: true })).toBe(true)
        expect(shouldConnectOnLoad({ asked: false, standalone: true })).toBe(false)
    })

    it(`waits for a tap in a browser tab, where audio needs a gesture`, () => {
        expect(shouldConnectOnLoad({ asked: true, standalone: false })).toBe(false)
    })

    it(`takes a reported autoplay policy at its word`, () => {
        expect(shouldConnectOnLoad({ asked: true, standalone: false, autoplay: `allowed` })).toBe(true)
        expect(shouldConnectOnLoad({ asked: true, standalone: true, autoplay: `allowed-muted` })).toBe(false)
        expect(shouldConnectOnLoad({ asked: true, standalone: true, autoplay: `disallowed` })).toBe(false)
    })
})

describe(`canCallPix`, () => {
    it(`offers a call with a Keleustes Sandbox, even one that is asleep`, () => {
        expect(canCallPix([{ rcSeenAt: 0, rcOnline: false, sandbox: { id: `s1` } }])).toBe(true)
    })

    it(`offers a call with a host that has run belai rc, online or not`, () => {
        expect(canCallPix([{ rcSeenAt: 1_700_000_000_000, rcOnline: false }])).toBe(true)
        expect(canCallPix([{ rcOnline: true }])).toBe(true)
    })

    it(`does not offer one with no hosts, or hosts that only ran belai locally`, () => {
        expect(canCallPix([])).toBe(false)
        expect(canCallPix([{ rcSeenAt: 0, rcOnline: false, sandbox: null }])).toBe(false)
    })
})

describe(`callHref`, () => {
    it(`asks /call to connect on load only from a phone`, () => {
        expect(callHref(true)).toBe(`/call?connect=1`)
        expect(callHref(false)).toBe(`/call`)
    })
})

describe('hasActiveHost', () => {
    it('is true only for a host whose rc is online, a running sandbox included', () => {
        expect(hasActiveHost([])).toBe(false)
        expect(hasActiveHost([{ rcSeenAt: 5, rcOnline: false }])).toBe(false)
        expect(hasActiveHost([{ sandbox: { id: 's' }, rcOnline: false }])).toBe(false)
        expect(hasActiveHost([{ sandbox: { id: 's' }, rcOnline: true }])).toBe(true)
        expect(hasActiveHost([{ rcOnline: false }, { rcOnline: true }])).toBe(true)
    })
})
