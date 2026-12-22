// useContainers: typed fetch helpers for the Containers page
// (/resolve/containers). Backed by vdb-site /v1/containers* which surfaces the
// org's `vulnesis scan containers` output: Dockerfile / Containerfile hardening
// findings (category "OCI", rules like VNX-DOCKER-001). These are
// misconfiguration findings tagged with CWEs, NOT CVEs.

import { useVdbAuthStore } from '@/stores/vdb-auth'
import type { FetchResult } from '@/composables/useScannerResults'
import type { PaginationMeta } from '@/composables/useMalware'

const API_BASE = '/api/site/v1'

export type ContainerSeverity = 'critical' | 'high' | 'medium' | 'low' | 'info'

export interface ContainerFindingRow {
    uuid: string
    rule: string
    title: string
    description: string
    severity: ContainerSeverity
    repoName: string
    file: string
    createdAt: number
    cwes: string[]
    scannerRunUuid?: string
    snapshotUuid?: string
}

export interface ContainerFindingsListResponse {
    findings: ContainerFindingRow[]
    pagination: PaginationMeta
}

export interface ContainerFindingsStats {
    totalIssues: number
    bySeverity: Record<ContainerSeverity, number>
    rules: number
    repos: number
    files: number
    lastScan: number
}

export function useContainers() {
    const auth = useVdbAuthStore()

    async function call<T>(path: string, signal?: AbortSignal): Promise<FetchResult<T>> {
        const controller = new AbortController()

        // The caller's signal (a superseded cached fetch) aborts this request
        // alongside the local 30s timeout.
        if (signal) {
            if (signal.aborted) controller.abort()
            else signal.addEventListener('abort', () => controller.abort(), { once: true })
        }

        const timer = setTimeout(() => controller.abort(), 30_000)
        try {
            const resp = await fetch(`${API_BASE}${path}`, {
                signal: controller.signal,
                headers: { ...auth.authHeaders() },
            })

            if (resp.status === 401) {
                auth.logout()

                return { error: 'Session expired' }
            }
            if (resp.status === 405) return { notImplemented: true }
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
            if (e instanceof DOMException && e.name === 'AbortError')
                return { error: 'Request timed out' }

            return { error: e instanceof Error ? e.message : 'Network error' }
        } finally {
            clearTimeout(timer)
        }
    }

    // fullName scopes to a single repository (omit for the org-wide view).
    // `tools` are raw ScannerRun.toolName values; empty means every tool. Sent
    // to the ribbon as well as the list, so the two cannot disagree about which
    // findings are in scope.
    function fetchContainerStats(fullName?: string, signal?: AbortSignal, tools?: string[]) {
        const qs = new URLSearchParams()
        if (fullName) qs.set('fullName', fullName)
        if (tools?.length) qs.set('tool', tools.join(','))
        const suffix = qs.toString() ? `?${qs.toString()}` : ''

        return call<ContainerFindingsStats>(`/containers/stats${suffix}`, signal)
    }

    function fetchContainerFindings(params: {
        q?: string
        severity?: ContainerSeverity
        fullName?: string
        page?: number
        perPage?: number
        tools?: string[]
    }, signal?: AbortSignal) {
        const qs = new URLSearchParams()
        if (params.q) qs.set('q', params.q)
        if (params.severity) qs.set('severity', params.severity)
        if (params.fullName) qs.set('fullName', params.fullName)
        if (params.page) qs.set('page', String(params.page))
        if (params.perPage) qs.set('perPage', String(params.perPage))
        if (params.tools?.length) qs.set('tool', params.tools.join(','))
        const suffix = qs.toString() ? `?${qs.toString()}` : ''

        return call<ContainerFindingsListResponse>(`/containers${suffix}`, signal)
    }

    // Per-finding container context for the container detail page. `container`
    // and `tags` are populated only for findings that carry a containerUuid
    // (SBOM uploads / Wiz); CLI-scanned findings get `images` + `packages` from
    // the scanner run instead. See vdb-site container_finding.go.
    function fetchFindingContainer(findingUuid: string) {
        return call<ContainerFindingContext>(`/scanner-results/finding/${encodeURIComponent(findingUuid)}/container`)
    }

    return { fetchContainerStats, fetchContainerFindings, fetchFindingContainer }
}

export interface ContainerScanDependency {
    key: string
    name: string
    version: string
    packageEcosystem?: string | null
    license?: string | null
    purl?: string | null
    checksums?: string | null
    isDirect?: boolean
    isTransitive?: boolean
}

export interface ContainerRecord {
    uuid: string
    digest: string
    registry?: string | null
    repository?: string | null
    tag?: string | null
    platform?: string | null
    architecture?: string | null
    name?: string | null
    version?: string | null
    vendor?: string | null
    baseImageDigest?: string | null
    baseImageReference?: string | null
    registrySyncStatus?: string | null
    registryUrl?: string | null
    lastRegistrySync?: number | null
    lastSeenAt?: number | null
}

export interface ContainerTagRef {
    uuid: string
    tag: string
    digest: string
    platform?: string | null
    lastSeenAt?: number | null
}

export interface ContainerFindingContext {
    container: ContainerRecord | null
    tags: ContainerTagRef[]
    images: ContainerScanDependency[]
    packages: ContainerScanDependency[]
}
