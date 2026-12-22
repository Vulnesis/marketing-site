/**
 * Zoom-image directive for Vue
 *
 * Makes a screenshot <img> open its full-resolution source in a new browser
 * tab when clicked (or activated with Enter / Space):
 *
 *   <img :src="shot" v-zoom-image />              // opens the img's own src
 *   <img :src="thumb" v-zoom-image="fullSizeUrl"> // opens an explicit URL
 *
 * Adds a pointer affordance plus button role / keyboard support so the image
 * behaves like an accessible control. The URL is resolved at click time, so a
 * bound src that changes (e.g. a carousel slide) always opens the current image.
 */

import type { App, Directive, DirectiveBinding } from 'vue'

interface ZoomImageElement extends HTMLElement {
    _zoomImageClick?: (event: Event) => void
    _zoomImageKey?: (event: KeyboardEvent) => void
    _zoomImageUrl?: string
}

const resolveImg = (el: HTMLElement): HTMLImageElement | null =>
    el instanceof HTMLImageElement ? el : el.querySelector('img')

const openImage = (el: ZoomImageElement): void => {
    const img = resolveImg(el)
    const url = el._zoomImageUrl || img?.currentSrc || img?.src || ''
    if (url) window.open(url, '_blank', 'noopener,noreferrer')
}

const zoomImageDirective: Directive = {
    mounted(el: ZoomImageElement, binding: DirectiveBinding) {
        el._zoomImageUrl = typeof binding.value === 'string' ? binding.value : undefined

        el.style.cursor = 'zoom-in'
        if (!el.getAttribute('role')) el.setAttribute('role', 'button')
        if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '0')
        // Use title for the affordance hint only, never aria-label, which would
        // override the img's descriptive alt text as the accessible name.
        if (!el.title) el.title = 'Open image in a new tab'

        el._zoomImageClick = () => openImage(el)
        el._zoomImageKey = (event: KeyboardEvent) => {
            if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault()
                openImage(el)
            }
        }
        el.addEventListener('click', el._zoomImageClick)
        el.addEventListener('keydown', el._zoomImageKey)
    },

    updated(el: ZoomImageElement, binding: DirectiveBinding) {
        el._zoomImageUrl = typeof binding.value === 'string' ? binding.value : undefined
    },

    unmounted(el: ZoomImageElement) {
        if (el._zoomImageClick) el.removeEventListener('click', el._zoomImageClick)
        if (el._zoomImageKey) el.removeEventListener('keydown', el._zoomImageKey)
        delete el._zoomImageClick
        delete el._zoomImageKey
        delete el._zoomImageUrl
    },
}

const install = (app: App): void => {
    app.directive('zoom-image', zoomImageDirective)
}

export default { install }
