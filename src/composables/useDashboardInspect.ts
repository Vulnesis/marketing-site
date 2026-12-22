// The dashboard's in-place detail panel: which widget it is showing, shared
// between the page (which draws the panel) and every widget frame (which
// offers "Show detail"). Provided by resolve/dashboard.vue; a frame rendered
// anywhere else injects null and simply offers no button.
import { inject, provide, ref, type InjectionKey, type Ref } from 'vue'
import { WIDGETS } from '@/dashboard/registry'
import type { WidgetDef } from '@/dashboard/types'

export interface DashboardInspect {
    current: Ref<WidgetDef | null>
    openById: (id: string) => void
    close: () => void
}

const KEY: InjectionKey<DashboardInspect> = Symbol('dashboard-inspect')

export const provideDashboardInspect = (): DashboardInspect => {
    const current = ref<WidgetDef | null>(null)

    const api: DashboardInspect = {
        current,
        openById: (id: string): void => {
            const def = WIDGETS.find(w => w.id === id) ?? null

            // A second press on the open widget closes the panel.
            current.value = current.value?.id === id ? null : def
        },
        close: (): void => { current.value = null },
    }

    provide(KEY, api)

    return api
}

export const useDashboardInspect = (): DashboardInspect | null => inject(KEY, null)
