/**
 * Time Ago Updater Plugin
 * 
 * This plugin queries all <time> elements with datetime attributes,
 * validates the datetime values, and updates their displayed text
 * with the timeAgo function at regular intervals.
 */

import { timeAgo } from '@shared/utils'

/**
 * Represents a valid <time> element with its DOM reference and DateTime value
 */
interface TimeElement {
    element: HTMLTimeElement;
    dateTime: Date;
}

/**
 * TimeAgoUpdater class
 * Manages the collection and updating of time elements
 */
class TimeAgoUpdater {
    private timeElements: TimeElement[] = []
    private intervalId: NodeJS.Timeout | null = null
    
    /**
     * Initialize the updater
     * @param intervalMs - The update interval in milliseconds (default: 1000ms)
     */
    public init(intervalMs: number = 1000): void {
        // Find and validate all time elements initially
        this.collectTimeElements()
        
        // Set up the interval for updates
        this.intervalId = setInterval(() => this.updateAllTimeElements(), intervalMs)
    }

    /**
     * Collect all <time> elements with datetime attributes
     * and validate their datetime values
     */
    private collectTimeElements(): void {
        // Query all <time> elements with datetime attribute
        const timeElements = document.querySelectorAll('time[datetime]')
        
        // Process each element
        timeElements.forEach(element => {
            try {
                const dateTimeAttr = element.getAttribute('datetime')
                if (!dateTimeAttr) return
                
                // Try to create a valid Date object
                const dateTime = new Date(dateTimeAttr)
                
                // Check if the date is valid (will be NaN if parsing failed)
                if (!isNaN(dateTime.getTime())) {
                    this.timeElements.push({
                        element: element as HTMLTimeElement,
                        dateTime,
                    })
                }
            } catch (error) {
                // Silently ignore any elements that throw exceptions
                console.debug('Invalid datetime attribute:', error)
            }
        })
    }
    
    /**
     * Update the innerText of all collected time elements
     */
    private updateAllTimeElements(): void {
        this.timeElements.forEach(timeElement => {
            try {
                timeElement.element.innerText = timeAgo(timeElement.dateTime.getTime())
            } catch (error) {
                // Silently ignore any update errors
                console.debug(`Error updating time element:`, error)
            }
        })
    }
    
    /**
     * Clean up the interval when no longer needed
     */
    public destroy(): void {
        if (this.intervalId !== null) {
            clearInterval(this.intervalId)
            this.intervalId = null
        }
    }

    /**
     * Refresh the collection of time elements
     * Useful when new time elements are added to the DOM
     */
    public refresh(): void {
        this.timeElements = []
        this.collectTimeElements()
    }
}

// Create and export a singleton instance
const timeAgoUpdater = new TimeAgoUpdater()

export default timeAgoUpdater
