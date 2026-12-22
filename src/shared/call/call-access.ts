/**
 * Who sees the Strix Call launcher (.repo/pix-call.md "Opening a call").
 *
 * A call is for starting and steering sessions, so it is offered to a signed-in
 * user with somewhere to run them: a Keleustes Sandbox, or a host that has run
 * `belai rc`. Online or not: a call can still read the factory while the host
 * is down, and saying so is Strix's job, not the launcher's.
 */

/** The fields of a `/v1/belai/hosts` row this reads. */
export interface CallAccessHost {
    rcSeenAt?: number
    rcOnline?: boolean
    sandbox?: { id: string } | null
}

export const canCallPix = (hosts: readonly CallAccessHost[]): boolean =>
    hosts.some(h => !!h.sandbox || !!h.rcOnline || (h.rcSeenAt ?? 0) > 0)

/**
 * Whether a session could start right now: a host whose `belai rc` is online. A running
 * Keleustes Sandbox is such a host too (its row carries `sandbox`), so one check covers both.
 * Buttons that only make sense with a live host (src/shared/pix-ask.ts) hide without one.
 */
export const hasActiveHost = (hosts: readonly CallAccessHost[]): boolean => hosts.some(h => !!h.rcOnline)

/** The query `/call` reads to connect on load, set by a launcher on a phone. */
export const CALL_CONNECT_QUERY = `connect`

/** The query `/call` reads for the archived conversation a call is about (src/shared/call/earlier-conversation.ts). */
export const CALL_ABOUT_QUERY = `about`

/** The /call address a launcher opens: on a phone it connects as the page loads. */
export const callHref = (connect: boolean): string => (connect ? `/call?${CALL_CONNECT_QUERY}=1` : `/call`)

export type AutoplayPolicy = `allowed` | `allowed-muted` | `disallowed`

/**
 * Whether /call starts the call as it loads. The tap that opened it was on the
 * page before, so this load has no gesture of its own: audio may only play
 * where the browser allows it unasked. Chrome allows it for an app added to
 * the home screen; a browser that reports its policy is taken at its word.
 * Anywhere else the caller taps the green button, rather than hear a silent call.
 */
export const shouldConnectOnLoad = (o: { asked: boolean; standalone: boolean; autoplay?: AutoplayPolicy }): boolean =>
    o.asked && (o.autoplay ? o.autoplay === `allowed` : o.standalone)
