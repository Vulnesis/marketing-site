// Lets a widget's DashboardWidget frame know that one of the widget's data
// sources is refreshing, without every widget having to prop-drill it.
//
// DashboardWidgetHost provides one registry per grid cell. useDashboardSource
// registers its own `revalidating` flag from inside the widget's setup, and the
// frame injects the same registry to render the pulse. Both are descendants of
// the host, so this works in the lazy-mounted branch and the skeleton branch
// alike, and a widget with two sources (ActivityHistoryWidget) simply registers
// twice.

import { computed, getCurrentInstance, inject, provide, shallowRef, type ComputedRef, type InjectionKey, type Ref } from 'vue'

interface Member {
    flag: Ref<boolean>
    at: Ref<number | null>
}

export interface RevalidatingRegistry {
    register(flag: Ref<boolean>, at: Ref<number | null>): void
    unregister(flag: Ref<boolean>): void

    /** True while any registered source is refreshing behind stale data. */
    any: ComputedRef<boolean>

    /** Oldest fetched-at across registered sources, for the dot's tooltip. */
    oldestAt: ComputedRef<number | null>
}

const REVALIDATING_KEY: InjectionKey<RevalidatingRegistry> = Symbol('dashboard-revalidating')

export function provideRevalidating(): RevalidatingRegistry {
    // shallowRef + reassignment, so the computeds invalidate on register.
    const members = shallowRef<Member[]>([])

    const registry: RevalidatingRegistry = {
        register(flag, at) {
            members.value = [...members.value, { flag, at }]
        },
        unregister(flag) {
            members.value = members.value.filter(m => m.flag !== flag)
        },
        any: computed(() => members.value.some(m => m.flag.value)),
        oldestAt: computed(() => {
            let oldest: number | null = null
            for (const member of members.value) {
                const at = member.at.value
                if (at !== null && (oldest === null || at < oldest)) oldest = at
            }

            return oldest
        }),
    }

    provide(REVALIDATING_KEY, registry)

    return registry
}

/**
 * Null outside a component, which is how useDashboardSource stays usable from a
 * bare effectScope (its tests) and from pages that render no widget frame.
 */
export function useRevalidatingRegistry(): RevalidatingRegistry | null {
    if (!getCurrentInstance()) return null

    return inject(REVALIDATING_KEY, null)
}
