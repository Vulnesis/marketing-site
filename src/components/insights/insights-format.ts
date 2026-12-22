// Formatting for the insights surfaces, one place, so a duration is "4d 6h" everywhere
// and not "367,200" in one panel and "4.25 days" in another.
//
// The one rule that matters: an absent value renders as absent ("—" or "not measured"),
// never as zero. "We found no secrets" and "we could not look" are different claims, and
// this file is the last place that distinction can be lost before a human reads it.

import type { InsightsMetric } from '@/composables/useInsightsGraph'
import { resolveThemeColours, type ThemeName } from '@/composables/useCanvasPlot'

// ─── values ──────────────────────────────────────────────────────────────────

export function formatMetricValue(m: InsightsMetric): string {
    if (m.valueNum !== null && m.valueNum !== undefined) {
        return formatNumber(m.valueNum, m.unit)
    }
    if (m.valueText !== null && m.valueText !== undefined && m.valueText !== '') {
        return m.valueText
    }
    if (m.valueBool !== null && m.valueBool !== undefined) {
        return m.valueBool ? 'yes' : 'no'
    }

    return 'not measured'
}

export function isUnmeasured(m: InsightsMetric): boolean {
    return (m.valueNum === null || m.valueNum === undefined)
        && (m.valueText === null || m.valueText === undefined || m.valueText === '')
        && (m.valueBool === null || m.valueBool === undefined)
}

export function formatNumber(n: number, unit?: string): string {
    switch (unit) {
        case 'seconds':
            return formatDuration(n)
        case 'ratio':
            return `${round(n * 100, 1)}%`
        case 'percent':
            return `${round(n, 1)}%`
        case 'bytes':
            return formatBytes(n)
        case 'days':
            return `${round(n, 1)} d`
        default:
            return withCommas(round(n, 2))
    }
}

export function round(n: number, dp: number): number {
    const f = 10 ** dp

    return Math.round(n * f) / f
}

export function withCommas(n: number): string {
    return n.toLocaleString('en-US')
}

export function formatBytes(n: number): string {
    if (n < 1024) return `${n} B`
    if (n < 1024 ** 2) return `${round(n / 1024, 1)} KiB`
    if (n < 1024 ** 3) return `${round(n / 1024 ** 2, 1)} MiB`

    return `${round(n / 1024 ** 3, 2)} GiB`
}

// formatDuration keeps the two most significant units: "4d 6h", "2h 15m", "45s". Precision a
// human reads, not precision a computer stored.
export function formatDuration(seconds: number): string {
    if (seconds < 0) return '—'
    if (seconds < 1) return `${round(seconds, 2)}s`
    const units: Array<[string, number]> = [['y', 31536000], ['d', 86400], ['h', 3600], ['m', 60], ['s', 1]]
    const parts: string[] = []
    let rest = Math.round(seconds)
    for (const [label, size] of units) {
        if (rest >= size) {
            parts.push(`${Math.floor(rest / size)}${label}`)
            rest %= size
        }
        if (parts.length === 2) break
    }

    return parts.length ? parts.join(' ') : '0s'
}

// ─── time ────────────────────────────────────────────────────────────────────

export function formatEpoch(ms?: number | null): string {
    if (!ms) return '—'

    return new Date(ms).toLocaleString(undefined, {
        year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
    })
}

export function formatEpochDate(ms?: number | null): string {
    if (!ms) return '—'

    return new Date(ms).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })
}

export function formatAgo(ms?: number | null): string {
    if (!ms) return '—'
    const s = Math.max(0, (Date.now() - ms) / 1000)
    if (s < 90) return 'just now'
    if (s < 5400) return `${Math.round(s / 60)}m ago`
    if (s < 129600) return `${Math.round(s / 3600)}h ago`

    return `${Math.round(s / 86400)}d ago`
}

// ─── record fields ───────────────────────────────────────────────────────────
// The evidence drawer and records tables render full rows. Field names arrive as column
// names (camelCase); this maps them to human labels and formats the values that are not
// plain strings. A field with no entry still renders, unknown data must never be dropped
// for want of a label.

const FIELD_LABELS: Record<string, string> = {
    sha: 'SHA',
    url: 'URL',
    message: 'Message',
    authoredAt: 'Authored',
    committedAt: 'Committed',
    authorName: 'Author',
    authorEmail: 'Author email',
    authorLogin: 'Author login',
    authorIsBot: 'Author is a bot',
    authorBotKind: 'Bot kind',
    committerName: 'Committer',
    committerEmail: 'Committer email',
    coAuthorsJson: 'Co-authors',
    parentCount: 'Parents',
    signed: 'Signed',
    verification: 'Signature verification',
    filesChanged: 'Files changed',
    insertions: 'Insertions',
    deletions: 'Deletions',
    pathsJson: 'Paths touched',
    cycleTimeSeconds: 'Cycle time',

    name: 'Name',
    email: 'Email',
    login: 'Login',
    isBot: 'Bot',
    botKind: 'Bot kind',
    botRule: 'Bot rule',
    emailKind: 'Email kind',
    aliasesJson: 'Merged aliases',
    affiliationCompany: 'Affiliation',
    affiliationValidFrom: 'Affiliation from',
    affiliationValidUntil: 'Affiliation until',
    affiliationSource: 'Affiliation source',
    firstSeenAt: 'First seen',
    lastSeenAt: 'Last seen',
    commits: 'Commits',
    commitsInWindow: 'Commits in window',
    filesTouched: 'Files touched',
    tenureSeconds: 'Tenure',
    status: 'Status',

    path: 'Path',
    language: 'Language',
    tagsJson: 'Tags',
    sizeBytes: 'Size',
    lines: 'Lines',
    code: 'Code lines',
    comments: 'Comment lines',
    blanks: 'Blank lines',
    complexity: 'Complexity',
    binary: 'Binary',
    authors: 'Authors',
    lastChangedAt: 'Last changed',
    topAuthorEmail: 'Top author',
    topAuthorShare: 'Top author share',
    distinctAuthors: 'Distinct authors',

    purl: 'Package URL',
    bomRef: 'BOM ref',
    ecosystem: 'Ecosystem',
    manifestPath: 'Manifest',
    scope: 'Scope',
    discoveredVia: 'Discovered via',
    declaredVersion: 'Declared version',
    resolvedVersion: 'Resolved version',
    latestVersion: 'Latest version',
    versionsBehind: 'Versions behind',
    publishedAt: 'Published',
    ageSeconds: 'Age',
    eol: 'End of life',
    advisoryCount: 'Advisories',

    number: 'Number',
    title: 'Title',
    state: 'State',
    stateReason: 'State reason',
    labelsJson: 'Labels',
    openedAt: 'Opened',
    closedAt: 'Closed',
    mergedAt: 'Merged',
    readyForReviewAt: 'Ready for review',
    firstResponseAt: 'First response',
    firstReviewAt: 'First review',
    answeredAt: 'Answered',
    mergedByLogin: 'Merged by',
    additions: 'Additions',
    changedFiles: 'Changed files',
    commentCount: 'Comments',
    reviewerCount: 'Reviewers',
    approvalStatus: 'Approval',
    timeInDraftSeconds: 'Time in draft',
    timeToFirstResponseSeconds: 'Time to first response',
    timeToFirstReviewSeconds: 'Time to first review',
    timeToMergeSeconds: 'Time to merge',
    timeToCloseSeconds: 'Time to close',
    timeToAnswerSeconds: 'Time to answer',
    timeInLabelJson: 'Time in label',
    openEnded: 'Still open',

    pullRequestUrl: 'Pull request',
    reviewerLogin: 'Reviewer',
    reviewerEmail: 'Reviewer email',
    submittedAt: 'Submitted',

    isDefault: 'Default branch',
    merged: 'Merged',
    branchedAt: 'Branched',
    lastCommitAt: 'Last commit',
    aheadBy: 'Ahead by',
    behindBy: 'Behind by',

    nodeId: 'Node id',
    kind: 'Kind',
    qualifiedName: 'Qualified name',
    startLine: 'Start line',
    endLine: 'End line',
    exported: 'Exported',
    propertiesJson: 'Properties',
    edgeId: 'Edge id',
    fromNodeId: 'From',
    toNodeId: 'To',
    confidence: 'Confidence',
    resolution: 'Resolution',
}

export function fieldLabel(key: string): string {
    return FIELD_LABELS[key] ?? key
}

const EPOCH_FIELDS = new Set([
    'authoredAt',
'committedAt',
'firstSeenAt',
'lastSeenAt',
'lastChangedAt',
'publishedAt',
    'openedAt',
'closedAt',
'mergedAt',
'readyForReviewAt',
'firstResponseAt',
'firstReviewAt',
    'answeredAt',
'submittedAt',
'branchedAt',
'lastCommitAt',
    'affiliationValidFrom',
'affiliationValidUntil',
])
const DURATION_FIELDS = new Set([
    'cycleTimeSeconds',
'tenureSeconds',
'ageSeconds',
'timeInDraftSeconds',
    'timeToFirstResponseSeconds',
'timeToFirstReviewSeconds',
'timeToMergeSeconds',
    'timeToCloseSeconds',
'timeToAnswerSeconds',
])

// formatFieldValue renders one record field for a human. JSON-carrying columns are parsed
// and summarised; unknown shapes fall back to their raw representation rather than vanish.
export function formatFieldValue(key: string, value: unknown): string {
    if (value === null || value === undefined || value === '') return '—'
    if (typeof value === 'boolean') return value ? 'yes' : 'no'
    if (typeof value === 'number') {
        if (EPOCH_FIELDS.has(key)) return formatEpoch(value)
        if (DURATION_FIELDS.has(key)) return formatDuration(value)
        if (key === 'sizeBytes') return formatBytes(value)
        if (key === 'topAuthorShare') return `${round(value * 100, 1)}%`

        return withCommas(value)
    }
    if (typeof value === 'string') {
        if (key.endsWith('Json')) {
            try {
                const parsed = JSON.parse(value)
                if (Array.isArray(parsed)) {
                    return parsed.map(p =>
                        typeof p === 'object' && p !== null
                            ? String((p as Record<string, unknown>).name
                                ?? (p as Record<string, unknown>).email ?? JSON.stringify(p))
                            : String(p)).join(', ')
                }

                return JSON.stringify(parsed)
            } catch { return value }
        }

        return value
    }

    return JSON.stringify(value)
}

// hiddenRecordFields are internals a record row should not surface as data.
const HIDDEN_RECORD_FIELDS = new Set(['uuid', 'orgId', 'insightsRunUuid', 'createdAt'])

// recordFields orders a record's fields for display: the identifying ones the type is
// usually read by first, everything else after, nothing dropped.
export function recordFields(record: Record<string, unknown>): Array<[string, unknown]> {
    const priority = ['sha', 'path', 'purl', 'name', 'title', 'url', 'email', 'message']
    const entries = Object.entries(record).filter(([k]) => !HIDDEN_RECORD_FIELDS.has(k))

    return entries.sort(([a], [b]) => {
        const pa = priority.indexOf(a)
        const pb = priority.indexOf(b)
        if (pa !== -1 || pb !== -1) return (pa === -1 ? 99 : pa) - (pb === -1 ? 99 : pb)

        return a.localeCompare(b)
    })
}

// ─── graph node/metric look ──────────────────────────────────────────────────

export const NODE_COLORS: Record<string, string> = {
    repo: `rgb(var(--v-theme-info))`,
    file: `rgb(var(--v-theme-grey-600))`,
    folder: `rgb(var(--v-theme-neutral-tan))`,
    function: `rgb(var(--v-theme-accent-cyan))`,
    method: `var(--vx-blue)`,
    class: `rgb(var(--v-theme-accent-purple))`,
    interface: `var(--vx-qa-required)`,
    dependency: `rgb(var(--v-theme-warning))`,
    package: `var(--vx-sev-medium)`,

    // Egress reads cool against the warm dependency amber on purpose: a host is
    // not a package, and the two used to be drawn as if they were.
    egress_domain: `rgb(var(--v-theme-accent-cyan))`,
    route: `rgb(var(--v-theme-success))`,
    service: `rgb(var(--v-theme-success))`,
    workflow: `rgb(var(--v-theme-primary))`,
    contributor: `rgb(var(--v-theme-error))`,
    container_image: `rgb(var(--v-theme-accent-cyan))`,
    container_registry: `rgb(var(--v-theme-accent-cyan))`,
    iac_resource: `rgb(var(--v-theme-success))`,
    iac_provider: `rgb(var(--v-theme-success))`,
    helm_chart: `rgb(var(--v-theme-info))`,
    helm_registry: `rgb(var(--v-theme-info))`,
    terraform_module: `rgb(var(--v-theme-accent-purple))`,
    terraform_provider: `rgb(var(--v-theme-accent-purple))`,
    terraform_registry: `rgb(var(--v-theme-accent-purple))`,
    npm_registry: `rgb(var(--v-theme-error))`,
    maven_registry: `rgb(var(--v-theme-warning))`,
    package_registry: `var(--vx-sev-medium)`,

    // Security-intel kinds (loaded per repo, off by default). Warm/alert hues so a
    // vulnerability reads apart from the cool code/dependency graph around it.
    finding: `var(--vx-sev-critical)`,
    malware: `var(--vx-danger-fg)`,
    eol: `var(--vx-warn-fg)`,
    kev: `rgb(var(--v-theme-error))`,
    exploit: `var(--vx-sev-high)`,
    bug_bounty: `rgb(var(--v-theme-accent-purple))`,
    detection_rule: `rgb(var(--v-theme-accent-cyan))`,
    cbom: `var(--vx-qa-required)`,
    aibom: `rgb(var(--v-theme-primary))`,

    // Attack-surface kinds, synthesised client-side by the finding page's graph
    // embed (exposure-graph.ts) from cloudscan data — never sent by the insights
    // API and never listed in the /resolve/graph filter row. The internet node is
    // the hottest hue on the canvas because it is the claim the page exists for.
    internet: `rgb(var(--v-theme-error))`,
    cloud_resource: `var(--vx-sev-high)`,
}

const NODE_COLOR_DEFAULT = `rgb(var(--v-theme-neutral-tan))`

/** A node kind's colour as CSS (theme tokens), for a style binding. */
export function nodeColor(kind: string): string {
    return NODE_COLORS[kind] ?? NODE_COLOR_DEFAULT
}

/**
 * Every node kind's colour resolved for the current theme, for the canvas, which
 * cannot paint a `var()`. Resolve once per theme change, not per node.
 */
export const resolveNodeColors = (theme?: ThemeName): ((kind: string) => string) => {
    const resolved = resolveThemeColours({ ...NODE_COLORS, [`*`]: NODE_COLOR_DEFAULT }, theme)

    return (kind: string): string => resolved[kind] ?? resolved[`*`]
}

// Keyed the same way as NODE_COLORS above, so a new node kind is one line in
// each map rather than a map entry plus a switch case.
const NODE_ICONS: Record<string, string> = {
    repo: 'mdi-source-repository',
    file: 'mdi-file-outline',
    folder: 'mdi-folder-outline',
    function: 'mdi-function-variant',
    method: 'mdi-function',
    class: 'mdi-cube-outline',
    interface: 'mdi-shape-outline',
    dependency: 'mdi-package-variant',
    package: 'mdi-package-variant-closed',
    egress_domain: 'mdi-dns-outline',
    route: 'mdi-routes',
    service: 'mdi-server',
    workflow: 'mdi-sitemap-outline',
    contributor: 'mdi-account-outline',
    container_image: 'mdi-docker',
    container_registry: 'mdi-database-sync-outline',
    iac_resource: 'mdi-cloud-braces',
    iac_provider: 'mdi-cloud-outline',
    helm_chart: 'mdi-kubernetes',
    helm_registry: 'mdi-anchor',
    terraform_module: 'mdi-cube-send',
    terraform_provider: 'mdi-cloud-cog-outline',
    terraform_registry: 'mdi-terraform',
    npm_registry: 'mdi-npm',
    maven_registry: 'mdi-language-java',
    package_registry: 'mdi-package-variant-closed',
    finding: 'mdi-bug-outline',
    malware: 'mdi-shield-bug-outline',
    eol: 'mdi-calendar-remove-outline',
    kev: 'mdi-alert-octagon-outline',
    exploit: 'mdi-skull-crossbones-outline',
    bug_bounty: 'mdi-cash-multiple',
    detection_rule: 'mdi-radar',
    cbom: 'mdi-key-chain-variant',
    aibom: 'mdi-robot-outline',
    internet: 'mdi-earth',
    cloud_resource: 'mdi-cloud-outline',
}

export function nodeIcon(kind: string): string {
    return NODE_ICONS[kind] ?? 'mdi-shape'
}

// Security-intel node kinds: loaded per repo after the base interior, filterable,
// and off by default. Kept in sync with the intel handler in vdb-site
// (api/internal/handler/insights_intel.go) and the filter defaults in resolve/graph.vue.
export const INTEL_NODE_KINDS = [
    'finding',
    'malware',
    'eol',
    'kev',
    'exploit',
    'bug_bounty',
    'detection_rule',
    'cbom',
    'aibom',
] as const

export const INTEL_NODE_KIND_SET: ReadonlySet<string> = new Set(INTEL_NODE_KINDS)

// Human labels for the acronym kinds the generic underscore-to-space rule would
// otherwise lowercase awkwardly.
const NODE_KIND_LABELS: Record<string, string> = {
    egress_domain: 'egress domain',
    eol: 'EOL',
    kev: 'KEV',
    cbom: 'CBOM',
    aibom: 'AI-BOM',
    bug_bounty: 'bug bounty',
    detection_rule: 'detection rule',
    cloud_resource: 'cloud resource',
}

export function nodeKindLabel(kind: string): string {
    return NODE_KIND_LABELS[kind] ?? kind.replace(/_/g, ' ')
}

export function recordTypeIcon(recordType: string): string {
    switch (recordType) {
        case 'COMMIT': return 'mdi-source-commit'
        case 'CONTRIBUTOR': return 'mdi-account-outline'
        case 'ISSUE': return 'mdi-alert-circle-outline'
        case 'PULL_REQUEST': return 'mdi-source-pull'
        case 'REVIEW': return 'mdi-check-decagram-outline'
        case 'FILE': return 'mdi-file-outline'
        case 'DEPENDENCY': return 'mdi-package-variant'
        case 'BRANCH': return 'mdi-source-branch'
        case 'GRAPH_ELEMENT': return 'mdi-graph-outline'
        default: return 'mdi-database-outline'
    }
}

export function classificationColor(label?: string): string | undefined {
    switch ((label ?? '').toLowerCase()) {
        case 'critical':
        case 'significant':
        case 'high':
            return 'error'
        case 'at risk':
        case 'watch':
        case 'minor':
        case 'stale':
            return 'warning'
        case 'clean':
        case 'active':
        case 'healthy':
        case 'none':
            return 'success'
        default:
            return undefined
    }
}

export function familyLabel(family: string): string {
    const f = family.toLowerCase()

    return f.charAt(0).toUpperCase() + f.slice(1)
}

export const FAMILY_ORDER = ['security', 'trust', 'quality', 'maintainability', 'activity', 'business', 'graph']

export function familyIcon(family: string): string {
    switch (family.toLowerCase()) {
        case 'security': return 'mdi-shield-outline'
        case 'trust': return 'mdi-handshake-outline'
        case 'quality': return 'mdi-star-check-outline'
        case 'maintainability': return 'mdi-wrench-outline'
        case 'activity': return 'mdi-pulse'
        case 'business': return 'mdi-briefcase-outline'
        case 'graph': return 'mdi-graph-outline'
        default: return 'mdi-chart-box-outline'
    }
}
