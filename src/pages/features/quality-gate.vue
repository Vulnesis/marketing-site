<script setup lang="ts">
// A hashed /assets URL (cached a year, renamed when the rules change), fetched when the page mounts.
import pluginRulesUrl from '@/assets/data/plugin-rules.json?url'
import SeoPageLayout from '@/components/SeoPageLayout.vue'
import { platforms } from '@/components/ci-cd-tutorials/platforms'
import { Icon } from '@iconify/vue'
import { useGA4 } from '@shared/ga4-client'
import Prism from 'prismjs'
import 'prismjs/components/prism-bash'
import 'prismjs/components/prism-groovy'
import 'prismjs/components/prism-json'
import 'prismjs/components/prism-yaml'
import { computed, nextTick, onMounted, onUnmounted, ref } from 'vue'
import MarketingShowcase, { type ShowcaseShot } from '@/components/marketing/marketing-showcase.vue'
import MkBand from '@/components/marketing/mk-band.vue'
import MkCta from '@/components/marketing/mk-cta.vue'
import MkHero from '@/components/marketing/mk-hero.vue'
import { DOCS } from '@/shared/docs-links'

const qualityGateShots: ShowcaseShot[] = [
    { name: 'quality-gate-v2', alt: 'The Quality Gate page in the Resolve Platform. The left side has severity threshold and exploit maturity controls and dependency switches such as block malware, block end of life and block unpinned. The right side lists ten sample dependencies marked pass or fail with the reason for each.' },
]

const ga4 = useGA4()
// ── Live rules stats (same dataset the rules-registry consumes) ────────────────
interface Ruleset { rule_count: number; official: boolean }
interface Rule { kind: string }
interface Dataset { generated_at: string; rulesets: Ruleset[]; rules: Rule[] }

const dataset = ref<Dataset | null>(null)

const totalRulesetCount = computed<number>(() => dataset.value?.rulesets.length ?? 11)
const totalRuleCount = computed<number>(() => dataset.value?.rules.length ?? 3861)
const integrationCount = computed<number>(() => platforms.length)

const KIND_ORDER = ['sast', 'secrets', 'iac', 'api', 'k8s', 'container', 'oci', 'sca']

const KIND_LABEL: Record<string, string> = {
    sast: 'SAST', secrets: 'Secrets', iac: 'IaC', api: 'API',
    k8s: 'Kubernetes', container: 'Container', oci: 'Container Image', sca: 'SCA',
}

const rulesByKind = computed<{ kind: string; label: string; count: number }[]>(() => {
    if (!dataset.value) return []
    const counts: Record<string, number> = {}
    for (const r of dataset.value.rules) counts[r.kind] = (counts[r.kind] ?? 0) + 1

    return KIND_ORDER
        .filter(k => counts[k])
        .map(k => ({ kind: k, label: KIND_LABEL[k] ?? k, count: counts[k] }))
})

const secretRuleCount = computed<number>(() => {
    if (!dataset.value) return 1092

    return dataset.value.rules.filter(r => r.kind === 'secrets').length
})

const fmt = (n: number): string => n.toLocaleString()

// ── Setup guide: multi-platform code switcher ─────────────────────────────────
interface PlatformSnippet { value: string; title: string; icon: string; lang: string; description: string; code: string }

const switcherPlatforms: PlatformSnippet[] = [
    {
        value: 'golang', title: 'Local / Go CLI', icon: 'mdi-language-go', lang: 'bash',
        description: 'Install the CLI, authenticate once so org policy applies, then run the gate. Org-level settings override these flags; org policy always wins.',
        code: `# Install the Vulnesis CLI
curl -fsSL https://cli.vulnes.is/install.sh | sh

# Authenticate so your org quality gate applies
vulnesis auth login \\
  --org-id "$VULNESIS_ORG_ID" \\
  --api-key "$VULNESIS_API_KEY" \\
  --store project

# Run the gate (exit 1 fails the build)
vulnesis scan \\
  --severity high \\
  --block-malware \\
  --block-eol \\
  --exploits active`,
    },
    {
        value: 'github-actions', title: 'GitHub Actions', icon: 'mdi-github', lang: 'yaml',
        description: 'Install the CLI and run the gate on every push and pull request. Org policy is fetched automatically once org-id is supplied.',
        code: `name: Vulnesis Quality Gate
on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

jobs:
  vulnetix:
    runs-on: ubuntu-latest
    permissions:
      actions: read
      contents: read
    steps:
      - uses: actions/checkout@v4

      - name: Install Vulnesis CLI
        run: curl -fsSL https://cli.vulnes.is/install.sh | sh

      - name: Scan with gates
        run: vulnesis scan --severity high --block-malware --exploits active
        env:
          VULNESIS_ORG_ID: \${{ secrets.VULNESIS_ORG_ID }}
          VULNESIS_API_KEY: \${{ secrets.VULNESIS_API_KEY }}`,
    },
    {
        value: 'gitlab', title: 'GitLab CI/CD', icon: 'mdi-gitlab', lang: 'yaml',
        description: 'Add a security stage that fails the merge request when the gate is breached.',
        code: `stages:
  - security

vulnetix-gate:
  stage: security
  image: golang:latest
  variables:
    VULNESIS_ORG_ID: $VULNESIS_ORG_ID
    VULNESIS_API_KEY: $VULNESIS_API_KEY
  before_script:
    - curl -fsSL https://cli.vulnes.is/install.sh | sh
    - export PATH=$PATH:$HOME/.local/bin
    - vulnesis auth login --org-id "$VULNESIS_ORG_ID" --api-key "$VULNESIS_API_KEY" --store project
  script:
    - vulnesis scan --severity high --block-malware --exploits active
  only:
    - merge_requests
    - main`,
    },
    {
        value: 'bitbucket', title: 'Bitbucket Pipelines', icon: 'mdi-bitbucket', lang: 'yaml',
        description: 'Gate every pull request from bitbucket-pipelines.yml.',
        code: `# bitbucket-pipelines.yml
pipelines:
  pull-requests:
    '**':
      - step:
          name: Vulnesis Quality Gate
          image: golang:latest
          script:
            - curl -fsSL https://cli.vulnes.is/install.sh | sh
            - export PATH=$PATH:$HOME/.local/bin
            - vulnesis auth login --org-id "$VULNESIS_ORG_ID" --api-key "$VULNESIS_API_KEY" --store project
            - vulnesis scan --severity high --block-malware --exploits active`,
    },
    {
        value: 'azure-devops', title: 'Azure DevOps', icon: 'mdi-microsoft-azure', lang: 'yaml',
        description: 'A pipeline stage with secure variable groups for credentials.',
        code: `trigger:
  branches:
    include:
      - main

stages:
- stage: QualityGate
  displayName: Vulnesis Quality Gate
  jobs:
  - job: Gate
    pool:
      vmImage: 'ubuntu-latest'
    timeoutInMinutes: 20
    steps:
    - task: Bash@3
      displayName: 'Run Vulnesis gate'
      inputs:
        targetType: 'inline'
        script: |
          curl -fsSL https://cli.vulnes.is/install.sh | sh
          export PATH=$PATH:$HOME/.local/bin
          vulnesis auth login \\
            --org-id "$(VULNESIS_ORG_ID)" \\
            --api-key "$(VULNESIS_API_KEY)" \\
            --store project
          vulnesis scan --severity high --block-malware --exploits active`,
    },
    {
        value: 'jenkins', title: 'Jenkins', icon: 'mdi-hammer-wrench', lang: 'groovy',
        description: 'A declarative pipeline stage backed by Jenkins credentials.',
        code: `pipeline {
    agent any
    environment {
        VULNESIS_ORG_ID = credentials('vulnetix-org-id')
        VULNESIS_API_KEY = credentials('vulnetix-api-key')
    }
    stages {
        stage('Vulnesis Quality Gate') {
            steps {
                sh '''
                    curl -fsSL https://cli.vulnes.is/install.sh | sh
                    export PATH=$PATH:$HOME/.local/bin
                    vulnesis auth login \\
                      --org-id "\${VULNESIS_ORG_ID}" \\
                      --api-key "\${VULNESIS_API_KEY}" \\
                      --store project
                    vulnesis scan --severity high --block-malware --exploits active
                '''
            }
        }
    }
}`,
    },
    {
        value: 'docker', title: 'Docker', icon: 'mdi-docker', lang: 'bash',
        description: 'Run the gate in a throwaway container with your workspace mounted.',
        code: `docker run --rm \\
  -v $(pwd):/workspace \\
  -w /workspace \\
  -e VULNESIS_ORG_ID \\
  -e VULNESIS_API_KEY \\
  golang:latest bash -c '
    curl -fsSL https://cli.vulnes.is/install.sh | sh &&
    vulnesis auth login \\
      --org-id "$VULNESIS_ORG_ID" \\
      --api-key "$VULNESIS_API_KEY" \\
      --store project &&
    vulnesis scan --severity high --block-malware --exploits active
  '`,
    },
    {
        value: 'podman', title: 'Podman', icon: 'mdi-cube-outline', lang: 'bash',
        description: 'Rootless container execution with an SELinux-labelled mount (:Z).',
        code: `podman run --rm \\
  -v $(pwd):/workspace:Z \\
  -w /workspace \\
  -e VULNESIS_ORG_ID \\
  -e VULNESIS_API_KEY \\
  golang:latest bash -c '
    curl -fsSL https://cli.vulnes.is/install.sh | sh &&
    vulnesis auth login \\
      --org-id "$VULNESIS_ORG_ID" \\
      --api-key "$VULNESIS_API_KEY" \\
      --store project &&
    vulnesis scan --severity high --block-malware --exploits active
  '`,
    },
    {
        value: 'kubernetes', title: 'Kubernetes', icon: 'mdi-kubernetes', lang: 'yaml',
        description: 'Run the gate as a Kubernetes Job with credentials from a Secret.',
        code: `apiVersion: batch/v1
kind: Job
metadata:
  name: vulnetix-quality-gate
spec:
  template:
    spec:
      restartPolicy: Never
      containers:
      - name: vulnetix
        image: golang:latest
        env:
        - name: VULNESIS_ORG_ID
          valueFrom:
            secretKeyRef:
              name: vulnetix-secrets
              key: org-id
        - name: VULNESIS_API_KEY
          valueFrom:
            secretKeyRef:
              name: vulnetix-secrets
              key: api-key
        command: ["/bin/bash", "-c"]
        args:
        - |
          curl -fsSL https://cli.vulnes.is/install.sh | sh
          vulnesis auth login \\
            --org-id "$VULNESIS_ORG_ID" \\
            --api-key "$VULNESIS_API_KEY" \\
            --store project
          vulnesis scan --severity high --block-malware --exploits active`,
    },
]

const selectedPlatform = ref<string>('github-actions')
const copied = ref(false)

const activeSnippet = computed<PlatformSnippet>(() =>
    switcherPlatforms.find(p => p.value === selectedPlatform.value) ?? switcherPlatforms[0],
)

// trusted static: Prism output for the authored snippets, bound with v-html. Prism encodes the text it wraps.
const highlightedCode = computed<string>(() => {
    const snippet = activeSnippet.value
    const grammar = Prism.languages[snippet.lang] ?? Prism.languages.bash

    return Prism.highlight(snippet.code, grammar, snippet.lang)
})

const copyCode = async (): Promise<void> => {
    try {
        await navigator.clipboard.writeText(activeSnippet.value.code)
        copied.value = true
        ga4.trackInteraction('copy_gate_snippet', 'engagement', selectedPlatform.value)
        setTimeout(() => { copied.value = false }, 1800)
    } catch {
        /* clipboard unavailable */
    }
}

// ── Gate-flag reference panel ─────────────────────────────────────────────────
interface GateGroup {
    category: string
    flags: { flag: string; description: string }[]
}

const gateGroups: GateGroup[] = [
    { category: 'Severity threshold', flags: [
        { flag: '--severity high', description: 'Fail on any vulnerability at or above this severity' },
        { flag: '--severity critical', description: 'Fail on critical findings only' },
    ] },
    { category: 'Supply chain', flags: [
        { flag: '--block-malware', description: 'Fail when a known-malicious package is present' },
        { flag: '--block-unpinned', description: 'Fail on dependencies declared with version ranges' },
        { flag: '--version-lag <n>', description: 'Fail when fewer than N newer stable releases exist' },
        { flag: '--cooldown <days>', description: 'Fail on versions published within the last N days' },
    ] },
    { category: 'End-of-life', flags: [
        { flag: '--block-eol', description: 'Fail when an unsupported, end-of-life dependency is present' },
    ] },
    { category: 'Exploit maturity', flags: [
        { flag: '--exploits active', description: 'Fail on actively exploited vulns (includes CISA KEV)' },
        { flag: '--exploits weaponized', description: 'Fail on weaponised, in-the-wild exploits' },
        { flag: '--exploits poc', description: 'Fail when any public proof-of-concept exists' },
    ] },
    { category: 'SCA autofix', flags: [
        { flag: '--sca-autofix-strategy stable', description: 'Choose latest / safest / stable / rolling upgrade targets' },
        { flag: '--sca-autofix-max-major-bump <n>', description: 'Cap how many major versions autofix may cross' },
    ] },
]

// ── Code-scanner highlight ────────────────────────────────────────────────────
const scanTypes = [
    { abbr: 'SCA', title: 'Dependencies', icon: 'mdi-package-variant-closed', description: 'Direct & transitive vulns across 35+ ecosystems with reachability.' },
    { abbr: 'SAST', title: 'Source code', icon: 'mdi-code-tags', description: 'OPA/Rego rules for injection, deserialization, weak crypto and more.' },
    { abbr: 'Secrets', title: 'Credentials', icon: 'mdi-key-variant', description: 'Hardcoded keys, tokens and private keys in code, binaries and git history.' },
    { abbr: 'IaC', title: 'Infrastructure', icon: 'mdi-cloud-cog-outline', description: 'Terraform, HCL, Nix and Kubernetes misconfiguration detection.' },
    { abbr: 'Containers', title: 'Images', icon: 'mdi-docker', description: 'Dockerfile / Containerfile base-image vulns and best-practice gaps.' },
    { abbr: 'Licenses', title: 'Compliance', icon: 'mdi-scale-balance', description: 'SPDX license detection with GPL / AGPL / SSPL flagging.' },
]

// ── Secrets section ───────────────────────────────────────────────────────────
const secretCategories = [
    { icon: 'mdi-cloud-lock-outline', title: 'Cloud providers', desc: 'AWS, Azure, GCP, Alibaba, DigitalOcean, OCI keys & tokens' },
    { icon: 'mdi-source-branch', title: 'Source control', desc: 'GitHub PAT / App, GitLab, Bitbucket, Azure DevOps' },
    { icon: 'mdi-robot-outline', title: 'AI providers', desc: 'OpenAI, Anthropic, Gemini, Cohere, Mistral, Hugging Face' },
    { icon: 'mdi-credit-card-outline', title: 'Payments', desc: 'Stripe, Square, Shopify, PayPal, Braintree, Adyen' },
    { icon: 'mdi-file-key-outline', title: 'Private keys', desc: 'RSA, EC, OpenSSH, PGP, age, WireGuard, PKCS#12' },
    { icon: 'mdi-database-lock-outline', title: 'Database URLs', desc: 'Postgres, MySQL, MongoDB, Redis, Snowflake connection strings' },
]

const secretSurfaces = [
    { icon: 'mdi-file-document-outline', title: 'Source files', desc: 'Every text file under 1 MiB across the working tree.' },
    { icon: 'mdi-cube-scan', title: 'Binaries', desc: 'Extracted strings plus EXIF metadata from images.' },
    { icon: 'mdi-history', title: 'Git history', desc: 'Recursively scans changes across commit history.' },
]

// ── Filterable integrations directory ─────────────────────────────────────────
const search = ref<string>('')
const tier = ref<string>('')

const filteredPlatforms = computed(() =>
    platforms.filter(p => {
        const q = search.value.trim().toLowerCase()

        return (!q || `${p.name} ${p.tagline} ${p.keywords}`.toLowerCase().includes(q))
            && (!tier.value || p.tier === tier.value)
    }),
)

const resetFilters = (): void => { search.value = ''; tier.value = '' }

// ── Reveal-on-scroll + lifecycle ──────────────────────────────────────────────
const observeReveal = (): void => {
    const observer = new IntersectionObserver(entries => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('revealed')
                observer.unobserve(entry.target)
            }
        })
    }, { threshold: 0.1, rootMargin: '0px 0px -50px 0px' })

    document.querySelectorAll('.reveal-on-scroll').forEach(el => observer.observe(el))
}

const scrollToSetup = (): void => {
    document.getElementById('setup-guide')?.scrollIntoView({ behavior: 'smooth' })
    ga4.trackInteraction('get_started_clicked', 'engagement', 'quality_gate_hero')
}

onMounted(async () => {
    ga4.trackPageView('/features/quality-gate')
    try {
        const response = await fetch(pluginRulesUrl)
        if (response.ok) dataset.value = await response.json()
    } catch {
        /* fall back to baked-in defaults */
    } finally {
        nextTick(observeReveal)
    }
})
</script>

<template>
    <SeoPageLayout
        title="Quality Gate: Fail builds on the risk that matters"
        description="Vulnesis's quality gate fails CI on the security risk your org cares about: severity, malware, exploits, end-of-life and supply-chain hygiene. One vulnesis scan command, enforced org-wide. Org policy always wins."
        keywords="quality gate, CI security gate, vulnesis scan, supply chain security, OPA, Rego, policy as code, secrets scanning, SAST, SCA, DevSecOps, fail the build"
    >
        <div class="qg-page">
            <!-- 1. Announcement hero -->
            <MkHero
                eyebrow="New: Announcing the Quality Gate"
                :meta="`${integrationCount} integrations · ${totalRulesetCount} rulesets · ${fmt(totalRuleCount)} rules`"
                :docs-href="DOCS.qualityGate"
                docs-label="Quality Gate docs"
                docs-track="docs_quality_gate"
            >
                <template #title>
                    Fail the build on the<br>
                    <span class="text-accent">risk that matters.</span>
                </template>
                <template #lede>
                    <p class="mk-hero__lede hero-sub">
                        One <span class="hero-mono">vulnesis scan</span> command turns your CI into a security gate,
                        blocking on severity, known malware, active exploits, end-of-life dependencies and
                        supply-chain hygiene. Set the policy once at the org level and
                        <strong>org policy always wins</strong> across every developer's scan.
                    </p>
                </template>
                <template #actions>
                    <button
                        type="button"
                        class="mk-hero-btn mk-hero-btn--sand"
                        @click="scrollToSetup"
                    >
                        Get started
                    </button>
                    <RouterLink
                        to="/resolve/quality-gate"
                        class="mk-hero-btn mk-hero-btn--mint"
                        @click="ga4.trackInteraction('configure_gate_clicked', 'engagement', 'quality_gate_hero')"
                    >
                        Configure org policy
                    </RouterLink>
                </template>
                <template #visual>
                    <div class="terminal-window">
                        <div class="terminal-bar">
                            <span class="dot" /><span class="dot" /><span class="dot" />
                            <span class="terminal-url">Terminal</span>
                        </div>
                        <pre class="terminal-body"><code><span class="t-prompt">$</span> <span class="t-cmd">vulnesis scan</span> --severity high --block-malware --exploits active

<span class="t-dim">Applying org quality gate...</span>
<span class="t-ok">org policy applied: --exploits active superseded to weaponized</span>

<span class="t-header"> GATE RESULT </span>
 <span class="t-crit">MALWARE</span>   <span class="t-file">colors@1.4.1</span>     known malicious package
 <span class="t-crit">CRITICAL</span>  CVE-2024-38816   spring-webmvc@6.1.12
 <span class="t-high">EXPLOIT</span>   CVE-2024-3094    actively exploited (KEV)
 <span class="t-med">EOL</span>       node@16          end-of-life, no patches

<span class="t-err">Exit 1: gate failed: 1 malware, 1 critical, 1 weaponized exploit</span></code></pre>
                    </div>
                </template>
            </MkHero>

            <!-- Product screenshots -->
            <MarketingShowcase
                id="in-the-console"
                :shots="qualityGateShots"
                tone="sand"
            />

            <!-- 2. Why a quality gate / org policy wins -->
            <MkBand class="qg-why">
                <div class="mk-head">
                    <p class="mk-ey reveal-on-scroll">
                        Policy as code
                    </p>
                    <h2 class="mk-h2 reveal-on-scroll">
                        Set the bar once. Enforce it everywhere.
                    </h2>
                    <p class="mk-lede reveal-on-scroll">
                        Developers pass their own flags locally, but the moment a scan is authenticated, your
                        organisation's policy takes over. Any value you set in the org gate overrides the
                        corresponding CLI flag, so a stricter baseline can never be downgraded from a feature branch.
                    </p>
                </div>
                <div class="mk-g3">
                    <div class="mk-card why-card reveal-on-scroll">
                        <Icon
                            icon="mdi:account-cog-outline"
                            width="24"
                            class="why-icon"
                        />
                        <h3 class="mk-card__title why-title">
                            Org policy always wins
                        </h3>
                        <p class="mk-card__desc why-text">
                            A set org value supersedes the developer's flag, including stricter thresholds. Unset values fall back to each scan's own flags.
                        </p>
                    </div>
                    <div class="mk-card why-card reveal-on-scroll">
                        <Icon
                            icon="mdi:source-branch-check"
                            width="24"
                            class="why-icon"
                        />
                        <h3 class="mk-card__title why-title">
                            One exit code
                        </h3>
                        <p class="mk-card__desc why-text">
                            The gate fails the build with a single non-zero exit: no parsing, no scripting. Drops into any CI step or AI agent loop.
                        </p>
                    </div>
                    <div class="mk-card why-card reveal-on-scroll">
                        <Icon
                            icon="mdi:tune-vertical"
                            width="24"
                            class="why-icon"
                        />
                        <h3 class="mk-card__title why-title">
                            Risk-tuned, not noisy
                        </h3>
                        <p class="mk-card__desc why-text">
                            Gate on severity, exploit maturity, malware, EOL and supply-chain age; block only on what your team has decided actually matters.
                        </p>
                    </div>
                </div>
            </MkBand>

            <!-- 3. Setup guide: multi-platform code switcher -->
            <MkBand
                id="setup-guide"
                class="qg-setup"
            >
                <div class="mk-head">
                    <p class="mk-ey reveal-on-scroll">
                        Setup guide
                    </p>
                    <h2 class="mk-h2 reveal-on-scroll">
                        Add the gate to your pipeline
                    </h2>
                    <p class="mk-lede reveal-on-scroll">
                        Pick your platform. Install the CLI, authenticate so org policy applies, and run
                        <span class="qg-mono">vulnesis scan</span> with the gate flags that fit your risk appetite.
                    </p>
                </div>
                <div class="switcher reveal-on-scroll">
                    <div class="switcher-tabs">
                        <button
                            v-for="p in switcherPlatforms"
                            :key="p.value"
                            type="button"
                            class="switcher-tab"
                            :class="{ active: selectedPlatform === p.value }"
                            :aria-pressed="selectedPlatform === p.value"
                            @click="selectedPlatform = p.value"
                        >
                            <VIcon
                                :icon="p.icon"
                                size="16"
                            />
                            <span>{{ p.title }}</span>
                        </button>
                    </div>
                    <div class="switcher-body">
                        <p class="switcher-desc">
                            {{ activeSnippet.description }}
                        </p>
                        <div class="code-shell">
                            <div class="code-shell-bar">
                                <span class="code-lang">{{ activeSnippet.lang }}</span>
                                <button
                                    type="button"
                                    class="copy-btn"
                                    @click="copyCode"
                                >
                                    <VIcon
                                        :icon="copied ? 'mdi-check' : 'mdi-content-copy'"
                                        size="15"
                                    />
                                    <span>{{ copied ? 'Copied' : 'Copy' }}</span>
                                </button>
                            </div>
                            <pre class="code-block"><code v-html="highlightedCode" /></pre>
                        </div>
                    </div>
                </div>
                <p class="setup-foot reveal-on-scroll">
                    Need a platform-specific walkthrough? Browse the
                    <a
                        href="#integrations"
                        class="inline-link"
                    >{{ integrationCount }} integration guides</a> below.
                </p>
            </MkBand>

            <!-- 4. Gate-flag reference panel -->
            <MkBand
                class="qg-flags"
                flush
            >
                <div class="mk-head">
                    <p class="mk-ey reveal-on-scroll">
                        Reference
                    </p>
                    <h2 class="mk-h2 mk-h2--sm reveal-on-scroll">
                        Every gate control
                    </h2>
                    <p class="mk-lede reveal-on-scroll">
                        Combine flags to match your risk appetite, or set the equivalent on your
                        <RouterLink
                            to="/resolve/quality-gate"
                            class="inline-link"
                        >
                            org policy
                        </RouterLink> so it applies to every member automatically.
                    </p>
                </div>
                <div class="mk-panel gates-panel reveal-on-scroll">
                    <div
                        v-for="group in gateGroups"
                        :key="group.category"
                        class="gate-group"
                    >
                        <div class="gate-header">
                            <span class="gate-dot" /><span class="gate-category">{{ group.category }}</span>
                        </div>
                        <div class="gate-flags">
                            <div
                                v-for="f in group.flags"
                                :key="f.flag"
                                class="gate-flag"
                            >
                                <code class="gate-flag-code">{{ f.flag }}</code>
                                <span class="gate-flag-desc">{{ f.description }}</span>
                            </div>
                        </div>
                    </div>
                </div>
            </MkBand>

            <!-- 5. Code-scanner highlight -->
            <MkBand class="qg-scanner">
                <div class="mk-head">
                    <p class="mk-ey reveal-on-scroll">
                        Powered by the code scanner
                    </p>
                    <h2 class="mk-h2 reveal-on-scroll">
                        One scan, six lenses
                    </h2>
                    <p class="mk-lede reveal-on-scroll">
                        The gate evaluates findings from every scan type the Vulnesis code scanner produces,
                        no extra tools, no extra passes.
                    </p>
                </div>
                <div class="mk-g3">
                    <div
                        v-for="s in scanTypes"
                        :key="s.abbr"
                        class="mk-card scan-card reveal-on-scroll"
                    >
                        <div class="scan-card-head">
                            <VIcon
                                :icon="s.icon"
                                size="22"
                                class="scan-icon"
                            />
                            <span class="mk-pill scan-abbr">{{ s.abbr }}</span>
                        </div>
                        <h3 class="mk-card__title scan-title">
                            {{ s.title }}
                        </h3>
                        <p class="mk-card__desc scan-desc">
                            {{ s.description }}
                        </p>
                    </div>
                </div>
                <RouterLink
                    to="/features/code-scanner"
                    class="mk-lk mk-lk--spaced ghost-link"
                    @click="ga4.trackInteraction('scanner_tour_clicked', 'engagement', 'quality_gate')"
                >
                    <span>Full scanner tour</span>
                    <Icon
                        icon="carbon:arrow-right"
                        width="16"
                    />
                </RouterLink>
            </MkBand>

            <!-- 6. OPA / Rego -->
            <MkBand
                class="qg-opa"
                tone="ink"
            >
                <div class="mk-split opa-row">
                    <div class="mk-split__text">
                        <p class="mk-ey mk-ey--mint reveal-on-scroll">
                            Open Policy Agent
                        </p>
                        <h2 class="mk-h2 mk-h2--on-dark mk-h2--sm opa-headline reveal-on-scroll">
                            Built on OPA &amp; Rego: policy as code, all the way down
                        </h2>
                        <p class="mk-body mk-body--lead mk-body--on-dark opa-text reveal-on-scroll">
                            Every rule the gate evaluates is an Open Policy Agent (Rego) module. Built-in SAST, secrets,
                            IaC and container rules ship with the CLI, and you load your own with a single flag: no
                            plugins, no proprietary DSL, just portable policy you can read, fork and version.
                        </p>
                        <ul class="opa-points reveal-on-scroll">
                            <li>
                                <Icon
                                    icon="carbon:checkmark"
                                    width="16"
                                /><span>Load external packs: <code>vulnesis scan --rule org/repo</code></span>
                            </li>
                            <li>
                                <Icon
                                    icon="carbon:checkmark"
                                    width="16"
                                /><span>Scope-isolated: a container pack never bleeds into secrets rules</span>
                            </li>
                            <li>
                                <Icon
                                    icon="carbon:checkmark"
                                    width="16"
                                /><span>CWE / CAPEC / ATT&amp;CK mapped, SARIF 2.1.0 output</span>
                            </li>
                        </ul>
                        <div class="mk-actions">
                            <RouterLink
                                to="/rules-registry"
                                class="mk-btn mk-btn--sand btn-cyan reveal-on-scroll"
                                @click="ga4.trackInteraction('rules_registry_clicked', 'engagement', 'quality_gate_opa')"
                            >
                                Browse the Rules Registry
                            </RouterLink>
                        </div>
                    </div>
                    <div class="mk-split__media">
                        <div class="opa-snippet reveal-on-scroll">
                            <div class="opa-snippet-bar">
                                <span>vnx-cmdi-001.rego</span>
                            </div>
                            <pre class="opa-code"><code><span class="t-rego-kw">package</span> vulnetix.sast.cmdi

<span class="t-comment"># Flag user input flowing into os command exec</span>
metadata := {
    <span class="t-rego-str">"id"</span>: <span class="t-rego-str">"VULN-CMDI-001"</span>,
    <span class="t-rego-str">"kind"</span>: <span class="t-rego-str">"sast"</span>,
    <span class="t-rego-str">"severity"</span>: <span class="t-rego-str">"critical"</span>,
    <span class="t-rego-str">"cwe"</span>: [<span class="t-rego-str">"CWE-78"</span>],
}

deny <span class="t-rego-kw">contains</span> finding <span class="t-rego-kw">if</span> {
    some call <span class="t-rego-kw">in</span> input.exec_calls
    call.tainted
    finding := sprintf(<span class="t-rego-str">"%s: untrusted input"</span>, [call.fn])
}</code></pre>
                        </div>
                    </div>
                </div>
            </MkBand>

            <!-- 7. Secrets scanning -->
            <MkBand class="qg-secrets">
                <div class="mk-head">
                    <p class="mk-ey reveal-on-scroll">
                        Secrets detection
                    </p>
                    <h2 class="mk-h2 reveal-on-scroll">
                        Stop credentials before they ship
                    </h2>
                    <p class="mk-lede reveal-on-scroll">
                        <strong>{{ fmt(secretRuleCount) }}</strong> built-in secret rules catch hardcoded keys, tokens and
                        private keys across source files, binaries and git history, and the gate can fail the build the
                        moment one appears.
                    </p>
                </div>
                <div class="mk-g3">
                    <div
                        v-for="c in secretCategories"
                        :key="c.title"
                        class="mk-card secret-card reveal-on-scroll"
                    >
                        <VIcon
                            :icon="c.icon"
                            size="24"
                            class="secret-icon"
                        />
                        <div>
                            <h3 class="secret-title">
                                {{ c.title }}
                            </h3>
                            <p class="secret-desc">
                                {{ c.desc }}
                            </p>
                        </div>
                    </div>
                </div>
                <div class="surfaces reveal-on-scroll">
                    <div
                        v-for="s in secretSurfaces"
                        :key="s.title"
                        class="surface-chip"
                    >
                        <VIcon
                            :icon="s.icon"
                            size="18"
                        />
                        <div>
                            <strong>{{ s.title }}</strong>
                            <span>{{ s.desc }}</span>
                        </div>
                    </div>
                </div>
                <div class="secrets-foot">
                    <div class="mk-term secrets-cmd reveal-on-scroll">
                        <code>vulnesis secrets --severity high</code>
                    </div>
                    <RouterLink
                        to="/features/secrets-scanning"
                        class="mk-lk ghost-link"
                        @click="ga4.trackInteraction('secrets_deepdive_clicked', 'engagement', 'quality_gate')"
                    >
                        <span>Secrets scanning deep dive</span>
                        <Icon
                            icon="carbon:arrow-right"
                            width="16"
                        />
                    </RouterLink>
                </div>
            </MkBand>

            <!-- 8. Rules-registry panel -->
            <MkBand
                class="qg-registry"
                flush
            >
                <div class="mk-panel mk-panel--ink registry-card reveal-on-scroll">
                    <div class="registry-copy">
                        <p class="mk-ey mk-ey--mint">
                            Rules Registry
                        </p>
                        <h2 class="mk-h2 mk-h2--on-dark mk-h2--sm registry-headline">
                            {{ totalRulesetCount }} rulesets. {{ fmt(totalRuleCount) }} rules. One flag.
                        </h2>
                        <p class="mk-body mk-body--lead mk-body--on-dark registry-text">
                            Load any community or official ruleset into the gate with
                            <code>vulnesis scan --rule org/repo</code>. Filter by language, category and severity in the
                            live registry.
                        </p>
                        <div class="mk-actions">
                            <RouterLink
                                to="/rules-registry"
                                class="mk-btn mk-btn--sand btn-cyan"
                                @click="ga4.trackInteraction('rules_registry_clicked', 'engagement', 'quality_gate_cta')"
                            >
                                Open the Rules Registry
                            </RouterLink>
                        </div>
                    </div>
                    <div class="registry-stats">
                        <div
                            v-for="k in rulesByKind"
                            :key="k.kind"
                            class="registry-stat"
                        >
                            <span class="registry-stat-num">{{ fmt(k.count) }}</span>
                            <span class="registry-stat-label">{{ k.label }}</span>
                        </div>
                    </div>
                </div>
            </MkBand>

            <!-- 9. Filterable integrations directory -->
            <MkBand
                id="integrations"
                class="qg-integrations"
            >
                <div class="mk-head">
                    <p class="mk-ey reveal-on-scroll">
                        Integrations
                    </p>
                    <h2 class="mk-h2 reveal-on-scroll">
                        Runs in every pipeline you already use
                    </h2>
                    <p class="mk-lede reveal-on-scroll">
                        The same gate command drops into {{ integrationCount }} CI/CD platforms and runtimes.
                        Find your platform's step-by-step guide.
                    </p>
                </div>

                <div class="dir-controls reveal-on-scroll">
                    <div class="search-bar">
                        <Icon
                            icon="carbon:search"
                            class="search-icon"
                            width="18"
                        />
                        <input
                            v-model="search"
                            type="text"
                            placeholder="Search platforms (try github, kubernetes, jenkins, docker)"
                            class="search-input"
                            aria-label="Search integrations"
                        >
                        <button
                            v-if="search"
                            type="button"
                            class="search-clear"
                            aria-label="Clear"
                            @click="search = ''"
                        >
                            <Icon
                                icon="carbon:close"
                                width="14"
                            />
                        </button>
                    </div>
                    <div class="dir-filters">
                        <label class="filter">
                            <span class="filter-label">Tier</span>
                            <select v-model="tier">
                                <option value="">All</option>
                                <option value="primary">Primary</option>
                                <option value="secondary">Secondary</option>
                            </select>
                        </label>
                        <button
                            v-if="search || tier"
                            type="button"
                            class="reset-filters"
                            @click="resetFilters"
                        >
                            <Icon
                                icon="carbon:reset"
                                width="14"
                            /><span>Reset</span>
                        </button>
                    </div>
                </div>

                <div class="dir-count">
                    Integrations ({{ filteredPlatforms.length }})
                </div>

                <div
                    v-if="filteredPlatforms.length === 0"
                    class="dir-empty"
                >
                    <Icon
                        icon="carbon:no-image"
                        width="30"
                    />
                    <p>No platforms match your search.</p>
                </div>

                <div
                    v-else
                    class="mk-g4 dir-grid"
                >
                    <RouterLink
                        v-for="p in filteredPlatforms"
                        :key="p.routeSlug"
                        :to="`/integrations/${p.routeSlug}`"
                        class="mk-card dir-card"
                        @click="ga4.trackInteraction('integration_clicked', 'engagement', p.routeSlug)"
                    >
                        <div class="dir-card-head">
                            <img
                                :src="p.icon"
                                :alt="p.name"
                                width="26"
                                height="26"
                                loading="lazy"
                            >
                            <span class="dir-name">{{ p.name }}</span>
                            <span
                                v-if="p.tier === 'primary'"
                                class="dir-tier"
                            >Primary</span>
                        </div>
                        <p class="dir-tagline">
                            {{ p.tagline }}
                        </p>
                    </RouterLink>
                </div>
            </MkBand>

            <!-- 10. Bottom CTA -->
            <MkCta
                eyebrow="Quality gate"
                lede="Install the CLI, set your org policy, and every scan, local, agent or CI, enforces the same bar."
                location="quality_gate_bottom"
                :docs-href="DOCS.qualityGate"
                docs-label="Quality Gate documentation"
                docs-track="docs_quality_gate_footer"
            >
                <template #title>
                    Turn on the gate <em>today</em>
                </template>
                <div class="cta-install">
                    <code>curl -fsSL https://cli.vulnes.is/install.sh | sh</code>
                </div>
                <template #actions>
                    <RouterLink
                        to="/resolve/quality-gate"
                        class="mk-cta__btn mk-cta__btn--sand"
                        @click="ga4.trackInteraction('configure_gate_clicked', 'engagement', 'quality_gate_bottom')"
                    >
                        Configure your gate
                    </RouterLink>
                    <RouterLink
                        to="/rules-registry"
                        class="mk-cta__btn mk-cta__btn--ghost"
                        @click="ga4.trackInteraction('rules_registry_clicked', 'engagement', 'quality_gate_bottom')"
                    >
                        Browse the rules
                    </RouterLink>
                </template>
            </MkCta>
        </div>
    </SeoPageLayout>
</template>

<style lang="scss" scoped>
@use "@styles/marketing" as mk;

.qg-page {
    @include mk.root;
    @include mk.all;
    @include mk.reveal;
}

// ── Shared ────────────────────────────────────────────────────────────────────
.qg-mono, .hero-mono { font-family: mk.$mono; font-size: 0.92em; }

.inline-link {
    font-family: mk.$mono;
    font-weight: 500;
    color: mk.$mint-on-light;
    text-decoration: none;

    &:hover { text-decoration: underline; }
}

.ghost-link:hover { gap: 10px; }

// ── 1. Hero visual ────────────────────────────────────────────────────────────
.hero-sub strong { color: var(--vx-white); }

.terminal-window {
    background: color-mix(in srgb, var(--vx-white) 3%, transparent);
    border: 1px solid color-mix(in srgb, var(--vx-white) 8%, transparent);
    border-radius: 16px;
    overflow: hidden;
    box-shadow: 0 26px 70px color-mix(in srgb, var(--vx-black) 45%, transparent);
}

.terminal-bar {
    display: flex;
    align-items: center;
    gap: 6px;
    height: 30px;
    padding: 0 12px;
    background: var(--vx-ink-2);
    border-bottom: 1px solid var(--vx-hairline-on-dark);

    .dot { width: 9px; height: 9px; border-radius: 50%; background: mk.bone(25%); }
    .terminal-url { margin-left: 8px; font-family: mk.$mono; font-size: 11px; color: mk.bone(65%); }
}

.terminal-body {
    margin: 0;
    padding: 18px 20px;
    font-family: mk.$mono;
    font-size: 12.5px;
    line-height: 1.7;
    color: var(--vx-bone);
    overflow-x: auto;

    // The global `code {}` rule would otherwise win over the inherited colour on the dark ground.
    code { color: inherit; background: transparent; padding: 0; font-size: inherit; font-weight: inherit; border-radius: 0; }

    .t-prompt { color: mk.$on-dark-faint; }
    .t-cmd { color: var(--vx-mint); font-weight: 600; }
    .t-dim { color: mk.bone(65%); }
    .t-ok { color: var(--vx-mint-light); }
    .t-header { background: mk.bone(14%); color: var(--vx-white); font-weight: 600; padding: 0 4px; }
    .t-crit { color: var(--vx-coral); font-weight: 600; }
    .t-high { color: var(--vx-sand-amber); font-weight: 600; }
    .t-med { color: var(--vx-mint); font-weight: 600; }
    .t-file { color: var(--vx-sand); }
    .t-err { color: var(--vx-coral); font-weight: 600; }
}

// ── 2. Why ────────────────────────────────────────────────────────────────────
.why-icon { color: var(--vx-mint-strong); }
.why-title { margin-top: 12px; }

// ── 3. Setup switcher ─────────────────────────────────────────────────────────
.switcher {
    background: var(--vx-ink-2);
    border: 1px solid var(--vx-hairline-on-dark);
    border-radius: 16px;
    overflow: hidden;
}

.switcher-tabs {
    display: flex;
    flex-wrap: wrap;
    gap: 4px;
    padding: 10px;
    background: var(--vx-ink);
    border-bottom: 1px solid var(--vx-hairline-on-dark);
}

.switcher-tab {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    background: transparent;
    border: 1px solid transparent;
    border-radius: 6px;
    padding: 6px 12px;
    font: inherit;
    font-size: 13px;
    font-weight: 500;
    color: mk.bone(60%);
    cursor: pointer;
    transition: background-color 0.15s ease, color 0.15s ease;

    &:hover { color: var(--vx-bone); background: mk.bone(6%); }
    &:focus-visible { outline: 2px solid var(--vx-mint); outline-offset: 2px; }
    &.active { color: var(--vx-ink); background: var(--vx-mint); border-color: var(--vx-mint); font-weight: 600; }
}

.switcher-body { padding: 20px 24px 24px; }

.switcher-desc {
    font-size: 15px;
    line-height: 1.6;
    color: mk.$on-dark-body;
    margin: 0 0 16px;
}

.code-shell {
    background: var(--vx-ink-3);
    border: 1px solid mk.mint(20%);
    border-radius: 12px;
    overflow: hidden;
}

.code-shell-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 8px 14px;
    border-bottom: 1px solid var(--vx-hairline-on-dark);
}

.code-lang {
    font-family: mk.$mono;
    font-size: 11px;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: mk.$on-dark-faint;
}

.copy-btn {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    background: mk.bone(6%);
    border: 1px solid var(--vx-hairline-on-dark);
    border-radius: 6px;
    padding: 4px 10px;
    font: inherit;
    font-size: 12px;
    color: mk.$on-dark-body;
    cursor: pointer;

    &:hover { background: mk.bone(12%); color: var(--vx-white); }
}

.code-block {
    margin: 0;
    padding: 16px 18px;
    overflow-x: auto;
    font-family: mk.$mono;
    font-size: 12.5px;
    line-height: 1.65;
    color: var(--vx-bone);
    background: transparent;

    code { color: inherit; background: transparent; padding: 0; font-size: inherit; font-weight: inherit; }

    :deep(.token.comment) { color: mk.$on-dark-faint; font-style: italic; }
    :deep(.token.string) { color: var(--vx-sand); }
    :deep(.token.keyword), :deep(.token.atrule) { color: var(--vx-mint); }
    :deep(.token.function) { color: var(--vx-mint-light); }
    :deep(.token.punctuation) { color: mk.$on-dark-faint; }
    :deep(.token.property), :deep(.token.key) { color: var(--vx-mint); }
    :deep(.token.variable) { color: var(--vx-sand-amber); }
    :deep(.token.number), :deep(.token.boolean) { color: var(--vx-sand-amber); }
}

.setup-foot { font-size: 15px; color: var(--vx-fg-muted); margin: 24px 0 0; }

// ── 4. Gate flags ─────────────────────────────────────────────────────────────
.gates-panel {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 24px 40px;

    @media (max-width: mk.$bp-md) { grid-template-columns: minmax(0, 1fr); }
}

.gate-group { display: flex; flex-direction: column; gap: 10px; }
.gate-header { display: flex; align-items: center; gap: 8px; }
.gate-dot { width: 8px; height: 8px; border-radius: 50%; background: var(--vx-mint-strong); }

.gate-category {
    font-family: mk.$mono;
    font-size: 12px;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: mk.$mint-on-light;
}

.gate-flags { display: flex; flex-direction: column; gap: 10px; }
.gate-flag { display: flex; flex-direction: column; gap: 4px; }

.gate-flag-code {
    align-self: flex-start;
    font-family: mk.$mono;
    font-size: 13px;
    font-weight: 500;
    padding: 2px 8px;
    border-radius: 6px;
    color: var(--vx-ink);
    background: var(--vx-ink-05);
    border: 1px solid mk.$hair-soft;
}

.gate-flag-desc { font-size: 14px; color: var(--vx-fg-muted); line-height: 1.5; }

// ── 5. Scanner highlight ──────────────────────────────────────────────────────
.scan-card-head { display: flex; align-items: center; justify-content: space-between; }
.scan-icon { color: var(--vx-mint-strong); }
.scan-title { margin-top: 12px; }

// ── 6. OPA ────────────────────────────────────────────────────────────────────
.opa-headline { margin-bottom: 16px; }

.opa-points {
    list-style: none;
    padding: 0;
    margin: 20px 0 0;
    display: flex;
    flex-direction: column;
    gap: 10px;

    li { display: flex; align-items: flex-start; gap: 10px; font-size: 15px; color: mk.$on-dark-body; line-height: 1.5; }
    svg { color: var(--vx-mint); flex-shrink: 0; margin-top: 3px; }
    code { font-family: mk.$mono; font-size: 0.88em; color: var(--vx-mint); background: mk.mint(8%); padding: 1px 6px; border-radius: 6px; }
}

.opa-snippet {
    background: var(--vx-ink-3);
    border: 1px solid var(--vx-mint-30);
    border-radius: 12px;
    overflow: hidden;
    box-shadow: 0 26px 70px color-mix(in srgb, var(--vx-black) 45%, transparent);
}

.opa-snippet-bar {
    display: flex;
    align-items: center;
    height: 30px;
    padding: 0 14px;
    background: var(--vx-ink-2);
    font-family: mk.$mono;
    font-size: 11px;
    color: mk.bone(65%);
}

.opa-code {
    margin: 0;
    padding: 16px 18px;
    overflow-x: auto;
    font-family: mk.$mono;
    font-size: 12.5px;
    line-height: 1.65;
    color: var(--vx-bone);

    code { color: inherit; background: transparent; padding: 0; font-size: inherit; font-weight: inherit; }
    .t-rego-kw { color: var(--vx-mint); font-weight: 500; }
    .t-rego-str { color: var(--vx-sand); }
    .t-comment { color: mk.$on-dark-faint; font-style: italic; }
}

// ── 7. Secrets ────────────────────────────────────────────────────────────────
.secret-card { display: flex; gap: 14px; align-items: flex-start; }
.secret-icon { color: var(--vx-mint-strong); flex-shrink: 0; margin-top: 2px; }
.secret-title { font-size: 16px; font-weight: 600; color: var(--vx-ink); margin: 0 0 4px; }
.secret-desc { font-size: 14px; color: var(--vx-fg-muted); line-height: 1.5; margin: 0; }

.surfaces {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 16px;
    margin-top: 20px;

    @media (max-width: mk.$bp-sm) { grid-template-columns: minmax(0, 1fr); }
}

.surface-chip {
    display: flex;
    align-items: flex-start;
    gap: 10px;
    background: var(--vx-sand-30);
    border: 1px solid mk.$hair-soft;
    border-radius: 12px;
    padding: 14px 16px;

    .v-icon { color: var(--vx-mint-strong); margin-top: 2px; }
    strong { display: block; font-size: 14px; font-weight: 600; color: var(--vx-ink); margin-bottom: 2px; }
    span { font-size: 13px; color: var(--vx-fg-muted); line-height: 1.45; }
}

.secrets-foot {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 24px;
    margin-top: 32px;
}

.secrets-cmd {
    display: inline-block;

    code { font-family: mk.$mono; color: var(--vx-mint); background: transparent; padding: 0; }
}

// ── 8. Registry panel ─────────────────────────────────────────────────────────
.registry-card {
    display: grid;
    grid-template-columns: 1.2fr 1fr;
    gap: 40px;
    align-items: center;

    @media (max-width: mk.$bp-md) { grid-template-columns: minmax(0, 1fr); }
}

.registry-headline { margin-bottom: 14px; }

.registry-text code {
    font-family: mk.$mono;
    font-size: 0.88em;
    color: var(--vx-mint);
    background: mk.mint(8%);
    padding: 1px 6px;
    border-radius: 6px;
}

.registry-stats {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 12px;

    @media (max-width: mk.$bp-sm) { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}

.registry-stat {
    display: flex;
    flex-direction: column;
    gap: 4px;
    background: mk.bone(4%);
    border: 1px solid var(--vx-hairline-on-dark);
    border-radius: 10px;
    padding: 12px 14px;
}

.registry-stat-num { font-family: mk.$display; font-weight: 400; font-size: 28px; line-height: 1; color: var(--vx-mint); }
.registry-stat-label { font-family: mk.$mono; font-size: 11px; letter-spacing: 0.12em; text-transform: uppercase; color: mk.$on-dark-faint; }

// ── 9. Integrations directory ─────────────────────────────────────────────────
.dir-controls {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    margin: 0 0 16px;
}

.search-bar {
    display: flex;
    align-items: center;
    gap: 10px;
    flex: 1;
    min-width: 260px;
    background: var(--vx-white);
    border: 1px solid mk.$hair;
    border-radius: 10px;
    padding: 10px 14px;
    transition: border-color 0.2s ease, box-shadow 0.2s ease;

    &:focus-within { border-color: var(--vx-mint-strong); box-shadow: 0 0 0 3px mk.mint(20%); }
}

.search-icon { color: mk.ink(40%); flex-shrink: 0; }

.search-input {
    flex: 1;
    border: none;
    outline: none;
    background: transparent;
    font: inherit;
    font-size: 15px;
    color: var(--vx-ink);

    &::placeholder { color: mk.ink(40%); }
}

.search-clear {
    background: var(--vx-ink-05);
    border: none;
    border-radius: 50%;
    width: 22px;
    height: 22px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    color: var(--vx-fg-muted);

    &:hover { background: mk.ink(12%); color: var(--vx-ink); }
}

.dir-filters { display: inline-flex; align-items: center; gap: 8px; }

.filter {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-size: 14px;
    color: var(--vx-fg-muted);

    select {
        appearance: none;
        background-color: var(--vx-white);
        border: 1px solid mk.$hair;
        border-radius: 6px;
        padding: 6px 28px 6px 10px;
        font: inherit;
        font-size: 14px;
        color: var(--vx-ink);
        cursor: pointer;
        background-image: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='10' height='6' viewBox='0 0 10 6'><path fill='%23001614' d='M0 0l5 6 5-6z'/></svg>");
        background-repeat: no-repeat;
        background-position: right 9px center;

        &:focus { outline: none; border-color: var(--vx-mint-strong); box-shadow: 0 0 0 3px mk.mint(20%); }
    }
}

.filter-label { font-weight: 500; }

.reset-filters {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    background: transparent;
    border: 1px solid mk.$hair;
    border-radius: 6px;
    padding: 6px 10px;
    font: inherit;
    font-size: 13px;
    color: var(--vx-fg-muted);
    cursor: pointer;

    &:hover { border-color: var(--vx-mint-strong); color: mk.$mint-on-light; }
}

.dir-count {
    font-family: mk.$mono;
    font-size: 12px;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: var(--vx-fg-muted);
    margin: 8px 0 16px;
    padding-bottom: 8px;
    border-bottom: 1px solid mk.$hair-soft;
}

.dir-card { display: flex; flex-direction: column; padding: 16px 18px; }
.dir-card-head { display: flex; align-items: center; gap: 9px; margin-bottom: 8px; }
.dir-name { font-size: 15px; font-weight: 600; color: var(--vx-ink); }

.dir-tier {
    margin-left: auto;
    font-family: mk.$mono;
    font-size: 10px;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: mk.$mint-on-light;
    background: mk.mint(14%);
    padding: 2px 6px;
    border-radius: 999px;
}

.dir-tagline { font-size: 13px; color: var(--vx-fg-muted); line-height: 1.45; margin: 0; }

.dir-empty {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 10px;
    padding: 48px 16px;
    color: var(--vx-fg-muted);

    p { margin: 0; font-size: 15px; }
}

// ── 10. Closing CTA ───────────────────────────────────────────────────────────
.cta-install {
    display: inline-block;
    margin-top: 24px;
    background: var(--vx-ink-3);
    border: 1px solid mk.mint(20%);
    border-radius: 10px;
    padding: 12px 20px;

    code { font-family: mk.$mono; font-size: 14px; color: var(--vx-mint); background: transparent; padding: 0; }
}
</style>
