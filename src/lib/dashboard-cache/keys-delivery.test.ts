import { describe, expect, it } from 'vitest'
import {
    factoryContributorKey, factoryContributorsKey, factoryDeliveryDecisionsKey, factoryDeliveryKey, factoryFlowKey, factoryFlowOpenKey, factoryLifecycleCoverageKey, factoryOutcomeKey, factoryOutcomesKey, factoryPeopleKey,
} from './keys'

describe('Software Factory delivery keys', () => {
    it('separate ranges and time zones, since both change the numbers', () => {
        expect(factoryDeliveryKey({ range: '7d' }).key).not.toBe(factoryDeliveryKey({ range: '30d' }).key)
        expect(factoryDeliveryKey({ range: '30d', tz: 'Australia/Melbourne' }).key).not.toBe(factoryDeliveryKey({ range: '30d', tz: 'UTC' }).key)
        expect(factoryDeliveryDecisionsKey({ range: '30d', tz: 'UTC' }).key).not.toBe(factoryDeliveryDecisionsKey({ range: '30d', tz: 'Europe/London' }).key)
        expect(factoryPeopleKey({ range: '7d' }).key).not.toBe(factoryPeopleKey({ range: '90d' }).key)
    })

    it('are one entry whatever the order of the parameters', () => {
        expect(factoryDeliveryKey({ tz: 'UTC', range: '30d' })).toEqual(factoryDeliveryKey({ range: '30d', tz: 'UTC' }))
    })

    it('persist the plain reads', () => {
        for (const k of [factoryDeliveryKey({ range: '30d' }), factoryDeliveryDecisionsKey({ range: '30d' }), factoryPeopleKey({ range: '30d' }), factoryOutcomeKey('pr:acme/api#1'), factoryContributorKey('u1', '30d')]) {
            expect(k.persist, k.key).toBe(true)
        }
    })

    it('keep a searched ledger or directory out of IndexedDB', () => {
        expect(factoryOutcomesKey({ range: '30d' }).persist).toBe(true)
        expect(factoryOutcomesKey({ range: '30d', q: 'acme/api' }).persist).toBe(false)
        expect(factoryContributorsKey({ range: '30d' }).persist).toBe(true)
        expect(factoryContributorsKey({ range: '30d', q: 'sam' }).persist).toBe(false)
    })

    it('separate ledger pages, searches and outcomes', () => {
        expect(factoryOutcomesKey({ range: '30d', cursor: 'a' }).key).not.toBe(factoryOutcomesKey({ range: '30d', cursor: 'b' }).key)
        expect(factoryOutcomesKey({ range: '30d', q: 'a' }).key).not.toBe(factoryOutcomesKey({ range: '30d', q: 'b' }).key)
        expect(factoryOutcomeKey('card:1').key).not.toBe(factoryOutcomeKey('card:2').key)
        expect(factoryContributorKey('u1', '30d').key).not.toBe(factoryContributorKey('u2', '30d').key)
    })

    it('are all under the factory prefix, so a factory write purges them with the rest', () => {
        for (const k of [factoryDeliveryKey(), factoryOutcomesKey(), factoryOutcomeKey('x'), factoryDeliveryDecisionsKey(), factoryPeopleKey(), factoryContributorsKey(), factoryContributorKey('x')]) {
            expect(k.key.startsWith('factory/delivery')).toBe(true)
        }
    })
})

describe('the ledger result mode', () => {
    it('keeps the default key where it was and gives each other mode its own', () => {
        expect(factoryOutcomesKey({ range: '30d', result: 'outcomes' }).key).toBe(factoryOutcomesKey({ range: '30d' }).key)
        expect(factoryOutcomesKey({ range: '30d', result: 'abandoned' }).key).not.toBe(factoryOutcomesKey({ range: '30d' }).key)
        expect(factoryOutcomesKey({ range: '30d', result: 'abandoned' }).key).not.toBe(factoryOutcomesKey({ range: '30d', result: 'all' }).key)
        expect(factoryOutcomesKey({ range: '30d', result: 'abandoned' }).persist).toBe(true)
    })
})

describe('Software Factory lifecycle keys', () => {
    it('separate stages, ranges and zones, and persist', () => {
        expect(factoryFlowKey({ stages: 'queue', range: 'mtd', tz: 'UTC' }).key).not.toBe(factoryFlowKey({ stages: 'queue', range: 'mtd', tz: 'Australia/Sydney' }).key)
        expect(factoryFlowKey({ stages: 'queue', range: '7d' }).key).not.toBe(factoryFlowKey({ stages: 'host.*', range: '7d' }).key)
        expect(factoryFlowOpenKey({ stages: 'checkpoint.*', order: 'oldest', limit: 1 }).persist).toBe(true)
        expect(factoryLifecycleCoverageKey({ range: '7d' }).key).toBe('factory/lifecycle/coverage:range=7d')
    })
})
