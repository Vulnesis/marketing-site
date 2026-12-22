// The demo request form's copy and failure handling (EmbeddedCTAForm.vue,
// .repo/demo-request.md). There is no trial: Community is free, so a demo
// request leads to a scoping call, the same three steps the pricing page lists.

/** What happens after a demo request. Matches the pricing page's contact steps. */
export const DEMO_NEXT_STEPS: string[] = [
    `Scoping call (15 min)`,
    `Tailored pricing & product fit`,
    `Demo with your data`,
]

/** The one label every demo call to action uses. */
export const DEMO_CTA_LABEL = `Request a demo`

/** Where a visitor writes when the form cannot reach us. */
export const DEMO_FALLBACK_EMAIL = `chris@vulnes.is`

export interface DemoFailure {

    /** For demo_request_failed: `http_<status>` plus the server's reason, or `network_error`. */
    reason: string

    /** What the visitor reads. */
    message: string
}

interface HttpErrorShape {
    response?: { status?: number; data?: { error?: unknown; reason?: unknown } }
}

const asText = (v: unknown): string => (typeof v === `string` ? v.trim() : ``)

/**
 * A failed submission as a reason for analytics and a message for the visitor.
 * axios throws on any status outside 2xx, so the status and the server's error
 * are read from the thrown error; no response at all is a network failure.
 */
export const demoFailure = (err: unknown): DemoFailure => {
    const response = (err as HttpErrorShape | null)?.response
    const fallback = `or email ${DEMO_FALLBACK_EMAIL} and we will set up the call.`

    if (!response?.status) {
        return { reason: `network_error`, message: `We could not reach the server. Check your connection and try again, ${fallback}` }
    }

    const server = asText(response.data?.reason) || asText(response.data?.error)
    const reason = server ? `http_${response.status}:${server}`.slice(0, 100) : `http_${response.status}`
    const said = asText(response.data?.error)

    if (response.status >= 400 && response.status < 500 && said) {
        return { reason, message: `${said}. Please check the form, ${fallback}` }
    }

    return { reason, message: `Your request did not go through (error ${response.status}). Please try again, ${fallback}` }
}
