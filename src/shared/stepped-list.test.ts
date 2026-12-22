import { describe, expect, it } from 'vitest'
import { ref } from 'vue'
import { useShortLists, useSteppedList } from './stepped-list'

const numbers = (n: number) => Array.from({ length: n }, (_, i) => i)

describe('useSteppedList', () => {
    it('shows one step, then adds a step at a time until nothing is left', () => {
        const { shown, left, next, more } = useSteppedList(ref(numbers(60)), 25)
        expect([shown.value.length, left.value, next.value]).toEqual([25, 35, 25])
        more()
        expect([shown.value.length, left.value, next.value]).toEqual([50, 10, 10])
        more()
        expect([shown.value.length, left.value, next.value]).toEqual([60, 0, 0])
    })

    it('adds a linked item past the step once, and not again when the list reaches it', () => {
        const { shown, more } = useSteppedList(ref(numbers(60)), 25, n => n === 40)
        expect(shown.value).toEqual([...numbers(25), 40])
        more()
        expect(shown.value).toEqual(numbers(50))
    })

    it('starts again from one step on reset', () => {
        const { shown, more, reset } = useSteppedList(ref(numbers(60)), 25)
        more()
        reset()
        expect(shown.value.length).toBe(25)
    })
})

describe('useShortLists', () => {
    it('cuts each list until that one is opened', () => {
        const { cut, hidden, showAll } = useShortLists(10)
        const list = numbers(12)
        expect([cut('a', list).length, hidden('a', list)]).toEqual([10, 2])
        showAll('a')
        expect([cut('a', list).length, hidden('a', list)]).toEqual([12, 0])
        expect(hidden('b', list)).toBe(2)
    })
})
