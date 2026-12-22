<script setup lang="ts">
// Public marketing page for the Vulnesis code scanner. Each section draws its own
// mechanism as SVG (`src/components/code-scanner/`): the silo rewiring, one scan
// fanning out to twelve categories, rule anatomy, suppression drift, test-code
// detection, custom rules, the agent loop, a quality-gate simulator, the local
// boundary, the evidence map and the open benchmark (`.repo/code-scanner-page.md`).
import SeoPageLayout from '@/components/SeoPageLayout.vue'
import MarketingShot from '@/components/marketing/marketing-shot.vue'
import MkBand from '@/components/marketing/mk-band.vue'
import MkCta from '@/components/marketing/mk-cta.vue'
import MkHero from '@/components/marketing/mk-hero.vue'
import CsAgentLoop from '@/components/code-scanner/cs-agent-loop.vue'
import CsBenchmarkChart from '@/components/code-scanner/cs-benchmark-chart.vue'
import CsCustomRuleFlow from '@/components/code-scanner/cs-custom-rule-flow.vue'
import CsEvidenceMap from '@/components/code-scanner/cs-evidence-map.vue'
import CsLocalBoundary from '@/components/code-scanner/cs-local-boundary.vue'
import CsQualityGate from '@/components/code-scanner/cs-quality-gate.vue'
import CsRuleAnatomy from '@/components/code-scanner/cs-rule-anatomy.vue'
import CsScanFanout from '@/components/code-scanner/cs-scan-fanout.vue'
import CsSiloDiagram from '@/components/code-scanner/cs-silo-diagram.vue'
import CsSuppressionDrift from '@/components/code-scanner/cs-suppression-drift.vue'
import CsTestCodeTree from '@/components/code-scanner/cs-test-code-tree.vue'
import { BENCHMARK, BENCHMARK_TOTAL, BENCHMARK_URL, benchmarkPct } from '@shared/code-scanner-content'
import { useGA4 } from '@shared/ga4-client'
import { onMounted, onUnmounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { DOCS } from '@/shared/docs-links'

const ga4 = useGA4()

onMounted(() => {
    ga4.trackPageView('/features/code-scanner')

    const script = document.createElement('script')

    script.type = 'application/ld+json'
    script.textContent = JSON.stringify({
        '@context': 'https://schema.org',
        '@graph': [
            {
                '@type': 'SoftwareApplication',
                '@id': 'https://www.vulnes.is/features/code-scanner#software',
                name: 'Vulnesis Code Scanner',
                applicationCategory: 'SecurityApplication',
                operatingSystem: 'Cross-platform',
                offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD', description: 'Free tier available' },
                featureList: ['SCA', 'IaC Scanning', 'Container Scanning', 'License Compliance', 'SBOM', 'CBOM', 'VEX', 'Secrets Detection', 'SAST', 'Code Quality Linting', 'Malware Scanning', 'AI-BOM', 'Post-Quantum Readiness', 'AI Security', 'DevSecOps'],
                creator: { '@id': 'https://www.vulnes.is/#organization' },
            },
            {
                '@type': 'Service',
                '@id': 'https://www.vulnes.is/features/code-scanner#service',
                name: 'Code scanning',
                serviceType: 'Application security testing',
                areaServed: 'Worldwide',
                provider: { '@type': 'Organization', name: 'Vulnesis', url: 'https://www.vulnes.is' },
            },
        ],
    })
    document.head.appendChild(script)
})

onUnmounted(() => {
    const script = document.head.querySelector('script[type="application/ld+json"]')

    if (script) script.remove()
})

const trackCta = (location: string, text: string): void => {
    ga4.trackEvent('cta_click', { button_location: location, button_text: text, page: 'code-scanner' })
}

const trackCrossLink = (target: string): void => {
    ga4.trackInteraction('cross_link_click', 'navigation', target)
}

const trackFeature = (feature: string): void => {
    ga4.trackEvent('feature_interaction', { feature_name: feature, page_location: window.location.href, page_title: document.title })
}

interface Teaser {
    eyebrow: string
    title: string
    body: string
    links: { to: string, label: string }[]
}

const teasers: Teaser[] = [
    {
        eyebrow: 'Supply chain defence',
        title: 'Malware detection and package trust',
        body: 'Dependency confusion, typosquatting, account takeovers and malicious install scripts are not vulnerabilities in a package. They are the package. The malware engine reads the dependency files already on disk and reports the signal that made the verdict.',
        links: [{ to: '/features/malscan', label: 'How malware scanning works' }, { to: '/features/package-firewall', label: 'Block it at install time' }],
    },
    {
        eyebrow: 'Inventory beyond dependencies',
        title: 'Two more bills of materials, from the same scan',
        body: 'vulnesis aibom inventories the agents, SDKs and models that arrived without a procurement process, and vulnesis cbom the cryptography you will migrate when the maths changes. Both land as CycloneDX beside everything else.',
        links: [{ to: '/features/ai-bom', label: 'AI bill of materials' }, { to: '/features/cbom', label: 'Cryptography bill of materials' }],
    },
    {
        eyebrow: 'Dependencies',
        title: 'Beyond "is the package installed?"',
        body: 'Vulnesis also reads installed package trees, CI configuration, task recipes, container images and compiled binaries, then uses tree-sitter to work out whether your code reaches the affected symbol at all.',
        links: [{ to: '/features/sca', label: 'How dependency scanning works' }, { to: '/features/safe-patching', label: 'See how it patches' }],
    },
    {
        eyebrow: 'Beyond the repository',
        title: 'GitHub workflow, settings and org posture',
        body: 'vulnesis gha is a separate command from vulnesis scan. It audits workflows, the actions they pull, repository settings and organisation policy with 63 rules, gates a pull request in GitHub Actions, and maps the known ways malware spreads through GitHub.',
        links: [{ to: '/features/github-scanning', label: 'GitHub scanning' }, { to: '/integrations/github-actions', label: 'GitHub Actions integration' }],
    },
]

const techFeatures: { title: string, body: string }[] = [
    { title: 'Multi-source prioritisation', body: 'CVSS gives impact, EPSS or Coalition ESS gives likelihood and SSVC adds context, so you can answer "should I fix this first?"' },
    { title: 'Full dependency graph', body: '--show-introduced-paths traces the chain from a direct dependency to the vulnerable transitive one, so you know what to update.' },
    { title: 'Attacker activity', body: 'Whether an exploit exists, is a proof of concept, is weaponised or is seen in live attacks, and whether it is on a KEV list.' },
    { title: 'Local memory', body: 'Scan history and triage decisions persist in local memory you control, so a fixed vulnerability that comes back is flagged as a regression.' },
]

const ciPlatforms: { name: string, logo: string }[] = [
    { name: 'GitHub Actions', logo: '/icons/tools/github.svg' },
    { name: 'GitLab CI', logo: '/icons/tools/gitlab.svg' },
    { name: 'Jenkins', logo: '/icons/tools/jenkins.svg' },
    { name: 'CircleCI', logo: '/icons/tools/circleci.svg' },
    { name: 'Azure DevOps', logo: '/icons/tools/azuredevops.svg' },
    { name: 'Bitbucket', logo: '/icons/tools/bitbucket.svg' },
    { name: 'Buildkite', logo: '/icons/tools/buildkite.svg' },
    { name: 'Travis CI', logo: '/icons/tools/travisci.svg' },
    { name: 'Drone', logo: '/icons/tools/drone.svg' },
    { name: 'Tekton', logo: '/icons/tools/tekton.svg' },
    { name: 'AWS CodeBuild', logo: '/icons/tools/awscodebuild.svg' },
    { name: 'Google Cloud Build', logo: '/icons/tools/gcloudbuild.svg' },
]

const ruleFlags: { flag: string, body: string }[] = [
    { flag: '--rule org/repo', body: 'Load custom rules from any Git repository. Cached locally and refreshed on each scan.' },
    { flag: '--rule-registry', body: 'Use GitLab, Bitbucket, a self-hosted Git server or SSH instead of GitHub.' },
    { flag: '--disable-default-rules', body: 'Run only your rules when security has replaced the built-ins.' },
    { flag: '--rule-id <ID>', body: 'Run a single rule by ID to test new policy or debug one in isolation.' },
]

const leader = BENCHMARK[0]
const runnerUp = BENCHMARK[1]
</script>

<template>
    <SeoPageLayout
        title="Code Scanner: SCA, SAST, secrets, IaC, container, licence and SBOM in one"
        description="Vulnesis Code Scanner unifies SCA, SAST, secrets detection, IaC, container, license, SBOM, VEX, malware scanning, CBOM and AI-BOM in a single command. Built for AI coding agents and CI pipelines. 40+ ecosystems, 60+ manifest formats."
        keywords="code scanner, SCA, SAST, secrets detection, static analysis, IaC scanning, container scanning, license compliance, SBOM, VEX, AI security agents, DevSecOps, CycloneDX, dependency scanning"
    >
        <div class="cs">
            <!-- Hero: kept, with the terminal verbatim -->
            <MkHero
                eyebrow="Vulnesis code scanner"
                lede="You shouldn't need fourteen tools to answer one question: is this code safe to ship? SCA, SAST, secrets, IaC, containers, licences, SBOM, VEX, malware, CBOM and AI-BOM come from a single command. It runs locally, inside AI coding agents, or in any CI pipeline."
                meta="40+ ecosystems · 60+ manifest formats · 2995+ built-in static rules"
            >
                <template #title>
                    One scanning tool. <em>Comprehensive coverage.</em>
                </template>
                <template #actions>
                    <RouterLink
                        to="/resolve/register"
                        class="mk-hero-btn mk-hero-btn--sand"
                        @click="trackCta('hero', 'Get Free API Key')"
                    >
                        Get a free API key
                    </RouterLink>
                    <RouterLink
                        to="/rules-registry"
                        class="mk-hero-btn mk-hero-btn--mint"
                        @click="trackCta('hero', 'Browse Rule Registry')"
                    >
                        Browse the rule registry
                    </RouterLink>
                    <a
                        :href="DOCS.cli"
                        target="_blank"
                        rel="noopener noreferrer"
                        class="mk-hero-btn mk-hero-btn--mint"
                        @click="trackCrossLink('docs_cli')"
                    >View docs</a>
                </template>
                <template #visual>
                    <div
                        class="cs-term"
                        role="img"
                        aria-label="Terminal: vulnesis scan finds 12 manifests across 4 ecosystems, reports malware, CVEs, a secret, a SAST finding and a quality finding, writes the SBOM, SARIF and VEX, and exits 1."
                    >
                        <div class="cs-term__bar">
                            <i /><i /><i /><span>Terminal</span>
                        </div>
                        <pre class="cs-term__body"><span class="d">$ curl -fsSL https://cli.vulnes.is/install.sh | sh</span>
<span class="o">✓ Vulnesis CLI installed</span>

<span class="c">$ vulnesis scan</span> --severity high --block-malware --exploits active

<span class="d">Discovering manifests...</span>
<span class="o">Found 12 manifest files across 4 ecosystems</span>

<span class="d">Scanning dependencies...</span>
  <span class="f">package-lock.json</span>    <span class="n">847 packages</span>
  <span class="f">go.sum</span>               <span class="n">124 packages</span>
  <span class="f">poetry.lock</span>          <span class="n">96 packages</span>
  <span class="f">Dockerfile</span>           <span class="n">1 base image</span>
  <span class="f">*.tf</span>                 <span class="n">3 providers</span>

<span class="hd"> FINDINGS </span>
 <span class="cr">MALWARE</span>   <span class="f">colors@1.4.1</span>        known malicious package
 <span class="cr">CRITICAL</span>  CVE-2024-38816  spring-webmvc@6.1.12
 <span class="hi">HIGH</span>      CVE-2024-47176  cups-browsed@2.0.0
 <span class="me">MEDIUM</span>    CVE-2024-45296  path-to-regexp@6.2.1

<span class="hd"> SAST / SECRETS </span>
 <span class="cr">SECRET</span>    VNX-SEC-001     <span class="f">src/config.py:14</span>   AWS access key
 <span class="hi">SAST</span>      VNX-PY-003      <span class="f">src/utils.py:88</span>    insecure pickle deserialization
 <span class="hi">QUALITY</span>   VNX-PY-001      <span class="f">.</span>                  missing Python lock file

<span class="d">SBOM written to</span> <span class="f">.vulnetix/sbom.cdx.json</span>
<span class="d">SAST report:</span>    <span class="f">.vulnetix/sast.sarif</span>
<span class="d">VEX statements:</span> <span class="n">2 resolved</span>, <span class="n">3 in-triage</span>
<span class="d">License findings:</span> <span class="n">1 GPL-3.0 flagged</span>

<span class="e">Exit 1: malware detected, secrets found, 2 findings exceed threshold</span></pre>
                    </div>
                </template>
            </MkHero>

            <!-- Silo problem -->
            <MkBand
                id="silo-problem"
                tone="sand"
            >
                <p class="cs-eb">
                    The status quo
                </p>
                <h2 class="cs-h2">
                    The category silo problem
                </h2>
                <p class="cs-lead">
                    Product security became fourteen procurement conversations. It was always one job: tell
                    the developer what to fix before shipping. Switch the view to see what changes when every
                    category writes to one place.
                </p>
                <CsSiloDiagram />
            </MkBand>

            <!-- Coverage: one read, twelve categories -->
            <MkBand
                id="coverage"
                tone="ink"
            >
                <p class="cs-eb">
                    Coverage
                </p>
                <h2 class="cs-h2">
                    One repository in, twelve categories out, three files and an exit code
                </h2>
                <p class="cs-lead">
                    The scanner reads the repository once. Each category takes what it needs from that read and
                    writes to the same artefacts. Pick a category to follow its path.
                </p>
                <CsScanFanout @cross-link="trackCrossLink" />
                <div class="cs-shot">
                    <MarketingShot
                        name="scanner-results-spot"
                        :width="2400"
                        :height="1688"
                        alt="The Scanner Results page in the Resolve Platform. Filter chips for each scan category sit above a weekly chart of scans recorded and a list of scans grouped by repository."
                    />
                    <p class="cs-cap">
                        In the Resolve Platform: every run, filtered by the same categories.
                    </p>
                </div>
            </MkBand>

            <!-- Go deeper: the cross links the old page carried -->
            <MkBand id="go-deeper">
                <ul class="cs-teasers">
                    <li
                        v-for="t in teasers"
                        :key="t.title"
                    >
                        <p class="cs-eb">
                            {{ t.eyebrow }}
                        </p>
                        <h2>{{ t.title }}</h2>
                        <p>{{ t.body }}</p>
                        <div class="cs-teasers__links">
                            <RouterLink
                                v-for="l in t.links"
                                :key="l.to"
                                :to="l.to"
                                @click="trackCrossLink(l.to)"
                            >
                                {{ l.label }} →
                            </RouterLink>
                        </div>
                    </li>
                </ul>
            </MkBand>

            <!-- Static analysis: rule anatomy and the SARIF terminal -->
            <MkBand id="rules">
                <p class="cs-eb">
                    Static analysis
                </p>
                <h2 class="cs-h2">
                    Rules you can read. Findings you can act on.
                </h2>
                <p class="cs-lead">
                    SAST is an Open Policy Agent engine over your source tree. Every rule is a Rego module you can
                    open, and every finding arrives with the weakness, the attack pattern and the technique already
                    attached, plus a CWSS 1.0 vector so the score is a published method rather than a vendor number.
                </p>
                <CsRuleAnatomy />
                <div class="cs-two cs-mt">
                    <div class="cs-term">
                        <div class="cs-term__bar">
                            <i /><i /><i /><span>vulnesis sast</span>
                        </div>
                        <pre class="cs-term__body"><span class="c">$ vulnesis sast</span> --severity high

<span class="hi">HIGH</span>  <span class="f">internal/api/handler.go</span>:<span class="n">142</span>  VNX-GO-014
      SQL query built by string concatenation
<span class="d">      CWE-89 · CAPEC-66 · T1190 · CWSS 84.2</span>

<span class="cr">CRIT</span>  <span class="f">web/src/render.ts</span>:<span class="n">88</span>   VNX-NODE-007
      User input reaches innerHTML without sanitisation
<span class="d">      CWE-79 · CAPEC-63 · T1059.007 · CWSS 91.0</span>

<span class="d">suppressed</span>  <span class="n">3</span> <span class="d">·</span> <span class="d">test suite</span>  <span class="n">11</span> <span class="d">·</span> <span class="d">drifted</span>  <span class="n">1</span>
<span class="o">SARIF</span> .vulnetix/sast.sarif</pre>
                    </div>
                    <div>
                        <h3 class="cs-h3">
                            SARIF 2.1.0, with the snippet that caused it
                        </h3>
                        <p class="cs-lead cs-lead--sm">
                            Findings land in <code class="cs-i">.vulnetix/sast.sarif</code>, which GitHub code
                            scanning, your editor and every SARIF viewer already understand. Snippet width is yours
                            to set with <code class="cs-i">--snippet-context</code>, including turning snippets off
                            when the report travels somewhere source should not.
                        </p>
                        <p class="cs-lead cs-lead--sm cs-mt-s">
                            The last line of the run matters on the second run: what was suppressed, what was graded
                            as test code, and what drifted. The next two diagrams explain each.
                        </p>
                        <RouterLink
                            to="/features/sast"
                            class="cs-link"
                            @click="trackCrossLink('/features/sast')"
                        >
                            Everything vulnesis sast does →
                        </RouterLink>
                    </div>
                </div>
                <div class="cs-shot">
                    <MarketingShot
                        name="sast-spot"
                        :width="2400"
                        :height="1688"
                        alt="The Static Analysis page in the Resolve Platform. Tiles count open findings, aged findings and findings in test code. A weekly chart of SAST findings discovered sits above a table of findings with severity, rule, location and repository."
                    />
                    <p class="cs-cap">
                        In the Resolve Platform: findings by rule and location, with test code counted on its own.
                    </p>
                </div>
            </MkBand>

            <!-- The second run: suppression drift and test code -->
            <MkBand
                id="second-run"
                flush
            >
                <p class="cs-eb">
                    What makes it usable
                </p>
                <h2 class="cs-h2">
                    Most SAST tools fail on the second run
                </h2>
                <p class="cs-lead">
                    The first scan is easy. The hundredth is where suppressions have gone stale, test fixtures
                    dominate the report and nobody remembers why a rule fired.
                </p>
                <CsSuppressionDrift />
                <div class="cs-two cs-mt cs-two--center">
                    <div>
                        <p class="cs-eb">
                            Test code
                        </p>
                        <h3 class="cs-h3">
                            A finding in a fixture is not a finding in production
                        </h3>
                        <p class="cs-lead cs-lead--sm">
                            Test suites are full of hardcoded values, weak ciphers and deliberately broken input.
                            Vulnesis detects the test suite three ways and grades those findings on their own, so
                            they keep their evidence without drowning the report.
                        </p>
                    </div>
                    <CsTestCodeTree />
                </div>
            </MkBand>

            <!-- Custom rules on Open Policy Agent -->
            <MkBand
                id="opa"
                tone="ink"
            >
                <div class="cs-two">
                    <div>
                        <p class="cs-eb">
                            Open Policy Agent
                        </p>
                        <h2 class="cs-h2">
                            Your rules. Your policy. Your code.
                        </h2>
                        <p class="cs-lead">
                            SAST, secrets, IaC and container analysis run on Open Policy Agent, the CNCF-graduated
                            engine behind Conftest, Gatekeeper, Styra and Terraform Cloud. Every built-in rule is
                            Rego, the same language your platform team may already use. No proprietary DSL.
                        </p>
                        <dl class="cs-stats cs-mt-s">
                            <div><dt>2995+</dt><dd>built-in rules</dd></div>
                            <div><dt>20+</dt><dd>languages</dd></div>
                            <div><dt>4</dt><dd>rule kinds, one engine</dd></div>
                        </dl>
                    </div>
                    <div class="cs-term">
                        <div class="cs-term__bar">
                            <i /><i /><i /><span>rules/vnx-py-001.rego</span>
                        </div>
                        <pre class="cs-term__body"><span class="kw">package</span> vulnetix.rules.vnx_py_001
<span class="kw">import</span> rego.v1

metadata := {
    <span class="st">"id"</span>:       <span class="st">"VNX-PY-001"</span>,
    <span class="st">"name"</span>:     <span class="st">"Missing Python lock file"</span>,
    <span class="st">"severity"</span>: <span class="st">"high"</span>,
    <span class="st">"kind"</span>:     <span class="st">"sast"</span>,
    <span class="st">"cwe"</span>:      [<span class="n">829</span>],
}

findings contains finding <span class="kw">if</span> {
    <span class="kw">some</span> dir <span class="kw">in</span> input.dirs_by_language[<span class="st">"python"</span>]
    pyproject := concat(<span class="st">"/"</span>, [dir, <span class="st">"pyproject.toml"</span>])
    input.file_set[pyproject]
    <span class="kw">not</span> input.file_set[concat(<span class="st">"/"</span>, [dir, <span class="st">"uv.lock"</span>])]
    <span class="kw">not</span> input.file_set[concat(<span class="st">"/"</span>, [dir, <span class="st">"poetry.lock"</span>])]
    finding := {
        <span class="st">"rule_id"</span>: metadata.id,
        <span class="st">"message"</span>: <span class="st">"pyproject.toml has no lock file"</span>,
    }
}</pre>
                    </div>
                </div>
                <CsCustomRuleFlow />
                <ul class="cs-flags">
                    <li
                        v-for="f in ruleFlags"
                        :key="f.flag"
                    >
                        <code>{{ f.flag }}</code>
                        <p>{{ f.body }}</p>
                    </li>
                </ul>
                <p class="cs-cap">
                    The <RouterLink
                        to="/rules-registry"
                        @click="trackCrossLink('/rules-registry')"
                    >
                        rule registry
                    </RouterLink> lists 2700+ ready-to-load Rego rules across community and official plugin packs.
                </p>
            </MkBand>

            <!-- Built for AI-written code -->
            <MkBand id="ai-agents">
                <div class="cs-two cs-two--center">
                    <div>
                        <p class="cs-eb">
                            AI-native
                        </p>
                        <h2 class="cs-h2">
                            Built for AI-written code
                        </h2>
                        <p class="cs-lead">
                            Coding agents change dependencies dozens of times a session. The scanner runs inside
                            that loop as a tool call: it scans only what changed, answers in compact JSON with one
                            exit code, and lets the agent pick a safe version before a person sees the diff.
                        </p>
                        <ul class="cs-points">
                            <li>
                                <h3>Incremental scanning</h3>
                                <p>When an agent edits one manifest, the scanner diffs against the last run and evaluates the delta. Fast enough for every save.</p>
                            </li>
                            <li>
                                <h3>Token-aware output</h3>
                                <p>Machine-readable JSON with enough context to act on, without flooding the context window.</p>
                            </li>
                        </ul>
                    </div>
                    <CsAgentLoop />
                </div>
            </MkBand>

            <!-- Quality gate simulator -->
            <MkBand
                id="quality-gates"
                tone="sand"
            >
                <p class="cs-eb">
                    Quality gates
                </p>
                <h2 class="cs-h2">
                    Set the gate on the scan from the top of this page
                </h2>
                <p class="cs-lead">
                    These are the seven findings from the hero terminal. Change the flags and watch which ones
                    fail the build. The exit code is what your pipeline sees.
                </p>
                <CsQualityGate @change="(d: string) => trackFeature(`quality_gate_${d}`)" />
            </MkBand>

            <!-- How it works: the local boundary, then CI -->
            <MkBand id="how-it-works">
                <div class="cs-two cs-two--center">
                    <div>
                        <p class="cs-eb">
                            How it works
                        </p>
                        <h2 class="cs-h2">
                            Your source never leaves the machine
                        </h2>
                        <p class="cs-lead">
                            All parsing happens locally. Only package names and versions go to the Vulnesis VDB API.
                            SAST and secrets rules evaluate your files on the device that ran the scan.
                        </p>
                    </div>
                    <CsLocalBoundary />
                </div>
                <ul class="cs-tech">
                    <li
                        v-for="(t, i) in techFeatures"
                        :key="t.title"
                    >
                        <span>{{ String(i + 1).padStart(2, '0') }}</span>
                        <h3>{{ t.title }}</h3>
                        <p>{{ t.body }}</p>
                    </li>
                </ul>
                <h3 class="cs-h3 cs-mt">
                    Works in every CI platform
                </h3>
                <p class="cs-lead cs-lead--sm">
                    Zero-config manifest discovery. A non-zero exit code on a gate breach. SARIF for SCA, SAST and
                    secrets.
                </p>
                <ul class="cs-ci">
                    <li
                        v-for="p in ciPlatforms"
                        :key="p.name"
                    >
                        <img
                            :src="p.logo"
                            alt=""
                            width="26"
                            height="26"
                            loading="lazy"
                        >{{ p.name }}
                    </li>
                </ul>
            </MkBand>

            <!-- Evidence -->
            <MkBand
                id="sbom"
                tone="ink"
            >
                <p class="cs-eb">
                    Evidence
                </p>
                <h2 class="cs-h2">
                    Automated evidence, zero extra work
                </h2>
                <p class="cs-lead">
                    You already decide what to fix, what to defer and what to accept. The scanner records those
                    decisions as SBOM and VEX artefacts, so compliance teams get machine-readable evidence
                    without a spreadsheet.
                </p>
                <CsEvidenceMap />
            </MkBand>

            <!-- Benchmark -->
            <MkBand id="vs-others">
                <p class="cs-eb">
                    Head to head
                </p>
                <h2 class="cs-h2">
                    Why teams pick Vulnesis over the alternatives
                </h2>
                <p class="cs-lead">
                    The open <a
                        :href="BENCHMARK_URL"
                        target="_blank"
                        rel="noopener noreferrer"
                    >vuln-coordinator capability matrix</a> lists {{ BENCHMARK_TOTAL }} distinguishing
                    capabilities across SCA, SAST, IaC, secrets, containers, licences, VEX, SSVC, supply-chain
                    detection and reachability. A cell counts when it begins with "Native". Vulnesis has
                    {{ leader.score }} of {{ BENCHMARK_TOTAL }} ({{ benchmarkPct(leader.score) }}%). The next
                    tool, {{ runnerUp.tool }}, has {{ runnerUp.score }}.
                </p>
                <CsBenchmarkChart @open="(tool: string) => trackCrossLink(`benchmark_${tool}`)" />
                <p class="cs-cap">
                    Open any tool name for the cell-level evidence behind its score.
                </p>
            </MkBand>

            <!-- CTA -->
            <MkCta
                id="get-started"
                lede="Install the CLI, get a free API key and run your first scan. Every manifest is discovered without configuration."
                location="code_scanner_bottom"
            >
                <template #title>
                    Start scanning <em>in 30 seconds</em>
                </template>
                <code class="cs-cta__inst">curl -fsSL https://cli.vulnes.is/install.sh | sh</code>
                <template #actions>
                    <RouterLink
                        to="/resolve/register"
                        class="mk-cta__btn mk-cta__btn--sand"
                        @click="trackCta('bottom', 'Get Free API Key')"
                    >
                        Get a free API key
                    </RouterLink>
                    <a
                        :href="DOCS.cli"
                        target="_blank"
                        rel="noopener noreferrer"
                        class="mk-cta__btn mk-cta__btn--ghost"
                        @click="trackCrossLink('docs_cli_bottom')"
                    >View the documentation</a>
                </template>
            </MkCta>
        </div>
    </SeoPageLayout>
</template>

<style scoped lang="scss">
@use "@/components/code-scanner/cs-page" as page;

.cs { @include page.page; }
</style>
