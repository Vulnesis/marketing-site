// Types shared by the dependency curator's rules, its components and the ports
// that feed it. The server decides every pick (Safest, Stable, Latest, Rolling)
// and, for a transitive package, the best pick inside the range its parents
// accept; nothing here recomputes a pick. No Vue import.
import type { PolicyId, RollingWindow } from '@/shared/safe-harbour-policies'

export type VersionState = 'clean' | 'vulnerable' | 'malware'

/** One entry on a package's version history strip. */
export interface CuratorVersion {
    version: string
    state: VersionState

    /** False when the packages that depend on this one rule the version out. Shown, never picked. */
    inRange: boolean
}

/** The server's picks for one package. Missing means Safe Harbour has no clean candidate. */
export interface CuratorPicks {
    safest?: string
    stable?: string
    latest?: string

    /** The rolling target: the member of the release day of the highest version closest to the running version. */
    rolling?: string

    /** Rolling one release day back: the member of that day closest to the running version. */
    rollingDay1?: string

    /** Rolling one release back by version order. */
    rollingSemver1?: string
}

/** Present only for a package nothing in the manifest declares itself. */
export interface TransitiveInfo {

    /** Names of the packages that pull it in, nearest first. */
    parents: string[]

    /** Human wording of the parents, for example "next and 4 more". */
    viaLabel: string

    /** The path from a direct dependency, for the row detail. */
    chain: string

    /** The manifest section an override is written to, for example "package.json > overrides". */
    section: string

    /** Why the offered versions are limited, for example "express asks for ~0.1.x". */
    rangeNote: string

    /** When this direct parent reaches that version it brings a clean copy and nothing needs writing. */
    clearedBy?: { parent: string, from: string }
}

export interface CuratorPackage {

    /** `file::name`, unique across the manifest set. */
    key: string
    file: string

    /** Declaration section for a direct package, for example `dependencies`. */
    section?: string
    ecosystem: string
    name: string
    installed: string

    /** Prefix kept when the version is rewritten, for example `^`. */
    prefix?: string

    /** What is wrong with the installed version, for example "3 vulnerabilities". Empty when clean. */
    problem: string
    versions: CuratorVersion[]
    picks: CuratorPicks
    transitive?: TransitiveInfo

    /** Where the versions came from when no registry knew the package: GitHub releases or tags. Absent for a registry. */
    versionSource?: VersionSource

    /** owner/name of the repository read for versionSource. */
    sourceRepo?: string

    /** How many releases or tags were read. */
    releasesRead?: number
}

export type RouteId = 'override' | 'parent' | 'leave'
export type Group = 'needs' | 'ready' | 'same'

/** What the person has chosen. Everything else is derived. */
export interface Selection {
    policy: PolicyId

    /** Which window Rolling reads. Absent means the newest release day. */
    rollingWindow?: RollingWindow

    /** key to version. */
    pins: Record<string, string>

    /** key to true once a held-back change has been accepted. */
    accepted: Record<string, boolean>

    /** key to true when a change is left out of the pull request. */
    leftOut: Record<string, boolean>

    /** key to route for a transitive package. Absent means `override`. */
    routes: Record<string, RouteId>

    /** What to do with a package Safe Harbour has no versions for. Absent means keep it as it is. */
    noVersion?: Record<string, NoVersionChoice>

    /** A version typed by hand for such a package, with what Vulnesis VDB said about it. */
    manual?: Record<string, ManualVersion>
}

export type FileKind = 'manifest' | 'lock'

/** One file as the server returns it: the text before and the final text after. */
export interface CuratorFile {
    path: string
    kind: FileKind
    ecosystem: string
    original: string
    final: string

    /** How a lockfile was generated, for the read-only banner. */
    generator?: string

    /** A caveat shown above the file, for example that pip has no lockfile. */
    note?: string
}

export type LockStatus = 'ready' | 'generating' | 'failed' | 'none'

export type VersionSource = 'github-releases' | 'github-tags'

/** A package with no versions to choose from: keep it, give a version by hand, or leave it out. */
export type NoVersionChoice = 'keep' | 'manual' | 'out'

/** A version typed by hand and the server's check of it (POST /curator/check-version). */
export interface ManualVersion {

    /** What goes into the manifest: the input, or the version a Go tag or commit resolved to. */
    version: string

    /** What the person typed. */
    typed: string

    /** Vulnesis VDB lists this version. Unknown is never cleared. */
    known: boolean
    cleared: boolean
    vulnerabilityCount: number
    exploitCount: number
    malware: boolean

    /** What the server said, when it has something to say. */
    message: string
}
