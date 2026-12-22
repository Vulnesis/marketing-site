// Scroll depth for marketing pages: fires scroll_depth_25, _50, _75 and _100
// (the names in AGENTS.md) once each per mount. SeoPageLayout turns it on for
// every /features/* page, so a feature page needs no scroll code of its own.

import { onBeforeUnmount, onMounted } from 'vue'
import { useGA4 } from '@shared/ga4-client'

export const SCROLL_DEPTH_MARKS = [25, 50, 75, 100] as const

/** The marks a scroll position has reached, given how far the page can scroll. */
export function reachedMarks(scrollTop: number, scrollable: number): number[] {
    if (scrollable <= 0) return []
    const pct = (scrollTop / scrollable) * 100

    return SCROLL_DEPTH_MARKS.filter(m => pct >= m)
}

/** Track scroll depth while the calling component is mounted. `enabled` false is a no-op. */
export function useScrollDepth(enabled: boolean | (() => boolean) = true): void {
    const ga4 = useGA4()
    const fired = new Set<number>()
    const on = (): boolean => typeof enabled === 'function' ? enabled() : enabled

    const onScroll = (): void => {
        const root = document.documentElement

        for (const mark of reachedMarks(root.scrollTop, root.scrollHeight - root.clientHeight)) {
            if (fired.has(mark)) continue
            fired.add(mark)
            ga4.trackEvent(`scroll_depth_${mark}`, { page_location: window.location.href, page_title: document.title })
        }
    }

    let listening = false

    onMounted(() => {
        if (!on()) return
        listening = true
        window.addEventListener('scroll', onScroll, { passive: true })
    })

    onBeforeUnmount(() => {
        if (listening) window.removeEventListener('scroll', onScroll)
    })
}
