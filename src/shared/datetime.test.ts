import moment from 'moment'
import { describe, expect, it } from 'vitest'
import { formatTimestamp, timeAgo } from './datetime'

// 2021-01-01T00:00:00Z. formatTimestamp formats in the machine's local zone, so
// the expected strings are built with moment in the same zone rather than
// written out as UTC, or the test would only pass where TZ=UTC.
const SECONDS = 1609459200
const MILLIS = SECONDS * 1000
const local = (format = 'YYYY-MM-DD HH:mm:ss'): string => moment(MILLIS).format(format)

describe('timeAgo', () => {
    it('returns Unknown for falsy input', () => {
        expect(timeAgo(0)).toBe('Unknown')
        expect(timeAgo('')).toBe('Unknown')
    })

    it('parses a string timestamp', () => {
        expect(timeAgo(String(SECONDS))).toBe(moment(MILLIS).fromNow())
    })

    it('treats timestamps below 10,000,000,000 as seconds', () => {
        expect(timeAgo(SECONDS)).toBe(moment(MILLIS).fromNow())
    })

    it('treats timestamps at or above the threshold as milliseconds', () => {
        expect(timeAgo(MILLIS)).toBe(moment(MILLIS).fromNow())
        expect(timeAgo(10000000000)).toBe(moment(10000000000).fromNow())
    })
})

describe('formatTimestamp', () => {
    it('returns Unknown for falsy input', () => {
        expect(formatTimestamp(0)).toBe('Unknown')
        expect(formatTimestamp('')).toBe('Unknown')
    })

    it('parses a string timestamp', () => {
        expect(formatTimestamp(String(SECONDS))).toBe(local())
    })

    it('treats timestamps below 10,000,000,000 as seconds', () => {
        expect(formatTimestamp(SECONDS)).toBe(local())
        expect(formatTimestamp(9999999999)).toBe(moment(9999999999000).format('YYYY-MM-DD HH:mm:ss'))
    })

    it('treats timestamps at or above the threshold as milliseconds', () => {
        expect(formatTimestamp(MILLIS)).toBe(local())
        expect(formatTimestamp(10000000000)).toBe(moment(10000000000).format('YYYY-MM-DD HH:mm:ss'))
    })

    it('respects the optional format argument', () => {
        expect(formatTimestamp(SECONDS, 'YYYY-MM-DD')).toBe(local('YYYY-MM-DD'))
        expect(formatTimestamp(SECONDS, 'x')).toBe(String(MILLIS))
    })
})

// Property-style checks over a fixed set of inputs, so every run checks the same values.

const FALSY_INPUTS = [0, '', null, undefined, NaN, false] as unknown as (number | string)[]

const FINITE_NUMBERS: number[] = [
    -9999999999999,
    -1,
    1,
    999999999,
    10000000000 - 1,
    10000000000,
    10000000001,
    2000000000000,
    9999999999999,
]

const NUMERIC_STRINGS: string[] = [
    '-9999999999999',
    '-1',
    '0',
    '1',
    '999999999',
    '9999999999',
    '10000000000',
    '10000000001',
    '2000000000000',
    '9999999999999',
]

// Below the seconds threshold, with a ×1000 form at or above it, so the
// multiplication crosses the seconds-to-milliseconds boundary.
const SECONDS_TO_MS_BOUNDARY: number[] = [10000000, 999999999, 9999999999]

describe('properties', () => {
    it('never throws on a finite number or a numeric string', () => {
        for (const input of [...FINITE_NUMBERS, ...NUMERIC_STRINGS]) {
            expect(() => timeAgo(input), String(input)).not.toThrow()
            expect(() => formatTimestamp(input), String(input)).not.toThrow()
        }
    })

    it("returns 'Unknown' for every falsy value", () => {
        for (const input of FALSY_INPUTS) {
            expect(timeAgo(input), String(input)).toBe('Unknown')
            expect(formatTimestamp(input), String(input)).toBe('Unknown')
        }
    })

    it('reads a positive numeric string the same as its number', () => {
        for (const input of NUMERIC_STRINGS) {
            const numeric = Number(input)
            if (numeric <= 0) continue

            expect(timeAgo(input), input).toBe(timeAgo(numeric))
            expect(formatTimestamp(input), input).toBe(formatTimestamp(numeric))
        }
    })

    it('reads a seconds value the same as the same instant in milliseconds', () => {
        for (const input of SECONDS_TO_MS_BOUNDARY) {
            expect(timeAgo(input), String(input)).toBe(timeAgo(input * 1000))
            expect(formatTimestamp(input), String(input)).toBe(formatTimestamp(input * 1000))
        }
    })
})
