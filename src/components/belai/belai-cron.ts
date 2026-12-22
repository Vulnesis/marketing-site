// Cron for scheduled agents, in the dialect Belai's own parser reads
// (belai internal/cron): five fields (minute hour day-of-month month
// day-of-week) with lists, ranges and steps, or @hourly, @daily, @weekly and
// @monthly. No names (MON, JAN) and no seconds. Day-of-week is 0 to 7, with 7
// meaning Sunday, and when both day fields are restricted a day matching
// either one counts.
//
// The host is the authority and runs in its own local time. The page only uses
// this to give a quick answer and to preview the next runs, so every time here
// is a wall-clock time held in the UTC fields of a Date: no time zone and no
// daylight saving enter the arithmetic, and the preview reads the same in every
// browser.

export interface CronSpec {
    minute: Set<number>
    hour: Set<number>
    dom: Set<number>
    month: Set<number>
    dow: Set<number>
    domStar: boolean
    dowStar: boolean
}

export type CronParse = { ok: true; spec: CronSpec } | { ok: false; error: string }

const MACROS: Record<string, string> = {
    '@hourly': '0 * * * *',
    '@daily': '0 0 * * *',
    '@weekly': '0 0 * * 0',
    '@monthly': '0 0 1 * *',
}

/** The longest expression the API accepts. */
export const CRON_MAX = 100

const NUMBER = /^\d+$/

const parseField = (spec: string, lo: number, hi: number): Set<number> | string => {
    const out = new Set<number>()

    for (const raw of spec.split(',')) {
        let part = raw
        let step = 1
        const slash = part.indexOf('/')
        if (slash >= 0) {
            const st = part.slice(slash + 1)
            if (!NUMBER.test(st) || Number(st) <= 0) return `bad step "${raw}"`
            step = Number(st)
            part = part.slice(0, slash)
        }
        let from = lo
        let to = hi
        if (part === '*') {
            // the whole range
        } else if (part.includes('-')) {
            const [a, b] = part.split('-')
            if (!NUMBER.test(a ?? '') || !NUMBER.test(b ?? '') || Number(a) > Number(b)) return `bad range "${part}"`
            from = Number(a)
            to = Number(b)
        } else {
            if (!NUMBER.test(part)) return `bad value "${part}"`
            from = Number(part)
            to = step > 1 ? hi : from
        }
        if (from < lo || to > hi) return `"${part}" is outside ${lo}-${hi}`
        for (let v = from; v <= to; v += step) out.add(v)
    }

    return out
}

/** Parse an expression the way the host does, or say what is wrong. */
export const parseCron = (expr: string): CronParse => {
    const trimmed = expr.trim()
    if (!trimmed) return { ok: false, error: 'Enter a cron expression.' }
    if (trimmed.length > CRON_MAX) return { ok: false, error: `At most ${CRON_MAX} characters.` }
    const f = (MACROS[trimmed.toLowerCase()] ?? trimmed).split(/\s+/)
    if (f.length !== 5) return { ok: false, error: `Five fields are needed (minute hour day-of-month month day-of-week), not ${f.length}.` }

    const names = ['minute', 'hour', 'day of month', 'month', 'day of week']
    const bounds: [number, number][] = [[0, 59], [0, 23], [1, 31], [1, 12], [0, 7]]
    const sets: Set<number>[] = []
    for (let i = 0; i < 5; i++) {
        const got = parseField(f[i], bounds[i][0], bounds[i][1])
        if (typeof got === 'string') return { ok: false, error: `The ${names[i]} field: ${got}.` }
        sets.push(got)
    }
    if (sets[4].has(7)) sets[4].add(0)

    return {
        ok: true,
        spec: { minute: sets[0], hour: sets[1], dom: sets[2], month: sets[3], dow: sets[4], domStar: f[2] === '*', dowStar: f[4] === '*' },
    }
}

const dayMatches = (s: CronSpec, t: Date): boolean => {
    const d = s.dom.has(t.getUTCDate())
    const w = s.dow.has(t.getUTCDay())
    if (s.domStar && s.dowStar) return true
    if (s.domStar) return w
    if (s.dowStar) return d

    return d || w
}

const MINUTE = 60_000

/** The first matching minute strictly after `from`, or null when none comes in four years. */
export const nextRun = (s: CronSpec, from: Date): Date | null => {
    let t = new Date(Math.floor(from.getTime() / MINUTE) * MINUTE + MINUTE)
    const limit = new Date(Date.UTC(t.getUTCFullYear() + 4, t.getUTCMonth(), t.getUTCDate()))

    while (t < limit) {
        if (!s.month.has(t.getUTCMonth() + 1)) {
            t = new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth() + 1, 1))
            continue
        }
        if (!dayMatches(s, t)) {
            t = new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate() + 1))
            continue
        }
        if (!s.hour.has(t.getUTCHours())) {
            t = new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate(), t.getUTCHours() + 1))
            continue
        }
        if (!s.minute.has(t.getUTCMinutes())) {
            t = new Date(t.getTime() + MINUTE)
            continue
        }

        return t
    }

    return null
}

/** The next `count` runs after `from`, as wall-clock times in the UTC fields. */
export const nextRuns = (expr: string, from: Date, count: number): Date[] => {
    const p = parseCron(expr)
    if (!p.ok) return []
    const out: Date[] = []
    let t = from
    for (let i = 0; i < count; i++) {
        const n = nextRun(p.spec, t)
        if (!n) break
        out.push(n)
        t = n
    }

    return out
}

/** The browser's current wall-clock time, held in the UTC fields of a Date. */
export const wallClockNow = (now: Date = new Date()): Date =>
    new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate(), now.getHours(), now.getMinutes()))

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const pad = (n: number): string => String(n).padStart(2, '0')

/** A wall-clock run time for display: "Mon 5 Oct 09:15". */
export const formatWallClock = (d: Date): string =>
    `${DAYS[d.getUTCDay()]} ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`

export interface CronPreset {
    label: string
    cron: string
}

export const CRON_PRESETS: CronPreset[] = [
    { label: 'Every 15 minutes', cron: '*/15 * * * *' },
    { label: 'Every hour', cron: '0 * * * *' },
    { label: 'Every day at 09:00', cron: '0 9 * * *' },
    { label: 'Weekdays at 09:00', cron: '0 9 * * 1-5' },
    { label: 'Mondays at 09:00', cron: '0 9 * * 1' },
    { label: 'First of the month at 09:00', cron: '0 9 1 * *' },
]

/** The preset an expression is, if it is one, so the list can name it. */
export const cronPresetLabel = (expr: string): string => {
    const t = expr.trim()
    const macro: Record<string, string> = { '@hourly': 'Every hour', '@daily': 'Every day at 00:00', '@weekly': 'Sundays at 00:00', '@monthly': 'First of the month at 00:00' }

    return CRON_PRESETS.find(p => p.cron === t)?.label ?? macro[t.toLowerCase()] ?? ''
}
