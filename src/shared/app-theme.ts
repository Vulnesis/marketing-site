/**
 * Light/dark theme scope for the Resolve app.
 *
 * The viewer's theme choice (set from the switch in AppSidebar.vue) applies to
 * /resolve pages and /vuln/:id (the organization view of a vulnerability, which is
 * a Resolve page that lives at a shareable path). Every other page (home, features, articles, tools,
 * integrations, legal) always renders light. Vuetify's theme is global, so the
 * route decides it in one place:
 *
 *   - src/plugins/vuetify/theme.js   picks the boot theme from the URL
 *   - src/App.vue                    re-applies it on every navigation
 */

export type AppThemeName = 'light' | 'dark'

// The key predates this module: existing viewers already have it set.
export const APP_THEME_KEY = `/member/theme`

export const isAppThemedPath = (path: string): boolean =>
    path === `/resolve` || path.startsWith(`/resolve/`) || path.startsWith(`/vuln/`)

// The choice made this visit, for when storage is blocked: App.vue re-applies the
// stored theme on every change, so without it a blocked store would undo the switch.
let chosenThisVisit: AppThemeName | null = null

export const readStoredAppTheme = (): AppThemeName => {
    try {
        return localStorage.getItem(APP_THEME_KEY) === `dark` ? `dark` : `light`
    }
    catch {
        // Storage blocked (private window, disabled site data).
        return chosenThisVisit ?? `light`
    }
}

export const storeAppTheme = (name: AppThemeName): void => {
    chosenThisVisit = name
    try {
        localStorage.setItem(APP_THEME_KEY, name)
    }
    catch { /* storage blocked: the choice lasts this visit */ }
}

export const themeForPath = (path: string): AppThemeName =>
    isAppThemedPath(path) ? readStoredAppTheme() : `light`
