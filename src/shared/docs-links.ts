// Every link the site makes into the product docs at docs.vulnes.is.
//
// The docs live on one host, split into segments (one per product). A page's
// URL is /<segment>/<section>/<page>/, and a segment's home is /<segment>/.
// Write a docs link once, here, and read it from everywhere else, so a page
// that moves in platform-docs is fixed in one place.
//
// docs-links.test.ts checks every path below against docs-slugs.json, a
// snapshot of the platform-docs page list (regenerate it with
// `node scripts/docs-slugs.mjs`).

export const DOCS_BASE = 'https://docs.vulnes.is'

/**
 * A docs URL from a segment and an optional page path inside it.
 * docsUrl('sca') → https://docs.vulnes.is/sca/
 * docsUrl('sca', 'reachability/overview') → https://docs.vulnes.is/sca/reachability/overview/
 * A segment given as a full path ('/sca/autofix/fix/') is used as is.
 */
export function docsUrl(segment: string, path = ''): string {
    const [joined, hash = ''] = `${segment}/${path}`.split('#')
    const base = joined.split('/').filter(Boolean).join('/')

    return `${DOCS_BASE}/${base ? `${base}/` : ''}${hash ? `#${hash}` : ''}`
}

/** The path part of a docs URL, for the slug check: '/sca/reachability/overview/'. */
export const docsPath = (url: string): string => url.replace(DOCS_BASE, '').split('#')[0]

// Paths on docs.vulnes.is, keyed by product or topic. The first block is one
// entry per product (its segment home or most specific page); the second holds
// the deeper pages the site links to.
export const DOCS_PATHS = {
    // Products
    home: '/',
    sast: '/sast/',
    sca: '/sca/',
    secrets: '/secrets/',
    iac: '/iac-scanning/',
    containers: '/sca/containers/containers/',
    license: '/sca/license/license/',
    malware: '/malware/',
    sbom: '/sbom/',
    aibom: '/sbom/aibom/overview/',
    cbom: '/sbom/cbom/overview/',
    attestation: '/attestation/',
    cli: '/cli/',
    ciCd: '/cli/ci-cd/overview/',
    mcp: '/mcp-server/',
    aiFirewall: '/ai-firewall/',
    onprem: '/onprem/',
    packageFirewall: '/package-firewall/',
    browserExtension: '/browser-extension/',
    vscode: '/vscode/',
    tea: '/tea/',
    pix: '/strix/',
    softwareFactory: '/software-factory/',
    qualityGates: '/quality-gates/',
    jail: '/quality-gates/jail/how-jail-works/',
    compliance: '/compliance/',
    siem: '/siem/',
    accessBroker: '/organization/security/access-broker/',
    nonHuman: '/organization/security/non-human-identities/',
    secretShield: '/organization/security/secret-shield/',
    virtualPatching: '/virtual-patching/',
    campaigns: '/vulnerability-management/campaigns/campaigns/',
    risk: '/vulnerability-management/prioritisation/risk-strategies/',
    attackSurface: '/vulnerability-management/prioritisation/internet-exposure/',
    vulnManagement: '/vulnerability-management/',
    vex: '/vex/',
    vdbApi: '/vdb-api/',
    organization: '/organization/',
    platformIac: '/platform-iac/',
    platformIacExport: '/platform-iac/cli/export/',
    platformIacApply: '/platform-iac/cli/apply/',
    platformIacTerraform: '/platform-iac/terraform/',
    accessRuleKind: '/platform-iac/kinds/access-rule/',
    platformIacConfigApi: '/platform-iac/reference/config-api/',
    cloudSecurity: '/cloud-security/',

    // Pages
    cliInstall: '/cli/get-started/install/',
    cliQuickstart: '/cli/get-started/quickstart/',
    cliAuth: '/cli/authentication/overview/',
    githubActions: '/cli/ci-cd/github-actions/',
    githubRules: '/cli/github-rules/overview/',
    gha: '/cli/commands/gha/',
    ghaPublish: '/cli/commands/gha-publish/',
    ghaAuditAction: '/cli/github-actions/gha-audit/',
    ghaWorkflowsAction: '/cli/github-actions/gha-workflows/',
    ghaActionsAction: '/cli/github-actions/gha-actions/',
    ghaSettingsAction: '/cli/github-actions/gha-settings/',
    ghaOrgAction: '/cli/github-actions/gha-org/',
    ghaUploadAction: '/cli/github-actions/gha-upload/',
    ghaStatusAction: '/cli/github-actions/gha-status/',
    githubPublishAction: '/cli/github-actions/github-publish/',
    githubAdvisoriesAction: '/cli/github-actions/github-advisories/',
    granularActions: '/cli/ci-cd/granular-actions/',
    actionsLockfile: '/cli/ci-cd/actions-lockfile/',
    attestAction: '/attestation/github-actions/attest/',
    attestVerify: '/attestation/verify/attest-verify/',
    teaReleaseAction: '/tea/github-actions/tea-release/',
    malscanAction: '/malware/github-actions/malscan/',
    gitlabCi: '/cli/ci-cd/gitlab-ci/',
    bitbucket: '/cli/ci-cd/bitbucket/',
    azureDevops: '/cli/ci-cd/azure-devops/',
    sastFlags: '/sast/reference/flags/',
    sastCustomRules: '/sast/guides/custom-rules/',
    sastRules: '/sast/rules/',
    scaFlags: '/sca/reference/flags/',
    scaAutofix: '/sca/autofix/how-fixes-apply/',
    scaAutofixStrategies: '/sca/autofix/strategies/',
    reachability: '/sca/reachability/overview/',
    reachabilityOutput: '/sca/reachability/output/',
    secretsFlags: '/secrets/reference/flags/',
    iacFlags: '/iac-scanning/reference/flags/',
    malwareQuickstart: '/malware/get-started/quickstart/',
    malwareSubmitFile: '/malware/guides/submit-a-file/',
    malwareVerdicts: '/malware/guides/verdicts/',
    malwareFlags: '/malware/reference/flags/',
    malwareCuration: '/malware/guides/curation/',
    suppression: '/vex/suppression/ignore-rules/',
    onpremSandbox: '/onprem/components/sandbox/',
    onpremHardware: '/onprem/get-started/hardware/',
    vdbApiQuickstart: '/vdb-api/get-started/quickstart/',
    vdbCli: '/vdb-api/cli/commands/',
    vdbEndpoints: '/vdb-api/reference/endpoints/',
    mcpQuickstart: '/mcp-server/get-started/quickstart/',
    mcpClients: '/mcp-server/clients/overview/',
    mcpTools: '/mcp-server/reference/tools/',
    aiFirewallQuickstart: '/ai-firewall/get-started/quickstart/',
    aiFirewallPolicy: '/ai-firewall/policy/overview/',
    aiFirewallNonces: '/ai-firewall/reference/nonces/',
    aiFirewallTools: '/ai-firewall/policy/tools/',
    aiFirewallLimitations: '/ai-firewall/policy/limitations/',
    aiFirewallClients: '/ai-firewall/clients/overview/',
    aiFirewallLogs: '/ai-firewall/operations/logs/',
    aiFirewallInventory: '/ai-firewall/operations/inventory/',
    packageFirewallQuickstart: '/package-firewall/get-started/quickstart/',
    packageFirewallGo: '/package-firewall/clients/go/',
    packageFirewallSettings: '/package-firewall/policy/settings/',
    packageFirewallLists: '/package-firewall/curation/lists/',
    packageFirewallLog: '/package-firewall/operations/decision-log/',
    vscodeInstall: '/vscode/get-started/install/',
    vscodeEditors: '/vscode/editors/supported-editors/',
    vscodeNotYet: '/vscode/reference/not-available-yet/',
    pixInstall: '/strix/get-started/install/',
    pixTroubleshooting: '/strix/get-started/troubleshooting/',
    pixRepositoryFiles: '/strix/reference/repository-files/',
    pixSessionContext: '/strix/hooks/session-context/',
    pixDependencyGuard: '/strix/hooks/dependency-guard/',
    sandboxEgress: '/keleustes/sandboxes/egress/',
    pixSandboxes: '/keleustes/sandboxes/overview/',
    factorySandboxes: '/keleustes/sandboxes/managing-sandboxes/',
    pixCalls: '/strix/calls/voice-calls/',
    teaConsume: '/tea/consume/catalogues-and-auth/',
    teaConformance: '/tea/reference/conformance/',
    teaPublisher: '/tea/publisher/object-model/',
    qualityGate: '/quality-gates/gate/settings/',
    eolPolicy: '/quality-gates/gate/eol-policy/',
    jailExemptions: '/quality-gates/jail/exemptions/',
    complianceCreate: '/compliance/get-started/create-a-report/',
    complianceAi: '/compliance/frameworks/ai-governance/',
    complianceStandards: '/compliance/frameworks/security-standards/',
    complianceCoverage: '/compliance/frameworks/coverage-and-exposure/',
    siemSearch: '/siem/search/syntax/',
    siemRules: '/siem/detection/rules/',
    siemSigma: '/siem/detection/sigma/',
    siemAlerts: '/siem/alerts/alerts/',
    siemReports: '/siem/alerts/scheduled-reports/',
    siemSources: '/siem/sources/events/',
    sensor: '/virtual-patching/runtime/sensor/',
    sensorPaths: '/virtual-patching/get-started/choose-a-sensor-path/',
    virtualPatchingFeeds: '/virtual-patching/feeds/detection-rule-feeds/',
    defend: '/virtual-patching/defend/command/',
    triage: '/vulnerability-management/findings/triage/',
    suppressions: '/vulnerability-management/findings/suppressions/',
    remediationPolicy: '/vulnerability-management/prioritisation/remediation-policy/',
    repositories: '/vulnerability-management/scope/repositories/',
    assets: '/vulnerability-management/scope/asset-relationships/',
    vexSources: '/platform-iac/guides/vex-sources/',
    members: '/organization/people/members-and-roles/',
    apiKeys: '/organization/people/service-accounts-and-api-keys/',
    secretsVault: '/organization/security/secrets-vault/',
    integrations: '/organization/integrations/integrations/',
    messaging: '/organization/integrations/messaging/',
    notifications: '/organization/integrations/notifications/',
    webhooks: '/organization/integrations/signed-webhooks/',
    corporateProxy: '/organization/network/corporate-proxy/',
    cloudAws: '/cloud-security/aws/connect-access-key/',
    cloudWiz: '/cloud-security/wiz/connect-wiz/',
    cloudFindings: '/cloud-security/get-started/cloud-findings/',
    forgeConnections: '/software-factory/control/forge-connections/',
    factoryQuickstart: '/software-factory/get-started/quickstart/',
    factorySettings: '/software-factory/reference/settings/',
    factoryWorkflows: '/software-factory/workflows/builder/',
    factoryRuns: '/software-factory/runs/runs-and-steps/',
    factoryAgents: '/software-factory/workforce/agents/',
    factoryHosts: '/software-factory/workforce/hosts-and-placement/',
    factoryRemoteControl: '/software-factory/workforce/remote-control/',
    factoryCost: '/software-factory/cost/usage/',
    factoryEvidence: '/software-factory/evidence/cockpit/',
    belai: '/software-factory/belai/install-and-sign-in/',
} as const

export type DocsKey = keyof typeof DOCS_PATHS

/** Full docs URLs, keyed like DOCS_PATHS. */
export const DOCS = Object.fromEntries(
    Object.entries(DOCS_PATHS).map(([k, p]) => [k, `${DOCS_BASE}${p}`]),
) as { readonly [K in DocsKey]: string }

/**
 * A first-party rule's page. SAST and secrets rules live under /sast/rules/;
 * GitHub posture rules (VNX-GH-###) under /cli/github-rules/.
 */
export const sastRuleDocsUrl = (id: string): string => docsUrl('sast/rules', id.toLowerCase())
export const githubRuleDocsUrl = (id: string): string => docsUrl('cli/github-rules', id.toLowerCase())

/** An MCP client's setup page. */
export const mcpClientDocsUrl = (slug: string): string => docsUrl('mcp-server/clients', slug)

/** The page name a Platform IaC kind has: GitHubInstallation → git-hub-installation. */
export const platformIacKindSlug = (kind: string): string =>
    kind.replace(/([a-z0-9])([A-Z])/g, '$1-$2').replace(/([A-Z]+)([A-Z][a-z])/g, '$1-$2').toLowerCase()

/** The docs page for a Platform IaC kind (the document, its fields and examples). Null for a blank kind. */
export const platformIacKindDocs = (kind: string): string | null =>
    kind ? docsUrl('platform-iac', `kinds/${platformIacKindSlug(kind)}`) : null
