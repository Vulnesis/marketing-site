// Where the router scrolls to after a navigation that carries a hash.
//
// A hash is an anchor on some pages and a tab on others (#sources on API Specs,
// #specs, #activity). Asking the router to scroll to an element that does not
// exist makes it log "Couldn't find element using selector", so a tab hash would
// warn on every load. This scrolls to the element when there is one and to the
// top of the page when there is not.
import type { ScrollPosition } from 'vue-router'

export const hashScrollTarget = (hash: string, doc: Pick<Document, 'querySelector'> = document): ScrollPosition => {
    try {
        if (hash && doc.querySelector(hash)) return { el: hash, behavior: 'smooth' }
    } catch {
        // A hash that is not a valid selector (for example one that starts with a digit) names no element.
    }

    return { top: 0 }
}
