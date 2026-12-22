import { describe, expect, it } from 'vitest'
import { anyDrift, platformsText, scheduleState, schedulesFrom, workerReadFrom, workerReadState, type AiSchedule } from './admin-ai-schedules'

const base: AiSchedule = { name: 'go-prdiff-exploit-json-processor', platforms: ['cloudflare', 'typesafe'], expected: 'ENABLED', actual: 'ENABLED', drift: false }

describe('admin AI schedules', () => {
    it('names what serves a processor', () => {
        expect(platformsText(['cloudflare', 'typesafe'])).toBe('Cloudflare AI or TypeSafe AI')
        expect(platformsText(['cloudflare'])).toBe('Cloudflare AI')
    })

    it('reads the list and ignores anything else', () => {
        expect(schedulesFrom({ schedules: [base, { nope: 1 }] })).toEqual([base])
        expect(schedulesFrom(null)).toEqual([])
    })

    it('words the state of each row', () => {
        expect(scheduleState(base)).toEqual({ text: 'On', tone: 'ok' })
        expect(scheduleState({ ...base, actual: 'ENABLED', expected: 'DISABLED', drift: true }).tone).toBe('warn')
        expect(scheduleState({ ...base, error: 'AccessDenied' })).toEqual({ text: 'Could not update: AccessDenied', tone: 'err' })
        expect(scheduleState({ ...base, actual: '' }).text).toBe('Unknown')
    })

    it('flags drift and errors', () => {
        expect(anyDrift([base])).toBe(false)
        expect(anyDrift([base, { ...base, drift: true }])).toBe(true)
        expect(anyDrift([{ ...base, error: 'x' }])).toBe(true)
    })
})

describe('the website Worker reading the switches', () => {
    it('reads only a well formed probe', () => {
        expect(workerReadFrom({ probe: { reads: 'ok', cloudflareAi: true, typesafeAi: false } })).toEqual({ reads: 'ok', cloudflareAi: true, typesafeAi: false })
        expect(workerReadFrom({ probe: { reads: 'ok', cloudflareAi: 'yes' } })).toBeNull()
        expect(workerReadFrom({ probe: { reads: 'no_token' } })).toEqual({ reads: 'no_token' })
        expect(workerReadFrom({ probe: { reads: 'refused', status: 403 } })).toEqual({ reads: 'refused', status: 403 })
        expect(workerReadFrom({ probe: { reads: 'failed' } })).toEqual({ reads: 'failed' })
        expect(workerReadFrom({})).toBeNull()
        expect(workerReadFrom(null)).toBeNull()
    })

    it('says what it read when the read works', () => {
        expect(workerReadState({ reads: 'ok', cloudflareAi: true, typesafeAi: false })).toEqual({ text: 'Reads the switches: Cloudflare AI on, TypeSafe AI off', tone: 'ok' })
    })

    it('names the missing token and how to set it', () => {
        const s = workerReadState({ reads: 'no_token' })
        expect(s.tone).toBe('err')
        expect(s.text).toBe('Cannot read the switches, so it treats both as off')
        expect(s.fix).toContain('CALL_INTERNAL_TOKEN')
    })

    it('names a token the site API refused', () => {
        const s = workerReadState({ reads: 'refused', status: 401 })
        expect(s.tone).toBe('err')
        expect(s.text).toContain('HTTP 401')
        expect(s.fix).toContain('does not match')
    })

    it('never reads an unknown answer as fine', () => {
        expect(workerReadState(null).tone).toBe('warn')
        expect(workerReadState({ reads: 'failed', status: 502 }).text).toContain('HTTP 502')
    })
})
