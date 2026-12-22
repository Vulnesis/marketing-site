import { describe, expect, it } from 'vitest'
import { designFindings } from './marketing-design-rules'

const rules = (src: string): string[] => designFindings(src).map(f => f.rule)

describe('designFindings', () => {
    it('flags hex colours in styles and scripts', () => {
        expect(rules(`.a { color: #0B111A; }`)).toEqual(['hex-colour'])
        expect(rules(`const c = '#7c4dff'`)).toEqual(['hex-colour'])
        expect(rules(`<path fill="#fff" />`)).toEqual(['hex-colour'])
    })

    it('does not mistake anchors for colours', () => {
        expect(rules(`<a href="#faq">FAQ</a>`)).toEqual([])
        expect(rules(`<RouterLink :to="{ hash: '#cta' }">`)).toEqual([])
        expect(rules(`<section id="hero">`)).toEqual([])
        expect(rules(`router.push('/features/sca#ecosystem')`)).toEqual([])
    })

    it('keeps external brand colours that say so', () => {
        expect(rules(`color: #CB3837; // External brand color - do not change`)).toEqual([])
        expect(rules(`<!-- External brand color - do not change -->\n<path fill="#5865F2" />`)).toEqual([])
    })

    it('flags forcing the theme to light', () => {
        expect(rules(`if (global.current.value.dark) global.name.value = 'light'`)).toEqual(['theme-forcing'])
    })

    it('flags local font stacks and literal families', () => {
        expect(rules(`$serif: 'Geist', sans-serif;`)).toContain('local-font-stack')
        expect(rules(`font-family: 'Inter', sans-serif;`)).toEqual(['font-literal'])
        expect(rules(`font-family: 'JetBrains Mono', monospace;`)).toEqual(['font-literal'])
        expect(rules(`font-family: var(--font-mono);`)).toEqual([])
        expect(rules(`font-family: mk.$display;`)).toEqual([])
        expect(rules(`font-family: fr.$serif;`)).toEqual([])
        expect(rules(`$serif: mk.$display;`)).toEqual([])
        expect(rules(`$sans: var(--font-sans);`)).toEqual([])
    })

    it('flags the old 1200px column and Vuetify theme colours', () => {
        expect(rules(`.w { max-width: 1200px; }`)).toEqual(['old-column'])
        expect(rules(`color: rgb(var(--v-theme-primary));`)).toEqual(['vuetify-theme-colour'])
    })

    it('reports the line number', () => {
        expect(designFindings(`a\nb\ncolor: #fff;`)[0].line).toBe(3)
    })
})
