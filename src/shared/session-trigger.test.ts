import { describe, expect, it } from 'vitest'
import { clientTrigger, describeTrigger, parseTrigger, triggerLabel } from './session-trigger'

describe(`parseTrigger`, () => {
    it(`reads a workflow trigger and drops unknown keys`, () => {
        expect(parseTrigger({ source: `workflow`, via: `webhook`, runId: `r1`, workflowName: `Nightly triage`, event: `pull_request`, action: `opened`, subject: `vulnesis/website#12`, extra: `x` }))
            .toEqual({ source: `workflow`, via: `webhook`, runId: `r1`, workflowName: `Nightly triage`, event: `pull_request`, action: `opened`, subject: `vulnesis/website#12` })
    })

    it(`refuses a missing or unknown source`, () => {
        expect(parseTrigger(null)).toBeNull()
        expect(parseTrigger({})).toBeNull()
        expect(parseTrigger({ source: `sandbox` })).toBeNull()
    })

    it(`strips control characters and new lines, and caps lengths`, () => {
        const t = parseTrigger({ source: `pix_call`, note: `fix\nthe\u0007 test ${`x`.repeat(400)}`, workflowName: `a`.repeat(300) })
        expect(t?.note?.startsWith(`fix the test`)).toBe(true)
        expect(t?.note?.length).toBe(200)
        expect(t?.workflowName?.length).toBe(120)
    })
})

describe(`clientTrigger`, () => {
    it(`keeps a cleaned note and leaves an empty one out`, () => {
        expect(clientTrigger(`pix_call`, `  sweep  the repos `)).toEqual({ source: `pix_call`, note: `sweep the repos` })
        expect(clientTrigger(`console`, `   `)).toEqual({ source: `console` })
    })
})

describe(`describeTrigger`, () => {
    it.each([
        [{ source: `pix_call`, note: `sweep all repos` }, `Started from a Strix Call: sweep all repos`],
        [{ source: `console` }, `Started from the console`],
        [{ source: `workflow`, via: `cron`, workflowName: `Nightly` }, `Started by workflow "Nightly", triggered by its schedule`],
        [{ source: `workflow`, via: `webhook`, workflowName: `PR review`, event: `pull_request`, action: `opened`, subject: `vulnesis/website#12` }, `Started by workflow "PR review", triggered by a GitHub pull request opened webhook on vulnesis/website#12`],
        [{ source: `workflow` }, `Started by a workflow`],
    ] as const)(`%o`, (t, want) => {
        expect(describeTrigger(t)).toBe(want)
    })

    it(`says nothing for a session with no trigger`, () => {
        expect(describeTrigger(null)).toBe(``)
    })
})

describe(`triggerLabel`, () => {
    it(`names how a workflow run started`, () => {
        expect(triggerLabel({ source: `workflow`, via: `cron` })).toBe(`Workflow (schedule)`)
        expect(triggerLabel({ source: `workflow`, via: `webhook` })).toBe(`Workflow (webhook)`)
        expect(triggerLabel({ source: `pix_call` })).toBe(`Strix Call`)
    })
})
