import moment from 'moment'

/**
 * Convert a timestamp to a human-readable "time ago" string
 * @param timestamp - Unix timestamp in milliseconds or seconds
 * @returns Human-readable time ago string (e.g., "2 hours ago")
 */
export function timeAgo(timestamp: number | string): string {
    if (!timestamp) return 'Unknown'

    // Convert to number if string
    const ts = typeof timestamp === 'string' ? parseInt(timestamp, 10) : timestamp

    // Convert seconds to milliseconds if needed (timestamps < year 2000 in ms are likely in seconds)
    const tsMs = ts < 10000000000 ? ts * 1000 : ts

    return moment(tsMs).fromNow()
}

/**
 * Format a timestamp to a specific format
 * @param timestamp - Unix timestamp in milliseconds or seconds
 * @param format - Moment.js format string (default: 'YYYY-MM-DD HH:mm:ss')
 * @returns Formatted date string
 */
export function formatTimestamp(timestamp: number | string, format: string = 'YYYY-MM-DD HH:mm:ss'): string {
    if (!timestamp) return 'Unknown'

    const ts = typeof timestamp === 'string' ? parseInt(timestamp, 10) : timestamp
    const tsMs = ts < 10000000000 ? ts * 1000 : ts

    return moment(tsMs).format(format)
}
