import { afterEach, describe, expect, it } from 'vitest'
import { hashScrollTarget } from './scroll'

afterEach(() => { document.body.innerHTML = '' })

describe('hashScrollTarget', () => {
    it('keeps an anchor clear of the sticky header by its scroll margin', () => {
        document.body.innerHTML = '<section id="plans" style="scroll-margin-top: 32px"></section>'
        expect(hashScrollTarget('#plans')).toEqual({ el: '#plans', top: 32, behavior: 'smooth' })
    })

    it('scrolls to the element itself when it sets no margin', () => {
        document.body.innerHTML = '<section id="faq"></section>'
        expect(hashScrollTarget('#faq')).toEqual({ el: '#faq', top: 0, behavior: 'smooth' })
    })

    it('goes to the top for no hash, a tab name or an invalid selector', () => {
        for (const hash of ['', '#activity', '#1st']) expect(hashScrollTarget(hash)).toEqual({ top: 0 })
    })
})
