// Strix built-in models (Strix Smart, Strix Fast): the arithmetic behind the admin
// panel and the tenant Usage tab. Pure, so it is tested without a page.
//
// A tenant's monthly allowance is one number of tokens shared by both models.
// The calendar month is UTC, the same window the sandbox Worker and vdb-site
// sum over, so the period an admin reads here is the period the Worker enforces.

/** USD per one million tokens. `cachedPerM` is carried for the true-cost ledger; the estimate does not use it. */
export interface TokenPrices {
    inPerM: number
    outPerM: number
}

export interface EstimateInput {

    /** The monthly allowance in tokens (input plus output). */
    tokens: number

    /** Share of the tokens that are input, 1 to 99. */
    inPct: number
    prices: TokenPrices
}

/** The slider's bounds. A share of 0 or 100 would hide one side of the bill. */
export const IN_PCT_MIN = 1
export const IN_PCT_MAX = 99

const clamp = (n: number, lo: number, hi: number): number => Math.min(hi, Math.max(lo, n))

const finite = (n: number): number => (Number.isFinite(n) ? n : 0)

/** Keeps an in:out share inside the slider's bounds; a non-number becomes the default of 90. */
export const clampInPct = (n: number): number => (Number.isFinite(n) ? clamp(Math.round(n), IN_PCT_MIN, IN_PCT_MAX) : 90)

/**
 * What an allowance costs in USD if it is spent at an input:output ratio.
 * Cached input is not discounted here, so this is an upper bound for a
 * workload that hits the prompt cache.
 */
export const estimateCost = ({ tokens, inPct, prices }: EstimateInput): number => {
    const t = Math.max(0, finite(tokens))
    const share = clampInPct(inPct) / 100

    return (t * (share * Math.max(0, finite(prices.inPerM)) + (1 - share) * Math.max(0, finite(prices.outPerM)))) / 1e6
}

/** Micro-dollars (the ledger's unit) as USD. */
export const microUsdToUsd = (micro: number): number => finite(micro) / 1e6

/** `$12.34`; amounts under a cent show four places so a small spend does not read as zero. */
export const formatUsd = (usd: number): string => {
    const n = finite(usd)
    if (n !== 0 && Math.abs(n) < 0.01) return `$${n.toFixed(4)}`

    return `$${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

/** A token count as 250K, 2M, 1.5B; below a thousand it is the plain number. */
export const formatTokens = (n: number): string => {
    const v = finite(n)
    if (v <= 0) return '0'
    const [div, unit] = v >= 1e9 ? [1e9, 'B'] : v >= 1e6 ? [1e6, 'M'] : v >= 1e3 ? [1e3, 'K'] : [1, '']

    return `${Math.round((v / div) * 10) / 10}${unit}`
}

const SUFFIX: Record<string, number> = { k: 1e3, m: 1e6, b: 1e9 }

/**
 * Reads a token amount typed as `250000`, `250,000`, `250k`, `2.5M` or `1b`.
 * Returns null for anything else, a negative or a fraction of a token.
 */
export const parseTokens = (raw: string): number | null => {
    const m = raw.trim().replace(/[,_\s]/g, '').toLowerCase().match(/^(\d+(?:\.\d+)?)([kmb])?$/)
    if (!m) return null
    const n = Math.round(Number(m[1]) * (m[2] ? SUFFIX[m[2]] : 1))

    return Number.isSafeInteger(n) ? n : null
}

/** An allowance as a human hint: "2,500,000 tokens (2.5M)". */
export const tokensHint = (n: number | null | undefined): string => {
    if (n === null || n === undefined) return 'No allowance set'
    if (n === 0) return '0 tokens: built-in models stay off'

    return `${n.toLocaleString('en-US')} tokens (${formatTokens(n)})`
}

/** The share of an allowance used, 0 to 100 and not capped, or null without a positive allowance. */
export const pctUsed = (used: number, allowance: number | null | undefined): number | null => {
    if (allowance === null || allowance === undefined || allowance <= 0) return null

    return Math.round((finite(used) / allowance) * 1000) / 10
}

/** The bar colour for a share used: calm until 80%, then warning, then error at or above the limit. */
export const usageColor = (pct: number | null): 'primary' | 'warning' | 'error' => {
    if (pct === null) return 'primary'
    if (pct >= 100) return 'error'

    return pct >= 80 ? 'warning' : 'primary'
}

export interface MonthBounds {

    /** First instant of the UTC calendar month, in epoch milliseconds. */
    start: number

    /** First instant of the next UTC month. */
    end: number
}

/** The UTC calendar month a moment falls in. */
export const monthBoundsUtc = (now: number | Date = Date.now()): MonthBounds => {
    const d = new Date(now)

    return {
        start: Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1),
        end: Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 1),
    }
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

/** "October 2026 (UTC)" for the month that starts at `startMs`. */
export const monthLabelUtc = (startMs: number): string => {
    const d = new Date(startMs)

    return `${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()} (UTC)`
}

/** "1 November 2026" for a reset instant, in UTC. */
export const resetDateUtc = (ms: number): string => {
    const d = new Date(ms)

    return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`
}

/** Whole days from `now` until `ms`, never negative. */
export const daysUntil = (ms: number, now: number = Date.now()): number => Math.max(0, Math.ceil((ms - now) / 86_400_000))

/**
 * The first instant after the free period (1 January 2027, UTC): the built-in
 * models' allowances are promotional until then, and the Allowances tab counts
 * down to it.
 */
export const FREE_PERIOD_END = Date.UTC(2027, 0, 1)
