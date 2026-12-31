import { describe, expect, it } from 'vitest'
import { SCA_COMPARISON_CHECKED, SCA_PRODUCTS } from './sca-comparison'

const HOSTS: Record<string, string[]> = {
    snyk: ['snyk.io', 'docs.snyk.io', 'github.com/snyk'],
    sonatype: ['www.sonatype.com', 'help.sonatype.com'],
    mend: ['www.mend.io'],
    'black-duck': ['www.blackduck.com', 'github.com/blackducksoftware'],
    'endor-labs': ['www.endorlabs.com', 'docs.endorlabs.com'],
    socket: ['socket.dev', 'docs.socket.dev', 'github.com/SocketDev'],
}

describe('the SCA comparison', () => {
    it('has a source on the vendor\'s own pages for every fact', () => {
        for (const p of SCA_PRODUCTS) {
            for (const f of p.facts) {
                expect(f.sources.length, `${p.name}: ${f.text}`).toBeGreaterThan(0)
                for (const s of f.sources) {
                    expect(HOSTS[p.id].some(h => s.url.startsWith(`https://${h}`)), `${p.name}: ${s.url}`).toBe(true)
                }
            }
        }
    })

    it('says for every product when it fits better, and when we do', () => {
        for (const p of SCA_PRODUCTS) {
            expect(p.chooseThem, p.name).toMatch(/\.$/)
            expect(p.chooseUs, p.name).toMatch(/\.$/)
        }
    })

    it('has a real date for the last check', () => {
        expect(new Date(`${SCA_COMPARISON_CHECKED}T00:00:00Z`).toISOString().slice(0, 10)).toBe(SCA_COMPARISON_CHECKED)
    })
})
