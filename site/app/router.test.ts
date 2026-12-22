import { describe, expect, it, vi } from 'vitest'
import { createSiteRouter, isSitePath, staticPaths } from './router'
import { pages } from './routes'
import heads from '../data/head.json'
import redirects from '../data/redirects.json'

describe('the site router', () => {
    it('knows its own pages, with or without a trailing slash, query or hash', () => {
        expect(isSitePath('/pricing')).toBe(true)
        expect(isSitePath('/pricing/?plan=pro#addons')).toBe(true)
        expect(isSitePath('/')).toBe(true)
        expect(isSitePath('/articles/patch-tuesday/2026-12-08')).toBe(true)
        expect(isSitePath('/articles/patch-tuesday/not-a-date')).toBe(false)
        expect(isSitePath('/resolve/findings')).toBe(false)
        expect(isSitePath('/vdb/CVE-2024-3094')).toBe(false)
    })

    it('prerenders every page with a fixed address and none with a parameter', () => {
        const paths = staticPaths()

        expect(paths.length).toBe(Object.keys(pages).filter(p => !p.includes(':')).length)
        expect(paths.some(p => p.includes(':'))).toBe(false)
    })

    it('writes a link to another host in full and keeps its own links short', () => {
        const router = createSiteRouter({ path: '/' })

        expect(router.resolve('/pricing').href).toBe('/pricing')
        expect(router.resolve('/resolve/findings').href).toBe('https://resolve.vulnes.is/findings')
        expect(router.resolve('/resolve/factory-board').href).toBe('https://factory.vulnes.is/board')
        expect(router.resolve('/resolve/login?redirect=%2Fresolve%2Fhome').href).toBe('https://www.vulnes.is/resolve/login?redirect=%2Fresolve%2Fhome')
        expect(router.resolve('/vdb/CVE-2024-3094').href).toBe('https://www.vulnes.is/vdb/CVE-2024-3094')
    })

    it('leaves the site for a page on another host, and stays for its own', async () => {
        const leave = vi.fn()
        const router = createSiteRouter({ path: '/', leave })

        await router.push('/')
        await router.push('/resolve/guardian/rules')
        expect(leave).toHaveBeenCalledWith('https://siem.vulnes.is/rules')
        expect(router.currentRoute.value.path).toBe('/')

        await router.push('/pricing')
        expect(router.currentRoute.value.path).toBe('/pricing')
        expect(leave).toHaveBeenCalledTimes(1)
    })

    it('shows its own not-found page for an unknown first address', async () => {
        const leave = vi.fn()
        const router = createSiteRouter({ path: '/', leave })

        await router.push('/no-such-page')
        expect(router.currentRoute.value.name).toBe('not-found')
        expect(leave).not.toHaveBeenCalled()
    })
})

describe('page data', () => {
    it('has head data only for pages that exist', () => {
        for (const path of Object.keys(heads)) expect(pages[path], path).toBeTypeOf('function')
    })

    it('gives every head a title and a description', () => {
        for (const [path, h] of Object.entries(heads as Record<string, { title?: string; description?: string }>)) {
            expect(h.title, path).toBeTruthy()
            expect(h.description, path).toBeTruthy()
        }
    })

    it('redirects only retired paths, each to a page that exists', () => {
        for (const [from, to] of Object.entries(redirects)) {
            expect(pages[from], from).toBeUndefined()
            expect(pages[to], to).toBeTypeOf('function')
        }
    })
})
