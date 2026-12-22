// The schedule in words, with its zone, and the titles an earlier version wrote from it.
import { describe, expect, it } from 'vitest'
import { checkCron, CRON_DEFAULT_TITLE, cronPreviewIn, describeCron, expandCronNames, isGeneratedScheduleTitle, scheduleView } from './factory-cron'

const UTC = `UTC`
const MEL = `Australia/Melbourne`

describe(`describeCron`, () => {
    const table: [string, string, string][] = [
        // every N minutes, hourly
        [`* * * * *`, UTC, `Every minute (UTC)`],
        [`*/5 * * * *`, UTC, `Every 5 minutes (UTC)`],
        [`*/15 * * * *`, UTC, `Every 15 minutes (UTC)`],
        [`*/30 * * * *`, MEL, `Every 30 minutes (Australia/Melbourne)`],
        [`0 * * * *`, UTC, `Every hour (UTC)`],
        [`15 * * * *`, UTC, `Every hour at 15 minutes past (UTC)`],
        [`0 */6 * * *`, UTC, `Every 6 hours (UTC)`],
        [`30 */4 * * *`, UTC, `Every 4 hours at 30 minutes past (UTC)`],
        [`0 9-17 * * *`, UTC, `Every hour from 09:00 to 17:00 (UTC)`],
        [`*/15 9-17 * * 1-5`, UTC, `Every 15 minutes from 09:00 to 17:45 on weekdays (UTC)`],
        [`* 9-17 * * *`, UTC, `Every minute from 09:00 to 17:59 (UTC)`],
        [`*/10 * * * 1-5`, UTC, `Every 10 minutes on weekdays (UTC)`],

        // daily, and several times a day
        [`0 3 * * *`, UTC, `Every day at 03:00 (UTC)`],
        [`0 0 * * *`, UTC, `Every day at 00:00 (UTC)`],
        [`30 6 * * *`, `America/New_York`, `Every day at 06:30 (America/New_York)`],
        [`0 22 * * *`, `Australia/Perth`, `Every day at 22:00 (Australia/Perth)`],
        [`0 3,15 * * *`, UTC, `Every day at 03:00 and 15:00 (UTC)`],
        [`0 3,9,15 * * *`, UTC, `Every day at 03:00, 09:00 and 15:00 (UTC)`],
        [`0 0 * * 0-6`, UTC, `Every day at 00:00 (UTC)`],

        // weekdays and named days
        [`0 3 * * 1-5`, UTC, `Weekdays at 03:00 (UTC)`],
        [`0 3 * * MON-FRI`, UTC, `Weekdays at 03:00 (UTC)`],
        [`0 7 * * 5`, MEL, `Fridays at 07:00 (Australia/Melbourne)`],
        [`0 7 * * FRI`, MEL, `Fridays at 07:00 (Australia/Melbourne)`],
        [`0 7 * * fri`, MEL, `Fridays at 07:00 (Australia/Melbourne)`],
        [`0 9 * * 1`, UTC, `Mondays at 09:00 (UTC)`],
        [`0 9 * * 0`, UTC, `Sundays at 09:00 (UTC)`],
        [`0 9 * * 7`, UTC, `Sundays at 09:00 (UTC)`],
        [`0 9 * * 6,0`, UTC, `Weekends at 09:00 (UTC)`],
        [`0 9 * * 1,4`, UTC, `Mondays and Thursdays at 09:00 (UTC)`],
        [`0 9 * * 1,3,5`, UTC, `Mondays, Wednesdays and Fridays at 09:00 (UTC)`],
        [`0 9 * * TUE,THU`, UTC, `Tuesdays and Thursdays at 09:00 (UTC)`],
        [`0 9 * * 0,1`, UTC, `Mondays and Sundays at 09:00 (UTC)`],

        // the days of a month, and months
        [`0 9 1 * *`, UTC, `On the 1st of every month at 09:00 (UTC)`],
        [`0 9 1,15 * *`, UTC, `On the 1st and 15th of every month at 09:00 (UTC)`],
        [`0 9 22 * *`, UTC, `On the 22nd of every month at 09:00 (UTC)`],
        [`0 9 3,11,23 * *`, UTC, `On the 3rd, 11th and 23rd of every month at 09:00 (UTC)`],
        [`0 9 1 1,7 *`, UTC, `On the 1st of January and July at 09:00 (UTC)`],
        [`0 9 * JUN *`, UTC, `Every day in June at 09:00 (UTC)`],
        [`0 9 * 6-8 1-5`, UTC, `Weekdays in June, July and August at 09:00 (UTC)`],

        // not described: the schedule is shown as it is written
        [`*/7 * * * *`, UTC, `Custom schedule: */7 * * * * (UTC)`],
        [`5,35 * * * *`, UTC, `Custom schedule: 5,35 * * * * (UTC)`],
        [`0 0 1-7 * *`, MEL, `Custom schedule: 0 0 1-7 * * (Australia/Melbourne)`],
        [`0 */5 * * *`, UTC, `Every day at 00:00, 05:00, 10:00, 15:00 and 20:00 (UTC)`],
        [`0 */7 * * *`, UTC, `Every day at 00:00, 07:00, 14:00 and 21:00 (UTC)`],
        [`*/5 */7 * * *`, UTC, `Custom schedule: */5 */7 * * * (UTC)`],

        // not a schedule
        [`61 * * * *`, UTC, `Not a valid schedule: 61 * * * *`],
        [`0 3 1 * 1`, UTC, `Not a valid schedule: 0 3 1 * 1`],
        [`@daily`, UTC, `Not a valid schedule: @daily`],
        [``, UTC, `Not a valid schedule: empty`],
    ]

    it.each(table)(`reads %s in %s as "%s"`, (expr, tz, want) => {
        expect(describeCron(expr, tz)).toBe(want)
    })

    it(`has more than twenty five cases, and reads UTC when no zone is given`, () => {
        expect(table.length).toBeGreaterThan(25)
        expect(describeCron(`0 3 * * *`)).toBe(`Every day at 03:00 (UTC)`)
        expect(describeCron(`0 3 * * *`, `  `)).toBe(`Every day at 03:00 (UTC)`)
        expect(describeCron(`  0   3 * * *  `, MEL)).toBe(`Every day at 03:00 (Australia/Melbourne)`)
    })

    it(`changes the moment the expression or the zone changes`, () => {
        expect(describeCron(`0 7 * * 5`, MEL)).toBe(`Fridays at 07:00 (Australia/Melbourne)`)
        expect(describeCron(`0 8 * * 5`, MEL)).toBe(`Fridays at 08:00 (Australia/Melbourne)`)
        expect(describeCron(`0 8 * * 5`, `Europe/London`)).toBe(`Fridays at 08:00 (Europe/London)`)
    })
})

describe(`names in a cron`, () => {
    it(`turns day and month names into numbers, as the API reads them`, () => {
        expect(expandCronNames(`0 7 * * FRI`)).toBe(`0 7 * * 5`)
        expect(expandCronNames(`0 7 * JAN-MAR mon,wed`)).toBe(`0 7 * 1-3 1,3`)
        expect(expandCronNames(`0 7 * * *`)).toBe(`0 7 * * *`)
        expect(expandCronNames(`not five fields`)).toBe(`not five fields`)
    })

    it(`checks and previews an expression with names`, () => {
        const from = new Date(Date.UTC(2026, 9, 22, 0, 0)) // Thu 22 Oct 2026 00:00 UTC = 11:00 in Melbourne

        expect(checkCron(`0 3 * * MON-FRI`)).toEqual({ ok: true })
        expect(checkCron(`0 3 * * XYZ`)).toMatchObject({ ok: false, code: `cron_invalid` })
        expect(cronPreviewIn(`0 3 * * FRI`, MEL, 2, from)).toEqual([`Fri 23 Oct 03:00`, `Fri 30 Oct 03:00`])
    })
})

describe(`the card's schedule line`, () => {
    const from = new Date(Date.UTC(2026, 9, 22, 0, 0)) // Thu 22 Oct 2026 11:00 in Melbourne

    it(`says what the schedule is and when it runs next, in the trigger's zone`, () => {
        expect(scheduleView(`0 7 * * 5`, MEL, from)).toEqual({ ok: true, text: `Fridays at 07:00 (Australia/Melbourne)`, next: [`Fri 23 Oct 07:00`, `Fri 30 Oct 07:00`, `Fri 6 Nov 07:00`] })
    })

    it(`follows the expression and the zone`, () => {
        expect(scheduleView(`0 8 * * 5`, MEL, from).text).toBe(`Fridays at 08:00 (Australia/Melbourne)`)
        expect(scheduleView(`0 7 * * 5`, `UTC`, from).next[0]).toBe(`Fri 23 Oct 07:00`)
        expect(scheduleView(`0 12 * * *`, `UTC`, from).next[0]).toBe(`Thu 22 Oct 12:00`)
        expect(scheduleView(`0 12 * * *`, MEL, from).next[0]).toBe(`Thu 22 Oct 12:00`)
    })

    it(`gives a clear message, and no runs, for an expression that is not valid`, () => {
        const v = scheduleView(`61 * * * *`, MEL, from)

        expect(v.ok).toBe(false)
        expect(v.next).toEqual([])
        expect(v.text).toContain(`minute`)
        expect(scheduleView(`0 3 1 * 1`, MEL, from).text).toBe(`Restrict either the day of the month or the day of the week, not both.`)
        expect(scheduleView(``, MEL, from).ok).toBe(false)
    })
})

describe(`a title an earlier version wrote from the schedule`, () => {
    const generated: [string, string][] = [
        [`Weekdays at 03:00`, `0 3 * * 1-5`],
        [`Nightly at 22:00`, `0 22 * * *`],
        [`Mondays at 04:00`, `0 4 * * 1`],
        [`Fridays at 07:00`, `0 7 * * 5`],
        [`At 03:00 on Monday to Friday`, `0 3 * * 1-5`],
        [`At 22:00 every day`, `0 22 * * *`],
        [`At 09:00 on Tuesday, Thursday`, `0 9 * * 2,4`],
        [`At 09:00 on day 1, 15 of the month`, `0 9 1,15 * *`],
        [`Every 15 minutes`, `*/15 * * * *`],
        [`Every hour`, `0 * * * *`],
        [`Every day at 09:00`, `0 9 * * *`],
        [`First of the month at 09:00`, `0 9 1 * *`],
        [`Sundays at 00:00`, `0 0 * * 0`],
        [`Fridays at 07:00 (Australia/Melbourne)`, `0 7 * * 5`],
        [`Every day at 03:00 and 15:00 (UTC)`, `0 3,15 * * *`],
        [`Custom schedule: */7 * * * * (UTC)`, `*/7 * * * *`],
        [`0 3 * * 1-5`, `0 3 * * 1-5`],
        [`*/7 * * * *`, `*/7 * * * *`],
        [`Cron`, `0 3 * * *`],
        [``, `0 3 * * *`],
    ]

    const typed: [string, string][] = [
        [`Weekday dependency sweep`, `0 3 * * 1-5`],
        [`Nightly blackbox run`, `0 22 * * *`],
        [`Friday delivery sweep`, `0 7 * * 5`],
        [`Schedule`, `0 3 * * *`],
        [`Morning check`, `0 9 * * *`],
        [`Every hour check`, `0 * * * *`],
        [`Patch Tuesday run`, `0 3 * * 2`],
        [`Weekdays at the office`, `0 9 * * 1-5`],
        [`Nightly at the edge`, `0 22 * * *`],
    ]

    it.each(generated)(`replaces "%s" (an old schedule phrase) with the default name`, (title, cron) => {
        expect(isGeneratedScheduleTitle(title, cron, `UTC`)).toBe(true)
    })

    it.each(typed)(`keeps "%s", which a person wrote`, (title, cron) => {
        expect(isGeneratedScheduleTitle(title, cron, `UTC`)).toBe(false)
    })

    it(`names a new schedule trigger Schedule`, () => {
        expect(CRON_DEFAULT_TITLE).toBe(`Schedule`)
    })
})
