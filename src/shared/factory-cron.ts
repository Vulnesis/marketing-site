// Cron for workflow triggers and the Schedules view. The expression grammar is the
// one Belai already parses for scheduled agents (components/belai/belai-cron.ts);
// this adds what the factory contract says on top of it (docs/factory.md 2.7):
//
//   cron_invalid      the expression does not parse
//   cron_unsupported  day-of-month and day-of-week are both restricted
//   cron_granularity  finer than one minute (a sixth field)
//   tz_invalid        not an IANA zone name
//
// The API is the authority and computes `nextRunAt` itself. These checks only give
// an answer before the request, and the preview shows what an expression means in
// the trigger's own zone as wall-clock times, so it reads the same in any browser.
//
// The API also accepts day and month names (MON, JAN) that the Belai parser does
// not, so they are turned into numbers here before the shared parser reads them.
import { CRON_PRESETS, formatWallClock, nextRuns, parseCron } from '@/components/belai/belai-cron'
import type { CronSpec } from '@/components/belai/belai-cron'

export { CRON_PRESETS }

export type CronIssueCode = `cron_invalid` | `cron_unsupported` | `cron_granularity`

export interface CronCheck {
    ok: boolean
    code?: CronIssueCode
    message?: string
}

/** The name a new schedule trigger starts with. The schedule itself is shown beside it, never written into it. */
export const CRON_DEFAULT_TITLE = `Schedule`

const MONTH_NAMES = [`JAN`, `FEB`, `MAR`, `APR`, `MAY`, `JUN`, `JUL`, `AUG`, `SEP`, `OCT`, `NOV`, `DEC`]
const DOW_NAMES = [`SUN`, `MON`, `TUE`, `WED`, `THU`, `FRI`, `SAT`]

/** The expression with month and day names written as numbers; anything else is left as typed. */
export const expandCronNames = (expr: string): string => {
    const f = expr.trim().split(/\s+/)

    if (f.length !== 5) return expr.trim()

    const swap = (field: string, names: string[], base: number): string =>
        field.replace(/[A-Za-z]{3}/g, m => {
            const i = names.indexOf(m.toUpperCase())

            return i < 0 ? m : String(i + base)
        })

    f[3] = swap(f[3], MONTH_NAMES, 1)
    f[4] = swap(f[4], DOW_NAMES, 0)

    return f.join(` `)
}

export const checkCron = (expr: string): CronCheck => {
    const text = expr.trim()
    const fields = text.split(/\s+/)

    // The API takes five fields only: it rejects the @hourly and @daily macros that the Belai parser reads.
    if (text.startsWith(`@`)) return { ok: false, code: `cron_invalid`, message: `Use five fields. The @hourly and @daily shortcuts are not accepted.` }

    if (text && !text.startsWith(`@`) && fields.length === 6) {
        return { ok: false, code: `cron_granularity`, message: `A schedule fires at most once a minute, so there is no seconds field.` }
    }

    const parsed = parseCron(expandCronNames(text))

    if (!parsed.ok) return { ok: false, code: `cron_invalid`, message: `error` in parsed ? parsed.error : `Not a cron expression.` }
    if (!(`spec` in parsed)) return { ok: false, code: `cron_invalid`, message: `Not a cron expression.` }
    if (!parsed.spec.domStar && !parsed.spec.dowStar) {
        return { ok: false, code: `cron_unsupported`, message: `Restrict either the day of the month or the day of the week, not both.` }
    }

    return { ok: true }
}

// ── in words ────────────────────────────────────────────────────────────────

const DAYS_PLURAL = [`Sundays`, `Mondays`, `Tuesdays`, `Wednesdays`, `Thursdays`, `Fridays`, `Saturdays`]
const MONTHS_LONG = [`January`, `February`, `March`, `April`, `May`, `June`, `July`, `August`, `September`, `October`, `November`, `December`]
const pad = (n: number): string => String(n).padStart(2, `0`)
const clock = (h: number, m: number): string => `${pad(h)}:${pad(m)}`

const sorted = (s: Set<number>): number[] => [...s].sort((a, b) => a - b)

/** "a, b and c". */
const list = (items: string[]): string => (items.length < 2 ? (items[0] ?? ``) : `${items.slice(0, -1).join(`, `)} and ${items[items.length - 1]}`)

const ordinal = (n: number): string => {
    const t = n % 100

    if (t >= 11 && t <= 13) return `${n}th`

    return `${n}${[`th`, `st`, `nd`, `rd`][n % 10] ?? `th`}`
}

/** The step n when the values are 0, n, 2n and so on up to the last one that fits `size`, and n divides `size`; null otherwise. */
const stepOf = (values: number[], size: number): number | null => {
    if (values.length < 2 || values[0] !== 0) return null

    const n = values[1]

    if (n < 1 || size % n !== 0) return null

    return values.every((v, i) => v === i * n) && values.length === size / n ? n : null
}

const contiguous = (values: number[]): boolean => values.length > 1 && values.every((v, i) => i === 0 || v === values[i - 1] + 1)

/** "Weekdays", "Fridays", "Mondays and Thursdays": null when the days are not a short list. */
const weekdayText = (dow: Set<number>): string | null => {
    const days = sorted(new Set([...dow].map(d => d % 7)))

    if (days.length === 7) return `every day`
    if (days.length === 5 && days.join() === `1,2,3,4,5`) return `weekdays`
    if (days.length === 2 && days.join() === `0,6`) return `weekends`

    // Monday first, as the week reads in most of the world.
    const ordered = [...days].sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7))

    return list(ordered.map(d => DAYS_PLURAL[d]))
}

const monthsText = (month: Set<number>): string => list(sorted(month).map(m => MONTHS_LONG[m - 1]))

interface DayPhrase {

    /** `weekdays`, `on the 1st and 15th of every month`, `every day`. */
    text: string

    /** The days (and months) are not narrowed, so an interval needs no day phrase. */
    open: boolean

    /** How the phrase joins to an interval: ` on weekdays`. */
    join: string

    /** `in June`, or ''. Part of `text` for days of the month. */
    month: string
}

const dayPhrase = (s: CronSpec): DayPhrase | null => {
    const monthAll = s.month.size === 12
    const month = monthAll ? `` : `in ${monthsText(s.month)}`

    if (s.domStar && s.dowStar) return { text: `every day`, open: monthAll, join: ` every day${month ? ` ${month}` : ``}`, month }

    if (!s.dowStar) {
        const days = weekdayText(s.dow)

        if (days === null) return null
        if (days === `every day`) return { text: days, open: monthAll, join: ` every day${month ? ` ${month}` : ``}`, month }

        return { text: days, open: false, join: ` on ${days}${month ? ` ${month}` : ``}`, month }
    }

    const dom = sorted(s.dom)

    if (dom.length > 6) return null

    const text = `on the ${list(dom.map(ordinal))} of ${monthAll ? `every month` : monthsText(s.month)}`

    return { text, open: false, join: ` ${text}`, month: `` }
}

const capital = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1)

/** The schedule in words, without the zone: "Fridays at 07:00", "Every 15 minutes on weekdays", or null when it is not one this reads. */
const phrase = (s: CronSpec): string | null => {
    const minutes = sorted(s.minute)
    const hours = sorted(s.hour)
    const day = dayPhrase(s)

    if (day === null) return null

    const everyMinute = minutes.length === 60
    const everyHour = hours.length === 24
    const interval = (text: string): string => `${text}${day.open ? `` : day.join}`

    if (everyMinute && everyHour) return interval(`Every minute`)

    const minuteStep = stepOf(minutes, 60)

    const every = minuteStep === 1 ? `Every minute` : `Every ${minuteStep} minutes`

    if (minuteStep !== null && everyHour) return interval(every)

    if (minuteStep !== null && contiguous(hours)) {
        return interval(`${every} from ${clock(hours[0], 0)} to ${clock(hours[hours.length - 1], minutes[minutes.length - 1])}`)
    }

    if (minutes.length === 1 && everyHour) {
        return interval(minutes[0] === 0 ? `Every hour` : `Every hour at ${minutes[0]} ${minutes[0] === 1 ? `minute` : `minutes`} past`)
    }

    const hourStep = stepOf(hours, 24)

    if (minutes.length === 1 && hourStep !== null) {
        return interval(`Every ${hourStep} hours${minutes[0] === 0 ? `` : ` at ${minutes[0]} ${minutes[0] === 1 ? `minute` : `minutes`} past`}`)
    }

    if (minutes.length === 1 && contiguous(hours) && hours.length < 24) {
        return interval(`Every hour from ${clock(hours[0], minutes[0])} to ${clock(hours[hours.length - 1], minutes[0])}`)
    }

    if (minutes.length * hours.length <= 6 && !everyMinute && !everyHour) {
        const times = list(hours.flatMap(h => minutes.map(m => clock(h, m))))

        return `${capital(day.text)}${day.month ? ` ${day.month}` : ``} at ${times}`
    }

    return null
}

/**
 * A schedule as a person reads it, with its timezone: "Fridays at 07:00 (Australia/Melbourne)".
 * Covers every N minutes or hours, hourly, daily, weekdays, named days, the days of a month and
 * several times a day. Anything else is "Custom schedule: <expression>"; an expression that does
 * not parse says so. It is pure, so a card, a list and a trace give the same words.
 */
export const describeCron = (expr: string, tz = `UTC`): string => {
    const text = expr.trim()
    const zone = tz.trim() || `UTC`

    if (!checkCron(text).ok) return `Not a valid schedule: ${text || `empty`}`

    const parsed = parseCron(expandCronNames(text))
    const words = parsed.ok && `spec` in parsed ? phrase(parsed.spec) : null

    return words ? `${words} (${zone})` : `Custom schedule: ${text} (${zone})`
}

// ── titles ──────────────────────────────────────────────────────────────────

const OLD_PHRASES: RegExp[] = [
    /^Every (?:minute|hour|\d+ (?:minutes|hours))$/i,
    /^Every day(?: at \d{2}:\d{2}(?: and \d{2}:\d{2})*)?$/i,
    /^(?:Nightly|Daily|Weekdays|Weekends|(?:(?:Mon|Tues|Wednes|Thurs|Fri|Satur|Sun)days(?:, | and )?)+) at \d{2}:\d{2}(?: and \d{2}:\d{2})*$/i,
    /^At \d{2}:\d{2} (?:every day|on [A-Z][a-z]+(?: to [A-Z][a-z]+)?(?:, [A-Z][a-z]+)*|on day [\d, ]+ of the month)$/,
    /^(?:First of the month|On the \d+(?:st|nd|rd|th)(?: and \d+(?:st|nd|rd|th))* of every month) at \d{2}:\d{2}$/i,
    /^Every \d+ minutes (?:from|on) .+$/i,
    /^Custom schedule: .+$/i,
    /^Not a valid schedule: .+$/i,
]

const ZONE_SUFFIX = /\s+\([A-Za-z0-9_+\-/]+\)$/

/**
 * Whether a trigger's title is only a schedule phrase an earlier version wrote into it ("Weekdays
 * at 03:00", "At 22:00 every day", the expression itself, or the phrase with its zone), and not a
 * name a person chose. Such a title becomes the default name; any other is left alone.
 */
export const isGeneratedScheduleTitle = (title: string, cron: string, tz = `UTC`): boolean => {
    const t = title.trim()

    if (!t || t === `Cron`) return true
    if (t === cron.trim() || t === describeCron(cron, tz)) return true

    const bare = t.replace(ZONE_SUFFIX, ``)

    if (/^[\d*/,\-A-Za-z]+(?: [\d*/,\-A-Za-z]+){4}$/.test(t) && checkCron(t).ok) return true

    return OLD_PHRASES.some(re => re.test(bare))
}

// ── next runs ───────────────────────────────────────────────────────────────

/** The next runs as wall-clock times in the trigger's zone ("Mon 5 Oct 09:00"). Empty when the expression is not valid. */
export const cronPreview = (expr: string, count = 3, from: Date = new Date()): string[] => {
    if (!checkCron(expr).ok) return []

    // Held as UTC fields (belai-cron.ts), so the zone only changes what "now" is on the wall.
    return nextRuns(expandCronNames(expr), wallClockIn(from), count).map(formatWallClock)
}

/** `from` as a wall clock in `tz`, held in the UTC fields of a Date. */
export const wallClockIn = (from: Date, tz?: string): Date => {
    if (!tz) return new Date(Date.UTC(from.getFullYear(), from.getMonth(), from.getDate(), from.getHours(), from.getMinutes()))

    try {
        const parts = new Intl.DateTimeFormat(`en-GB`, { timeZone: tz, year: `numeric`, month: `2-digit`, day: `2-digit`, hour: `2-digit`, minute: `2-digit`, hourCycle: `h23` }).formatToParts(from)
        const get = (t: string): number => Number(parts.find(x => x.type === t)?.value ?? 0)

        return new Date(Date.UTC(get(`year`), get(`month`) - 1, get(`day`), get(`hour`), get(`minute`)))
    } catch {
        return new Date(Date.UTC(from.getFullYear(), from.getMonth(), from.getDate(), from.getHours(), from.getMinutes()))
    }
}

/** The preview in a named zone. */
export const cronPreviewIn = (expr: string, tz: string, count = 3, from: Date = new Date()): string[] => {
    if (!checkCron(expr).ok) return []

    return nextRuns(expandCronNames(expr), wallClockIn(from, tz), count).map(formatWallClock)
}

/** What a trigger card shows under its name: the schedule in words and, when the expression is valid, the next runs in its zone. Or why it is not valid. */
export interface ScheduleView {
    ok: boolean

    /** "Fridays at 07:00 (Australia/Melbourne)", or the reason the expression is not valid. */
    text: string

    /** The next runs, in the trigger's zone. */
    next: string[]
}

export const scheduleView = (expr: string, tz: string, from: Date = new Date()): ScheduleView => {
    const c = checkCron(expr)

    if (!c.ok) return { ok: false, text: c.message ?? `This is not a schedule.`, next: [] }

    return { ok: true, text: describeCron(expr, tz), next: cronPreviewIn(expr, tz || `UTC`, 3, from) }
}
