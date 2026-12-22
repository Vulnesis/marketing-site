// The four Safe Harbour policies and what each one means, in one place. The
// console legend, the dependency curator, the marketing pages and their tests all
// read this file, so the definitions cannot drift apart. The rules themselves
// live on the server (vdb-sca-match/version Pick); this file only describes them.
// Every policy picks from versions Safe Harbour clears: no known vulnerability,
// exploit or malware report.

export type PolicyId = 'safest' | 'stable' | 'latest' | 'rolling'

export interface PolicyMeta {
    id: PolicyId
    label: string

    /** One sentence, used on cards and legends. */
    summary: string

    /** The full rule, used in tooltips, docs and marketing detail. */
    detail: string
}

export const POLICY_IDS: readonly PolicyId[] = ['safest', 'stable', 'latest', 'rolling']

export const POLICIES: readonly PolicyMeta[] = [
    {
        id: 'safest',
        label: 'Safest',
        summary: 'The highest stable release that Safe Harbour clears.',
        detail: 'Chosen by version order. A pre-release is never picked.',
    },
    {
        id: 'stable',
        label: 'Stable',
        summary: 'The stable release closest to the one you run.',
        detail: 'Closest by major, then minor, then patch, with a tie going to the higher version. It can be lower than the version you run.',
    },
    {
        id: 'latest',
        label: 'Latest',
        summary: 'The highest stable release by the ecosystem\'s own version rules.',
        detail: 'A pre-release is never picked. Where versions follow SemVer, the highest version wins whatever its date. Where versions cannot be ordered by number, the most recent release by date wins. A point release on an old branch is newer by date but is not the latest.',
    },
    {
        id: 'rolling',
        label: 'Rolling',
        summary: 'What shipped most recently, closest to the one you run.',
        detail: 'Takes every version published on the release day of the highest version, pre-releases included and malware removed, and picks the one closest to your version.',
    },
]

// Rolling is one policy with a window, never a fifth policy. The server works
// out all three windows (vdb-sca-match version.Pick); the page only chooses which
// one Rolling reads.
export type RollingWindow = 'day0' | 'day1' | 'semver1'

export interface RollingWindowMeta {
    id: RollingWindow
    label: string
    hint: string
    detail: string

    /** How the window reads in a pull request title, after "Rolling, ". */
    phrase: string
}

export const ROLLING_WINDOWS: readonly RollingWindowMeta[] = [
    {
        id: 'day0',
        label: 'Newest release day',
        hint: 'today\'s Rolling rule',
        detail: 'Takes every version published on the release day of the highest version, pre-releases included and malware removed, and picks the one closest to yours.',
        phrase: 'newest release day',
    },
    {
        id: 'day1',
        label: 'One release day earlier',
        hint: 'n-1 by date',
        detail: 'Skips the newest release day and uses the release day before it, so a fresh release has a day of exposure before you take it.',
        phrase: 'one release day earlier',
    },
    {
        id: 'semver1',
        label: 'One SemVer release earlier',
        hint: 'n-1 by version',
        detail: 'Takes the release just below the newest by version order, so v1.9.2 newest gives v1.9.1. Where versions cannot be ordered, it falls back to one release day earlier.',
        phrase: 'one SemVer release earlier',
    },
]

export const isRollingWindow = (value: string): value is RollingWindow => ROLLING_WINDOWS.some(w => w.id === value)

export const rollingWindowMeta = (id: RollingWindow): RollingWindowMeta => ROLLING_WINDOWS.find(w => w.id === id) ?? ROLLING_WINDOWS[0]

/** The pick field a policy reads: Rolling reads the field of its window. */
export type PickField = 'safest' | 'stable' | 'latest' | 'rolling' | 'rollingDay1' | 'rollingSemver1'

export const pickField = (policy: PolicyId, window: RollingWindow = 'day0'): PickField => {
    if (policy !== 'rolling' || window === 'day0') return policy
    
    return window === 'day1' ? 'rollingDay1' : 'rollingSemver1'
}

/** "Safest", or "Rolling, one SemVer release earlier". */
export const policyPhrase = (policy: PolicyId, window: RollingWindow = 'day0'): string =>
    policy === 'rolling' && window !== 'day0' ? `Rolling, ${rollingWindowMeta(window).phrase}` : policyMeta(policy).label

/** Safest and Latest are computed apart and can name different versions in future. Today they agree. */
export const SAFEST_LATEST_NOTE = 'Safest and Latest are worked out separately, so they can name different versions. Today they usually agree.'

export const isPolicyId = (value: string): value is PolicyId => (POLICY_IDS as readonly string[]).includes(value)

export const policyMeta = (id: PolicyId): PolicyMeta => POLICIES.find(p => p.id === id) ?? POLICIES[0]
