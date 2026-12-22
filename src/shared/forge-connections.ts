// Forge connections: the shapes of /v1/integrations/forges (vdb-site
// docs/forge-connections.md, "Routes") and the pure rules the connect dialog
// draws from them. No network, no DOM.
import type { ForgeHost, ForgeKind, ForgeSupportLevel } from './forge'
import { forgeLabel, isForgeKind, normHost } from './forge'

export interface ForgeConnection {
    uuid: string
    connectionKey: number
    kind: ForgeKind
    host: string
    hostUrl: string
    apiBase: string
    authMode: 'app' | 'token' | string
    installationId?: number
    appId?: number
    appSlug?: string
    accountLogin: string
    accountType: 'User' | 'Organization' | string
    botLogin: string
    botUserId: number
    botEmail: string
    version: string
    status: 'active' | 'lost_access' | 'deleted' | string
    lastError?: string
    lastCheckedAt: number
    reposSyncedAt: number
    createdAt: number
    label: string
    prNoun: string
    capabilities: Record<string, ForgeSupportLevel>
    webhookUrl?: string
}

export interface ForgeConnectionsResponse {
    connections: ForgeConnection[]
    webhookBase: string
}

export interface ForgeProbeResult {
    ok: boolean
    host: string
    kind?: ForgeKind
    label?: string
    apiBase?: string
    version?: string
    capabilities?: Record<string, ForgeSupportLevel>
    reason?: string
    error?: string
}

export interface ForgeConnectInput {
    kind: ForgeKind
    host: string
    apiBase?: string
    token?: string
    accountLogin?: string
    appId?: number
    appSlug?: string
    privateKey?: string
    installationId?: number
}

export interface ForgeConnectResult {
    connection: ForgeConnection

    /** Shown once: the secret each webhook is signed with. */
    webhookSecret: string
}

/** The hosts a page may link to, from the tenant's live connections. */
export const forgeHostsOf = (conns: readonly ForgeConnection[] | null | undefined): ForgeHost[] =>
    (conns ?? []).filter(c => c.status !== 'deleted' && isForgeKind(c.kind)).map(c => ({ host: c.host, kind: c.kind }))

/** What the bot token must be allowed to do on each kind, in the forge's own words. */
export const FORGE_TOKEN_SCOPES: Record<Exclude<ForgeKind, 'github' | 'ghes'>, string[]> = {
    gitea: ['read:user', 'write:repository', 'write:issue', 'read:organization'],
    forgejo: ['read:user', 'write:repository', 'write:issue', 'read:organization'],
    gitlab: ['api', 'read_repository', 'write_repository'],
}

/** Where on the forge a person makes the bot's token. */
export const forgeTokenPage = (kind: ForgeKind, host: string): string | null => {
    const h = normHost(host)
    if (!h) return null
    if (kind === 'gitea' || kind === 'forgejo') return `https://${h}/user/settings/applications`
    if (kind === 'gitlab') return `https://${h}/-/user_settings/personal_access_tokens`
    if (kind === 'ghes') return `https://${h}/settings/apps/new`

    return null
}

export type ForgeConnectErrors = Partial<Record<'host' | 'token' | 'appId' | 'privateKey' | 'installationId' | 'accountLogin', string>>

const ACCOUNT = /^[A-Za-z0-9._-]{1,100}(\/[A-Za-z0-9._-]{1,100}){0,7}$/

/** What is wrong with the form, field by field; empty when it may be sent. */
export const validateForgeConnect = (v: ForgeConnectInput): ForgeConnectErrors => {
    const e: ForgeConnectErrors = {}
    const host = normHost(v.host)
    if (!host) e.host = 'Enter the host, such as git.example.com'
    else if (host === 'github.com') e.host = 'github.com connects through the Vulnesis GitHub App'
    if (v.accountLogin && !ACCOUNT.test(v.accountLogin.trim())) e.accountLogin = 'Use the organisation or group name as the forge shows it'
    if (v.kind === 'ghes') {
        if (!v.appId || v.appId <= 0) e.appId = 'Enter the App id from the App settings page'
        if (!v.installationId || v.installationId <= 0) e.installationId = 'Enter the installation id from the installation URL'
        if (!/-----BEGIN [A-Z ]*PRIVATE KEY-----/.test(v.privateKey ?? '')) e.privateKey = 'Paste the App private key (PEM)'
    } else if (!(v.token ?? '').trim()) {
        e.token = `Paste the ${forgeLabel(v.kind)} bot account's access token`
    }

    return e
}

/** The body POST /v1/integrations/forges takes: the host normalised, only the fields of its kind. */
export const forgeConnectBody = (v: ForgeConnectInput): ForgeConnectInput => {
    const base: ForgeConnectInput = { kind: v.kind, host: normHost(v.host) ?? v.host.trim() }
    if (v.apiBase?.trim()) base.apiBase = v.apiBase.trim()
    if (v.accountLogin?.trim()) base.accountLogin = v.accountLogin.trim()
    if (v.kind === 'ghes') return { ...base, appId: v.appId, appSlug: v.appSlug?.trim() || undefined, privateKey: v.privateKey, installationId: v.installationId }

    return { ...base, token: v.token?.trim() }
}

/** The status of a connection in words, and its tone. */
export const forgeConnStatus = (c: ForgeConnection): { text: string; tone: 'ok' | 'warn' | 'err' } => {
    if (c.status === 'lost_access') return { text: 'the token was refused: replace it', tone: 'err' }
    if (c.status === 'active' && c.lastError) return { text: `connected; last call failed: ${c.lastError}`, tone: 'warn' }
    if (c.status === 'active') return { text: 'connected', tone: 'ok' }

    return { text: c.status, tone: 'warn' }
}

export interface ForgeHookResult {
    created: string[]
    existing: string[]
    failed: Record<string, string>
    url: string
}

// ── people's own sign-in on a connection (vdb-site docs/forge-connections.md, "People") ──

export interface ForgeMe {
    oauthConfigured: boolean
    redirectUri: string
    linked: boolean
    login?: string
    email?: string
    linkedAt?: number
}

/** Marks a sign-in this browser started, so a redirect back with code and state is ours to finish. */
export const FORGE_OAUTH_PENDING_KEY = 'vx-forge-oauth-pending'

/** The code and state of a forge sign-in's redirect back to the integrations page, or null for any other visit. */
export const forgeOAuthReturn = (query: Record<string, unknown>, pending: string | null): { code: string; state: string } | null => {
    const code = typeof query.code === 'string' ? query.code : ''
    const state = typeof query.state === 'string' ? query.state : ''

    return code && state && pending ? { code, state } : null
}
