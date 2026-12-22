import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h } from 'vue'
import { reachedMarks, useScrollDepth } from './useScrollDepth'

const host = (enabled: boolean) => defineComponent({
    setup() {
        useScrollDepth(enabled)

        return () => h('div')
    },
})

const scrollTo = (top: number, height = 2000, client = 1000): void => {
    Object.defineProperty(document.documentElement, 'scrollHeight', { value: height, configurable: true })
    Object.defineProperty(document.documentElement, 'clientHeight', { value: client, configurable: true })
    document.documentElement.scrollTop = top
    window.dispatchEvent(new Event('scroll'))
}

describe('useScrollDepth', () => {
    afterEach(() => {
        delete (window as any).gtag
    })

    it('maps a scroll position to the marks it has passed', () => {
        expect(reachedMarks(0, 1000)).toEqual([])
        expect(reachedMarks(500, 1000)).toEqual([25, 50])
        expect(reachedMarks(1000, 1000)).toEqual([25, 50, 75, 100])
        expect(reachedMarks(10, 0)).toEqual([])
    })

    it('fires each mark once while mounted and stops after unmount', () => {
        const gtag = vi.fn()

        ;(window as any).gtag = gtag
        const w = mount(host(true))

        scrollTo(600)
        scrollTo(600)
        expect(gtag.mock.calls.map(c => c[1])).toEqual(['scroll_depth_25', 'scroll_depth_50'])
        w.unmount()
        scrollTo(1000)
        expect(gtag).toHaveBeenCalledTimes(2)
    })

    it('does nothing when disabled', () => {
        const gtag = vi.fn()

        ;(window as any).gtag = gtag
        mount(host(false))
        scrollTo(1000)
        expect(gtag).not.toHaveBeenCalled()
    })
})
