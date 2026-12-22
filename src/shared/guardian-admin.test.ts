import { describe, expect, it } from 'vitest'
import { formatBytes, formatWhen, lakeFill, lakeTone, mergeConfigRows, toMs } from './guardian-admin'

describe('Guardian admin rules', () => {
    it('grades manifests: red at or over warnAt, amber from 75% of it', () => {
        expect(lakeTone(4000, 4000)).toBe('danger')
        expect(lakeTone(4999, 4000)).toBe('danger')
        expect(lakeTone(3999, 4000)).toBe('warn')
        expect(lakeTone(3000, 4000)).toBe('warn')
        expect(lakeTone(2999, 4000)).toBe('ok')
    })

    it('fills the bar against the hard limit, clamped', () => {
        expect(lakeFill(2500, 5000)).toBe(50)
        expect(lakeFill(6000, 5000)).toBe(100)
        expect(lakeFill(10, 0)).toBe(0)
    })

    it('reads epoch milliseconds and ISO strings alike', () => {
        expect(toMs('2026-11-01T00:00:00Z')).toBe(Date.UTC(2026, 10, 1))
        expect(toMs(5)).toBe(5)
        expect(toMs(null)).toBe(0)
        expect(toMs('nope')).toBe(0)
        expect(formatWhen(Date.UTC(2026, 10, 1, 9, 30))).toBe('2026-11-01 09:30 UTC')
        expect(formatWhen(null)).toBe('—')
    })

    it('formats bytes', () => {
        expect(formatBytes(512)).toBe('512 B')
        expect(formatBytes(1536)).toBe('1.5 KB')
        expect(formatBytes(null)).toBe('—')
    })

    it('merges console records and IaC changes newest first, a record by when it last changed', () => {
        const rows = mergeConfigRows(
            [
                { kind: 'rule', id: 'r1', name: 'Old rule', tenant: 't', createdBy: 'a', createdAt: 1, updatedAt: 10 },
                { kind: 'search', id: 's1', name: 'Never edited', tenant: 't', createdBy: 'b', createdAt: 30, updatedAt: null },
            ],
            [{ uuid: 'e1', createdAt: 20, tenant: 't', kind: 'DetectionRule', name: 'IaC', action: 'update', manager: 'terraform', sourceRef: null, actorKind: 'user', actor: 'c', changes: {} }],
        )

        expect(rows.map(r => r.key)).toEqual(['g:search:s1', 'i:e1', 'g:rule:r1'])
    })
})
