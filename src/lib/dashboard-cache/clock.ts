// Injectable clock for the dashboard cache.
//
// The freshness rules (12h staleness, the hourly refresh token) are pure
// functions of "now", and testing them must not involve vi.useFakeTimers: the
// existing useDashboardSource tests depend on real setTimeout and the fetch
// semaphore is promise-scheduled, so faking timers globally in that area
// deadlocks the queue. Everything in this feature reads the time through now().

let source: (() => number) | null = null

export function now(): number {
    return source ? source() : Date.now()
}

/** Tests only: pass null to restore the real clock. */
export function setDashboardClock(fn: (() => number) | null): void {
    source = fn
}
