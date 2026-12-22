/**
 * What started a coding-agent session (.repo/session-trigger.md).
 *
 * Every start request (`POST /v1/belai/hosts/{id}/dispatches`) may carry a
 * `trigger`. vdb-site keeps it on the dispatch and returns it with the session,
 * and belai gives the agent the same facts as one line of context. The browser
 * and the Strix Call worker may only send the sources in `CLIENT_TRIGGER_SOURCES`;
 * the server fills `workflow` (a factory run) and `pix_assistant`, and only the
 * server fills the run, event and delivery fields.
 *
 * Every field is text someone else wrote (a workflow name, a note). Render it as
 * text, never as HTML.
 */

export const TRIGGER_SOURCES = [`pix_call`, `console`, `finding`, `pull_request`, `fleet`, `workflow`, `pix_assistant`] as const
export type TriggerSource = typeof TRIGGER_SOURCES[number]

export const CLIENT_TRIGGER_SOURCES = [`pix_call`, `console`, `finding`, `pull_request`, `fleet`] as const
export type ClientTriggerSource = typeof CLIENT_TRIGGER_SOURCES[number]

/** How a workflow run was started (`FactoryRun.triggerKind`). */
export type TriggerVia = `webhook` | `cron` | `manual` | `kanban` | `finding` | `label`

export interface SessionTrigger {
    source: TriggerSource
    via?: TriggerVia | string
    runId?: string
    workflowId?: string
    workflowName?: string

    /** The GitHub event name of a webhook run (`pull_request`, `issues`). */
    event?: string
    action?: string

    /** `X-GitHub-Delivery` of the webhook that started the run. */
    delivery?: string

    /** What the run was about, `owner/repo#12`. */
    subject?: string
    repo?: string
    note?: string
}

/** What a client may send: a source and a note, nothing the server vouches for. */
export interface ClientTrigger {
    source: ClientTriggerSource
    note?: string
}

const NOTE_MAX = 200

const clean = (v: unknown, max = 120): string | undefined => {
    if (typeof v !== `string`) return undefined
    // eslint-disable-next-line no-control-regex
    const s = v.replace(/[\u0000-\u001f\u007f]+/g, ` `).replace(/\s+/g, ` `).trim().slice(0, max)

    return s || undefined
}

/** A client trigger, its note cut to what the server keeps. */
export const clientTrigger = (source: ClientTriggerSource, note?: string): ClientTrigger => {
    const n = clean(note, NOTE_MAX)

    return n ? { source, note: n } : { source }
}

/** A trigger from an API body, or null when it is missing or names no known source. */
export const parseTrigger = (raw: unknown): SessionTrigger | null => {
    if (!raw || typeof raw !== `object`) return null
    const r = raw as Record<string, unknown>
    const source = r.source
    if (typeof source !== `string` || !(TRIGGER_SOURCES as readonly string[]).includes(source)) return null
    const t: SessionTrigger = { source: source as TriggerSource }
    for (const key of [`via`, `runId`, `workflowId`, `workflowName`, `event`, `action`, `delivery`, `subject`, `repo`] as const) {
        const v = clean(r[key])
        if (v) t[key] = v
    }
    const note = clean(r.note, NOTE_MAX)
    if (note) t.note = note

    return t
}

const VIA_WORDS: Record<string, string> = {
    webhook: `a GitHub webhook`,
    cron: `its schedule`,
    manual: `a manual run`,
    kanban: `a card sent from the board`,
    finding: `a finding`,
    label: `a GitHub label`,
}

const event = (t: SessionTrigger): string => {
    if (!t.event) return VIA_WORDS[t.via ?? ``] ?? ``
    const what = `${t.event.replace(/_/g, ` `)}${t.action ? ` ${t.action.replace(/_/g, ` `)}` : ``}`

    return `a GitHub ${what} webhook`
}

/**
 * One plain sentence: what started the session. Used by the "Started as" row and
 * by Strix Call, which reads it out, so it holds no ids beyond the run's.
 */
export const describeTrigger = (t: SessionTrigger | null): string => {
    if (!t) return ``
    switch (t.source) {
        case `pix_call`: return t.note ? `Started from a Strix Call: ${t.note}` : `Started from a Strix Call`
        case `console`: return `Started from the console`
        case `finding`: return t.note ? `Started from a finding: ${t.note}` : `Started from a finding`
        case `pull_request`: return t.note ? `Started on a pull request: ${t.note}` : `Started on a pull request`
        case `fleet`: return `Started as a worker from the console`
        case `pix_assistant`: return `Started by the Strix assistant`
        case `workflow`: {
            const name = t.workflowName ? `workflow "${t.workflowName}"` : `a workflow`
            const by = event(t)
            const on = t.subject ?? t.repo

            return `Started by ${name}${by ? `, triggered by ${by}` : ``}${on ? ` on ${on}` : ``}`
        }
    }
}

/** A short label for a chip or a table cell. */
export const TRIGGER_LABELS: Record<TriggerSource, string> = {
    pix_call: `Strix Call`,
    console: `Resolve Platform`,
    finding: `Finding`,
    pull_request: `Pull request`,
    fleet: `Resolve Platform worker`,
    workflow: `Workflow`,
    pix_assistant: `Strix assistant`,
}

export const triggerLabel = (t: SessionTrigger | null): string => {
    if (!t) return ``
    if (t.source !== `workflow` || !t.via) return TRIGGER_LABELS[t.source]

    return `Workflow (${t.via === `cron` ? `schedule` : t.via})`
}
