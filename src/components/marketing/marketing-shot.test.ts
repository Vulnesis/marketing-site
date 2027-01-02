// A marketing page shows the capture that matches its theme, and a page that pins
// a theme shows that one whatever the viewer picked. A broken name would 404 an
// image on a public page without any error in the app, so the file name is the
// thing worth asserting.
import { describe, expect, it } from 'vitest'
import { createTestApp, mountReal } from '@/test/vuetify'
import MarketingShot from './marketing-shot.vue'
import MarketingShowcase from './marketing-showcase.vue'

const BASE = 'https://vulnes.is/marketing/images'
const alt = 'The EU AI Act report with its first obligation open in the inspector'

describe('MarketingShot', () => {
    it('shows the light capture on the light theme', async () => {
        const app = await createTestApp()
        const w = mountReal(MarketingShot, { app, props: { name: 'eu-ai-act-inspector', alt } })

        expect(w.find('img').attributes('src')).toBe(`${BASE}/eu-ai-act-inspector-light.webp`)
        expect(w.find('img').attributes('alt')).toBe(alt)
        w.unmount()
    })

    it('gives phones a capture of their own only where there is one', async () => {
        const app = await createTestApp()
        const w = mountReal(MarketingShot, { app, props: { name: 'key', alt, switchable: true, phone: [772, 2394] } })

        expect(w.find('source').attributes('srcset')).toBe(`${BASE}/key-phone-light.webp`)
        await w.findAll('button')[1]!.trigger('click')
        expect(w.find('source').attributes('srcset')).toBe(`${BASE}/key-phone-dark.webp`)
        w.unmount()

        const plain = mountReal(MarketingShot, { app, props: { name: 'key', alt } })

        expect(plain.find('source').exists()).toBe(false)
        plain.unmount()
    })

    it('shows the dark capture on the dark theme', async () => {
        const app = await createTestApp()

        app.vuetify.theme.global.name.value = 'dark'

        const w = mountReal(MarketingShot, { app, props: { name: 'eu-ai-act-inspector', alt } })

        expect(w.find('img').attributes('src')).toBe(`${BASE}/eu-ai-act-inspector-dark.webp`)
        w.unmount()
    })

    it('keeps a pinned theme whatever the page theme is', async () => {
        const app = await createTestApp()

        app.vuetify.theme.global.name.value = 'dark'

        const w = mountReal(MarketingShot, { app, props: { name: 'jail-spot-v2', alt, theme: 'light' } })

        expect(w.find('img').attributes('src')).toBe(`${BASE}/jail-spot-v2-light.webp`)
        w.unmount()
    })

    it('lets a visitor switch to the other capture, whatever the page theme is', async () => {
        const app = await createTestApp()
        const w = mountReal(MarketingShot, { app, props: { name: 'sca', alt, switchable: true } })

        expect(w.find('img').attributes('src')).toBe(`${BASE}/sca-light.webp`)

        const [light, dark] = w.findAll('.ms__opt')

        expect(light.attributes('aria-pressed')).toBe('true')
        expect(dark.attributes('aria-pressed')).toBe('false')

        await dark.trigger('click')

        expect(w.find('img').attributes('src')).toBe(`${BASE}/sca-dark.webp`)
        expect(w.findAll('.ms__opt')[1].attributes('aria-pressed')).toBe('true')
        w.unmount()
    })

    it('offers no switch unless asked, and none on a pinned theme in a showcase', async () => {
        const app = await createTestApp()
        const plain = mountReal(MarketingShot, { app, props: { name: 'sca', alt } })

        expect(plain.find('.ms__switch').exists()).toBe(false)
        plain.unmount()

        const shots = [{ name: 'a', alt: 'First' }, { name: 'b', alt: 'Second', theme: 'dark' as const }]
        const showcase = mountReal(MarketingShowcase, { app, props: { shots } })

        expect(showcase.findAll('.ms__switch')).toHaveLength(1)
        showcase.unmount()
    })

    it('draws a window bar only for a device frame, and sizes the image so the page does not shift', async () => {
        const app = await createTestApp()
        const windowed = mountReal(MarketingShot, { app, props: { name: 'sca', alt, width: 2400, height: 1688 } })

        expect(windowed.find('.ms__bar').exists()).toBe(true)
        expect(windowed.find('img').attributes('width')).toBe('2400')
        expect(windowed.find('img').attributes('height')).toBe('1688')
        expect(windowed.find('img').attributes('loading')).toBe('lazy')
        windowed.unmount()

        const bare = mountReal(MarketingShot, { app, props: { name: 'sca', alt, frame: 'bare', eager: true } })

        expect(bare.find('.ms__bar').exists()).toBe(false)
        expect(bare.find('img').attributes('loading')).toBe('eager')
        bare.unmount()
    })
})

describe('MarketingShowcase', () => {
    it('renders one frame per shot and only writes a heading when it is given one', async () => {
        const app = await createTestApp()
        const shots = [{ name: 'a', alt: 'First' }, { name: 'b', alt: 'Second' }]
        const bare = mountReal(MarketingShowcase, { app, props: { shots } })

        expect(bare.findAll('img')).toHaveLength(2)
        expect(bare.find('h2').exists()).toBe(false)
        bare.unmount()

        const headed = mountReal(MarketingShowcase, { app, props: { shots, headline: 'In the Resolve Platform', eyebrow: 'Product' } })

        expect(headed.find('h2').text()).toBe('In the Resolve Platform')
        expect(headed.text()).toContain('Product')
        headed.unmount()
    })
})
