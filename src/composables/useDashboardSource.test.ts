import { effectScope, nextTick, ref } from 'vue'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { invalidateDashboardSources, useDashboardSource } from './useDashboardSource'

interface TestPayload {
    value: number
}

const flush = async (): Promise<void> => {
    await Promise.resolve()
    await nextTick()
    await Promise.resolve()
}

describe('useDashboardSource', () => {
    afterEach(() => {
        invalidateDashboardSources()
        vi.restoreAllMocks()
    })

    it('shares one in-flight request between callers with the same org and key', async () => {
        const fetcher = vi.fn(async (): Promise<{ data: TestPayload }> => ({ data: { value: 7 } }))
        const scope = effectScope()

        const sources = scope.run(() => [
            useDashboardSource<TestPayload>('metrics', fetcher, { namespace: 'org-1' }),
            useDashboardSource<TestPayload>('metrics', fetcher, { namespace: 'org-1' }),
        ])

        await flush()

        expect(fetcher).toHaveBeenCalledTimes(1)
        expect(sources?.[0].data.value).toEqual({ value: 7 })
        expect(sources?.[1].data.value).toEqual({ value: 7 })
        scope.stop()
    })

    it('does not share cache entries across organization namespaces', async () => {
        const fetcher = vi.fn(async (): Promise<{ data: TestPayload }> => ({ data: { value: 3 } }))
        const scope = effectScope()

        scope.run(() => {
            useDashboardSource<TestPayload>('metrics', fetcher, { namespace: 'org-1' })
            useDashboardSource<TestPayload>('metrics', fetcher, { namespace: 'org-2' })
        })

        await flush()

        expect(fetcher).toHaveBeenCalledTimes(2)
        scope.stop()
    })

    it('waits for an enabled dependency before fetching', async () => {
        const enabled = ref(false)
        const fetcher = vi.fn(async (): Promise<{ data: TestPayload }> => ({ data: { value: 11 } }))
        const scope = effectScope()

        const source = scope.run(() => useDashboardSource<TestPayload>(
            'history',
            fetcher,
            { namespace: 'org-1', enabled: () => enabled.value },
        ))

        await flush()
        expect(fetcher).not.toHaveBeenCalled()

        enabled.value = true
        await flush()

        expect(fetcher).toHaveBeenCalledTimes(1)
        expect(source?.data.value).toEqual({ value: 11 })
        scope.stop()
    })

    it('keeps an immediate false source dormant across key changes until reload', async () => {
        const key = ref('repo-a')
        const fetcher = vi.fn(async (): Promise<{ data: TestPayload }> => ({ data: { value: 5 } }))
        const scope = effectScope()

        const source = scope.run(() => useDashboardSource<TestPayload>(
            () => key.value,
            fetcher,
            { namespace: 'org-1', immediate: false },
        ))

        key.value = 'repo-b'
        await flush()
        expect(fetcher).not.toHaveBeenCalled()

        await source?.reload()
        expect(fetcher).toHaveBeenCalledTimes(1)
        scope.stop()
    })

    it('cancels an obsolete owned request when the reactive key changes', async () => {
        const key = ref('repo-a')
        const aborted: string[] = []

        const fetcher = vi.fn((signal: AbortSignal): Promise<{ data: TestPayload }> => new Promise((resolve, reject) => {
            const requestedKey = key.value
            const timer = window.setTimeout(() => resolve({ data: { value: requestedKey === 'repo-a' ? 1 : 2 } }), 25)

            signal.addEventListener('abort', () => {
                window.clearTimeout(timer)
                aborted.push(requestedKey)

                const error = new Error('cancelled')

                error.name = 'AbortError'
                reject(error)
            }, { once: true })
        }))

        const scope = effectScope()

        const source = scope.run(() => useDashboardSource<TestPayload>(
            () => key.value,
            fetcher,
            { namespace: 'org-1' },
        ))

        await flush()
        key.value = 'repo-b'
        await new Promise<void>(resolve => window.setTimeout(resolve, 40))
        await flush()

        expect(aborted).toContain('repo-a')
        expect(fetcher).toHaveBeenCalledTimes(2)
        expect(source?.data.value).toEqual({ value: 2 })
        scope.stop()
    })
})
