// The staff-only Guardian admin page (/resolve/admin-guardian): the wire types
// of the Guardian Worker's /v1/guardian/admin/* routes and vdb-site's
// /admin/guardian/config-audit, and the pure rules the page draws with. Every
// route answers 404 to anyone outside the vulnesis-admins Authentik group.

/** A time on the wire: epoch milliseconds or an ISO 8601 string. */
export type WireTime = number | string | null

/** GET /v1/guardian/admin/lake: manifests per Iceberg table against the catalog's limit. */
export interface AdminLakeTable {
    table: string
    manifests: number
    snapshots: number
    checkedAt: WireTime
}

export interface AdminLake {
    limit: number
    warnAt: number
    tables: AdminLakeTable[]
    checkedAt: WireTime
}

export interface AdminTenantSource {
    id: string
    kind: string
    label: string
    prefix: string
    createdBy: string | null
    createdAt: WireTime
    lastSeen: WireTime
    revokedAt: WireTime
    lastError: string | null
    rowsDay: number | null
    bytesDay: number | null
}

/** GET /v1/guardian/admin/tenants, one entry. `source` is how the pack was granted: a staff grant or Stripe. */
export interface AdminTenant {
    tenant: string
    pack: string | null
    status: string | null
    source: string | null
    currentPeriodEnd: WireTime
    capOverrideBytes: number | null
    sources: AdminTenantSource[]
    lastEventAt: WireTime
}

export type AdminConfigKind = 'search' | 'rule' | 'trigger' | 'send' | 'source'

/** GET /v1/guardian/admin/config, one item: a record as the console or the Worker keeps it. */
export interface AdminConfigItem {
    kind: AdminConfigKind
    id: string
    name: string
    tenant: string
    createdBy: string | null
    createdAt: WireTime
    updatedAt: WireTime
}

/** GET /admin/guardian/config-audit (vdb-site), one event: a Platform IaC change with its full audit entry. */
export interface AdminConfigAuditEvent {
    uuid: string
    createdAt: WireTime
    tenant: string
    kind: string
    name: string
    action: string
    manager: string | null
    sourceRef: string | null
    actorKind: string | null
    actor: string | null
    changes: unknown
}

export interface AdminConfigAudit {
    events: AdminConfigAuditEvent[]
    next: string | number | null
}

export type AdminGuardianAction = 'retention-dry-run' | 'retention' | 'manifests'

export const ADMIN_GUARDIAN_ACTIONS: { action: AdminGuardianAction; label: string; confirm: boolean }[] = [
    { action: 'retention-dry-run', label: 'Retention (dry run)', confirm: false },
    { action: 'retention', label: 'Retention', confirm: true },
    { action: 'manifests', label: 'Check manifests', confirm: false },
]

export const RETENTION_WORKFLOW_URL = 'https://github.com/Vulnesis/siem/actions/workflows/retention.yml'
export const CLOUDFLARE_DASHBOARD_URL = 'https://dash.cloudflare.com/'

export const toMs = (t: WireTime | undefined): number => {
    if (t === null || t === undefined || t === '') return 0
    if (typeof t === 'number') return t
    const n = Date.parse(t)

    return Number.isNaN(n) ? 0 : n
}

/** A time as `YYYY-MM-DD HH:MM UTC`, or an em dash when there is none. */
export const formatWhen = (t: WireTime | undefined): string => {
    const ms = toMs(t)

    return ms ? `${new Date(ms).toISOString().slice(0, 16).replace('T', ' ')} UTC` : '—'
}

export const formatCount = (n: number | null | undefined): string => (n === null || n === undefined ? '—' : n.toLocaleString('en-US'))

export const formatBytes = (n: number | null | undefined): string => {
    if (n === null || n === undefined) return '—'
    const units = ['B', 'KB', 'MB', 'GB', 'TB']
    let v = n
    let i = 0

    while (v >= 1024 && i < units.length - 1) {
        v /= 1024
        i++
    }

    return `${i === 0 ? v : v.toFixed(1)} ${units[i]}`
}

export type LakeTone = 'ok' | 'warn' | 'danger'

/** Red at or over `warnAt`, amber from 75% of `warnAt`, otherwise fine. */
export const lakeTone = (manifests: number, warnAt: number): LakeTone => {
    if (manifests >= warnAt) return 'danger'
    if (manifests >= warnAt * 0.75) return 'warn'

    return 'ok'
}

/** The bar's fill, as a percentage of the hard limit, clamped to 0–100. */
export const lakeFill = (manifests: number, limit: number): number => (limit > 0 ? Math.min(100, Math.max(0, (manifests / limit) * 100)) : 0)

export interface ConfigRow {
    key: string
    origin: 'console' | 'iac'
    at: number
    kind: string
    name: string
    tenant: string
    item?: AdminConfigItem
    event?: AdminConfigAuditEvent
}

/** Guardian's records and Platform IaC changes in one list, newest first. A console record sorts by when it last changed. */
export const mergeConfigRows = (items: AdminConfigItem[], events: AdminConfigAuditEvent[]): ConfigRow[] => {
    const rows: ConfigRow[] = [
        ...items.map(item => ({ key: `g:${item.kind}:${item.id}`, origin: 'console' as const, at: toMs(item.updatedAt) || toMs(item.createdAt), kind: item.kind, name: item.name, tenant: item.tenant, item })),
        ...events.map(event => ({ key: `i:${event.uuid}`, origin: 'iac' as const, at: toMs(event.createdAt), kind: event.kind, name: event.name, tenant: event.tenant, event })),
    ]

    return rows.sort((a, b) => b.at - a.at)
}
