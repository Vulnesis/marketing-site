import { describe, expect, it } from 'vitest'
import { sastTools } from '../components/sast-tools/tools'
import { platforms } from '../components/ci-cd-tutorials/platforms'
import { stixTools } from '../components/stix-integrations/stix-tools'
import { COVERED_ECOSYSTEMS, ecosystemGroups, isFeaturedEcosystem } from './covered-ecosystems'
import { CICD_LINKS, CONNECTOR_CARDS, DOCUMENTED_TOOL_COUNT, INTEGRATION_STATS, scannerBars } from './integrations-page'
import { TOOL_CATEGORIES } from './tool-categories'

describe('integrations page data', () => {
    it('counts every tool that has a /tools page', () => {
        expect(DOCUMENTED_TOOL_COUNT).toBe(sastTools.length)
        expect(INTEGRATION_STATS[0].n).toBe(sastTools.length)
    })

    it('draws one bar per tool category, largest first, sized against the largest', () => {
        const bars = scannerBars()

        expect(bars).toHaveLength(TOOL_CATEGORIES.length)
        for (let i = 1; i < bars.length; i++) expect(bars[i - 1].count).toBeGreaterThanOrEqual(bars[i].count)
        expect(bars[0].pct).toBe(100)
        for (const b of bars) expect(b.count).toBe(TOOL_CATEGORIES.find(c => c.id === b.id)?.tools.length)
    })

    it('links every CI/CD tutorial page', () => {
        expect(CICD_LINKS.map(l => l.to)).toEqual(platforms.map(p => `/integrations/${p.routeSlug}`))
    })

    it('links every STIX guide from the SOC card', () => {
        const soc = CONNECTOR_CARDS.find(c => c.title === 'SOC and network edge')

        expect(soc?.chips.map(c => c.to)).toEqual(stixTools.map(t => `/integrations/stix/${t.slug}`))
    })
})

describe('covered ecosystems', () => {
    it('groups every chip under a labelled row', () => {
        const grouped = ecosystemGroups().flatMap(g => g.items)

        expect(grouped).toHaveLength(COVERED_ECOSYSTEMS.length)
        for (const e of COVERED_ECOSYSTEMS) expect(e.icon).toMatch(/^[a-z-]+:[a-z0-9-]+$/)
    })

    it('leaves out a category when asked', () => {
        expect(ecosystemGroups(['CI/CD']).some(g => g.category === 'CI/CD')).toBe(false)
    })

    it('features the six named tools', () => {
        expect(COVERED_ECOSYSTEMS.filter(e => e.category === 'Security' && isFeaturedEcosystem(e)).map(e => e.name))
            .toEqual(['GitHub CodeQL', 'Snyk', 'SonarQube', 'Blackduck', 'OpenText Fortify', 'Wiz'])
    })
})
