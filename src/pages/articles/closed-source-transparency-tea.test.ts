// The closed source transparency article renders with the licences, repositories
// and limits its crawler copy states, and every TEA link points at a product.
import { mount } from '@vue/test-utils'
import { ref } from 'vue'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const track = vi.hoisted(() => ({ interaction: vi.fn() }))

vi.mock('@shared/ga4-client', () => ({
    useGA4: () => ({
        trackPageView: vi.fn(),
        trackEvent: vi.fn(),
        trackInteraction: track.interaction,
    }),
}))

vi.mock('vuetify', () => ({
    useTheme: () => ({ global: { name: ref('light'), current: ref({ dark: false }) } }),
}))


const stubs = {
    NavigationHeader: { template: '<nav />' },
    SiteFooter: { template: '<footer />' },
    RouterLink: { props: ['to'], template: '<a :href="to"><slot /></a>' },
}

const mountPage = async () => {
    const Page = (await import('./closed-source-transparency-tea.vue')).default

    return mount(Page, { global: { stubs } })
}

beforeEach(() => {
    vi.clearAllMocks()
})

describe(`closed source transparency article`, () => {
    it(`has one h1 and no em dash`, async () => {
        const wrapper = await mountPage()

        expect(wrapper.findAll(`h1`)).toHaveLength(1)
        expect(wrapper.text()).not.toMatch(/[–—]/)
    })

    it(`names both repositories with their licences`, async () => {
        const wrapper = await mountPage()
        const hrefs = wrapper.findAll(`a`).map(a => a.attributes(`href`))

        expect(hrefs).toContain(`https://github.com/Vulnesis/cli`)
        expect(hrefs).toContain(`https://github.com/Vulnesis/belai`)
        expect(wrapper.text()).toContain(`AGPL-3.0`)
        expect(wrapper.text()).toContain(`Apache-2.0`)
    })

    it(`opens the TEA record of all three products`, async () => {
        const wrapper = await mountPage()
        const hrefs = wrapper.findAll(`a`).map(a => a.attributes(`href`))

        expect(hrefs).toContain(`https://www.vulnes.is/resolve/tea/product/54e8820d-0803-5a4f-858d-88a279486564`)
        expect(hrefs).toContain(`https://www.vulnes.is/resolve/tea/product/6551da21-1ca4-5930-8cfc-b3110b1588c4`)
        expect(hrefs).toContain(`https://www.vulnes.is/resolve/tea/product/822f8618-0001-52ac-8a78-03b1203b7d07`)
        expect(hrefs).toContain(`/tea/v1/product/822f8618-0001-52ac-8a78-03b1203b7d07/releases`)
    })

    it(`states where the claims stop`, async () => {
        const text = (await mountPage()).text()

        expect(text).toContain(`Build Level 2, not Level 3`)
        expect(text).toContain(`The source is still closed`)
        expect(text).toContain(`No Rekor entry for Keleustes Sandbox`)
    })

    it(`shows the verify command with the pinned signing identity`, async () => {
        const text = (await mountPage()).text()

        expect(text).toContain(`cosign verify-blob-attestation`)
        expect(text).toContain(`slsa-provenance\\.yml@`)
    })

    it(`tracks a repository click`, async () => {
        const wrapper = await mountPage()

        await wrapper.find(`a[href="https://github.com/Vulnesis/cli"]`).trigger(`click`)

        expect(track.interaction).toHaveBeenCalledWith(`repo_clicked`, `navigation`, `article_tea_transparency`)
    })
})
