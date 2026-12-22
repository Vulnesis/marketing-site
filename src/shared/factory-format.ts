// Small text formatters the factory pages share. Times arrive as unix
// milliseconds (docs/factory.md 1.1); durations as milliseconds.

/** "Fri 03:00", in `tz` when given. Empty for a missing time. */
export const formatWhen = (ms: number | null | undefined, tz?: string): string => {
    if (!ms) return ``

    try {
        return new Intl.DateTimeFormat(`en-GB`, { weekday: `short`, hour: `2-digit`, minute: `2-digit`, hourCycle: `h23`, ...(tz ? { timeZone: tz } : {}) }).format(ms).replace(`,`, ``)
    } catch {
        return new Date(ms).toISOString()
    }
}

/** "22 Oct 09:31:02", the clock time a timeline row shows. */
export const formatClock = (ms: number | null | undefined): string => {
    if (!ms) return ``

    return new Intl.DateTimeFormat(`en-GB`, { hour: `2-digit`, minute: `2-digit`, second: `2-digit`, hourCycle: `h23` }).format(ms)
}

/** "11m 09s", "1h 12m", "38s", "400ms". */
export const formatDurationMs = (ms: number | null | undefined): string => {
    if (ms === null || ms === undefined || !Number.isFinite(ms) || ms < 0) return ``
    if (ms < 1000) return `${Math.round(ms)}ms`

    const s = Math.round(ms / 1000)

    if (s < 60) return `${s}s`

    const m = Math.floor(s / 60)

    if (m < 60) return `${m}m ${String(s % 60).padStart(2, `0`)}s`

    const h = Math.floor(m / 60)

    return `${h}h ${String(m % 60).padStart(2, `0`)}m`
}

/** The short form the runs table uses: "11m", "1h 12m", "6m". */
export const formatDurationShort = (ms: number | null | undefined): string => {
    if (ms === null || ms === undefined || !Number.isFinite(ms) || ms < 0) return ``
    if (ms < 60_000) return `${Math.max(1, Math.round(ms / 1000))}s`

    const m = Math.round(ms / 60_000)

    if (m < 60) return `${m}m`

    return `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, `0`)}m`
}

/** 182406 to "182,406". */
export const formatInt = (n: number | null | undefined): string => (n === null || n === undefined ? `` : Math.round(n).toLocaleString(`en`))

export const formatUsd = (n: number | null | undefined): string => (n === null || n === undefined ? `` : `$${n.toFixed(2)}`)

/** "in 18m", "12m ago". */
export const relativeTime = (ms: number | null | undefined, now: number = Date.now()): string => {
    if (!ms) return ``

    const d = ms - now
    const abs = Math.abs(d)
    const text = abs < 60_000 ? `${Math.round(abs / 1000)}s` : abs < 3_600_000 ? `${Math.round(abs / 60_000)}m` : abs < 86_400_000 ? `${Math.round(abs / 3_600_000)}h` : `${Math.round(abs / 86_400_000)}d`

    return d >= 0 ? `in ${text}` : `${text} ago`
}

/** 240000 to "240k", 1200 to "1.2k", 11400000 to "11.4M". */
export const compactTokens = (n: number): string => {
    if (!Number.isFinite(n)) return `0`
    if (n >= 1_000_000) return `${+(n / 1_000_000).toFixed(1)}M`
    if (n >= 1000) return `${+(n / 1000).toFixed(n >= 10_000 ? 0 : 1)}k`

    return String(Math.round(n))
}
