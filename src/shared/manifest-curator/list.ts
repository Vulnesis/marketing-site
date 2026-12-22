// Turns evaluated packages into the flat list the Workflow view renders: a group
// head, then each row, then the open row's detail (version history strip, the
// problems in its resolved tree, the routes for a transitive problem). Pure and
// tested, so the components only loop. Wording that explains a pick lives here
// so it is tested too. No Vue import.
import { policyMeta, type PolicyId } from '@/shared/safe-harbour-policies'
import { evaluateAll, hasNoVersions, noVersionChoice, openProblemCount, routeOptions, treeKids, type Evaluated, type RouteOption, type TreeKid } from '@/shared/manifest-curator/evaluate'
import { compareVersions } from '@/shared/manifest-curator/version'
import type { CuratorPackage, Group, ManualVersion, NoVersionChoice, Selection, VersionState } from '@/shared/manifest-curator/types'

export type Tone = 'ok' | 'warn' | 'bad' | 'mute' | 'acc'

export interface Reason {
    tone: Tone
    text: string
}

export interface HeadItem {
    type: 'head'
    group: Group
    count: number
}

export interface RowItem {
    type: 'row'
    key: string
    evaluated: Evaluated
    open: boolean
    reasons: Reason[]
}

export interface StripCell {
    version: string
    state: VersionState
    inRange: boolean
    tags: string[]
    installed: boolean
    target: boolean
    pinned: boolean
}

export interface DetailItem {
    type: 'detail'
    key: string
    evaluated: Evaluated
    note: string
    cells: StripCell[]
    kids: TreeKid[]
    routes: RouteOption[]
    canAccept: boolean
    hasPin: boolean
    leftOut: boolean

    /** Set for a package with no versions: the row's choice and any version typed by hand. */
    noVersion?: { choice: NoVersionChoice, manual?: ManualVersion }

    /** Where the versions came from, when it was not a registry. */
    source: SourceLine | null
}

/** Marks rows left out of a long group. */
export interface MoreItem {
    type: 'more'
    group: Group
    hidden: number
}

export type ListItem = HeadItem | RowItem | DetailItem | MoreItem

export interface ListFilter {
    file: string
    query: string
    showSame: boolean
    openKey: string

    /** Most rows drawn in one group; the rest sit behind a Show more row. The open row is always drawn. */
    limit?: number
}

const PICK_LABELS = { safest: 'Safest', stable: 'Stable', latest: 'Latest', rolling: 'Rolling' } as const

// What the row is about: the outcome, in one phrase.
const primaryReason = (e: Evaluated): Reason => {
    const pkg = e.pkg

    if (pkg.transitive && e.cleared) return { tone: 'ok', text: `Cleared by ${pkg.transitive.clearedBy?.parent} ${pkg.transitive.clearedBy?.from}` }
    if (hasNoVersions(pkg) && e.pin === undefined) {
        if (e.source === 'manual') return { tone: 'acc', text: `Set by hand to ${e.target}` }

        return { tone: 'warn', text: 'No versions to choose from' }
    }
    if (e.pick === undefined && e.pin === undefined) return { tone: 'bad', text: 'No safe version exists' }
    if (!e.changed && e.installedState === 'malware') return { tone: 'bad', text: 'Malware report, nothing changes' }
    if (pkg.transitive && e.route === 'leave') return { tone: 'warn', text: 'Left as is, still flagged' }
    if (e.changed && e.installedState !== 'clean') return { tone: 'ok', text: `Fixes ${pkg.problem}` }
    if (e.changed) return { tone: 'mute', text: 'Routine update' }

    return { tone: 'mute', text: 'Already clean' }
}

// What the person should know about how it is handled, when there is something to say.
const secondaryReason = (e: Evaluated, openProblems: number, leftOut: boolean): Reason | undefined => {
    const pkg = e.pkg

    if (e.pin !== undefined) return { tone: 'acc', text: 'Pinned by you' }
    if (e.needs && e.changed) return { tone: 'warn', text: 'Held back' }
    if (pkg.transitive && e.included) return { tone: 'mute', text: `Writes ${pkg.transitive.section}` }
    if (!pkg.transitive && openProblems > 0) return { tone: 'warn', text: `${openProblems} in its tree` }

    return leftOut ? { tone: 'mute', text: 'Left out' } : undefined
}

export const reasonsOf = (e: Evaluated, openProblems: number, leftOut: boolean): Reason[] => {
    const second = secondaryReason(e, openProblems, leftOut)

    return second ? [primaryReason(e), second] : [primaryReason(e)]
}

export const detailNote = (e: Evaluated, policy: PolicyId): string => {
    const pkg = e.pkg
    const label = policyMeta(policy).label

    if (pkg.transitive && e.cleared) return `${pkg.transitive.clearedBy?.parent} ${pkg.transitive.clearedBy?.from} brings a clean ${pkg.name} with it, so nothing needs writing here.`
    if (hasNoVersions(pkg) && e.pin === undefined) {
        return `Safe Harbour has no record of ${pkg.name} and its repository publishes no GitHub Releases or tags that could be read. Keep it as it is, give a version by hand, or leave it out of this pull request.`
    }

    let note = e.pick === undefined
        ? `Safe Harbour has no clean version of ${pkg.name} to pick, so nothing is picked.`
        : `${label} picks ${e.pick}. ${policyMeta(policy).summary}`
    if (e.pin !== undefined) note = `You pinned ${e.pin}.${e.pick === undefined ? '' : ` ${label} would pick ${e.pick}.`}`
    if (pkg.transitive?.rangeNote) note += ` Only versions its parents accept can be picked: ${pkg.transitive.rangeNote}.`
    if (e.installedState !== 'clean') note += ` Installed ${pkg.installed} has ${pkg.problem || 'a malware report'}.`
    if (e.kind === 'major') note += ' This is a major bump, so read the changelog first.'
    if (e.kind === 'downgrade') note += ' This is older than the version you run.'

    return note
}

/** The version history strip for one package: oldest to newest, picks tagged, installed and target marked. */
export const buildCells = (pkg: Pick<CuratorPackage, 'versions' | 'picks' | 'installed'>, target: string, pin?: string): StripCell[] => {
    return [...pkg.versions].sort((a, b) => compareVersions(a.version, b.version)).map(v => {
        const tags = (Object.keys(PICK_LABELS) as (keyof typeof PICK_LABELS)[])
            .filter(k => v.inRange && pkg.picks[k] === v.version)
            .map(k => PICK_LABELS[k])

        return {
            version: v.version,
            state: v.state,
            inRange: v.inRange,
            tags,
            installed: v.version === pkg.installed,
            target: v.version === target,
            pinned: pin === v.version,
        }
    })
}

const cellsOf = (e: Evaluated): StripCell[] => buildCells(e.pkg, e.target, e.pin)

const rowMatches = (p: CuratorPackage, f: ListFilter): boolean => {
    if (f.file !== 'all' && p.file !== f.file) return false
    const q = f.query.trim().toLowerCase()

    return !q || p.name.toLowerCase().includes(q)
}

/** Builds the Workflow list for the current selection and filters. */
export const buildList = (packages: readonly CuratorPackage[], selection: Selection, filter: ListFilter, evaluated = evaluateAll(packages, selection)): ListItem[] => {
    const items: ListItem[] = []

    const shown = packages.filter(p => rowMatches(p, filter))

    ;(['needs', 'ready', 'same'] as Group[]).forEach(group => {
        const rows = shown.map(p => evaluated.get(p.key)).filter((e): e is Evaluated => !!e && e.group === group)
        if (!rows.length) return
        items.push({ type: 'head', group, count: rows.length })
        if (group === 'same' && !filter.showSame) return

        const limit = filter.limit ?? Number.POSITIVE_INFINITY
        const drawn = rows.filter((e, i) => i < limit || e.key === filter.openKey)

        drawn.forEach(e => {
            const kids = treeKids(packages, evaluated, e.pkg)
            const open = filter.openKey === e.key
            const leftOut = !!selection.leftOut[e.key]

            items.push({ type: 'row', key: e.key, evaluated: e, open, reasons: reasonsOf(e, openProblemCount(kids), leftOut) })
            if (open) {
                items.push({
                    type: 'detail',
                    key: e.key,
                    evaluated: e,
                    note: detailNote(e, selection.policy),
                    cells: cellsOf(e),
                    kids,
                    routes: e.pkg.transitive ? routeOptions(e) : [],
                    canAccept: e.needs && e.changed,
                    hasPin: e.pin !== undefined,
                    leftOut,
                    noVersion: hasNoVersions(e.pkg) ? { choice: noVersionChoice(e.pkg, selection), manual: selection.manual?.[e.key] } : undefined,
                    source: versionSourceOf(e.pkg),
                })
            }
        })
        if (drawn.length < rows.length) items.push({ type: 'more', group, hidden: rows.length - drawn.length })
    })

    return items
}

export interface SourceLine {
    label: string
    note: string
}

/**
 * Where a package's versions came from, when it was not a registry: "GitHub
 * Releases" with "14 releases read, 9 cleared". Null for a registry package.
 */
export const versionSourceOf = (pkg: CuratorPackage): SourceLine | null => {
    if (!pkg.versionSource) return null
    const cleared = pkg.versions.filter(v => v.state === 'clean').length
    const what = pkg.versionSource === 'github-tags' ? 'tags' : 'releases'
    const read = pkg.releasesRead ?? 0
    const label = pkg.versionSource === 'github-tags' ? 'GitHub tags' : 'GitHub Releases'
    const repo = pkg.sourceRepo ? ` of ${pkg.sourceRepo}` : ''

    return { label, note: `${read} ${read === 1 ? what.slice(0, -1) : what} read${repo}, ${cleared} cleared` }
}

/** What Vulnesis VDB said about a version typed by hand. Unknown is never called cleared. */
export const manualCheckText = (m: ManualVersion | undefined): { tone: 'ok' | 'warn' | 'bad' | 'mute', text: string } | null => {
    if (!m || !m.version) return null
    if (m.malware) return { tone: 'bad', text: `${m.version} has a malware report.` }
    if (!m.known) return { tone: 'warn', text: m.message || `${m.version} is not in Vulnesis VDB, so it is written as you typed it and is not checked.` }
    if (m.cleared) return { tone: 'ok', text: `${m.version} has no known vulnerability or exploit.` }
    const parts = [`${m.vulnerabilityCount} known ${m.vulnerabilityCount === 1 ? 'vulnerability' : 'vulnerabilities'}`]

    if (m.exploitCount) parts.push(`${m.exploitCount} with a public exploit`)

    return { tone: 'warn', text: `${m.version} has ${parts.join(', ')}.` }
}
