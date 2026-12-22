/**
 * The source-level rules of the marketing design system (`.repo/marketing-design.md`),
 * as a pure function over a file's text so the guard test and any future lint share
 * one definition.
 */

export type DesignRule =
    | 'hex-colour'
    | 'theme-forcing'
    | 'local-font-stack'
    | 'font-literal'
    | 'old-column'
    | 'vuetify-theme-colour'

export interface DesignFinding {
    rule: DesignRule
    line: number
    text: string
}

// A hex colour, not an anchor: `#hero` or `href="#faq"` must not match.
const HEX = /(?<![\w&/-])#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{3,4})(?![\w-])/

// Lines that point at an element id rather than a colour.
const ANCHOR = /(?:href|to|:to|:href)\s*=\s*["'`][^"'`]*#|hash|querySelector|getElementById|location/

// Third-party marks (a scanner's logo colour, GitHub, npm) keep their own colours.
const BRAND_EXCEPTION = /External brand colou?r/i

const THEME_FORCING = /global\.name\.value\s*=\s*['"`]light['"`]/

// A page names a stack only through the shared partial (`mk.$display`) or the tokens;
// an alias of those (`$serif: mk.$display`) is fine, a written-out family is not.
const LOCAL_STACK = /^\s*\$(?:serif|display|sans|mono|font[\w-]*)\s*:[^;]*(?:['"]|\b(?:Georgia|Geist|Inter|system-ui|monospace|sans-serif|serif)\b)/

const FONT_LITERAL = /font-family\s*:[^;]*(?:['"]|(?<![$.\w-])(?:system-ui|sans-serif|serif|monospace|Georgia|Inter)\b)/

const OLD_COLUMN = /max-width\s*:\s*1200px/

const VUETIFY_THEME = /--v-theme-/

export const designFindings = (source: string): DesignFinding[] => {
    const out: DesignFinding[] = []
    const lines = source.split(`\n`)

    lines.forEach((text, i) => {
        const line = i + 1
        const excepted = BRAND_EXCEPTION.test(text) || (i > 0 && BRAND_EXCEPTION.test(lines[i - 1]))

        if (HEX.test(text) && !ANCHOR.test(text) && !excepted) out.push({ rule: `hex-colour`, line, text })
        if (THEME_FORCING.test(text)) out.push({ rule: `theme-forcing`, line, text })
        if (LOCAL_STACK.test(text)) out.push({ rule: `local-font-stack`, line, text })
        if (FONT_LITERAL.test(text)) out.push({ rule: `font-literal`, line, text })
        if (OLD_COLUMN.test(text)) out.push({ rule: `old-column`, line, text })
        if (VUETIFY_THEME.test(text)) out.push({ rule: `vuetify-theme-colour`, line, text })
    })

    return out
}
