/**
 * Time Ago Directive for Vue
 * 
 * This directive allows for simple application of time-ago functionality to elements:
 * <span v-time-ago="date"></span>
 * 
 * It will automatically update the element's text content at regular intervals.
 */

import { timeAgo } from '@shared/utils'
import type { App, Directive, DirectiveBinding } from 'vue'

interface TimeAgoElement extends HTMLElement {
    _timeAgoInterval?: NodeJS.Timeout;
    _timeAgoValue?: Date | string | number;
}

/**
 * Update the element's text content with a formatted time-ago string
 */
const updateTimeAgo = (el: TimeAgoElement): void => {
    if (el._timeAgoValue) {
        try {
            el.innerText = timeAgo(el._timeAgoValue instanceof Date ? el._timeAgoValue.getTime() : el._timeAgoValue)
        } catch (error) {
            console.debug('Error updating time-ago element:', error)
        }
    }
}

/**
 * Clean up interval when directive is unmounted
 */
const cleanup = (el: TimeAgoElement): void => {
    if (el._timeAgoInterval) {
        clearInterval(el._timeAgoInterval)
        delete el._timeAgoInterval
    }
}

/**
 * Vue directive definition
 */
const timeAgoDirective: Directive = {
    mounted(el: TimeAgoElement, binding: DirectiveBinding) {
        try {
            // Store the original value for timeAgo function
            el._timeAgoValue = binding.value
            
            // Initial update
            updateTimeAgo(el)
            
            // Set up interval for updates
            el._timeAgoInterval = setInterval(() => updateTimeAgo(el), 1000)
        } catch (error) {
            console.debug(`Error setting up time-ago directive:`, error)
        }
    },
    
    updated(el: TimeAgoElement, binding: DirectiveBinding) {
        try {
            // Update the value if it changed
            if (binding.oldValue !== binding.value) {
                // Store the new value
                el._timeAgoValue = binding.value
                updateTimeAgo(el)
            }
        } catch (error) {
            console.debug(`Error updating time-ago directive:`, error)
        }
    },
    
    unmounted(el: TimeAgoElement) {
        cleanup(el)
    },
}

/**
 * Install function for the plugin
 */
const install = (app: App): void => {
    app.directive('time-ago', timeAgoDirective)
}

export default { install }
