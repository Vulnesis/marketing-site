import { describe, expect, it } from 'vitest'
import {
    PACKAGE_SIGNALS,
    REPO_SIGNALS,
    barShare,
    decisionsPerDay,
    filterBySignal,
    inSentence,
    latestSeverity,
    lensNoteFor,
    lensSegments,
    nextRetryDelay,
    packageRowId,
    packageSignalsOf,
    pendingNote,
    primarySignal,
    repoRowId,
    repoSignalsOf,
    reportedSeverity,
    resolveSignals,
    rowState,
    rowTags,
    scansPerWeek,
    serverSegments,
    signalCounts,
    signalParam,
    usageCaption,
    versionShare,
    versionUseLabel,
    weeklyScans,
    type RepoSignalInput,
} from './estate-lens'

const repo = (over: Partial<RepoSignalInput> = {}): RepoSignalInput => ({
    isMalware: false,
    vulnCount: 0,
    findingsOpen: 0,
    archived: false,
    needsEnrichment: false,
    ...over,
})

describe('repoSignalsOf', () => {
    it('marks a repository with nothing open as clear', () => {
        expect(repoSignalsOf(repo())).toEqual(['clear'])
    })

    it('lists every signal a repository carries', () => {
        expect(repoSignalsOf(repo({ isMalware: true, vulnCount: 2, findingsOpen: 5, archived: true, needsEnrichment: true })))
            .toEqual(['malware', 'vulns', 'findings', 'archived', 'enriching'])
    })

    it('does not call findings that are all vulnerabilities "other open findings"', () => {
        expect(repoSignalsOf(repo({ vulnCount: 3, findingsOpen: 3 }))).toEqual(['vulns'])
    })

    it('keeps an archived repository with nothing open clear as well', () => {
        expect(repoSignalsOf(repo({ archived: true }))).toEqual(['archived', 'clear'])
    })
})

describe('packageSignalsOf', () => {
    it('is clear only when no problem signal is present', () => {
        expect(packageSignalsOf({})).toEqual(['clear'])
        expect(packageSignalsOf({ vulnCount: 0, exploitCount: 0, eol: { isEol: false } })).toEqual(['clear'])
    })

    it('lists malware, KEV, exploits, EOL and vulnerabilities in that order', () => {
        expect(packageSignalsOf({ isMalware: true, inCisaKev: true, exploitCount: 2, eol: { isEol: true }, vulnCount: 4 }))
            .toEqual(['malware', 'kev', 'exploits', 'eol', 'vulnerable'])
    })
})

describe('primarySignal and lensSegments', () => {
    it('takes the worst signal by definition order', () => {
        expect(primarySignal(['vulnerable', 'kev'], PACKAGE_SIGNALS)).toBe('kev')
        expect(primarySignal(['archived', 'clear'], REPO_SIGNALS)).toBe('archived')
    })

    it('counts each row once so the segments add up to the rows', () => {
        const rows = [repo({ isMalware: true, vulnCount: 1 }), repo({ vulnCount: 1 }), repo(), repo()]
        const segs = lensSegments(rows, repoSignalsOf, REPO_SIGNALS)

        expect(segs.reduce((n, s) => n + s.count, 0)).toBe(rows.length)
        expect(segs.find(s => s.key === 'malware')?.count).toBe(1)
        expect(segs.find(s => s.key === 'vulns')?.count).toBe(1)
        expect(segs.find(s => s.key === 'clear')?.count).toBe(2)
    })
})

describe('rowState and rowTags', () => {
    it('gives a malware row the error glyph and lists its signals worst first', () => {
        const signals = repoSignalsOf(repo({ isMalware: true, vulnCount: 2, archived: true }))

        expect(rowState(signals, REPO_SIGNALS)).toEqual({ tone: 'err', label: 'Malware' })
        expect(rowTags(signals, REPO_SIGNALS).map(t => t.label)).toEqual(['Malware', 'Vulnerable', 'Archived'])
    })

    it('shows a clear row as ok with no tags', () => {
        expect(rowState(['clear'], PACKAGE_SIGNALS)).toEqual({ tone: 'ok', label: 'No known issue' })
        expect(rowTags(['clear'], PACKAGE_SIGNALS)).toEqual([])
    })
})

describe('filterBySignal and signalCounts', () => {
    const rows = [repo({ isMalware: true, vulnCount: 1 }), repo({ vulnCount: 2 }), repo()]

    it('keeps every row without a signal', () => {
        expect(filterBySignal(rows, repoSignalsOf, '')).toHaveLength(3)
    })

    it('matches a signal in any position, not only the primary one', () => {
        expect(filterBySignal(rows, repoSignalsOf, 'vulns')).toHaveLength(2)
        expect(filterBySignal(rows, repoSignalsOf, 'malware')).toHaveLength(1)
    })

    it('counts every signal a row carries', () => {
        const counts = signalCounts(rows, repoSignalsOf, REPO_SIGNALS)

        expect(counts.vulns).toBe(2)
        expect(counts.malware).toBe(1)
        expect(counts.clear).toBe(1)
        expect(counts.archived).toBe(0)
    })
})

describe('row ids', () => {
    it('joins host and name, or ecosystem and name', () => {
        expect(repoRowId({ host: 'github.com', fullName: 'acme/api' })).toBe('github.com/acme/api')
        expect(repoRowId({ fullName: 'acme/api' })).toBe('/acme/api')
        expect(packageRowId({ ecosystem: 'npm', name: 'left-pad' })).toBe('npm/left-pad')
    })
})

describe('latestSeverity', () => {
    it('sums the latest snapshot of each category and ignores superseded ones', () => {
        const out = latestSeverity([
            { category: 'SCA', createdAt: 1, ingestedSeverityCritical: 9, ingestedSeverityHigh: 9, ingestedSeverityMedium: 9, ingestedSeverityLow: 9 },
            { category: 'sca', createdAt: 2, ingestedSeverityCritical: 1, ingestedSeverityHigh: 2, ingestedSeverityMedium: 0, ingestedSeverityLow: 0 },
            { category: 'SAST', createdAt: 1, ingestedSeverityCritical: 0, ingestedSeverityHigh: 1, ingestedSeverityMedium: 3, ingestedSeverityLow: 4 },
        ])

        expect(out).toEqual({ critical: 1, high: 3, medium: 3, low: 4 })
    })
})

describe('scansPerWeek', () => {
    const now = Date.UTC(2026, 9, 13)
    const day = 86_400_000

    it('buckets scans into weeks, oldest first', () => {
        expect(scansPerWeek([now - day, now - 2 * day, now - 8 * day], 3, now)).toEqual([0, 1, 2])
    })

    it('drops scans outside the window and in the future', () => {
        expect(scansPerWeek([now - 30 * day, now + day], 2, now)).toEqual([0, 0])
    })
})

describe('decisionsPerDay', () => {
    const now = Date.UTC(2026, 9, 13, 12)
    const day = 86_400_000

    it('splits pass, block and everything else per day, oldest first', () => {
        const out = decisionsPerDay([
            { action: 'PASS', createdAt: now - 1000 },
            { action: 'block', createdAt: now - 1000 },
            { action: 'ERROR', createdAt: now - day - 1000 },
            { action: 'PASS', createdAt: now - 40 * day },
        ], 3, now)

        expect(out.map(d => d.daysAgo)).toEqual([2, 1, 0])
        expect(out[2]).toMatchObject({ pass: 1, block: 1, other: 0 })
        expect(out[1]).toMatchObject({ pass: 0, block: 0, other: 1 })
        expect(out[0]).toMatchObject({ pass: 0, block: 0, other: 0 })
    })
})

describe('barShare', () => {
    it('gives a small part a visible floor and nothing a zero', () => {
        expect(barShare(0, 10)).toBe(0)
        expect(barShare(1, 1000)).toBe(2)
        expect(barShare(5, 10)).toBe(50)
        expect(barShare(1, 0)).toBe(0)
    })
})

describe('resolveSignals', () => {
    const rows = [repo({ isMalware: true }), repo(), repo()]

    it('counts the rows on the page when the server sent no counts', () => {
        const out = resolveSignals(null, null, rows, repoSignalsOf, REPO_SIGNALS)

        expect(out.source).toBe('page')
        expect(out.pending).toEqual([])
        expect(out.counts.malware).toBe(1)
        expect(out.counts.clear).toBe(2)
    })

    it('takes the server counts over the whole set, not the page', () => {
        const out = resolveSignals({ malware: 40, vulns: 120, findings: 0, archived: 3, enriching: 0, clear: 800 }, null, rows, repoSignalsOf, REPO_SIGNALS)

        expect(out.source).toBe('server')
        expect(out.counts.vulns).toBe(120)
        expect(out.counts.findings).toBe(0)
    })

    it('never turns a count the server left out or marked pending into zero', () => {
        const out = resolveSignals({ malware: 2, eol: 5, vulnerable: 9 }, ['kev', 'exploits', 'clear'], [], packageSignalsOf, PACKAGE_SIGNALS)

        expect(out.pending).toEqual(['kev', 'exploits', 'clear'])
        expect(out.counts.kev).toBeNull()
        expect(out.counts.exploits).toBeNull()
        expect(out.counts.clear).toBeNull()
        expect(out.counts.malware).toBe(2)
    })

    it('treats a pending signal as not calculated even if a stray count came with it', () => {
        const out = resolveSignals({ kev: 0 }, ['kev'], [], packageSignalsOf, PACKAGE_SIGNALS)

        expect(out.counts.kev).toBeNull()
    })

    it('ignores a pending name this lens does not define', () => {
        expect(resolveSignals({ malware: 1 }, ['bogus' as never], [], packageSignalsOf, PACKAGE_SIGNALS).pending).toEqual([])
    })
})

describe('serverSegments', () => {
    it('leaves out a signal that is not calculated yet and keeps a real zero', () => {
        const resolved = resolveSignals({ malware: 0, eol: 5, vulnerable: 9 }, ['kev', 'exploits', 'clear'], [], packageSignalsOf, PACKAGE_SIGNALS)
        const segs = serverSegments(resolved.counts, PACKAGE_SIGNALS)

        expect(segs.map(s => s.key)).toEqual(['malware', 'eol', 'vulnerable'])
        expect(segs.find(s => s.key === 'malware')?.count).toBe(0)
    })
})

describe('pendingNote', () => {
    it('names what is still being calculated and promises no zero', () => {
        const note = pendingNote(['kev', 'exploits'], PACKAGE_SIGNALS)

        expect(note).toContain('CISA KEV')
        expect(note).toContain('public exploit')
        expect(note).toContain('nothing here treats them as zero')
    })

    it('says nothing when nothing is pending', () => {
        expect(pendingNote([], PACKAGE_SIGNALS)).toBe('')
    })
})

describe('signalParam', () => {
    it('sends only a signal this lens defines, so a stale link cannot cause a 400', () => {
        expect(signalParam('vulns', REPO_SIGNALS)).toBe('vulns')
        expect(signalParam('kev', REPO_SIGNALS)).toBeUndefined()
        expect(signalParam('', REPO_SIGNALS)).toBeUndefined()
    })
})

describe('nextRetryDelay', () => {
    it('backs off and stops after four tries', () => {
        expect([0, 1, 2, 3].map(nextRetryDelay)).toEqual([4_000, 8_000, 15_000, 30_000])
        expect(nextRetryDelay(4)).toBeNull()
    })
})

describe('lensNoteFor', () => {
    it('says the counts cover the whole matching set when the server sent them', () => {
        const resolved = resolveSignals({ malware: 1 }, null, [], packageSignalsOf, PACKAGE_SIGNALS)

        expect(lensNoteFor(resolved, 'packages', 50, 1234)).toContain('1,234 packages')
        expect(lensNoteFor(resolved, 'packages', 50, 1234)).toContain('A row can carry several')
    })

    it('keeps the page wording against an older API', () => {
        const resolved = resolveSignals(null, null, [], packageSignalsOf, PACKAGE_SIGNALS)

        expect(lensNoteFor(resolved, 'packages', 50, undefined)).toContain('the 50 packages on this page')
        expect(lensNoteFor(resolved, 'packages', 0, undefined)).toBe('')
    })
})

describe('reportedSeverity', () => {
    const snaps = [{ category: 'SCA', createdAt: 1, ingestedSeverityCritical: 1, ingestedSeverityHigh: 2, ingestedSeverityMedium: 3, ingestedSeverityLow: 4 }]

    it('uses the server sum and keeps informational and the category count', () => {
        const out = reportedSeverity({ critical: 5, high: 6, medium: 7, low: 8, informational: 9, categories: 3 }, snaps)

        expect(out).toEqual({ critical: 5, high: 6, medium: 7, low: 8, informational: 9, categories: 3 })
    })

    it('sums the loaded snapshots against an older API and reports no informational figure', () => {
        const out = reportedSeverity(undefined, snaps)

        expect(out).toEqual({ critical: 1, high: 2, medium: 3, low: 4, categories: 1 })
        expect(out.informational).toBeUndefined()
    })
})

describe('weeklyScans', () => {
    const now = Date.UTC(2026, 9, 13)
    const day = 86_400_000

    it('uses the twelve numbers the server sent', () => {
        expect(weeklyScans([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], [], 12, now)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11])
    })

    it('buckets the loaded scans when the server sent none or the wrong length', () => {
        expect(weeklyScans(undefined, [now - day], 2, now)).toEqual([0, 1])
        expect(weeklyScans([1, 2, 3], [now - day], 2, now)).toEqual([0, 1])
    })

    it('never shows a negative or fractional count', () => {
        expect(weeklyScans([-1, 2.9], [], 2, now)).toEqual([0, 2])
    })
})

describe('version usage', () => {
    const uses = [
        { version: '4.17.21', repos: ['a', 'b', 'c', 'd'], direct: 3, dev: 1 },
        { version: '4.17.20', repos: ['e'], direct: 0, dev: 0 },
    ]

    it('words one version: repositories, then direct and dev only when there are some', () => {
        expect(versionUseLabel(uses[0])).toBe('4 repositories, 3 direct, 1 dev')
        expect(versionUseLabel(uses[1])).toBe('1 repository')
    })

    it('draws the busiest version full and any version in use with a visible floor', () => {
        expect(versionShare(uses[0], uses)).toBe(100)
        expect(versionShare(uses[1], uses)).toBe(25)
        expect(versionShare({ version: 'x', repos: ['f'], direct: 0, dev: 0 }, [{ version: 'y', repos: new Array<string>(1000).fill('r'), direct: 0, dev: 0 }])).toBe(2)
    })

    it('names the 500 snapshot cap instead of implying the list is the whole estate', () => {
        expect(usageCaption(12, false)).toBe('12 repositories at their latest scan.')
        expect(usageCaption(1, false)).toBe('1 repository at its latest scan.')
        expect(usageCaption(40, true)).toContain('first 500 snapshots')
        expect(usageCaption(40, true)).toContain('Older repositories may be missing')
    })
})

describe('inSentence', () => {
    it('lower-cases a label inside a sentence but keeps an acronym', () => {
        expect(inSentence('Public exploit')).toBe('public exploit')
        expect(inSentence('CISA KEV')).toBe('CISA KEV')
        expect(inSentence('No known issue')).toBe('no known issue')
    })
})
