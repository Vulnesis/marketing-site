import { mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import FirewallQuickstartSection from './FirewallQuickstartSection.vue'
import { packageFirewallQuickstarts } from '@/shared/package-firewall-quickstarts'

const trackInteraction = vi.fn()

vi.mock('@shared/ga4-client', () => ({
    useGA4: () => ({ trackInteraction }),
}))

const mountSection = () => mount(FirewallQuickstartSection, {
    global: {
        stubs: {
            VContainer: { template: '<div><slot /></div>' },
            VIcon: { template: '<i />' },
        },
    },
})

describe('FirewallQuickstartSection', () => {
    beforeEach(() => {
        trackInteraction.mockClear()
    })

    it('renders one tab per quickstart, grouped into free and add-on', () => {
        const wrapper = mountSection()

        expect(wrapper.findAll('.switcher-tab')).toHaveLength(packageFirewallQuickstarts.length)
        expect(wrapper.findAll('.switcher-tier')).toHaveLength(2)

        const tierLabels = wrapper.findAll('.switcher-tier-label').map(l => l.text())

        expect(tierLabels).toEqual(['Free on every plan', 'Package Firewall add-on'])
        expect(wrapper.findAll('.switcher-tier')[0].findAll('.switcher-tab').map(t => t.text())).toEqual(['Arch / AUR'])
    })

    it('defaults to npm and shows its highlighted playbook', () => {
        const wrapper = mountSection()

        expect(wrapper.find('.switcher-tab.active').text()).toBe('npm')
        expect(wrapper.find('.code-block').text()).toContain('vulnesis package-firewall npm')
        expect(wrapper.find('.code-block .token.comment').exists()).toBe(true)
    })

    it('switches the playbook when another ecosystem is selected', async () => {
        const wrapper = mountSection()

        const goTab = wrapper.findAll('.switcher-tab').find(t => t.text() === 'Go')
        await goTab!.trigger('click')

        expect(wrapper.find('.code-block').text()).toContain('vulnesis package-firewall go')
        expect(trackInteraction).toHaveBeenCalledWith('select_firewall_quickstart', 'engagement', 'go')
    })

    it('flags manual-config ecosystems with a chip', async () => {
        const wrapper = mountSection()

        expect(wrapper.find('.manual-chip').exists()).toBe(false)

        const dockerTab = wrapper.findAll('.switcher-tab').find(t => t.text() === 'Docker / OCI')
        await dockerTab!.trigger('click')

        expect(wrapper.find('.manual-chip').text()).toBe('Manual config')
    })

    it('copies the raw snippet to the clipboard', async () => {
        const writeText = vi.fn().mockResolvedValue(undefined)
        vi.spyOn(navigator.clipboard, 'writeText').mockImplementation(writeText)

        const wrapper = mountSection()
        await wrapper.find('.copy-btn').trigger('click')

        const npm = packageFirewallQuickstarts.find(q => q.id === 'npm')

        expect(writeText).toHaveBeenCalledWith(npm!.code)
        expect(trackInteraction).toHaveBeenCalledWith('copy_firewall_quickstart', 'engagement', 'npm')
    })
})
