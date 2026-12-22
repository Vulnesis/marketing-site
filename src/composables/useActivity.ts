// Account activity history, the dashboard's headline chart.
//
// The stream catalog is fetched from the server rather than hardcoded here, so a
// new backend stream shows up in the UI without a website deploy.
//
// Contract: vdb-site/api/internal/handler/activity.go

import { useVdbAuthStore } from '@/stores/vdb-auth'
import type { FetchResult } from '@/composables/useScannerResults'
import { fetchWarming } from '@/lib/utils/fetch-warming'

const API_BASE = '/api/site/v1'

export type ActivityBin = 'day' | 'month' | 'year'

export interface ActivityStreamDef {
    id: string
    label: string
    cost: 'cheap' | 'medium' | 'heavy'
    default: boolean
}

/** [epochMillis, count], the shape ApexCharts wants, straight from the server. */
export type ActivityPoint = [number, number]

export interface ActivitySeries {
    id: string
    label: string
    points: ActivityPoint[]
}

export interface ActivityHistory {
    bin: ActivityBin
    from: number
    to: number
    streams: ActivitySeries[]

    /**
     * Streams that failed or timed out. The request still succeeded, the chart
     * renders what loaded and says so. A slow intel join must not blank the
     * whole panel.
     */
    partial: string[]
    empty: boolean
}

export const useActivity = () => {
    const auth = useVdbAuthStore()

    const call = async <T extends object>(path: string, signal?: AbortSignal): Promise<FetchResult<T>> => {
        try {
            const resp = await fetchWarming(`${API_BASE}${path}`, { headers: auth.authHeaders(), signal })

            if (resp.status === 401) {
                auth.logout()

                return { error: 'Session expired' }
            }
            if (resp.status === 405 || resp.status === 404) return { notImplemented: true }

            let body: T | { error: string } | null = null
            try { body = await resp.json() } catch { body = null }

            if (!resp.ok) {
                const msg = (body && typeof body === 'object' && 'error' in body)
                    ? String(body.error)
                    : `HTTP ${resp.status}`

                return { error: msg }
            }

            return { data: body as T }
        }
        catch (e) {
            return { error: e instanceof Error ? e.message : 'Network error' }
        }
    }

    const fetchStreams = (fullName?: string, signal?: AbortSignal): Promise<FetchResult<{ streams: ActivityStreamDef[] }>> => {
        const qs = fullName ? `?fullName=${encodeURIComponent(fullName)}` : ''

        return call<{ streams: ActivityStreamDef[] }>(`/activity/streams${qs}`, signal)
    }

    const fetchHistory = (params: {
        bin?: ActivityBin
        from?: number
        to?: number
        streams?: string[]
        fullName?: string
    } = {}, signal?: AbortSignal): Promise<FetchResult<ActivityHistory>> => {
        const qs = new URLSearchParams()

        if (params.bin) qs.set('bin', params.bin)
        if (params.from) qs.set('from', String(params.from))
        if (params.to) qs.set('to', String(params.to))
        if (params.streams?.length) qs.set('streams', params.streams.join(','))
        if (params.fullName) qs.set('fullName', params.fullName)

        const s = qs.toString()

        return call<ActivityHistory>(`/activity/history${s ? `?${s}` : ''}`, signal)
    }

    return { fetchStreams, fetchHistory }
}
