import { effectScope } from 'vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { FACTORY_EVENT_FILTER_KEYS } from '@/shared/factory-links'
import type { FactoryEventFilter, FactoryEventFilterKey } from '@/shared/factory-links'
import type { FactoryEvent, SseFrame } from './useFactoryEvents'
import {
    EVENT_KEY_OF,
    factoryEventSubscriberCount,
    factoryEventsQuery,
    matchesFactoryFilter,
    normalizeFactoryEvent,
    parseFactoryEventsList,
    parseSseFrame,
    readReconnect,
    resetFactoryEvents,
    subscribeFactoryEvents,
    unionFactoryFilters,
    useFactoryEvents,
} from './useFactoryEvents'

const auth = vi.hoisted(() => ({
    authHeaders: () => ({ Authorization: 'Bearer test.jwt.sig' }),
    logout: vi.fn(),
}))

vi.mock('@/stores/vdb-auth', () => ({ useVdbAuthStore: () => auth }))

const enc = new TextEncoder()

interface MockStream {
    response: Response
    push: (text: string) => void
    end: () => void
}

/** A text/event-stream response the test feeds by hand; it errors when the request is aborted. */
const stream = (signal?: AbortSignal | null): MockStream => {
    let ctrl!: ReadableStreamDefaultController<Uint8Array>
    const body = new ReadableStream<Uint8Array>({ start: c => { ctrl = c } })

    signal?.addEventListener('abort', () => {
        try { ctrl.error(new DOMException('aborted', 'AbortError')) } catch { /* already closed */ }
    })

    return {
        response: new Response(body, { status: 200, headers: { 'content-type': 'text/event-stream' } }),
        push: text => ctrl.enqueue(enc.encode(text)),
        end: () => ctrl.close(),
    }
}

const ev = (seq: number, over: Partial<FactoryEvent> = {}): FactoryEvent =>
    ({ seq, kind: 'run', src: 'factory', at: 1_700_000_000_000 + seq, ...over })

const frame = (e: FactoryEvent): string => `id: ${e.seq}\ndata: ${JSON.stringify(e)}\n\n`

interface Call {
    url: URL
    headers: Headers
    signal: AbortSignal | null | undefined
}

/**
 * fetch for /events and /events/list. Each connect takes the next entry of
 * `connects`: a stream the test drives, or a status to answer with. Past the end
 * of the list a connect hangs until aborted.
 */
const calls: Call[] = []
let connects: (MockStream | number | 'network')[] = []
let lists: { events: FactoryEvent[]; next: number }[] = []

beforeEach(() => {
    calls.length = 0
    connects = []
    lists = []
    auth.logout.mockClear()

    vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = new URL(String(input), 'https://www.vulnes.is')

        calls.push({ url, headers: new Headers(init?.headers), signal: init?.signal })

        if (url.pathname.endsWith('/events/list')) {
            const page = lists.shift() ?? { events: [], next: 0 }

            return new Response(JSON.stringify(page), { status: 200, headers: { 'content-type': 'application/json' } })
        }

        const next = connects.shift()

        if (next === 'network') throw new TypeError('network down')
        if (typeof next === 'number') return new Response('{"error":"x"}', { status: next })
        if (next) return next.response

        return new Promise<Response>((_resolve, reject) => {
            init?.signal?.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError')))
        })
    }))
})

afterEach(() => {
    resetFactoryEvents()
    vi.useRealTimers()
    vi.unstubAllGlobals()
})

const opens = (): Call[] => calls.filter(c => c.url.pathname.endsWith('/events'))
const lister = (): Call[] => calls.filter(c => c.url.pathname.endsWith('/events/list'))

// The next connect gets a stream the test drives. It has to be built inside
// fetch, because its abort handling needs the signal the composable passed.
const wired = (): { push: (t: string) => void; end: () => void } => {
    let pushFn: (t: string) => void = () => {}
    let endFn: () => void = () => {}

    vi.mocked(fetch).mockImplementationOnce(async (input, init) => {
        const url = new URL(String(input), 'https://www.vulnes.is')

        calls.push({ url, headers: new Headers(init?.headers), signal: init?.signal })

        const s = stream(init?.signal)

        pushFn = s.push
        endFn = s.end

        return s.response
    })

    return { push: t => pushFn(t), end: () => endFn() }
}

// ── property tests for parseSseFrame ────────────────────────────────────────
//
// A seeded generator drives the invariants below, so each run checks the same
// frames. `lineValue` covers the wire cases that matter: colons, one or more
// leading spaces, an empty value, and a value that itself begins with a colon.

const prng = (() => {
    let a = 0x9e3779b9 >>> 0

    return (): number => {
        a = (a + 0x6d2b79f5) | 0
        let t = Math.imul(a ^ (a >>> 15), 1 | a)

        t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t

        return ((t ^ (t >>> 14)) >>> 0) / 4294967296
    }
})()

const pick = <T>(list: T[]): T => list[Math.floor(prng() * list.length)]

const lineValue = (): string => pick(['', 'plain', ' leading', 'two  spaces', 'a:b', ':comment-ish', 'x:y:z', '{"a":"b:c"}'])

/** A frame with random fields; it always carries at least one data line. */
const randomFrame = (): string => {
    const lines: string[] = []

    if (prng() < 0.6) lines.push(`id: ${lineValue()}`)
    if (prng() < 0.6) lines.push(`event: ${lineValue()}`)
    const n = 1 + Math.floor(prng() * 3)

    for (let i = 0; i < n; i++) lines.push(`data: ${lineValue()}`)

    return lines.join('\n')
}

/** Serialize a parsed frame back to the wire form parseSseFrame reads. */
const serializeFrame = (frame: SseFrame): string => {
    const lines: string[] = []

    if (frame.id !== undefined) lines.push(`id: ${frame.id}`)
    if (frame.event !== undefined) lines.push(`event: ${frame.event}`)
    for (const line of frame.data.split('\n')) lines.push(`data: ${line}`)

    return lines.join('\n')
}

const GARBAGE = 'abcXYZ019: \n\t{}"[],.!?\\'
const randomGarbage = (): string => {
    let out = ''

    for (let i = 0, n = Math.floor(prng() * 40); i < n; i++) out += GARBAGE[Math.floor(prng() * GARBAGE.length)]

    return out
}

describe('parseSseFrame', () => {
    it('reads id, event and data', () => {
        expect(parseSseFrame('id: 7\nevent: ping\ndata: {}')).toEqual({ id: '7', event: 'ping', data: '{}' })
    })

    it('joins several data lines with a newline', () => {
        expect(parseSseFrame('data: a\ndata: b')).toEqual({ data: 'a\nb' })
    })

    it('drops comments and a frame with nothing in it', () => {
        expect(parseSseFrame(': keep-alive')).toBeNull()
        expect(parseSseFrame('')).toBeNull()
        expect(parseSseFrame(': c\ndata: x')).toEqual({ data: 'x' })
    })

    it('keeps a value that has a colon in it, and strips one leading space only', () => {
        expect(parseSseFrame('data:  {"a":"b:c"}')).toEqual({ data: ' {"a":"b:c"}' })
    })

    it('reads the same frame with comment lines, blank lines and unknown fields between its lines', () => {
        for (let i = 0; i < 200; i++) {
            const frame = randomFrame()
            const noisy = frame.split('\n').flatMap(line => [pick([': keepalive', '', 'retry: 1000', 'unknown: x']), line]).join('\n')

            expect(parseSseFrame(noisy), noisy).toEqual(parseSseFrame(frame))
        }
    })

    it('round-trips a parsed frame through its wire serialization', () => {
        for (let i = 0; i < 200; i++) {
            const parsed = parseSseFrame(randomFrame())

            expect(parsed).not.toBeNull()
            if (parsed) expect(parseSseFrame(serializeFrame(parsed))).toEqual(parsed)
        }
    })

    it('never throws on arbitrary strings', () => {
        for (let i = 0; i < 300; i++) {
            const s = randomGarbage()
            const parse = (): SseFrame | null => parseSseFrame(s)

            expect(parse).not.toThrow()

            const result = parse()

            expect(result === null || typeof result.data === 'string').toBe(true)
        }
    })

    it('returns null for a frame of only comments and empty lines', () => {
        for (let i = 0; i < 50; i++) {
            const lines: string[] = []

            for (let j = 0, n = Math.floor(prng() * 4); j < n; j++) lines.push(prng() < 0.5 ? '' : `: ${lineValue()}`)

            expect(parseSseFrame(lines.join('\n'))).toBeNull()
        }
        expect(parseSseFrame(': alone')).toBeNull()
        expect(parseSseFrame('\n\n')).toBeNull()
    })
})

describe('filters', () => {
    const e = ev(1, { kind: 'gate', src: 'webhook', run: 'r1', repo: 'payments-api' })

    it('match everything when empty', () => {
        expect(matchesFactoryFilter(e)).toBe(true)
        expect(matchesFactoryFilter(e, {})).toBe(true)
        expect(matchesFactoryFilter(e, { kind: [] })).toBe(true)
    })

    it('are any-of within a key and all-of across keys', () => {
        expect(matchesFactoryFilter(e, { kind: ['egress', 'gate'] })).toBe(true)
        expect(matchesFactoryFilter(e, { kind: 'egress' })).toBe(false)
        expect(matchesFactoryFilter(e, { kind: 'gate', run: 'r1' })).toBe(true)
        expect(matchesFactoryFilter(e, { kind: 'gate', run: 'r2' })).toBe(false)
    })

    it('do not match an event that lacks the subject', () => {
        expect(matchesFactoryFilter(e, { card: 'K-1' })).toBe(false)
    })

    it('leave a fact filter to the server: the stream does not take it, so it is not judged here', () => {
        expect(matchesFactoryFilter(e, { fact: ['vuln:CVE-1'] })).toBe(true)
        expect(matchesFactoryFilter(e, { kind: 'egress', fact: ['vuln:CVE-1'] })).toBe(false)
    })

    it('union to the narrowest filter that covers every subscriber', () => {
        expect(unionFactoryFilters([])).toEqual({})
        expect(unionFactoryFilters([{ run: 'a' }])).toEqual({ run: ['a'] })
        expect(unionFactoryFilters([{ run: 'a' }, { run: 'b' }])).toEqual({ run: ['a', 'b'] })
        expect(unionFactoryFilters([{ run: 'a', kind: 'gate' }, { run: 'b' }])).toEqual({ run: ['a', 'b'] })
        expect(unionFactoryFilters([{ run: 'a' }, { repo: 'x' }])).toEqual({})
        expect(unionFactoryFilters([{ run: 'a' }, {}])).toEqual({})
        expect(unionFactoryFilters([{ run: 'a' }, { run: 'a' }])).toEqual({ run: ['a'] })
    })

    it('become the query, with the cursor', () => {
        expect(factoryEventsQuery({ kind: ['a', 'b'], run: 'r1' }, 42, 100).toString())
            .toBe('kind=a%2Cb&run=r1&after=42&limit=100')
        expect(factoryEventsQuery({}).toString()).toBe('')
    })
})

// ── property tests: the union's contract, on generated filters and events ────
//
// `unionFactoryFilters` is documented as "a superset of each subscriber's
// matches, never a subset": whatever a subscriber accepts, the union accepts.
// These tests generate filters over the `FACTORY_EVENT_FILTER_KEYS` subject
// keys and matching/mismatching events around them, and check the invariant
// itself rather than fixed cases.

describe('the union of filters (property tests)', () => {
    // A deterministic generator, so a failure reproduces from its seed. Math.imul
    // keeps the multiply exact in 32 bits (a plain `*` overflows 2^53 and rounds).
    const rand = (seed: number) => {
        let state = seed

        return () => {
            state = (Math.imul(state, 1_103_515_245) + 12_345) & 0x7fffffff

            return state / 2_147_483_648
        }
    }

    const pick = <T>(r: () => number, items: readonly T[]): T => items[Math.floor(r() * items.length) % items.length]

    /** The value the base event has for one key, or `undefined` when it has none. */
    const value = (base: FactoryEvent, key: FactoryEventFilterKey): string | undefined => {
        if (key === 'needs') return base.payload?.needsHuman === true ? 'human' : undefined

        // Not judged client-side (matchesFactoryFilter skips it), so any value matches.
        if (key === 'fact') return 'vuln:CVE-1'

        const have = base[EVENT_KEY_OF[key]]

        return typeof have === 'string' ? have : undefined
    }

    /**
     * A filter with up to three keys of the subject ones. A key's values are
     * chosen against one base event: the values it actually has, so the filter
     * can match, and values it does not, so it can fail.
     */
    const genFilter = (r: () => number, base: FactoryEvent): FactoryEventFilter => {
        const chosen = new Set<FactoryEventFilterKey>()

        while (chosen.size < 1 + Math.floor(r() * 3)) chosen.add(pick(r, FACTORY_EVENT_FILTER_KEYS))

        const out: FactoryEventFilter = {}

        for (const key of chosen) {
            const have = value(base, key)
            const missing = `${key}-missing`
            const values = have === undefined || r() < 0.5 ? [missing] : [have]

            if (r() < 0.4) values.push(missing, `${key}-other`)
            if (r() < 0.3) values.push(have ?? missing)

            out[key] = values
        }

        for (const key of Object.keys(out) as FactoryEventFilterKey[]) {
            const seen = new Set<string>()
            const values = (Array.isArray(out[key]) ? out[key] : [out[key]]).filter(v => v && !seen.has(v as string) && seen.add(v as string))

            if (values.length) out[key] = values
            else delete out[key]
        }

        return out
    }

    /** One event per filter value, plus gaps the filters may leave open. */
    const genEvent = (r: () => number, n: number): FactoryEvent =>
        ev(n, {
            payload: r() < 0.5 ? { needsHuman: true } : undefined,
            ...Object.fromEntries((Object.keys(EVENT_KEY_OF) as (keyof typeof EVENT_KEY_OF)[])
                .map(k => [EVENT_KEY_OF[k], `${k}-${Math.floor(r() * 3)}`])),
        })

    it('accepts everything an input filter accepts: the union is a superset, never a subset', () => {
        let matched = 0
        let unmatched = 0

        for (let seed = 1; seed <= 200; seed++) {
            const r = rand(seed)
            const base = genEvent(r, seed)

            // Filters around one base event, so the cases where each one matches are reached.
            const filters = [genFilter(r, base), genFilter(r, base), genFilter(r, base)]
            const events = [base, genEvent(r, seed + 1000)]

            for (const f of filters) {
                for (const e of events) {
                    if (!matchesFactoryFilter(e, f)) {
                        unmatched++
                        continue
                    }

                    matched++
                    expect(matchesFactoryFilter(e, unionFactoryFilters(filters)), `seed ${seed}: union lost a match of ${JSON.stringify(f)}`).toBe(true)
                }
            }
        }

        // The generator reaches both sides, so the property is not checked vacuously.
        expect(matched).toBeGreaterThan(100)
        expect(unmatched).toBeGreaterThan(100)
    })

    it('is idempotent: unioning the union changes nothing', () => {
        for (let seed = 1; seed <= 200; seed++) {
            const r = rand(seed)
            const filters = [genFilter(r, genEvent(r, seed)), genFilter(r, genEvent(r, seed)), {}]

            const once = unionFactoryFilters(filters)

            expect(unionFactoryFilters([once]), `seed ${seed}`).toEqual(once)
        }
    })

    it('treats the empty filter as matching every generated event', () => {
        for (let seed = 1; seed <= 100; seed++) {
            const r = rand(seed)

            expect(matchesFactoryFilter(genEvent(r, seed), {})).toBe(true)
        }
    })

    it('keeps the union within the filter keys the API takes', () => {
        const r = rand(7)
        const filters = Array.from({ length: 3 }, () => genFilter(r, genEvent(r, 1)))
        const union = unionFactoryFilters(filters)

        for (const key of Object.keys(union)) expect(FACTORY_EVENT_FILTER_KEYS).toContain(key)
    })
})

describe('the shared connection', () => {
    it('opens one authorised stream and hands each subscriber its matching events', async () => {
        const wire = wired()
        const all: number[] = []
        const gates: number[] = []

        subscribeFactoryEvents({ onEvent: e => all.push(e.seq) })
        subscribeFactoryEvents({ filter: { kind: 'gate' }, onEvent: e => gates.push(e.seq) })

        await vi.waitFor(() => expect(opens()).toHaveLength(1))
        expect(opens()[0].headers.get('Authorization')).toBe('Bearer test.jwt.sig')
        expect(opens()[0].headers.get('Accept')).toBe('text/event-stream')
        expect(opens()[0].url.pathname).toBe('/api/site/v1/factory/events')
        expect(opens()[0].url.search).toBe('')

        wire.push(frame(ev(1, { kind: 'run' })) + frame(ev(2, { kind: 'gate' })))

        await vi.waitFor(() => expect(all).toEqual([1, 2]))
        expect(gates).toEqual([2])
        expect(opens()).toHaveLength(1)
        expect(factoryEventSubscriberCount()).toBe(2)
    })

    it('reports its state to a subscriber and the composable', async () => {
        const wire = wired()
        const states: string[] = []
        const events = useFactoryEvents()

        events.subscribe({ onEvent: () => {}, onState: s => states.push(s) })
        await vi.waitFor(() => expect(states).toContain('connecting'))
        expect(events.state.value).toBe('connecting')

        wire.push(': hello\n\n')
        await vi.waitFor(() => expect(events.state.value).toBe('streaming'))
        expect(states).toEqual(['idle', 'connecting', 'streaming'])
    })

    it('swallows pings and notes when the last one came', async () => {
        const wire = wired()
        const got: number[] = []
        const events = useFactoryEvents()

        events.subscribe({ onEvent: e => got.push(e.seq) })
        await vi.waitFor(() => expect(opens()).toHaveLength(1))
        expect(events.lastPingAt.value).toBe(0)

        wire.push('event: ping\ndata: {}\n\n: comment\n\ndata: {"type":"ping"}\n\n')
        await vi.waitFor(() => expect(events.lastPingAt.value).toBeGreaterThan(0))
        wire.push(frame(ev(5)))
        await vi.waitFor(() => expect(got).toEqual([5]))
        expect(events.lastSeq.value).toBe(5)
    })

    it('joins a frame split across chunks, CRLF line ends and a cursor only in id:', async () => {
        const wire = wired()
        const got: FactoryEvent[] = []

        subscribeFactoryEvents({ onEvent: e => got.push(e) })
        await vi.waitFor(() => expect(opens()).toHaveLength(1))

        const body = JSON.stringify({ kind: 'card', src: 'webhook', at: 1, card: 'K-1' })

        wire.push(`id: 9\r\ndata: ${body.slice(0, 10)}`)
        wire.push(`${body.slice(10)}\r\n\r`)
        wire.push('\n')

        await vi.waitFor(() => expect(got).toHaveLength(1))
        expect(got[0]).toMatchObject({ seq: 9, kind: 'card', card: 'K-1' })
    })

    it('ignores a frame that is not JSON or not an event', async () => {
        const wire = wired()
        const got: number[] = []

        subscribeFactoryEvents({ onEvent: e => got.push(e.seq) })
        await vi.waitFor(() => expect(opens()).toHaveLength(1))

        wire.push('data: not json\n\ndata: 42\n\ndata: {"nokind":true}\n\n')
        wire.push(frame(ev(3)))
        await vi.waitFor(() => expect(got).toEqual([3]))
    })

    it('does not let a failing subscriber starve the others', async () => {
        const wire = wired()
        const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
        const got: number[] = []

        subscribeFactoryEvents({ onEvent: () => { throw new Error('boom') } })
        subscribeFactoryEvents({ onEvent: e => got.push(e.seq) })
        await vi.waitFor(() => expect(opens()).toHaveLength(1))

        wire.push(frame(ev(1)))
        await vi.waitFor(() => expect(got).toEqual([1]))
        spy.mockRestore()
    })

    it('asks the server only for the union of the filters, and widens it when one joins', async () => {
        const first = wired()

        subscribeFactoryEvents({ filter: { run: 'r1' }, onEvent: () => {} })
        await vi.waitFor(() => expect(opens()).toHaveLength(1))
        expect(opens()[0].url.search).toBe('?run=r1')

        first.push(frame(ev(4, { run: 'r1' })))
        await new Promise(resolve => setTimeout(resolve, 0))

        const second = wired()

        subscribeFactoryEvents({ filter: { run: 'r2' }, onEvent: () => {} })
        await vi.waitFor(() => expect(opens()).toHaveLength(2))
        expect(opens()[1].url.searchParams.get('run')).toBe('r1,r2')
        expect(opens()[1].url.searchParams.get('after')).toBe('4')
        expect(opens()[1].headers.get('Last-Event-ID')).toBe('4')
        expect(opens()[0].signal?.aborted).toBe(true)
        void second
    })

    it('opens from the first subscriber\'s cursor', async () => {
        wired()
        subscribeFactoryEvents({ after: 120, onEvent: () => {} })

        await vi.waitFor(() => expect(opens()).toHaveLength(1))
        expect(opens()[0].url.searchParams.get('after')).toBe('120')
        expect(opens()[0].headers.get('Last-Event-ID')).toBe('120')
    })

    it('resumes after a dropped stream from the last event it saw, without repeating one', async () => {
        vi.useFakeTimers()

        const first = wired()
        const got: number[] = []

        subscribeFactoryEvents({ onEvent: e => got.push(e.seq) })
        await vi.advanceTimersByTimeAsync(0)
        first.push(frame(ev(1)) + frame(ev(2)))
        await vi.advanceTimersByTimeAsync(0)
        expect(got).toEqual([1, 2])

        const second = wired()

        first.end()
        await vi.advanceTimersByTimeAsync(250)
        expect(opens()).toHaveLength(2)
        expect(opens()[1].url.searchParams.get('after')).toBe('2')
        expect(opens()[1].headers.get('Last-Event-ID')).toBe('2')

        second.push(frame(ev(2)) + frame(ev(3)))
        await vi.advanceTimersByTimeAsync(0)
        expect(got).toEqual([1, 2, 3])
    })

    it('treats the server\'s forced reconnect as routine, not as a failure', async () => {
        vi.useFakeTimers()

        const first = wired()

        subscribeFactoryEvents({ onEvent: () => {} })
        await vi.advanceTimersByTimeAsync(0)
        wired()
        first.push('event: reconnect\ndata: {}\n\n')
        await vi.advanceTimersByTimeAsync(0)
        await vi.advanceTimersByTimeAsync(250)

        expect(opens()).toHaveLength(2)
        expect(lister()).toHaveLength(0)
    })
})

describe('late events, gaps and dead connections', () => {
    it('delivers an event whose sequence is below the newest, because commit order is not sequence order', async () => {
        vi.useFakeTimers()

        const s = wired()
        const got: number[] = []

        subscribeFactoryEvents({ onEvent: e => got.push(e.seq) })
        await vi.advanceTimersByTimeAsync(0)
        s.push(frame(ev(10)) + frame(ev(12)) + frame(ev(11)))
        await vi.advanceTimersByTimeAsync(0)
        expect(got).toEqual([10, 12, 11])

        // a repeat is still dropped, whichever side of the newest it falls on
        s.push(frame(ev(11)) + frame(ev(12)) + frame(ev(13)))
        await vi.advanceTimersByTimeAsync(0)
        expect(got).toEqual([10, 12, 11, 13])
    })

    it('keeps the highest sequence as the resume point after a late event', async () => {
        vi.useFakeTimers()

        const first = wired()

        subscribeFactoryEvents({ onEvent: () => {} })
        await vi.advanceTimersByTimeAsync(0)
        first.push(frame(ev(20)) + frame(ev(18)))
        await vi.advanceTimersByTimeAsync(0)
        wired()
        first.end()
        await vi.advanceTimersByTimeAsync(250)
        expect(opens()[1].url.searchParams.get('after')).toBe('20')
    })

    it('reads the reason and cursor off a reconnect frame', () => {
        expect(readReconnect('{"reason":"gap","after":40}')).toEqual({ reason: 'gap', after: 40 })
        expect(readReconnect('{"reason":"rotate"}')).toEqual({ reason: 'rotate', after: 0 })
        expect(readReconnect('{}')).toEqual({ reason: '', after: 0 })
        expect(readReconnect('not json')).toEqual({ reason: '', after: 0 })
    })

    it('moves the cursor to the gap frame\'s point, backfills from the list and waits before reconnecting', async () => {
        vi.useFakeTimers()
        lists = [{ events: [ev(7), ev(6)], next: 0 }]

        const first = wired()
        const got: number[] = []

        subscribeFactoryEvents({ onEvent: e => got.push(e.seq) })
        await vi.advanceTimersByTimeAsync(0)
        first.push(frame(ev(5)))
        await vi.advanceTimersByTimeAsync(0)
        first.push('event: reconnect\ndata: {"reason":"gap","after":9}\n\n')
        await vi.advanceTimersByTimeAsync(0)

        // the events between the old cursor and the gap are read, oldest first
        expect(lister()).toHaveLength(1)
        expect(lister()[0].url.searchParams.get('after')).toBe('5')
        expect(got).toEqual([5, 6, 7])

        // no tight loop: the reconnect waits a second, not 250 ms, and resumes from the gap's point
        wired()
        await vi.advanceTimersByTimeAsync(250)
        expect(opens()).toHaveLength(1)
        await vi.advanceTimersByTimeAsync(800)
        expect(opens()).toHaveLength(2)
        expect(opens()[1].url.searchParams.get('after')).toBe('9')
    })

    it('backs off longer for each gap in a row', async () => {
        vi.useFakeTimers()

        const a = wired()

        subscribeFactoryEvents({ onEvent: () => {} })
        await vi.advanceTimersByTimeAsync(0)
        a.push('event: reconnect\ndata: {"reason":"gap","after":3}\n\n')
        await vi.advanceTimersByTimeAsync(0)

        const b = wired()

        await vi.advanceTimersByTimeAsync(1000)
        expect(opens()).toHaveLength(2)
        b.push('event: reconnect\ndata: {"reason":"gap","after":4}\n\n')
        await vi.advanceTimersByTimeAsync(0)
        wired()
        await vi.advanceTimersByTimeAsync(1900)
        expect(opens()).toHaveLength(2)
        await vi.advanceTimersByTimeAsync(200)
        expect(opens()).toHaveLength(3)
    })

    it('forgets the gaps once an event comes, so a later rotation reconnects at once', async () => {
        vi.useFakeTimers()

        const a = wired()

        subscribeFactoryEvents({ onEvent: () => {} })
        await vi.advanceTimersByTimeAsync(0)
        a.push('event: reconnect\ndata: {"reason":"gap","after":3}\n\n')
        await vi.advanceTimersByTimeAsync(0)

        const b = wired()

        await vi.advanceTimersByTimeAsync(1000)
        b.push(frame(ev(4)))
        await vi.advanceTimersByTimeAsync(0)
        wired()
        b.push('event: reconnect\ndata: {"reason":"rotate"}\n\n')
        await vi.advanceTimersByTimeAsync(300)
        expect(opens()).toHaveLength(3)
    })

    it('aborts and reconnects a stream that has sent nothing for 20 seconds', async () => {
        vi.useFakeTimers()

        const first = wired()

        subscribeFactoryEvents({ onEvent: () => {} })
        await vi.advanceTimersByTimeAsync(0)
        first.push(frame(ev(1)))
        await vi.advanceTimersByTimeAsync(0)
        wired()
        await vi.advanceTimersByTimeAsync(19_000)
        expect(opens()).toHaveLength(1)
        await vi.advanceTimersByTimeAsync(1500)
        expect(opens()).toHaveLength(2)
        expect(opens()[1].url.searchParams.get('after')).toBe('1')
    })

    it('does not time out a stream that keeps pinging', async () => {
        vi.useFakeTimers()

        const first = wired()

        subscribeFactoryEvents({ onEvent: () => {} })
        await vi.advanceTimersByTimeAsync(0)
        for (let i = 0; i < 4; i++) {
            first.push('event: ping\ndata: {"ts":1}\n\n')
            await vi.advanceTimersByTimeAsync(15_000)
        }
        expect(opens()).toHaveLength(1)
    })

    it('matches a card key and a repository without regard to case, as the server does', () => {
        const e = ev(1, { card: 'K-7F21', repo: 'Acme/Payments-API' })

        expect(matchesFactoryFilter(e, { card: 'k-7f21' })).toBe(true)
        expect(matchesFactoryFilter(e, { repo: 'acme/payments-api' })).toBe(true)
        expect(matchesFactoryFilter(e, { repo: 'payments-api' })).toBe(true)
        expect(matchesFactoryFilter(e, { run: 'x' })).toBe(false)
        expect(matchesFactoryFilter(ev(2, { src: 'mirror' }), { src: 'mirror' })).toBe(true)
    })
})

describe('when the stream will not open', () => {
    it('signs the user out on a 401 and does not retry', async () => {
        vi.useFakeTimers()
        connects.push(401)

        const states: string[] = []

        subscribeFactoryEvents({ onEvent: () => {}, onState: s => states.push(s) })
        await vi.advanceTimersByTimeAsync(0)

        expect(auth.logout).toHaveBeenCalledTimes(1)
        expect(states.at(-1)).toBe('closed')

        await vi.advanceTimersByTimeAsync(120_000)
        expect(opens()).toHaveLength(1)
        expect(lister()).toHaveLength(0)
    })

    it('backs off exponentially to a ceiling of 30 seconds', async () => {
        vi.useFakeTimers()
        connects.push('network', 'network', 'network', 'network', 'network', 'network', 'network')

        subscribeFactoryEvents({ onEvent: () => {} })
        await vi.advanceTimersByTimeAsync(0)
        expect(opens()).toHaveLength(1)

        // failure n waits min(30s, 1s * 2^n) before the next try
        for (const [n, wait] of [[1, 2000], [2, 4000], [3, 8000], [4, 16_000], [5, 30_000], [6, 30_000]] as const) {
            await vi.advanceTimersByTimeAsync(wait - 1)
            expect(opens(), `try ${n + 1} came early`).toHaveLength(n)
            await vi.advanceTimersByTimeAsync(1)
            expect(opens(), `try ${n + 1} did not come`).toHaveLength(n + 1)
        }
    })

    it('falls back to polling the list after two failed connects, from its cursor', async () => {
        vi.useFakeTimers()
        connects.push('network', 500)
        lists.push({ events: [ev(7, { run: 'r1' }), ev(8, { run: 'r1' })], next: 8 }, { events: [ev(9, { run: 'r1' })], next: 9 })

        const got: number[] = []
        const states: string[] = []

        subscribeFactoryEvents({ filter: { run: 'r1' }, onEvent: e => got.push(e.seq), onState: s => states.push(s) })
        await vi.advanceTimersByTimeAsync(0)
        expect(states.at(-1)).toBe('connecting')
        expect(lister()).toHaveLength(0)

        await vi.advanceTimersByTimeAsync(2000)
        expect(opens()).toHaveLength(2)
        expect(states.at(-1)).toBe('polling')
        expect(lister()).toHaveLength(1)
        expect(lister()[0].url.pathname).toBe('/api/site/v1/factory/events/list')
        expect(lister()[0].url.searchParams.get('run')).toBe('r1')
        expect(lister()[0].url.searchParams.has('after')).toBe(false)
        expect(lister()[0].headers.get('Authorization')).toBe('Bearer test.jwt.sig')
        await vi.advanceTimersByTimeAsync(0)
        expect(got).toEqual([7, 8])

        await vi.advanceTimersByTimeAsync(5000)
        await vi.advanceTimersByTimeAsync(0)
        expect(lister()[1].url.searchParams.get('after')).toBe('8')
        expect(got).toEqual([7, 8, 9])
    })

    it('goes back to streaming and stops polling when the stream returns', async () => {
        vi.useFakeTimers()
        connects.push('network', 'network')

        const got: number[] = []
        const states: string[] = []

        subscribeFactoryEvents({ onEvent: e => got.push(e.seq), onState: s => states.push(s) })
        await vi.advanceTimersByTimeAsync(2000)
        expect(states.at(-1)).toBe('polling')

        const wire = wired()

        await vi.advanceTimersByTimeAsync(4000)
        wire.push(frame(ev(1)))
        await vi.advanceTimersByTimeAsync(0)
        expect(states.at(-1)).toBe('streaming')
        expect(got).toEqual([1])

        const before = lister().length

        await vi.advanceTimersByTimeAsync(60_000)
        expect(lister()).toHaveLength(before)
    })

    it('signs the user out when polling meets a 401', async () => {
        vi.useFakeTimers()
        vi.mocked(fetch).mockImplementation(async (input, init) => {
            const url = new URL(String(input), 'https://www.vulnes.is')

            calls.push({ url, headers: new Headers(init?.headers), signal: init?.signal })

            if (url.pathname.endsWith('/events/list')) return new Response('{}', { status: 401 })

            throw new TypeError('network down')
        })

        const states: string[] = []

        subscribeFactoryEvents({ onEvent: () => {}, onState: s => states.push(s) })
        await vi.advanceTimersByTimeAsync(2000)

        expect(auth.logout).toHaveBeenCalledTimes(1)
        expect(states.at(-1)).toBe('closed')
    })
})

describe('leaving the stream', () => {
    it('closes the connection once the last subscriber has gone and the grace has passed', async () => {
        vi.useFakeTimers()

        const wire = wired()
        const off1 = subscribeFactoryEvents({ onEvent: () => {} })
        const off2 = subscribeFactoryEvents({ onEvent: () => {} })

        await vi.advanceTimersByTimeAsync(0)
        wire.push(': hi\n\n')
        await vi.advanceTimersByTimeAsync(0)
        expect(factoryEventSubscriberCount()).toBe(2)

        off1()
        off1()
        expect(factoryEventSubscriberCount()).toBe(1)
        await vi.advanceTimersByTimeAsync(10_000)
        expect(opens()[0].signal?.aborted).toBe(false)

        off2()
        expect(factoryEventSubscriberCount()).toBe(0)
        expect(opens()[0].signal?.aborted).toBe(false)
        await vi.advanceTimersByTimeAsync(3000)
        expect(opens()[0].signal?.aborted).toBe(true)

        await vi.advanceTimersByTimeAsync(120_000)
        expect(opens()).toHaveLength(1)
    })

    it('keeps the open stream for the next page when it mounts inside the grace', async () => {
        vi.useFakeTimers()

        const wire = wired()
        const got: number[] = []
        const off = subscribeFactoryEvents({ onEvent: () => {} })

        await vi.advanceTimersByTimeAsync(0)
        wire.push(frame(ev(1)))
        await vi.advanceTimersByTimeAsync(0)
        off()
        await vi.advanceTimersByTimeAsync(1000)

        subscribeFactoryEvents({ onEvent: e => got.push(e.seq) })
        await vi.advanceTimersByTimeAsync(10_000)

        expect(opens()).toHaveLength(1)
        expect(opens()[0].signal?.aborted).toBe(false)

        wire.push(frame(ev(2)))
        await vi.advanceTimersByTimeAsync(0)
        expect(got).toEqual([2])
    })

    it('starts over from now after a full close', async () => {
        vi.useFakeTimers()

        const wire = wired()
        const off = subscribeFactoryEvents({ onEvent: () => {} })

        await vi.advanceTimersByTimeAsync(0)
        wire.push(frame(ev(1)))
        await vi.advanceTimersByTimeAsync(0)
        off()
        await vi.advanceTimersByTimeAsync(3000)

        wired()
        subscribeFactoryEvents({ onEvent: () => {} })
        await vi.advanceTimersByTimeAsync(0)

        expect(opens()).toHaveLength(2)
        expect(opens()[1].url.searchParams.has('after')).toBe(false)
    })

    it('ends the composable\'s subscriptions with the scope that made them', async () => {
        wired()

        const scope = effectScope()

        scope.run(() => {
            const { subscribe } = useFactoryEvents()

            subscribe({ onEvent: () => {} })
            subscribe({ onEvent: () => {} })
        })
        await vi.waitFor(() => expect(opens()).toHaveLength(1))
        expect(factoryEventSubscriberCount()).toBe(2)

        scope.stop()
        expect(factoryEventSubscriberCount()).toBe(0)
    })
})

describe('the backfill list', () => {
    it('asks /events/list with the filter and cursor, signed in', async () => {
        lists.push({ events: [ev(3)], next: 3 })

        const res = await useFactoryEvents().list({ run: 'r1', kind: ['gate', 'run'] }, { after: 2, limit: 50 })

        expect(res.data).toEqual({ events: [ev(3)], next: 3, before: 0, more: false, head: 3 })
        expect(lister()[0].url.search).toBe('?kind=gate%2Crun&run=r1&after=2&limit=50')
        expect(lister()[0].headers.get('Authorization')).toBe('Bearer test.jwt.sig')
    })

    it('reports an error, and a missing endpoint, without throwing', async () => {
        vi.mocked(fetch).mockResolvedValueOnce(new Response('{}', { status: 404 }))
        expect(await useFactoryEvents().list()).toEqual({ error: 'HTTP 404', notFound: true })

        vi.mocked(fetch).mockRejectedValueOnce(new TypeError('offline'))
        expect(await useFactoryEvents().list()).toEqual({ error: 'offline' })
    })

    it('signs the user out on a 401', async () => {
        vi.mocked(fetch).mockResolvedValueOnce(new Response('{}', { status: 401 }))

        expect(await useFactoryEvents().list()).toEqual({ error: 'Session expired' })
        expect(auth.logout).toHaveBeenCalled()
    })
})

describe('the API envelope', () => {
    const wire = {
        eventSeq: 48113,
        ts: 1792661531000,
        kind: 'decision',
        src: 'factory',
        subject: { wf: 'patch-train', run: 'run_8812', repo: 'acme-platform/payments-api', card: 'K-7f21', session: '5a2c' },
        msg: 'node=worth_patching out=patch_now',
        payload: { type: 'decided', needsHuman: false },
    }

    it('flattens eventSeq, ts and subject into the shape pages read', () => {
        expect(normalizeFactoryEvent(wire)).toEqual({
            seq: 48113,
            at: 1792661531000,
            kind: 'decision',
            src: 'factory',
            wf: 'patch-train',
            run: 'run_8812',
            repo: 'acme-platform/payments-api',
            card: 'K-7f21',
            session: '5a2c',
            msg: 'node=worth_patching out=patch_now',
            payload: { type: 'decided', needsHuman: false },
        })
    })

    it('still accepts the flat form, and drops what is not an event', () => {
        expect(normalizeFactoryEvent({ seq: 4, at: 9, kind: 'run', src: 'factory', run: 'r1' })).toEqual({ seq: 4, at: 9, kind: 'run', src: 'factory', run: 'r1' })
        expect(normalizeFactoryEvent({ ts: 1 })).toBeNull()
        expect(normalizeFactoryEvent(null)).toBeNull()
    })

    it('reads items, before and more from a list', () => {
        const res = parseFactoryEventsList({ items: [wire], before: 48013, more: true, head: 48113, source: 'factory', asOf: 5 })

        expect(res.events[0].run).toBe('run_8812')
        expect(res).toMatchObject({ before: 48013, more: true, head: 48113, source: 'factory', asOf: 5, next: 0 })
    })

    it('filters on subject keys the wire nests, and on needs=human', () => {
        const evt = normalizeFactoryEvent(wire) as FactoryEvent

        expect(matchesFactoryFilter(evt, { run: 'run_8812', session: '5a2c' })).toBe(true)
        expect(matchesFactoryFilter(evt, { run: 'run_1' })).toBe(false)
        expect(matchesFactoryFilter(evt, { repo: 'payments-api' })).toBe(true)
        expect(matchesFactoryFilter(evt, { needs: 'human' })).toBe(false)
        expect(matchesFactoryFilter({ ...evt, payload: { needsHuman: true } }, { needs: 'human' })).toBe(true)
    })

    it('adds the list-only parameters to the query', () => {
        const qs = factoryEventsQuery({ kind: 'gate' }, undefined, 100, { before: 90, around: 'sha256:ab', from: 1, to: 2 })

        expect(qs.toString()).toBe('kind=gate&limit=100&before=90&around=sha256%3Aab&from=1&to=2')
    })

    it('delivers an event streamed with the API envelope to a subscriber filtered on its run', async () => {
        const got: number[] = []
        const s = wired()

        const stop = subscribeFactoryEvents({ filter: { run: 'run_8812' }, onEvent: e => { got.push(e.seq) } })

        await vi.waitFor(() => expect(opens()).toHaveLength(1))
        s.push(`id: 48113\nevent: event\ndata: ${JSON.stringify(wire)}\n\n`)
        await vi.waitFor(() => expect(got).toEqual([48113]))
        stop()
    })
})
