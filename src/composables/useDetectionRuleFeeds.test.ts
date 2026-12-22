import { describe, expect, it, vi } from 'vitest'

vi.mock('@/stores/vdb-auth', () => ({ useVdbAuthStore: () => ({ authHeaders: () => ({}) }) }))

const { feedCapFromError } = await import('./useDetectionRuleFeeds')

describe(`feedCapFromError`, () => {
    it(`reads the Pro cap and points at Business`, () => {
        expect(feedCapFromError(`pro plan allows 1 SURICATA feed(s); you already have 1`))
            .toEqual({ plan: `pro`, limit: 1, feedType: `Suricata`, next: `teams` })
    })

    it(`reads the Business cap and points at Enterprise`, () => {
        expect(feedCapFromError(`teams plan allows 50 SIGMA feed(s); you already have 50`))
            .toEqual({ plan: `teams`, limit: 50, feedType: `Sigma`, next: `enterprise` })
    })

    it(`keeps an unknown feed type as the server wrote it`, () => {
        expect(feedCapFromError(`pro plan allows 1 NEWFORMAT feed(s); you already have 1`)?.feedType).toBe(`NEWFORMAT`)
    })

    it(`leaves every other error alone`, () => {
        expect(feedCapFromError(`Name is required`)).toBeNull()
        expect(feedCapFromError(undefined)).toBeNull()
        expect(feedCapFromError(`HTTP 403`)).toBeNull()
    })
})
