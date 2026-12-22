import { defineStore } from 'pinia'
import { ref } from 'vue'

export interface Toast {
  id: string | number
  type: 'error' | 'warning' | 'success' | 'info'
  title?: string
  message: string
  timeout?: number
}

export const useAlertsStore = defineStore('alerts', () => {
    const toasts = ref<Toast[]>([])
    let nextId = 1

    function addToast(toast: Omit<Toast, 'id'>) {
        const id = nextId++

        toasts.value.push({
            id,
            ...toast,
        })
        
        return id
    }

    function removeToast(id: string | number) {
        const index = toasts.value.findIndex(t => t.id === id)
        if (index !== -1) {
            toasts.value.splice(index, 1)
        }
    }

    function clearAll() {
        toasts.value = []
    }

    return {
        toasts,
        addToast,
        removeToast,
        clearAll,
    }
})
