import { describe, expect, it } from 'vitest'
import { DEMO_CTA_LABEL, DEMO_FALLBACK_EMAIL, DEMO_NEXT_STEPS, demoFailure } from './demo-request'

describe(`demo request copy`, () => {
    it(`promises a scoping call, never a trial`, () => {
        expect(DEMO_NEXT_STEPS).toEqual([`Scoping call (15 min)`, `Tailored pricing & product fit`, `Demo with your data`])
        expect(JSON.stringify(DEMO_NEXT_STEPS)).not.toMatch(/trial/i)
        expect(DEMO_CTA_LABEL).toBe(`Request a demo`)
    })
})

describe(`demoFailure`, () => {
    it(`reports a missing response as a network error and offers the email`, () => {
        const f = demoFailure(new Error(`Network Error`))

        expect(f.reason).toBe(`network_error`)
        expect(f.message).toContain(`connection`)
        expect(f.message).toContain(DEMO_FALLBACK_EMAIL)
    })

    it(`reports a server failure by status and reason, not as a connection problem`, () => {
        const f = demoFailure({ response: { status: 502, data: { error: `We could not record your request`, reason: `store_http_404;notify_http_500` } } })

        expect(f.reason).toBe(`http_502:store_http_404;notify_http_500`)
        expect(f.message).toContain(`error 502`)
        expect(f.message).not.toContain(`connection`)
        expect(f.message).toContain(DEMO_FALLBACK_EMAIL)
    })

    it(`shows the server's words for a refused form`, () => {
        const f = demoFailure({ response: { status: 400, data: { error: `Email is required` } } })

        expect(f.reason).toBe(`http_400:Email is required`)
        expect(f.message).toBe(`Email is required. Please check the form, or email ${DEMO_FALLBACK_EMAIL} and we will set up the call.`)
    })

    it(`copes with a body that is not the worker's JSON`, () => {
        expect(demoFailure({ response: { status: 503, data: `<html>` } }).reason).toBe(`http_503`)
        expect(demoFailure(null).reason).toBe(`network_error`)
    })
})
