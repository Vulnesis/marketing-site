import { afterEach, describe, expect, it } from 'vitest'
import {
    CATEGORICAL_TOKENS,
    SEVERITY_TOKENS,
    TOKEN_FALLBACKS,
    axisTextColour,
    categoricalColours,
    gridlineColour,
    resolveToken,
    severityColour,
    severityVar,
    tokenVar,
    withAlpha,
} from './marketing-chart-palette'

afterEach(() => {
    document.documentElement.style.removeProperty(`--vx-ink`)
    document.documentElement.style.removeProperty(`--vx-coral`)
})

describe(`categorical order`, () => {
    it(`is the brand order`, () => {
        expect(CATEGORICAL_TOKENS).toEqual([
            `--vx-ink`,
            `--vx-mint-strong`,
            `--vx-sand-amber`,
            `--vx-mint`,
            `--vx-ink-2`,
            `--vx-sand`,
            `--vx-gray-500`,
        ])
    })

    it(`takes the first n slots without cycling`, () => {
        expect(categoricalColours(2)).toEqual([TOKEN_FALLBACKS[`--vx-ink`], TOKEN_FALLBACKS[`--vx-mint-strong`]])
        expect(categoricalColours(20)).toHaveLength(CATEGORICAL_TOKENS.length)
        expect(categoricalColours(0)).toEqual([])
    })
})

describe(`severity`, () => {
    it(`maps each level to its token`, () => {
        expect(SEVERITY_TOKENS).toEqual({
            critical: `--vx-coral`,
            high: `--vx-sand-amber`,
            medium: `--vx-mint`,
            low: `--vx-mint-light`,
            none: `--vx-gray-500`,
        })
    })

    it(`gives a live CSS reference for DOM marks`, () => {
        expect(severityVar(`critical`)).toBe(`var(--vx-coral)`)
        expect(tokenVar(`--vx-ink`)).toBe(`var(--vx-ink)`)
    })
})

describe(`resolveToken`, () => {
    it(`falls back to the documented value when the token is not defined`, () => {
        expect(resolveToken(`--vx-ink`)).toBe(`rgb(5, 8, 13)`)
        expect(severityColour(`critical`)).toBe(`rgb(255, 107, 115)`)
    })

    it(`reads the computed token when the document defines it`, () => {
        document.documentElement.style.setProperty(`--vx-coral`, `rgb(1, 2, 3)`)
        expect(resolveToken(`--vx-coral`)).toBe(`rgb(1, 2, 3)`)
    })

    it(`keeps every fallback as rgb(), never hex`, () => {
        for (const value of Object.values(TOKEN_FALLBACKS)) expect(value).toMatch(/^rgb\(\d+, \d+, \d+\)$/)
    })
})

describe(`gridlines and axis text`, () => {
    it(`draws gridlines in ink at 14%`, () => {
        expect(gridlineColour()).toBe(`rgba(5, 8, 13, 0.14)`)
    })

    it(`follows the live ink token`, () => {
        document.documentElement.style.setProperty(`--vx-ink`, `rgb(10, 20, 30)`)
        expect(gridlineColour()).toBe(`rgba(10, 20, 30, 0.14)`)
        expect(axisTextColour()).toBe(`rgba(10, 20, 30, 0.7)`)
    })

    it('makes the hex colours of a production build see-through too', () => {
        expect(withAlpha('#05080d', 0.14)).toBe('rgba(5, 8, 13, 0.14)')
        expect(withAlpha('#fff', 0.5)).toBe('rgba(255, 255, 255, 0.5)')
        expect(withAlpha('currentColor', 0.5)).toBe('currentColor')
    })

    it(`leaves a colour it cannot parse alone`, () => {
        expect(withAlpha(`currentColor`, 0.5)).toBe(`currentColor`)
    })
})
