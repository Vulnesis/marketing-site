// An agent's own colours as CSS variables. A component that shows one agent
// (its card, its row, a button that acts on it, a link to it) sets these on its
// root with :style, and its CSS reads them, so the colours the person picked in
// the builder decorate the agent wherever it appears:
//
//   --ag-1  primary            --ag-3  the primary's shade
//   --ag-2  secondary          --ag-4  the secondary's shade
//   --ag-on-1, --ag-on-2       text that reads on the primary or the secondary
//   --ag-ink                   the colour for text and links on the page itself:
//                              the first of the four that reads on the surface
//
// Backgrounds and panels are tints of these over the page surface, made in CSS
// with color-mix, so one set of variables is right in both themes. An agent
// with no palette sets nothing, and every rule falls back to the console's own
// colours (var(--ag-1, var(--belai-teal))), so an unpersonalised agent is
// unchanged. The four colours around the avatar are the builder's alone: pages
// draw the avatar with a border of --ag-1 and nothing else (BelaiAvatar.vue).
import { shiftLightness, validPalette } from './belai-palettes'

/** The page surface in each theme (belai-tokens.scss): what text and links are read against. */
export const SURFACE = { light: '#ffffff', dark: '#0b111a' } as const

/** WCAG 2 minimum contrast for body text. */
export const MIN_CONTRAST = 4.5

const channel = (v: number): number => {
    const c = v / 255

    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
}

const luminance = (hex: string): number => {
    const [r, g, b] = [1, 3, 5].map(i => channel(parseInt(hex.slice(i, i + 2), 16)))

    return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** WCAG contrast ratio of two #rrggbb colours, 1 to 21. */
export const contrast = (a: string, b: string): number => {
    const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)

    return (hi + 0.05) / (lo + 0.05)
}

const LIGHT_TEXT = '#ffffff'
const DARK_TEXT = '#10161a'

/** Text that reads on a filled background of this colour: white or near black, whichever contrasts more. */
export const readableOn = (bg: string): string => (contrast(bg, LIGHT_TEXT) >= contrast(bg, DARK_TEXT) ? LIGHT_TEXT : DARK_TEXT)

/**
 * A colour for text on the page surface: the first of the agent's four that
 * reaches the minimum contrast, else the best of them moved in lightness until
 * it does, so a dark purple still gives a readable link on a dark page.
 */
export const readableInk = (colours: string[], dark: boolean): string => {
    const surface = dark ? SURFACE.dark : SURFACE.light
    const ok = colours.find(c => contrast(c, surface) >= MIN_CONTRAST)

    if (ok) return ok

    const best = [...colours].sort((a, b) => contrast(b, surface) - contrast(a, surface))[0]
    let c = best

    for (let i = 0; i < 16 && contrast(c, surface) < MIN_CONTRAST; i++) c = shiftLightness(c, dark ? 0.04 : -0.04)

    return c
}

/** The variables for a palette, or none when the agent has no palette of its own. */
export const agentTheme = (palette: unknown, dark: boolean): Record<string, string> => {
    if (!validPalette(palette)) return {}

    const [p, s, p2, s2] = palette

    return {
        '--ag-1': p,
        '--ag-2': s,
        '--ag-3': p2,
        '--ag-4': s2,
        '--ag-on-1': readableOn(p),
        '--ag-on-2': readableOn(s),
        '--ag-ink': readableInk([p, p2, s, s2], dark),
    }
}
