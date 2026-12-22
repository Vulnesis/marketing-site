// Copy and data behind /features/github-scanning: the four rule layers and the 63
// VNX-GH rules, the worked fork pull request in the hero, the example run, the
// seven workflow examples with their permissions, provenance, and the FAQ. The
// page and its components render from here, and so does the crawler copy in
// src/ssr/pages.ts, so a crawler reads what a visitor reads.
//
// Rule ids, names and severities are copied from vdb-sca-match/ghaudit
// (rules_workflows.go, rules_actions.go, rules_settings.go, rules_org.go).
// Action inputs are the ones each Vulnesis/cli action.yml declares.
// .repo/github-scanning-marketing.md says how to re-check both.
import { githubRuleDocsUrl } from './docs-links'

export type GhSeverity = 'Critical' | 'High' | 'Medium' | 'Low'

export interface GhRule {
    id: string
    title: string
    severity: GhSeverity
}

export type GhLayerKey = 'org' | 'settings' | 'workflows' | 'actions'

export interface GhLayer {
    key: GhLayerKey
    name: string
    command: string
    reads: string
    token: string

    /** Rule ids shown as cards when the layer is picked. */
    featured: string[]
    rules: GhRule[]
}

const r = (n: string, title: string, severity: GhSeverity): GhRule => ({ id: `VNX-GH-${n}`, title, severity })

/** Stacked as GitHub evaluates them: org policy bounds settings, which bound workflows, which pull actions. */
export const GH_LAYERS: GhLayer[] = [
    {
        key: 'org',
        name: 'Organisation',
        command: 'vulnesis gha org --org acme',
        reads: 'Two-factor enforcement, the members\' default repository permission, public repository creation, the Actions policy and default token, organisation secrets, runner groups and webhooks, read through the API.',
        token: 'an organisation owner\'s token or a GitHub App with Organization administration: read. The workflow GITHUB_TOKEN cannot read these.',
        featured: ['VNX-GH-301', 'VNX-GH-307', 'VNX-GH-305', 'VNX-GH-306'],
        rules: [
            r('301', 'Organisation does not require two-factor authentication', 'High'),
            r('302', 'Broad default repository permission for members', 'Medium'),
            r('303', 'Members can create public repositories', 'Low'),
            r('304', 'Organisation allows any action', 'Medium'),
            r('305', 'Organisation workflow token defaults to write', 'Medium'),
            r('306', 'Organisation secret visible to every repository', 'Medium'),
            r('307', 'Self-hosted runners available to public repositories', 'High'),
            r('308', 'Organisation lets Actions approve pull requests', 'Medium'),
            r('309', 'Organisation webhook deliveries can be forged or intercepted', 'Medium'),
        ],
    },
    {
        key: 'settings',
        name: 'Repository settings',
        command: 'vulnesis gha settings',
        reads: 'Default branch protection merged from rulesets and classic rules, Actions token defaults, fork pull request approval, allowed actions, secret scanning, Dependabot, environments, deploy keys, webhooks, outside admins, policy files and secret age.',
        token: 'Administration: read and Secrets: read. Secret values are never read, only names and dates.',
        featured: ['VNX-GH-210', 'VNX-GH-214', 'VNX-GH-205', 'VNX-GH-219'],
        rules: [
            r('201', 'Default branch is not protected', 'High'),
            r('202', 'Default branch merges without review', 'High'),
            r('203', 'Approvals survive new commits', 'Medium'),
            r('204', 'Workflow changes bypass code owners', 'Medium'),
            r('205', 'Force pushes or deletion allowed on the default branch', 'High'),
            r('206', 'Branch protection can be bypassed', 'Medium'),
            r('207', 'No required status checks', 'Low'),
            r('208', 'Workflow token defaults to write', 'Medium'),
            r('209', 'GitHub Actions can approve pull requests', 'Medium'),
            r('210', 'Fork pull request workflows run without approval', 'Medium'),
            r('211', 'Any action may run', 'Low'),
            r('212', 'Secret scanning or push protection disabled', 'Medium'),
            r('213', 'Dependabot alerts or security updates disabled', 'Low'),
            r('214', 'Environment secrets deployable without approval', 'High'),
            r('215', 'Deploy key with write access, or unused', 'Medium'),
            r('216', 'Webhook deliveries can be forged or intercepted', 'Medium'),
            r('217', 'Outside collaborator with admin access', 'Medium'),
            r('218', 'Signed commits not required', 'Low'),
            r('219', 'Repository secret used by an untrusted-trigger workflow', 'High'),
            r('220', 'Public repository has no private vulnerability reporting', 'Low'),
            r('221', 'Security policy files missing', 'Low'),
            r('222', 'Actions secret not rotated in a year', 'Low'),
        ],
    },
    {
        key: 'workflows',
        name: 'Workflows',
        command: 'vulnesis gha workflows',
        reads: 'Every file in .github/workflows. Untrusted input is followed through env, GITHUB_ENV, step and job outputs and local composite actions. With a token, the repository\'s settings raise or lower each severity.',
        token: 'optional. The rules run on the checkout without one; with one, a public repository raises severities and a protected environment lowers them.',
        featured: ['VNX-GH-003', 'VNX-GH-001', 'VNX-GH-021', 'VNX-GH-006'],
        rules: [
            r('001', 'Untrusted input expanded into an executed script', 'Critical'),
            r('002', 'Untrusted input written to GITHUB_ENV or GITHUB_PATH', 'High'),
            r('003', 'Privileged workflow runs code from an untrusted pull request', 'Critical'),
            r('004', 'Checkout credentials persisted into an uploaded workspace', 'High'),
            r('005', 'Privileged workflow consumes artifacts from an untrusted run', 'High'),
            r('006', 'Release workflow restores a cache writable by untrusted runs', 'High'),
            r('007', 'Workflow token permissions not declared', 'Medium'),
            r('008', 'Excessive token permissions', 'Medium'),
            r('009', 'OIDC token minted outside a protected environment', 'Medium'),
            r('010', 'All secrets passed to a reusable workflow', 'Medium'),
            r('011', 'Secrets context exposed in bulk', 'High'),
            r('012', 'Hard-coded container registry credentials', 'High'),
            r('013', 'Deprecated workflow commands re-enabled', 'High'),
            r('014', 'Authorisation by spoofable actor name', 'High'),
            r('015', 'Condition always evaluates to true', 'High'),
            r('016', 'Self-hosted runner reachable from pull requests', 'High'),
            r('017', 'Secret printed to the job log', 'Medium'),
            r('018', 'Comment-triggered workflow without an author check', 'High'),
            r('019', 'Obfuscated action reference or expression', 'Low'),
            r('020', 'Pull request head ref used as a branch or tag name without quoting', 'Medium'),
            r('021', 'Secrets sent to an external host', 'Critical'),
            r('022', 'Privileged job restores a cache keyed on contributor input', 'High'),
        ],
    },
    {
        key: 'actions',
        name: 'Action references',
        command: 'vulnesis gha actions',
        reads: 'Every uses: line, resolved against GitHub: the commit behind each tag, the repository that owns it, and any advisory published for that version.',
        token: 'needed to resolve references. Advisory lookups answer on the community tier without a Vulnesis login.',
        featured: ['VNX-GH-103', 'VNX-GH-102', 'VNX-GH-105', 'VNX-GH-109'],
        rules: [
            r('101', 'Action or reusable workflow not pinned to a commit SHA', 'Medium'),
            r('102', 'SHA pin does not match its version comment', 'High'),
            r('103', 'Pinned commit is not in the action\'s repository', 'Critical'),
            r('104', 'Action repository archived, missing or hijackable', 'High'),
            r('105', 'Action version has a published vulnerability', 'High'),
            r('106', 'Container image not pinned to a digest', 'Low'),
            r('107', 'Action major version runs on a retired runtime', 'Low'),
            r('108', 'Action not permitted by the allowed-actions policy', 'Medium'),
            r('109', 'Action owner resembles a popular publisher', 'High'),
            r('111', 'Remote script piped into an interpreter', 'Medium'),
        ],
    },
]

export const GH_RULES: GhRule[] = GH_LAYERS.flatMap(l => l.rules)

export const GH_RULE_COUNT = GH_RULES.length

export const ghRule = (id: string): GhRule | undefined => GH_RULES.find(x => x.id === id)

export const ghRuleUrl = (id: string): string => githubRuleDocsUrl(id)

// ─── Hero ────────────────────────────────────────────────────────────────────

export const GH_HERO = {
    eyebrow: 'Code scanning / GitHub scanning',
    title: 'GitHub scanning for workflows, actions, settings and org policy',
    lede: 'Workflows, the actions they pull, repository settings and org policy decide who can run code next to your secrets. One command reads all four layers and writes SARIF that a merge gate can fail on.',
    command: 'vulnesis gha audit --fail-on high',
    meta: `${GH_RULE_COUNT} rules · 4 layers · SARIF 2.1.0 · no Vulnesis account needed to gate`,
}

export interface GhPathStep {
    layer: string
    ruleId: string
    event: string
    evidence: string
    fix: string
}

/** One fork pull request through acme/web, and the rule that stops it at each layer. */
export const GH_FORK_PATH: GhPathStep[] = [
    {
        layer: 'Repository settings',
        ruleId: 'VNX-GH-210',
        event: 'A first-time contributor opens a pull request from a fork. Workflows start without a maintainer approving them.',
        evidence: 'Settings > Actions > Fork pull request workflows: no approval required',
        fix: 'Require approval for first-time contributors, or for all outside collaborators.',
    },
    {
        layer: 'Workflow',
        ruleId: 'VNX-GH-003',
        event: 'format.yml runs on pull_request_target and checks out the fork head, so the pull request code runs with a write token and the repository secrets.',
        evidence: 'format.yml:3   on: pull_request_target\nformat.yml:18  ref: ${{ github.event.pull_request.head.sha }}',
        fix: 'Run the fork code under pull_request with no secrets, and move the write step to a workflow_run job that never checks it out.',
    },
    {
        layer: 'Action reference',
        ruleId: 'VNX-GH-105',
        event: 'The same job runs an action version with a published compromise advisory. It prints secrets to the build log.',
        evidence: 'format.yml:24  uses: tj-actions/changed-files@v45\n               GHSA-mrrh-fwg8-r2c3',
        fix: 'Pin a fixed release by full SHA (VNX-GH-101) and rotate every secret the job could read.',
    },
    {
        layer: 'Organisation',
        ruleId: 'VNX-GH-307',
        event: 'The job runs on an org runner group that accepts public repositories, so the fork code lands on a persistent machine inside the network.',
        evidence: 'runs-on: [self-hosted, linux]\nrunner group "default": public repositories allowed',
        fix: 'Limit the group to private repositories, or send pull request jobs to GitHub-hosted runners.',
    },
]

/** What gha audit reports for the path above, as the hero's result line and the example run count it. */
export const GH_FORK_PATH_SUMMARY = '1 critical, 2 high, 1 medium'

// ─── Publishing and collecting results ────────────────────────────────────────

export interface GhFamilyItem {
    command: string
    what: string
    docs: string
}

export const GH_FAMILY: GhFamilyItem[] = [
    { command: 'gha publish code-scanning', what: 'Uploads SARIF to GitHub code scanning, one category per scanner, so a GitHub audit never closes an IaC alert.', docs: 'githubPublishAction' },
    { command: 'gha publish dependency-graph', what: 'Submits the SBOM as a dependency graph snapshot, which feeds Dependabot.', docs: 'ghaPublish' },
    { command: 'gha publish advisories', what: 'Drafts private repository advisories from high severity SAST findings. Nothing is ever published.', docs: 'githubAdvisoriesAction' },
    { command: 'gha publish campaigns', what: 'Opens GitHub security campaigns from Vulnesis campaigns, for an organisation on GitHub Advanced Security.', docs: 'ghaPublish' },
    { command: 'gha upload', what: 'Collects SARIF, CycloneDX and SPDX from every artifact in the run and credits each file to the tool that wrote it.', docs: 'ghaUploadAction' },
    { command: 'gha status', what: 'Reports what the run published to Vulnesis, per tool, for a job summary or a check.', docs: 'ghaStatusAction' },
]

// ─── Example run ───────────────────────────────────────────────────────────────

export const GH_EXAMPLE_NOTES: { title: string, body: string }[] = [
    { title: 'Severity follows context', body: 'VNX-GH-003 stays critical here because the repository is public and the job holds a write token. The same file in a private repository with a read-only default token is rated lower.' },
    { title: 'Missing permissions are reported', body: 'Run with only GITHUB_TOKEN and the settings and org rules say "not evaluated". The summary counts them separately, so a missing permission never looks like a clean result.' },
    { title: 'Exit code for the merge gate', body: 'With --fail-on high the command exits 1 on any high or critical finding. Make the job a required status check and the merge waits for it.' },
]

/** A sample terminal session; the page labels it as a sample. */
export const GH_EXAMPLE_TERMINAL = `$ vulnesis gha audit --fail-on high
  repo    acme/web (public)      token  GitHub App
  layers  workflows  actions  settings  org

CRITICAL  VNX-GH-003  Privileged workflow runs code from an untrusted pull request
          .github/workflows/format.yml:3
          on: pull_request_target
          ref: \${{ github.event.pull_request.head.sha }}
          rated for a public repository with contents: write

HIGH      VNX-GH-105  Action version has a published vulnerability
          .github/workflows/format.yml:24
          tj-actions/changed-files@v45  GHSA-mrrh-fwg8-r2c3

HIGH      VNX-GH-307  Self-hosted runners available to public repositories
          org acme, runner group "default"

MEDIUM    VNX-GH-210  Fork pull request workflows run without approval
          Settings > Actions > Fork pull request workflows

  1 critical  2 high  1 medium
  exit 1`

// ─── Workflow examples ─────────────────────────────────────────────────────────

/** Full-SHA pins with a version comment, as VNX-GH-101 and 102 require. */
export const GH_PINS = {
    cli: 'a4b190489ba04523ff24f20078b116dcb6c5445c # v0.0.1',
    checkout: 'actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1',
    appToken: 'actions/create-github-app-token@f418cff399f7aef4c2f0ad47e25ca7a6abbdd6fc # v3.4.0',
    uploadArtifact: 'actions/upload-artifact@cf430e030ddbb5b0abf93d22962f4752f3646cd9 # v7.0.2',
} as const

export type GhAuthKind = 'none' | 'vulnesis' | 'github'

export interface GhPermission {
    scope: string
    why: string
    step: string
}

export interface GhUseCase {
    id: string
    title: string
    auth: string
    authKind: GhAuthKind
    file: string
    summary: string
    yaml: string
    permissions: GhPermission[]
    withheld: string
    provenance: string
    docs: { label: string, key: string }[]
}

const V = GH_PINS.cli
const CHECKOUT = `      - uses: ${GH_PINS.checkout}
        with:
          persist-credentials: false
`
const CREDS = `          org-id: \${{ secrets.VULNESIS_ORG_ID }}
          api-key: \${{ secrets.VULNESIS_API_KEY }}`

export const GH_USE_CASES: GhUseCase[] = [
    {
        id: 'pr-gate',
        title: 'Gate a pull request, fork safe',
        auth: 'No account',
        authKind: 'none',
        file: '.github/workflows/pr-gate.yml',
        summary: 'Audit the workflows a pull request changes, then run secrets and dependency checks. Any high finding fails the job. Make the job a required status check and the merge waits for it.',
        yaml: `name: pr-gate
on: pull_request
permissions:
  contents: read
jobs:
  gate:
    runs-on: ubuntu-latest
    steps:
${CHECKOUT}      - uses: Vulnesis/cli/gha-audit@${V}
        with:
          gha-fail-on: high
      - uses: Vulnesis/cli/secrets@${V}
      - uses: Vulnesis/cli/sca@${V}
        with:
          args: --block-malware`,
        permissions: [
            { scope: 'contents: read', why: 'Checkout reads the repository. The token stays read-only, so code from a fork cannot push, comment or tag.', step: 'checkout, every scanner' },
        ],
        withheld: 'Administration: read, which GITHUB_TOKEN cannot hold. The settings and org rules report "not evaluated" here and run in the nightly posture job instead.',
        provenance: 'No file leaves the run. The pass or fail is a GitHub check on the commit, kept with the pull request.',
        docs: [{ label: 'gha-audit action', key: 'ghaAuditAction' }, { label: 'Granular actions', key: 'granularActions' }],
    },
    {
        id: 'code-scanning',
        title: 'Gate and raise alerts in code scanning',
        auth: 'No account',
        authKind: 'none',
        file: '.github/workflows/pr-gate.yml',
        summary: 'The same gate, with findings shown as code scanning alerts on the pull request diff. Each scanner uploads under its own category, such as gha/audit, so a workflow audit never closes an IaC alert.',
        yaml: `name: pr-gate
on: pull_request
permissions:
  contents: read
  security-events: write
  actions: read
jobs:
  gate:
    runs-on: ubuntu-latest
    steps:
${CHECKOUT}      - uses: Vulnesis/cli/gha-audit@${V}
        with:
          gha-fail-on: high
          github-code-scanning: true
      - uses: Vulnesis/cli/sast@${V}
        with:
          github-code-scanning: true`,
        permissions: [
            { scope: 'contents: read', why: 'Checkout reads the repository.', step: 'checkout' },
            { scope: 'security-events: write', why: 'Uploads SARIF to code scanning, one category per scanner.', step: 'github-code-scanning' },
            { scope: 'actions: read', why: 'Code scanning reads the run metadata on a private repository. Drop it on a public one.', step: 'github-code-scanning' },
        ],
        withheld: 'Write access to contents and pull requests. GitHub gives fork pull requests a read-only token regardless, and the upload is skipped without failing the gate.',
        provenance: 'GitHub stores each SARIF upload against the commit and the workflow run that produced it.',
        docs: [{ label: 'github-publish action', key: 'githubPublishAction' }, { label: 'gha publish', key: 'ghaPublish' }],
    },
    {
        id: 'upload',
        title: 'Upload results on every push to main',
        auth: 'Vulnesis API key',
        authKind: 'vulnesis',
        file: '.github/workflows/vulnesis.yml',
        summary: 'Run the full scan plus the GitHub audit on the default branch and keep the history in the Resolve Platform. gha-status writes what arrived, per tool, into the job summary.',
        yaml: `name: vulnesis
on:
  push:
    branches: [main]
permissions:
  contents: read
  security-events: write
  actions: read
jobs:
  scan:
    runs-on: ubuntu-latest
    steps:
${CHECKOUT}      - uses: Vulnesis/cli@${V}
        with:
          task: scan
${CREDS}
          github-code-scanning: true
      - uses: Vulnesis/cli/gha-audit@${V}
        with:
${CREDS}
          upload: true
      - uses: Vulnesis/cli/gha-status@${V}
        with:
${CREDS}`,
        permissions: [
            { scope: 'contents: read', why: 'Checkout reads the repository.', step: 'checkout' },
            { scope: 'security-events: write', why: 'Mirrors the SARIF into GitHub code scanning.', step: 'scan' },
            { scope: 'actions: read', why: 'Lets gha-status and code scanning read this run on a private repository.', step: 'gha-status' },
            { scope: 'VULNESIS_ORG_ID, VULNESIS_API_KEY', why: 'Repository or organisation secrets. The action passes them to the CLI as environment variables, never on the command line.', step: 'scan, gha-audit, gha-status' },
        ],
        withheld: 'id-token: write. Uploading results needs no OIDC token; add it only when the job signs or attests.',
        provenance: 'Each upload is a record tied to the repository, commit, workflow and run, so a finding traces back to the run that raised it.',
        docs: [{ label: 'gha-status action', key: 'ghaStatusAction' }, { label: 'GitHub Actions setup', key: 'githubActions' }],
    },
    {
        id: 'third-party',
        title: 'Collect third-party scanner output',
        auth: 'Vulnesis API key',
        authKind: 'vulnesis',
        file: '.github/workflows/third-party.yml',
        summary: 'Keep the scanners you already run. gha-upload lists the artifacts of this run, sorts SARIF, CycloneDX and SPDX, validates them and credits each finding to the tool that wrote it.',
        yaml: `name: third-party
on:
  push:
    branches: [main]
permissions:
  contents: read
  actions: read
jobs:
  collect:
    runs-on: ubuntu-latest
    steps:
${CHECKOUT}      - run: gosec -fmt sarif -out gosec.sarif ./...
      - uses: ${GH_PINS.uploadArtifact}
        with:
          name: gosec
          path: gosec.sarif
      - uses: Vulnesis/cli/gha-upload@${V}
        with:
${CREDS}`,
        permissions: [
            { scope: 'contents: read', why: 'Checkout reads the repository.', step: 'checkout' },
            { scope: 'actions: read', why: 'Lists and downloads this run\'s artifacts. gha-upload reads nothing outside the run.', step: 'gha-upload' },
        ],
        withheld: 'security-events: write. Add it only if you also want the gosec SARIF in GitHub code scanning.',
        provenance: 'Each file is recorded with the tool that produced it, the artifact name and the run it came from.',
        docs: [{ label: 'gha-upload action', key: 'ghaUploadAction' }],
    },
    {
        id: 'release',
        title: 'Release with full provenance',
        auth: 'Vulnesis API key',
        authKind: 'vulnesis',
        file: '.github/workflows/release.yml',
        summary: 'On a version tag: write the SBOM, sign it, attest it in GitHub, attach it to the release, then publish the release to the Transparency Exchange API so consumers can find it by package URL.',
        yaml: `name: release
on:
  push:
    tags: ['v*']
permissions:
  contents: write
  id-token: write
  attestations: write
jobs:
  release:
    runs-on: ubuntu-latest
    steps:
${CHECKOUT}      - uses: Vulnesis/cli/sbom@${V}
        id: sbom
        with:
          sign: true
          attest: true
          release-tag: \${{ github.ref_name }}
      - uses: Vulnesis/cli@${V}
        with:
          task: tea-release
${CREDS}
          tea-files: \${{ steps.sbom.outputs.sbom }}
          tea-purl: pkg:github/acme/web
          tea-version: \${{ github.ref_name }}
          tea-visibility: shared

# verify, anywhere:
# gh attestation verify sbom.cdx.json --repo acme/web
# vulnesis attest verify sbom.cdx.json \\
#   --issuer https://token.actions.githubusercontent.com \\
#   --identity-regex '^https://github.com/acme/web/'`,
        permissions: [
            { scope: 'contents: write', why: 'Attaches the SBOM, its signature and certificate to the GitHub release.', step: 'release-tag' },
            { scope: 'id-token: write', why: 'Mints the runner\'s OIDC token for keyless Sigstore signing. No signing key is stored anywhere.', step: 'sign, attest' },
            { scope: 'attestations: write', why: 'Stores the attestation in GitHub, where gh attestation verify finds it.', step: 'attest' },
            { scope: 'VULNESIS_ORG_ID, VULNESIS_API_KEY', why: 'Authorise the TEA publish for your organisation.', step: 'tea-release' },
        ],
        withheld: 'Any write scope on pull requests, issues or packages. Run this job only on tags, behind a protected environment if your releases need approval (VNX-GH-214).',
        provenance: 'Two records of the same bytes: a Sigstore-backed GitHub attestation with a public Rekor entry, and a TEA release whose SHA-256 the server checks against the one computed on the runner.',
        docs: [{ label: 'attest action', key: 'attestAction' }, { label: 'attest verify', key: 'attestVerify' }, { label: 'tea-release action', key: 'teaReleaseAction' }],
    },
    {
        id: 'posture',
        title: 'Nightly org and settings posture',
        auth: 'GitHub App token',
        authKind: 'github',
        file: '.github/workflows/posture.yml',
        summary: 'Settings and org policy change without a commit, so audit them on a schedule. A GitHub App token reads what GITHUB_TOKEN cannot, and the workflow token gets no permissions at all.',
        yaml: `name: posture
on:
  schedule:
    - cron: '17 3 * * *'
permissions: {}
jobs:
  posture:
    runs-on: ubuntu-latest
    steps:
      - uses: ${GH_PINS.appToken}
        id: app
        with:
          app-id: \${{ vars.POSTURE_APP_ID }}
          private-key: \${{ secrets.POSTURE_APP_KEY }}
          owner: acme
      - uses: Vulnesis/cli/gha-org@${V}
        with:
          org: acme
          github-token: \${{ steps.app.outputs.token }}
${CREDS}
          upload: true
      - uses: Vulnesis/cli/gha-settings@${V}
        with:
          repo: acme/web
          github-token: \${{ steps.app.outputs.token }}
${CREDS}
          upload: true`,
        permissions: [
            { scope: 'permissions: {}', why: 'The workflow token is unused. There is no checkout: both commands read the API.', step: 'workflow' },
            { scope: 'App: Organization administration: read', why: 'Two-factor policy, default permission, Actions policy and runner groups.', step: 'gha-org' },
            { scope: 'App: Administration: read', why: 'Branch protection, rulesets, Actions permissions and fork pull request approval.', step: 'gha-settings' },
            { scope: 'App: Secrets: read', why: 'Secret names, scopes and update dates for the rotation and exposure rules. GitHub never returns the values.', step: 'gha-settings, gha-org' },
        ],
        withheld: 'Every write permission. The App only reads; findings go to Vulnesis and the exit code.',
        provenance: 'Each nightly upload is a dated snapshot, so a settings change shows as a difference between two runs.',
        docs: [{ label: 'gha-org action', key: 'ghaOrgAction' }, { label: 'gha-settings action', key: 'ghaSettingsAction' }],
    },
    {
        id: 'advisories',
        title: 'Draft private advisories and campaigns',
        auth: 'Scoped token',
        authKind: 'github',
        file: '.github/workflows/advisories.yml',
        summary: 'Turn high severity SAST findings into draft repository advisories for a maintainer to review, and open GitHub security campaigns from Vulnesis campaigns. Nothing is published without a person.',
        yaml: `name: advisories
on:
  push:
    branches: [main]
permissions:
  contents: read
  security-events: write
jobs:
  advise:
    runs-on: ubuntu-latest
    steps:
${CHECKOUT}      - uses: Vulnesis/cli/sast@${V}
        with:
          github-code-scanning: true
      - uses: Vulnesis/cli/github-advisories@${V}
        with:
          github-token: \${{ secrets.ADVISORY_TOKEN }}
          min-severity: high
          max: 10
      - uses: Vulnesis/cli/github-publish@${V}
        with:
          campaigns: true
          campaigns-org: acme
          campaigns-github-token: \${{ secrets.CAMPAIGN_TOKEN }}
${CREDS}`,
        permissions: [
            { scope: 'contents: read, security-events: write', why: 'Checkout and the SAST upload to code scanning.', step: 'checkout, sast' },
            { scope: 'ADVISORY_TOKEN', why: 'A fine-grained token or GitHub App with repository advisories write on this repository. GITHUB_TOKEN cannot create advisories.', step: 'github-advisories' },
            { scope: 'CAMPAIGN_TOKEN', why: 'An organisation owner or security manager\'s token, on an organisation with GitHub Advanced Security.', step: 'campaigns' },
        ],
        withheld: 'Publish rights on advisories. Each draft carries a marker, so a rerun updates the draft instead of opening another.',
        provenance: 'Each draft links the SARIF result, rule and commit it came from.',
        docs: [{ label: 'github-advisories action', key: 'githubAdvisoriesAction' }, { label: 'github-publish action', key: 'githubPublishAction' }],
    },
]

/** Rules that hold in every example above. */
export const GH_USE_CASE_RULES: string[] = [
    'Every uses: line is pinned to a full commit SHA with its version as a comment, which is what VNX-GH-101 and 102 check.',
    'Credentials reach the CLI as environment variables, never on the command line.',
    'verify-provenance is on by default: before the CLI runs, the action checks its signed SLSA provenance with cosign.',
    'Pull requests from forks get no secrets, so the gate runs without credentials and the upload cases run only on push.',
]

// ─── Provenance ────────────────────────────────────────────────────────────────

export const GH_RELEASE_PATH: { title: string, code: string }[] = [
    { title: 'Verify the scanner', code: 'verify-provenance: true' },
    { title: 'Write the SBOM', code: 'Vulnesis/cli/sbom' },
    { title: 'Sign it keyless', code: 'sign: true' },
    { title: 'Attest in GitHub', code: 'attest: true' },
    { title: 'Attach to the release', code: 'release-tag' },
    { title: 'Publish to TEA', code: 'task: tea-release' },
]

export interface GhProvenanceColumn {
    tag: string
    title: string
    lede: string
    points: string[]
    command: string
    more: { q: string, a: string }[]
    links: { label: string, key?: string, to?: string }[]
}

export const GH_PROVENANCE: GhProvenanceColumn[] = [
    {
        tag: 'GitHub native',
        title: 'Attestations and Sigstore',
        lede: 'Signed with the runner\'s OIDC identity, so the certificate names the repository, workflow and ref that built the file.',
        points: [
            'attest: true runs actions/attest-build-provenance; the SBOM action uses actions/attest with the SBOM as its subject.',
            'sign: true writes a DSSE envelope (.intoto.jsonl) with a .sig and .pem beside the SBOM, recorded in the public Rekor log.',
            'Before any of this, the action checks the CLI\'s own SLSA provenance with cosign against token.actions.githubusercontent.com.',
        ],
        command: `gh attestation verify sbom.cdx.json --repo acme/web

vulnesis attest verify sbom.cdx.json \\
  --issuer https://token.actions.githubusercontent.com \\
  --identity-regex '^https://github.com/acme/web/'`,
        more: [
            { q: 'What does the CLI\'s own provenance cover?', a: 'An SLSA v1 statement over the checksums of each CLI release, signed keyless in the release workflow. It states SLSA Build L2, not L3, and the installer refuses a binary whose checksum is not in a verified statement.' },
            { q: 'Can I verify without GitHub?', a: 'Yes. vulnesis attest verify checks the envelope, signature and certificate against the Sigstore public-good root built into the CLI, or a trusted root you pass with --trusted-root.' },
        ],
        links: [{ label: 'attest action docs', key: 'attestAction' }, { label: 'attest verify docs', key: 'attestVerify' }],
    },
    {
        tag: 'OWASP Transparency Exchange API',
        title: 'TEA releases',
        lede: 'A public, standard API where a consumer looks up a product by package URL and fetches the SBOM, VEX and attestations for one version.',
        points: [
            'tea release publishes the product, release, collection and artifacts in that order. Every step is idempotent, so a rerun changes nothing.',
            'The SHA-256 of each file is computed on the runner and checked by the server before the artifact is accepted.',
            'Visibility is private, shared or public. Public cannot be undone, so the release example uses shared.',
        ],
        command: `vulnesis tea release sbom.cdx.json \\
  --purl pkg:github/acme/web \\
  --version v2.4.1 --visibility shared

vulnesis tea resolve pkg:github/acme/web`,
        more: [
            { q: 'Who reads a TEA release?', a: 'Customers, auditors and other pipelines. Any TEA client resolves the package URL to your release and downloads the collection, so the SBOM reaches them without an email or a portal.' },
            { q: 'Can I attach checksums from an existing GitHub release?', a: 'Yes. --checksums-from-release reads the checksums file already on the release, so TEA and GitHub list the same digests.' },
        ],
        links: [{ label: 'Transparency Exchange', to: '/features/transparency-exchange' }, { label: 'tea-release action docs', key: 'teaReleaseAction' }],
    },
]

// ─── FAQ ───────────────────────────────────────────────────────────────────────

export const GH_FAQ: { q: string, a: string }[] = [
    { q: 'Does it need a GitHub token?', a: 'The workflow rules run on the files in the checkout without one. Resolving action references, reading settings and reading org policy need the API, and a rule that could not run says "not evaluated" rather than passing. Settings need Administration: read, and the org rules need an owner\'s token or a GitHub App.' },
    { q: 'How is this different from the IaC scanner?', a: 'The IaC scanner reads workflow files as configuration and checks pinning in the file. GitHub scanning resolves what each reference points at today and reads the live repository and org settings, which never appear in a file. Each uploads under its own code scanning category, so neither closes the other\'s alerts.' },
    { q: 'Does it work with GitHub Enterprise Server?', a: 'Yes. Pass --github-api-url with your server\'s API address, or let it read GITHUB_API_URL on a runner. The same 63 rules apply.' },
    { q: 'What runs offline?', a: 'With --offline the workflow rules run on the checkout and nothing calls the GitHub API. Rules that need the API, including the advisory lookup for action versions (VNX-GH-105), report "not evaluated".' },
    { q: 'What does the Software Factory add over the CLI?', a: 'The Software Factory runs the same rules on GitHub App events, so a workflow or settings change is checked when it happens, and it records risk events such as a moved tag or a new admin. When a workflow rule first fails it can open a draft pull request from the fix templates you install. A failing setting gets a ticket instead, because the App never changes settings.' },
]
