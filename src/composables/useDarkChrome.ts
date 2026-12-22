// A surface that is always ink (the site header and footer, the marketing hero, an
// ink band, the closing CTA) renders its Vuetify controls in the dark theme.
//
// Marketing routes run the light theme (src/shared/app-theme.ts), where `primary`
// is the darker gold used as text on a light ground. VBtn, VList and VOverlay each read
// the theme from injection and stamp their own `v-theme--*` class, so a button on
// the ink header painted that brown with white text over the surface's own gold.
// Providing the dark theme here gives every control inside, teleported menus
// included, canary gold with ink text, as the design system's ink grounds use.
//
// Put the returned class on the surface's root element too, so plain markup inside
// that reads `--v-theme-*` resolves the dark values. Without a Vuetify app (a unit
// test that mounts the component bare) it provides nothing and returns undefined.
import { provideTheme, ThemeSymbol } from 'vuetify/lib/composables/theme.mjs'
import { computed, inject, type ComputedRef } from 'vue'

export const useDarkChrome = (when: () => boolean = () => true): ComputedRef<string | undefined> => {
    if (!inject(ThemeSymbol, null)) return computed(() => undefined)

    const theme = provideTheme({
        get theme() {
            return when() ? `dark` : undefined
        },
    })

    return computed(() => (when() ? theme.themeClasses.value : undefined))
}
