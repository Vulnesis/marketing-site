// Where the router scrolls to after a navigation that carries a hash.
//
// A hash is an anchor on some pages and a tab on others (#sources on API Specs,
// #specs, #activity). Asking the router to scroll to an element that does not
// exist makes it log "Couldn't find element using selector", so a tab hash would
// warn on every load. This scrolls to the element when there is one and to the
// top of the page when there is not.
//
// The router works out the position itself and does not read scroll-margin-top, so
// it is passed on here: without it an anchor lands under the sticky header.
import type { ScrollPosition } from 'vue-router'

const scrollMargin = (el: Element): number =>
    typeof getComputedStyle === 'function' ? Number.parseFloat(getComputedStyle(el).scrollMarginTop) || 0 : 0

export const hashScrollTarget = (hash: string, doc: Pick<Document, 'querySelector'> = document): ScrollPosition => {
    try {
        const el = hash ? doc.querySelector(hash) : null

        if (el) return { el: hash, top: scrollMargin(el), behavior: 'smooth' }
    } catch {
        // A hash that is not a valid selector (for example one that starts with a digit) names no element.
    }

    return { top: 0 }
}
