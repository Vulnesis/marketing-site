import { describe, expect, it } from 'vitest'
import { BLOCK_FEED_TYPES, DETECT_FEED_TYPES, FEED_TYPE_LABELS } from '@/composables/useDetectionRuleFeeds'
import {
    BLOCK_GROUPS,
    DETECT_GROUPS,
    detectionFormat,
    formatGroups,
    formatsForLane,
} from './detection-formats'

// WCAG relative luminance of a #RRGGBB colour.
const luminance = (hex: string): number => {
    const [r, g, b] = [1, 3, 5].map(i => {
        const c = parseInt(hex.slice(i, i + 2), 16) / 255

        return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
    })

    return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

const contrastOnWhite = (hex: string): number => 1.05 / (luminance(hex) + 0.05)

describe('detection formats', () => {
    it('covers exactly the feed types each console page offers, in lane order', () => {
        expect(formatsForLane('block').map(f => f.feedType).sort()).toEqual([...BLOCK_FEED_TYPES].sort())
        expect(formatsForLane('detect').map(f => f.feedType)).toEqual(DETECT_FEED_TYPES)
    })

    it('names each format the way the feed type labels do', () => {
        for (const f of [...formatsForLane('block'), ...formatsForLane('detect')]) {
            expect(f.name).toBe(FEED_TYPE_LABELS[f.feedType])
        }
    })

    it('gives every format a distinct two letter monogram', () => {
        const monos = [...formatsForLane('block'), ...formatsForLane('detect')].map(f => f.mono)

        expect(new Set(monos).size).toBe(monos.length)
        expect(monos.every(m => m.length === 2)).toBe(true)
    })

    it('keeps white text on every brand colour at 4.5:1 or better', () => {
        for (const f of [...formatsForLane('block'), ...formatsForLane('detect')]) {
            expect(contrastOnWhite(f.color), f.name).toBeGreaterThanOrEqual(4.5)
        }
    })

    it('resolves a feed type and returns null for the combined catalogue feed', () => {
        expect(detectionFormat('AWS_WAF')?.name).toBe('AWS WAF')
        expect(detectionFormat('SNORT_YARA')).toBeNull()
        expect(detectionFormat(undefined)).toBeNull()
    })

    it('puts every format of a lane in exactly one group', () => {
        for (const lane of ['block', 'detect'] as const) {
            const grouped = formatGroups(lane).flatMap(g => g.feedTypes)

            expect([...grouped].sort()).toEqual(formatsForLane(lane).map(f => f.feedType).sort())
        }
    })

    it('orders the block groups the way a request meets them', () => {
        expect(BLOCK_GROUPS.map(g => g.name)).toEqual(['Edge', 'Sensor', 'Web server'])
        expect(DETECT_GROUPS).toHaveLength(4)
    })

    it('writes no em dash in any format text', () => {
        for (const f of [...formatsForLane('block'), ...formatsForLane('detect')]) {
            expect(`${f.native} ${f.summary}`).not.toContain('—')
        }
        for (const g of [...BLOCK_GROUPS, ...DETECT_GROUPS]) expect(`${g.name} ${g.note}`).not.toContain('—')
    })
})
