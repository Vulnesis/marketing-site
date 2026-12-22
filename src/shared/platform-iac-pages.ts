// Which Platform IaC kinds each console page edits, and what the page header's
// Platform IaC indicator shows for them (.repo/platform-iac-indicator.md).
//
// Keyed by the route pattern (`route.matched[0].path`) like PLAN_PAGES. The kind
// names are the schema names in config-schemas (src/shared/config-schemas-fixtures),
// the same ones VxAsCode and VxDownloadAsCode take. A page with no entry is not
// controlled by Platform IaC and shows no indicator; a page with an entry shows
// it, lit when one of its kinds has objects a pipeline owns and dimmed when not.
//
// Backend: GET /v1/config/drift-protection answers `{ enabled, managed }`. Drift
// protection OFF: the indicator is advisory. ON: the server refuses a console
// write to a managed kind with 409 `managed_by_platform_iac`, and the page is
// read only here.
import { DOCS, platformIacKindDocs } from '@/shared/docs-links'

export const IAC_KINDS: Record<string, string[]> = {
    // Policy
    '/resolve/quality-gate': [`QualityGate`],
    '/resolve/jail': [`JailPolicy`, `JailExemption`],
    '/resolve/package-firewall-rules': [`PackageFirewallPolicy`],
    '/resolve/package-firewall-lists': [`PackageList`],
    '/resolve/ai-firewall-models': [`AiFirewallPolicy`, `AiProvider`],
    '/resolve/ai-firewall-agents': [`AiGovernanceList`],
    '/resolve/risk-strategy': [`RiskStrategy`],
    '/resolve/triage-policy': [`RemediationPolicy`],
    '/resolve/suppression-policies': [`Suppression`],
    '/resolve/ssvc': [`SsvcPolicy`],
    '/resolve/compliance-targets': [`ComplianceTarget`],
    '/resolve/malware-verdicts': [`MalwareIoc`],
    '/resolve/virtual-patching': [`DetectionRuleFeed`],
    '/resolve/sensor-provisioning': [`RuntimeSensorPolicy`],
    '/resolve/api-specs': [`ApiSpecSource`],
    '/resolve/campaigns': [`Campaign`],
    '/resolve/campaigns/new': [`Campaign`],
    '/resolve/campaigns/:uuid': [`Campaign`],
    '/resolve/repository': [`RepositorySettings`],

    // Connections and access
    '/resolve/registries': [`RegistryConnection`],
    '/resolve/integrations': [`GitHubInstallation`, `ForgeConnection`, `WizConnection`, `AwsConnection`, `AwsAccount`, `CloudSensors`],
    '/resolve/vault': [`VaultEntry`],
    '/resolve/members': [`Member`, `ServiceAccount`],
    '/resolve/account': [`Organization`],
    '/resolve/messaging': [`MessagingConnection`, `MessagingRoute`, `MessagingTemplate`],
    '/resolve/messaging-route': [`MessagingRoute`],
    '/resolve/messaging-template': [`MessagingTemplate`],

    // Compliance reports: each embeds the organisation's malware indicators (MalwareIocManager)
    '/resolve/eu-ai-act': [`MalwareIoc`],
    '/resolve/nist-ai-rmf': [`MalwareIoc`],
    '/resolve/iso-42001': [`MalwareIoc`],
    '/resolve/owasp-top-10': [`MalwareIoc`],
    '/resolve/pci-dss': [`MalwareIoc`],
    '/resolve/coverage': [`MalwareIoc`],
    '/resolve/exposure': [`MalwareIoc`],
    '/resolve/eu-cra': [`MalwareIoc`],
    '/resolve/iso-27001': [`MalwareIoc`],
    '/resolve/owasp-dsomm': [`MalwareIoc`],

    // Publishing
    '/resolve/tea/publish': [`TeaProduct`, `TeaComponent`, `TeaCollection`, `TeaAccessPolicy`],

    // Software Factory and Belai
    '/resolve/factory-settings': [`FactorySettings`, `ScannerProfile`, `FactoryManagedOrg`, `NotificationDefaults`],
    '/resolve/factory-budgets': [`FactoryBudget`],
    '/resolve/factory-repos': [`FactoryManagedOrg`, `RepositorySettings`],
    '/resolve/factory-workflows': [`FactoryWorkflow`, `FactorySchedule`, `FactoryTrigger`],
    '/resolve/belai-library': [`AgentProfile`, `Crew`, `LibraryItem`],
    '/resolve/belai-hosts': [`SandboxLaunchProfile`, `SandboxEgressPolicy`],

    // Guardian
    '/resolve/guardian': [`SavedSearch`],
    '/resolve/guardian/rules': [`DetectionRule`],
    '/resolve/guardian/triggers': [`AlertTrigger`],
    '/resolve/guardian/sends': [`ScheduledReport`],
    '/resolve/guardian/sources': [`LogSource`],
    '/resolve/guardian/workflows': [`FactoryWorkflow`],
}

/** The kinds a console page edits, or an empty list when Platform IaC does not control it. */
export const iacKindsFor = (pattern: string | undefined): string[] =>
    (pattern ? IAC_KINDS[pattern] : undefined) ?? []

/** One entry of GET /v1/config/drift-protection `managed`: a kind a pipeline owns objects of. */
export interface ManagedKind {
    kind: string

    /** `terraform` or `gitops:<repo>`. */
    manager: string
    count: number
    sourceRef?: string
}

/** The answer of GET /v1/config/drift-protection. */
export interface DriftProtectionState {
    enabled: boolean
    managed: ManagedKind[]
}

/**
 * hidden: the page has no Platform IaC kinds, so no indicator.
 * unlit: it has, and no object of them is managed.
 * advisory: managed, Drift protection off; changes here may be overwritten.
 * enforced: managed, Drift protection on; the server refuses console writes.
 */
export type IacIndicatorState = `hidden` | `unlit` | `advisory` | `enforced`

export interface IacView {
    state: IacIndicatorState
    kinds: string[]

    /** The page is IaC capable (has kinds), whether or not anything is managed. */
    capable: boolean

    /** Any of the page's kinds has objects a pipeline owns. */
    managed: boolean

    /** Managed and Drift protection on: writes are refused and the page is read only. */
    locked: boolean

    /** Only the page's managed kinds, in the order the page lists its kinds. */
    managers: ManagedKind[]

    /** The distinct managers (`Terraform`, `GitOps · repo`), for the tooltip. */
    managerNames: string[]
}

const GITOPS_PREFIX = `gitops:`

/** `Terraform`, or `GitOps · <repo>`. Same text as managerLabel in config-as-code. */
export const iacManagerName = (manager: string): string => {
    if (manager === `terraform`) return `Terraform`
    if (manager.startsWith(GITOPS_PREFIX)) return `GitOps · ${manager.slice(GITOPS_PREFIX.length)}`

    return manager
}

/** The state of a page's indicator from its kinds and the drift-protection answer. */
export const iacViewFor = (kinds: string[], managed: ManagedKind[], enabled: boolean): IacView => {
    const capable = kinds.length > 0
    const mine = managed.filter(m => kinds.includes(m.kind) && m.count !== 0)
    const isManaged = mine.length > 0
    const locked = isManaged && enabled
    const state: IacIndicatorState = !capable ? `hidden` : !isManaged ? `unlit` : locked ? `enforced` : `advisory`
    const names: string[] = []

    for (const m of mine) {
        const n = iacManagerName(m.manager)

        if (!names.includes(n)) names.push(n)
    }

    return { state, kinds, capable, managed: isManaged, locked, managers: mine, managerNames: names }
}

const MANAGED_PREFIX = `Managed by Platform IaC`

/** The tooltip for each lit state; the manager names are joined with a comma. */
export const iacTooltip = (view: IacView): string => {
    if (view.state === `unlit`) return `Not managed by Platform IaC`
    if (view.state === `hidden`) return ``

    const who = view.managerNames.join(`, `)
    const head = who ? `${MANAGED_PREFIX} (${who}).` : `${MANAGED_PREFIX}.`

    return view.state === `enforced`
        ? `${head} Drift protection is on: change these settings in code.`
        : `${head} Drift protection is off, so changes here may be overwritten at the next apply.`
}

/** The docs links for a menu: the Platform IaC overview, then one page per kind. */
export const iacDocsLinks = (kinds: string[]): Array<{ label: string; href: string }> => {
    const links = [{ label: `Platform IaC overview`, href: DOCS.platformIac }]

    for (const kind of kinds) {
        const href = platformIacKindDocs(kind)

        if (href) links.push({ label: kind, href })
    }

    return links
}

/** The 409 the server answers a console write with when Drift protection is on and the kind is managed. */
export const MANAGED_BY_PLATFORM_IAC = `managed_by_platform_iac`

export interface IacRefusal {
    kind: string
    manager: string
    message: string
}

const FALLBACK_REFUSAL = `This is managed by Platform IaC and Drift protection is on. Change it in code, or an organisation admin can turn Drift protection off.`

/** The refusal in an error body, or null when the body is anything else. */
export const iacRefusalFrom = (status: number, body: unknown): IacRefusal | null => {
    if (status !== 409 || typeof body !== `object` || body === null) return null

    const b = body as { error?: unknown; kind?: unknown; manager?: unknown; message?: unknown }

    if (b.error !== MANAGED_BY_PLATFORM_IAC) return null

    return {
        kind: typeof b.kind === `string` ? b.kind : ``,
        manager: typeof b.manager === `string` ? b.manager : ``,
        message: typeof b.message === `string` && b.message ? b.message : FALLBACK_REFUSAL,
    }
}

/** Who may switch Drift protection: an organisation owner or admin (the PUT is refused for anyone else). */
export const canSwitchDriftProtection = (role: string | null | undefined): boolean => role === `owner` || role === `admin`
