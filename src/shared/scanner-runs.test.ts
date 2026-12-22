import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
    formatLastRun,
    getAllCategories,
    getCategoryDisplayName,
    getCategoryIcon,
    getScannerRunStatus,
} from './scanner-runs'

// Isolate these tests from moment and the system clock.
vi.mock('./datetime', () => ({
    timeAgo: vi.fn((timestamp: number) => `time-ago:${timestamp}`),
}))

const EXPECTED_CATEGORIES: string[] = [
    'sca',
    'sast',
    'dast',
    'secrets',
    'iac',
    'containers',
    'license',
    'malware',
    'lint',
    'compiler',
    'cloud',
    'compliance',
    'pentest',
    'mobile',
    'network',
    'fuzzing',
]

const alias = (source: string, canonical: string): { source: string; canonical: string } => ({
    source,
    canonical,
})

const unknownCategory = (): string => 'totally-unknown-category'

describe('getAllCategories', () => {
    it('returns the declared category list in order', () => {
        expect(getAllCategories()).toEqual(EXPECTED_CATEGORIES)
    })

    it('returns a stable copy, not the same array instance', () => {
        const first = getAllCategories()
        const second = getAllCategories()

        expect(first).toEqual(second)
        expect(first).not.toBe(second)
    })
})

describe('category lookups', () => {
    it.each(getAllCategories())(
        'returns a non-empty display name and icon for %s',
        (category: string) => {
            expect(getCategoryDisplayName(category)).not.toBe('')
            expect(getCategoryIcon(category)).not.toBe('')
        },
    )

    it.each(getAllCategories())('returns the same value when called again for %s', (category: string) => {
        expect(getCategoryDisplayName(category)).toBe(getCategoryDisplayName(category))
        expect(getCategoryIcon(category)).toBe(getCategoryIcon(category))
    })

    it.each([
        alias('infra', 'iac'),
        alias('container', 'containers'),
        alias('oci', 'containers'),
    ])('maps stored enum alias $source to the same value as $canonical', ({ source, canonical }) => {
        expect(getCategoryDisplayName(source)).toBe(getCategoryDisplayName(canonical))
        expect(getCategoryIcon(source)).toBe(getCategoryIcon(canonical))
    })

    it.each([
        { category: 'iac', name: 'IaC', icon: 'mdi-cloud-cog' },
        { category: 'infra', name: 'IaC', icon: 'mdi-cloud-cog' },
        { category: 'containers', name: 'Containers', icon: 'mdi-docker' },
        { category: 'container', name: 'Containers', icon: 'mdi-docker' },
        { category: 'oci', name: 'Containers', icon: 'mdi-docker' },
        { category: 'lint', name: 'Code quality', icon: 'mdi-broom' },
        { category: 'quality', name: 'Code quality', icon: 'mdi-broom' },
    ])('names $category "$name" with $icon', ({ category, name, icon }) => {
        expect(getCategoryDisplayName(category)).toBe(name)
        expect(getCategoryIcon(category)).toBe(icon)
    })

    it('falls back to the raw key for unknown display names', () => {
        expect(getCategoryDisplayName(unknownCategory())).toBe(unknownCategory())
    })

    it('falls back to a generic shield icon for unknown categories', () => {
        expect(getCategoryIcon(unknownCategory())).toBe('mdi-shield-search')
    })
})

describe('getScannerRunStatus', () => {
    const ONE_DAY = 24 * 60 * 60 * 1000
    const SEVEN_DAYS = 7 * ONE_DAY
    const NOW = 1_700_000_000_000

    beforeEach(() => {
        vi.useFakeTimers()
        vi.setSystemTime(NOW)
    })

    afterEach(() => {
        vi.useRealTimers()
    })

    it.each([
        { label: 'now', lastRun: NOW, expected: 'success' },
        { label: '23 hours ago', lastRun: NOW - 23 * 60 * 60 * 1000, expected: 'success' },
        { label: 'exactly 24 hours ago', lastRun: NOW - ONE_DAY, expected: 'warning' },
        { label: '3 days ago', lastRun: NOW - 3 * ONE_DAY, expected: 'warning' },
        { label: '6 days 23 hours 59 minutes ago', lastRun: NOW - (SEVEN_DAYS - 1), expected: 'warning' },
        { label: 'exactly 7 days ago', lastRun: NOW - SEVEN_DAYS, expected: 'error' },
        { label: '30 days ago', lastRun: NOW - 30 * ONE_DAY, expected: 'error' },
        {
            label: 'epoch seconds one hour ago',
            lastRun: Math.floor((NOW - 60 * 60 * 1000) / 1000),
            expected: 'success',
        },
        { label: 'Date object two days ago', lastRun: new Date(NOW - 2 * ONE_DAY), expected: 'warning' },
        { label: 'Unix epoch Date', lastRun: new Date(0), expected: 'error' },
    ])('returns $expected for $label', ({ lastRun, expected }) => {
        expect(getScannerRunStatus(lastRun)).toBe(expected)
    })

    it('is idempotent for the same timestamp', () => {
        const lastRun = NOW - ONE_DAY + 1

        expect(getScannerRunStatus(lastRun)).toBe(getScannerRunStatus(lastRun))
    })

    it.each([undefined, 0])('treats missing or zero input (%o) as error', (lastRun: unknown) => {
        expect(getScannerRunStatus(lastRun as number | undefined)).toBe('error')
    })
})

describe('formatLastRun', () => {
    it.each([undefined, 0])('returns Never for falsy input (%o)', (lastRun: unknown) => {
        expect(formatLastRun(lastRun as number | undefined)).toBe('Never')
    })

    it('delegates to timeAgo for a numeric timestamp', () => {
        const timestamp = 1_700_000_000_000

        expect(formatLastRun(timestamp)).toBe(`time-ago:${timestamp}`)
    })

    it('delegates to timeAgo for a Date object', () => {
        const timestamp = 1_700_000_000_000

        expect(formatLastRun(new Date(timestamp))).toBe(`time-ago:${timestamp}`)
    })

    it('is idempotent for the same timestamp', () => {
        const timestamp = 1_700_000_000_000

        expect(formatLastRun(timestamp)).toBe(formatLastRun(timestamp))
    })
})
