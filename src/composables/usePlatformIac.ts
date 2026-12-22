// usePlatformIac: what one console page shows and does about Platform IaC.
//
// `view` is the indicator state for the page's kinds (hidden, unlit, advisory,
// enforced; src/shared/platform-iac-pages.ts), `lock` is what makes the page read
// only. AppShell calls this for the route and provides the lock, so a page and the
// components under it read it with useIacLock without prop drilling.
import type { ComputedRef, InjectionKey, MaybeRefOrGetter } from 'vue'
import { computed, getCurrentInstance, inject, onMounted, provide, toValue, watch } from 'vue'
import type { IacView } from '@/shared/platform-iac-pages'
import { iacKindsFor, iacViewFor } from '@/shared/platform-iac-pages'
import { usePlatformIacStore } from '@/stores/platform-iac'
import { useVdbAuthStore } from '@/stores/vdb-auth'

export interface IacLock {

    /** The page is read only: one of its kinds is managed and Drift protection is on. */
    locked: ComputedRef<boolean>

    /**
     * Whether writes to one kind are refused. With no kind it is the page's lock.
     * A page with several kinds (messaging) uses it so a managed route does not
     * lock the connections.
     */
    lockedFor: (kind?: string) => boolean
}

export const IAC_LOCK: InjectionKey<IacLock> = Symbol(`iac-lock`)

const lockFor = (store: ReturnType<typeof usePlatformIacStore>, kinds: ComputedRef<string[]>): { view: ComputedRef<IacView>; lock: IacLock } => {
    const view = computed<IacView>(() => iacViewFor(kinds.value, store.managed, store.enabled))
    const locked = computed<boolean>(() => view.value.locked)

    const lockedFor = (kind?: string): boolean => {
        if (!kind) return locked.value

        return store.enabled && kinds.value.includes(kind) && store.managed.some(m => m.kind === kind && m.count !== 0)
    }

    return { view, lock: { locked, lockedFor } }
}

export const usePlatformIac = (pattern: MaybeRefOrGetter<string | undefined>): { view: ComputedRef<IacView>; lock: IacLock } => {
    const store = usePlatformIacStore()
    const auth = useVdbAuthStore()

    const kinds = computed<string[]>(() => iacKindsFor(toValue(pattern)))
    const { view, lock } = lockFor(store, kinds)

    // Only an IaC capable page reads the state, so every other page sends no request.
    const read = (): void => {
        if (kinds.value.length && auth.isAuthenticated) void store.load()
    }

    onMounted(read)
    watch([kinds, () => auth.isAuthenticated], read)

    return { view, lock }
}

/** Gives the components under a page its lock. AppShell calls it once. */
export const provideIacLock = (lock: IacLock): void => { provide(IAC_LOCK, lock) }

const OPEN: IacLock = { locked: computed(() => false), lockedFor: () => false }

/**
 * The lock for the current page, from the same drift-protection state AppShell
 * reads. A component under AppShell takes the lock AppShell provides; a page's
 * own script runs above the shell (the page renders it), where nothing is
 * provided, so it reads the store for the current route instead. Outside a
 * router or a pinia (a bare component in a test) nothing is locked.
 */
export const useIacLock = (): IacLock => {
    const provided = inject(IAC_LOCK, null)

    if (provided) return provided

    try {
        const store = usePlatformIacStore()
        const route = getCurrentInstance()?.appContext.config.globalProperties.$route as { matched?: Array<{ path: string }> } | undefined
        const kinds = computed<string[]>(() => iacKindsFor(route?.matched?.[0]?.path))

        return lockFor(store, kinds).lock
    } catch {
        return OPEN
    }
}
