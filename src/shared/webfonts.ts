// Every webfont file the site loads (.repo/asset-delivery.md): Fontsource woff2
// on jsDelivr at pinned versions, with the sha384 of each file. The SPA declares
// them in src/styles/_fonts.scss and the Worker-rendered pages (src/ssr/pages.ts)
// in fontFaceCss(); src/shared/webfonts.test.ts holds the two to this list, and
// scripts/check-pinned-cdn.mjs fetches each file in CI and compares its digest,
// because @font-face cannot carry integrity.

export const FONT_CDN = 'https://cdn.jsdelivr.net'

const LATIN = 'U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD'
const LATIN_EXT = 'U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF'

export interface WebfontFile {
    family: string
    style: 'normal' | 'italic'
    weight: string
    unicodeRange: string
    url: string
    sha384: string
}

const GEIST = `${FONT_CDN}/npm/@fontsource-variable/geist@5.3.0/files`
const GEIST_MONO = `${FONT_CDN}/npm/@fontsource-variable/geist-mono@5.3.0/files`
const INSTRUMENT_SERIF = `${FONT_CDN}/npm/@fontsource/instrument-serif@5.3.0/files`

export const WEBFONTS: readonly WebfontFile[] = [
    { family: 'Geist', style: 'normal', weight: '100 900', unicodeRange: LATIN, url: `${GEIST}/geist-latin-wght-normal.woff2`, sha384: 'sha384-tOfKDG7slrKYWpwldbm4WtA1FznOX7wj5pBF8ay9j7fVmyOqKahOgmnsaPH/35Rh' },
    { family: 'Geist', style: 'normal', weight: '100 900', unicodeRange: LATIN_EXT, url: `${GEIST}/geist-latin-ext-wght-normal.woff2`, sha384: 'sha384-SbY0HmKyF7Y5RtP5s7Hx15oXLhMwA4T6j2458o3MNGE6PQQJOwUVJps3G7Sd/hsf' },
    { family: 'Geist Mono', style: 'normal', weight: '100 900', unicodeRange: LATIN, url: `${GEIST_MONO}/geist-mono-latin-wght-normal.woff2`, sha384: 'sha384-RVJo9B5Jc+P3Ui7wi5DRbBmgJIXrBsLbQY3LzTpIDB4qGB2vU9eFtN0B0zWEu/JL' },
    { family: 'Geist Mono', style: 'normal', weight: '100 900', unicodeRange: LATIN_EXT, url: `${GEIST_MONO}/geist-mono-latin-ext-wght-normal.woff2`, sha384: 'sha384-jD+2tV8PS0ZpEIfiAhBqoCBwVMpmiMHRKP4tlQ4zx8YgACGy5A+J+UQlKh0a+z65' },
    { family: 'Instrument Serif', style: 'normal', weight: '400', unicodeRange: LATIN, url: `${INSTRUMENT_SERIF}/instrument-serif-latin-400-normal.woff2`, sha384: 'sha384-295HJHjoAtykbZgL/wmPVNRBmUhGV8Ana+cyB4rQA00ocjYGBWgUdMvy85R80Br9' },
    { family: 'Instrument Serif', style: 'italic', weight: '400', unicodeRange: LATIN, url: `${INSTRUMENT_SERIF}/instrument-serif-latin-400-italic.woff2`, sha384: 'sha384-2yrqGVdpxnE1tWpuizmJ6jFUMhgoQqIwBDODTHH184bosRfMdi2ceCifKlS1/YJT' },
    { family: 'Instrument Serif', style: 'normal', weight: '400', unicodeRange: LATIN_EXT, url: `${INSTRUMENT_SERIF}/instrument-serif-latin-ext-400-normal.woff2`, sha384: 'sha384-MyIwjDIvpGU48221VtGdV1bhOeZ9647lK/VuzKEVV/1s1y2gM8GKEUAcKYmE/o61' },
    { family: 'Instrument Serif', style: 'italic', weight: '400', unicodeRange: LATIN_EXT, url: `${INSTRUMENT_SERIF}/instrument-serif-latin-ext-400-italic.woff2`, sha384: 'sha384-uVrNM/xdUPOOW9Vz6AAgl4+UyqDbmTK9XXODIJKLC7RjH/6Re3ABg+INwf8Yen9u' },
]

// The file every page draws first: preloaded by index.html and the SSR pages.
export const PRELOADED_FONT = WEBFONTS[0].url

// The @font-face rules for the Worker-rendered pages, minified.
export const fontFaceCss = (): string =>
    WEBFONTS.map(f => `@font-face{font-family:'${f.family}';font-style:${f.style};font-weight:${f.weight};font-display:swap;src:url(${f.url}) format('woff2');unicode-range:${f.unicodeRange}}`).join('')

// The <head> lines a Worker-rendered page uses in place of a font stylesheet.
export const webfontHeadHtml = (): string =>
    `<link rel="preconnect" href="${FONT_CDN}" crossorigin>\n<link rel="preload" href="${PRELOADED_FONT}" as="font" type="font/woff2" crossorigin>\n<style>${fontFaceCss()}</style>`
