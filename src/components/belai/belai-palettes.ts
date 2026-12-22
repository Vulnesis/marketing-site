// Colours for an agent. A person picks a primary and a secondary colour from fourteen
// curated pairs, and the active theme defines the next two shades: lighter in the
// dark theme, where a light segment stands out on the dark surface, and darker in
// the light theme. The four colours are the segments of the circle drawn around
// the agent (BelaiAvatar.vue), in the order primary, secondary, shade of the
// primary, shade of the secondary.
//
// The four resolved colours are what is stored in the profile (its `palette`), so
// an agent keeps the same ring when the viewer switches theme: the theme decides
// the shades once, when the colours are picked. The maths is OKLCH, so a step in
// lightness looks like the same step for every hue.

export interface PalettePair {
    key: string
    name: string
    primary: string
    secondary: string
}

/** The fourteen combinations offered. Each pair is two clearly different hues. */
export const PALETTES: PalettePair[] = [
    { key: 'teal-amber', name: 'Teal and amber', primary: '#00b8a5', secondary: '#fca326' },
    { key: 'indigo-coral', name: 'Indigo and coral', primary: '#6366f1', secondary: '#ff7a59' },
    { key: 'emerald-violet', name: 'Emerald and violet', primary: '#10b981', secondary: '#8b5cf6' },
    { key: 'crimson-slate', name: 'Crimson and slate', primary: '#e11d48', secondary: '#64748b' },
    { key: 'sky-orange', name: 'Sky and orange', primary: '#0ea5e9', secondary: '#f97316' },
    { key: 'magenta-lime', name: 'Magenta and lime', primary: '#d946ef', secondary: '#84cc16' },
    { key: 'gold-blue', name: 'Gold and blue', primary: '#eab308', secondary: '#3b82f6' },
    { key: 'rose-teal', name: 'Rose and teal', primary: '#f43f5e', secondary: '#14b8a6' },
    { key: 'cyan-plum', name: 'Cyan and plum', primary: '#06b6d4', secondary: '#a855f7' },
    { key: 'graphite-mint', name: 'Graphite and mint', primary: '#6b7280', secondary: '#34d399' },
    { key: 'tangerine-navy', name: 'Tangerine and navy', primary: '#ea580c', secondary: '#1e3a8a' },
    { key: 'forest-orange', name: 'Forest and orange', primary: '#166534', secondary: '#fb923c' },
    { key: 'brown-periwinkle', name: 'Brown and periwinkle', primary: '#8b5e3c', secondary: '#a5b4fc' },
    { key: 'olive-sand', name: 'Olive and sand', primary: '#6b7a1f', secondary: '#d6b98c' },
]

/** How far each shade steps in OKLCH lightness from the colour it comes from. */
export const SHADE_STEPS = [0.12, 0.24] as const

type Rgb = [number, number, number]
type Lab = [number, number, number]

const HEX = /^#[0-9a-f]{6}$/

const toLinear = (c: number): number => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
const fromLinear = (c: number): number => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055)

const hexToRgb = (hex: string): Rgb => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255) as Rgb

const rgbToHex = (rgb: Rgb): string =>
    `#${rgb.map(c => Math.round(Math.min(1, Math.max(0, c)) * 255).toString(16).padStart(2, '0')).join('')}`

const rgbToOklab = ([r, g, b]: Rgb): Lab => {
    const [lr, lg, lb] = [toLinear(r), toLinear(g), toLinear(b)]
    const l = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb)
    const m = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb)
    const s = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb)

    return [
        0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
        1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
        0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
    ]
}

/** Linear sRGB for an OKLab colour; a channel may fall outside 0..1 (out of gamut). */
const oklabToLinear = ([L, a, b]: Lab): Rgb => {
    const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3
    const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3
    const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3

    return [
        4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
        -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
        -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
    ]
}

const inGamut = (rgb: Rgb): boolean => rgb.every(c => c >= -0.0005 && c <= 1.0005)

/** The same hue and lightness with the most chroma the sRGB gamut holds, up to the given chroma. */
const fitToGamut = (L: number, C: number, h: number): Rgb => {
    let lo = 0
    let hi = C

    for (let i = 0; i < 24; i++) {
        const mid = (lo + hi) / 2

        if (inGamut(oklabToLinear([L, mid * Math.cos(h), mid * Math.sin(h)]))) lo = mid
        else hi = mid
    }

    return oklabToLinear([L, lo * Math.cos(h), lo * Math.sin(h)]).map(fromLinear) as Rgb
}

/** The colour moved `step` in OKLCH lightness (up when step > 0, down when < 0), hue kept, chroma kept as far as the gamut allows. */
export const shiftLightness = (hex: string, step: number): string => {
    if (!HEX.test(hex)) return hex
    const [L, a, b] = rgbToOklab(hexToRgb(hex))
    const C = Math.hypot(a, b)
    const h = Math.atan2(b, a)

    return rgbToHex(fitToGamut(Math.min(0.97, Math.max(0.2, L + step)), C, h))
}

/** OKLab lightness of a hex colour, 0 to 1. */
export const lightness = (hex: string): number => rgbToOklab(hexToRgb(hex))[0]

/** Distance between two colours in OKLab: how different they look. */
export const colourDistance = (x: string, y: string): number => {
    const [a, b] = [rgbToOklab(hexToRgb(x)), rgbToOklab(hexToRgb(y))]

    return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
}

/** The two shades the theme defines: the primary's and the secondary's, each stepped away from the surface. */
export const deriveShades = (primary: string, secondary: string, dark: boolean): [string, string] => {
    const dir = dark ? 1 : -1

    return [shiftLightness(primary, dir * SHADE_STEPS[0]), shiftLightness(secondary, dir * SHADE_STEPS[1])]
}

/** The four colours of a ring: primary, secondary, then the theme's two shades. */
export const resolvePalette = (pair: Pick<PalettePair, 'primary' | 'secondary'>, dark: boolean): string[] =>
    [pair.primary, pair.secondary, ...deriveShades(pair.primary, pair.secondary, dark)]

/** The curated pair a stored palette was made from, if it was one. */
export const paletteFor = (palette: string[]): PalettePair | null =>
    PALETTES.find(p => palette[0] === p.primary && palette[1] === p.secondary) ?? null

/** Whether the console is in its dark theme right now (Vuetify marks the application with a theme class). */
export const isDarkTheme = (): boolean => typeof document !== 'undefined' && !!document.querySelector('.v-theme--dark')

/** The ring of a profile that has no palette of its own: neutral, so it does not read as a choice. */
export const NEUTRAL_RING = ['#8a9a97', '#a9b6b3', '#6f7f7c', '#c4cecb']

/** Four lowercase #rrggbb colours, as a profile stores them. */
export const validPalette = (p: unknown): p is string[] => Array.isArray(p) && p.length === 4 && p.every(c => typeof c === 'string' && HEX.test(c))
