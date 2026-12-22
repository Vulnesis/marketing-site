import { describe, expect, it } from 'vitest'
import { CRON_PRESETS, cronPresetLabel, formatWallClock, nextRun, nextRuns, parseCron, wallClockNow, type CronSpec } from './belai-cron'

/** A wall-clock time, held in the UTC fields. 2026-10-01 is a Thursday. */
const at = (day: number, hour: number, minute: number, month = 10): Date => new Date(Date.UTC(2026, month - 1, day, hour, minute))
const show = (ds: Date[]): string[] => ds.map(formatWallClock)

describe('parseCron', () => {
    it('reads the dialect the host reads', () => {
        for (const ok of ['* * * * *', '*/15 * * * *', '0 9 * * 1-5', '5/15 * * * *', '0,30 8-18 1,15 */2 0', '0 0 * * 7', '@hourly', '@Daily', '@weekly', '@monthly']) {
            expect(parseCron(ok), ok).toMatchObject({ ok: true })
        }
    })

    it('says which field is wrong', () => {
        const err = (expr: string): string => { const p = parseCron(expr); return p.ok === true ? '' : p.error }

        expect(err('')).toMatch(/Enter a cron/)
        expect(err('* * * *')).toMatch(/Five fields/)
        expect(err('* * * * * *')).toMatch(/Five fields/)
        expect(err('61 * * * *')).toMatch(/minute field.*outside 0-59/)
        expect(err('* 24 * * *')).toMatch(/hour field/)
        expect(err('* * 0 * *')).toMatch(/day of month field/)
        expect(err('* * * 13 *')).toMatch(/month field/)
        expect(err('* * * * 8')).toMatch(/day of week field/)
        expect(err('*/0 * * * *')).toMatch(/bad step/)
        expect(err('9-3 * * * *')).toMatch(/bad range/)
        expect(err('MON * * * *')).toMatch(/bad value/)
        expect(err('@reboot')).toMatch(/Five fields/)
        expect(err('1 '.repeat(60))).toMatch(/At most 100/)
    })

    it('treats day-of-week 7 as Sunday', () => {
        const p = parseCron('0 0 * * 7')

        expect(p.ok && p.spec.dow.has(0)).toBe(true)
    })
})

describe('nextRuns', () => {
    it('steps minutes', () => {
        expect(show(nextRuns('*/15 * * * *', at(1, 9, 0), 3))).toEqual(['Thu 1 Oct 09:15', 'Thu 1 Oct 09:30', 'Thu 1 Oct 09:45'])
    })

    it('starts strictly after the given minute', () => {
        expect(show(nextRuns('0 9 * * *', at(1, 9, 0), 2))).toEqual(['Fri 2 Oct 09:00', 'Sat 3 Oct 09:00'])
        expect(show(nextRuns('0 9 * * *', at(1, 8, 59), 1))).toEqual(['Thu 1 Oct 09:00'])
    })

    it('skips the weekend for 1-5', () => {
        expect(show(nextRuns('0 9 * * 1-5', at(2, 10, 0), 2))).toEqual(['Mon 5 Oct 09:00', 'Tue 6 Oct 09:00'])
    })

    it('counts a day that matches either day field when both are set', () => {
        // The 13th, or a Friday: Friday 2 Oct comes first.
        expect(show(nextRuns('0 0 13 * 5', at(1, 12, 0), 3))).toEqual(['Fri 2 Oct 00:00', 'Fri 9 Oct 00:00', 'Tue 13 Oct 00:00'])
    })

    it('reads a start with a step as running to the end of the range', () => {
        expect(show(nextRuns('5/15 * * * *', at(1, 9, 0), 4))).toEqual(['Thu 1 Oct 09:05', 'Thu 1 Oct 09:20', 'Thu 1 Oct 09:35', 'Thu 1 Oct 09:50'])
    })

    it('rolls over the year and the month length', () => {
        expect(show(nextRuns('0 0 1 1 *', at(31, 23, 59, 12), 1))).toEqual(['Fri 1 Jan 00:00'])
        expect(show(nextRuns('0 0 31 * *', at(1, 0, 0, 11), 1))).toEqual(['Thu 31 Dec 00:00'])
    })

    it('gives up on an expression that never matches', () => {
        expect(nextRuns('0 0 30 2 *', at(1, 0, 0), 3)).toEqual([])
        expect(nextRuns('nope', at(1, 0, 0), 3)).toEqual([])
    })

    it('expands the macros', () => {
        expect(show(nextRuns('@weekly', at(1, 12, 0), 1))).toEqual(['Sun 4 Oct 00:00'])
        expect(show(nextRuns('@monthly', at(1, 12, 0), 1))).toEqual(['Sun 1 Nov 00:00'])
    })
})

describe('presets and wall clock', () => {
    it('every preset is a valid expression with a name', () => {
        for (const p of CRON_PRESETS) {
            expect(parseCron(p.cron), p.label).toMatchObject({ ok: true })
            expect(cronPresetLabel(p.cron)).toBe(p.label)
        }
        expect(cronPresetLabel('@hourly')).toBe('Every hour')
        expect(cronPresetLabel('3 4 5 6 *')).toBe('')
    })

    it('holds the browser clock in the UTC fields, with no time zone', () => {
        const d = wallClockNow(new Date(2026, 9, 1, 9, 41, 30))

        expect([d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), d.getUTCHours(), d.getUTCMinutes(), d.getUTCSeconds()]).toEqual([2026, 9, 1, 9, 41, 0])
    })
})

// Deterministic PRNG so the property loops are reproducible rather than flaky.
const mulberry32 = (seed: number): (() => number) => {
    let a = seed >>> 0

    return () => {
        a = (a + 0x6d2b79f5) >>> 0
        let t = a
        t = Math.imul(t ^ (t >>> 15), t | 1)
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61)

        return ((t ^ (t >>> 14)) >>> 0) / 4294967296
    }
}

const rng = mulberry32(0x2d7d5d)
const pick = <T>(r: () => number, xs: T[]): T => xs[Math.floor(r() * xs.length)]

// Each entry is valid for its field, so every generated expression parses.
const FIELD_PARTS: string[][] = [
    ['*', '*/5', '*/15', '*/30', '0', '30', '5/15', '10/20', '0-59/10', '15,45'],
    ['*', '*/2', '*/3', '*/6', '0', '9', '18', '8-18/2', '0,12', '9-17'],
    ['*', '1', '15', '1-15', '*/5', '1-31/7', '13'],
    ['*', '1', '6', '*/2', '*/3', '1-6', '2-12/3', '12'],
    ['*', '0', '1', '5', '1-5', '0-6/2', '6,0', '7'],
]

const randomExpression = (r: () => number): string => FIELD_PARTS.map(parts => pick(r, parts)).join(' ')

const randomDate = (r: () => number): Date => {
    const year = 2020 + Math.floor(r() * 4)
    const month = Math.floor(r() * 12)
    const day = 1 + Math.floor(r() * 28)
    const hour = Math.floor(r() * 24)
    const minute = Math.floor(r() * 60)

    return new Date(Date.UTC(year, month, day, hour, minute))
}

// dayMatches is private to belai-cron; restate its either-day rule here.
const specDayMatches = (s: CronSpec, t: Date): boolean => {
    const dom = s.dom.has(t.getUTCDate())
    const dow = s.dow.has(t.getUTCDay())
    if (s.domStar && s.dowStar) return true
    if (s.domStar) return dow
    if (s.dowStar) return dom

    return dom || dow
}

const runMatchesSpec = (s: CronSpec, t: Date): boolean =>
    s.month.has(t.getUTCMonth() + 1)
    && specDayMatches(s, t)
    && s.hour.has(t.getUTCHours())
    && s.minute.has(t.getUTCMinutes())

const strictlyIncreasing = (runs: Date[]): boolean => {
    for (let i = 1; i < runs.length; i++) if (runs[i].getTime() <= runs[i - 1].getTime()) return false

    return true
}

describe('property: generated valid expressions', () => {
    it('parseCron accepts every generated expression and nextRun is strictly after from', () => {
        for (let i = 0; i < 400; i++) {
            const expr = randomExpression(rng)
            const from = randomDate(rng)
            const p = parseCron(expr)

            expect(p.ok, expr).toBe(true)
            if (!p.ok) continue
            const n = nextRun(p.spec, from)

            expect(n, expr).not.toBeNull()
            if (n) expect(n.getTime(), expr).toBeGreaterThan(from.getTime())
        }
    })

    it('each nextRun result satisfies the parsed spec', () => {
        for (let i = 0; i < 400; i++) {
            const expr = randomExpression(rng)
            const from = randomDate(rng)
            const p = parseCron(expr)

            if (!p.ok) throw new Error(`generated expression should parse: ${expr}`)
            const n = nextRun(p.spec, from)

            expect(n, expr).not.toBeNull()
            if (n) expect(runMatchesSpec(p.spec, n), expr).toBe(true)
        }
    })

    it('nextRuns is strictly increasing and every entry satisfies the spec', () => {
        for (let i = 0; i < 400; i++) {
            const expr = randomExpression(rng)
            const from = randomDate(rng)
            const p = parseCron(expr)

            if (!p.ok) throw new Error(`generated expression should parse: ${expr}`)
            const runs = nextRuns(expr, from, 8)

            expect(strictlyIncreasing(runs), expr).toBe(true)
            expect(runs.every(t => runMatchesSpec(p.spec, t)), expr).toBe(true)
        }
    })
})

describe('property: minute cadence', () => {
    it('advances exactly one minute per run for * * * * *', () => {
        for (let i = 0; i < 200; i++) {
            const from = randomDate(rng)
            const runs = nextRuns('* * * * *', from, 24)

            expect(runs.length).toBe(24)
            expect(runs[0].getTime() - from.getTime()).toBe(60_000)
            for (let j = 1; j < runs.length; j++) expect(runs[j].getTime() - runs[j - 1].getTime()).toBe(60_000)
        }
    })
})

describe('property: arbitrary input never throws', () => {
    it('parseCron returns ok or error for any string without throwing', () => {
        const alphabet = '*/,-@ ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789\t'

        for (let i = 0; i < 1000; i++) {
            const length = Math.floor(rng() * 120)
            let expr = ''
            for (let j = 0; j < length; j++) expr += alphabet[Math.floor(rng() * alphabet.length)]

            expect(typeof parseCron(expr).ok, expr).toBe('boolean')
        }
    })

    it('names the offending field for malformed expressions', () => {
        const cases: [string, RegExp][] = [
            ['', /Enter a cron/],
            ['* * * *', /Five fields/],
            ['* * * * * *', /Five fields/],
            ['61 * * * *', /minute field/],
            ['* 24 * * *', /hour field/],
            ['* * 0 * *', /day of month field/],
            ['* * * 13 *', /month field/],
            ['* * * * 8', /day of week field/],
            ['*/0 * * * *', /bad step/],
            ['9-3 * * * *', /bad range/],
            ['MON * * * *', /bad value/],
        ]

        for (const [expr, re] of cases) {
            const p = parseCron(expr)

            expect(p.ok, expr).toBe(false)
            if (!p.ok) expect(p.error, expr).toMatch(re)
        }
        expect(parseCron('1 '.repeat(60)).ok).toBe(false)
    })

    it('nextRuns returns [] for invalid expressions', () => {
        for (const expr of ['', 'nope', '* * * *', '* * * * * *', '61 * * * *', '*/0 * * * *', '@reboot', 'MON * * * *']) {
            expect(nextRuns(expr, at(1, 0, 0), 3)).toEqual([])
        }
    })
})
