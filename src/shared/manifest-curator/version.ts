// Version comparison for the curator's own labels (Major, Minor, Patch,
// Downgrade). Tolerant across npm, PyPI, Go and friends: the first three numeric
// parts decide, a leading `v` and `+build` are ignored, and a release outranks a
// pre-release of the same core. The server decides every pick; this file only
// describes how far one version is from another. No Vue import.

export type ChangeKind = 'none' | 'major' | 'minor' | 'patch' | 'downgrade'

const toNumber = (part: string | undefined): number => {
    const n = parseInt(part ?? '0', 10)

    return Number.isFinite(n) ? n : 0
}

const coreOf = (version: string): number[] => {
    const base = version.trim().replace(/^v/i, '').split('+')[0].split('-')[0].split('.')

    return [toNumber(base[0]), toNumber(base[1]), toNumber(base[2])]
}

const isPreRelease = (version: string): boolean => version.trim().replace(/^v/i, '').split('+')[0].includes('-')

/** Positive when `a` ranks above `b`, negative when below, 0 when they rank the same. */
export const compareVersions = (a: string, b: string): number => {
    const ca = coreOf(a)
    const cb = coreOf(b)
    for (let i = 0; i < 3; i++) {
        if (ca[i] !== cb[i]) return ca[i] - cb[i]
    }
    const preA = isPreRelease(a)
    const preB = isPreRelease(b)
    if (preA !== preB) return preA ? -1 : 1

    return 0
}

/** How far `to` is from `from`, as a person would label the change. */
export const changeKind = (from: string, to: string): ChangeKind => {
    if (from === to) return 'none'
    const order = compareVersions(to, from)
    if (order < 0) return 'downgrade'
    const cf = coreOf(from)
    const ct = coreOf(to)
    for (let i = 0; i < 3; i++) {
        if (ct[i] !== cf[i]) return (['major', 'minor', 'patch'] as const)[i]
    }

    return 'patch'
}

export const isHeavyChange = (kind: ChangeKind): boolean => kind === 'major' || kind === 'downgrade'
