import { defineComponent, h, ref, type Ref } from 'vue'
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import DashboardWidget from './DashboardWidget.vue'
import { provideRevalidating } from '@/composables/useRevalidating'

const stubs = {
    VIcon: { template: '<i />' },
    VSkeletonLoader: { template: '<div class="v-skeleton-loader" />' },
    VMenu: { template: '<div><slot name="activator" :props="{}" /></div>' },
    VList: { template: '<div><slot /></div>' },
    VListItem: { template: '<div><slot /></div>' },
}

/** Mirrors the grid: the host provides, the frame injects. */
const mountFramed = (props: InstanceType<typeof DashboardWidget>['$props'], flag: Ref<boolean>) => {
    const Host = defineComponent({
        setup() {
            const registry = provideRevalidating()

            registry.register(flag, ref(1_000))

            return () => h(DashboardWidget, props, { default: () => h('p', { class: 'body' }, 'content') })
        },
    })

    return mount(Host, { global: { stubs } })
}

describe('DashboardWidget', () => {
    it('renders a skeleton, and no pulse, while loading cold', () => {
        const wrapper = mountFramed({ id: 'w', title: 'Widget', loading: true }, ref(true))

        expect(wrapper.find('.v-skeleton-loader').exists()).toBe(true)
        expect(wrapper.find('.pulse-dot').exists()).toBe(false)
        expect(wrapper.find('.body').exists()).toBe(false)
        expect(wrapper.find('.dw').attributes('aria-busy')).toBe('true')
    })

    it('keeps stale content on screen and pulses while revalidating', () => {
        const wrapper = mountFramed({ id: 'w', title: 'Widget', loading: false }, ref(true))

        // The whole point: a background refresh must not blank the widget.
        expect(wrapper.find('.body').exists()).toBe(true)
        expect(wrapper.find('.v-skeleton-loader').exists()).toBe(false)
        expect(wrapper.find('.pulse-dot').exists()).toBe(true)
        expect(wrapper.find('.dw').attributes('aria-busy')).toBe('true')
    })

    it('shows no pulse when nothing is revalidating', () => {
        const wrapper = mountFramed({ id: 'w', title: 'Widget', loading: false }, ref(false))

        expect(wrapper.find('.pulse-dot').exists()).toBe(false)
        expect(wrapper.find('.dw').attributes('aria-busy')).toBe('false')
    })

    it('lets an error beat a pulse', () => {
        const wrapper = mountFramed({ id: 'w', title: 'Widget', error: 'boom' }, ref(true))

        expect(wrapper.text()).toContain('boom')
        expect(wrapper.find('.body').exists()).toBe(false)
    })

    it('renders without a registry, outside the grid', () => {
        const wrapper = mount(DashboardWidget, {
            props: { id: 'w', title: 'Widget' },
            slots: { default: '<p class="body">content</p>' },
            global: { stubs },
        })

        expect(wrapper.find('.body').exists()).toBe(true)
        expect(wrapper.find('.pulse-dot').exists()).toBe(false)
    })
})
