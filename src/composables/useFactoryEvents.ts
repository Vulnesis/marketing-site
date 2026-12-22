// The Software Factory event stream: one server-sent-events connection per tab
// that every live panel shares.
//
// Pages never poll the factory endpoints on a timer. The cockpit, the runs and
// board pages, the run trace and the events page each subscribe here with the
// filter they care about, and are called back with the events that match. The
// connection is a module-level singleton with a reference count:
//
//   - the first subscriber opens it, the last one closes it (after a short grace
//     so moving from one factory page to the next reuses the open stream);
//   - what the server is asked for is the union of the subscribers' filters, so
//     one stream is never wider than the panels on screen need, and each
//     subscriber is then given only the events its own filter matches;
//   - when the set of subscribers changes the union, the stream reconnects from
//     the cursor it already holds, so nothing is skipped or doubled.
//
// The reader is the one useBelaiSessions().follow uses (fetch + getReader, so the
// Authorization header travels, which EventSource cannot do): pings, a 401 signs
// the user out, two failed connects in a row fall back to polling
// /factory/events/list while SSE is retried in the background, and retries back
// off exponentially up to 30 seconds. The server forces a reconnect every five
// minutes; that is a normal event, not a failure.
import type { FetchResult } from '@/composables/useScannerResults'
import { useVdbAuthStore } from '@/stores/vdb-auth'
import type { FactoryEventFilter, FactoryEventFilterKey } from '@/shared/factory-links'
import { FACTORY_EVENT_FILTER_KEYS, factoryFilterValues } from '@/shared/factory-links'
import { getCurrentScope, onScopeDispose, readonly, ref } from 'vue'

// The event shape and its normaliser live in a Vue-free module so the Strix Call
// Worker can load the rules that read events; re-exported for every page.
import type { FactoryEvent, FactoryWireEvent } from '@/shared/factory-event-normalise'
import { normalizeFactoryEvent } from '@/shared/factory-event-normalise'

export type { FactoryEvent, FactoryEventSrc, FactoryWireEvent } from '@/shared/factory-event-normalise'
export { FACTORY_SUBJECT_KEYS, normalizeFactoryEvent } from '@/shared/factory-event-normalise'

const API_BASE = '/api/site/v1/factory'

export type FactoryStreamState = 'idle' | 'connecting' | 'streaming' | 'polling' | 'closed'

export interface FactoryEventSubscription {

    /** Which events this subscriber wants. Empty means all of them. */
    filter?: FactoryEventFilter

    /** Called once per matching event, in sequence order. */
    onEvent: (evt: FactoryEvent) => void

    /** Called with the connection state now and whenever it changes. */
    onState?: (state: FactoryStreamState) => void

    /**
     * Resume point. Only read by the subscriber that opens the connection: a
     * later subscriber joins the stream where it is and backfills with `list`.
     */
    after?: number
}

export interface FactoryEventsListResult {
    events: FactoryEvent[]

    /** The cursor to pass as `after` for the next page; 0 when there is nothing more. */
    next: number

    /** The API's `before`: the sequence number to pass for the next older page. 0 when `more` is false. */
    before: number

    /** There are older events than this page holds. */
    more: boolean

    /** The tenant's newest sequence number when the page was read; the stream resumes `after` it. */
    head: number

    /** The response stamp (docs/factory.md 1.4). */
    source?: string
    asOf?: number

    /** A `fact` filter matched more subjects than the server resolves (docs/factory.md 2.18): the list may be missing some. */
    factTruncated?: boolean
}

/** Extra list-only parameters. */
export interface FactoryEventsListExtra {
    before?: number
    around?: string | number
    from?: number
    to?: number
}

/** Frames of the wire format: what one `id:`/`event:`/`data:` block carries. */
export interface SseFrame {
    id?: string
    event?: string
    data: string
}

// ── pure helpers (exported for tests) ───────────────────────────────────────

export const EVENT_KEY_OF: Record<Exclude<FactoryEventFilterKey, 'needs' | 'fact'>, keyof FactoryEvent> = {
    kind: 'kind', src: 'src', run: 'run', card: 'card', agent: 'agent', crew: 'crew', repo: 'repo', host: 'host', wf: 'wf',
    session: 'session', budget: 'budget', node: 'node', step: 'step',
}

/** Does the event wait on a person? The `needs=human` filter selects these. */
export const eventNeedsHuman = (evt: FactoryEvent): boolean => evt.payload?.needsHuman === true

/** Does the event satisfy the filter? A key with several values is "any of"; keys are "all of". */
export const matchesFactoryFilter = (evt: FactoryEvent, filter: FactoryEventFilter = {}): boolean => {
    for (const key of FACTORY_EVENT_FILTER_KEYS) {
        const wanted = factoryFilterValues(filter[key])
        if (!wanted.length) continue

        // `needs` is not a field of the event but a flag in its payload.
        if (key === 'needs') {
            if (wanted.includes('human') && !eventNeedsHuman(evt)) return false
            continue
        }

        // `fact` is resolved on the server (list and stats only; the stream does not take it), so it cannot
        // be judged here. A page with a fact filter does not subscribe to the stream.
        if (key === 'fact') continue

        const have = evt[EVENT_KEY_OF[key]]

        if (typeof have !== 'string') return false
        if (wanted.includes(have)) continue

        // The server matches a card key and a repository without regard to case.
        if ((key === 'card' || key === 'repo') && wanted.some(w => w.toLowerCase() === have.toLowerCase())) continue

        // The server also matches a bare repository name on the part after the owner.
        if (key === 'repo' && wanted.some(w => !w.includes('/') && have.toLowerCase().endsWith(`/${w.toLowerCase()}`))) continue

        return false
    }

    return true
}

/**
 * The narrowest filter that still covers every subscriber. A key is constrained
 * only when every subscriber constrains it, and then to every value any of them
 * asked for; one subscriber that wants everything on a key leaves it open. The
 * result is a superset of each subscriber's matches, never a subset.
 */
export const unionFactoryFilters = (filters: FactoryEventFilter[]): FactoryEventFilter => {
    if (!filters.length) return {}

    const out: FactoryEventFilter = {}

    for (const key of FACTORY_EVENT_FILTER_KEYS) {
        const lists = filters.map(f => factoryFilterValues(f[key]))
        if (lists.some(l => !l.length)) continue

        out[key] = factoryFilterValues(lists.flat())
    }

    return out
}

/** The query for the stream and the list: the filter as comma lists, plus the cursor. */
export const factoryEventsQuery = (
    filter: FactoryEventFilter,
    after?: number,
    limit?: number,
    extra: FactoryEventsListExtra = {},
): URLSearchParams => {
    const qs = new URLSearchParams()

    for (const key of FACTORY_EVENT_FILTER_KEYS) {
        const values = factoryFilterValues(filter[key])
        if (values.length) qs.set(key, values.join(','))
    }
    if (after) qs.set('after', String(after))
    if (limit) qs.set('limit', String(limit))

    // The list endpoint only: older pages, a window around one entry, and a time range.
    if (extra.before) qs.set('before', String(extra.before))
    if (extra.around !== undefined && extra.around !== '') qs.set('around', String(extra.around))
    if (extra.from) qs.set('from', String(extra.from))
    if (extra.to) qs.set('to', String(extra.to))

    return qs
}

/** One SSE block. Comment lines (`: ...`) are dropped; several `data:` lines join with a newline. */
export const parseSseFrame = (frame: string): SseFrame | null => {
    let id: string | undefined
    let event: string | undefined
    const data: string[] = []

    for (const line of frame.split('\n')) {
        if (!line || line.startsWith(':')) continue

        const colon = line.indexOf(':')
        const field = colon === -1 ? line : line.slice(0, colon)
        const value = colon === -1 ? '' : line.slice(colon + 1).replace(/^ /, '')

        if (field === 'id') id = value
        else if (field === 'event') event = value
        else if (field === 'data') data.push(value)
    }
    if (id === undefined && event === undefined && !data.length) return null

    return { ...(id !== undefined ? { id } : {}), ...(event !== undefined ? { event } : {}), data: data.join('\n') }
}

// ── the shared connection ───────────────────────────────────────────────────

const CLOSE_GRACE_MS = 3000
const POLL_MS = 5000
const MAX_BACKOFF_MS = 30_000

/** A connection with no bytes, not even a ping, for this long is dead (contract 3.3). */
const WATCHDOG_MS = 20_000

/** How many delivered sequence numbers are remembered to drop a repeat. */
const SEEN_LIMIT = 5000

interface Subscriber extends FactoryEventSubscription {
    id: number
}

type Auth = ReturnType<typeof useVdbAuthStore>

interface Shared {
    auth: Auth
    subs: Map<number, Subscriber>
    nextId: number
    state: FactoryStreamState
    cursor: number

    /** Bumped to retire the running connect loop (a filter change, a close, a 401). */
    generation: number
    controller: AbortController | null
    failures: number
    pollTimer: ReturnType<typeof setTimeout> | null

    /** The polling fallback is running (a request in flight or a timer waiting). */
    polling: boolean
    retryTimer: ReturnType<typeof setTimeout> | null
    closeTimer: ReturnType<typeof setTimeout> | null

    /** The filter the open connection was made with, to know when a change needs a reconnect. */
    wire: string

    /** Sequence numbers delivered lately, oldest first. The server re-sends an event whose sequence is below the newest one it has sent (commit order is not sequence order), so a late event is new, not a repeat. */
    seen: Set<number>

    /** Gap frames in a row: each one backs the reconnect off, and the first backfills from the list. */
    gaps: number
}

let shared: Shared | null = null

const stateRef = ref<FactoryStreamState>('idle')
const lastSeqRef = ref(0)
const lastPingRef = ref(0)

const setState = (s: Shared, state: FactoryStreamState): void => {
    if (s.state === state) return
    s.state = state
    stateRef.value = state
    for (const sub of s.subs.values()) sub.onState?.(state)
}

const deliver = (s: Shared, evt: FactoryEvent): void => {
    // A reconnect resumes at the cursor, and a poll can overlap the stream, so an
    // event may arrive twice. It may also arrive late: the server numbers events
    // as they are written but they commit out of order, and it re-sends one whose
    // sequence is below the newest it has sent. So a repeat is an event already
    // in `seen`, not one at or below the cursor. The cursor is only the resume
    // point: the highest sequence seen.
    if (evt.seq) {
        if (s.seen.has(evt.seq)) return
        s.seen.add(evt.seq)
        if (s.seen.size > SEEN_LIMIT) s.seen.delete(s.seen.values().next().value as number)
        if (evt.seq > s.cursor) s.cursor = evt.seq
        lastSeqRef.value = s.cursor
    }

    for (const sub of [...s.subs.values()]) {
        if (!matchesFactoryFilter(evt, sub.filter)) continue
        try {
            sub.onEvent(evt)
        } catch (e) {
            console.error('[factory-events] subscriber failed', e)
        }
    }
}

const wireFilter = (s: Shared): FactoryEventFilter => unionFactoryFilters([...s.subs.values()].map(sub => sub.filter ?? {}))

const clearTimers = (s: Shared): void => {
    if (s.pollTimer) clearTimeout(s.pollTimer)
    if (s.retryTimer) clearTimeout(s.retryTimer)
    s.pollTimer = null
    s.retryTimer = null
    s.polling = false
}

const stop = (s: Shared, state: FactoryStreamState): void => {
    s.generation++
    s.controller?.abort()
    s.controller = null
    clearTimers(s)
    setState(s, state)
}

/** The list body as sent: `items`, `before`, `more`, `head` (docs/factory.md 3.4), or the older `events` and `next`. */
export interface FactoryEventsListBody {
    items?: FactoryWireEvent[]
    events?: FactoryWireEvent[]
    before?: number
    next?: number
    more?: boolean
    head?: number
    source?: string
    asOf?: number
    factTruncated?: boolean
}

/** A list body as the page reads it: events flattened, cursors defaulted. */
export const parseFactoryEventsList = (body: FactoryEventsListBody): FactoryEventsListResult => {
    const raw = Array.isArray(body.items) ? body.items : Array.isArray(body.events) ? body.events : []
    const events = raw.map(normalizeFactoryEvent).filter((e): e is FactoryEvent => e !== null)
    const before = typeof body.before === 'number' ? body.before : 0

    return {
        events,
        next: typeof body.next === 'number' ? body.next : 0,
        before,
        more: typeof body.more === 'boolean' ? body.more : before > 0,
        head: typeof body.head === 'number' ? body.head : events.reduce((n, e) => Math.max(n, e.seq), 0),
        ...(typeof body.source === 'string' ? { source: body.source } : {}),
        ...(typeof body.asOf === 'number' ? { asOf: body.asOf } : {}),
        ...(body.factTruncated === true ? { factTruncated: true } : {}),
    }
}

/** Fetch a page of events: the backfill for a panel that just mounted, and the polling fallback. */
export const listFactoryEvents = async (
    auth: Auth,
    filter: FactoryEventFilter = {},
    opts: { after?: number; limit?: number } & FactoryEventsListExtra = {},
): Promise<FetchResult<FactoryEventsListResult>> => {
    try {
        const qs = factoryEventsQuery(filter, opts.after, opts.limit, opts)

        const resp = await fetch(`${API_BASE}/events/list${qs.toString() ? `?${qs}` : ''}`, {
            headers: { ...auth.authHeaders(), Accept: 'application/json' },
        })

        if (resp.status === 401) {
            auth.logout()

            return { error: 'Session expired' }
        }
        if (!resp.ok) return { error: `HTTP ${resp.status}`, notFound: resp.status === 404 }

        const body = await resp.json() as FactoryEventsListBody

        return { data: parseFactoryEventsList(body) }
    } catch (e) {
        return { error: e instanceof Error ? e.message : 'Network error' }
    }
}

const poll = async (s: Shared, gen: number): Promise<void> => {
    if (gen !== s.generation || !s.polling) return

    const res = await listFactoryEvents(s.auth, wireFilter(s), { after: s.cursor })

    // The stream may have come back while this request was out.
    if (gen !== s.generation || !s.polling) return
    // The list answers newest first; delivery is in sequence order or the cursor would skip the older ones.
    for (const evt of [...(res.data?.events ?? [])].sort((a, b) => a.seq - b.seq)) deliver(s, evt)
    if (res.error === 'Session expired') {
        stop(s, 'closed')

        return
    }
    s.pollTimer = setTimeout(() => { void poll(s, gen) }, POLL_MS)
}

const connect = async (s: Shared, gen: number): Promise<void> => {
    if (gen !== s.generation) return

    setState(s, s.failures >= 2 ? 'polling' : 'connecting')

    const controller = new AbortController()
    let gotData = false

    // 20 seconds without a byte (the server pings every 15) is a dead connection: abort it and go round again.
    let watchdog: ReturnType<typeof setTimeout> | undefined
    const arm = (): void => {
        if (watchdog) clearTimeout(watchdog)
        watchdog = setTimeout(() => controller.abort(), WATCHDOG_MS)
    }

    s.controller = controller
    s.wire = JSON.stringify(wireFilter(s))

    try {
        const qs = factoryEventsQuery(wireFilter(s), s.cursor)
        const headers: Record<string, string> = { ...s.auth.authHeaders(), Accept: 'text/event-stream' }

        if (s.cursor) headers['Last-Event-ID'] = String(s.cursor)

        const resp = await fetch(`${API_BASE}/events${qs.toString() ? `?${qs}` : ''}`, { headers, signal: controller.signal })

        if (gen !== s.generation) return
        if (resp.status === 401) {
            s.auth.logout()
            stop(s, 'closed')

            return
        }
        if (!resp.ok || !resp.body) throw new Error(`HTTP ${resp.status}`)

        const reader = resp.body.getReader()

        arm()
        const decoder = new TextDecoder()
        let buffer = ''

        for (;;) {
            arm()

            const { value, done } = await reader.read()

            if (gen !== s.generation) return
            if (done) break

            if (!gotData) {
                gotData = true
                s.failures = 0
                if (s.pollTimer) clearTimeout(s.pollTimer)
                s.pollTimer = null
                s.polling = false
                setState(s, 'streaming')
            }

            // CRLF is normalised on the whole buffer, so a pair split across two
            // chunks still joins up.
            buffer = (buffer + decoder.decode(value, { stream: true })).replace(/\r\n/g, '\n')

            let sep: number

            while ((sep = buffer.indexOf('\n\n')) !== -1) {
                const frame = parseSseFrame(buffer.slice(0, sep))

                buffer = buffer.slice(sep + 2)
                if (frame) handleFrame(s, frame)
            }
        }
    } catch {
        if (gen !== s.generation) return
    } finally {
        if (watchdog) clearTimeout(watchdog)
    }
    if (gen !== s.generation) return

    // A clean 'reconnect' from the server or a dropped stream both resume from
    // the cursor. Only a connection that never delivered anything is a failure.
    if (!gotData) s.failures++
    if (s.failures >= 2 && !s.polling) {
        s.polling = true
        setState(s, 'polling')
        void poll(s, gen)
    }

    // A gap closes the stream at once, so reconnecting with no pause would spin: back off by how many came in a row.
    const backoff = s.gaps
        ? Math.min(MAX_BACKOFF_MS, 1000 * 2 ** Math.min(s.gaps - 1, 5))
        : gotData ? 250 : Math.min(MAX_BACKOFF_MS, 1000 * 2 ** Math.min(s.failures, 5))

    s.retryTimer = setTimeout(() => {
        s.retryTimer = null
        void connect(s, gen)
    }, backoff)
}

/** What a `reconnect` frame carries. A body that does not parse is a plain rotation from the cursor. */
export const readReconnect = (data: string): { reason: string; after: number } => {
    try {
        const body = JSON.parse(data) as { reason?: unknown; after?: unknown } | null

        return { reason: typeof body?.reason === 'string' ? body.reason : '', after: Number.isFinite(Number(body?.after)) ? Number(body?.after) : 0 }
    } catch {
        return { reason: '', after: 0 }
    }
}

/** Read the events the stream can no longer replay (after a `gap`) from the list, oldest first, and deliver them. */
const backfill = async (s: Shared, from: number): Promise<void> => {
    const gen = s.generation
    const res = await listFactoryEvents(s.auth, wireFilter(s), { after: from })

    if (gen !== s.generation || shared !== s) return
    for (const evt of [...(res.data?.events ?? [])].sort((a, b) => a.seq - b.seq)) deliver(s, evt)
}

function handleFrame(s: Shared, frame: SseFrame): void {
    if (frame.event === 'ping') {
        lastPingRef.value = Date.now()
        s.gaps = 0

        return
    }

    // The server closes the stream and says why: `{ reason, after }`. The five minute
    // rotation (and a shutdown) resume where the cursor is. A `gap` means the events
    // after the cursor are no longer kept: the server serves from `after`, so the
    // cursor moves there, the events in between are read from the list, and the
    // reconnect waits, because the server closes a gap at once.
    if (frame.event === 'reconnect') {
        const info = readReconnect(frame.data)

        if (info.reason === 'gap') {
            const from = s.cursor

            s.gaps++
            if (info.after > s.cursor) s.cursor = info.after
            void backfill(s, from)
        } else if (info.after > s.cursor) {
            s.cursor = info.after
        }
        s.controller?.abort()

        return
    }
    if (!frame.data) return

    let wire: FactoryWireEvent

    try {
        wire = JSON.parse(frame.data)
    } catch {
        return
    }
    if (!wire || typeof wire !== 'object') return
    if (wire.type === 'ping') {
        lastPingRef.value = Date.now()

        return
    }

    const evt = normalizeFactoryEvent(wire)

    if (!evt) return

    // `id:` is the cursor even when the body does not repeat it.
    if (!evt.seq && frame.id && Number.isFinite(Number(frame.id))) evt.seq = Number(frame.id)
    s.gaps = 0
    deliver(s, evt)
}

const open = (s: Shared): void => {
    const gen = ++s.generation

    clearTimers(s)
    s.failures = 0
    void connect(s, gen)
}

/**
 * Join the stream. Returns the function that leaves it; the last one out closes
 * the connection once the grace period passes. Safe to call from a component, a
 * composable or a plain module; use `useFactoryEvents` inside a component to have
 * the subscription end with it.
 */
export const subscribeFactoryEvents = (sub: FactoryEventSubscription): (() => void) => {
    if (!shared) {
        shared = {
            auth: useVdbAuthStore(),
            subs: new Map(),
            nextId: 1,
            state: 'idle',
            cursor: 0,
            generation: 0,
            controller: null,
            failures: 0,
            pollTimer: null,
            polling: false,
            retryTimer: null,
            closeTimer: null,
            wire: '',
            seen: new Set(),
            gaps: 0,
        }
        stateRef.value = 'idle'
        lastSeqRef.value = 0
    }

    const s = shared
    const id = s.nextId++
    const first = s.subs.size === 0 && !s.closeTimer && s.state === 'idle'

    if (s.closeTimer) {
        clearTimeout(s.closeTimer)
        s.closeTimer = null
    }
    s.subs.set(id, { ...sub, id })
    sub.onState?.(s.state)

    if (first || s.state === 'closed') {
        if (sub.after && !s.cursor) s.cursor = sub.after
        s.state = 'idle'
        open(s)
    } else if (JSON.stringify(wireFilter(s)) !== s.wire) {
        // The union grew: ask the server for the wider set, resuming at the cursor.
        s.controller?.abort()
        open(s)
    }

    let left = false

    return () => {
        if (left) return
        left = true

        const cur = shared

        if (!cur || cur !== s || !cur.subs.delete(id)) return
        if (cur.subs.size) {
            // The union may have narrowed. Staying wider is harmless (every
            // subscriber filters for itself), so the stream is left alone.
            return
        }

        cur.closeTimer = setTimeout(() => {
            cur.closeTimer = null
            if (cur.subs.size || shared !== cur) return
            stop(cur, 'idle')
            shared = null
            stateRef.value = 'idle'
        }, CLOSE_GRACE_MS)
    }
}

/** Forget the shared connection. For tests. */
export const resetFactoryEvents = (): void => {
    if (shared) {
        shared.generation++
        shared.controller?.abort()
        clearTimers(shared)
        if (shared.closeTimer) clearTimeout(shared.closeTimer)
    }
    shared = null
    stateRef.value = 'idle'
    lastSeqRef.value = 0
    lastPingRef.value = 0
}

/** How many subscribers the shared connection has. For tests and the dev panel. */
export const factoryEventSubscriberCount = (): number => shared?.subs.size ?? 0

export function useFactoryEvents() {
    const auth = useVdbAuthStore()
    const mine = new Set<() => void>()

    /** Join the stream. The subscription also ends when the calling component or effect scope does. */
    const subscribe = (sub: FactoryEventSubscription): (() => void) => {
        const off = subscribeFactoryEvents(sub)

        const leave = (): void => {
            mine.delete(leave)
            off()
        }

        mine.add(leave)

        return leave
    }

    if (getCurrentScope()) onScopeDispose(() => { for (const leave of [...mine]) leave() })

    /** The backfill: events before the stream's cursor that a panel which just mounted should show. */
    const list = (filter: FactoryEventFilter = {}, opts: { after?: number; limit?: number } & FactoryEventsListExtra = {}) =>
        listFactoryEvents(auth, filter, opts)

    return {
        subscribe,
        list,

        /** idle, connecting, streaming, polling or closed. */
        state: readonly(stateRef),

        /** The highest sequence number delivered on this tab. */
        lastSeq: readonly(lastSeqRef),

        /** When the last ping arrived, in ms; 0 before the first. */
        lastPingAt: readonly(lastPingRef),
    }
}
