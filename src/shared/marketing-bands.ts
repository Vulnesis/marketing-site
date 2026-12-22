/**
 * The band-sequence rules of the marketing design system (`.repo/marketing-design.md`).
 *
 * A marketing page is a cream ground interrupted by two kinds of band: ink for
 * emphasis and a sand wash for a pause. The hero opens the page and the closing
 * CTA ends it, both on ink. These rules keep the interruptions meaningful: no two
 * dark bands touch, no two sand bands touch, and ink stays rare.
 */
import type { InjectionKey } from 'vue'

/** A band's ground. White is never a band: it is what cards sit on. */
export type BandTone = 'cream' | 'sand' | 'ink'

/** A whole page, top to bottom: the hero, the body bands, the closing CTA. */
export type PageBand = 'hero' | BandTone | 'cta'

export type BandRule =
    | 'hero-first'
    | 'light-after-hero'
    | 'ink-next-to-ink'
    | 'sand-next-to-sand'
    | 'cta-last'
    | 'too-much-ink'

export interface BandViolation {
    rule: BandRule

    /** Index into the sequence of the band that breaks the rule. */
    index: number
}

/** Children of `mk-band` read the band's tone to pick on-dark or on-light text. */
export const MK_TONE_KEY: InjectionKey<BandTone> = Symbol(`mk-band-tone`)

const isDark = (b: PageBand): boolean => b === `hero` || b === `ink` || b === `cta`

/** Body bands per ink band: one ink for every three or four bands, as on the homepage. */
export const BODY_BANDS_PER_INK = 3

export const bandViolations = (bands: readonly PageBand[]): BandViolation[] => {
    const out: BandViolation[] = []

    if (bands.length === 0) return out

    bands.forEach((b, i) => {
        if (b === `hero` && i !== 0) out.push({ rule: `hero-first`, index: i })
        if (b === `cta` && i !== bands.length - 1) out.push({ rule: `cta-last`, index: i })
    })
    if (bands[0] !== `hero`) out.push({ rule: `hero-first`, index: 0 })
    if (bands[bands.length - 1] !== `cta`) out.push({ rule: `cta-last`, index: bands.length - 1 })

    for (let i = 1; i < bands.length; i++) {
        const prev = bands[i - 1]
        const cur = bands[i]

        if (prev === `hero` && isDark(cur)) out.push({ rule: `light-after-hero`, index: i })
        else if (isDark(prev) && isDark(cur)) out.push({ rule: `ink-next-to-ink`, index: i })
        if (prev === `sand` && cur === `sand`) out.push({ rule: `sand-next-to-sand`, index: i })
    }

    const body = bands.filter(b => b !== `hero` && b !== `cta`)
    const inks = body.filter(b => b === `ink`).length
    const allowed = Math.max(1, Math.floor(body.length / BODY_BANDS_PER_INK))

    if (inks > allowed) {
        const lastInk = bands.lastIndexOf(`ink`)

        out.push({ rule: `too-much-ink`, index: lastInk })
    }

    return out
}

/** Reads a rendered page's bands from the `data-band` attributes the marketing components set. */
export const bandsOf = (root: Pick<ParentNode, 'querySelectorAll'>): PageBand[] =>
    Array.from(root.querySelectorAll<HTMLElement>(`[data-band]`))
        .map(el => el.dataset.band)
        .filter((b): b is PageBand => b === `hero` || b === `cream` || b === `sand` || b === `ink` || b === `cta`)
