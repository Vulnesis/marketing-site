import { describe, expect, it } from 'vitest'
import { changeKind, compareVersions, isHeavyChange } from '@/shared/manifest-curator/version'

describe('compareVersions', () => {
    it('orders by major, minor and patch', () => {
        expect(compareVersions('2.0.0', '1.9.9')).toBeGreaterThan(0)
        expect(compareVersions('1.10.0', '1.9.0')).toBeGreaterThan(0)
        expect(compareVersions('1.0.1', '1.0.2')).toBeLessThan(0)
    })

    it('ignores a leading v and build metadata', () => {
        expect(compareVersions('v1.2.3', '1.2.3')).toBe(0)
        expect(compareVersions('1.2.3+build5', '1.2.3')).toBe(0)
    })

    it('ranks a release above a pre-release of the same core', () => {
        expect(compareVersions('1.0.0', '1.0.0-rc.1')).toBeGreaterThan(0)
        expect(compareVersions('1.0.0-rc.1', '1.0.0')).toBeLessThan(0)
    })
})

describe('changeKind', () => {
    it('labels the size of the move', () => {
        expect(changeKind('14.1.0', '15.4.2')).toBe('major')
        expect(changeKind('3.22.4', '3.25.76')).toBe('minor')
        expect(changeKind('4.17.20', '4.17.21')).toBe('patch')
        expect(changeKind('1.0.0', '1.0.0')).toBe('none')
    })

    it('labels a move to a lower version a downgrade', () => {
        expect(changeKind('3.3.6', '3.3.5')).toBe('downgrade')
        expect(changeKind('2.0.0', '1.9.0')).toBe('downgrade')
    })

    it('treats a pre-release becoming its release as a patch', () => {
        expect(changeKind('1.0.0-rc.1', '1.0.0')).toBe('patch')
    })

    it('holds back only majors and downgrades', () => {
        expect(isHeavyChange('major')).toBe(true)
        expect(isHeavyChange('downgrade')).toBe(true)
        expect(isHeavyChange('minor')).toBe(false)
        expect(isHeavyChange('patch')).toBe(false)
        expect(isHeavyChange('none')).toBe(false)
    })
})
