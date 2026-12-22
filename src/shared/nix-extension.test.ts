import { describe, expect, it } from 'vitest'
import {
    asExtension, asExtensions, editDistance, extensionFromHit, extensionKey, extensionLabel, extensionOut, extensionProblem, fuzzyScore, rankHits, withBareNames, withExtension, withoutExtension,
    type NixExtension, type NixHit,
} from '@/shared/nix-extension'

const SUM = 'sha256-' + 'A'.repeat(43) + '='
const pkg = (name: string, o: Partial<NixExtension> = {}): NixExtension => ({ name, registry: 'nixpkgs', version: '', ...o })
const hit = (name: string, o: Partial<NixHit> = {}): NixHit => ({ registry: 'nixpkgs', name, version: '', description: '', indexed: false, estimatedBytes: 0, ...o })

describe('nix extensions', () => {
    it('reads a bare name as a nixpkgs extension and keeps a package once', () => {
        expect(asExtension(' ripgrep ')).toEqual(pkg('ripgrep'))
        expect(asExtension({ name: 'jq', registry: 'nixhub', version: '1.7.1', checksum: ' ' })).toEqual({ name: 'jq', registry: 'nixhub', version: '1.7.1' })
        expect(asExtension(3)).toBeNull()
        expect(asExtensions(['ripgrep', pkg('ripgrep'), { name: 'ripgrep', registry: 'nixhub', version: '14' }, null]).map(extensionKey)).toEqual(['nixpkgs/ripgrep', 'nixhub/ripgrep'])
        expect(asExtensions('nope')).toEqual([])
    })

    it('says why an extension is not valid, by the API\'s rules', () => {
        expect(extensionProblem(pkg('ripgrep'))).toBe('')
        expect(extensionProblem(pkg('a..b'))).toMatch(/not a package name/)
        expect(extensionProblem(pkg('jq', { registry: 'nixhub' }))).toMatch(/needs a version/)
        expect(extensionProblem(pkg('jq', { registry: 'nixhub', version: '1.7.1' }))).toBe('')
        expect(extensionProblem(pkg('ripgrep', { registry: 'flakehub', version: '1' }))).toMatch(/org\/flake/)
        expect(extensionProblem(pkg('org/flake', { registry: 'flakehub' }))).toMatch(/needs a version/)
        expect(extensionProblem(pkg('org/flake#cli', { registry: 'flakehub', version: '0.1.5' }))).toBe('')
        expect(extensionProblem(pkg('x', { version: '1 2' }))).toMatch(/version/)
        expect(extensionProblem(pkg('x', { checksum: 'md5-nope' }))).toMatch(/checksum/)
        expect(extensionProblem(pkg('x', { checksum: SUM }))).toBe('')
        expect(extensionProblem({ name: 'x', registry: 'npm' as never, version: '' })).toMatch(/registry/)
    })

    it('saves no empty checksum and labels what is not the plain nixpkgs default', () => {
        expect(extensionOut({ ...pkg('x'), checksum: undefined })).toEqual(pkg('x'))
        expect(Object.keys(extensionOut(pkg('x', { checksum: SUM })))).toEqual(['name', 'registry', 'version', 'checksum'])
        expect(extensionLabel(pkg('ripgrep'))).toBe('ripgrep')
        expect(extensionLabel(pkg('jq', { registry: 'nixhub', version: '1.7.1' }))).toBe('nixhub:jq@1.7.1')
    })

    it('adds, replaces and removes by package', () => {
        const list = withExtension(withExtension([], pkg('jq')), pkg('fd'))

        expect(withExtension(list, pkg('jq', { version: '1.6' })).map(e => e.version)).toEqual(['1.6', ''])
        expect(withoutExtension(list, pkg('jq')).map(e => e.name)).toEqual(['fd'])
        expect(withBareNames(list, ['jq', 'ripgrep']).map(e => e.name)).toEqual(['jq', 'fd', 'ripgrep'])
    })
})

describe('suggestions', () => {
    it('scores exact, prefix, substring, in order and one edit, in that order', () => {
        const s = ['ripgrep', 'ripgrep-all', 'xripgrep', 'r-i-p-g-r-e-p'].map(n => fuzzyScore('ripgrep', n))

        expect(s).toEqual([...s].sort((a, b) => b - a))
        expect(fuzzyScore('ripgrp', 'ripgrep')).toBeGreaterThan(0)
        expect(fuzzyScore('ripgerp', 'ripgrep')).toBeGreaterThan(0)
        expect(fuzzyScore('zzz', 'ripgrep')).toBe(0)
        expect(editDistance('abcd', 'abdc')).toBe(1)
    })

    it('ranks the best match first, the pinned one on a tie, and lists a package once per registry', () => {
        const ranked = rankHits('rip', [hit('stripe'), hit('ripgrep', { registry: 'nixhub' }), hit('ripgrep', { indexed: true }), hit('ripgrep', { indexed: true })])

        expect(ranked.map(h => `${h.registry}/${h.name}`)).toEqual(['nixhub/ripgrep', 'nixpkgs/ripgrep', 'nixpkgs/stripe'].sort((a, b) => ['nixpkgs/ripgrep', 'nixhub/ripgrep', 'nixpkgs/stripe'].indexOf(a) - ['nixpkgs/ripgrep', 'nixhub/ripgrep', 'nixpkgs/stripe'].indexOf(b)))
        expect(ranked).toHaveLength(3)
        expect(ranked[0]!.indexed).toBe(true)
    })

    it('starts a pick at the image pin for nixpkgs and at the registry\'s newest version otherwise', () => {
        expect(extensionFromHit(hit('jq', { version: '1.7.1' }))).toEqual(pkg('jq'))
        expect(extensionFromHit(hit('jq', { registry: 'nixhub', version: '1.7.1' }))).toEqual(pkg('jq', { registry: 'nixhub', version: '1.7.1' }))
    })
})
