// Rules for keeping the browser's sandbox connection alive without showing
// anything (.repo/sandbox-silent-auth.md). Pure: no DOM, no storage, no timers.
// The composable `useSandboxKeepAlive` supplies the facts and carries out the
// plan; every decision is made here so it can be tested.
import { activeConsoleNavGroup } from './console-nav'

/** The static page Authentik sends the hidden iframe back to (public/sandbox-silent.html). */
export const SILENT_REDIRECT_PATH = '/sandbox-silent.html'

/** `type` of the message that page posts to its parent. */
export const SILENT_MESSAGE_TYPE = 'pix-sandbox-silent'

/** How long the hidden iframe gets to come back before the attempt counts as failed. */
export const SILENT_TIMEOUT_MS = 12_000

/** The access token is renewed this long before it lapses. */
export const REFRESH_LEAD_MS = 120_000

/** The soonest a scheduled renewal fires, so a token about to lapse does not spin. */
export const REFRESH_MIN_DELAY_MS = 5_000

/** A renewal that failed on the network is tried again after this. */
export const REFRESH_RETRY_MS = 30_000

/** Automatic silent attempts per browser tab, and the least time between two of them. */
export const SILENT_MAX_ATTEMPTS = 2
export const SILENT_MIN_GAP_MS = 30_000

// ── Where the connection is kept ─────────────────────────────────────────

const FINDING_AREAS = ['scanner-results', 'sca', 'sast', 'secrets', 'iac', 'containers', 'licenses']

/** Pages with a contextual Strix button that can open a session on a Keleustes Sandbox (.repo/pix-ask.md). */
const PIX_ASK_PAGES: string[] = [
    '/resolve/eol',
    '/resolve/eol-software',
    '/resolve/malware-threat',
    '/resolve/dependency',
    // The Safe Harbour pull request status asks an agent about failing checks.
    '/resolve/safe-harbour',
]

const PIX_ASK_DETAIL_AREAS = ['scanner-results', 'crypto-inventory']

const cleanPath = (path: string): string => {
    const bare = path.split(/[?#]/)[0] ?? ''

    return bare.length > 1 ? bare.replace(/\/+$/, '') : bare
}

/**
 * True for the pages that talk to the sandbox Worker, or open a session on a
 * sandbox: the Software Factory, the Configuration group (which holds Strix
 * Sandboxes and the Library), the other Belai pages, the finding pages that
 * carry the Triage in a session tab, the repository pages, the scan result and crypto inventory scan pages, and the pages in
 * `PIX_ASK_PAGES`, which carry contextual Strix buttons.
 */
export const needsSandboxConnection = (path: string): boolean => {
    const p = cleanPath(path)

    if (p === '/resolve/factory' || p.startsWith('/resolve/factory-') || p.startsWith('/resolve/factory/')) return true
    if (p.startsWith('/resolve/belai-')) return true

    // Guardian calls its Worker with the same Authentik token as the sandbox Worker.
    if (p === '/resolve/guardian' || p.startsWith('/resolve/guardian/')) return true

    // The integrations page's Cloudflare drawer checks a token through the Guardian Worker.
    if (p === '/resolve/integrations') return true

    const group = activeConsoleNavGroup(p)?.key

    if (group === 'factory' || group === 'config') return true
    if (p === '/resolve/repository' || p === '/resolve/repositories') return true
    if (PIX_ASK_PAGES.includes(p)) return true

    const parts = p.split('/')

    // /resolve/<scanner-results|crypto-inventory>/<uuid>: a scan's gate and lead cards, and a crypto scan's algorithms, carry Strix buttons
    if (parts.length === 4 && parts[1] === 'resolve' && PIX_ASK_DETAIL_AREAS.includes(parts[2] ?? '') && !!parts[3] && parts[3] !== 'finding') return true

    // /resolve/safe-harbour/image/<uuid>/migrate: the migration plan asks an agent to open its pull request
    if (parts.length === 6 && parts[1] === 'resolve' && parts[2] === 'safe-harbour' && parts[3] === 'image' && !!parts[4] && parts[5] === 'migrate') return true

    // /resolve/<area>/finding/<uuid>
    return parts.length === 5
        && parts[1] === 'resolve'
        && parts[3] === 'finding'
        && FINDING_AREAS.includes(parts[2] ?? '')
        && !!parts[4]
}

// ── States ───────────────────────────────────────────────────────────────

export type ConnectionState = 'idle' | 'refreshing' | 'silent' | 'connected' | 'needs-sign-in'

const MOVES: Record<ConnectionState, ConnectionState[]> = {
    idle: ['refreshing', 'silent', 'connected', 'needs-sign-in'],
    refreshing: ['connected', 'silent', 'needs-sign-in', 'idle'],
    silent: ['connected', 'needs-sign-in', 'idle'],
    connected: ['refreshing', 'silent', 'needs-sign-in', 'idle'],

    // Only an explicit Reconnect leaves this state for a new attempt; the page
    // re-reads the stored token on its own (a sign-in elsewhere) via 'connected'.
    'needs-sign-in': ['connected', 'idle', 'silent'],
}

export const canMove = (from: ConnectionState, to: ConnectionState): boolean => from === to || MOVES[from].includes(to)

export type ConnectionPlan = 'idle' | 'connected' | 'refresh' | 'silent' | 'needs-sign-in'

export interface ConnectionFacts {

    /** The Vulnesis session is live. The sandbox stays signed in exactly as long as the console does. */
    authenticated: boolean

    /** A stored access token with more than a few seconds left. */
    tokenFresh: boolean

    /** A refresh token is stored. */
    canRenew: boolean

    /** A renewal this round was refused (the refresh token is no good). */
    refreshRefused: boolean

    /** The tab has silent attempts left (see `silentAllowed`). */
    silentAllowed: boolean
}

/** What to do next, from what is known now. */
export const planConnection = (f: ConnectionFacts): ConnectionPlan => {
    if (!f.authenticated) return 'idle'
    if (f.tokenFresh) return 'connected'
    if (f.canRenew && !f.refreshRefused) return 'refresh'
    if (f.silentAllowed) return 'silent'

    return 'needs-sign-in'
}

/** Without a refresh token the connection can only be remade, so it is looked at this long before the token lapses. */
export const NO_REFRESH_LEAD_MS = 30_000

/** How far ahead of the token's end it is renewed (or, with nothing to renew it with, looked at again). */
export const renewalLeadMs = (canRenew: boolean): number => (canRenew ? REFRESH_LEAD_MS : NO_REFRESH_LEAD_MS)

/** A held token that needs nothing yet: valid, and further from its end than the lead. */
export const tokenIsFresh = (valid: boolean, expiresInMs: number, canRenew: boolean): boolean =>
    valid && expiresInMs > renewalLeadMs(canRenew)

/** Milliseconds from now to renew a token that has `expiresInMs` left. */
export const refreshDelayMs = (expiresInMs: number, canRenew = true): number =>
    Math.max(REFRESH_MIN_DELAY_MS, expiresInMs - renewalLeadMs(canRenew))

/** The authorize URL a hidden iframe may load: https, or http on a loopback host for local development. */
export const isFrameableAuthorizeUrl = (url: string): boolean => {
    try {
        const u = new URL(url)

        return u.protocol === 'https:' || (u.protocol === 'http:' && (u.hostname === 'localhost' || u.hostname === '127.0.0.1'))
    } catch {
        return false
    }
}

// ── Loop protection ──────────────────────────────────────────────────────

/** What a tab remembers about its automatic silent attempts (sessionStorage, this tab only). */
export interface SilentHistory {
    n: number
    at: number
}

/** True when the tab may make another automatic silent attempt: not too many, not too soon. */
export const silentAllowed = (h: SilentHistory | null, now: number): boolean =>
    !h || (h.n < SILENT_MAX_ATTEMPTS && now - h.at >= SILENT_MIN_GAP_MS)

export const recordSilentAttempt = (h: SilentHistory | null, now: number): SilentHistory => ({ n: (h?.n ?? 0) + 1, at: now })

/** Reads a stored history, tolerating anything a tab might hold. */
export const parseSilentHistory = (raw: string | null): SilentHistory | null => {
    if (!raw) return null
    try {
        const v = JSON.parse(raw) as Partial<SilentHistory>

        return typeof v.n === 'number' && typeof v.at === 'number' && Number.isFinite(v.n) && Number.isFinite(v.at)
            ? { n: v.n, at: v.at }
            : null
    } catch {
        return null
    }
}

// ── The message from the hidden iframe ───────────────────────────────────

export type SilentResult = { code: string } | { error: string }

/** What the iframe's page may say: a code or an error, and the state it was sent with. */
export const parseSilentMessage = (data: object | string | number | boolean | null | undefined): (SilentResult & { state: string }) | null => {
    if (!data || typeof data !== 'object') return null
    const m = data as Record<string, string | number | boolean | object | null | undefined>

    if (m.type !== SILENT_MESSAGE_TYPE || typeof m.state !== 'string' || !m.state) return null
    if (typeof m.code === 'string' && m.code) return { state: m.state, code: m.code }
    if (typeof m.error === 'string' && m.error) return { state: m.state, error: m.error.slice(0, 64) }

    return null
}

export interface SilentMessageContext {

    /** The exact origin the redirect page is served from: this page's own. */
    origin: string

    /** The window the hidden iframe was created with. */
    source: object | null

    /** The `state` this attempt sent to Authentik. */
    state: string
}

export interface SilentMessageEvent {
    origin: string
    source: object | null
    data: object | string | number | boolean | null | undefined
}

/**
 * The result carried by a message event, or null for anything else: another
 * origin, another window, another attempt's state, or a malformed body. An
 * attacker page cannot match all four.
 */
export const acceptSilentMessage = (e: SilentMessageEvent, ctx: SilentMessageContext): SilentResult | null => {
    if (e.origin !== ctx.origin) return null
    if (!ctx.source || e.source !== ctx.source) return null
    const m = parseSilentMessage(e.data)

    if (!m || m.state !== ctx.state) return null

    return 'code' in m ? { code: m.code } : { error: m.error }
}
