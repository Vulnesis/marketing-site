// The banner on a prerendered page: the server renders it for everyone, so a
// reader who has closed it must still take the page over cleanly.
import { renderToString } from '@vue/server-renderer'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createSSRApp, nextTick } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'
import AnnouncementBanner from './AnnouncementBanner.vue'

const KEY = 'announcement-dismissed-belai-launch-2026'

async function makeApp() {
    const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/', component: { render: () => null } }] })
    await router.push('/')

    return createSSRApp(AnnouncementBanner).use(router)
}

async function hydrate() {
    localStorage.clear()

    const root = document.createElement('div')

    root.innerHTML = await renderToString(await makeApp())

    return async () => {
        (await makeApp()).mount(root)
        await nextTick()

        return root
    }
}

describe('AnnouncementBanner on a prerendered page', () => {
    beforeEach(() => localStorage.clear())

    it('closes when the close button is pressed, and stores that', async () => {
        const root = await (await hydrate())()

        root.querySelector('button')!.click()
        await nextTick()

        expect(root.querySelector('.announcement')).toBeNull()
        expect(localStorage.getItem(KEY)).toBe('1')
    })

    it('removes a banner the reader had already closed', async () => {
        const mount = await hydrate()
        const errors = vi.spyOn(console, 'error')

        localStorage.setItem(KEY, '1')

        const root = await mount()

        expect(root.querySelector('.announcement')).toBeNull()
        expect(errors).not.toHaveBeenCalled()
    })
})
