import { describe, expect, it } from 'vitest'
import { emptySelection, evaluateAll, hasNoVersions, noVersionNotes, openProblemCount, pickOf, pinsAfterClick, previewPolicies, routeOptions, totalsOf, treeKids, triage } from '@/shared/manifest-curator/evaluate'
import { fixtureKey, fixturePackages } from '@/shared/manifest-curator/fixtures'
import type { CuratorPackage, Selection } from '@/shared/manifest-curator/types'

const pj = (name: string): string => fixtureKey('package.json', name)
const req = (name: string): string => fixtureKey('requirements.txt', name)
const goKey = (name: string): string => fixtureKey('go.mod', name)

const evaluate = (selection: Selection) => evaluateAll(fixturePackages, selection)

describe('evaluateAll with Safest', () => {
    const ev = evaluate(emptySelection('safest'))

    it('holds back majors and downgrades until accepted', () => {
        expect(ev.get(pj('react'))?.group).toBe('needs')
        expect(ev.get(pj('next'))?.group).toBe('needs')
        expect(ev.get(pj('event-stream'))?.group).toBe('needs')
        expect(ev.get(pj('react'))?.included).toBe(false)
        expect(ev.get(pj('react'))?.needs).toBe(true)
    })

    it('puts minor and patch fixes in Ready and in the pull request', () => {
        const lodash = ev.get(pj('lodash'))

        expect(lodash?.group).toBe('ready')
        expect(lodash?.included).toBe(true)
        expect(lodash?.kind).toBe('patch')
        expect(lodash?.needs).toBe(false)
        expect(ev.get(pj('zod'))?.kind).toBe('minor')
        expect(ev.get(pj('zod'))?.needs).toBe(false)
    })

    it('queues an override for a transitive problem its parent does not clear', () => {
        const semver = ev.get(pj('semver'))

        expect(semver?.group).toBe('ready')
        expect(semver?.included).toBe(true)
    })

    it('keeps a held back parent from clearing its child, so the child is overridden', () => {
        const child = ev.get(pj('path-to-regexp'))

        expect(ev.get(pj('express'))?.needs).toBe(true)
        expect(child?.cleared).toBe(false)
        expect(child?.included).toBe(true)
    })
})

describe('accepting a parent', () => {
    it('clears the child and moves it to No change', () => {
        const selection = { ...emptySelection('safest'), accepted: { [pj('express')]: true } }
        const ev = evaluate(selection)
        const child = ev.get(pj('path-to-regexp'))

        expect(ev.get(pj('express'))?.included).toBe(true)
        expect(child?.cleared).toBe(true)
        expect(child?.group).toBe('same')
        expect(child?.included).toBe(false)
    })

    it('does not clear when the parent is left out of the pull request', () => {
        const selection = { ...emptySelection('safest'), accepted: { [pj('express')]: true }, leftOut: { [pj('express')]: true } }
        const child = evaluate(selection).get(pj('path-to-regexp'))

        expect(child?.cleared).toBe(false)
        expect(child?.included).toBe(true)
    })

    it('does not clear when the parent target is below the version that brings a clean child', () => {
        const selection = { ...emptySelection('safest'), pins: { [pj('express')]: '4.19.2' } }
        const child = evaluate(selection).get(pj('path-to-regexp'))

        expect(child?.cleared).toBe(false)
    })
})

describe('pins and routes', () => {
    it('lets a pin stand without acceptance and wins over the policy', () => {
        const selection = { ...emptySelection('safest'), pins: { [req('django')]: '4.2.23' } }
        const django = evaluate(selection).get(req('django'))

        expect(django?.source).toBe('pin')
        expect(django?.target).toBe('4.2.23')
        expect(django?.needs).toBe(false)
        expect(django?.included).toBe(true)
    })

    it('drops a transitive row from the pull request when the route is leave', () => {
        const selection = { ...emptySelection('safest'), routes: { [goKey('golang.org/x/net')]: 'leave' as const } }
        const net = evaluate(selection).get(goKey('golang.org/x/net'))

        expect(net?.group).toBe('same')
        expect(net?.included).toBe(false)
    })

    it('exposes the three routes and only offers the parent route when one parent can clear it', () => {
        const ev = evaluate(emptySelection('safest'))
        const withParent = routeOptions(ev.get(pj('path-to-regexp')) as never)
        const without = routeOptions(ev.get(pj('semver')) as never)

        expect(withParent.map(r => r.id)).toEqual(['override', 'parent', 'leave'])
        expect(withParent.find(r => r.id === 'parent')).toMatchObject({ available: true, parent: 'express' })
        expect(without.find(r => r.id === 'parent')?.available).toBe(false)
        expect(without.find(r => r.id === 'override')?.pressed).toBe(true)
    })

    it('clears the pin when the clicked version is the policy pick', () => {
        const express = fixturePackages.find(p => p.name === 'express') as never
        const selection = { ...emptySelection('safest'), pins: { [pj('express')]: '4.19.2' } }

        expect(pinsAfterClick(selection, express, '5.1.0')).toEqual({})
        expect(pinsAfterClick(emptySelection('safest'), express, '4.21.2')).toEqual({ [pj('express')]: '4.21.2' })
    })
})

describe('Stable', () => {
    it('keeps a clean installed version where it is', () => {
        const ev = evaluate(emptySelection('stable'))

        expect(ev.get(pj('react'))?.changed).toBe(false)
        expect(ev.get(pj('react'))?.group).toBe('same')
        expect(ev.get(pj('react'))?.needs).toBe(false)
        expect(ev.get(pj('zod'))?.changed).toBe(false)
        expect(ev.get(pj('zod'))?.needs).toBe(false)
    })

    it('treats a move to an older clean version as a downgrade that needs a decision', () => {
        const event = evaluate(emptySelection('stable')).get(pj('event-stream'))

        expect(event?.kind).toBe('downgrade')
        expect(event?.group).toBe('needs')
    })
})

describe('Rolling', () => {
    it('uses the rolling target the server sent', () => {
        const express = evaluate(emptySelection('rolling')).get(pj('express'))

        expect(express?.target).toBe('4.21.2')
        expect(express?.kind).toBe('minor')
    })
})

describe('previewPolicies', () => {
    it('shows what each of the four policies would do, ignoring pins', () => {
        const preview = previewPolicies(fixturePackages)

        expect(preview.map(p => p.policy)).toEqual(['safest', 'stable', 'latest', 'rolling'])

        const safest = preview.find(p => p.policy === 'safest')
        const stable = preview.find(p => p.policy === 'stable')

        expect(safest?.changes).toBeGreaterThan(stable?.changes ?? 0)
        expect(safest?.heavy).toBeGreaterThan(stable?.heavy ?? 0)
    })
})

describe('isHeldBack branch cover', () => {
    it('holds back an unchanged direct package whose installed version is malware', () => {
        const pkg: CuratorPackage = {
            key: 'package.json::malware-unchanged',
            file: 'package.json',
            section: 'dependencies',
            ecosystem: 'npm',
            name: 'malware-unchanged',
            installed: '1.0.0',
            prefix: '',
            problem: 'a malware report',
            versions: [{ version: '1.0.0', state: 'malware', inRange: true }],
            picks: {},
        }
        const ev = evaluateAll([pkg], emptySelection('safest'))
        const e = ev.get(pkg.key)

        expect(e?.changed).toBe(false)
        expect(e?.installedState).toBe('malware')
        expect(e?.needs).toBe(true)
        expect(e?.included).toBe(false)
        expect(e?.group).toBe('needs')
    })

    it('holds back a direct package with no clean pick from Safe Harbour', () => {
        const pkg: CuratorPackage = {
            key: 'package.json::no-pick',
            file: 'package.json',
            section: 'dependencies',
            ecosystem: 'npm',
            name: 'no-pick',
            installed: '1.0.0',
            prefix: '',
            problem: '1 vulnerability',
            versions: [{ version: '1.0.0', state: 'vulnerable', inRange: true }],
            picks: {},
        }
        const ev = evaluateAll([pkg], emptySelection('safest'))
        const e = ev.get(pkg.key)

        expect(e?.pick).toBeUndefined()
        expect(e?.changed).toBe(false)
        expect(e?.needs).toBe(true)
        expect(e?.included).toBe(false)
        expect(e?.group).toBe('needs')
    })
})

describe('placeRow transitive branch cover', () => {
    it('leaves a transitive override out when it is explicitly left out', () => {
        const selection = { ...emptySelection('safest'), leftOut: { [pj('path-to-regexp')]: true } }
        const ev = evaluate(selection)
        const child = ev.get(pj('path-to-regexp'))

        expect(child?.route).toBe('override')
        expect(child?.cleared).toBe(false)
        expect(child?.needs).toBe(false)
        expect(child?.included).toBe(false)
        expect(child?.group).toBe('ready')
    })

    it('does not include a transitive override that is held back', () => {
        const child: CuratorPackage = {
            key: 'package.json::heavy-transitive',
            file: 'package.json',
            section: 'package.json > overrides',
            ecosystem: 'npm',
            name: 'heavy-transitive',
            installed: '1.0.0',
            prefix: '',
            problem: '1 vulnerability',
            versions: [
                { version: '1.0.0', state: 'vulnerable', inRange: true },
                { version: '2.0.0', state: 'clean', inRange: true },
            ],
            picks: { safest: '2.0.0', stable: '2.0.0', latest: '2.0.0', rolling: '2.0.0' },
            transitive: {
                parents: ['unused-parent'],
                viaLabel: 'unused-parent',
                chain: 'unused-parent 1.0.0 > heavy-transitive 1.0.0',
                section: 'package.json > overrides',
                rangeNote: 'parent accepts any version',
            },
        }
        const ev = evaluateAll([child], emptySelection('safest'))
        const e = ev.get(child.key)

        expect(e?.changed).toBe(true)
        expect(e?.kind).toBe('major')
        expect(e?.needs).toBe(true)
        expect(e?.included).toBe(false)
        expect(e?.group).toBe('needs')
    })

    it('leaves a transitive override in the same group when it chooses the leave route', () => {
        const selection = { ...emptySelection('safest'), routes: { [pj('path-to-regexp')]: 'leave' as const } }
        const ev = evaluate(selection)
        const child = ev.get(pj('path-to-regexp'))

        expect(child?.route).toBe('leave')
        expect(child?.cleared).toBe(false)
        expect(child?.included).toBe(false)
        expect(child?.group).toBe('same')
    })

    it('never holds back a clean transitive package nobody changes, even with no pick', () => {
        const pkg: CuratorPackage = {
            key: 'package.json::quiet-transitive',
            file: 'package.json',
            section: 'package.json > overrides',
            ecosystem: 'npm',
            name: 'quiet-transitive',
            installed: '1.0.0',
            prefix: '',
            problem: '',
            versions: [{ version: '1.0.0', state: 'clean', inRange: true }],
            picks: {},
            transitive: {
                parents: ['unused-parent'],
                viaLabel: 'unused-parent',
                chain: 'unused-parent 1.0.0 > quiet-transitive 1.0.0',
                section: 'package.json > overrides',
                rangeNote: 'parent accepts any version',
            },
        }
        const ev = evaluateAll([pkg], emptySelection('safest'))
        const e = ev.get(pkg.key)

        expect(e?.pick).toBeUndefined()
        expect(e?.changed).toBe(false)
        expect(e?.needs).toBe(false)
        expect(e?.included).toBe(false)
        expect(e?.group).toBe('same')
    })
})

describe('isCleared boundary cover', () => {
    it('clears the child when the parent is pinned exactly to the version that brings a clean copy', () => {
        const selection = { ...emptySelection('safest'), pins: { [pj('express')]: '4.21.2' } }
        const ev = evaluate(selection)
        const child = ev.get(pj('path-to-regexp'))

        expect(ev.get(pj('express'))?.target).toBe('4.21.2')
        expect(child?.cleared).toBe(true)
        expect(child?.included).toBe(false)
        expect(child?.group).toBe('same')
    })
})

describe('direct row placement branch cover', () => {
    it('leaves an unchanged direct package out of the pull request', () => {
        const ev = evaluate(emptySelection('stable'))
        const react = ev.get(pj('react'))

        expect(react?.changed).toBe(false)
        expect(react?.needs).toBe(false)
        expect(react?.included).toBe(false)
        expect(react?.group).toBe('same')
    })

    it('excludes an accepted but explicitly left-out direct package', () => {
        const selection = { ...emptySelection('safest'), accepted: { [pj('react')]: true }, leftOut: { [pj('react')]: true } }
        const ev = evaluate(selection)
        const react = ev.get(pj('react'))

        expect(react?.kind).toBe('major')
        expect(react?.needs).toBe(false)
        expect(react?.included).toBe(false)
        expect(react?.group).toBe('ready')
    })
})

describe('totals, triage and tree', () => {
    const selection = emptySelection('safest')
    const ev = evaluate(selection)

    it('counts what ships, what is an override and what is held back', () => {
        const totals = totalsOf(fixturePackages, ev)

        expect(totals.included).toBeGreaterThan(0)
        expect(totals.overrides).toBeGreaterThan(0)
        expect(totals.heldBack).toBeGreaterThan(0)
        expect(totals.files).toEqual(expect.arrayContaining(['package.json', 'requirements.txt', 'go.mod']))
    })

    it('keeps package order inside each group', () => {
        const groups = triage(fixturePackages, ev)

        expect(groups.needs.map(e => e.pkg.name)).toEqual(expect.arrayContaining(['react', 'next', 'express']))
        expect(groups.needs[0].pkg.name).toBe('react')
    })

    it('lists the problems under a direct package', () => {
        const express = fixturePackages.find(p => p.name === 'express') as never
        const kids = treeKids(fixturePackages, ev, express)

        expect(kids.map(k => k.pkg.name)).toEqual(['path-to-regexp'])
        expect(kids[0].state).toBe('queued')
        expect(openProblemCount(kids)).toBe(1)
    })
})

describe('rolling windows', () => {
    const pkg = {
        key: 'package.json::x', file: 'package.json', ecosystem: 'npm', name: 'x', installed: '1.0.0', problem: '1 vulnerability', versions: [],
        picks: { safest: '1.9.2', rolling: '1.9.2', rollingDay1: '1.9.0', rollingSemver1: '1.9.1' },
    }

    it('Rolling reads the pick of its window; the default is the newest release day', () => {
        const s = { ...emptySelection('rolling') }

        expect(pickOf(pkg, s)).toBe('1.9.2')
        expect(pickOf(pkg, { ...s, rollingWindow: 'day1' })).toBe('1.9.0')
        expect(pickOf(pkg, { ...s, rollingWindow: 'semver1' })).toBe('1.9.1')
        expect(pickOf(pkg, { ...emptySelection('safest'), rollingWindow: 'semver1' })).toBe('1.9.2')
        expect(evaluateAll([pkg], { ...s, rollingWindow: 'semver1' }).get(pkg.key)?.target).toBe('1.9.1')
    })

    it('a window with no pick holds the package back, as any missing pick does', () => {
        const none = { ...pkg, picks: { rolling: '1.9.2' } }

        expect(evaluateAll([none], { ...emptySelection('rolling'), rollingWindow: 'day1' }).get(none.key)?.target).toBe('1.0.0')
    })

    it('previews Rolling with the chosen window', () => {
        const day0 = previewPolicies([pkg]).find(p => p.policy === 'rolling')
        const semver = previewPolicies([{ ...pkg, picks: { ...pkg.picks, rollingSemver1: '1.0.0' } }], 'semver1').find(p => p.policy === 'rolling')

        expect(day0?.changes).toBe(1)
        expect(semver?.changes).toBe(0)
    })
})

describe('packages with no versions', () => {
    const mod = {
        key: 'go.mod::github.com/acme/internal-auth', file: 'go.mod', ecosystem: 'golang', name: 'github.com/acme/internal-auth',
        installed: 'v0.0.0-20240611093012-4f1c2ab9e0d3', problem: '', versions: [], picks: {},
    }

    const manual = { version: 'v1.2.0', typed: '1.2.0', known: false, cleared: false, vulnerabilityCount: 0, exploitCount: 0, malware: false, message: '' }

    it('are recognised only with no rows and no pick at all', () => {
        expect(hasNoVersions(mod)).toBe(true)
        expect(hasNoVersions({ ...mod, picks: { safest: 'v1.0.0' } })).toBe(false)
        expect(hasNoVersions({ ...mod, versions: [{ version: 'v1.0.0', state: 'clean' as const, inRange: true }] })).toBe(false)
    })

    it('are kept as they are by default, without waiting for a decision', () => {
        const e = evaluateAll([mod], emptySelection('safest')).get(mod.key)

        expect(e?.needs).toBe(false)
        expect(e?.changed).toBe(false)
        expect(e?.included).toBe(false)
        expect(e?.group).toBe('same')
    })

    it('take a version typed by hand into the pull request', () => {
        const s = { ...emptySelection('safest'), noVersion: { [mod.key]: 'manual' as const }, manual: { [mod.key]: manual } }
        const e = evaluateAll([mod], s).get(mod.key)

        expect(e?.target).toBe('v1.2.0')
        expect(e?.source).toBe('manual')
        expect(e?.included).toBe(true)
        expect(noVersionNotes(evaluateAll([mod], s), s).byHand).toEqual([{ name: mod.name, version: 'v1.2.0' }])
    })

    it('ignore a typed version unless Enter a version is chosen, and leave out when asked', () => {
        const kept = { ...emptySelection('safest'), manual: { [mod.key]: manual } }

        expect(evaluateAll([mod], kept).get(mod.key)?.target).toBe(mod.installed)
        expect(noVersionNotes(evaluateAll([mod], kept), kept).kept).toEqual([mod.name])

        const out = { ...emptySelection('safest'), noVersion: { [mod.key]: 'out' as const }, manual: { [mod.key]: manual } }

        expect(evaluateAll([mod], out).get(mod.key)?.included).toBe(false)
        expect(noVersionNotes(evaluateAll([mod], out), out).leftOut).toEqual([mod.name])
    })
})
