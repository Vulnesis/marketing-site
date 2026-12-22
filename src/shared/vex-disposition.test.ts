// The classifier port against the golden cases vdb-cyclonedx runs on the Go side.
// The JSON here is a byte copy of vexrules/testdata/classify-golden.json; when the
// sibling checkout is present the copy is compared with it, so the two cannot drift.
import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import * as golden from './vex-disposition-cases.json'
import { classify, decodeMarker, kindForSuppressionType, wontFixPhrase, type RawDisposition } from './vex-disposition'

interface GoldenCase {
    name: string
    raw: RawDisposition
    want: { kind: string; basis: string; rule: boolean; active: boolean; suppressionType: string }
}

const CASES: GoldenCase[] = golden.cases

const GO_GOLDEN = resolve(__dirname, '../../../vdb-cyclonedx/vexrules/testdata/classify-golden.json')

describe('vex disposition golden', () => {
    it('has cases to run', () => {
        expect(CASES.length).toBeGreaterThan(20)
    })

    it.each(CASES.map(c => [c.name, c] as const))('%s', (_name, c) => {
        const got = classify(c.raw)

        expect({ kind: got.kind, basis: got.basis, rule: got.rule, active: got.active, suppressionType: got.suppressionType }).toEqual(c.want)
        expect(got.reason).not.toBe('')
    })

    it.skipIf(!existsSync(GO_GOLDEN))('is byte for byte the vdb-cyclonedx golden file', () => {
        expect(readFileSync(resolve(__dirname, 'vex-disposition-cases.json')).equals(readFileSync(GO_GOLDEN))).toBe(true)
    })
})

describe('vex disposition helpers', () => {
    it('reads a won\'t fix phrase in its common spellings', () => {
        expect(wontFixPhrase('Will not fix: dev only')).toBe(true)
        expect(wontFixPhrase('We won’t fix this')).toBe(true)
        expect(wontFixPhrase('No fix is planned')).toBe(true)
        expect(wontFixPhrase('Risk accepted by the owner')).toBe(true)
        expect(wontFixPhrase('Upgrade to 2.0')).toBe(false)
        expect(wontFixPhrase('prefix planned')).toBe(false)
    })

    it('decodes a marker from OpenVEX status notes and CSAF notes', () => {
        const notes = 'vulnetix:suppression/type=wont_fix; vulnetix:suppression/uuid=abc; vulnetix:suppression/source=vex'

        expect(decodeMarker({ format: 'openvex', openvexStatusNotes: notes })).toEqual({ type: 'wont_fix', uuid: 'abc', source: 'vex' })
        expect(decodeMarker({ format: 'csaf', csafNotes: ['unrelated', notes] }).uuid).toBe('abc')
        expect(decodeMarker({ format: 'openvex', openvexStatusNotes: 'free text' }).uuid).toBe('')
    })

    it('maps suppression types onto dispositions', () => {
        expect(kindForSuppressionType('nosec')).toBe('false_positive')
        expect(kindForSuppressionType('Mitigated')).toBe('mitigated')
        expect(kindForSuppressionType('deferred')).toBe('wont_fix')
    })
})
