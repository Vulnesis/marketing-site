// The console's current theme, as a reactive flag, and the agent colour
// variables for a palette under it (components/belai/belai-agent-theme.ts).
// Vuetify's theme is the source when the page has it; without it (a component
// mounted on its own) the application's theme class is read once.
import { agentTheme } from '@/components/belai/belai-agent-theme'
import { isDarkTheme } from '@/components/belai/belai-palettes'
import { computed, ref } from 'vue'
import type { ComputedRef, MaybeRefOrGetter } from 'vue'
import { toValue } from 'vue'
import { useTheme } from 'vuetify'

export function useDarkTheme(): ComputedRef<boolean> {
    try {
        const theme = useTheme()

        return computed(() => !!theme.global.current.value.dark)
    } catch {
        const dark = ref(isDarkTheme())

        return computed(() => dark.value)
    }
}

/** The variables for one palette, kept current with the theme. */
export function useAgentTheme(palette: MaybeRefOrGetter<unknown>): ComputedRef<Record<string, string>> {
    const dark = useDarkTheme()

    return computed(() => agentTheme(toValue(palette), dark.value))
}

/** A function that gives the variables for any palette, for rows made in a v-for. */
export function useAgentThemer(): (palette: unknown) => Record<string, string> {
    const dark = useDarkTheme()

    return palette => agentTheme(palette, dark.value)
}
