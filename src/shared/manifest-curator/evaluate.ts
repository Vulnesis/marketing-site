// The curator's rules: what a policy plus the person's choices mean for each
// package, which group a row falls in, and how a change to a parent clears a
// problem further down the resolved tree. Pure and tested; components only render.
//
// Held back: a major bump, a downgrade or a package with no safe version waits
// for the person to accept it and is left out of the pull request until then.
// A transitive row is cleared when its parent's chosen version brings a clean
// copy, so nothing is written for it. No Vue import.
import { POLICY_IDS, pickField, type PolicyId, type RollingWindow } from '@/shared/safe-harbour-policies'
import { changeKind, compareVersions, isHeavyChange, type ChangeKind } from '@/shared/manifest-curator/version'
import type { CuratorPackage, Group, NoVersionChoice, RouteId, Selection, VersionState } from '@/shared/manifest-curator/types'

export type TargetSource = 'pin' | 'manual' | 'policy' | 'none'

export interface Evaluated {
    pkg: CuratorPackage
    key: string

    /** The policy's pick, when the server has one. */
    pick?: string

    /** The pinned version, when the person pinned one. */
    pin?: string

    /** What the manifest will say after this change: the pin, else the pick, else what is installed. */
    target: string
    source: TargetSource
    changed: boolean
    kind: ChangeKind
    installedState: VersionState
    route: RouteId

    /** Waiting for the person to accept it. */
    needs: boolean

    /** A transitive package fixed by its parent's chosen version. */
    cleared: boolean

    /** Goes into the pull request. */
    included: boolean
    group: Group
}

export const emptySelection = (policy: PolicyId = 'safest'): Selection => ({
    policy,
    rollingWindow: 'day0',
    pins: {},
    accepted: {},
    leftOut: {},
    routes: {},
})

const installedStateOf = (pkg: CuratorPackage): VersionState => pkg.versions.find(v => v.version === pkg.installed)?.state ?? 'clean'

interface Facts {
    pick?: string
    pin?: string
    target: string
    changed: boolean
    kind: ChangeKind
    installedState: VersionState
}

// Waits for the person when the move is heavy, the installed version carries a
// malware report nothing replaces, or Safe Harbour has no clean candidate. A pin
// is a decision already made. A clean transitive package nobody changes never waits.
const isHeldBack = (pkg: CuratorPackage, selection: Selection, f: Facts): boolean => {
    if (f.pin !== undefined || selection.accepted[pkg.key]) return false

    // With no versions to choose from, the choice is the row's own (keep, a version
    // by hand, or left out); keeping it as it is is the default and a decision.
    if (hasNoVersions(pkg)) return false
    if (pkg.transitive && !f.changed && f.installedState === 'clean') return false

    return (f.changed && isHeavyChange(f.kind)) || (!f.changed && f.installedState === 'malware') || f.pick === undefined
}

// A transitive package is cleared when its direct parent is going into the pull
// request at a version that brings a clean copy.
const isCleared = (pkg: CuratorPackage, parentOf: (pkg: CuratorPackage) => Evaluated | undefined): boolean => {
    const clearedBy = pkg.transitive?.clearedBy
    if (!clearedBy) return false
    const parent = parentOf(pkg)

    return !!parent && parent.included && compareVersions(parent.target, clearedBy.from) >= 0
}

const placeRow = (pkg: CuratorPackage, f: Facts, state: { needs: boolean, cleared: boolean, route: RouteId, leftOut: boolean }): { included: boolean, group: Group } => {
    if (pkg.transitive) {
        return {
            included: f.changed && !state.cleared && state.route === 'override' && !state.leftOut && !state.needs,
            group: state.cleared || state.route === 'leave' || !f.changed ? 'same' : (state.needs ? 'needs' : 'ready'),
        }
    }

    return {
        included: f.changed && !state.needs && !state.leftOut,
        group: state.needs ? 'needs' : (f.changed ? 'ready' : 'same'),
    }
}

/**
 * True for a package Safe Harbour has no versions for at all: no version rows and
 * no pick under any policy (a private Go module at a pseudo-version, say). Such a
 * row offers keep as it is, a version by hand, or leave out, instead of waiting.
 */
export const hasNoVersions = (pkg: CuratorPackage): boolean =>
    !pkg.transitive && pkg.versions.length === 0 && Object.values(pkg.picks).every(v => v === undefined)

/** The row's choice; keeping it as it is is the default. */
export const noVersionChoice = (pkg: CuratorPackage, selection: Selection): NoVersionChoice => selection.noVersion?.[pkg.key] ?? 'keep'

/** The version typed by hand for a no-version package, when that is its choice. */
const manualOf = (pkg: CuratorPackage, selection: Selection): string | undefined => {
    if (!hasNoVersions(pkg) || noVersionChoice(pkg, selection) !== 'manual') return undefined
    const v = selection.manual?.[pkg.key]?.version

    return v ? v : undefined
}

/** The pick the selection's policy reads, Rolling through its window. */
export const pickOf = (pkg: CuratorPackage, selection: Selection): string | undefined => pkg.picks[pickField(selection.policy, selection.rollingWindow)]

const evaluateOne = (pkg: CuratorPackage, selection: Selection, parentOf: (pkg: CuratorPackage) => Evaluated | undefined): Evaluated => {
    const pick = pickOf(pkg, selection)
    const pin = selection.pins[pkg.key]
    const manual = manualOf(pkg, selection)
    const target = pin ?? manual ?? pick ?? pkg.installed
    const kind = changeKind(pkg.installed, target)
    const facts: Facts = { pick, pin, target, changed: target !== pkg.installed, kind, installedState: installedStateOf(pkg) }
    const { changed, installedState } = facts
    const route: RouteId = selection.routes[pkg.key] ?? 'override'
    const needs = isHeldBack(pkg, selection, facts)
    const cleared = isCleared(pkg, parentOf)
    const leftOut = !!selection.leftOut[pkg.key] || (hasNoVersions(pkg) && noVersionChoice(pkg, selection) === 'out')
    const { included, group } = placeRow(pkg, facts, { needs, cleared, route, leftOut })

    return {
        pkg,
        key: pkg.key,
        pick,
        pin,
        target,
        source: pin !== undefined ? 'pin' : manual !== undefined ? 'manual' : (pick !== undefined ? 'policy' : 'none'),
        changed,
        kind,
        installedState,
        route,
        needs,
        cleared,
        included,
        group,
    }
}

/** Evaluates every package. Direct packages first, so a transitive row can see its parent. */
export const evaluateAll = (packages: readonly CuratorPackage[], selection: Selection): Map<string, Evaluated> => {
    const out = new Map<string, Evaluated>()
    const direct = packages.filter(p => !p.transitive)

    const parentOf = (pkg: CuratorPackage): Evaluated | undefined => {
        const name = pkg.transitive?.clearedBy?.parent
        const parent = direct.find(d => d.name === name && d.ecosystem === pkg.ecosystem)

        return parent ? out.get(parent.key) : undefined
    }

    direct.forEach(p => out.set(p.key, evaluateOne(p, selection, parentOf)))
    packages.filter(p => p.transitive).forEach(p => out.set(p.key, evaluateOne(p, selection, parentOf)))

    return out
}

/** Groups evaluated rows, keeping the order the packages came in. */
export const triage = (packages: readonly CuratorPackage[], evaluated: Map<string, Evaluated>): Record<Group, Evaluated[]> => {
    const groups: Record<Group, Evaluated[]> = { needs: [], ready: [], same: [] }

    packages.forEach(p => {
        const e = evaluated.get(p.key)
        if (e) groups[e.group].push(e)
    })

    return groups
}

export interface PolicyPreview {
    policy: PolicyId

    /** Packages whose pick differs from what is installed. */
    changes: number

    /** Of those, majors and downgrades that would be held back. */
    heavy: number
}

/** What each policy would do, ignoring pins, so the person can compare before choosing. */
export const previewPolicies = (packages: readonly CuratorPackage[], window: RollingWindow = 'day0'): PolicyPreview[] => POLICY_IDS.map(policy => {
    let changes = 0
    let heavy = 0
    packages.forEach(p => {
        const pick = p.picks[pickField(policy, window)]
        if (pick === undefined || pick === p.installed) return
        changes++
        if (isHeavyChange(changeKind(p.installed, pick))) heavy++
    })

    return { policy, changes, heavy }
})

export interface Totals {
    included: number
    overrides: number
    heldBack: number
    files: string[]
}

export const totalsOf = (packages: readonly CuratorPackage[], evaluated: Map<string, Evaluated>): Totals => {
    const files = new Set<string>()
    let included = 0
    let overrides = 0
    let heldBack = 0
    packages.forEach(p => {
        const e = evaluated.get(p.key)
        if (!e) return
        if (e.included) {
            included++
            files.add(p.file)
            if (p.transitive) overrides++
        }
        if (e.needs && !e.cleared) heldBack++
    })

    return { included, overrides, heldBack, files: [...files] }
}

export interface TreeKid {
    pkg: CuratorPackage
    evaluated: Evaluated
    state: 'cleared' | 'queued' | 'open' | 'clean'
}

/** The transitive packages under a direct one that still have something to show, for its row detail. */
export const treeKids = (packages: readonly CuratorPackage[], evaluated: Map<string, Evaluated>, parent: CuratorPackage): TreeKid[] => packages
    .filter(p => p.transitive?.parents.includes(parent.name) && p.ecosystem === parent.ecosystem)
    .map(pkg => {
        const e = evaluated.get(pkg.key) as Evaluated
        let state: TreeKid['state'] = 'open'
        if (e.cleared) state = 'cleared'
        else if (e.included) state = 'queued'
        else if (e.installedState === 'clean') state = 'clean'

        return { pkg, evaluated: e, state }
    })

/** How many unresolved problems sit below a direct package. */
export const openProblemCount = (kids: readonly TreeKid[]): number => kids.filter(k => k.state === 'open' || k.state === 'queued').length

export interface RouteOption {
    id: RouteId
    pressed: boolean
    available: boolean

    /** The direct package to open, for the `parent` route. */
    parent?: string
}

/** The three ways to deal with a transitive problem. `parent` is only available when one parent can clear it. */
export const routeOptions = (e: Evaluated): RouteOption[] => {
    const clearedBy = e.pkg.transitive?.clearedBy

    return [
        { id: 'override', pressed: e.route === 'override' && !e.cleared, available: true },
        { id: 'parent', pressed: e.cleared, available: !!clearedBy, parent: clearedBy?.parent },
        { id: 'leave', pressed: e.route === 'leave', available: true },
    ]
}

/** Picks the version a click on the history strip should pin, or clears the pin when it matches the policy. */
export const pinsAfterClick = (selection: Selection, pkg: CuratorPackage, version: string): Record<string, string> => {
    const pins = { ...selection.pins }
    if (version === pickOf(pkg, selection)) delete pins[pkg.key]
    else pins[pkg.key] = version

    return pins
}

export interface NoVersionNotes {
    byHand: { name: string, version: string }[]
    kept: string[]
    leftOut: string[]
}

/** The packages with no versions, sorted by what the person chose, for the pull request body. */
export const noVersionNotes = (evaluated: Map<string, Evaluated>, selection: Selection): NoVersionNotes => {
    const out: NoVersionNotes = { byHand: [], kept: [], leftOut: [] }

    evaluated.forEach(e => {
        if (!hasNoVersions(e.pkg)) return
        const choice = noVersionChoice(e.pkg, selection)

        if (choice === 'manual' && e.source === 'manual') out.byHand.push({ name: e.pkg.name, version: e.target })
        else if (choice === 'out') out.leftOut.push(e.pkg.name)
        else out.kept.push(e.pkg.name)
    })

    return out
}
