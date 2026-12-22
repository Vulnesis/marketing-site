// Platform IaC from the console: "Download as code" and "Managed as code".
//
// The config engine on vdb-site (/v1/config/*, api/internal/handler/config_engine.go)
// renders any kind it applies as a YAML document, a Terraform file or a CLI script.
// A saved object is read with GET /config/export?kind=&name=&format=; a form that
// is not saved yet is sent as a document to POST /config/export?format=, so the
// file matches what Save would store. Both need an owner or admin.
//
// Ownership (who declared an object as code) lives in ConfigManagedObject. The
// engine does not serve it to the console yet; fetchConfigOwnership reads the
// route proposed for it and treats any failure as "not managed", so the badge
// stays hidden until the route ships.
import type { QualityGateConfig, useVdbAuthStore } from '@/stores/vdb-auth'
import { formatApiError } from '@/stores/vdb-auth'

export const CONFIG_API = `/api/site/v1/config`

/** The document apiVersion every kind carries (configschemas.APIVersion). */
export const CONFIG_API_VERSION = `vulnetix.com/v1`

export type ConfigFormat = `yaml` | `hcl` | `sh`

export interface ConfigFormatOption {
    format: ConfigFormat
    label: string
    hint: string
    ext: string
    mime: string
    icon: string
}

// The extensions and media types follow render.go (FileExtension, ContentType).
export const CONFIG_FORMATS: ConfigFormatOption[] = [
    { format: `yaml`, label: `YAML`, hint: `For vulnesis config apply or a GitOps repo`, ext: `yaml`, mime: `application/yaml`, icon: `mdi-file-code-outline` },
    { format: `hcl`, label: `Terraform HCL`, hint: `Resources for the Vulnesis Terraform provider`, ext: `tf`, mime: `text/plain`, icon: `mdi-terraform` },
    { format: `sh`, label: `CLI script`, hint: `A bash script that applies it with the CLI`, ext: `sh`, mime: `text/x-shellscript`, icon: `mdi-console` },
]

export const configFormat = (format: ConfigFormat): ConfigFormatOption =>
    CONFIG_FORMATS.find(f => f.format === format) ?? CONFIG_FORMATS[0]

/**
 * How much of a document an export shows (the engine's `detail` query).
 * Minimal: only the fields that differ from the schema's defaults.
 * Advanced: every field the schema gives a default, so the file lists the knobs.
 */
export type ConfigDetail = `minimal` | `advanced`

export interface ConfigDetailOption {
    detail: ConfigDetail
    label: string
}

export const CONFIG_DETAILS: ConfigDetailOption[] = [
    { detail: `minimal`, label: `Minimal` },
    { detail: `advanced`, label: `Advanced` },
]

/** A format at a detail: the rows of the Download as code menu. The CLI script has no detail (it carries the minimal YAML). */
export interface ConfigVariant {
    format: ConfigFormat
    detail?: ConfigDetail
}

export const CONFIG_VARIANTS: ConfigVariant[] = [
    { format: `yaml`, detail: `minimal` },
    { format: `yaml`, detail: `advanced` },
    { format: `hcl`, detail: `minimal` },
    { format: `hcl`, detail: `advanced` },
    { format: `sh`, detail: `minimal` },
]

/** `yaml-minimal`, the key a variant has in a data-test attribute. */
export const variantKey = (v: ConfigVariant): string => `${v.format}-${v.detail ?? `minimal`}`

/**
 * `<kind>-<name>.<yaml|tf|sh>`, the name the browser saves the export under. An
 * advanced export adds `-advanced` to the name, and a kind-wide one (no name)
 * is `<kind>-all`.
 */
export const configFileName = (kind: string, name: string, format: ConfigFormat, detail?: ConfigDetail): string =>
    `${kind}-${name || `all`}${detail === `advanced` ? `-advanced` : ``}.${configFormat(format).ext}`

export type ConfigValue = string | number | boolean | ConfigValue[] | { [key: string]: ConfigValue }

export type ConfigSpec = { [key: string]: ConfigValue }

export interface ConfigDocument {
    apiVersion: string
    kind: string
    metadata: { name: string; labels?: Record<string, string>; annotations?: Record<string, string> }
    spec: ConfigSpec
}

/** The metadata.name of every singleton kind (config.SingletonName). */
export const SINGLETON_NAME = `default`

// ── kind mappers ─────────────────────────────────────────────────────────────

/**
 * The QualityGate document for a quality gate form. The schema has no nulls: a
 * control left at Not enforced is left out, which is what leaves the CLI flag in
 * charge. The paths are qualityGateFields in vdb-site's config/qualitygate.go.
 */
export const qualityGateDocument = (cfg: QualityGateConfig): ConfigDocument => {
    const spec: ConfigSpec = {}

    if (cfg.severity !== null) spec.severity = cfg.severity
    if (cfg.exploits !== null) spec.exploits = cfg.exploits
    if (cfg.blockMalware !== null) spec.blockMalware = cfg.blockMalware
    if (cfg.blockUnpinned !== null) spec.blockUnpinned = cfg.blockUnpinned
    if (cfg.cooldown !== null) spec.cooldownDays = cfg.cooldown
    if (cfg.versionLag !== null) spec.versionLag = cfg.versionLag

    const eol: ConfigSpec = {
        severities: {
            nextQuarter: cfg.eolNextQuarterSeverity,
            thisQuarter: cfg.eolThisQuarterSeverity,
            within30Days: cfg.eolWithin30DaysSeverity,
            retired: cfg.eolRetiredSeverity,
        },
    }

    if (cfg.blockEol !== null) eol.block = cfg.blockEol
    spec.eol = eol

    const autofix: ConfigSpec = {}

    if (cfg.scaAutofixStrategy !== null) autofix.strategy = cfg.scaAutofixStrategy
    if (cfg.scaAutofixMaxMajorBump !== null) autofix.maxMajorBump = cfg.scaAutofixMaxMajorBump
    if (Object.keys(autofix).length) spec.scaAutofix = autofix

    return { apiVersion: CONFIG_API_VERSION, kind: `QualityGate`, metadata: { name: SINGLETON_NAME }, spec }
}

// ── export ───────────────────────────────────────────────────────────────────

type Auth = Pick<ReturnType<typeof useVdbAuthStore>, `authHeaders` | `logout`>

export interface ConfigExportRequest {
    kind: string

    /** metadata.name. Empty exports every object of the kind. */
    name: string
    format: ConfigFormat

    /** Minimal or advanced; left out the engine renders the documents as stored. */
    detail?: ConfigDetail

    /** An unsaved form as a document, or as the several documents it spans. When set the draft is rendered, not the stored object. */
    draft?: ConfigDocument | ConfigDocument[] | null

    /**
     * A route that renders the stored objects itself, in place of GET /config/export
     * (the factory settings page's /factory/settings, which renders its three kinds
     * together). It takes `format` and `detail` like the engine's.
     */
    source?: string
}

export interface ConfigExportResult {
    text?: string
    error?: string
}

interface ConfigErrorBody {
    error?: string
    message?: string
    problems?: Array<{ message?: string }>
}

const errorText = async (resp: Response, fallback: string): Promise<string> => {
    const body = await resp.json().catch(() => ({})) as ConfigErrorBody
    const problems = (body.problems ?? []).map(p => p.message).filter((m): m is string => !!m)

    if (problems.length) return `${body.error ?? fallback}: ${problems.join(`; `)}`
    if (resp.status === 403) return body.error ?? `Only an owner or admin can export configuration.`

    return formatApiError(body, fallback)
}

/** The rendered file for one object, or for a draft of it. */
export const exportConfig = async (auth: Auth, req: ConfigExportRequest): Promise<ConfigExportResult> => {
    const draft = req.draft ? (Array.isArray(req.draft) ? req.draft : [req.draft]) : null

    const query = new URLSearchParams(draft || req.source ? {} : { kind: req.kind, ...(req.name ? { name: req.name } : {}) })

    query.set(`format`, req.format)
    if (req.detail) query.set(`detail`, req.detail)

    const url = `${!draft && req.source ? req.source : `${CONFIG_API}/export`}?${query}`

    try {
        const resp = await fetch(url, draft
            ? { method: `POST`, headers: { 'Content-Type': `application/json`, ...auth.authHeaders() }, body: JSON.stringify({ documents: draft }) }
            : { headers: auth.authHeaders() })

        if (resp.status === 401) {
            auth.logout()

            return { error: `Session expired` }
        }
        if (!resp.ok) return { error: await errorText(resp, `The export failed`) }

        const text = await resp.text()

        // A kind with nothing stored renders as an empty stream, so there is no file to give.
        if (!text.trim()) return { error: `Nothing is saved yet to export. Save first, or export the unsaved form.` }

        return { text }
    } catch (e) {
        return { error: e instanceof Error ? e.message : `Network error` }
    }
}

/** Hands the browser a file to save. Does nothing outside a browser. */
export const saveConfigFile = (filename: string, text: string, mime: string): void => {
    if (typeof document === `undefined` || typeof URL === `undefined` || typeof URL.createObjectURL !== `function`) return

    const url = URL.createObjectURL(new Blob([text], { type: `${mime};charset=utf-8` }))
    const a = document.createElement(`a`)

    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 0)
}

// ── kinds ────────────────────────────────────────────────────────────────────

// The kinds a server applies change only on a deploy, so one read per page load serves every page.
let kindsRead: Promise<string[]> | null = null

const readKinds = async (auth: Auth): Promise<string[]> => {
    try {
        const resp = await fetch(`${CONFIG_API}/kinds`, { headers: auth.authHeaders() })

        if (!resp.ok) return []

        const body = await resp.json() as { kinds?: Array<{ kind?: string }> }

        return (body.kinds ?? []).map(k => k.kind).filter((k): k is string => !!k)
    } catch {
        return []
    }
}

/**
 * Whether the engine applies (and so exports) a kind. A page whose kind has not
 * shipped keeps its own export until this turns true. A failed read is not
 * cached, so the next page tries again.
 */
export const configKindAvailable = async (auth: Auth, kind: string): Promise<boolean> => {
    kindsRead ??= readKinds(auth)

    const kinds = await kindsRead

    if (!kinds.length) kindsRead = null

    return kinds.includes(kind)
}

/** Test hook: forget the kinds read. */
export const resetConfigKinds = (): void => {
    kindsRead = null
}

// ── ownership ────────────────────────────────────────────────────────────────

/** One ConfigManagedObject row as config.Ownership serialises it. */
export interface ConfigOwnership {
    kind: string
    name: string

    /** `terraform`, `console` or `gitops:<repo>`. */
    manager: string
    sourceRef?: string

    /** Unix ms. */
    appliedAt?: number
    appliedBy?: string
}

const GITOPS_PREFIX = `gitops:`

/** True for an object a pipeline owns, where a console edit is overwritten by the next apply. */
export const managedAsCode = (o: ConfigOwnership | null | undefined): o is ConfigOwnership =>
    !!o && (o.manager === `terraform` || o.manager.startsWith(GITOPS_PREFIX))

/** `Terraform`, or `GitOps` with its repository. */
export const managerLabel = (manager: string): string => {
    if (manager === `terraform`) return `Terraform`
    if (manager.startsWith(GITOPS_PREFIX)) return `GitOps · ${manager.slice(GITOPS_PREFIX.length)}`

    return manager
}

/**
 * Who owns one object, or null when nobody declared it as code. Reads the
 * proposed GET /config/ownership?kind=&name= ({ objects: Ownership[] }); until
 * that route exists every answer is a 404 and this returns null.
 */
export const fetchConfigOwnership = async (auth: Auth, kind: string, name: string): Promise<ConfigOwnership | null> => {
    try {
        const resp = await fetch(`${CONFIG_API}/ownership?${new URLSearchParams({ kind, name })}`, { headers: auth.authHeaders() })

        if (!resp.ok) return null

        const body = await resp.json() as { objects?: ConfigOwnership[] }

        return (body.objects ?? []).find(o => o.kind === kind && o.name === name) ?? null
    } catch {
        return null
    }
}

/**
 * Every object of a kind that someone declared as code, for a page that lists
 * many objects of one kind (package lists, messaging routes). Reads
 * GET /config/ownership?kind=; any failure is an empty list.
 */
export const fetchKindOwnership = async (auth: Auth, kind: string): Promise<ConfigOwnership[]> => {
    try {
        const resp = await fetch(`${CONFIG_API}/ownership?${new URLSearchParams({ kind })}`, { headers: auth.authHeaders() })

        if (!resp.ok) return []

        const body = await resp.json() as { objects?: ConfigOwnership[] }

        return (body.objects ?? []).filter(o => o.kind === kind)
    } catch {
        return []
    }
}

// ── clipboard ────────────────────────────────────────────────────────────────

/** Copies text to the clipboard. False when the browser refuses or has no clipboard. */
export const copyConfigText = async (text: string): Promise<boolean> => {
    try {
        if (typeof navigator === `undefined` || !navigator.clipboard?.writeText) return false

        await navigator.clipboard.writeText(text)

        return true
    } catch {
        return false
    }
}
