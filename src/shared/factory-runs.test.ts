// Run status words and tones, which events matter to a run, what an action costs,
// and the rows a step shows when it is opened.
import { describe, expect, it } from 'vitest'
import { factKindsFor } from './factory-facts'
import type { RunStep } from './factory-runs'
import {
    CONTACTED_KINDS, RUN_TRACE_FACT_KINDS, TOUCHED_TRACE_KINDS, dedupeFacts, runFactsView, runModelCell, runSessionsCell,
    actionIsPriced, approvalKindLabel, approvalLinkLine, coalesce, eventTouchesRun, evidenceTone, firstFailedStep, formatBytes, groupApprovals, isSarifArtifact, normalizeRunDetail, replyLinkLine, retryableSteps,
    runDisplay, runEventText, runIsOpen, runLabel, runMatchesFilter, runStatusParam, runTone,
    runSessions, sarifSummary, stepCost, stepIsBlocked, stepIsDone, stepLabel, stepRows, stepS3Keys, stepTone, stepWait,
} from './factory-runs'

const step = (over: Partial<RunStep>): RunStep => ({ id: `st_1`, nodeId: `n1`, type: `trigger`, title: `Trigger`, status: `succeeded`, attempt: 1, tokens: 0, details: {}, ...over })

describe(`a run's sessions`, () => {
    it(`lists each session once, in step order, with the step that ran it`, () => {
        const list = runSessions([
            step({ id: `a`, title: `Plan`, sessionIds: [`s1`] }),
            step({ id: `b`, title: `Build`, attempt: 2, sessionIds: [`s2`, `s1`] }),
            step({ id: `c`, title: `Gate` }),
        ])

        expect(list).toEqual([
            { id: `s1`, stepId: `a`, stepTitle: `Plan`, attempt: 1 },
            { id: `s2`, stepId: `b`, stepTitle: `Build`, attempt: 2 },
        ])
    })

    it(`is empty for a run whose steps ran no session, and ignores a blank id`, () => {
        expect(runSessions([step({ sessionIds: [] }), step({ id: `x`, sessionIds: [``] })])).toEqual([])
    })
})

describe(`run status`, () => {
    it(`says "stopped the line" for stopped_line and has a tone for each state`, () => {
        expect(runLabel(`stopped_line`)).toBe(`stopped the line`)
        expect(runLabel(`running`)).toBe(`running`)
        expect(runLabel(`something_new`)).toBe(`something_new`)
        expect(runTone(`running`)).toBe(`busy`)
        expect(runTone(`passed`)).toBe(`ok`)
        expect(runTone(`held`)).toBe(`warn`)
        expect(runTone(`stopped_line`)).toBe(`err`)
        expect(runTone(`cancelled`)).toBe(`muted`)
        expect(stepTone(`done`)).toBe(`ok`)
        expect(stepTone(`deferred`)).toBe(`warn`)
        expect(stepTone(`pending`)).toBe(`muted`)
    })

    it(`a run stays open until it passes, fails, stops or is cancelled`, () => {
        expect(['queued', 'running', 'held', 'paused'].every(runIsOpen)).toBe(true)
        expect(['passed', 'failed', 'stopped_line', 'cancelled'].some(runIsOpen)).toBe(false)
    })
})

describe(`API run and step statuses`, () => {
    it(`words and colours the statuses the API sends`, () => {
        expect(runLabel(`succeeded`)).toBe(`passed`)
        expect(runLabel(`waiting_approval`)).toBe(`waiting on approval`)
        expect(runTone(`succeeded`)).toBe(`ok`)
        expect(runTone(`waiting_approval`)).toBe(`warn`)
        expect(runTone(`paused`)).toBe(`warn`)
        expect(runTone(`queued`)).toBe(`wait`)
        expect(runTone(`failed`)).toBe(`err`)
        expect(stepTone(`succeeded`)).toBe(`ok`)
        expect(stepTone(`waiting`)).toBe(`warn`)
        expect(stepLabel(`succeeded`)).toBe(`done`)
        expect(stepLabel(`waiting`)).toBe(`waiting`)
        expect(stepIsBlocked(`waiting`)).toBe(true)
        expect(stepIsDone(`succeeded`)).toBe(true)
        expect(stepIsDone(`failed`)).toBe(false)
    })

    it(`keeps a run open while it waits on a person`, () => {
        expect(runIsOpen(`waiting_approval`)).toBe(true)
        expect(['succeeded', 'failed', 'cancelled'].some(runIsOpen)).toBe(false)
    })

    it(`shows a failed run with the reason stopped_line as "stopped the line"`, () => {
        expect(runDisplay({ status: `failed`, reason: `stopped_line` })).toBe(`stopped_line`)
        expect(runDisplay({ status: `failed`, stoppedReason: `stopped_line` })).toBe(`stopped_line`)
        expect(runDisplay({ status: `failed`, reason: `rejected` })).toBe(`failed`)
        expect(runDisplay({ status: `succeeded`, reason: `stopped_line` })).toBe(`succeeded`)
        expect(runLabel(runDisplay({ status: `failed`, reason: `stopped_line` }))).toBe(`stopped the line`)
    })

    it(`sends only status names the API accepts, so the filter never earns a 400`, () => {
        expect(runStatusParam(``)).toBeUndefined()
        expect(runStatusParam(undefined)).toBeUndefined()
        expect(runStatusParam(`passed`)).toBe(`succeeded`)
        expect(runStatusParam(`stopped_line`)).toBe(`failed`)
        expect(runStatusParam(`waiting_approval,held`)).toBe(`waiting_approval,held`)
        expect(runStatusParam(`failed,stopped_line`)).toBe(`failed`)
        expect(runStatusParam(`nonsense`)).toBeUndefined()
    })

    it(`narrows a stopped_line filter to the failures with that reason`, () => {
        expect(runMatchesFilter({ status: `failed`, reason: `stopped_line` }, `stopped_line`)).toBe(true)
        expect(runMatchesFilter({ status: `failed`, reason: `rejected` }, `stopped_line`)).toBe(false)
        expect(runMatchesFilter({ status: `failed`, reason: `rejected` }, `failed`)).toBe(true)
        expect(runMatchesFilter({ status: `failed` }, undefined)).toBe(true)
    })

    it(`listens to worker events, which is what run actions emit`, () => {
        expect(eventTouchesRun({ kind: `worker`, run: `run_8812` }, `run_8812`)).toBe(true)
    })
})

describe(`run detail adapter`, () => {
    const bare = (over: object = {}) => ({
        run: { id: `r1`, status: `queued`, workflow: { id: `w`, slug: `w` }, repo: `a/b`, trigger: { kind: `manual`, label: `manual` }, startedAt: null, endedAt: null, createdAt: 1700000000000 },
        totals: {}, steps: [], evidence: [], pr: null, actions: {},
        storage: { s3Prefix: `s3://x/r1`, retentionDays: 90 },
        ...over,
    }) as unknown as Parameters<typeof normalizeRunDetail>[0]

    it(`fills the network and storage blocks the API does not send`, () => {
        const d = normalizeRunDetail(bare())

        expect(d?.network).toEqual({ allow: [], deny: [], vaultGrants: [] })
        expect(d?.storage).toEqual({ s3Prefix: `s3://x/r1`, folders: [], rows: [], retentionDays: 90 })
    })

    it(`keeps what the API does send`, () => {
        const d = normalizeRunDetail(bare({ network: { allow: [{ host: `a.com`, requests: 2 }] }, storage: { s3Prefix: `p`, folders: [`f/`], rows: [`t`], retentionDays: 7 } }))

        expect(d?.network.allow).toHaveLength(1)
        expect(d?.network.deny).toEqual([])
        expect(d?.storage.folders).toEqual([`f/`])
    })

    it(`falls back to createdAt for a run that has not started`, () => {
        expect(normalizeRunDetail(bare())?.run.startedAt).toBe(1700000000000)
    })

    it(`gives evidence rows an empty value and the S3 pointer as artifact`, () => {
        const d = normalizeRunDetail(bare({ evidence: [{ kind: `step_output`, label: `scan`, state: `ok`, ref: `s3://x/y` }] }))

        expect(d?.evidence[0]).toMatchObject({ value: ``, artifact: `s3://x/y` })
    })

    it(`survives a body with missing blocks, and is idempotent`, () => {
        const d = normalizeRunDetail({ run: { id: `r` } } as never)

        expect(d?.steps).toEqual([])
        expect(d?.evidence).toEqual([])
        expect(normalizeRunDetail(d)).toEqual(d)
        expect(normalizeRunDetail(null)).toBeNull()
    })
})

describe(`approvals`, () => {
    it(`words the API's approval kinds`, () => {
        expect(approvalKindLabel(`plan`)).toBe(`plan approval`)
        expect(approvalKindLabel(`merge`)).toBe(`merge readiness`)
        expect(approvalKindLabel(`escalation`)).toBe(`escalation`)
        expect(approvalKindLabel(`plan_approval`)).toBe(`plan approval`)
        expect(approvalKindLabel(`some_new_kind`)).toBe(`some new kind`)
        expect(approvalKindLabel(undefined)).toBe(`approval`)
    })

    it(`says how a pending approval is answered away from the page, and where a decided one was`, () => {
        expect(approvalLinkLine({ state: `pending`, link: { code: `K7M2QX` } })).toBe(`Reply with K7M2QX from chat`)
        expect(approvalLinkLine({ state: `pending`, link: { code: `K7M2QX`, issueUrl: `https://github.com/acme/web/issues/12` } }))
            .toBe(`Reply with K7M2QX from chat, or comment on https://github.com/acme/web/issues/12`)
        expect(approvalLinkLine({ state: `pending`, link: { code: `K7M2QX`, issueUrl: `javascript:alert(1)` } })).toBe(`Reply with K7M2QX from chat`)
        expect(approvalLinkLine({ state: `approved`, link: { code: `K7M2QX`, answeredVia: `slack`, answeredAt: 1 } })).toBe(`Answered from Slack`)
        expect(approvalLinkLine({ state: `rejected`, link: { code: `K7M2QX`, answeredVia: `issue` } })).toBe(`Answered from an issue comment`)
        expect(approvalLinkLine({ state: `approved`, link: { code: `K7M2QX`, answeredVia: `console` } })).toBe(``)
        expect(approvalLinkLine({ state: `approved`, link: { code: `K7M2QX`, answeredVia: `toString` } })).toBe(``)
        expect(approvalLinkLine({ state: `pending`, link: null })).toBe(``)
        expect(approvalLinkLine({ state: `pending` })).toBe(``)
    })

    it(`separates approvals held by a step from those that belong to the run`, () => {
        const mk = (id: string, stepId?: string) => ({ id, stepId }) as never
        const g = groupApprovals([mk(`a`, `s1`), mk(`b`), mk(`c`, `s1`)])

        expect(g.byStep.s1.map(a => a.id)).toEqual([`a`, `c`])
        expect(g.runLevel.map(a => a.id)).toEqual([`b`])
        expect(groupApprovals(undefined)).toEqual({ byStep: {}, runLevel: [] })
    })
})

describe(`events`, () => {
    it(`only this run's run-shaped events mean "read it again"`, () => {
        expect(eventTouchesRun({ kind: `run`, run: `run_8812` }, `run_8812`)).toBe(true)
        expect(eventTouchesRun({ kind: `decision`, run: `run_8812` }, `run_8812`)).toBe(true)
        expect(eventTouchesRun({ kind: `approval`, run: `run_8812` }, `run_8812`)).toBe(true)
        expect(eventTouchesRun({ kind: `run`, run: `run_8790` }, `run_8812`)).toBe(false)
        expect(eventTouchesRun({ kind: `host`, run: `run_8812` }, `run_8812`)).toBe(false)
        expect(eventTouchesRun({ kind: `cron` }, `run_8812`)).toBe(false)
    })
})

describe(`actions`, () => {
    it(`a button that can call GitHub is priced, one that cannot is not`, () => {
        expect(actionIsPriced({ allowed: true, githubCalls: { min: 0, max: 1 } })).toBe(true)
        expect(actionIsPriced({ allowed: true, githubCalls: { min: 1, max: 1 } })).toBe(true)
        expect(actionIsPriced({ allowed: true, githubCalls: { min: 0, max: 0 } })).toBe(false)
        expect(actionIsPriced(undefined)).toBe(false)
    })

    it(`retry starts at the first failed step and offers every step that ran`, () => {
        const steps = [step({ id: `a` }), step({ id: `b`, status: `failed` }), step({ id: `c`, status: `pending` }), step({ id: `d`, status: `skipped` })]

        expect(firstFailedStep(steps)?.id).toBe(`b`)
        expect(retryableSteps(steps).map(s => s.id)).toEqual([`a`, `b`])
    })
})

describe(`step rows`, () => {
    it(`a decision shows the question, the input hash, the outcome and confidence against the threshold`, () => {
        const rows = stepRows(step({
            type: `decision`,
            details: {
                question: `Is this finding worth an automated patch now?`, inputSha256: `e3b0c442`, outcome: `patch_now`, confidence: 0.93, threshold: 0.8,
                thresholdAdapter: `clef-flash`, action: `proceed`, rationale: `In KEV and reachable.`, aiFirewall: `allow`,
            },
        }))

        expect(rows.map(r => r.key)).toEqual([`question`, `input sha256`, `outcome`, `confidence`, `threshold model`, `rationale`, `ai firewall`])
        expect(rows.find(r => r.key === `confidence`)?.value).toBe(`0.93 (min 0.80) → proceed`)
        expect(rows.find(r => r.key === `rationale`)?.prose).toBe(true)
    })

    it(`a decision whose rationale was not kept simply has no rationale row`, () => {
        const rows = stepRows(step({ type: `decision`, details: { outcome: `patch_now`, confidence: 0.9, threshold: 0.8, action: `proceed` } }))

        expect(rows.map(r => r.key)).not.toContain(`rationale`)
    })

    it(`a scan step reads its findings, package firewall and SBOM as sentences`, () => {
        const rows = stepRows(step({
            type: `scan`,
            details: {
                findings: { total: 14, critical: 2, high: 5 }, packageFirewall: { blocked: 1, items: [`event-strem@1.0.2 (malware)`] },
                sbom: `sbom.cdx.json`, sbomFormat: `cyclonedx-1.6`, written: `s3://pix-sandbox-logs/factory/acme/patch-train/run_8812/scan/findings.json`,
            },
        }))

        expect(rows).toEqual([
            { key: `findings`, value: `14 (2 critical, 5 high)` },
            { key: `package firewall`, value: `1 install blocked: event-strem@1.0.2 (malware)` },
            { key: `sbom`, value: `sbom.cdx.json · cyclonedx-1.6` },
            { key: `written`, value: `s3://pix-sandbox-logs/factory/acme/patch-train/run_8812/scan/findings.json`, s3: true },
        ])
    })

    it(`the trigger names the workflow version and sha, and S3 keys are collected`, () => {
        const s = step({ details: { runId: `run_8812`, workflowVersion: 6, workflowSha: `91ac`, written: `s3://b/run.json` } })

        expect(stepRows(s).map(r => `${r.key}: ${r.value}`)).toEqual([`run id: run_8812`, `workflow: v6 (sha 91ac)`, `written: s3://b/run.json`])
        expect(stepS3Keys(s)).toEqual([`s3://b/run.json`])
    })

    it(`keys the contract may add later are still shown`, () => {
        const rows = stepRows(step({ type: `gate`, details: { checks: { passed: 3, total: 4 }, stale: true, liveRead: `skipped` } }))

        expect(rows).toEqual([{ key: `checks`, value: `passed 3, total 4` }, { key: `stale`, value: `true` }, { key: `live read`, value: `skipped` }])
    })

    it(`a crew step joins the card and its list`, () => {
        expect(stepRows(step({ type: `crew`, details: { cardKey: `K-7f21`, list: `in_progress`, lease: `30m` } }))).toEqual([{ key: `kanban card`, value: `K-7f21 → in_progress` }, { key: `lease`, value: `30m` }])
    })

    it(`prints the cost of a step`, () => {
        expect(stepCost(step({ tokens: 1184, durationMs: 600 }))).toBe(`1,184 tokens · 600ms`)
        expect(stepCost(step({ tokens: 0, durationMs: 38_000 }))).toBe(`no tokens · 38s`)
        expect(stepCost(step({ tokens: 16_118, status: `running` }))).toBe(`16,118 tokens · running`)
    })
})

describe(`evidence and SARIF`, () => {
    it(`tones the evidence states`, () => {
        expect(evidenceTone(`verified`)).toBe(`ok`)
        expect(evidenceTone(`signed`)).toBe(`ok`)
        expect(evidenceTone(`failed`)).toBe(`err`)
        expect(evidenceTone(`pending`)).toBe(`wait`)
        expect(evidenceTone(`n/a`)).toBe(`muted`)
    })

    it(`summarises a SARIF document by level and rejects anything else`, () => {
        const doc = { runs: [{ results: [{ level: `error` }, { level: `warning` }, {}] }, { results: [{ level: `error` }] }] }

        expect(sarifSummary(doc)).toBe(`4 results (2 error, 2 warning)`)
        expect(sarifSummary({ runs: [{ results: [{ level: `note` }] }] })).toBe(`1 result (1 note)`)
        expect(sarifSummary({ nope: 1 })).toBeNull()
        expect(sarifSummary([])).toBeNull()
    })

    it(`knows a SARIF artifact by type or name, and sizes in bytes`, () => {
        expect(isSarifArtifact({ key: `scan/sarif/semgrep.sarif`, contentType: `application/sarif+json` })).toBe(true)
        expect(isSarifArtifact({ key: `scan/x.sarif.json`, contentType: `application/json` })).toBe(true)
        expect(isSarifArtifact({ key: `scan/findings.json`, contentType: `application/json` })).toBe(false)
        expect(formatBytes(512)).toBe(`512 B`)
        expect(formatBytes(48_211)).toBe(`47.1 KB`)
        expect(formatBytes(913_002)).toBe(`891.6 KB`)
    })
})

describe(`coalesce`, () => {
    it(`makes one read for a burst, and exactly one more for events that land during it`, async () => {
        let reads = 0
        let release: () => void = () => undefined
        const read = coalesce(async () => {
            reads++
            if (reads === 1) await new Promise<void>(resolve => { release = resolve })
        })

        const first = read()

        void read()
        void read()
        void read()
        expect(reads).toBe(1)
        release()
        await first
        expect(reads).toBe(2)

        await read()
        expect(reads).toBe(3)
    })

    it(`runs again after a read that threw`, async () => {
        let reads = 0
        const read = coalesce(async () => {
            reads++
            if (reads === 1) throw new Error(`boom`)
        })

        await expect(read()).rejects.toThrow(`boom`)
        await read()
        expect(reads).toBe(2)
    })
})

describe(`the Sessions column`, () => {
    it(`opens a single session directly, and shows the first with +N when there are more`, () => {
        expect(runSessionsCell({ id: `r1`, sessions: 1, sessionIds: [`s1`] })).toEqual({
            first: { path: `/resolve/factory-session`, query: { id: `s1` } },
            more: 0,
            list: { path: `/resolve/factory-run`, query: { id: `r1` }, hash: `#fr-sessions` },
        })
        expect(runSessionsCell({ id: `r1`, sessions: 5, sessionIds: [`s1`, `s2`, `s3`] })).toMatchObject({ first: { query: { id: `s1` } }, more: 4 })
    })

    it(`links the count to the run's list when an older API names no session`, () => {
        expect(runSessionsCell({ id: `r1`, sessions: 4 })).toMatchObject({ first: null, more: 0, list: { hash: `#fr-sessions` } })
        expect(runSessionsCell({ id: `r1`, sessions: 0, sessionIds: [] }).first).toBeNull()
    })
})

describe(`the Model column`, () => {
    it(`shows the first model and +N for the rest, with all of them in the title`, () => {
        expect(runModelCell([`clef-flash`])).toEqual({ text: `Clef Flash`, title: `Clef Flash` })
        expect(runModelCell([`clef-flash`, `claude-fable-5-1`, `pix-smart`])).toEqual({ text: `Clef Flash +2`, title: `Clef Flash, claude-fable-5-1, Strix Smart` })
        expect(runModelCell([`cf/@cf/cloudflare/clef-flash`, `clef-flash`])).toEqual({ text: `Clef Flash`, title: `Clef Flash` })
    })

    it(`counts a repeated model once, and reads none as a dash`, () => {
        expect(runModelCell([`m`, `m`]).text).toBe(`m`)
        expect(runModelCell(undefined).text).toBe(`–`)
        expect(runModelCell([]).text).toBe(`–`)
        expect(runModelCell([``]).text).toBe(`–`)
    })
})

describe(`what a run contacted and touched`, () => {
    const fact = (kind: string, value: string, lastAt = 10, extra: object = {}) => ({ kind, value, firstAt: 1, lastAt, ...extra })

    const resp = (over: object = {}) => ({
        runUuid: `r`,
        facts: [fact(`repo`, `github.com/acme/api`, 5), fact(`domain`, `run-only.example.org`), fact(`model`, `clef-flash`)],
        sessions: [
            { sessionUuid: `s1`, nodes: [`n4`], facts: [fact(`domain`, `api.example.com`, 9), fact(`ip`, `203.0.113.7`, 8), fact(`repo`, `github.com/acme/api`, 20), fact(`vuln`, `CVE-2026-31337`), fact(`tool`, `Bash`), fact(`tool`, `Edit`), fact(`tool`, `Read`), fact(`tool`, `Grep`)] },
            { sessionUuid: `s2`, nodes: [`n5`], facts: [fact(`domain`, `api.example.com`, 30), fact(`model`, `claude-fable-5-1`), fact(`commit`, `4be91c2d0a5e9b7f3c1d2e4f5a6b7c8d9e0f1a2b`)] },
        ],
        ...over,
    })

    it(`reads only kinds the run surface presents, and keeps the private ones out`, () => {
        for (const kind of [...RUN_TRACE_FACT_KINDS, ...CONTACTED_KINDS, ...TOUCHED_TRACE_KINDS]) expect(factKindsFor(`run`)).toContain(kind)
        expect(RUN_TRACE_FACT_KINDS).not.toContain(`domain.suffix`)
        expect(RUN_TRACE_FACT_KINDS).not.toContain(`file.read`)
    })

    it(`takes Contacted from the sessions only, one row per value`, () => {
        const v = runFactsView(resp())

        expect(v.contacted.map(b => [b.kind, b.items.map(i => i.value)])).toEqual([[`domain`, [`api.example.com`]], [`ip`, [`203.0.113.7`]]])
    })

    it(`merges the run's and the sessions' facts into Touched, newest first, with a vulnerability linked`, () => {
        const v = runFactsView(resp())

        expect(v.touched.map(b => b.kind)).toEqual([`repo`, `vuln`, `commit`])
        expect(v.touched[0].items).toHaveLength(1)
        expect(v.touched[1].items[0].to).toEqual({ path: `/vuln/CVE-2026-31337`, query: {} })
        expect(v.touched[2].items[0].label).toBe(`4be91c2d0a5e`)
        expect(v.touched[2].items[0].value).toBe(`4be91c2d0a5e9b7f3c1d2e4f5a6b7c8d9e0f1a2b`)
    })

    it(`does not link anything but a vulnerability id`, () => {
        const v = runFactsView(resp({ sessions: [{ sessionUuid: `s`, nodes: [], facts: [fact(`vuln`, `see the ticket`), fact(`repo`, `github.com/acme/api`)] }] }))

        expect(v.touched.flatMap(b => b.items).every(i => i.to === null)).toBe(true)
    })

    it(`names the models and tools, three at most and the rest counted`, () => {
        expect(runFactsView(resp()).summary).toBe(`Models clef-flash, claude-fable-5-1 · Tools Bash, Edit, Read +1`)
        expect(runFactsView(resp({ facts: [fact(`model`, `m`)], sessions: [] })).summary).toBe(`Model m`)
    })

    it(`counts the values past the limit, and carries the truncated flag`, () => {
        const many = Array.from({ length: 11 }, (_, i) => fact(`file.write`, `~/f${i}.go`, i))
        const v = runFactsView(resp({ sessions: [{ sessionUuid: `s`, nodes: [], facts: many }], truncated: true }), 8)
        const files = v.touched.find(b => b.kind === `file.write`)

        expect(files?.items).toHaveLength(8)
        expect(files?.more).toBe(3)
        expect(v.truncated).toBe(true)
    })

    it(`is empty with no answer, and tolerates a body with no sessions`, () => {
        expect(runFactsView(null).empty).toBe(true)
        expect(runFactsView(undefined)).toMatchObject({ contacted: [], touched: [], summary: ``, truncated: false })
        expect(runFactsView({ runUuid: `r`, facts: [] } as never).empty).toBe(true)
    })

    it(`dedupes by kind and value, keeping the widest time range`, () => {
        expect(dedupeFacts([fact(`repo`, `a`, 5, { firstAt: 4 }), fact(`repo`, `a`, 9, { firstAt: 2 }), fact(`repo`, `b`)])).toEqual([
            { kind: `repo`, value: `a`, firstAt: 2, lastAt: 9 },
            { kind: `repo`, value: `b`, firstAt: 1, lastAt: 10 },
        ])
    })
})

describe(`the line that says what started a run`, () => {
    it(`names the event, the number, the branch, the commit and the author`, () => {
        expect(runEventText({ event: `pull_request`, repo: `a/b`, number: 7, branch: `feat/login`, headSha: `abc1234def`, author: `alice`, origin: `same_repo`, untrusted: false })).toBe(`pull_request #7 on feat/login (abc1234) by alice`)
    })

    it(`says what a review decided`, () => {
        expect(runEventText({ event: `pull_request_review`, repo: `a/b`, number: 7, reviewState: `changes_requested`, reviewedSha: `abc1234def`, origin: `same_repo`, untrusted: false })).toBe(`pull_request_review #7 changes requested`)
    })
})

describe(`why a crew step has no machine`, () => {
    const sentence = `The Keleustes Sandbox dev box was stopped by Alice; start it to continue.`

    it(`reads the engine's class and sentence from the step's error`, () => {
        expect(stepWait({ error: `deferred:no_host:stopped_by_user: ${sentence}` })).toEqual({ reason: `stopped_by_user`, message: sentence })
        expect(stepWait({ error: `no_host_skipped:repo_not_attached: No machine has acme/api; add it to a Keleustes Sandbox.` })).toEqual({ reason: `repo_not_attached`, message: `No machine has acme/api; add it to a Keleustes Sandbox.` })
        expect(stepWait({ error: `no_host_timeout: The step waited 6 hours.` })).toEqual({ reason: `no_host_timeout`, message: `The step waited 6 hours.` })
        expect(stepWait({ error: `no_host: no host offers the repository` })).toEqual({ reason: `no_host`, message: `no host offers the repository` })
    })

    it(`has nothing to say for another error, an unclassified wait or no error`, () => {
        expect(stepWait({})).toBeNull()
        expect(stepWait({ error: `` })).toBeNull()
        expect(stepWait({ error: `deferred:no_host` })).toBeNull()
        expect(stepWait({ error: `deferred:quota: GitHub quota is low` })).toBeNull()
        expect(stepWait({ error: `tests failed` })).toBeNull()
    })

    it(`adds the sentence to a crew step's rows and to no other step`, () => {
        const waiting = step({ type: `crew`, status: `waiting`, error: `deferred:no_host:failed_relaunching: The Keleustes Sandbox dev box failed to start; it is being relaunched.` })

        expect(stepRows(waiting)).toContainEqual({ key: `no machine`, value: `The Keleustes Sandbox dev box failed to start; it is being relaunched.`, prose: true })
        expect(stepRows({ ...waiting, type: `scan` }).some(r => r.key === `no machine`)).toBe(false)
        expect(stepRows(step({ type: `crew` })).some(r => r.key === `no machine`)).toBe(false)
    })
})

describe(`replyLinkLine`, () => {
    it(`says the code and the issue while a session's question is open, and where it was answered after`, () => {
        expect(replyLinkLine({ code: `K7M2QX`, issueUrl: `https://github.com/acme/api/issues/12` }, true)).toBe(`Reply with K7M2QX from chat, or comment on https://github.com/acme/api/issues/12`)
        expect(replyLinkLine({ code: `K7M2QX`, answeredVia: `slack` }, false)).toBe(`Answered from Slack`)
    })

    it(`says nothing without a link, for an answer given on the page, or for a source it does not know`, () => {
        expect(replyLinkLine(null, true)).toBe(``)
        expect(replyLinkLine({ code: `K7M2QX`, answeredVia: `console` }, false)).toBe(``)
        expect(replyLinkLine({ code: `K7M2QX`, answeredVia: `__proto__` }, false)).toBe(``)
    })
})
