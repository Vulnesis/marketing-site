<template>
    <!-- This is an invisible component that manages the time ago updater -->
    <div />
</template>

<script setup lang="ts">
import timeAgoUpdater from '@/plugins/time-ago-updater'
import { useRouter } from 'vue-router'

const router = useRouter()

// Set up route change listener to refresh time elements
const refreshOnRouteChange = () => {
    // Short delay to allow DOM to update
    setTimeout(() => {
        timeAgoUpdater.refresh()
    }, 200)
}

onMounted(() => {
    router.afterEach(refreshOnRouteChange)
    
    // Also set up a mutation observer to detect when new time elements
    // might be added to the DOM (for dynamic content)
    const observer = new MutationObserver(mutations => {
        let shouldRefresh = false
        
        for (const mutation of mutations) {
            // Check if any time elements were added
            if (mutation.type === 'childList' && mutation.addedNodes.length) {
                for (let i = 0; i < mutation.addedNodes.length; i++) {
                    const node = mutation.addedNodes[i]
                    if (node instanceof HTMLElement && (node.tagName === 'TIME' || node.querySelector('time'))) {
                        shouldRefresh = true
                        break
                    }
                }
            }
            
            if (shouldRefresh) break
        }
        
        if (shouldRefresh) {
            timeAgoUpdater.refresh()
        }
    })
    
    // Start observing the document body for DOM changes
    observer.observe(document.body, {
        childList: true,
        subtree: true,
    })
    
    // Clean up observer on unmount
    onUnmounted(() => {
        observer.disconnect()
        router.beforeEach((to, from, next) => {
            refreshOnRouteChange()
            next()
        })
    })
})
</script>

<style lang="scss" scoped>
/* No styles needed for this component */
</style>
