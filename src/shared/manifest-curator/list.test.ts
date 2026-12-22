import { describe, expect, it } from 'vitest'
import { emptySelection, evaluateAll } from '@/shared/manifest-curator/evaluate'
import { fixtureKey, fixturePackages } from '@/shared/manifest-curator/fixtures'
import { buildList, manualCheckText, reasonsOf, versionSourceOf, type DetailItem, type HeadItem, type RowItem } from '@/shared/manifest-curator/list'

const all = { file: 'all', query: '', showSame: true, openKey: '' }
const heads = (items: ReturnType<typeof buildList>): HeadItem[] => items.filter((i): i is HeadItem => i.type === 'head')
const rows = (items: ReturnType<typeof buildList>): RowItem[] => items.filter((i): i is RowItem => i.type === 'row')

describe('buildList', () => {
    it('puts held back rows first, then ready, then no change', () => {
        const items = buildList(fixturePackages, emptySelection('safest'), all)

        expect(heads(items).map(h => h.group)).toEqual(['needs', 'ready'])
        expect(items[0]).toMatchObject({ type: 'head', group: 'needs' })
    })

    it('hides the No change rows until asked, keeping the head', () => {
        const items = buildList(fixturePackages, emptySelection('stable'), { ...all, showSame: false })
        const same = heads(items).find(h => h.group === 'same')

        expect(same?.count).toBeGreaterThan(0)
        expect(rows(items).some(r => r.evaluated.group === 'same')).toBe(false)
    })

    it('filters by file and by name', () => {
        const byFile = rows(buildList(fixturePackages, emptySelection('safest'), { ...all, file: 'go.mod' }))
        const byName = rows(buildList(fixturePackages, emptySelection('safest'), { ...all, query: 'LODASH' }))

        expect(byFile.every(r => r.evaluated.pkg.file === 'go.mod')).toBe(true)
        expect(byName.map(r => r.evaluated.pkg.name)).toEqual(['lodash'])
    })

    it('opens one row with its detail directly after it', () => {
        const key = fixtureKey('package.json', 'express')
        const items = buildList(fixturePackages, emptySelection('safest'), { ...all, openKey: key })
        const idx = items.findIndex(i => i.type === 'row' && i.key === key)
        const detail = items[idx + 1] as DetailItem

        expect(detail.type).toBe('detail')
        expect(detail.kids.map(k => k.pkg.name)).toEqual(['path-to-regexp'])
        expect(detail.canAccept).toBe(true)
    })

    it('draws the version strip oldest to newest with the picks tagged', () => {
        const key = fixtureKey('package.json', 'express')
        const detail = buildList(fixturePackages, emptySelection('safest'), { ...all, openKey: key }).find((i): i is DetailItem => i.type === 'detail') as DetailItem

        expect(detail.cells.map(c => c.version)).toEqual(['4.18.2', '4.19.2', '4.21.2', '5.0.1', '5.1.0'])
        expect(detail.cells.find(c => c.version === '5.1.0')?.tags).toEqual(['Safest', 'Latest'])
        expect(detail.cells.find(c => c.version === '4.21.2')?.tags).toEqual(['Stable', 'Rolling'])
        expect(detail.cells.find(c => c.version === '4.18.2')?.installed).toBe(true)
    })

    it('marks versions the parents rule out and never tags them', () => {
        const key = fixtureKey('package.json', 'path-to-regexp')
        const detail = buildList(fixturePackages, emptySelection('safest'), { ...all, openKey: key }).find((i): i is DetailItem => i.type === 'detail') as DetailItem
        const out = detail.cells.find(c => c.version === '8.2.0')

        expect(out?.inRange).toBe(false)
        expect(out?.tags).toEqual([])
        expect(detail.routes.map(r => r.id)).toEqual(['override', 'parent', 'leave'])
        expect(detail.note).toMatch(/parents accept/)
    })

    it('caps a long group, says how many are hidden and still draws the open row', () => {
        const key = fixtureKey('package.json', 'lodash')
        const items = buildList(fixturePackages, emptySelection('safest'), { ...all, limit: 1, openKey: key })
        const more = items.filter(i => i.type === 'more')

        expect(more.map(m => (m.type === 'more' ? m.group : ''))).toEqual(['needs', 'ready'])
        expect(rows(items).some(r => r.key === key)).toBe(true)
        expect(rows(items).filter(r => r.evaluated.group === 'needs')).toHaveLength(1)
        expect(more[0]).toMatchObject({ type: 'more', group: 'needs' })
        expect((more[0] as { hidden: number }).hidden).toBeGreaterThan(0)
    })

    it('explains why a row is held back, pinned or fixed', () => {
        const selection = { ...emptySelection('safest'), pins: { [fixtureKey('requirements.txt', 'django')]: '4.2.23' } }
        const list = rows(buildList(fixturePackages, selection, all))
        const text = (name: string): string[] => (list.find(r => r.evaluated.pkg.name === name)?.reasons ?? []).map(r => r.text)

        expect(text('react')).toEqual(['Routine update', 'Held back'])
        expect(text('lodash')).toEqual(['Fixes 1 vulnerability'])
        expect(text('django')).toEqual(['Fixes 9 vulnerabilities', 'Pinned by you'])
        expect(text('express')).toEqual(['Fixes 2 vulnerabilities', 'Held back'])
    })

    it('says a transitive problem is cleared once its parent is accepted', () => {
        const selection = { ...emptySelection('safest'), accepted: { [fixtureKey('package.json', 'express')]: true } }
        const list = rows(buildList(fixturePackages, selection, all))
        const child = list.find(r => r.evaluated.pkg.name === 'path-to-regexp')

        expect(child?.reasons[0].text).toBe('Cleared by express 4.21.2')
        expect(child?.evaluated.group).toBe('same')
    })
})

describe('version source and typed versions', () => {
    const base = {
        key: 'go.mod::github.com/spf13/cobra', file: 'go.mod', ecosystem: 'golang', name: 'github.com/spf13/cobra', installed: 'v1.7.0', problem: '',
        versions: [{ version: 'v1.7.0', state: 'vulnerable' as const, inRange: true }, { version: 'v1.8.0', state: 'clean' as const, inRange: true }, { version: 'v1.8.1', state: 'clean' as const, inRange: true }],
        picks: { safest: 'v1.8.1' },
    }

    it('says where the versions came from when it was not a registry', () => {
        expect(versionSourceOf(base)).toBeNull()
        expect(versionSourceOf({ ...base, versionSource: 'github-releases', sourceRepo: 'spf13/cobra', releasesRead: 14 }))
            .toEqual({ label: 'GitHub Releases', note: '14 releases read of spf13/cobra, 2 cleared' })
        expect(versionSourceOf({ ...base, versionSource: 'github-tags', releasesRead: 1 })?.note).toBe('1 tag read, 2 cleared')
    })

    it('never calls an unknown version cleared', () => {
        const m = { version: 'v1.2.0', typed: 'v1.2.0', known: false, cleared: false, vulnerabilityCount: 0, exploitCount: 0, malware: false, message: '' }

        expect(manualCheckText(m)?.tone).toBe('warn')
        expect(manualCheckText(m)?.text).toContain('not in Vulnesis VDB')
        expect(manualCheckText({ ...m, known: true, cleared: true })?.tone).toBe('ok')
        expect(manualCheckText({ ...m, known: true, vulnerabilityCount: 2, exploitCount: 1 })?.text).toBe('v1.2.0 has 2 known vulnerabilities, 1 with a public exploit.')
        expect(manualCheckText({ ...m, known: true, malware: true })?.tone).toBe('bad')
        expect(manualCheckText(undefined)).toBeNull()
    })

    it('names a row with no versions for what it is', () => {
        const mod = { ...base, versions: [], picks: {} }
        const s = emptySelection('safest')
        const e = evaluateAll([mod], s).get(mod.key)!

        expect(reasonsOf(e, 0, false)[0]).toEqual({ tone: 'warn', text: 'No versions to choose from' })

        const items = buildList([mod], s, { file: 'all', query: '', showSame: true, openKey: mod.key })
        const detail = items.find(i => i.type === 'detail') as DetailItem

        expect(detail.noVersion).toEqual({ choice: 'keep', manual: undefined })
    })
})
