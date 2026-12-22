import { describe, expect, it } from 'vitest'
import { activeConsoleNavGroup, consoleNavGroups, isConsoleNavItemActive } from './console-nav'

describe('activeConsoleNavGroup', () => {
    it('finds the group owning a listed page', () => {
        expect(activeConsoleNavGroup('/resolve/factory-board')?.key).toBe('factory')
        expect(activeConsoleNavGroup('/resolve/factory-workforce')?.key).toBe('factory')
        expect(activeConsoleNavGroup('/resolve/dashboard')?.key).toBe('overview')
    })

    it('finds the Configuration group for the Library and the Keleustes Sandboxes page', () => {
        expect(activeConsoleNavGroup('/resolve/belai-library')?.key).toBe('config')
        expect(activeConsoleNavGroup('/resolve/belai-hosts')?.key).toBe('config')
    })

    it('lights only Library on the Library page, and only Workforce on the Workforce page', () => {
        const lit = (key: string, p: string): string[] =>
            consoleNavGroups.find(g => g.key === key)!.items.filter(i => isConsoleNavItemActive(i, p)).map(i => i.to)

        expect(lit('config', '/resolve/belai-library')).toEqual(['/resolve/belai-library'])
        expect(lit('factory', '/resolve/factory-workforce')).toEqual(['/resolve/factory-workforce'])
    })

    it('keeps the Cockpit lit on the Delivery pages, and only the Cockpit', () => {
        const lit = (p: string): string[] =>
            consoleNavGroups.find(g => g.key === 'factory')!.items.filter(i => isConsoleNavItemActive(i, p)).map(i => i.to)

        for (const path of ['/resolve/factory-delivery-decisions', '/resolve/factory-people', '/resolve/factory-contributors', '/resolve/factory-contributor', '/resolve/factory-outcome']) {
            expect(lit(path), path).toEqual(['/resolve/factory'])
            expect(activeConsoleNavGroup(path)?.key, path).toBe('factory')
        }
    })

    it('does not light Insights Contributors on the factory contributors pages', () => {
        const insights = consoleNavGroups.flatMap(g => g.items).find(i => i.to === '/resolve/contributors')!

        expect(isConsoleNavItemActive(insights, '/resolve/contributors')).toBe(true)
        expect(isConsoleNavItemActive(insights, '/resolve/contributor')).toBe(true)
        expect(isConsoleNavItemActive(insights, '/resolve/factory-contributors')).toBe(false)
        expect(isConsoleNavItemActive(insights, '/resolve/factory-contributor')).toBe(false)
    })

    it('does not light the Cockpit on the other factory pages', () => {
        const factory = consoleNavGroups.find(g => g.key === 'factory')!

        expect(factory.items.filter(i => isConsoleNavItemActive(i, '/resolve/factory-events')).map(i => i.to)).toEqual(['/resolve/factory-events'])
        expect(factory.items.filter(i => isConsoleNavItemActive(i, '/resolve/factory')).map(i => i.to)).toEqual(['/resolve/factory'])
    })

    it('follows an item match, so a detail page keeps its group and item', () => {
        const lit = (p: string): string[] =>
            consoleNavGroups.find(g => g.key === 'factory')!.items.filter(i => isConsoleNavItemActive(i, p)).map(i => i.to)

        expect(activeConsoleNavGroup('/resolve/factory-session')?.key).toBe('factory')
        expect(lit('/resolve/factory-agent')).toEqual(['/resolve/factory-workforce'])
        expect(lit('/resolve/factory-conflicts')).toEqual(['/resolve/factory-board'])
        expect(lit('/resolve/factory-run')).toEqual(['/resolve/factory-runs'])
        expect(lit('/resolve/factory-session')).toEqual(['/resolve/factory-runs'])
        expect(activeConsoleNavGroup('/resolve/dependency')?.key).toBe('inventory')
    })

    it('has no Belai group any more, and no nav item for a retired Belai page', () => {
        const paths = consoleNavGroups.flatMap(g => g.items.map(i => i.to))

        expect(consoleNavGroups.some(g => g.key === 'belai')).toBe(false)
        expect(paths.filter(p => p.startsWith('/resolve/belai-')).sort()).toEqual(['/resolve/belai-hosts', '/resolve/belai-library'])
    })

    it('lists the Software Factory pages in order, with the event stream live', () => {
        const factory = consoleNavGroups.find(g => g.key === 'factory')!

        expect(factory.heading).toBe('Software Factory')
        expect(factory.items.map(i => [i.label, i.to])).toEqual([
            ['Cockpit', '/resolve/factory'],
            ['Event stream', '/resolve/factory-events'],
            ['Board', '/resolve/factory-board'],
            ['Checkpoints', '/resolve/factory-checkpoints'],
            ['Workforce', '/resolve/factory-workforce'],
            ['Workflows', '/resolve/factory-workflows'],
            ['Templates', '/resolve/factory-templates'],
            ['Runs and sessions', '/resolve/factory-runs'],
            ['Repositories', '/resolve/factory-repos'],
            ['Budgets and usage', '/resolve/factory-budgets'],
            ['Trust and provenance', '/resolve/factory-trust'],
            ['Audit ledger', '/resolve/factory-audit'],
            ['Settings', '/resolve/factory-settings'],
            ['Agent memory', '/resolve/factory-memory'],
        ])
        expect(factory.items.filter(i => i.live).map(i => i.to)).toEqual(['/resolve/factory-events'])
    })

    it('uses a unique icon for every item in every group', () => {
        const icons = consoleNavGroups.flatMap(g => g.items.map(i => i.icon))
        const factoryIcons = consoleNavGroups.find(g => g.key === 'factory')!.items.map(i => i.icon)

        expect(factoryIcons.every(Boolean)).toBe(true)
        expect(factoryIcons.filter(icon => icons.filter(x => x === icon).length > 1)).toEqual([])
    })

    it('keeps the Keleustes Sandboxes and Library items in Configuration', () => {
        const config = consoleNavGroups.find(g => g.key === 'config')!
        const moved = config.items.filter(i => i.to === '/resolve/belai-hosts' || i.to === '/resolve/belai-library')

        expect(moved.map(i => [i.label, i.icon])).toEqual([['Keleustes Sandboxes', 'mdi-cube-outline'], ['Library', 'mdi-bookshelf']])
    })

    it('is undefined off the console', () => {
        expect(activeConsoleNavGroup('/resolve/login')).toBeUndefined()
        expect(activeConsoleNavGroup('/pricing')).toBeUndefined()
    })

    it('reports exactly one active item for every listed page', () => {
        for (const g of consoleNavGroups) {
            for (const item of g.items) {
                const active = g.items.filter(i => isConsoleNavItemActive(i, item.to))

                expect(active.map(i => i.to), `${g.key} ${item.to}`).toEqual([item.to])
            }
        }
    })
})

describe('AI administration in the Admin group', () => {
    const admin = consoleNavGroups.find(g => g.key === 'admin')!
    const paths = admin.items.map(i => i.to)

    it('has one AI page, and the pages it absorbed are gone from the menu', () => {
        expect(admin.adminOnly).toBe(true)
        expect(paths).toContain('/resolve/admin-ai')
        for (const gone of ['/resolve/admin-decisions', '/resolve/admin-pix-commander', '/resolve/admin-poc-pipeline']) expect(paths).not.toContain(gone)
    })

    it('keeps the organisation workspace, the GCVE rules and the review queues', () => {
        for (const kept of ['/resolve/admin-org', '/resolve/admin-gcve-rules', '/resolve/admin-review-crit']) expect(paths).toContain(kept)
    })
})
