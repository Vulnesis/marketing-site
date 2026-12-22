/**
 * The one chart palette for marketing pages (`.repo/marketing-design.md`), built from
 * the `--vx-*` brand tokens in `src/styles/_brand.scss`.
 *
 * Canvas and SVG chart libraries (ApexCharts) need concrete colour strings, so a chart
 * asks for a token by name and `resolveToken` reads its computed value from the
 * document. Without a document (SSR, tests) or when the token is not defined, it
 * falls back to the token's documented value from `TOKEN_FALLBACKS`, the only place
 * those values are written here. DOM marks (a bar segment, a swatch) use `tokenVar`
 * instead and stay on the live token.
 */

export type ChartToken =
    | '--vx-ink'
    | '--vx-ink-2'
    | '--vx-mint'
    | '--vx-mint-strong'
    | '--vx-mint-light'
    | '--vx-sand'
    | '--vx-sand-amber'
    | '--vx-coral'
    | '--vx-gray-500'
    | '--vx-cream'
    | '--vx-white'

export type ChartSeverity = 'critical' | 'high' | 'medium' | 'low' | 'none'

/** Documented values of the tokens, matching `_brand.scss`, for SSR and tests. */
export const TOKEN_FALLBACKS: Readonly<Record<ChartToken, string>> = {
    '--vx-ink': `rgb(5, 8, 13)`,
    '--vx-ink-2': `rgb(11, 17, 26)`,
    '--vx-mint': `rgb(255, 196, 0)`,
    '--vx-mint-strong': `rgb(138, 83, 0)`,
    '--vx-mint-light': `rgb(43, 227, 155)`,
    '--vx-sand': `rgb(255, 224, 138)`,
    '--vx-sand-amber': `rgb(255, 138, 0)`,
    '--vx-coral': `rgb(255, 107, 115)`,
    '--vx-gray-500': `rgb(120, 124, 127)`,
    '--vx-cream': `rgb(244, 246, 249)`,
    '--vx-white': `rgb(255, 255, 255)`,
}

/** Series identity, assigned in this order and never cycled. */
export const CATEGORICAL_TOKENS: readonly ChartToken[] = [
    `--vx-ink`,
    `--vx-mint-strong`,
    `--vx-sand-amber`,
    `--vx-mint`,
    `--vx-ink-2`,
    `--vx-sand`,
    `--vx-gray-500`,
]

/** Severity and state. Always shown with a word or glyph, never colour alone. */
export const SEVERITY_TOKENS: Readonly<Record<ChartSeverity, ChartToken>> = {
    critical: `--vx-coral`,
    high: `--vx-sand-amber`,
    medium: `--vx-mint`,
    low: `--vx-mint-light`,
    none: `--vx-gray-500`,
}

/** Gridlines and axis rules: ink at 14%. */
export const GRIDLINE_ALPHA = 0.14

/** Axis labels and legends: the muted text step, ink at 70%. */
export const AXIS_TEXT_ALPHA = 0.7

/** A CSS reference to the live token, for inline styles on DOM marks. */
export const tokenVar = (token: ChartToken): string => `var(${token})`

/** The token's computed value, or its documented value without a document. */
export const resolveToken = (token: ChartToken, root?: Element | null): string => {
    const el = root ?? (typeof document === `undefined` ? null : document.documentElement)

    if (el && typeof getComputedStyle === `function`) {
        const value = getComputedStyle(el).getPropertyValue(token).trim()

        if (value) return value
    }

    return TOKEN_FALLBACKS[token]
}

/**
 * `rgb(r, g, b)` (or `rgba`), `#rgb` or `#rrggbb` at a new alpha; any other string is
 * returned as is. The production build writes the tokens as hex, whatever `_brand.scss` says.
 */
export const withAlpha = (colour: string, alpha: number): string => {
    const rgb = colour.match(/^rgba?\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)/)

    if (rgb) return `rgba(${rgb[1]}, ${rgb[2]}, ${rgb[3]}, ${alpha})`

    const hex = colour.match(/^#([\da-f]{3}|[\da-f]{6})$/i)?.[1]

    if (!hex) return colour

    const [r, g, b] = (hex.length === 3 ? [...hex].map(c => c + c) : hex.match(/../g)!).map(c => Number.parseInt(c, 16))

    return `rgba(${r}, ${g}, ${b}, ${alpha})`
}

/** The first `count` categorical colours, resolved. */
export const categoricalColours = (count: number = CATEGORICAL_TOKENS.length, root?: Element | null): string[] =>
    CATEGORICAL_TOKENS.slice(0, Math.max(0, count)).map(t => resolveToken(t, root))

export const severityColour = (severity: ChartSeverity, root?: Element | null): string =>
    resolveToken(SEVERITY_TOKENS[severity], root)

export const severityVar = (severity: ChartSeverity): string => tokenVar(SEVERITY_TOKENS[severity])

export const gridlineColour = (root?: Element | null): string =>
    withAlpha(resolveToken(`--vx-ink`, root), GRIDLINE_ALPHA)

export const axisTextColour = (root?: Element | null): string =>
    withAlpha(resolveToken(`--vx-ink`, root), AXIS_TEXT_ALPHA)
