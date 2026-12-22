// The messaging centre's API (vdb-site handler/messaging_handlers.go,
// docs/messaging.md): connections, routes, templates and their preview, the
// event and delivery logs, and who each member is on each provider.
//
// Every call answers a FetchResult and never throws, like useIntegrations: a
// 401 signs out, and a soft plan lock comes back as `planLocked` data.
import type { FetchResult } from '@/composables/useScannerResults'
import { useVdbAuthStore } from '@/stores/vdb-auth'

const API_BASE = '/api/site/v1/messaging'

export type MessagingProvider = 'slack' | 'discord' | 'google_chat' | 'teams' | 'jira' | 'webhook' | 'github'
export type MessagingSeverity = 'info' | 'notice' | 'warning' | 'critical'
export type ConnectionStatus = 'active' | 'paused' | 'broken' | 'credential_revoked'
export type DeliveryStatus = 'pending' | 'sending' | 'sent' | 'failed' | 'dead' | 'suppressed' | 'batched' | 'shadow'

export interface CatalogueField {
    name: string
    description: string
    pii: boolean
    list: boolean
}

export interface CatalogueType {
    type: string
    category: string
    title: string
    description: string
    defaultSeverity: MessagingSeverity
    sensitive: boolean
    producer: string
    defaultTemplate: string
    defaultDigest: boolean
    fields: CatalogueField[]
}

export interface CatalogueProvider {
    key: MessagingProvider
    title: string
    supportsMentions: boolean
    createdHere: boolean
}

export interface MessagingCatalogue {
    categories: { key: string; title: string }[]
    types: CatalogueType[]
    providers: CatalogueProvider[]
    canManage: boolean
    planLocked?: boolean
}

export interface MessagingConnection {
    id: string
    provider: MessagingProvider
    label: string
    status: ConnectionStatus
    config: Record<string, string | number | boolean>
    hasSecret: boolean
    lastSuccessAt: number
    lastError: string
    consecutiveFailures: number
    createdAt: number

    /** Where a chat provider sends replies that answer questions; absent for providers that take none. */
    inboundUrl?: string
    github?: { installationRowId: string; installationId: number; accountLogin: string; status: string } | null
}

export interface FindingsFilter {
    cvssThreshold?: number
    cvssSeverities?: string[]
    epssThreshold?: number
    cessThreshold?: number
    isMalware?: boolean
    isExploitable?: boolean
    hasExploits?: string[]
    exploitThreshold?: number
    isEol?: boolean
    eolDays?: number
    isReachable?: boolean
    ignoreTest?: boolean
    onlyProduction?: boolean
    onlyDirect?: boolean
    newOnly?: boolean
}

export interface RouteScope {
    appName?: string
    appVersion?: string
    uploadUuid?: string
    repo?: string
}

export interface ActorFilter {
    mode: 'any' | 'include' | 'exclude' | ''
    principals: string[]
    kinds: string[]
}

export type DeliveryTier = 'needs_you' | 'error' | 'warning' | 'info'
export type TierMode = 'instant' | 'digest' | 'off'

export interface RouteDigest {
    mode: 'immediate' | 'window' | 'daily'
    minutes?: number
    hour?: number
    tz?: string

    /** Each tier sent at once, in the digest, or not at all; a tier left out follows `mode`. */
    tiers?: Partial<Record<DeliveryTier, TierMode>>
}

export interface TargetOptions {
    owner?: string
    repo?: string
    labels?: string[]
    assignMentions?: boolean
    projectKey?: string
    issueType?: string
    setPriority?: boolean
    channelId?: string
}

export interface RouteTarget {
    id?: string
    connectionId: string
    enabled: boolean
    options: TargetOptions
}

export interface MessagingRoute {
    id: string
    name: string
    enabled: boolean
    eventTypes: string[]
    minSeverity: MessagingSeverity
    sensitive: boolean
    filters: { scope: RouteScope; findings: FindingsFilter }
    actorFilter: ActorFilter
    mentionPrincipals: string[]
    mentionStatic: Record<string, string[]> | null
    templateId: string | null
    templateSystemKey: string
    templateVersion: number | null
    digest: RouteDigest
    maxPerHour: number
    includePII: boolean
    allowSensitiveWebhook: boolean
    mode: 'live' | 'shadow'
    legacyRuleId: string | null
    targets: RouteTarget[]
    createdAt: number
    updatedAt: number
}

export type RouteInput = Partial<Omit<MessagingRoute, 'id' | 'sensitive' | 'legacyRuleId' | 'createdAt' | 'updatedAt'>>

export interface SpecField { label: string; value: string; inline?: boolean }
export interface SpecAction { label: string; url: string }

export interface TemplateSpec {
    format: number
    title: string
    summary?: string
    body?: string
    fields?: SpecField[]
    actions?: SpecAction[]
    accent?: string
    issue?: { title?: string; body?: string; labels?: string[] }
    digest?: { title?: string; item?: string }
    webhook?: { includePayload?: boolean }
}

export interface SystemTemplate {
    key: string
    version: number
    name: string
    description: string
    eventScope: string[]
    spec: TemplateSpec
}

export interface OrgTemplate {
    id: string
    name: string
    description: string
    eventScope: string[]
    baseSystemKey: string
    baseSystemVersion: number
    latestVersion: number
    archived: boolean
    createdAt: number
    updatedAt: number
    systemUpdated: boolean
    systemLatestVersion: number
}

export interface TemplateVersionMeta {
    version: number
    note: string
    createdBy: string
    createdAt: number
}

export interface TemplateDetail {
    template: OrgTemplate | SystemTemplate
    spec: TemplateSpec
    version: number
    versions: TemplateVersionMeta[]
    system?: boolean
}

export interface TemplateError {
    field: string
    line: number
    col: number
    msg: string
}

export interface ProviderPreview {
    payload: unknown
    bytes: number
    warnings: string[]
}

export interface PreviewResult {
    errors: TemplateError[]
    view: Record<string, unknown>
    providers: Partial<Record<MessagingProvider, ProviderPreview>>
}

export interface MessagingParty { kind: string; id: string; label: string }

export interface MessagingEventRow {
    id: number
    uuid: string
    type: string
    category: string
    severity: MessagingSeverity
    sensitivity: 'normal' | 'sensitive'
    actor: MessagingParty
    subject: MessagingParty
    status: string
    createdAt: number
    deliveryCount: number
}

export interface MessagingDeliveryRow {
    id: number
    uuid: string
    eventId: number
    eventType: string
    routeId: string
    routeName: string
    connectionId: string
    connectionLabel: string
    provider: MessagingProvider
    kind: 'event' | 'digest' | 'test'
    status: DeliveryStatus
    reason: string
    attempts: number
    httpStatus: number
    error: string
    providerRef: string
    createdAt: number
    sentAt: number
}

export interface MemberIdentities {
    principalUuid: string
    label: string
    identities: Partial<Record<MessagingProvider, { externalId: string; displayName: string; source: string; verifiedAt: number }>>
}

export interface TestResult {
    targetId?: string
    provider: MessagingProvider
    ok: boolean
    error?: string
    httpStatus?: number
    providerRef?: string
}

export interface ConnectionInput {
    provider: 'teams' | 'discord' | 'google_chat' | 'jira' | 'webhook'
    label: string
    url?: string
    jira?: { siteUrl: string; email: string; apiToken: string; defaultProjectKey: string; defaultIssueType: string }
}

export const useMessaging = () => {
    const auth = useVdbAuthStore()

    const call = async <T>(path: string, init?: RequestInit): Promise<FetchResult<T>> => {
        try {
            const resp = await fetch(`${API_BASE}${path}`, {
                ...init,
                headers: { 'Content-Type': 'application/json', ...auth.authHeaders(), ...(init?.headers ?? {}) },
            })

            if (resp.status === 401) {
                auth.logout()

                return { error: `Session expired` }
            }
            let body: Record<string, unknown> | null = null
            if ((resp.headers.get(`content-type`) ?? ``).includes(`json`)) {
                try { body = await resp.json() as Record<string, unknown> } catch { body = null }
            }
            if (!resp.ok) {
                const msg = body && typeof body.error === `string` ? body.error : `HTTP ${resp.status}`

                return resp.status === 404 ? { notFound: true, error: msg } : { error: msg, data: body as T }
            }

            return { data: body as T }
        } catch (e) {
            return { error: e instanceof Error ? e.message : `Network error` }
        }
    }

    const send = <T>(method: string, path: string, body?: object): Promise<FetchResult<T>> =>
        call<T>(path, { method, body: body === undefined ? undefined : JSON.stringify(body) })

    return {
        catalogue: (): Promise<FetchResult<MessagingCatalogue>> => call(`/catalogue`),

        connections: (): Promise<FetchResult<{ connections: MessagingConnection[] }>> => call(`/connections`),
        createConnection: (input: ConnectionInput): Promise<FetchResult<{ connection: MessagingConnection; signingSecret?: string }>> =>
            send(`POST`, `/connections`, input),
        updateConnection: (id: string, patch: { label?: string; status?: 'active' | 'paused'; secret?: Record<string, string>; config?: Record<string, string> }):
            Promise<FetchResult<{ connection: MessagingConnection }>> => send(`PATCH`, `/connections/${encodeURIComponent(id)}`, patch),
        deleteConnection: (id: string): Promise<FetchResult<{ status: string }>> => send(`DELETE`, `/connections/${encodeURIComponent(id)}`),
        testConnection: (id: string, options?: TargetOptions): Promise<FetchResult<TestResult>> =>
            send(`POST`, `/connections/${encodeURIComponent(id)}/test`, { options: options ?? {} }),
        rotateSecret: (id: string): Promise<FetchResult<{ signingSecret: string; previousValidUntil: string }>> =>
            send(`POST`, `/connections/${encodeURIComponent(id)}/rotate-secret`, {}),

        routes: (): Promise<FetchResult<{ routes: MessagingRoute[] }>> => call(`/routes`),
        createRoute: (input: RouteInput): Promise<FetchResult<{ route: MessagingRoute }>> => send(`POST`, `/routes`, input),
        updateRoute: (id: string, input: RouteInput): Promise<FetchResult<{ route: MessagingRoute }>> =>
            send(`PATCH`, `/routes/${encodeURIComponent(id)}`, input),
        deleteRoute: (id: string): Promise<FetchResult<{ status: string }>> => send(`DELETE`, `/routes/${encodeURIComponent(id)}`),
        testRoute: (id: string): Promise<FetchResult<{ results: TestResult[] }>> => send(`POST`, `/routes/${encodeURIComponent(id)}/test`, {}),
        dryRun: (id: string, eventId: number): Promise<FetchResult<{ matched: boolean; reasons: string[]; previews: PreviewResult['providers'] }>> =>
            send(`POST`, `/routes/${encodeURIComponent(id)}/dry-run`, { eventId }),

        templates: (): Promise<FetchResult<{ system: SystemTemplate[]; templates: OrgTemplate[] }>> => call(`/templates`),
        template: (id: string): Promise<FetchResult<TemplateDetail>> => call(`/templates/${encodeURIComponent(id)}`),
        templateVersion: (id: string, v: number): Promise<FetchResult<TemplateVersionMeta & { spec: TemplateSpec }>> =>
            call(`/templates/${encodeURIComponent(id)}/versions/${v}`),
        createTemplate: (input: { name: string; description?: string; eventScope?: string[]; copyFrom?: string; spec?: TemplateSpec }):
            Promise<FetchResult<{ template: OrgTemplate }>> => send(`POST`, `/templates`, input),
        updateTemplate: (id: string, input: { name?: string; description?: string; eventScope?: string[]; spec?: TemplateSpec; note?: string }):
            Promise<FetchResult<{ template: OrgTemplate; errors?: TemplateError[] }>> => send(`PATCH`, `/templates/${encodeURIComponent(id)}`, input),
        restoreTemplate: (id: string, v: number): Promise<FetchResult<{ template: OrgTemplate }>> =>
            send(`POST`, `/templates/${encodeURIComponent(id)}/restore/${v}`, {}),
        deleteTemplate: (id: string, reassign = false): Promise<FetchResult<{ status: string; routes?: { id: string; name: string }[] }>> =>
            send(`DELETE`, `/templates/${encodeURIComponent(id)}${reassign ? `?reassign=system` : ``}`),
        preview: (input: { spec: TemplateSpec; eventType?: string; eventId?: number; providers?: MessagingProvider[] }): Promise<FetchResult<PreviewResult>> =>
            send(`POST`, `/templates/preview`, input),

        events: (q: { type?: string; category?: string; cursor?: string } = {}): Promise<FetchResult<{ events: MessagingEventRow[]; nextCursor: string }>> =>
            call(`/events?${new URLSearchParams(q as Record<string, string>).toString()}`),
        deliveries: (q: { routeId?: string; status?: string; cursor?: string } = {}): Promise<FetchResult<{ deliveries: MessagingDeliveryRow[]; nextCursor: string }>> =>
            call(`/deliveries?${new URLSearchParams(q as Record<string, string>).toString()}`),
        retryDelivery: (id: number): Promise<FetchResult<{ status: string }>> => send(`POST`, `/deliveries/${id}/retry`, {}),

        identities: (): Promise<FetchResult<{ members: MemberIdentities[] }>> => call(`/identities`),
        setIdentity: (principal: string, provider: MessagingProvider, externalId: string, displayName: string): Promise<FetchResult<{ status: string }>> =>
            send(`PUT`, `/identities/${encodeURIComponent(principal)}/${provider}`, { externalId, displayName }),
        deleteIdentity: (principal: string, provider: MessagingProvider): Promise<FetchResult<{ status: string }>> =>
            send(`DELETE`, `/identities/${encodeURIComponent(principal)}/${provider}`),
        autoLink: (): Promise<FetchResult<{ linked: number; providers: string[] }>> => send(`POST`, `/identities/auto-link`, {}),
    }
}
