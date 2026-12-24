// An organisation's own logins to paid container registries
// (/v1/integrations/registries; vdb-site docs/registry-connections.md).
//
// The login is checked with the registry before vdb-site stores it, it lives in
// the secrets vault, and it is never read back. The crawler never receives it:
// vdb-site mints a registry token for one image this organisation uses, scoped
// by the registry to that one repository. These rules only shape the form and
// the words; every decision is the server's.

/** A registry an organisation can connect. Byte copy of vdb-site's providers.json. */
export interface RegistryProvider {
    id: string
    name: string
    host: string
    catalogue: string
    tenantNamespace: boolean
    namespaceLabel?: string
    usernameLabel?: string
    passwordLabel: string
    fixedUsername?: string
    docs: string

    /** The day the vendor closed the registry: no new login, but one from before can be removed. */
    ended?: string
}

/** A provider with this organisation's connection, as GET /integrations/registries sends it. */
export interface RegistryConnectionView extends RegistryProvider {
    connected: boolean
    namespace?: string
    username?: string
    lastVerifiedAt: number | null
    lastError: string | null
}

export interface RegistryConnectInput {
    username: string
    password: string
    namespace: string
}

export interface RegistryConnectBody {
    username: string
    password: string
    namespace: string
}

// import.meta.glob reads the JSON without a default import, which tsc refuses for this repo's config.
export const REGISTRY_PROVIDERS: RegistryProvider[] = (Object.values(
    // Vite needs plain string literals in import.meta.glob.
    import.meta.glob('./registry-providers.json', { eager: true, import: 'default' }),
)[0] ?? []) as RegistryProvider[]

const NAMESPACE_RE = /^[a-z0-9][a-z0-9._-]{0,127}$/

/**
 * The body to send, or the first thing missing. The server checks again and
 * then asks the registry; this only stops an empty form being sent.
 */
export const registryConnectBody = (p: RegistryProvider, v: RegistryConnectInput): { body: RegistryConnectBody } | { error: string } => {
    const username = p.fixedUsername ?? v.username.trim()
    const password = v.password.trim()
    const namespace = v.namespace.trim().toLowerCase()
    if (username === ``) return { error: `${p.usernameLabel ?? `Username`} is required` }
    if (password === ``) return { error: `${p.passwordLabel} is required` }
    if (p.tenantNamespace && !NAMESPACE_RE.test(namespace)) {
        return { error: `${p.namespaceLabel ?? `Namespace`} is required: the path ${p.host} serves your images under` }
    }

    return { body: { username, password, namespace: p.tenantNamespace ? namespace : `` } }
}

export type RegistryTone = `ok` | `warn` | `muted`

/** What a row says about its connection, as a word and a tone (never colour alone). */
export const registryStatus = (v: RegistryConnectionView): { tone: RegistryTone; label: string } => {
    if (!v.connected) return { tone: `muted`, label: `Not connected` }
    if (v.ended) return { tone: `muted`, label: `Service ended` }
    if (v.lastError) return { tone: `warn`, label: `Needs attention` }

    return { tone: `ok`, label: `Connected` }
}

/** Where this organisation's images live on the registry, as its FROM lines name them. */
export const registryImagePath = (v: RegistryConnectionView): string =>
    v.tenantNamespace ? `${v.host}/${v.namespace || `<${(v.namespaceLabel ?? `namespace`).toLowerCase()}>`}/<image>` : `${v.host}/<image>`

/** The providers in the order the server lists them, with no connection where it sent none. A closed registry is there only while it is connected. */
export const registryRows = (views: RegistryConnectionView[] | null | undefined): RegistryConnectionView[] => {
    const byId = new Map((views ?? []).map(v => [v.id, v]))

    return REGISTRY_PROVIDERS
        .map(p => byId.get(p.id) ?? { ...p, connected: false, lastVerifiedAt: null, lastError: null })
        .filter(v => !v.ended || v.connected)
}
