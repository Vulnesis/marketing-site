import { describe, expect, it } from 'vitest'
import { POLICIES, POLICY_IDS, ROLLING_WINDOWS, SAFEST_LATEST_NOTE, isPolicyId, isRollingWindow, pickField, policyMeta, policyPhrase, rollingWindowMeta } from '@/shared/safe-harbour-policies'

const DASHES = /[–—]/

describe('safe-harbour-policies', () => {
    it('lists the four policies in a fixed order', () => {
        expect(POLICY_IDS).toEqual(['safest', 'stable', 'latest', 'rolling'])
        expect(POLICIES.map(p => p.id)).toEqual([...POLICY_IDS])
    })

    it('gives every policy a label, summary and detail without dashes', () => {
        for (const p of POLICIES) {
            expect(p.label).not.toBe('')
            expect(p.summary).not.toBe('')
            expect(p.detail).not.toBe('')
            expect(`${p.label}${p.summary}${p.detail}`).not.toMatch(DASHES)
        }
        expect(SAFEST_LATEST_NOTE).not.toMatch(DASHES)
    })

    it('describes Latest as excluding pre-releases and Rolling as including them', () => {
        expect(policyMeta('latest').detail).toMatch(/pre-release is never picked/i)
        expect(policyMeta('rolling').detail).toMatch(/pre-releases included/i)
    })

    it('recognises policy ids', () => {
        expect(isPolicyId('rolling')).toBe(true)
        expect(isPolicyId('keep')).toBe(false)
        expect(isPolicyId('custom')).toBe(false)
    })
})

describe('rolling windows', () => {
    it('are part of Rolling, not policies of their own', () => {
        expect(POLICY_IDS).toEqual(['safest', 'stable', 'latest', 'rolling'])
        expect(ROLLING_WINDOWS.map(w => w.id)).toEqual(['day0', 'day1', 'semver1'])
        expect(isRollingWindow('semver1')).toBe(true)
        expect(isRollingWindow('day2')).toBe(false)
    })

    it('send Rolling to the window field and leave the other policies alone', () => {
        expect(pickField('rolling')).toBe('rolling')
        expect(pickField('rolling', 'day1')).toBe('rollingDay1')
        expect(pickField('rolling', 'semver1')).toBe('rollingSemver1')
        expect(pickField('safest', 'semver1')).toBe('safest')
    })

    it('read as a phrase in a pull request', () => {
        expect(policyPhrase('safest')).toBe('Safest')
        expect(policyPhrase('rolling')).toBe('Rolling')
        expect(policyPhrase('rolling', 'semver1')).toBe('Rolling, one SemVer release earlier')
        expect(rollingWindowMeta('day1').detail).toContain('release day before')
    })

    it('carry no dashes in their words', () => {
        for (const w of ROLLING_WINDOWS) expect(`${w.label}${w.hint}${w.detail}${w.phrase}`).not.toMatch(/[–—]/)
    })
})
