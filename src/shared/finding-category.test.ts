import { describe, expect, it } from 'vitest'
import { categoryMeta, detectFindingCategory, findingDetailPath, findingHeadline, isWizCategory, visibleTabsForFinding } from './finding-category'

describe('finding category routing', () => {
    it('routes production cloud findings to the Wiz layout', () => {
        const finding = { category: 'cloud', detectionTitle: 'Open security group' }

        expect(detectFindingCategory(finding)).toBe('cloud')
        expect(isWizCategory('cloud')).toBe(true)
        expect(categoryMeta('cloud')).toMatchObject({
            label: 'Cloud / IaC',
            icon: 'mdi-cloud-cog',
            color: 'indigo',
        })
        expect(visibleTabsForFinding(finding)).toEqual([
            'identity',
            'exploitation',
            'defence',
            'remediation',
            'compliance',
            'vex',
            'artifacts',
            'history',
            'raw',
        ])
    })

    it('keeps legacy iac and container on the shared Wiz layout with category-specific tabs', () => {
        expect(isWizCategory('iac')).toBe(true)
        expect(isWizCategory('container')).toBe(true)
        expect(visibleTabsForFinding({ category: 'iac', detectionTitle: 'Public bucket' })).toEqual([
            'identity',
            'attackSurface',
            'exploitation',
            'defence',
            'remediation',
            'compliance',
            'vex',
            'artifacts',
            'history',
            'raw',
        ])
        expect(visibleTabsForFinding({ category: 'container', detectionTitle: 'CVE-2025-0001' })).toEqual([
            'identity',
            'investigation',
            'remediation',
            'scoring',
            'exploitation',
            'defence',
            'vex',
            'artifacts',
            'history',
            'raw',
        ])
    })

    // exploitation and defence are on EVERY category, including the ones that
    // used to omit them. A SAST or secrets finding filed against a real CVE had
    // nowhere to say that a public exploit existed for it, or that a deployable
    // defence did. Both tabs render an empty state when there is nothing to
    // show, and an empty state is the honest answer; an absent tab reads as
    // "we did not look".
    it('shows exploitation and defence on every category', () => {
        for (const category of ['SCA', 'SAST', 'SECRETS', 'cloud', 'iac', 'container', 'license', 'unknown']) {
            const tabs = visibleTabsForFinding({ category, sarifId: 'sarif-x' })

            expect(tabs, `${category} should offer the exploitation tab`).toContain('exploitation')
            expect(tabs, `${category} should offer the defence tab`).toContain('defence')
        }
    })

    it('keeps reachability SCA-only and adds suppressions for code findings', () => {
        expect(visibleTabsForFinding({ category: 'SCA' })).toContain('reachability')
        expect(visibleTabsForFinding({ category: 'SCA' })).toContain('remediation')
        expect(visibleTabsForFinding({ category: 'SAST', sarifId: 'sarif-1' })).toEqual([
            'identity',
            'attackSurface',
            'exploitation',
            'defence',
            'suppressions',
            'vex',
            'artifacts',
            'history',
            'raw',
        ])
        expect(visibleTabsForFinding({ category: 'SECRETS', sarifId: 'sarif-2' })).toEqual([
            'identity',
            'attackSurface',
            'exploitation',
            'defence',
            'suppressions',
            'vex',
            'artifacts',
            'history',
            'raw',
        ])
    })
})

describe('findingDetailPath', () => {
    it('sends each category to its own detail page, not the SCA one', () => {
        expect(findingDetailPath({ category: 'sca', uuid: 'u1' })).toBe('/resolve/sca/finding/u1')
        expect(findingDetailPath({ category: 'sast', uuid: 'u2' })).toBe('/resolve/sast/finding/u2')
        expect(findingDetailPath({ category: 'secrets', uuid: 'u3' })).toBe('/resolve/secrets/finding/u3')
        expect(findingDetailPath({ category: 'iac', uuid: 'u4' })).toBe('/resolve/iac/finding/u4')
        expect(findingDetailPath({ category: 'license', uuid: 'u5' })).toBe('/resolve/licenses/finding/u5')
    })

    it('routes container findings to the containers page rather than scanner-results', () => {
        expect(findingDetailPath({ category: 'OCI', uuid: 'c1' })).toBe('/resolve/containers/finding/c1')
        expect(findingDetailPath({ category: 'containers', uuid: 'c2' })).toBe('/resolve/containers/finding/c2')
    })

    it('sends cloud findings to their own detail page', () => {
        // Cloud findings carry evidence no other category has: the CRIT criteria
        // that were evaluated, what the sweep observed on the resource, and how
        // much of the account that sweep actually reached. The generic
        // scanner-results page shows none of it.
        expect(findingDetailPath({ category: 'cloud', uuid: 'x1' })).toBe('/resolve/cloud/finding/x1')
    })

    it('leaves unclassified findings on the generic scanner-results detail', () => {
        expect(findingDetailPath({ uuid: 'x2' })).toBe('/resolve/scanner-results/finding/x2')
    })

    it('keeps malware findings on their category page, the Malware tab links out instead', () => {
        // A malicious npm package is category 'sca'; it still owns org triage,
        // VEX and scoring that only the finding detail page renders.
        expect(findingDetailPath({ category: 'sca', malicious: true, uuid: 'm1' }))
            .toBe('/resolve/sca/finding/m1')
    })

    it('adds a Malware tab second for any malicious finding', () => {
        const tabs = visibleTabsForFinding({ category: 'sca', malicious: true })

        expect(tabs[0]).toBe('identity')
        expect(tabs[1]).toBe('malware')
        // Non-malicious findings must not grow the tab.
        expect(visibleTabsForFinding({ category: 'sca' })).not.toContain('malware')
        // Applies across categories, not just SCA.
        expect(visibleTabsForFinding({ category: 'sast', sarifId: 's1', malicious: true })).toContain('malware')
    })

    it('gives SCA, SAST, secrets and IaC findings an Attack Surface tab right after identity/malware', () => {
        expect(visibleTabsForFinding({ category: 'sca' })[1]).toBe('attackSurface')
        // Malware stays second — the most severe fact leads — with attack surface after it.
        expect(visibleTabsForFinding({ category: 'sca', malicious: true }).slice(0, 3))
            .toEqual(['identity', 'malware', 'attackSurface'])
        // The code and IaC categories have it too: where a route or resource a finding sits in is exposed matters for them.
        for (const category of ['sast', 'secrets', 'iac'] as const)
            expect(visibleTabsForFinding({ category, sarifId: 's1', detectionTitle: 'Public bucket' })[1]).toBe('attackSurface')
        // Cloud findings are about a resource already; container findings are not in scope.
        expect(visibleTabsForFinding({ category: 'cloud' })).not.toContain('attackSurface')
        expect(visibleTabsForFinding({ category: 'container' })).not.toContain('attackSurface')
    })

    it('routes EOL findings to the end-of-life product page', () => {
        expect(findingDetailPath({
            category: 'sca',
            uuid: 'e1',
            isEol: true,
            eolProduct: 'nodejs',
            eolCycle: '18',
            repoName: 'acme/api',
        })).toEqual({
            path: '/resolve/eol',
            query: { product: 'nodejs', cycle: '18', repo: 'acme/api' },
        })
    })

    it('falls back to the category page when the server sent no EOL product/cycle', () => {
        expect(findingDetailPath({ category: 'sca', uuid: 'e2', isEol: true }))
            .toBe('/resolve/sca/finding/e2')
    })

    it('sends a uuid-less finding to the list rather than a 404 detail URL', () => {
        // `${base}/finding/` matches no route and would hit the catch-all.
        expect(findingDetailPath({ category: 'sca' })).toBe('/resolve/sca')
        expect(findingDetailPath(null)).toBe('/resolve/scanner-results')
    })

    it('names a finding by its detection sentence, not by an opaque rule id', () => {
        expect(findingHeadline({ findingId: 'VNX-DOCKER-004', detectionTitle: 'Dockerfile ADD with remote URL' }))
            .toBe('Dockerfile ADD with remote URL')

        // SARIF producers with no stable rule id key on a content hash, which
        // is the case this exists for.
        expect(findingHeadline({ findingId: '7f3c19aa2b48', detectionTitle: 'Hardcoded AWS access key' }))
            .toBe('Hardcoded AWS access key')
    })

    it('keeps the identifier when the title only repeats it, as SCA does', () => {
        expect(findingHeadline({ findingId: 'CVE-2026-0001', detectionTitle: 'CVE-2026-0001' })).toBe('CVE-2026-0001')
        expect(findingHeadline({ findingId: 'CVE-2026-0001', detectionTitle: 'cve-2026-0001' })).toBe('CVE-2026-0001')
        expect(findingHeadline({ findingId: 'CVE-2026-0001' })).toBe('CVE-2026-0001')
        expect(findingHeadline({ findingId: 'CVE-2026-0001', detectionTitle: '   ' })).toBe('CVE-2026-0001')
    })

    it('returns an empty string rather than "undefined" for a missing finding', () => {
        expect(findingHeadline(null)).toBe('')
        expect(findingHeadline({})).toBe('')
    })
})

describe('Triage in a session tab', () => {
    const CATEGORIES = ['sca', 'sast', 'secrets', 'iac', 'cloud', 'container', 'license', 'unknown'] as const

    it('is on every finding that names a repository, in every category, before Artifacts and History', () => {
        for (const category of CATEGORIES) {
            const tabs = visibleTabsForFinding({ category, sarifId: 'sarif-x', repoName: 'Vulnesis/cli' })
            const at = tabs.indexOf('session')

            expect(at, category).toBeGreaterThan(0)
            for (const later of ['artifacts', 'history', 'raw'] as const) {
                if (tabs.includes(later)) expect(tabs.indexOf(later), `${category} ${later}`).toBeGreaterThan(at)
            }
        }
    })

    it('is not there without a repository, or with a name no repository can be read from', () => {
        for (const repoName of [undefined, '', '   ', 'cli']) {
            expect(visibleTabsForFinding({ category: 'sca', repoName }), String(repoName)).not.toContain('session')
        }
    })

    it('reads the repository however the scan spelled it', () => {
        for (const repoName of ['Vulnesis/cli', 'github.com/Vulnesis/cli', 'https://github.com/Vulnesis/cli.git']) {
            expect(visibleTabsForFinding({ category: 'sca', repoName }), repoName).toContain('session')
        }
    })

    it('leaves Malware second and the rest of the order as it was', () => {
        const without = visibleTabsForFinding({ category: 'sca', malicious: true })
        const withRepo = visibleTabsForFinding({ category: 'sca', malicious: true, repoName: 'a/b' })

        expect(withRepo[1]).toBe('malware')
        expect(withRepo.filter(t => t !== 'session')).toEqual(without)
    })
})

describe('surface issues', () => {
    it('open on the element they are about, not on a CVE-shaped finding page', () => {
        expect(findingDetailPath({ category: 'surface', uuid: 'u1', packageName: 'host:old.acme.com' }))
            .toEqual({ path: '/resolve/attack-surface', query: { lens: 'inventory', c: 'host:old.acme.com' } })
        expect(findingDetailPath({ category: 'Surface', uuid: 'u1' })).toBe('/resolve/attack-surface')
        // Other categories are unaffected.
        expect(findingDetailPath({ category: 'sast', uuid: 'u2' })).toBe('/resolve/sast/finding/u2')
    })
})
