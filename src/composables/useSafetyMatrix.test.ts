import { describe, expect, it, vi } from 'vitest'
import type { SafeHarbourPicks, SafetyMatrixVersion } from '@/composables/useVdbPublicApi'

vi.mock('@/composables/useVdbPublicApi', () => ({
    fetchSafetyMatrix: vi.fn(),
    fetchSafetyMatrixBulk: vi.fn(),
}))

const { computeRecommendations, roleReason, rolesFor } = await import('./useSafetyMatrix')

const row = (version: string, at: string | null, extra: Partial<SafetyMatrixVersion> = {}): SafetyMatrixVersion => ({
    version,
    publishedAt: at ? Date.parse(at) : null,
    isSafeHarbour: true,
    isMalware: false,
    isEol: false,
    eolFrom: null,
    vulnCount: 0,
    maxSeverity: null,
    maxCvss: null,
    maxEpss: null,
    exploitCount: 0,
    maxExploitGrade: null,
    inKev: false,
    safeHarbourScore: 100,
    ...extra,
})

// ruff-like history: 0.15.22 was published after 0.17.0 (a backport), 0.17.1rc1 is a pre-release.
const ruff = (): SafetyMatrixVersion[] => [
    row('0.15.10', '2026-01-10T10:00:00Z', { isStable: true, rank: 0 }),
    row('0.15.21', '2026-02-01T10:00:00Z', { isStable: true, rank: 1 }),
    row('0.15.22', '2026-04-02T10:00:00Z', { isStable: true, rank: 2 }),
    row('0.17.0', '2026-03-01T10:00:00Z', { isStable: true, rank: 3 }),
    row('0.17.1rc1', '2026-03-15T10:00:00Z', { isStable: false, rank: 4 }),
]

describe('computeRecommendations with server ranks', () => {
    it('picks the highest stable release, not the newest by date', () => {
        const recs = computeRecommendations(ruff(), '0.15.10')

        expect(recs.latest).toBe('0.17.0')
        expect(recs.safest).toBe('0.17.0')
    })

    it('skips a pre-release even when it ranks highest', () => {
        const recs = computeRecommendations(ruff(), '0.17.0')

        expect(recs.latest).toBe('0.17.0')
        expect(rolesFor('0.17.1rc1', recs)).not.toContain('latest')
        expect(rolesFor('0.17.1rc1', recs)).not.toContain('stable')
    })

    it('leaves out an unclean version from safest', () => {
        const rows = ruff()
        rows[3] = { ...rows[3], isSafeHarbour: false, vulnCount: 2 }

        expect(computeRecommendations(rows, '0.15.10').safest).toBe('0.15.22')
    })

    it('picks stable as the closest stable release by major, minor, patch, ties to the higher rank', () => {
        expect(computeRecommendations(ruff(), '0.15.20').stable).toBe('0.15.21')
        expect(computeRecommendations(ruff(), '0.16.0').stable).toBe('0.17.0')
        expect(computeRecommendations(ruff(), '0.17.5').stable).toBe('0.17.0')

        // 0.15.21 and 0.15.23 are one patch from 0.15.22: the higher rank wins.
        const tie = [
            row('0.15.21', '2026-02-01T10:00:00Z', { isStable: true, rank: 0 }),
            row('0.15.23', '2026-03-01T10:00:00Z', { isStable: true, rank: 1 }),
        ]

        expect(computeRecommendations(tie, '0.15.22').stable).toBe('0.15.23')
    })

    it('has no stable without a running version', () => {
        expect(computeRecommendations(ruff()).stable).toBeUndefined()
    })

    it('groups rolling by the most recent UTC day, pre-releases included, highest first', () => {
        const rows = [
            row('1.0.0', '2026-05-01T23:59:59Z', { isStable: true, rank: 0 }),
            row('1.1.0', '2026-05-02T00:00:00Z', { isStable: true, rank: 1 }),
            row('1.1.1rc1', '2026-05-02T23:59:59Z', { isStable: false, rank: 3 }),
            row('1.1.1', '2026-05-02T12:00:00Z', { isStable: true, rank: 2 }),
            row('1.1.1', '2026-05-02T12:00:00Z', { isStable: true, rank: 2 }),
        ]
        const recs = computeRecommendations(rows, '1.0.0')

        expect(recs.rolling).toEqual(['1.1.1rc1', '1.1.1', '1.1.0'])
        expect(recs.rollingDate).toBe('2026-05-02')
        expect(recs.rollingTarget).toBe('1.1.0')
    })

    it('puts 23:59:59Z and 00:00:00Z on different days', () => {
        const rows = [
            row('2.0.0', '2026-06-01T23:59:59Z', { isStable: true, rank: 0 }),
            row('2.0.1', '2026-06-02T00:00:00Z', { isStable: true, rank: 1 }),
        ]

        expect(computeRecommendations(rows).rolling).toEqual(['2.0.1'])
        expect(computeRecommendations([rows[0]]).rolling).toEqual(['2.0.0'])
    })

    it('keeps vulnerable versions for rolling, drops malware and undated versions', () => {
        const rows = [
            row('3.0.0', '2026-07-01T10:00:00Z', { isStable: true, rank: 0 }),
            row('3.0.1', '2026-07-05T10:00:00Z', { isStable: true, rank: 1, isSafeHarbour: false, vulnCount: 2 }),
            row('3.0.2', null, { isStable: true, rank: 2 }),
            // The newest upload is malware: it must not make 2026-07-09 the rolling day.
            row('3.0.3', '2026-07-09T10:00:00Z', { isStable: true, rank: 3, isSafeHarbour: false, isMalware: true }),
        ]
        const recs = computeRecommendations(rows)

        expect(recs.rolling).toEqual(['3.0.1'])
        expect(recs.rollingDate).toBe('2026-07-05')
        // latest, safest and stable still draw on clean versions only.
        expect(recs.latest).toBe('3.0.2')
    })

    it('falls back to non-malware versions for rolling on an older server without ranks', () => {
        const rows = [
            row('1.0.0', '2026-01-01T10:00:00Z'),
            row('1.1.0', '2026-02-01T10:00:00Z', { isSafeHarbour: false, vulnCount: 1 }),
            row('1.2.0', '2026-03-01T10:00:00Z', { isSafeHarbour: false, isMalware: true }),
        ]
        const recs = computeRecommendations(rows, '1.0.0')

        expect(recs.rolling).toEqual(['1.1.0'])
        expect(recs.rollingTarget).toBe('1.1.0')
        expect(recs.latest).toBe('1.0.0')
    })

    it('is empty with no dates, and has no clean pick when every version is exposed', () => {
        expect(computeRecommendations([row('1.0.0', null, { isStable: true, rank: 0 })]).rolling).toBeUndefined()
        const exposed = computeRecommendations([row('1.0.0', '2026-01-01T00:00:00Z', { isSafeHarbour: false, isStable: true, rank: 0 })])

        expect(exposed.latest).toBeUndefined()
        expect(exposed.safest).toBeUndefined()
        expect(exposed.stable).toBeUndefined()
        // rolling follows the newest non-malware release day, vulnerable or not.
        expect(exposed.rolling).toEqual(['1.0.0'])
        const malware = computeRecommendations([row('1.0.0', '2026-01-01T00:00:00Z', { isSafeHarbour: false, isMalware: true, isStable: true, rank: 0 })])

        expect(malware.rolling).toBeUndefined()
    })
})

describe('computeRecommendations with server picks', () => {
    const picks: SafeHarbourPicks = {
        scheme: 'semver',
        orderable: true,
        latest: '0.17.0',
        safest: '0.15.22',
        stable: '0.15.22',
        rolling: ['0.17.1rc1', '0.17.0'],
        rollingDate: '2026-03-15',
        rollingTarget: '0.17.0',
    }

    it('uses the server picks and rolling list as given', () => {
        const recs = computeRecommendations(ruff(), undefined, picks)

        expect(recs.latest).toBe('0.17.0')
        expect(recs.safest).toBe('0.15.22')
        expect(recs.stable).toBe('0.15.22')
        expect(recs.rolling).toEqual(['0.17.1rc1', '0.17.0'])
        expect(recs.rollingDate).toBe('2026-03-15')
        expect(recs.rollingTarget).toBe('0.17.0')
    })

    it('works from picks alone, without per-row fields', () => {
        const recs = computeRecommendations([row('0.17.0', '2026-03-01T10:00:00Z')], undefined, picks)

        expect(recs.latest).toBe('0.17.0')
        expect(recs.rolling).toEqual(['0.17.1rc1', '0.17.0'])
    })

    it('recomputes stable when the selected version changes but keeps the server rolling target', () => {
        const recs = computeRecommendations(ruff(), '0.15.10', picks)

        expect(recs.stable).toBe('0.15.10')
        expect(recs.rollingTarget).toBe('0.17.0')
    })

    it('estimates the rolling target itself when the server sent none', () => {
        const recs = computeRecommendations(ruff(), '0.17.0', { ...picks, rollingTarget: undefined })

        expect(recs.rollingTarget).toBe('0.17.0')
    })

    it('leaves a pick the server left out undefined and gives no rolling for an empty list', () => {
        const recs = computeRecommendations([], undefined, { scheme: 'semver', orderable: true, rolling: [], reasons: { latest: 'only-prerelease' } })

        expect(recs).toEqual({ latest: undefined, safest: undefined, stable: undefined })
        expect(rolesFor('1.0.0', recs)).toEqual([])
    })
})

describe('computeRecommendations fallback for an older server', () => {
    const old = [
        row('1.0.0', '2026-01-01T00:00:00Z'),
        row('1.2.0', '2026-02-01T00:00:00Z'),
        row('1.1.0', '2026-03-01T00:00:00Z'),
    ]

    it('keeps newest-by-date for latest, highest number for safest and closest for stable', () => {
        const recs = computeRecommendations(old, '1.0.5')

        expect(recs.latest).toBe('1.1.0')
        expect(recs.safest).toBe('1.2.0')
        expect(recs.stable).toBe('1.0.0')
    })

    it('uses the highest number for latest when nothing is dated', () => {
        const recs = computeRecommendations([row('1.0.0', null), row('1.3.0', null)])

        expect(recs.latest).toBe('1.3.0')
        expect(recs.rolling).toBeUndefined()
    })

    it('still groups rolling by UTC day from the dates', () => {
        const recs = computeRecommendations([...old, row('1.1.1', '2026-03-01T23:00:00Z')], '1.0.0')

        expect(recs.rolling).toEqual(['1.1.1', '1.1.0'])
        expect(recs.rollingDate).toBe('2026-03-01')
        expect(recs.rollingTarget).toBe('1.1.0')
    })

    it('is empty with no clean version', () => {
        expect(computeRecommendations([row('1.0.0', null, { isSafeHarbour: false })], '1.0.0')).toEqual({})
    })
})

describe('rolesFor and roleReason', () => {
    it('gives a version every role it holds, rolling last', () => {
        const recs = computeRecommendations(ruff(), '0.15.10', { scheme: 'semver', orderable: true, latest: '0.17.0', rolling: ['0.17.0'] })

        expect(rolesFor('0.17.0', recs)).toEqual(['latest', 'rolling'])
    })

    it('says something for every role and never prints undefined', () => {
        for (const role of ['latest', 'safest', 'stable', 'rolling'] as const) {
            const text = roleReason(role, { version: '1.0.0' })

            expect(text.length).toBeGreaterThan(10)
            expect(text).not.toContain('undefined')
        }
    })
})
