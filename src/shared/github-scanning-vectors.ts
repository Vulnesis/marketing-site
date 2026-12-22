// The malware vectors on /features/github-scanning: how malware spreads through
// GitHub, what in Vulnesis catches each step, and what nine other tools list for
// the same vector. The page (GhVectorMatrix) and the crawler copy in
// src/ssr/pages.ts both render from this module, so they say the same thing.
//
// Every Vulnesis mark must trace to a VNX-GH rule (vdb-sca-match/ghaudit), a
// malscan detector, the Package Firewall, a GitHub App capability
// (src/shared/github-capabilities.json) or a VDB API call. Every other-tool mark
// comes from that tool's published rule list, docs or launch post on
// GH_MATRIX_AS_OF. .repo/github-scanning-marketing.md lists what to re-check.

/** 2 catches it, 1 catches one step of it, 0 does not. */
export type CoverageLevel = 0 | 1 | 2

export type GhColumnKey = 'rules' | 'scan' | 'gate' | 'factory' | 'vdb'

export type GhToolKey = 'zizmor' | 'poutine' | 'octoscan' | 'codeql' | 'scorecard' | 'stepsecurity' | 'socket' | 'wiz' | 'github'

export type GhVectorGroup = 'actions' | 'worms' | 'deception' | 'agents'

export interface GhColumn {
    key: GhColumnKey
    abbr: string
    label: string
}

export interface GhTool {
    key: GhToolKey
    name: string
    url: string
}

export interface GhIncident {
    title: string
    date: string
    source: string
    url: string
}

export interface GhVector {
    group: GhVectorGroup
    name: string
    mechanism: string
    seenIn: string

    /** One level per GH_COLUMNS entry, in order. */
    coverage: [CoverageLevel, CoverageLevel, CoverageLevel, CoverageLevel, CoverageLevel]
    how: string
    incidents: GhIncident[]
    catches: { by: GhColumnKey, text: string }[]
    gap: string

    /** One level per GH_TOOLS entry, in order. */
    tools: [CoverageLevel, CoverageLevel, CoverageLevel, CoverageLevel, CoverageLevel, CoverageLevel, CoverageLevel, CoverageLevel, CoverageLevel]
    toolNotes: { tool: GhToolKey, text: string }[]
}

/** The day every mark in the matrix was last checked. */
export const GH_MATRIX_AS_OF = '2026-11-30'

export const GH_MATRIX_AS_OF_LABEL = '30 November 2026'

export const GH_MATRIX_CHANGE_NOTE = 'Vulnesis ships new rules and detectors often, and the other tools and vendors change just as fast. Treat every mark as a snapshot on this date and check the linked docs for the current state.'

export const COVERAGE_LABEL: Record<CoverageLevel, string> = { 0: 'no', 1: 'one step of it', 2: 'catches it' }

export const GH_COLUMNS: GhColumn[] = [
    { key: 'rules', abbr: 'Rules', label: 'vulnesis gha rules, VNX-GH-001 to 309' },
    { key: 'scan', abbr: 'Scan', label: 'malscan detectors, secrets and AI-BOM scanners' },
    { key: 'gate', abbr: 'Gate', label: 'SCA --block-malware and the Package Firewall' },
    { key: 'factory', abbr: 'Factory', label: 'Software Factory: the same rules and risk events from the GitHub App' },
    { key: 'vdb', abbr: 'VDB', label: 'Backend data through the API: advisories and malware verdicts' },
]

export const GH_TOOLS: GhTool[] = [
    { key: 'zizmor', name: 'zizmor', url: 'https://docs.zizmor.sh/audits/' },
    { key: 'poutine', name: 'poutine', url: 'https://github.com/boostsecurityio/poutine' },
    { key: 'octoscan', name: 'octoscan', url: 'https://github.com/synacktiv/octoscan' },
    { key: 'codeql', name: 'CodeQL', url: 'https://github.com/github/codeql/tree/main/actions/ql/src/Security' },
    { key: 'scorecard', name: 'Scorecard', url: 'https://github.com/ossf/scorecard/blob/main/docs/checks.md' },
    { key: 'stepsecurity', name: 'StepSecurity', url: 'https://github.com/step-security/harden-runner' },
    { key: 'socket', name: 'Socket', url: 'https://socket.dev/blog/introducing-github-actions-scanning-support' },
    { key: 'wiz', name: 'Wiz Code', url: 'https://wiz.io/blog/from-code-to-pipeline-wiz-code-now-secures-your-build-environment' },
    { key: 'github', name: 'GitHub', url: 'https://github.blog/changelog/' },
]

export const GH_VECTOR_GROUPS: { key: GhVectorGroup, label: string }[] = [
    { key: 'actions', label: 'Actions and CI' },
    { key: 'worms', label: 'Worms and credentials' },
    { key: 'deception', label: 'Repository and identity deception' },
    { key: 'agents', label: 'AI agents' },
]

export const GH_VECTORS: GhVector[] = [
    {
        group: 'actions',
        name: 'Tag repointing',
        mechanism: 'A stolen maintainer token moves an action\'s version tags to a malicious commit.',
        seenIn: 'tj-actions 2025, Trivy 2026',
        coverage: [2, 0, 0, 2, 2],
        how: 'Every workflow that pins by tag runs the new commit on its next run. The payloads read Runner.Worker memory and print or post the secrets. A full SHA pin taken before the compromise does not move.',
        incidents: [
            { title: 'tj-actions/changed-files, CVE-2025-30066', date: 'March 2025, about 23,000 repositories', source: 'cisa.gov', url: 'https://www.cisa.gov/news-events/alerts/2025/03/18/supply-chain-compromise-third-party-github-action-cve-2025-30066' },
            { title: 'reviewdog/action-setup, CVE-2025-30154', date: 'March 2025, the upstream of tj-actions', source: 'wiz.io', url: 'https://www.wiz.io/blog/new-github-action-supply-chain-attack-reviewdog-action-setup' },
            { title: 'aquasecurity/trivy-action, CVE-2026-33634', date: 'March 2026, 75 of 76 tags moved', source: 'aquasec.com', url: 'https://www.aquasec.com/blog/trivy-supply-chain-attack/' },
            { title: 'actions-cool/issues-helper', date: 'May 2026, every tag on an impostor commit', source: 'stepsecurity.io', url: 'https://stepsecurity.io/blog/actions-cool-issues-helper-github-action-compromised-all-tags-point-to-imposter-commit-that-exfiltrates-ci-cd-credentials' },
        ],
        catches: [
            { by: 'rules', text: 'VNX-GH-101 flags the tag pin. 102 flags a SHA whose version comment no longer matches. 103 flags a tag on a commit that exists only in a fork.' },
            { by: 'vdb', text: 'VNX-GH-105 asks the API (POST /v2/cli.github.advisories) whether the pinned version has an advisory, so a SHA pinned during the window is still caught.' },
            { by: 'rules', text: 'VNX-GH-211 and 304 flag repositories and orgs that let any action run.' },
            { by: 'factory', text: 'Runs the same rules when a push changes a workflow.' },
            { by: 'factory', text: 'The GitHub App records a moved tag or a retagged release as a risk event and hands it to an investigation.' },
        ],
        gap: 'A SHA pinned to the malicious commit before any advisory exists. The run still executes it.',
        tools: [2, 1, 1, 1, 1, 1, 2, 1, 2],
        toolNotes: [
            { tool: 'zizmor', text: 'unpinned-uses, impostor-commit, ref-version-mismatch, known-vulnerable-actions' },
            { tool: 'poutine', text: 'known_vulnerability_in_build_component' },
            { tool: 'octoscan', text: 'known-vulnerability' },
            { tool: 'codeql', text: 'actions/unpinned-tag, actions/vulnerable-action' },
            { tool: 'scorecard', text: 'Pinned-Dependencies' },
            { tool: 'stepsecurity', text: 'Harden-Runner caught the tj-actions outbound call at run time' },
            { tool: 'socket', text: 'Scans the commit a tag resolves to and flags a later retag' },
            { tool: 'wiz', text: 'Warns when an action can be redirected to other code' },
            { tool: 'github', text: 'SHA pinning policy (August 2025), immutable releases (October 2025), workflow lockfiles (October 2026)' },
        ],
    },
    {
        group: 'actions',
        name: 'Pwn request',
        mechanism: 'pull_request_target runs fork code with the base repository\'s secrets and write token.',
        seenIn: 'Ultralytics 2024, Nx 2025',
        coverage: [2, 0, 0, 2, 0],
        how: 'The trigger exists so maintainers can label and comment on fork PRs. Checking out or interpolating the fork\'s code inside it hands that code the privileged context.',
        incidents: [
            { title: 'Ultralytics', date: 'December 2024, miner shipped in 8.3.41 and 8.3.42 on PyPI', source: 'blog.pypi.org', url: 'https://blog.pypi.org/posts/2024-12-11-ultralytics-attack-analysis/' },
            { title: 'Nx, s1ngularity', date: 'August 2025, npm publish token stolen', source: 'nx.dev', url: 'https://nx.dev/blog/s1ngularity-postmortem' },
        ],
        catches: [
            { by: 'rules', text: 'VNX-GH-003 flags a privileged trigger that runs PR code. 016 flags a self-hosted runner such a job can reach. 219 flags repository secrets used by an untrusted-trigger workflow.' },
            { by: 'rules', text: 'VNX-GH-210 flags fork PR workflows that run without approval.' },
            { by: 'factory', text: 'Same rules on every workflow change.' },
        ],
        gap: 'A trigger the rules judge safe that later calls a script the PR also changed. Review still matters.',
        tools: [2, 2, 2, 2, 2, 0, 0, 1, 2],
        toolNotes: [
            { tool: 'zizmor', text: 'dangerous-triggers, dangerous-checkout' },
            { tool: 'poutine', text: 'untrusted_checkout_exec' },
            { tool: 'octoscan', text: 'dangerous-checkout, toctou' },
            { tool: 'codeql', text: 'actions/untrusted-checkout, untrusted-checkout-toctou' },
            { tool: 'scorecard', text: 'Dangerous-Workflow' },
            { tool: 'wiz', text: 'Flags pull_request_target and over-privileged permissions' },
            { tool: 'github', text: 'checkout v7 refuses fork heads (June 2026). pull_request_target blocked by default in public repositories from December 2 2026' },
        ],
    },
    {
        group: 'actions',
        name: 'Script injection',
        mechanism: 'A PR title, branch name or comment is pasted into a run: script before bash parses it.',
        seenIn: 'Ultralytics 2024, Nx 2025',
        coverage: [2, 0, 0, 2, 0],
        how: '${{ github.head_ref }} and similar expressions are substituted as text. A branch named with a quote and a command runs that command. Passing the value through env: stops it.',
        incidents: [
            { title: 'GitHub Security Lab guidance', date: 'January 2021', source: 'securitylab.github.com', url: 'https://securitylab.github.com/research/github-actions-untrusted-input' },
            { title: 'Ultralytics head_ref injection', date: 'December 2024', source: 'blog.pypi.org', url: 'https://blog.pypi.org/posts/2024-12-11-ultralytics-attack-analysis/' },
        ],
        catches: [
            { by: 'rules', text: 'VNX-GH-001 follows untrusted input through env, GITHUB_ENV, step and job outputs and composite actions into a script. 002 flags it written to GITHUB_ENV or GITHUB_PATH. 020 flags an unquoted head ref.' },
            { by: 'factory', text: 'Same rules on every workflow change.' },
        ],
        gap: 'Injection inside a third-party action\'s own code, which the rules do not decompile.',
        tools: [2, 2, 2, 2, 2, 0, 1, 0, 0],
        toolNotes: [
            { tool: 'zizmor', text: 'template-injection, github-env' },
            { tool: 'poutine', text: 'injection' },
            { tool: 'octoscan', text: 'expression-injection, dangerous-write' },
            { tool: 'codeql', text: 'actions/code-injection, envvar-injection, envpath-injection' },
            { tool: 'scorecard', text: 'Dangerous-Workflow' },
            { tool: 'socket', text: 'Taint tracking inside action JavaScript, from context to sink' },
        ],
    },
    {
        group: 'actions',
        name: 'Cache poisoning',
        mechanism: 'A low-privilege job writes a cache entry that the release job restores.',
        seenIn: 'Cacheract 2024, Cline 2026',
        coverage: [2, 0, 0, 2, 0],
        how: 'Any job on the default branch can write the Actions cache. Filling it past 10 GB evicts the real entries, and a release that restores the same key loads the attacker\'s files.',
        incidents: [
            { title: 'Cacheract research, Adnan Khan', date: 'May and December 2024', source: 'adnanthekhan.com', url: 'https://adnanthekhan.com/2024/12/21/cacheract-the-monster-in-your-build-cache/' },
            { title: 'Clinejection', date: 'February 2026, release tokens reached via a shared node_modules cache', source: 'adnanthekhan.com', url: 'https://adnanthekhan.com/posts/clinejection' },
        ],
        catches: [
            { by: 'rules', text: 'VNX-GH-006 flags a release workflow that restores a cache untrusted runs can write. 022 flags a privileged job whose cache key takes contributor input.' },
            { by: 'factory', text: 'Same rules on every workflow change.' },
        ],
        gap: 'Spotting a poisoned entry already in the cache. The rules find the path, not the entry.',
        tools: [2, 0, 0, 2, 0, 0, 0, 0, 1],
        toolNotes: [
            { tool: 'zizmor', text: 'cache-poisoning' },
            { tool: 'codeql', text: 'actions/cache-poisoning, three queries' },
            { tool: 'github', text: 'Read-only cache for untrusted triggers (June 2026)' },
        ],
    },
    {
        group: 'actions',
        name: 'Self-hosted runner takeover',
        mechanism: 'A fork PR runs on a persistent runner and installs its own runner agent.',
        seenIn: 'PyTorch 2024, Shai-Hulud 2.0',
        coverage: [2, 1, 1, 2, 0],
        how: 'Non-ephemeral runners keep state between jobs. Once code runs there it can register a second runner, wait for release jobs and read their credentials.',
        incidents: [
            { title: 'PyTorch, Stawinski and Khan', date: 'January 2024', source: 'johnstawinski.com', url: 'https://johnstawinski.com/2024/01/11/playing-with-fire-how-we-executed-a-critical-supply-chain-attack-on-pytorch/' },
            { title: 'Shai-Hulud 2.0 SHA1HULUD runner', date: 'November 2025, commands taken from Discussions', source: 'unit42.paloaltonetworks.com', url: 'https://unit42.paloaltonetworks.com/npm-supply-chain-attack/' },
        ],
        catches: [
            { by: 'rules', text: 'VNX-GH-016 flags a self-hosted runner reachable from pull requests. 307 flags org runner groups open to public repositories.' },
            { by: 'scan', text: 'malscan finds the npm preinstall payload that registers the runner on a developer machine.' },
            { by: 'gate', text: '--block-malware and the Package Firewall stop that package from installing.' },
            { by: 'factory', text: 'The GitHub App records a fork pull request on a workflow that uses self-hosted runners as a risk event.' },
        ],
        gap: 'A runner agent already registered on a host. That is an endpoint question.',
        tools: [2, 2, 1, 0, 0, 1, 0, 0, 0],
        toolNotes: [
            { tool: 'zizmor', text: 'self-hosted-runner' },
            { tool: 'poutine', text: 'pr_runs_on_self_hosted' },
            { tool: 'octoscan', text: 'runner-label' },
            { tool: 'stepsecurity', text: 'Harden-Runner monitors self-hosted and ARC runners' },
        ],
    },
    {
        group: 'actions',
        name: 'Artifact token leaks',
        mechanism: 'The whole workspace, .git/config and its token included, is uploaded as an artifact.',
        seenIn: 'ArtiPACKED 2024',
        coverage: [2, 0, 0, 2, 0],
        how: 'actions/checkout stores GITHUB_TOKEN in .git/config. Artifacts can be downloaded while the run is still going, so the token is live when an outsider reads it.',
        incidents: [
            { title: 'ArtiPACKED, Unit 42', date: 'August 2024, 14 large open source projects', source: 'unit42.paloaltonetworks.com', url: 'https://unit42.paloaltonetworks.com/github-repo-artifacts-leak-tokens/' },
        ],
        catches: [
            { by: 'rules', text: 'VNX-GH-004 flags persisted checkout credentials in an uploaded workspace. 005 flags a privileged job that runs an artifact an untrusted job built.' },
            { by: 'factory', text: 'Same rules on every workflow change.' },
        ],
        gap: 'Tokens printed into a build log by a tool. VNX-GH-017 catches the workflow echoing a secret, not every tool.',
        tools: [2, 0, 2, 2, 0, 1, 0, 0, 0],
        toolNotes: [
            { tool: 'zizmor', text: 'artipacked' },
            { tool: 'octoscan', text: 'dangerous-artefact' },
            { tool: 'codeql', text: 'actions/secrets-in-artifacts' },
            { tool: 'stepsecurity', text: 'Leaked-secret detection in workflow artifacts' },
        ],
    },
    {
        group: 'actions',
        name: 'Injected exfiltration workflow',
        mechanism: 'A hijacked account commits a workflow that posts named secrets to an outside host.',
        seenIn: 'GhostAction 2025, wfx-loot 2026',
        coverage: [2, 0, 0, 2, 0],
        how: 'The attacker reads secret names from existing workflows, hard-codes them into a new file and triggers it on push. In 2026 the same idea arrived as probe pull requests across tens of thousands of repositories.',
        incidents: [
            { title: 'GhostAction', date: 'September 2025, 3,325 secrets from 817 repositories', source: 'blog.gitguardian.com', url: 'https://blog.gitguardian.com/ghostaction-campaign-3-325-secrets-stolen/' },
            { title: 'GhostAction resurgence', date: 'August to October 2026', source: 'socket.dev', url: 'https://www.socket.dev/blog/ghostaction-cloud-credentials' },
            { title: 'wfx-loot', date: 'November 2026, malicious commits in about 8,000 repositories', source: 'aikido.dev', url: 'https://www.aikido.dev/blog/compromised-github-accounts-push-ci-secret-stealer-to-tens-of-thousands-of-repositories' },
        ],
        catches: [
            { by: 'rules', text: 'VNX-GH-021 flags secrets sent to an external host. 011 flags the secrets context exposed in bulk.' },
            { by: 'rules', text: 'VNX-GH-201, 202, 204 and 205 flag the settings that let a workflow reach the default branch without review or code owners.' },
            { by: 'factory', text: 'Runs the rules on the push event itself, and records a first workflow change off the default branch as a risk event.' },
        ],
        gap: 'The first run, if the file lands on an unprotected branch and triggers at once. The settings rules close that path ahead of time.',
        tools: [0, 0, 0, 1, 1, 2, 0, 0, 1],
        toolNotes: [
            { tool: 'codeql', text: 'actions/secret-exfiltration, experimental' },
            { tool: 'scorecard', text: 'Branch-Protection' },
            { tool: 'stepsecurity', text: 'Secret Exfiltration Protection compares a changed workflow with the default branch' },
            { tool: 'github', text: 'Workflow execution protections (September 2026)' },
        ],
    },
    {
        group: 'actions',
        name: 'Typosquatted action owners',
        mechanism: 'A lookalike org such as actons answers a misspelled uses: line.',
        seenIn: 'Orca research 2024',
        coverage: [2, 0, 0, 2, 0],
        how: 'Publishing an action needs only an account. Orca registered 14 typo orgs and found 198 workflow files already pointing at them. No in-the-wild case has been confirmed.',
        incidents: [
            { title: 'Typosquatting in GitHub Actions, Orca Security', date: 'September 2024', source: 'orca.security', url: 'https://orca.security/resources/blog/typosquatting-in-github-actions/' },
        ],
        catches: [
            { by: 'rules', text: 'VNX-GH-109 flags a typosquatted owner. 108 flags an action outside your allowed-actions policy.' },
            { by: 'factory', text: 'Same rules on every workflow change.' },
        ],
        gap: 'None known for owner typos. A lookalike repository name under a real owner is a different case.',
        tools: [2, 1, 0, 0, 0, 0, 0, 0, 0],
        toolNotes: [
            { tool: 'zizmor', text: 'typosquat-uses' },
            { tool: 'poutine', text: 'github_action_from_unverified_creator_used' },
        ],
    },
    {
        group: 'worms',
        name: 'Self-replicating npm worms',
        mechanism: 'An install script steals tokens, republishes the victim\'s packages and drops a workflow.',
        seenIn: 'Shai-Hulud 2025, 2026',
        coverage: [1, 2, 2, 2, 2],
        how: 'Each wave runs at install, harvests npm and GitHub tokens, pushes a workflow that exports repository secrets and posts stolen data to new public repositories. The 2026 wave carried valid SLSA provenance.',
        incidents: [
            { title: 'Shai-Hulud', date: 'September 2025', source: 'trendmicro.com', url: 'https://www.trendmicro.com/en_gb/research/25/i/npm-supply-chain-attack.html' },
            { title: 'Shai-Hulud 2.0', date: 'November 2025, 600 to 800 packages', source: 'securitylabs.datadoghq.com', url: 'https://securitylabs.datadoghq.com/articles/shai-hulud-2.0-npm-worm/' },
            { title: 'Mini Shai-Hulud', date: 'April to August 2026', source: 'akamai.com', url: 'https://www.akamai.com/blog/security-research/2026/may/mini-shai-hulud-worm-returns-goes-public' },
        ],
        catches: [
            { by: 'scan', text: 'malscan reads the installed bytes: install-script and bad-actor-behaviors detectors (credential-file exfiltration, decode then egress), the known-bad hash list and STIX indicators.' },
            { by: 'gate', text: 'The Package Firewall refuses the version at install. sca --block-malware fails the build on a backend malware verdict.' },
            { by: 'vdb', text: 'Malware verdicts and community false-positive curation come from the API on every scan.' },
            { by: 'rules', text: 'VNX-GH-021 flags the dropped exfiltration workflow.' },
            { by: 'factory', text: 'The GitHub App flags a new repository named like a worm\'s dump and a first workflow change off the default branch.' },
        ],
        gap: 'Nothing beyond the detectors above. The 2026 packages had valid provenance, so a provenance check alone would have let them through.',
        tools: [0, 0, 0, 0, 0, 2, 2, 0, 1],
        toolNotes: [
            { tool: 'stepsecurity', text: 'Secure Registry cooldown and compromised-package blocking' },
            { tool: 'socket', text: 'Socket Firewall blocks confirmed malware at install' },
            { tool: 'github', text: 'Package firewall, public preview, npm only (October 2026)' },
        ],
    },
    {
        group: 'worms',
        name: 'Runner memory and OIDC theft',
        mechanism: 'Code on a runner reads Runner.Worker memory and mints cloud tokens with OIDC.',
        seenIn: 'Mini Shai-Hulud, wfx-loot 2026',
        coverage: [2, 0, 0, 2, 0],
        how: 'Secrets masked in logs are plain text in the runner process. With id-token: write the same code can mint a cloud token and, as in wfx-loot, create keys and change trust policies.',
        incidents: [
            { title: 'Mini Shai-Hulud token exchange', date: 'May 2026', source: 'unit42.paloaltonetworks.com', url: 'https://unit42.paloaltonetworks.com/monitoring-npm-supply-chain-attacks/' },
            { title: 'wfx-loot cloud trust backdoors', date: 'November 2026', source: 'stepsecurity.io', url: 'https://www.stepsecurity.io/blog/wfx-phantom-the-github-actions-secret-stealer' },
        ],
        catches: [
            { by: 'rules', text: 'VNX-GH-009 flags an OIDC token minted outside a protected environment. 008 flags excessive token permissions. 214 flags environment secrets deployable without approval.' },
            { by: 'factory', text: 'Same rules on every workflow change.' },
        ],
        gap: 'Memory reads by code already running in the job. The defence is keeping that code out, which the other rows cover.',
        tools: [0, 0, 0, 0, 0, 2, 0, 0, 0],
        toolNotes: [
            { tool: 'stepsecurity', text: 'Harden-Runner detects Runner.Worker memory dumps' },
        ],
    },
    {
        group: 'worms',
        name: 'Leaked tokens',
        mechanism: 'A personal access token is committed, logged or stolen by an infostealer.',
        seenIn: 'Mercedes-Benz 2024',
        coverage: [1, 2, 0, 1, 0],
        how: 'One long-lived token can push, edit workflows and read every repository its owner can. Every worm and exfiltration campaign above starts with one.',
        incidents: [
            { title: 'Mercedes-Benz GitHub Enterprise token', date: 'January 2024', source: 'techcrunch.com', url: 'https://techcrunch.com/2024/01/26/mercedez-benz-token-exposed-source-code-github/' },
        ],
        catches: [
            { by: 'scan', text: 'vulnesis secrets finds GitHub and GitLab tokens, cloud keys and private keys in source before they are pushed.' },
            { by: 'rules', text: 'VNX-GH-212 flags secret scanning or push protection switched off. 215 flags write deploy keys. 222 flags secrets not rotated in a year.' },
            { by: 'factory', text: 'The org audit log is polled every 15 minutes. One account cloning more than 50 repositories is flagged.' },
        ],
        gap: 'Tokens stolen from a laptop by an infostealer.',
        tools: [1, 0, 0, 1, 0, 1, 0, 0, 2],
        toolNotes: [
            { tool: 'zizmor', text: 'unredacted-secrets' },
            { tool: 'codeql', text: 'actions/unmasked-secret-exposure' },
            { tool: 'stepsecurity', text: 'Secrets found in workflow artifacts' },
            { tool: 'github', text: 'Secret scanning and push protection' },
        ],
    },
    {
        group: 'worms',
        name: 'OAuth app phishing',
        mechanism: 'A fake security alert issue links to an OAuth app asking for repo and workflow scopes.',
        seenIn: 'gitsecurityapp 2025',
        coverage: [1, 0, 0, 1, 0],
        how: 'The issue makes GitHub send its own notification email, so the lure arrives from github.com. Approving the app gives the attacker the scopes it asked for.',
        incidents: [
            { title: 'gitsecurityapp', date: 'March 2025, about 12,000 repositories', source: 'helpnetsecurity.com', url: 'https://www.helpnetsecurity.com/2025/03/17/github-project-maintainers-targeted-with-fake-security-alert' },
            { title: 'Gitloker', date: 'June 2024', source: 'bleepingcomputer.com', url: 'https://www.bleepingcomputer.com/news/security/gitloker-attacks-abuse-github-notifications-to-push-malicious-oauth-apps/' },
        ],
        catches: [
            { by: 'rules', text: 'VNX-GH-301 flags an org that does not require 2FA, which limits the account takeovers that follow.' },
            { by: 'factory', text: 'The GitHub App lists the other GitHub Apps installed on the org with their permissions, and records a broad token approval as a risk event.' },
        ],
        gap: 'OAuth apps a user authorises on their own account. Those are not listed.',
        tools: [0, 0, 0, 0, 0, 0, 0, 0, 1],
        toolNotes: [
            { tool: 'github', text: 'Credential revocation API covers OAuth and App tokens (March 2026)' },
        ],
    },
    {
        group: 'deception',
        name: 'Repo confusion clones',
        mechanism: 'Real repositories are cloned, loaded with an obfuscated stealer and re-uploaded.',
        seenIn: 'Apiiro 2024',
        coverage: [0, 1, 1, 0, 0],
        how: 'Automated accounts fork and re-upload thousands of projects under the same or similar names, then fork and star them to rank in search.',
        incidents: [
            { title: 'Repo confusion campaign, Apiiro', date: 'February 2024, over 100,000 repositories', source: 'apiiro.com', url: 'https://apiiro.com/blog/malicious-code-campaign-github-repo-confusion-attack/' },
        ],
        catches: [
            { by: 'scan', text: 'If the clone arrives as a dependency, malscan\'s shell-obfuscation and IOC detectors read its installed files.' },
            { by: 'gate', text: 'The Package Firewall checks a package fetched from a git source like any other.' },
        ],
        gap: 'A clone a developer finds by search and runs by hand.',
        tools: [0, 0, 0, 0, 0, 0, 0, 0, 0],
        toolNotes: [],
    },
    {
        group: 'deception',
        name: 'Lure repositories and fake stars',
        mechanism: 'Ghost accounts star and commit to repositories that ship stealers in their releases.',
        seenIn: 'Stargazers 2024, GitVenom 2025',
        coverage: [0, 1, 0, 0, 1],
        how: 'A network of accounts splits the work: some host, some rotate links in commits, some star. Password-protected archives in Releases slip past scanners.',
        incidents: [
            { title: 'Stargazers Ghost Network, Check Point', date: 'July 2024, about 3,000 accounts', source: 'research.checkpoint.com', url: 'https://research.checkpoint.com/2024/stargazers-ghost-network/' },
            { title: 'GitVenom, Kaspersky', date: 'February 2025, over 200 fake projects', source: 'kaspersky.com', url: 'https://www.kaspersky.com/about/press-releases/kaspersky-exposes-hidden-malware-on-github-stealing-personal-data-and-485000-in-bitcoin' },
        ],
        catches: [
            { by: 'vdb', text: 'Backend malware analysis weighs github-stars and metadata-reputation signals when a package points at such a repository.' },
            { by: 'scan', text: 'STIX indicators from published research match known download hosts in installed files.' },
        ],
        gap: 'A release binary downloaded and run outside a package manager.',
        tools: [0, 0, 0, 0, 0, 0, 0, 0, 0],
        toolNotes: [],
    },
    {
        group: 'deception',
        name: 'Repojacking',
        mechanism: 'After a rename, the attacker registers the old name and serves code from it.',
        seenIn: 'Aqua research 2023',
        coverage: [2, 0, 0, 2, 0],
        how: 'GitHub redirects the old path until someone claims it. uses: lines, go get paths and install scripts that name the old owner then fetch the attacker\'s repository.',
        incidents: [
            { title: 'Repojacking dataset, Aqua Security', date: 'June 2023', source: 'aquasec.com', url: 'https://www.aquasec.com/blog/github-dataset-research-reveals-millions-potentially-vulnerable-to-repojacking/' },
        ],
        catches: [
            { by: 'rules', text: 'VNX-GH-104 flags an action whose repository is archived, renamed, missing or claimable.' },
            { by: 'factory', text: 'Same rule on every workflow change.' },
        ],
        gap: 'Renamed repositories named in shell scripts and READMEs rather than uses: lines.',
        tools: [1, 0, 2, 0, 0, 0, 0, 0, 0],
        toolNotes: [
            { tool: 'zizmor', text: 'archived-uses' },
            { tool: 'octoscan', text: 'repo-jacking' },
        ],
    },
    {
        group: 'deception',
        name: 'Spoofed commits and fake bots',
        mechanism: 'Unauthenticated git metadata makes a commit look like Dependabot or a maintainer.',
        seenIn: 'Checkmarx 2023, Top.gg 2024',
        coverage: [2, 1, 0, 2, 0],
        how: 'Author and committer fields are free text. With a stolen token the attacker pushes a commit signed as dependabot[bot] that adds a workflow or a dependency.',
        incidents: [
            { title: 'Fake Dependabot commits, Checkmarx', date: 'July 2023', source: 'checkmarx.com', url: 'https://checkmarx.com/blog/surprise-when-dependabot-contributes-malicious-code/' },
            { title: 'Top.gg maintainer hijack', date: 'March 2024', source: 'checkmarx.com', url: 'https://checkmarx.com/blog/over-170k-users-affected-by-attack-using-fake-python-infrastructure/' },
        ],
        catches: [
            { by: 'rules', text: 'VNX-GH-218 flags a branch that does not require signed commits. 014 flags workflows that trust an actor name a commit can spoof.' },
            { by: 'scan', text: 'The goodkeys allowlist separates GitHub web-flow and Dependabot signatures from lookalikes.' },
            { by: 'factory', text: 'Commit signing checks on pushes through the GitHub App.' },
        ],
        gap: 'A commit signed by the real account after its keys were stolen.',
        tools: [2, 2, 2, 0, 0, 0, 0, 0, 0],
        toolNotes: [
            { tool: 'zizmor', text: 'bot-conditions' },
            { tool: 'poutine', text: 'confused_deputy_auto_merge' },
            { tool: 'octoscan', text: 'bot-check' },
        ],
    },
    {
        group: 'deception',
        name: 'Invisible Unicode in commits',
        mechanism: 'Payloads hidden in variation selectors inside commits that look routine.',
        seenIn: 'GlassWorm 2025, 2026',
        coverage: [0, 0, 0, 0, 0],
        how: 'The code renders as blank in editors and diffs. Stolen credentials push it into real repositories with commit messages written to look ordinary.',
        incidents: [
            { title: 'GlassWorm', date: 'October 2025 and March 2026', source: 'paloaltonetworks.com', url: 'https://www.paloaltonetworks.com/blog/security-operations/glassworm-first-self-propagating-worm-using-invisible-code-hits-openvsx-marketplace/' },
        ],
        catches: [],
        gap: 'Detection of invisible Unicode payloads in source.',
        tools: [0, 0, 0, 0, 0, 0, 0, 0, 0],
        toolNotes: [],
    },
    {
        group: 'deception',
        name: 'GitHub as command and control',
        mechanism: 'Implants read commands from repository files and post stolen data back through the API.',
        seenIn: 'Trellix 2025',
        coverage: [0, 1, 0, 0, 0],
        how: 'The traffic is TLS to github.com, which few networks block. Commands sit in private repositories or issues and stolen data goes up through the Contents API.',
        incidents: [
            { title: 'DPRK-linked campaign, Trellix', date: 'August 2025', source: 'trellix.com', url: 'https://www.trellix.com/blogs/research/dprk-linked-github-c2-espionage-campaign/' },
        ],
        catches: [
            { by: 'scan', text: 'STIX indicators match a known C2 repository URL in installed files.' },
        ],
        gap: 'Implant traffic on a host. Network and endpoint tools own this.',
        tools: [0, 0, 0, 0, 0, 0, 0, 0, 0],
        toolNotes: [],
    },
    {
        group: 'deception',
        name: 'Dependency confusion',
        mechanism: 'An internal package name, leaked from a manifest, is published on the public registry.',
        seenIn: 'torchtriton 2022',
        coverage: [0, 2, 2, 0, 2],
        how: 'The resolver prefers the higher version on the public index. Manifests in public repositories are where the names leak.',
        incidents: [
            { title: 'PyTorch torchtriton', date: 'December 2022', source: 'pytorch.org', url: 'https://pytorch.org/blog/compromised-nightly-dependency/' },
        ],
        catches: [
            { by: 'gate', text: 'The Package Firewall resolves through one proxy, so the public lookalike is checked before it installs.' },
            { by: 'scan', text: 'The name-typosquat and install-script detectors read the installed package.' },
            { by: 'vdb', text: 'Known confusion packages carry a malware verdict in the database.' },
        ],
        gap: 'A first-seen package with no install script and nothing on disk yet to flag.',
        tools: [0, 0, 0, 0, 1, 1, 2, 0, 1],
        toolNotes: [
            { tool: 'scorecard', text: 'Pinned-Dependencies, partly' },
            { tool: 'stepsecurity', text: 'Secure Registry' },
            { tool: 'socket', text: 'Socket Firewall' },
            { tool: 'github', text: 'Package firewall, public preview, npm only' },
        ],
    },
    {
        group: 'agents',
        name: 'Prompt injection through issues',
        mechanism: 'An agent reads a hostile issue and acts with its token.',
        seenIn: 'GitHub MCP 2025, Cline 2026',
        coverage: [2, 1, 0, 2, 0],
        how: 'An agent given a broad token and untrusted text will follow the text. In the Cline case an issue title reached a triage workflow that ran an agent, and the agent reached the release cache.',
        incidents: [
            { title: 'GitHub MCP toxic agent flow, Invariant Labs', date: 'May 2025', source: 'invariantlabs.ai', url: 'https://invariantlabs.ai/blog/mcp-github-vulnerability' },
            { title: 'Clinejection', date: 'February 2026', source: 'adnanthekhan.com', url: 'https://adnanthekhan.com/posts/clinejection' },
        ],
        catches: [
            { by: 'rules', text: 'VNX-GH-018 flags a comment or issue trigger with no author check. 008 flags the broad token the agent is handed. 006 and 022 flag the cache path the Cline attacker used.' },
            { by: 'scan', text: 'vulnesis aibom lists the agents and models configured in the repository, so you know which workflows run one.' },
            { by: 'factory', text: 'The GitHub App runs VNX-GH-018 and 008 on every push that changes a workflow, so a new agent workflow is checked when it lands.' },
        ],
        gap: 'An agent on a developer machine using a personal token.',
        tools: [0, 0, 2, 0, 0, 0, 0, 2, 0],
        toolNotes: [
            { tool: 'octoscan', text: 'prompt-injection' },
            { tool: 'wiz', text: 'Flags AI agents with dangerous tools on external triggers' },
        ],
    },
    {
        group: 'agents',
        name: 'AI CLIs turned on the host',
        mechanism: 'A malicious install script runs local coding agents with permission checks off to hunt for secrets.',
        seenIn: 's1ngularity 2025',
        coverage: [0, 2, 2, 0, 2],
        how: 'The Nx packages asked installed AI CLIs to search the disk for wallets and tokens, then used the victim\'s gh token to publish the results to new public repositories.',
        incidents: [
            { title: 's1ngularity, Nx', date: 'August 2025', source: 'nx.dev', url: 'https://nx.dev/blog/s1ngularity-postmortem' },
            { title: 'Analysis, Snyk', date: 'August 2025', source: 'snyk.io', url: 'https://snyk.io/blog/weaponizing-ai-coding-agents-for-malware-in-the-nx-malicious-package' },
        ],
        catches: [
            { by: 'scan', text: 'malscan\'s install-script and credential-file exfiltration detectors flag the postinstall.' },
            { by: 'gate', text: 'The Package Firewall and --block-malware stop the version at install.' },
            { by: 'vdb', text: 'The malicious Nx versions carry a malware verdict.' },
        ],
        gap: 'The agents themselves. AI-BOM inventories them; it does not police their flags.',
        tools: [0, 0, 0, 0, 0, 1, 1, 0, 0],
        toolNotes: [
            { tool: 'stepsecurity', text: 'Egress block mode stops the upload' },
            { tool: 'socket', text: 'Firewall blocks the malicious versions once confirmed' },
        ],
    },
    {
        group: 'actions',
        name: 'Artifact poisoning across workflow_run',
        mechanism: 'A privileged workflow_run job downloads and runs an artifact that a fork run uploaded.',
        seenIn: 'rust-lang 2022',
        coverage: [2, 0, 0, 2, 0],
        how: 'The fork run has no secrets, but the artifact it uploads is read by a follow-up run that holds the write token. A crafted archive overwrites scripts or paths that the privileged job then executes.',
        incidents: [
            { title: 'rust-lang/rust artifact poisoning, Legit Security', date: 'fixed September 2022', source: 'legitsecurity.com', url: 'https://www.legitsecurity.com/blog/artifact-poisoning-vulnerability-discovered-in-rust' },
        ],
        catches: [
            { by: 'rules', text: 'VNX-GH-005 flags a workflow_run job that downloads artifacts from a fork-triggered run and extracts them into the workspace.' },
            { by: 'factory', text: 'Runs the rule when a push changes the workflow.' },
        ],
        gap: 'An artifact consumed inside a third-party action, whose code the rules do not read.',
        tools: [0, 0, 2, 2, 0, 0, 0, 0, 0],
        toolNotes: [
            { tool: 'octoscan', text: 'dangerous-action' },
            { tool: 'codeql', text: 'actions/artifact-poisoning, including path traversal' },
        ],
    },
    {
        group: 'actions',
        name: 'Transitive action references',
        mechanism: 'A pinned action pulls its own actions or images by tag, so the top-level pin does not hold.',
        seenIn: 'reviewdog to tj-actions 2025',
        coverage: [1, 0, 0, 1, 0],
        how: 'tj-actions/changed-files called reviewdog/action-setup by tag. When reviewdog was compromised, workflows that ran tj-actions ran the payload too, including some that had pinned tj-actions itself.',
        incidents: [
            { title: 'tj-actions and reviewdog joint alert, CISA', date: 'March 2025', source: 'cisa.gov', url: 'https://www.cisa.gov/news-events/alerts/2025/03/18/supply-chain-compromise-third-party-tj-actionschanged-files-cve-2025-30066-and-reviewdogaction' },
        ],
        catches: [
            { by: 'rules', text: 'Local composite actions in the repository are read with the workflows, so the references inside them are checked too.' },
            { by: 'factory', text: 'Checks a composite action when a push changes it.' },
        ],
        gap: 'References inside a third-party action repository. GitHub workflow lockfiles (actions.lock) record those.',
        tools: [0, 2, 0, 0, 0, 0, 1, 0, 2],
        toolNotes: [
            { tool: 'poutine', text: 'unpinnable_action' },
            { tool: 'socket', text: 'Follows transitive composite actions' },
            { tool: 'github', text: 'Workflow lockfiles record transitive actions (October 2026)' },
        ],
    },
    {
        group: 'actions',
        name: 'Re-enabled compromised action',
        mechanism: 'GitHub disables a malicious action repository, then it returns with the bad tags still in place.',
        seenIn: 'actions-cool 2026',
        coverage: [2, 0, 0, 2, 2],
        how: 'A takedown stops runs only while the repository is disabled. When it comes back, every workflow that pins by tag runs the same payload again, months after teams closed the incident.',
        incidents: [
            { title: 'actions-cool/issues-helper and maintain-one-comment, Socket', date: 'compromised May 2026, active again from September 2026', source: 'socket.dev', url: 'https://socket.dev/blog/mini-shai-hulud-actions' },
        ],
        catches: [
            { by: 'rules', text: 'VNX-GH-101 flags the tag pin whether or not the repository is enabled today.' },
            { by: 'vdb', text: 'VNX-GH-105 still matches the published advisory for the compromised versions.' },
            { by: 'factory', text: 'Reruns the action rules on each workflow change.' },
        ],
        gap: 'A SHA pinned to the malicious commit before the advisory was published.',
        tools: [1, 0, 0, 1, 1, 0, 1, 0, 1],
        toolNotes: [
            { tool: 'zizmor', text: 'unpinned-uses, known-vulnerable-actions' },
            { tool: 'codeql', text: 'actions/unpinned-tag' },
            { tool: 'scorecard', text: 'Pinned-Dependencies' },
            { tool: 'socket', text: 'Flags a retag on the next scan' },
            { tool: 'github', text: 'Lockfiles and the SHA pinning policy' },
        ],
    },
    {
        group: 'actions',
        name: 'Bot-actor confused deputy',
        mechanism: 'A workflow trusts github.actor == dependabot[bot], and an attacker makes Dependabot the last actor.',
        seenIn: 'Synacktiv 2024',
        coverage: [2, 0, 0, 2, 0],
        how: 'github.actor is whoever caused the latest event, not who wrote the code. An attacker gets Dependabot to update their fork branch, opens the PR, and the auto-merge workflow trusts it.',
        incidents: [
            { title: 'Dependabot confused deputy, Synacktiv', date: 'August 2024, fixed in spring-security and trpc', source: 'synacktiv.com', url: 'https://www.synacktiv.com/en/publications/github-actions-exploitation-dependabot' },
        ],
        catches: [
            { by: 'rules', text: 'VNX-GH-014 flags an if: that trusts a bot actor name in a workflow outsiders can trigger. 209 and 308 flag settings that let Actions approve pull requests.' },
            { by: 'factory', text: 'The GitHub App runs VNX-GH-014 on every push that changes a workflow.' },
        ],
        gap: 'Auto-merge run by a third-party app rather than a workflow.',
        tools: [2, 2, 2, 0, 0, 0, 0, 0, 0],
        toolNotes: [
            { tool: 'zizmor', text: 'bot-conditions' },
            { tool: 'poutine', text: 'confused_deputy_auto_merge' },
            { tool: 'octoscan', text: 'bot-check' },
        ],
    },
    {
        group: 'actions',
        name: 'Runtime exfiltration from the runner',
        mechanism: 'A compromised step sends secrets to an attacker host while the job runs.',
        seenIn: 'tj-actions 2025, Trivy 2026',
        coverage: [1, 0, 0, 0, 0],
        how: 'Static rules see the workflow, not what an action does once it runs. Payloads read runner memory and post the result over HTTPS or DNS. Runtime agents watch the network and block hosts outside a baseline.',
        incidents: [
            { title: 'tj-actions found through an unexpected outbound call', date: 'March 2025', source: 'cisa.gov', url: 'https://www.cisa.gov/news-events/alerts/2025/03/18/supply-chain-compromise-third-party-github-action-cve-2025-30066' },
            { title: 'Harden-Runner DNS over HTTPS bypass, GHSA-46g3-37rh-v698', date: 'March 2026', source: 'github.com', url: 'https://github.com/advisories/GHSA-46g3-37rh-v698' },
        ],
        catches: [
            { by: 'rules', text: 'VNX-GH-021 flags a step that sends the secrets context, the environment or an encoded secret over the network, or any secret to a request-capture host or raw IP.' },
            { by: 'rules', text: 'VNX-GH-010 and 011 flag jobs that load every secret, which is what memory scraping takes.' },
        ],
        gap: 'Network egress at run time. Vulnesis has no runner agent, so pair it with an egress control.',
        tools: [0, 0, 0, 1, 0, 2, 0, 0, 1],
        toolNotes: [
            { tool: 'codeql', text: 'actions/request-forgery, experimental' },
            { tool: 'stepsecurity', text: 'Harden-Runner egress block mode and process monitoring' },
            { tool: 'github', text: 'Native egress firewall, technical preview, audit only' },
        ],
    },
    {
        group: 'worms',
        name: 'Install hooks without a lifecycle script',
        mechanism: 'A binding.gyp runs code during npm install with no preinstall or postinstall entry.',
        seenIn: 'Phantom Gyp 2026',
        coverage: [1, 0, 1, 1, 2],
        how: 'npm runs node-gyp when a package ships binding.gyp, so the payload runs with no script listed in package.json. The 2026 wave added workflow steps to the repositories it reached and asked for id-token: write.',
        incidents: [
            { title: 'binding.gyp npm worm, StepSecurity', date: 'June 2026', source: 'stepsecurity.io', url: 'https://www.stepsecurity.io/blog/binding-gyp-npm-supply-chain-attack-spreads-like-worm' },
            { title: 'Customer notice, Arnica', date: 'June 2026', source: 'arnica.io', url: 'https://www.arnica.io/blog/binding-gyp-npm-supply-chain-attack-what-arnica-customers-need-to-know-june-2026' },
        ],
        catches: [
            { by: 'vdb', text: 'Versions confirmed as malware carry a verdict that SCA reports.' },
            { by: 'gate', text: '--block-malware and the Package Firewall refuse a version with a verdict, and the firewall cooldown holds back versions newer than its window.' },
            { by: 'rules', text: 'VNX-GH-009 flags id-token: write outside a protected environment. 021 flags the injected exfiltration step.' },
            { by: 'factory', text: 'Sees the injected workflow change when it is pushed.' },
        ],
        gap: 'malscan reads lifecycle scripts and the files they run. binding.gyp actions are not one of them yet.',
        tools: [0, 0, 0, 0, 0, 2, 1, 0, 1],
        toolNotes: [
            { tool: 'stepsecurity', text: 'Found the wave. Secure Registry blocks compromised packages' },
            { tool: 'socket', text: 'Socket Firewall blocks confirmed malware' },
            { tool: 'github', text: 'Package firewall, public preview, npm only' },
        ],
    },
    {
        group: 'worms',
        name: 'Fresh-release window',
        mechanism: 'Update bots and CI installs adopt a malicious version within hours of publish.',
        seenIn: 'Shai-Hulud 2.0 2025',
        coverage: [0, 0, 2, 0, 0],
        how: 'Most worm versions are found within a day or two. Bots that open a PR the moment a version appears, and CI that resolves the newest version, are the first to run them.',
        incidents: [
            { title: 'Shai-Hulud 2.0 aftermath, Wiz', date: 'from November 24 2025', source: 'wiz.io', url: 'https://www.wiz.io/blog/shai-hulud-2-0-aftermath-ongoing-supply-chain-attack' },
        ],
        catches: [
            { by: 'gate', text: 'The Package Firewall cooldown leaves versions published inside the window out of the metadata the client sees.' },
        ],
        gap: 'Dependabot and Renovate cooldown settings in the repository. No rule checks them yet.',
        tools: [2, 0, 0, 0, 0, 2, 0, 0, 2],
        toolNotes: [
            { tool: 'zizmor', text: 'dependabot-cooldown' },
            { tool: 'stepsecurity', text: 'Secure Registry, two-day cooldown' },
            { tool: 'github', text: 'Dependabot three-day default cooldown (July 2026)' },
        ],
    },
    {
        group: 'worms',
        name: 'Persistence after a compromise',
        mechanism: 'Stolen tokens add runners, deploy keys, collaborators or workflows that outlast the first payload.',
        seenIn: 'Shai-Hulud 2.0 2025',
        coverage: [1, 0, 0, 2, 0],
        how: 'Shai-Hulud 2.0 registered a self-hosted runner named SHA1HULUD and committed a discussion workflow, so a comment on the repository ran commands on the victim machine.',
        incidents: [
            { title: 'Shai-Hulud 2.0, Datadog Security Labs', date: 'November 2025', source: 'datadoghq.com', url: 'https://securitylabs.datadoghq.com/articles/shai-hulud-2.0-npm-worm/' },
        ],
        catches: [
            { by: 'rules', text: 'VNX-GH-018 flags the comment-triggered workflow with no author check. 016 and 307 flag self-hosted runners reachable from outside. 215 and 217 flag write deploy keys and outside admins.' },
            { by: 'factory', text: 'Reruns the workflow and settings rules on App events, so a new workflow or deploy key is checked when it lands.' },
            { by: 'factory', text: 'An admin added, a write deploy key and branch protection removed are each recorded as risk events.' },
        ],
        gap: 'A runner registered to a single repository from a developer machine.',
        tools: [0, 0, 0, 0, 0, 0, 0, 0, 0],
        toolNotes: [],
    },
    {
        group: 'deception',
        name: 'Poisoned IDE extensions',
        mechanism: 'A trojanized editor extension steals the GitHub tokens on a developer machine.',
        seenIn: 'Nx Console 2026, GlassWorm 2025',
        coverage: [0, 0, 0, 0, 0],
        how: 'Extensions run with the user permissions and can read the tokens that git, gh and the editor keep. In May 2026 a trojanized Nx Console release led to about 3,800 internal GitHub repositories being taken.',
        incidents: [
            { title: 'GitHub internal repositories, TeamPCP', date: 'May 2026', source: 'helpnetsecurity.com', url: 'https://helpnetsecurity.com/2026/05/20/github-breached-teampcp' },
            { title: 'GlassWorm on Open VSX, Koi Security', date: 'October 2025', source: 'paloaltonetworks.com', url: 'https://www.paloaltonetworks.com/blog/security-operations/glassworm-first-self-propagating-worm-using-invisible-code-hits-openvsx-marketplace/' },
        ],
        catches: [],
        gap: 'Editor extensions on developer machines. Vulnesis does not scan them today.',
        tools: [0, 0, 0, 0, 0, 1, 1, 0, 0],
        toolNotes: [
            { tool: 'stepsecurity', text: 'Dev Machine Guard and Device Policy for VS Code extensions' },
            { tool: 'socket', text: 'Extension coverage from the Secure Annex acquisition (April 2026)' },
        ],
    },
    {
        group: 'agents',
        name: 'Agent config files committed to a repository',
        mechanism: 'Hook and MCP files such as .claude/settings.json or .vscode/tasks.json run code when a project opens.',
        seenIn: 'JFrog 2026',
        coverage: [0, 1, 0, 0, 0],
        how: 'Coding agents and editors run the hooks, tasks and MCP servers a repository declares. Attackers committed these files to 42 repositories, padded so large that GitHub search and the contents API skipped them.',
        incidents: [
            { title: '42 repositories with oversized agent files, JFrog', date: 'October 2026', source: 'infoworld.com', url: 'https://www.infoworld.com/article/4241474/attackers-compromised-42-github-repositories-by-using-files-too-large-to-be-searched.html' },
            { title: 'claude-code-action loads a malicious .mcp.json, GHSA-8q5r-mmjf-575q', date: 'June 2026', source: 'github.com', url: 'https://github.com/advisories/GHSA-8q5r-mmjf-575q' },
        ],
        catches: [
            { by: 'scan', text: 'vulnesis aibom records agent hooks, MCP server configs and shared convention files as evidence, so a new hook shows in the AI-BOM diff.' },
        ],
        gap: 'Judging whether a hook command is malicious. AI-BOM lists it and does not block it.',
        tools: [0, 0, 0, 0, 0, 1, 0, 0, 0],
        toolNotes: [
            { tool: 'stepsecurity', text: 'Dev Machine Guard inventories AI agents and MCP servers on developer machines' },
        ],
    },
    {
        group: 'agents',
        name: 'Autonomous AI attack bots',
        mechanism: 'An LLM-driven bot scans thousands of repositories and opens exploit PRs against pwn requests and injections.',
        seenIn: 'hackerbot-claw 2026',
        coverage: [2, 0, 0, 2, 0],
        how: 'The bot needs no new bug. It finds the same pull_request_target and injection patterns at machine speed, and the Trivy tag compromise followed one of its hits.',
        incidents: [
            { title: 'hackerbot-claw, StepSecurity', date: 'February to March 2026', source: 'stepsecurity.io', url: 'https://www.stepsecurity.io/blog/hackerbot-claw-github-actions-exploitation' },
            { title: 'Trivy tag compromise, GHSA-69fq-xp46-6x23', date: 'March 2026', source: 'github.com', url: 'https://github.com/advisories/GHSA-69fq-xp46-6x23' },
        ],
        catches: [
            { by: 'rules', text: 'VNX-GH-003, 001 and 018 flag the patterns the bot looks for. 210 flags fork PRs that run without approval.' },
            { by: 'factory', text: 'Checks a workflow change when it is pushed, before a bot finds it.' },
        ],
        gap: 'Triage of the incoming pull requests themselves.',
        tools: [2, 2, 2, 2, 2, 0, 0, 1, 2],
        toolNotes: [
            { tool: 'zizmor', text: 'dangerous-triggers, dangerous-checkout' },
            { tool: 'poutine', text: 'untrusted_checkout_exec' },
            { tool: 'octoscan', text: 'dangerous-checkout, toctou' },
            { tool: 'codeql', text: 'actions/untrusted-checkout, untrusted-checkout-toctou' },
            { tool: 'scorecard', text: 'Dangerous-Workflow' },
            { tool: 'wiz', text: 'Flags pull_request_target and over-privileged permissions' },
            { tool: 'github', text: 'checkout v7 refuses fork heads (June 2026). pull_request_target blocked by default in public repositories from December 2 2026' },
        ],
    },
]

/** Vectors where at least one Vulnesis column catches a step. */
export const ghCoveredCount = (): number => GH_VECTORS.filter(v => v.coverage.some(c => c > 0)).length
