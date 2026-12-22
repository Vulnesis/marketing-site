// What every Vue island of the site is given: icons, Vuetify, Pinia and the two
// directives the pages use. Runs once per island, at build time and in the browser.
/* eslint-disable import/order */
import "./prerender-dom.server"
import '@/@iconify/icons-bundle.js' // eslint-disable-line import/extensions
import '@styles/_fonts.scss'
import '@core/scss/template/index.scss'
import '@layouts/styles/index.scss'
import '@styles/styles.scss'
import '@core/scss/template/libs/vuetify/index.scss'
import 'vuetify/styles'
import type { App } from 'vue'
import { createPinia } from 'pinia'
import { createVuetify } from 'vuetify'
import { VBtn } from 'vuetify/components/VBtn'
import defaults from '@/plugins/vuetify/defaults'
import { icons } from '@/plugins/vuetify/icons'
import theme from '@/plugins/vuetify/theme'
import TimeAgoDirective from '@/plugins/time-ago-directive'
import ZoomImageDirective from '@/plugins/zoom-image-directive'
import { setupAxiosInterceptor } from '@/plugins/axios-interceptor'
import { setupIconifyOffline } from '@/plugins/iconify-offline'

// Icons come only from the build's bundle, never the Iconify API.
setupIconifyOffline()

if (!import.meta.env.SSR) setupAxiosInterceptor()

export default (app: App) => {
    // One Vuetify and one Pinia per island: a prerender must not share state with the next page.
    app.use(createVuetify({ aliases: { IconBtn: VBtn }, defaults, icons, theme, ssr: true }))
    app.use(createPinia())
    app.use(TimeAgoDirective)
    app.use(ZoomImageDirective)
}
