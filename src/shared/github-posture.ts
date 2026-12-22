// GitHub posture findings: misconfigurations the Vulnesis GitHub engine
// (vdb-sca-match ghaudit) files from GitHub App events, through vdb-site's
// github_posture.go, and that `vulnesis gha audit` files from the CLI.
//
// An event-driven finding has no SARIF snapshot behind it, so everything the
// page shows is written onto the Finding when it is filed: the rule's text in
// detectionDescription, and the context below in exploitIntelligenceJSON
// under `githubPosture`. These helpers read it; they never throw on a
// malformed or absent value.
import type { Finding } from '@/composables/useScannerResults'

export interface PostureEdit { path: string; startLine: number; endLine: number; replacement: string }
export interface PostureFix { description: string; edits?: PostureEdit[]; setting?: string }

export interface PostureLocation {
    path?: string
    startLine?: number
    startColumn?: number
    endLine?: number
    snippet?: string
    job?: string
    step?: string
    settingsPath?: string
    scope?: 'repo' | 'org' | 'file' | string
}

export interface PostureContext {
    ruleId: string
    task: 'workflows' | 'actions' | 'settings' | 'org' | string
    severity?: string
    confidence?: 'high' | 'medium' | 'low' | string
    location: PostureLocation
    evidence: Record<string, unknown>
    adjustments: string[]
    fix: PostureFix | null
    url: string
    fingerprint?: string
    commit?: string
    branch?: string
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === `object` && v !== null && !Array.isArray(v)

const str = (v: unknown): string => (typeof v === `string` ? v : ``)

/** The posture context of a finding, or null when it is not a posture finding. */
export const postureContextOf = (f: Pick<Finding, 'exploitIntelligenceJSON'> | null | undefined): PostureContext | null => {
    if (!f?.exploitIntelligenceJSON) return null
    let doc: unknown
    try {
        doc = JSON.parse(f.exploitIntelligenceJSON)
    } catch {
        return null
    }
    const p = isObj(doc) ? doc.githubPosture : undefined
    if (!isObj(p) || !str(p.ruleId)) return null
    const loc = isObj(p.location) ? p.location : {}

    const fix = isObj(p.fix) && str(p.fix.description)
        ? {
            description: str(p.fix.description),
            setting: str(p.fix.setting) || undefined,
            edits: Array.isArray(p.fix.edits)
                ? p.fix.edits.filter(isObj).map(e => ({
                    path: str(e.path), startLine: Number(e.startLine) || 0, endLine: Number(e.endLine) || 0, replacement: str(e.replacement),
                })).filter(e => e.path && e.startLine > 0)
                : [],
        }
        : null

    return {
        ruleId: str(p.ruleId),
        task: str(p.task),
        severity: str(p.severity) || undefined,
        confidence: str(p.confidence) || undefined,
        location: {
            path: str(loc.path) || undefined,
            startLine: Number(loc.startLine) || undefined,
            startColumn: Number(loc.startColumn) || undefined,
            endLine: Number(loc.endLine) || undefined,
            snippet: str(loc.snippet) || undefined,
            job: str(loc.job) || undefined,
            step: str(loc.step) || undefined,
            settingsPath: str(loc.settingsPath) || undefined,
            scope: str(loc.scope) || undefined,
        },
        evidence: isObj(p.evidence) ? p.evidence : {},
        adjustments: Array.isArray(p.adjustments) ? p.adjustments.map(String) : [],
        fix,
        url: safeGitHubUrl(str(p.url)),
        fingerprint: str(p.fingerprint) || undefined,
        commit: str(p.commit) || undefined,
        branch: str(p.branch) || undefined,
    }
}

/** Only https://github.com links are rendered: the value came from a stored row. */
export const safeGitHubUrl = (u: string): string => {
    try {
        const url = new URL(u)

        return url.protocol === `https:` && url.hostname === `github.com` ? url.toString() : ``
    } catch {
        return ``
    }
}

/** What the finding is about, in words: "ci.yml › job build › step greet", or the settings page. */
export const postureWhere = (c: PostureContext): string => {
    const l = c.location
    if (l.path) {
        const parts = [l.startLine ? `${l.path}:${l.startLine}` : l.path]
        if (l.job) parts.push(`job ${l.job}`)
        if (l.step) parts.push(`step ${l.step}`)

        return parts.join(` › `)
    }
    if (l.settingsPath) return `${l.scope === `org` ? `organisation` : `repository`} settings › ${l.settingsPath}`

    return l.scope === `org` ? `organisation settings` : `repository settings`
}

export const POSTURE_TASK_LABEL: Record<string, string> = {
    workflows: `Workflow`,
    actions: `Action supply chain`,
    settings: `Repository settings`,
    org: `Organisation settings`,
}

/** The evidence worth showing as facts, in a fixed order, as label/value pairs. */
export const postureFacts = (c: PostureContext): Array<{ label: string; value: string }> => {
    const out: Array<{ label: string; value: string }> = []
    const e = c.evidence

    const add = (label: string, v: unknown): void => {
        if (v === undefined || v === null || v === ``) return
        const value = Array.isArray(v) ? v.map(String).join(`, `) : String(v)
        if (value) out.push({ label, value })
    }

    add(`trigger`, e.trigger ?? e.triggers)
    add(`expression`, e.expression)
    add(`source`, e.source)
    add(`who controls it`, actorLabel(str(e.actor)))
    add(`reaches it via`, e.via)
    add(`sink`, e.sink)
    add(`uses`, e.uses ?? e.action)
    add(`checkout ref`, e.checkoutRef)
    add(`executed by`, e.executedBy)
    add(`resolved SHA`, e.resolvedSha)
    add(`advisory`, e.advisory)
    add(`fixed in`, e.fixedIn)
    add(`token write scopes`, e.write)
    add(`missing`, e.missing)

    return out
}

const actorLabel = (a: string): string => {
    switch (a) {
    case `anyone`: return `any GitHub user`
    case `writer`: return `users with write access`
    case `caller`: return `whatever the calling workflow passes`
    }

    return ``
}

// The Software Factory template that opens a draft pull request for a rule.
// Mirrors vdb-site ghPostureFixEvent (github_posture.go) and the templates in
// factory_templates_events.go.
const FIX_TEMPLATES: Record<string, string> = {
    'VNX-GH-003': `split-pull-request-target`,
    'VNX-GH-001': `move-expressions-to-env`,
    'VNX-GH-002': `move-expressions-to-env`,
    'VNX-GH-020': `move-expressions-to-env`,
    'VNX-GH-101': `pin-actions`,
    'VNX-GH-102': `pin-actions`,
    'VNX-GH-103': `pin-actions`,
    'VNX-GH-007': `least-privilege-permissions`,
    'VNX-GH-008': `least-privilege-permissions`,
    'VNX-GH-009': `least-privilege-permissions`,
    'VNX-GH-221': `add-security-files`,
}

/** The fix template for a rule, or '' when the Factory has none. */
export const postureFixTemplate = (ruleId: string): string => FIX_TEMPLATES[ruleId.toUpperCase()] ?? ``

/** The edits rendered for review: one block per edit, in line order. */
export const postureEditBlocks = (fix: PostureFix | null): Array<{ key: string; where: string; text: string }> =>
    (fix?.edits ?? [])
        .slice()
        .sort((a, b) => a.path.localeCompare(b.path) || a.startLine - b.startLine)
        .map(e => ({
            key: `${e.path}:${e.startLine}`,
            where: e.endLine > e.startLine ? `${e.path}:${e.startLine}-${e.endLine}` : `${e.path}:${e.startLine}`,
            text: e.replacement,
        }))
