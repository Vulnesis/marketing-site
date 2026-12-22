import { onBeforeUnmount, onMounted, ref, type Ref } from 'vue'

/**
 * Reveal-on-scroll, and the reduced-motion answer, in one place.
 *
 * The `observeReveal()` body below was copy-pasted into 28 page components,
 * each with its own IntersectionObserver and none of them disconnecting it.
 * That duplication hid a live accessibility bug: `.reveal-on-scroll` starts at
 * `opacity: 0`, and only the shared `_scanner-feature.scss` carries the
 * reduced-motion guard, so on a page that defines its own rule anything which
 * stops JavaScript leaves the section permanently invisible. It is also why
 * scroll-revealed sections come out faint in headless captures.
 *
 * Both entry points here fail open: when the API is missing, when the user has
 * asked for reduced motion, or when the element never arrives, the content is
 * revealed rather than withheld.
 */

/** True when the visitor has asked for reduced motion. */
export function prefersReducedMotion(): boolean {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false

    return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

/**
 * Reveal every `.reveal-on-scroll` under `root` as it scrolls into view.
 *
 * Pass nothing to observe the whole document, which is what the page
 * components did.
 */
export function useRevealOnScroll(root?: Ref<HTMLElement | null>) {
    let observer: IntersectionObserver | null = null

    const revealAll = () => {
        const scope: Document | HTMLElement = root?.value ?? document
        scope.querySelectorAll('.reveal-on-scroll').forEach(el => el.classList.add('revealed'))
    }

    onMounted(() => {
        // No observer, or motion is unwelcome: show everything immediately. A
        // section nobody can see is a worse outcome than one that does not
        // animate.
        if (typeof IntersectionObserver === 'undefined' || prefersReducedMotion()) {
            revealAll()

            return
        }

        observer = new IntersectionObserver(
            entries => {
                entries.forEach(entry => {
                    if (!entry.isIntersecting) return
                    entry.target.classList.add('revealed')
                    observer?.unobserve(entry.target)
                })
            },
            { threshold: 0.1, rootMargin: '0px 0px -50px 0px' },
        )

        const scope: Document | HTMLElement = root?.value ?? document
        scope.querySelectorAll('.reveal-on-scroll').forEach(el => observer?.observe(el))
    })

    onBeforeUnmount(() => {
        observer?.disconnect()
        observer = null
    })

    return { revealAll }
}

/**
 * Report when one element first scrolls into view, so an animation can start
 * then rather than while it is off screen.
 *
 * Modelled on HomeFirewallDiagram.vue, which states the house rule: the
 * animation starts on scroll-in and is off under prefers-reduced-motion. Under
 * reduced motion `live` is true from the start, so a caller renders its
 * finished state rather than nothing.
 */
export function useInView(el: Ref<HTMLElement | null>, threshold = 0.25) {
    const live = ref(false)
    const reduced = ref(false)
    let observer: IntersectionObserver | null = null

    onMounted(() => {
        reduced.value = prefersReducedMotion()

        if (reduced.value || typeof IntersectionObserver === 'undefined' || !el.value) {
            live.value = true

            return
        }

        observer = new IntersectionObserver(
            entries => {
                for (const entry of entries) {
                    if (!entry.isIntersecting) continue
                    live.value = true
                    observer?.disconnect()
                }
            },
            { threshold },
        )
        observer.observe(el.value)
    })

    onBeforeUnmount(() => {
        observer?.disconnect()
        observer = null
    })

    return { live, reduced }
}
