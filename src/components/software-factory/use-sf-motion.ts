// Starts a diagram's motion when it scrolls into view and keeps it off for visitors who
// ask for reduced motion. `live` is true once the figure has been seen (and from the
// start under reduced motion, so a diagram draws its finished state); `animate` is the
// switch for anything that moves.
import { computed, type ComputedRef, type Ref } from 'vue'
import { useInView } from '@/composables/useRevealOnScroll'

export interface SfMotion {
    live: Ref<boolean>
    reduced: Ref<boolean>
    animate: ComputedRef<boolean>
}

export const useSfMotion = (el: Ref<HTMLElement | null>, threshold = 0.2): SfMotion => {
    const { live, reduced } = useInView(el, threshold)
    const animate = computed<boolean>(() => live.value && !reduced.value)

    return { live, reduced, animate }
}
