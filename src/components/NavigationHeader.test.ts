import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, nextTick } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'
import NavigationHeader from './NavigationHeader.vue'
import { consoleNavGroups } from '@/shared/console-nav'

const authState = vi.hoisted(() => ({
    isAuthenticated: false,
    isAdmin: false,
    account: { name: 'tester@vulnes.is', displayName: 'Tester' },
}))

vi.mock('@/stores/vdb-auth', () => ({
    useVdbAuthStore: () => ({
        get isAuthenticated() { return authState.isAuthenticated },
        account: authState.account,
        checkVulnetixAdmin: () => Promise.resolve(authState.isAdmin),
        signOut: () => Promise.resolve(),
    }),
}))

vi.mock('@/shared/ga4-client', () => ({
    useGA4: () => ({ trackInteraction: vi.fn() }),
}))

const Blank = defineComponent({ template: '<div />' })

function makeRouter() {
    return createRouter({
        history: createMemoryHistory(),
        routes: [
            { path: '/', component: Blank },
            { path: '/ai-features', component: Blank },
            { path: '/pricing', component: Blank },
            { path: '/request-a-demo', component: Blank },
            { path: '/:pathMatch(.*)*', component: Blank },
        ],
    })
}

async function mountHeader(path = '/') {
    const router = makeRouter()

    await router.push(path)
    await router.isReady()

    const wrapper = mount(NavigationHeader, {
        global: {
            plugins: [router],
            stubs: {
                VContainer: { template: '<div><slot /></div>' },
                VBtn: { template: '<button v-bind="$attrs"><slot /></button>' },
                VIcon: { template: '<i><slot /></i>' },
                VMenu: { template: '<div><slot name="activator" :props="{}" /><slot /></div>' },
                VList: { template: '<div><slot /></div>' },
                VListItem: { template: '<div><slot /></div>' },
                VListItemTitle: { template: '<span><slot /></span>' },
                VDivider: true,
                UserAvatar: true,
                Teleport: true,
            },
        },
    })

    await flushPromises()

    return { wrapper, router }
}

describe('NavigationHeader full-screen menu', () => {
    beforeEach(() => {
        setActivePinia(createPinia())
        authState.isAuthenticated = false
        authState.isAdmin = false
        document.body.style.overflow = ''
    })

    it('stays closed until the toggle is pressed', async () => {
        const { wrapper } = await mountHeader()

        expect(wrapper.find('#site-mobile-menu').exists()).toBe(false)

        await wrapper.find('.mobile-menu-btn').trigger('click')

        expect(wrapper.find('#site-mobile-menu').exists()).toBe(true)
    })

    it('locks page scroll while open and releases it on close', async () => {
        const { wrapper } = await mountHeader()

        await wrapper.find('.mobile-menu-btn').trigger('click')
        await nextTick()
        expect(document.body.style.overflow).toBe('hidden')

        await wrapper.find('.mobile-menu-overlay__close').trigger('click')
        await nextTick()
        expect(document.body.style.overflow).toBe('')
    })

    it('renders no console section for a signed-out visitor', async () => {
        const { wrapper } = await mountHeader()

        await wrapper.find('.mobile-menu-btn').trigger('click')

        expect(wrapper.findAll('.mobile-menu-group')).toHaveLength(0)
        expect(wrapper.text()).toContain('Get a free API key')
        expect(wrapper.text()).not.toContain('Search Console')
    })

    it('links the free tier from the top bar and the full-screen menu', async () => {
        const { wrapper } = await mountHeader()

        expect(wrapper.findAll('.nav-links .nav-link').map(n => n.text())).toContain('Free tier')

        await wrapper.find('.mobile-menu-btn').trigger('click')

        expect(wrapper.findAll('#site-mobile-menu .mobile-link-title').map(n => n.text())).toContain('Free tier')
    })

    it('keeps only Software Factory, the database, the free tier and the Research Lab as links', async () => {
        const { wrapper } = await mountHeader()

        expect(wrapper.findAll('.nav-links .nav-link').map(n => n.text())).toEqual(['Software Factory', 'Vulnerability database', 'Free tier', 'Research Lab'])
    })

    it('links Software Factory from the top bar and the full-screen menu', async () => {
        const { wrapper } = await mountHeader()

        expect(wrapper.findAll('.nav-links .nav-link')[0].text()).toBe('Software Factory')

        await wrapper.find('.mobile-menu-btn').trigger('click')

        expect(wrapper.findAll('#site-mobile-menu .mobile-link-title').map(n => n.text())).toContain('Software Factory')
    })

    it('puts the Advisory Database GitHub pill beside Try Vulnesis', async () => {
        const { wrapper } = await mountHeader()
        const repo = wrapper.find('.nav-actions .nav-repo')

        expect(repo.text()).toBe('Advisory Database')
        expect(repo.html()).toContain('mdi-github')
        expect(repo.attributes('href')).toBe('https://github.com/Vulnesis/advisory-database')
        expect(repo.attributes('target')).toBe('_blank')
        expect(repo.element.nextElementSibling?.textContent).toContain('Try Vulnesis')
    })

    it('renders every non-admin console group when signed in', async () => {
        authState.isAuthenticated = true
        const { wrapper } = await mountHeader()

        await wrapper.find('.mobile-menu-btn').trigger('click')

        const expected = consoleNavGroups.filter(g => !g.adminOnly)
        const rendered = wrapper.findAll('.mobile-menu-group__title').map(n => n.text())

        expect(rendered).toEqual(expected.map(g => g.heading))
        expect(rendered).not.toContain('Admin')
    })

    it('adds the Admin group only for a Vulnesis admin', async () => {
        authState.isAuthenticated = true
        authState.isAdmin = true
        const { wrapper } = await mountHeader()

        await wrapper.find('.mobile-menu-btn').trigger('click')

        expect(wrapper.findAll('.mobile-menu-group__title').map(n => n.text())).toContain('Admin')
    })

    it('expands the group owning the current route and collapses the rest', async () => {
        authState.isAuthenticated = true
        const { wrapper } = await mountHeader('/resolve/malware')

        await wrapper.find('.mobile-menu-btn').trigger('click')

        const open = wrapper.findAll('.mobile-menu-group')
            .filter(g => g.find('.mobile-menu-group__toggle').attributes('aria-expanded') === 'true')
            .map(g => g.find('.mobile-menu-group__title').text())

        expect(open).toEqual(['Findings'])
    })

    it('exposes every link of an expanded group', async () => {
        authState.isAuthenticated = true
        const { wrapper } = await mountHeader('/resolve/findings')

        await wrapper.find('.mobile-menu-btn').trigger('click')

        const findings = consoleNavGroups.find(g => g.key === 'findings')!
        const group = wrapper.findAll('.mobile-menu-group')
            .find(g => g.find('.mobile-menu-group__title').text() === 'Findings')!

        expect(group.findAll('.mobile-nav-link')).toHaveLength(findings.items.length)
    })

    it('closes on a route change that did not come from a menu click', async () => {
        const { wrapper, router } = await mountHeader()

        await wrapper.find('.mobile-menu-btn').trigger('click')
        expect(wrapper.find('#site-mobile-menu').exists()).toBe(true)

        await router.push('/pricing')
        await nextTick()

        expect(wrapper.find('#site-mobile-menu').exists()).toBe(false)
    })

    it('closes on Escape', async () => {
        const { wrapper } = await mountHeader()

        await wrapper.find('.mobile-menu-btn').trigger('click')
        window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
        await nextTick()

        expect(wrapper.find('#site-mobile-menu').exists()).toBe(false)
    })
})
