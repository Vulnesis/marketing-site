// fetchWarming: `fetch` that treats "the API is still computing this" as "ask again".
//
// Several vdb-site endpoints derive a large per-organisation set on first use (tens of seconds
// against the biggest tenant) and keep computing it after the request that triggered it gives up.
// They answer 503 or 504 with a Retry-After header; the next call is served from cache. Without a
// retry the page showed an error for what is really a one-off wait. A 503/504 WITHOUT Retry-After
// (an infrastructure timeout) is a real failure and is returned untouched, and only GETs retry.

const DEFAULT_RETRIES = 6
const MIN_DELAY_MS = 500
const MAX_DELAY_MS = 8000
const FALLBACK_DELAY_MS = 3000

export const warmingDelayMs = (resp: Response): number | null => {
    if (resp.status !== 503 && resp.status !== 504) return null
    const header = resp.headers.get('retry-after')
    if (header === null || header === '') return null
    const seconds = Number(header)
    const ms = Number.isFinite(seconds) && seconds > 0 ? seconds * 1000 : FALLBACK_DELAY_MS

    return Math.min(Math.max(ms, MIN_DELAY_MS), MAX_DELAY_MS)
}

const sleepAbortable = (ms: number, signal?: AbortSignal | null): Promise<boolean> => new Promise(resolve => {
    if (signal?.aborted) {
        resolve(false)

        return
    }
    const timer = setTimeout(() => resolve(true), ms)
    signal?.addEventListener('abort', () => {
        clearTimeout(timer)
        resolve(false)
    }, { once: true })
})

export const fetchWarming = async (input: string, init?: RequestInit, retries: number = DEFAULT_RETRIES): Promise<Response> => {
    const isGet = !init?.method || init.method.toUpperCase() === 'GET'
    let resp = await fetch(input, init)
    for (let attempt = 0; isGet && attempt < retries; attempt++) {
        const delay = warmingDelayMs(resp)
        if (delay === null) break
        if (!(await sleepAbortable(delay, init?.signal))) break
        resp = await fetch(input, init)
    }

    return resp
}
