import { computed, reactive, ref, type Ref } from 'vue'

/**
 * Shows a long list in steps, so a page never builds thousands of rows at once.
 * `pinned` finds one item (the target of a link) that must show even when it
 * sits past the current step; it is added at the end until the list reaches it.
 */
export function useSteppedList<T>(items: Readonly<Ref<readonly T[]>>, step: number, pinned: (item: T) => boolean = () => false) {
    const limit = ref(step)
    const shown = computed<T[]>(() => {
        const first = items.value.slice(0, limit.value)
        const extra = items.value.slice(limit.value).find(pinned)

        return extra === undefined ? first : [...first, extra]
    })
    const left = computed(() => Math.max(0, items.value.length - limit.value))
    const next = computed(() => Math.min(step, left.value))

    return { shown, left, next, more: () => { limit.value += step }, reset: () => { limit.value = step } }
}

/** Cuts short lists inside a card to `max` items until the reader asks for all of them. */
export function useShortLists(max: number) {
    const open = reactive(new Set<string>())

    return {
        cut: <T>(key: string, list: readonly T[]): readonly T[] => open.has(key) ? list : list.slice(0, max),
        hidden: (key: string, list: readonly unknown[]): number => open.has(key) ? 0 : Math.max(0, list.length - max),
        showAll: (key: string) => { open.add(key) },
    }
}
