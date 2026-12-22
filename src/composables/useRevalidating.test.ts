import { defineComponent, h, nextTick, ref } from 'vue'
import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { provideRevalidating, useRevalidatingRegistry, type RevalidatingRegistry } from './useRevalidating'

const Child = defineComponent({
    setup(_, { expose }) {
        const registry = useRevalidatingRegistry()

        expose({ registry })

        return () => h('div')
    },
})

const Host = defineComponent({
    setup(_, { expose }) {
        const registry = provideRevalidating()

        expose({ registry })

        return () => h(Child, { ref: 'child' })
    },
})

describe('revalidating registry', () => {
    it('reports any of its members, which is the two-source widget case', async () => {
        const wrapper = mount(Host)
        const registry = (wrapper.vm as unknown as { registry: RevalidatingRegistry }).registry

        const catalog = ref(false)
        const history = ref(false)

        registry.register(catalog, ref(null))
        registry.register(history, ref(null))
        await nextTick()

        expect(registry.any.value).toBe(false)

        history.value = true
        expect(registry.any.value).toBe(true)

        catalog.value = true
        history.value = false
        expect(registry.any.value).toBe(true)

        catalog.value = false
        expect(registry.any.value).toBe(false)
    })

    it('goes quiet once a member unregisters', () => {
        const wrapper = mount(Host)
        const registry = (wrapper.vm as unknown as { registry: RevalidatingRegistry }).registry

        const flag = ref(true)

        registry.register(flag, ref(null))
        expect(registry.any.value).toBe(true)

        registry.unregister(flag)
        expect(registry.any.value).toBe(false)
    })

    it('reports the oldest registered fetch time', () => {
        const wrapper = mount(Host)
        const registry = (wrapper.vm as unknown as { registry: RevalidatingRegistry }).registry

        expect(registry.oldestAt.value).toBe(null)

        registry.register(ref(false), ref(2_000))
        registry.register(ref(false), ref(1_000))
        registry.register(ref(false), ref(null))

        expect(registry.oldestAt.value).toBe(1_000)
    })

    it('a descendant injects the host registry', () => {
        const wrapper = mount(Host)
        const host = (wrapper.vm as unknown as { registry: RevalidatingRegistry }).registry
        const child = (wrapper.vm.$refs.child as unknown as { registry: RevalidatingRegistry }).registry

        expect(child).toBe(host)
    })

    it('is null outside a component, and warns about nothing', () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})

        expect(useRevalidatingRegistry()).toBe(null)
        expect(warn).not.toHaveBeenCalled()

        warn.mockRestore()
    })
})
