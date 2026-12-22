// An ink surface gives its Vuetify controls the dark theme, so a button on the
// header or an ink band is canary gold with ink text, never the light theme's
// #8A5300 (gold as text) with white text.
import { mount } from '@vue/test-utils'
import { defineComponent, h } from 'vue'
import { describe, expect, it } from 'vitest'
import { createVuetify } from 'vuetify'
// eslint-disable-next-line no-restricted-imports
import { VBtn } from 'vuetify/components'
import { useDarkChrome } from './useDarkChrome'

const Surface = defineComponent({
    props: { dark: { type: Boolean, default: true } },
    setup: props => {
        const chrome = useDarkChrome(() => props.dark)

        return () => h(`nav`, { class: chrome.value }, [h(VBtn, { color: `primary` }, () => `Try Vulnesis`)])
    },
})

const lightApp = () => createVuetify({ components: { VBtn }, theme: { defaultTheme: `light` } })

describe('useDarkChrome', () => {
    it('renders a control on an ink surface in the dark theme', () => {
        const w = mount(Surface, { global: { plugins: [lightApp()] } })

        expect(w.classes()).toContain(`v-theme--dark`)
        expect(w.find(`.v-btn`).classes()).toContain(`v-theme--dark`)
        expect(w.find(`.v-btn`).classes()).not.toContain(`v-theme--light`)
    })

    it('leaves the page theme alone when the surface is not ink', () => {
        const w = mount(Surface, { props: { dark: false }, global: { plugins: [lightApp()] } })

        expect(w.classes()).not.toContain(`v-theme--dark`)
        expect(w.find(`.v-btn`).classes()).toContain(`v-theme--light`)
    })

    it('provides nothing without a Vuetify app', () => {
        const Bare = defineComponent({
            setup: () => {
                const chrome = useDarkChrome()

                return () => h(`nav`, { class: chrome.value }, `x`)
            },
        })

        expect(mount(Bare).classes()).toEqual([])
    })
})
