// The Software Factory event as pages read it, and the one rule that flattens
// the wire form into it. Kept apart from the stream composable
// (src/composables/useFactoryEvents.ts, which re-exports all of this) so the
// rule modules that classify events (factory-cockpit.ts, factory-events.ts) load
// in the Strix Call Worker without Vue, Pinia or the auth store.

/** Where an event came from: the data-plane tier it arrived on. */
export type FactoryEventSrc = 'webhook' | 'posture' | 'mirror' | 's3' | 'api' | 'factory'

/**
 * One row of the stream. `seq` is the tenant's event sequence and the SSE `id:`;
 * it is the cursor. The subject keys are the ones an event page can filter on.
 * `msg` is a one-line rendering the API composes; `payload` is the raw body.
 */
export interface FactoryEvent {
    seq: number
    kind: string
    src: FactoryEventSrc | string
    at: number
    run?: string
    card?: string
    agent?: string
    crew?: string
    repo?: string
    host?: string
    wf?: string
    session?: string
    budget?: string
    node?: string
    step?: string
    model?: string
    setting?: string
    installation?: string
    fw?: string
    msg?: string
    payload?: Record<string, unknown>
}

/**
 * The event as the API writes it (docs/factory.md section 3.1): `eventSeq`, `ts`
 * and a `subject` object. The flat form above is what pages read, so every event
 * is normalised once on arrival. Either spelling is accepted, which also keeps an
 * older flat payload working.
 */
export interface FactoryWireEvent {
    eventSeq?: number
    seq?: number
    ts?: number
    at?: number
    kind?: string
    src?: string
    subject?: Record<string, string | undefined>
    msg?: string
    payload?: Record<string, unknown>
    type?: string
    [key: string]: unknown
}

/** The subject keys an event can carry, all optional strings. */
export const FACTORY_SUBJECT_KEYS = [
    'wf', 'run', 'repo', 'card', 'node', 'step', 'agent', 'crew', 'host', 'session', 'model', 'budget', 'setting', 'installation', 'fw',
] as const

const text = (v: unknown): string | undefined => (typeof v === 'string' && v ? v : undefined)

/** Flatten a wire event into the shape pages use; null when it is not an event at all. */
export const normalizeFactoryEvent = (raw: FactoryWireEvent | null | undefined): FactoryEvent | null => {
    if (!raw || typeof raw !== 'object' || typeof raw.kind !== 'string') return null

    const evt: FactoryEvent = {
        seq: Number(raw.eventSeq ?? raw.seq ?? 0) || 0,
        kind: raw.kind,
        src: text(raw.src) ?? 'factory',
        at: Number(raw.ts ?? raw.at ?? 0) || 0,
    }

    for (const key of FACTORY_SUBJECT_KEYS) {
        const value = text(raw.subject?.[key]) ?? text(raw[key])

        if (value) evt[key] = value
    }

    const msg = text(raw.msg)

    if (msg) evt.msg = msg
    if (raw.payload && typeof raw.payload === 'object') evt.payload = raw.payload

    return evt
}
