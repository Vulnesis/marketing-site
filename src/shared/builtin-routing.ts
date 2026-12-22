// The rules behind the admin's "Built-in models" ranking (BelaiAdminBuiltinModels.vue): the order of the
// models behind Strix Smart and Strix Fast, and how a model's recorded use reads as health. Pure, so the panel only
// renders. The routing itself runs in the sandbox Worker (sandbox-worker/src/model-routing.ts,
// .repo/pix-builtin-routing.md); the limits here match vdb-site pix_builtin_models.go.

/** The most models behind one label: the first choice and four fallbacks. */
export const MAX_RANKED_MODELS = 5

/** A Workers AI model id shape. */
export const MODEL_ID = /^@cf\/[\w.-]+\/[\w.-]+$/

/** A model id the API will take: the shape, and no segment made only of dots (the id ends up in a request path). */
export const isModelId = (id: string): boolean => MODEL_ID.test(id) && !id.split('/').some(seg => /^\.+$/.test(seg))

/** The label a ranking sits behind. */
export type BuiltinTier = 'smart' | 'fast'

/** One model's record under one label over the window (vdb-site AdminPixBuiltinModelPerformance). */
export interface BuiltinModelPerf {
    tier: BuiltinTier
    model: string
    calls: number
    ok: number
    refused: number
    p50Ms: number | null
    p95Ms: number | null
    tokens: number
    costMicroUsd: number
    lastAt: number
}

/** One model's calls in one UTC hour. */
export interface BuiltinModelBucket {
    model: string
    hour: number
    calls: number
    ok: number
}

/** The first choice and its fallbacks as one ordered list; the first entry is what the label stands for. */
export const joinRanking = (first: string | undefined, fallbacks: string[] | undefined): string[] => {
    const out: string[] = []

    for (const id of [first ?? '', ...(fallbacks ?? [])]) {
        const trimmed = id.trim()

        if (trimmed && !out.includes(trimmed)) out.push(trimmed)
    }

    return out.slice(0, MAX_RANKED_MODELS)
}

/** The list back as the stored pair: the first choice (empty when none) and the fallbacks behind it. */
export const splitRanking = (ranking: string[]): { first: string; fallbacks: string[] } => ({ first: ranking[0] ?? '', fallbacks: ranking.slice(1) })

/** Moves the model at `from` to `to`; out of range or no change returns the list as it is. */
export const moveModel = (ranking: string[], from: number, to: number): string[] => {
    if (from === to || from < 0 || to < 0 || from >= ranking.length || to >= ranking.length) return ranking
    const out = [...ranking]
    const [id] = out.splice(from, 1)

    out.splice(to, 0, id!)

    return out
}

/** Adds a model at the end. A non-model, a repeat, or a full list returns the list as it is. */
export const addModel = (ranking: string[], id: string): string[] => {
    const trimmed = id.trim()

    if (!isModelId(trimmed) || ranking.includes(trimmed) || ranking.length >= MAX_RANKED_MODELS) return ranking

    return [...ranking, trimmed]
}

/** Takes a model out of the list. */
export const removeModel = (ranking: string[], id: string): string[] => ranking.filter(m => m !== id)

export const sameRanking = (a: string[], b: string[]): boolean => a.length === b.length && a.every((id, i) => id === b[i])

/** Below this many rows a model's record is too thin to judge; the Worker uses the same figure. */
export const MIN_JUDGED_CALLS = 5

export type BuiltinHealth = 'unknown' | 'healthy' | 'degraded' | 'refusing'

export interface PerfSummary {
    health: BuiltinHealth
    /** Whole percent answered, or null when no calls. */
    successPct: number | null
    calls: number
    /** What a person reads: words, never colour alone. */
    label: string
}

/** How a model's record reads: at least 90% answered is healthy, at least half is degraded, below is refusing. */
export const perfSummary = (row: Pick<BuiltinModelPerf, 'calls' | 'ok'> | undefined): PerfSummary => {
    if (!row || row.calls === 0) return { health: 'unknown', successPct: null, calls: 0, label: 'No calls in this window' }
    const pct = Math.round((row.ok / row.calls) * 100)

    if (row.calls < MIN_JUDGED_CALLS) return { health: 'unknown', successPct: pct, calls: row.calls, label: `Too few calls to judge (${row.calls})` }
    if (pct >= 90) return { health: 'healthy', successPct: pct, calls: row.calls, label: `Healthy, ${pct}% answered` }
    if (pct >= 50) return { health: 'degraded', successPct: pct, calls: row.calls, label: `Degraded, ${pct}% answered` }

    return { health: 'refusing', successPct: pct, calls: row.calls, label: `Refusing, ${pct}% answered` }
}

/** The record for a model under a label, if it has one in the window. */
export const perfFor = (rows: BuiltinModelPerf[], tier: BuiltinTier, model: string): BuiltinModelPerf | undefined =>
    rows.find(r => r.tier === tier && r.model === model)

/** A latency in milliseconds as seconds, or a dash when none answered. */
export const latencyLabel = (ms: number | null | undefined): string => (ms === null || ms === undefined || !Number.isFinite(ms) ? '-' : `${(ms / 1000).toFixed(ms < 10_000 ? 1 : 0)} s`)

/** A model's share of all the calls its label took in the window, as a whole percent. */
export const sharePct = (rows: BuiltinModelPerf[], row: BuiltinModelPerf): number => {
    const total = rows.filter(r => r.tier === row.tier).reduce((n, r) => n + r.calls, 0)

    return total > 0 ? Math.round((row.calls / total) * 100) : 0
}

/** One value per UTC hour from `fromHour` through `toHour`, in order, with gaps as zeros, for a model's trend. */
export const hourlyTrend = (buckets: BuiltinModelBucket[], model: string, fromHour: number, toHour: number): BuiltinModelBucket[] => {
    const HOUR = 3_600_000
    const byHour = new Map(buckets.filter(b => b.model === model).map(b => [b.hour, b]))
    const out: BuiltinModelBucket[] = []

    for (let h = Math.floor(fromHour / HOUR) * HOUR; h <= toHour && out.length < 200; h += HOUR) out.push(byHour.get(h) ?? { model, hour: h, calls: 0, ok: 0 })

    return out
}

/** The money a model cost in the window, as dollars to the cent (the rows hold millionths of a dollar). */
export const costLabel = (micro: number): string => (micro <= 0 ? '-' : `$${(micro / 1_000_000).toFixed(micro < 10_000 ? 4 : 2)}`)
