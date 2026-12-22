// useCryptoInventory: typed fetch helpers for the CBOM summary endpoint backing
// the dashboard's post-quantum cryptography section. Mirrors the shared `call<T>`
// envelope pattern from useScannerResults / useRepositories.

import { useVdbAuthStore } from '@/stores/vdb-auth'
import type { FetchResult } from '@/composables/useScannerResults'

const API_BASE = '/api/site/v1'

// ─── Wire types ─────────────────────────────────────────────────────────────

export interface CryptoSummaryPosture {
    quantumSafe: number
    hybrid: number
    quantumVulnerable: number
    deprecated: number
}

export interface CryptoSummaryTotals {
    algorithms: number
    certificates: number
    libraries: number
}

export interface CryptoRepoSummary {
    repoName: string
    scanUuid: string
    createdAt: number
    algorithmCount: number
    quantumSafe: number
    hybrid: number
    quantumVulnerable: number
    deprecated: number
}

export interface CryptoStandardsBreakdown {
    good: number
    conditional: number
    bad: number
    other: number
}

export interface CryptoInventorySummary {
    totalScans: number
    totalRepos: number
    latestScanAt: number
    posture: CryptoSummaryPosture
    totals: CryptoSummaryTotals
    repos: CryptoRepoSummary[]
    standardsCompliance: Record<string, CryptoStandardsBreakdown>
}

// ─── The composable ─────────────────────────────────────────────────────────

export function useCryptoInventory() {
    const auth = useVdbAuthStore()

    async function call<T>(path: string, init?: RequestInit): Promise<FetchResult<T>> {
        try {
            const resp = await fetch(`${API_BASE}${path}`, {
                ...init,
                headers: { ...auth.authHeaders(), ...(init?.headers ?? {}) },
            })

            if (resp.status === 401) {
                auth.logout()

                return { error: 'Session expired' }
            }
            if (resp.status === 405) return { notImplemented: true }
            if (resp.status === 404) {
                let body: unknown = null
                try { body = await resp.json() } catch { body = null }
                if (body && typeof body === 'object' && 'error' in body) {
                    return { notFound: true, error: String((body as Record<string, unknown>).error) }
                }

                return { notImplemented: true }
            }
            const ct = resp.headers.get('content-type') ?? ''
            let body: unknown = null
            if (ct.includes('json')) {
                try { body = await resp.json() } catch { body = null }
            }
            if (!resp.ok) {
                const msg = (body && typeof body === 'object' && 'error' in body)
                    ? String((body as Record<string, unknown>).error)
                    : `HTTP ${resp.status}`

                return { error: msg }
            }

            return { data: body as T }
        } catch (e) {
            return { error: e instanceof Error ? e.message : 'Network error' }
        }
    }

    function fetchSummary() {
        return call<CryptoInventorySummary>('/crypto-inventory/summary')
    }

    return { fetchSummary }
}
