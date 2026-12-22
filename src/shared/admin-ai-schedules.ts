// The schedules of the processors that exist only to run inference (.repo/admin-ai-switches.md "Schedules"). Saving a
// switch also turns these EventBridge schedules on or off: a processor is scheduled while any platform that can serve it
// is on (one that decides through System One falls back to Jev, so it needs Cloudflare AI or TypeSafe AI). The switch
// itself stays the authority: a processor still skips per inference if its schedule could not be updated.

export type AiSchedulePlatform = `cloudflare` | `typesafe`

export interface AiSchedule {
    name: string
    platforms: AiSchedulePlatform[]

    /** What the switches say the schedule should be. */
    expected: `ENABLED` | `DISABLED`

    /** What EventBridge holds now; empty when it could not be read. */
    actual: `ENABLED` | `DISABLED` | ``
    drift: boolean
    error?: string
}

export interface AiSchedulesResponse {
    schedules: AiSchedule[]
}

const PLATFORM_WORD: Record<AiSchedulePlatform, string> = { cloudflare: `Cloudflare AI`, typesafe: `TypeSafe AI` }

/** What serves a processor, as a person reads it: "Cloudflare AI or TypeSafe AI". */
export const platformsText = (platforms: readonly AiSchedulePlatform[]): string => platforms.map(p => PLATFORM_WORD[p] ?? p).join(` or `)

/** The schedules from a response, or none when the answer has no list. */
export const schedulesFrom = (raw: { schedules?: (AiSchedule | null | Record<string, string | number | boolean>)[] } | null | undefined): AiSchedule[] => {
    const list = raw?.schedules

    return Array.isArray(list) ? list.filter((s): s is AiSchedule => !!s && typeof (s as AiSchedule).name === `string`) : []
}

/** The state word of a row, and whether it needs attention. */
export const scheduleState = (s: AiSchedule): { text: string; tone: `ok` | `warn` | `err` } => {
    if (s.error) return { text: `Could not update: ${s.error}`, tone: `err` }
    if (!s.actual) return { text: `Unknown`, tone: `warn` }
    if (s.drift) return { text: `${s.actual === `ENABLED` ? `On` : `Off`}, should be ${s.expected === `ENABLED` ? `on` : `off`}`, tone: `warn` }

    return { text: s.actual === `ENABLED` ? `On` : `Off`, tone: `ok` }
}

/** Whether any row needs a resync. */
export const anyDrift = (list: readonly AiSchedule[]): boolean => list.some(s => s.drift || !!s.error)

/**
 * What the website Worker found when it read the switches (GET /api/call/admin/switch-read). The Worker asks the site
 * API with CALL_INTERNAL_TOKEN; when that fails it treats both switches as off, so Strix Call, Strix Smart and Fast and
 * Clef stop there even while this page shows them on.
 */
export type WorkerSwitchRead =
    | { reads: `ok`; cloudflareAi: boolean; typesafeAi: boolean }
    | { reads: `no_token` }
    | { reads: `refused`; status: number }
    | { reads: `failed`; status?: number }

/** The probe from the Worker's answer, or null when there is none. */
export const workerReadFrom = (raw: { probe?: unknown } | null | undefined): WorkerSwitchRead | null => {
    const p = raw?.probe as Partial<WorkerSwitchRead> | undefined
    if (!p || typeof p !== `object`) return null
    if (p.reads === `ok`) {
        const ok = p as { cloudflareAi?: unknown; typesafeAi?: unknown }

        return typeof ok.cloudflareAi === `boolean` && typeof ok.typesafeAi === `boolean` ? { reads: `ok`, cloudflareAi: ok.cloudflareAi, typesafeAi: ok.typesafeAi } : null
    }
    if (p.reads === `no_token`) return { reads: `no_token` }
    if (p.reads === `refused`) return { reads: `refused`, status: Number((p as { status?: unknown }).status) || 0 }
    if (p.reads === `failed`) {
        const s = Number((p as { status?: unknown }).status)

        return Number.isFinite(s) && s > 0 ? { reads: `failed`, status: s } : { reads: `failed` }
    }

    return null
}

const onOff = (on: boolean): string => (on ? `on` : `off`)

/** The Worker row: what it reads, its tone, and what to do about a failure. */
export const workerReadState = (p: WorkerSwitchRead | null): { text: string; tone: `ok` | `warn` | `err`; fix?: string } => {
    if (!p) return { text: `Not checked`, tone: `warn`, fix: `Resync checks it again.` }
    if (p.reads === `ok`) return { text: `Reads the switches: Cloudflare AI ${onOff(p.cloudflareAi)}, TypeSafe AI ${onOff(p.typesafeAi)}`, tone: `ok` }
    if (p.reads === `no_token`) {
        return {
            text: `Cannot read the switches, so it treats both as off`,
            tone: `err`,
            fix: `The Worker has no CALL_INTERNAL_TOKEN. Set it to the site API's value (wrangler secret put CALL_INTERNAL_TOKEN), then Resync.`,
        }
    }
    if (p.reads === `refused`) {
        return {
            text: `The site API refused its token${p.status ? ` (HTTP ${p.status})` : ``}, so it treats both switches as off`,
            tone: `err`,
            fix: `CALL_INTERNAL_TOKEN on the Worker does not match the site API's. Set the same value on both, then Resync.`,
        }
    }

    return {
        text: `The site API did not answer properly${p.status ? ` (HTTP ${p.status})` : ``}, so it treats both switches as off`,
        tone: `warn`,
        fix: `Resync to try again.`,
    }
}
