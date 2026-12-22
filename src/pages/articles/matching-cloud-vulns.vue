<script setup lang="ts">
import CveLookup from '@/components/CveLookup.vue'
import MkBand from '@/components/marketing/mk-band.vue'
import MkCta from '@/components/marketing/mk-cta.vue'
import MkHero from '@/components/marketing/mk-hero.vue'
import SeoPageLayout from '@/components/SeoPageLayout.vue'
import TutorialCodeBlock from '@/components/ci-cd-tutorials/TutorialCodeBlock.vue'
import { useRouter } from 'vue-router'
import { useGA4 } from '@shared/ga4-client'
import { computed, onMounted, ref } from 'vue'

interface SpecReport {
    verdict: string
    total_checks: number
    passed: number
    failed: number
    warnings: number
    template_rules: number
    record_rules: number
    dictionaries: number
    samples: number
    records: number
}

interface CveReport {
    verdict: string
    cve_files: number
    rules: number
    total_checks: number
    passed: number
    failed: number
}

const ga4 = useGA4()
const router = useRouter()
const specReport = ref<SpecReport>({
    verdict: 'WARN', total_checks: 80040, passed: 80027, failed: 0,
    warnings: 13, template_rules: 20, record_rules: 40,
    dictionaries: 30, samples: 3936, records: 33,
})

const cveReport = ref<CveReport>({
    verdict: 'PASS', cve_files: 27, rules: 20,
    total_checks: 540, passed: 540, failed: 0,
})

function parseFrontmatter(markdown: string): Record<string, string | number> {
    const match = markdown.match(/^---\n([\s\S]*?)\n---/)
    if (!match) return {}
    const result: Record<string, string | number> = {}
    for (const line of match[1].split('\n')) {
        const m = line.match(/^(\w+):\s*(.+)$/)
        if (!m) continue
        const val = m[2].trim()

        result[m[1]] = /^\d+$/.test(val) ? Number(val) : val
    }
    
    return result
}

const RAW_BASE = 'https://raw.githubusercontent.com/Vulnesis/ietf-crit-spec/main/tests/reports'

onMounted(async () => {
    ga4.trackPageView(window.location.pathname)
    const [specMd, cveMd] = await Promise.allSettled([
        fetch(`${RAW_BASE}/crit-test-report.md`).then(r => r.ok ? r.text() : ''),
        fetch(`${RAW_BASE}/cve-crit-conformance.md`).then(r => r.ok ? r.text() : ''),
    ])

    if (specMd.status === 'fulfilled' && specMd.value) {
        const fm = parseFrontmatter(specMd.value)

        specReport.value = { ...specReport.value, ...fm } as SpecReport
    }
    if (cveMd.status === 'fulfilled' && cveMd.value) {
        const fm = parseFrontmatter(cveMd.value)

        cveReport.value = { ...cveReport.value, ...fm } as CveReport
    }
})

const openDemo = (location: string) => {
    ga4.trackInteraction('demo_dialog_opened', 'engagement', `article_matching_cloud_vulns_${location}`)
    router.push('/request-a-demo')
}

const openSpec = () => {
    ga4.trackInteraction('crit_spec_link_clicked', 'engagement', 'article_matching_cloud_vulns')
    window.open('https://datatracker.ietf.org/doc/draft-vulnetix-crit/', '_blank', 'noopener noreferrer')
}

const openValidator = (location: string) => {
    ga4.trackInteraction('crit_validator_opened', 'engagement', `article_matching_cloud_vulns_${location}`)
    window.open('https://crit.vulnes.is/validator/', '_blank', 'noopener noreferrer')
}

const openDocs = (location: string) => {
    ga4.trackInteraction('crit_docs_opened', 'engagement', `article_matching_cloud_vulns_${location}`)
    window.open('https://crit.vulnes.is/', '_blank', 'noopener noreferrer')
}

const heroStats = [
    {
        value: '901',
        label: 'Cloud resource types',
        sublabel: 'in CRIT dictionaries across 30 providers',
        color: 'primary',
    },
    {
        value: '0',
        label: 'CSPMs matching real CVEs',
        sublabel: 'to actual running cloud resources',
        color: 'error',
    },
    {
        value: '200+',
        label: 'Wiz CloudVulnDB advisories',
        sublabel: 'with no machine-readable matching data',
        color: 'warning',
    },
]

// trusted static: staticFailures, vulnetixPillars and ruleCategories hold authored inline markup bound with v-html; nothing here comes from the API or the URL.
const staticFailures = [
    {
        icon: 'mdi-package-variant',
        title: 'CPE was built for packages',
        color: 'warning',
        body: 'CPE assumes a version string: <code>cpe:/a:apache:log4j:2.14.1</code>. An EC2 instance has no version. An RDS cluster has no version. A Lambda function environment has no version. The entire matching model requires a comparable string that simply does not exist for cloud-managed services.',
        footer: '"Affected = version in range" is meaningless when there is no version.',
    },
    {
        icon: 'mdi-cube-outline',
        title: 'PURL assumes a build artifact',
        color: 'info',
        body: '<code>pkg:npm/@angular/core@12.3.1</code> is identical everywhere it is installed. But <code>arn:aws:ec2:us-east-1:123456789012:instance/i-0abc123def</code> contains your account ID, your region, and your resource ID. It is unique to your deployment and cannot be normalised into a shared package identity.',
        footer: 'Cloud resource identifiers are runtime artefacts, not build artefacts.',
    },
    {
        icon: 'mdi-clock-alert-outline',
        title: '"Affected" is temporal, not static',
        color: 'error',
        body: 'For packages, affected = version falls in the vulnerable range. For cloud resources, affected is a function of: when the resource was deployed, when the provider fix became available, the fix propagation mechanism, whether the customer has acted, and whether configuration drift has since reverted the remediation.',
        footer: 'No static identifier carries any of these factors. The match is inherently time-dependent.',
    },
]

const critProviders = [
    { name: 'AWS', count: 250, icon: 'mdi-aws' },
    { name: 'Azure', count: 88, icon: 'mdi-microsoft-azure' },
    { name: 'GCP', count: 77, icon: 'mdi-google-cloud' },
    { name: 'SAP', count: 79, icon: 'mdi-apps' },
    { name: 'ServiceNow', count: 69, icon: 'mdi-ticket-outline' },
    { name: 'Oracle', count: 67, icon: 'mdi-database' },
    { name: 'Salesforce', count: 64, icon: 'mdi-cloud-sync' },
    { name: 'Cloudflare', count: 43, icon: 'mdi-cloud-outline' },
    { name: 'IBM', count: 37, icon: 'mdi-cloud-braces' },
    { name: 'VMware', count: 13, icon: 'mdi-virtual-reality' },
    { name: 'Twilio', count: 13, icon: 'mdi-message-processing-outline' },
    { name: 'HashiCorp', count: 9, icon: 'mdi-vector-square' },
    { name: 'Elastic', count: 7, icon: 'mdi-magnify' },
    { name: 'Zoom', count: 7, icon: 'mdi-video-outline' },
    { name: 'Adobe', count: 6, icon: 'mdi-palette-outline' },
    { name: 'Atlassian', count: 6, icon: 'mdi-jira' },
    { name: 'Fastly', count: 6, icon: 'mdi-flash-outline' },
    { name: 'GitLab', count: 6, icon: 'mdi-gitlab' },
    { name: 'Alibaba', count: 5, icon: 'mdi-cloud-outline' },
    { name: 'DigitalOcean', count: 5, icon: 'mdi-water-outline' },
    { name: 'MongoDB', count: 5, icon: 'mdi-leaf' },
    { name: 'Snowflake', count: 5, icon: 'mdi-snowflake' },
    { name: 'Tencent', count: 5, icon: 'mdi-cloud-outline' },
    { name: 'Vercel', count: 5, icon: 'mdi-triangle-outline' },
    { name: 'Akamai', count: 4, icon: 'mdi-shield-outline' },
    { name: 'Hetzner', count: 4, icon: 'mdi-server' },
    { name: 'Linode', count: 4, icon: 'mdi-server-network' },
    { name: 'OVHcloud', count: 4, icon: 'mdi-cloud-outline' },
    { name: 'Tailscale', count: 4, icon: 'mdi-vpn' },
    { name: 'Vultr', count: 4, icon: 'mdi-server-outline' },
]

const fixPropagationTypes = [
    { label: 'automatic', description: 'Provider deploys transparently, no customer action needed', example: 'Cloudflare HTTP/2 Rapid Reset patch', color: 'success' },
    { label: 'config_change', description: 'Apply a configuration change via API or IaC', example: 'Enable an AWS security feature flag', color: 'info' },
    { label: 'opt_in', description: 'Enable a non-default option', example: 'Turn on auto-upgrade for GKE', color: 'info' },
    { label: 'version_update', description: 'Update a pinned runtime version', example: 'Upgrade managed Kubernetes version', color: 'warning' },
    { label: 'redeploy', description: 'Redeploy with existing configuration', example: 'Relaunch ECS task with patched runtime', color: 'warning' },
    { label: 'rebuild_and_redeploy', description: 'Rebuild from patched base image', example: 'EC2 regreSSHion, new AMI required', color: 'error' },
    { label: 'destroy_recreate', description: 'Resource must be destroyed and recreated', example: 'No in-place upgrade path exists', color: 'error' },
    { label: 'rolling_replace', description: 'Fleet replacement with coexistence allowed', example: 'Rolling node-pool replacement in EKS', color: 'warning' },
    { label: 'no_fix_available', description: 'Apply compensating controls while awaiting vendor fix', example: 'Active zero-day with no patch yet', color: 'error' },
]

const vulnetixPillars = [
    {
        icon: 'mdi-layers-search',
        title: 'Inventory resolution',
        color: 'primary',
        body: 'Vulnesis reads cloud provider APIs and resolves CRIT templates against your actual deployed resources. Every ARN, Azure Resource ID, and GCP resource name in your account becomes a concrete, matchable identifier.',
        metric: 'Real resources, not IaC templates',
    },
    {
        icon: 'mdi-timeline-clock-outline',
        title: 'Temporal exposure windows',
        color: 'info',
        body: 'Using CRIT\'s <code>provider_fix_date</code>, <code>existing_deployments_remain_vulnerable</code>, and <code>fix_propagation</code> semantics, Vulnesis computes the exact exposure window for each resource. The question is not just whether a CVE exists, but whether your specific resource is currently affected.',
        metric: 'Exposure window per resource, per CVE',
    },
    {
        icon: 'mdi-account-hard-hat-outline',
        title: 'Shared responsibility clarity',
        color: 'success',
        body: 'CRIT encodes whether the fix is <code>provider_only</code>, <code>customer_action_required</code>, or <code>shared</code>. Vulnesis surfaces only the findings that actually require your team to act, eliminating the noise of provider-resolved vulnerabilities that appear in raw advisory feeds.',
        metric: 'Customer-actionable findings only',
    },
]

const comparisonRows = [
    { capability: 'Misconfiguration detection', iacLinters: true, cspm: true, vulnetix: true },
    { capability: 'CVE matching to cloud resources', iacLinters: false, cspm: false, vulnetix: true },
    { capability: 'Temporal exposure windows', iacLinters: false, cspm: false, vulnetix: true },
    { capability: 'Fix propagation semantics', iacLinters: false, cspm: false, vulnetix: true },
    { capability: 'Shared responsibility classification', iacLinters: false, cspm: false, vulnetix: true },
    { capability: 'SaaS vulnerability matching', iacLinters: false, cspm: false, vulnetix: true },
    { capability: 'IETF-standard resource identifiers', iacLinters: false, cspm: false, vulnetix: true },
]

const cloudVulnDbYaml = `Title: AWS IAM Confused Deputy
Vendor: Amazon Web Services
Service: IAM
Severity: High

Description:
  Cross-account access via confused deputy
  vulnerability in IAM role assumption...

References:
  - https://docs.aws.amazon.com/...
  - https://cve.mitre.org/...`

const critRecordJson = `{
  "vuln_id": "CVE-2024-6387",
  "provider": "aws",
  "service": "ec2",
  "resource_type": "instance",
  "template": "arn:aws:ec2:{region}:{account}:instance/{resource-id}",
  "fix_propagation": "rebuild_and_redeploy",
  "existing_deployments_remain_vulnerable": true,
  "shared_responsibility": "customer_action"
}`

const cveListv5Json = `{
  "dataType": "CVE_RECORD",
  "cveMetadata": { "cveId": "CVE-2024-6387", "state": "PUBLISHED", "...": "..." },
  "containers": {
    "cna": { "...": "..." },
    "adp": [
      {
        "providerMetadata": { "shortName": "VVD" },
        "x_crit": [
          {
            "crit_version": "0.3.0",
            "vectorString": "CRITv0.3.0/CP:AW/VS:FX/FP:RR/SR:CA/RL:SC/EV:T/PP:1719792000/SA:1187740800#CVE-2024-6387:ec2:instance",
            "vuln_id": "CVE-2024-6387",
            "provider": "aws",
            "service": "ec2",
            "resource_type": "instance",
            "template": "arn:aws:ec2:{region}:{account}:instance/{resource-id}",
            "template_format": "aws_arn",
            "fix_propagation": "rebuild_and_redeploy",
            "existing_deployments_remain_vulnerable": true,
            "shared_responsibility": "customer_action_required",
            "temporal": {
              "vuln_published_date": "2024-07-01",
              "provider_fix_date": "2024-07-08",
              "service_available_date": "2007-08-22"
            },
            "remediation_actions": [
              {
                "sequence": 1,
                "type": "rebuild_and_redeploy",
                "title": "Rebuild EC2 instance from patched AMI",
                "auto_remediable": false,
                "requires_downtime": true
              }
            ]
          }
        ]
      }
    ]
  }
}`

const conformanceStats = computed(() => [
    { value: specReport.value.total_checks.toLocaleString(), label: 'Conformance checks run', sublabel: 'across templates, records, and CVE data', color: 'primary' },
    { value: (specReport.value.failed + cveReport.value.failed).toLocaleString(), label: 'Failures', sublabel: 'in the published test suite', color: 'success' },
    { value: (specReport.value.template_rules + specReport.value.record_rules).toLocaleString(), label: 'Normative rules', sublabel: `${specReport.value.template_rules} template · ${specReport.value.record_rules} record · (+ ${cveReport.value.rules} CVEListv5)`, color: 'info' },
])

const ruleCategories = computed(() => [
    {
        icon: 'mdi-table-check',
        title: 'Template rules',
        count: specReport.value.template_rules,
        color: 'primary',
        description: 'Validate slot syntax, delimiter constraints, provider-specific rules (AWS global region hardcoding, Cloudflare region prohibition), and that templates produce valid identifiers after variable resolution.',
        examples: ['slot-delimiter-not-in-literal', 'aws-global-region-hardcoded', 'cloudflare-no-region-slot', 'template-produces-valid-id'],
    },
    {
        icon: 'mdi-file-check-outline',
        title: 'Sample record rules',
        count: specReport.value.record_rules,
        color: 'info',
        description: 'Validate hand-authored CRIT records: temporal field ordering, fix propagation consistency, vector string canonicality, remediation action sequencing, and shared responsibility cross-references.',
        examples: ['dates-iso8601-format', 'false-only-when-auto-provider', 'vector-string-canonical', 'sequence-unique-contiguous'],
    },
    {
        icon: 'mdi-database-check-outline',
        title: 'CVEListv5 validation rules',
        count: cveReport.value.rules,
        color: 'success',
        description: 'Validate CVEListv5 records with embedded <code>x_crit</code> ADP containers: CVE metadata integrity, natural key uniqueness, dictionary lookups, and field cross-references between the CVE and CRIT layers.',
        examples: ['x-crit-natural-key-unique', 'x-crit-vuln-id-matches-cve', 'x-crit-template-matches-dictionary', 'adp-container-present'],
    },
])

const openReport = (path: string) => {
    ga4.trackInteraction('conformance_report_opened', 'engagement', `article_matching_cloud_vulns_${path}`)
    window.open(`https://github.com/Vulnesis/ietf-crit-spec/blob/main/tests/reports/${path}`, '_blank', 'noopener noreferrer')
}

const openGitHub = () => {
    ga4.trackInteraction('github_repo_opened', 'engagement', 'article_matching_cloud_vulns')
    window.open('https://github.com/Vulnesis/ietf-crit-spec', '_blank', 'noopener noreferrer')
}
</script>


<template>
    <SeoPageLayout
        title="Matching cloud vulnerabilities"
        description="How Vulnesis correlates cloud-provider advisories to your running workloads using the IETF CRIT specification, deterministic matching across AWS, GCP, and Azure."
        keywords="cloud vulnerabilities, CVE matching, IETF CRIT, cloud security, AWS advisories, GCP advisories, Azure advisories, vulnerability correlation, CPE, purl"
    >
        <MkHero
            eyebrow="IETF draft · CRIT specification"
            lede="Every cloud security scanner, CSPM, and cloud scanner on the market is built on IaC linting or cloud management API misconfiguration checks. None of them match a real cloud vulnerability advisory to the resources you are actually running. Here is why, and what it takes to fix it."
        >
            <template #title>
                Matching <em>cloud vulns</em>
            </template>
            <template #actions>
                <button
                    type="button"
                    class="mk-hero-btn mk-hero-btn--mint"
                    @click="openValidator('hero')"
                >
                    <VIcon
                        icon="mdi-check-decagram-outline"
                        size="20"
                    />
                    Try the validator
                </button>
                <button
                    type="button"
                    class="mk-hero-btn mk-hero-btn--sand"
                    @click="openDocs('hero')"
                >
                    CRIT docs
                </button>
                <button
                    type="button"
                    class="mk-hero-btn mk-hero-btn--sand"
                    @click="openSpec"
                >
                    IETF draft
                </button>
                <button
                    type="button"
                    class="mk-hero-btn mk-hero-btn--sand"
                    @click="openDemo('hero')"
                >
                    Request a demo
                </button>
            </template>
        </MkHero>

        <!-- What CSPMs actually do -->
        <MkBand class="cspm-section">
            <div class="stats">
                <div
                    v-for="stat in heroStats"
                    :key="stat.value"
                    class="stats__item"
                >
                    <span class="mk-stat">{{ stat.value }}</span>
                    <span class="stats__label">{{ stat.label }}</span>
                    <span class="stats__sub">{{ stat.sublabel }}</span>
                </div>
            </div>

            <div class="mk-head">
                <p class="mk-ey">
                    The state of cloud scanning
                </p>
                <h2 class="mk-h2 mk-h2--narrow">
                    What cloud security tools actually do
                </h2>
                <p class="mk-lede">
                    The gap between vendor marketing and technical reality is the root cause
                    of undetected cloud exposure.
                </p>
            </div>

            <div class="mk-g2">
                <div class="mk-card">
                    <div class="card-head">
                        <VIcon
                            icon="mdi-check-circle"
                            size="24"
                            class="glyph"
                        />
                        <h3 class="mk-card__title">
                            What vendors claim
                        </h3>
                    </div>
                    <ul class="claim-list">
                        <li>"Cloud vulnerability management"</li>
                        <li>"Continuous cloud security scanning"</li>
                        <li>"CVE coverage for cloud workloads"</li>
                        <li>"Unified vulnerability posture across cloud"</li>
                        <li>"Real-time threat detection in cloud environments"</li>
                    </ul>
                </div>
                <div class="mk-card">
                    <div class="card-head">
                        <VIcon
                            icon="mdi-alert-circle"
                            size="24"
                            class="glyph glyph--crit"
                        />
                        <h3 class="mk-card__title">
                            What they technically do
                        </h3>
                    </div>
                    <ul class="claim-list">
                        <li><strong>IaC linting:</strong> check Terraform and CloudFormation templates for known misconfigurations before deployment</li>
                        <li><strong>Cloud API polling:</strong> call AWS/Azure/GCP management APIs and flag resources that violate vendor best-practice rules</li>
                        <li><strong>Benchmark checks:</strong> CIS benchmarks, vendor security baselines, compliance frameworks</li>
                        <li><strong>Configuration drift:</strong> detect when runtime state diverges from a secure baseline</li>
                    </ul>
                </div>
            </div>

            <div class="mk-prose prose-col">
                <p class="note note--warn">
                    <VIcon
                        icon="mdi-alert-rhombus-outline"
                        size="20"
                        class="note__icon"
                    />
                    <span>
                        <strong>The gap in plain language:</strong> No CSPM vendor today can tell you which of your
                        EC2 instances are affected by <CveLookup cve="CVE-2024-6387" /> (regreSSHion). They can tell you whether
                        SSH port 22 is exposed to the internet. That is a misconfiguration check, not a
                        vulnerability match.
                    </span>
                </p>
                <p>
                    This distinction matters because misconfigurations and vulnerabilities require
                    completely different remediation responses, compliance evidence, and risk prioritisation.
                    A misconfiguration is a policy violation. A vulnerability is an exposure to a known
                    exploit path in a vendor-managed service component.
                </p>
                <p>
                    The reason CSPM tools don't do vulnerability matching is not a product gap they
                    plan to fill. It is a <strong>structural impossibility</strong> given the current
                    state of cloud vulnerability data. There is no standard to build on.
                    Until now.
                </p>
            </div>
        </MkBand>

        <!-- The Wiz CloudVulnDB problem -->
        <MkBand class="wiz-section">
            <div class="mk-head">
                <p class="mk-ey">
                    Prior art
                </p>
                <h2 class="mk-h2 mk-h2--narrow">
                    The CloudVulnDB problem
                </h2>
                <p class="mk-lede">
                    Wiz open-sourced <a
                        href="https://www.cloudvulndb.org"
                        target="_blank"
                        rel="noopener noreferrer"
                        class="inline-link"
                    >cloudvulndb.org</a>, over 200 real cloud vulnerability advisories.
                    It is the most serious effort to date to document the problem space.
                    It is also a perfect illustration of why the problem is unsolved.
                </p>
            </div>

            <div class="mk-g2">
                <div class="mk-card">
                    <div class="card-head">
                        <VIcon
                            icon="mdi-file-document-outline"
                            size="22"
                            class="glyph glyph--high"
                        />
                        <h3 class="mk-card__title">
                            A CloudVulnDB advisory
                        </h3>
                    </div>
                    <TutorialCodeBlock
                        :code="cloudVulnDbYaml"
                        language="yaml"
                        filename="advisory.yaml"
                    />
                    <p class="note note--warn">
                        <VIcon
                            icon="mdi-alert-outline"
                            size="18"
                            class="note__icon"
                        />
                        <span>Human-readable prose. No identifier. No machine-readable structure to match against inventory.</span>
                    </p>
                </div>
                <div class="mk-card">
                    <div class="card-head">
                        <VIcon
                            icon="mdi-code-json"
                            size="22"
                            class="glyph"
                        />
                        <h3 class="mk-card__title">
                            The same vuln as a CRIT record
                        </h3>
                    </div>
                    <TutorialCodeBlock
                        :code="critRecordJson"
                        language="json"
                        filename="x_crit.json"
                    />
                    <p class="note note--ok">
                        <VIcon
                            icon="mdi-check-circle-outline"
                            size="18"
                            class="note__icon"
                        />
                        <span>Machine-readable. Matchable against your inventory. Tells you what action is required.</span>
                    </p>
                    <button
                        type="button"
                        class="mk-btn mk-btn--line"
                        @click="openValidator('wiz_section')"
                    >
                        <VIcon
                            icon="mdi-check-decagram-outline"
                            size="18"
                        />
                        Validate a record yourself
                        <VIcon
                            icon="mdi-open-in-new"
                            size="14"
                        />
                    </button>
                </div>
            </div>

            <div class="mk-prose prose-col">
                <p>
                    The CloudVulnDB advisories have no CVE-style numbering scheme, no structured
                    <code>(provider, service, resource_type)</code> fields, no fix propagation semantics,
                    and no exposure window data. They are excellent research documents for human analysts.
                    They cannot power automated detection in a vulnerability management platform.
                </p>
                <p>
                    What CloudVulnDB proves is that the community has already identified hundreds of
                    real cloud vulnerabilities that no scanner is tracking. The missing piece is a
                    machine-readable format that lets platforms act on that knowledge.
                </p>
            </div>
        </MkBand>

        <!-- Why static identifiers fail -->
        <MkBand
            class="static-section"
            tone="sand"
        >
            <div class="mk-head">
                <p class="mk-ey">
                    Static identifiers
                </p>
                <h2 class="mk-h2 mk-h2--narrow">
                    Why CPE and PURL cannot solve this
                </h2>
                <p class="mk-lede">
                    The existing standards for vulnerability matching were designed for software packages.
                    Cloud-managed resources are fundamentally different in three ways that make static
                    identifiers unworkable.
                </p>
            </div>

            <div class="mk-g3">
                <div
                    v-for="failure in staticFailures"
                    :key="failure.title"
                    class="mk-card failure-card"
                >
                    <VIcon
                        :icon="failure.icon"
                        size="32"
                        class="glyph"
                        :class="`glyph--${failure.color}`"
                    />
                    <h3 class="mk-card__title">
                        {{ failure.title }}
                    </h3>
                    <!-- eslint-disable-next-line vue/no-v-html -->
                    <p class="mk-card__desc rich" v-html="failure.body" />
                    <p class="failure-footer">
                        <VIcon
                            icon="mdi-arrow-right-circle-outline"
                            size="14"
                        />
                        {{ failure.footer }}
                    </p>
                </div>
            </div>

            <p class="note note--info prose-col">
                <VIcon
                    icon="mdi-information-outline"
                    size="20"
                    class="note__icon"
                />
                <span>
                    This is not a gap that CPE or PURL will close with an extension. The problem
                    requires a purpose-built standard that models cloud resource identity, temporal
                    exposure windows, and fix propagation semantics as first-class concepts.
                </span>
            </p>
        </MkBand>

        <!-- What CRIT changes -->
        <MkBand class="crit-section">
            <div class="mk-head">
                <p class="mk-ey">
                    The standard
                </p>
                <h2 class="mk-h2 mk-h2--narrow">
                    Introducing
                    <em>CRIT</em>
                </h2>
                <p class="mk-lede">
                    Cloud Resource Identifier Templates: an IETF Independent Submission that provides
                    the machine-readable foundation for cloud and SaaS vulnerability matching.
                </p>
            </div>

            <div class="mk-panel template-card">
                <h3 class="mk-h3 sub-h3">
                    Parameterised provider-native identifiers
                </h3>
                <div class="mk-g2">
                    <div>
                        <p class="code-label">
                            AWS EC2 instance
                        </p>
                        <TutorialCodeBlock
                            code="arn:aws:ec2:{region}:{account}:instance/{resource-id}"
                            language="bash"
                        />
                        <p class="code-label">
                            Azure App Service
                        </p>
                        <TutorialCodeBlock
                            code="/subscriptions/{subscriptionId}/resourceGroups/{resourceGroup}/providers/Microsoft.Web/sites/{name}"
                            language="bash"
                        />
                    </div>
                    <div>
                        <p class="code-label">
                            GCP GKE cluster
                        </p>
                        <TutorialCodeBlock
                            code="//container.googleapis.com/projects/{project}/locations/{location}/clusters/{cluster}"
                            language="bash"
                        />
                        <p class="code-label">
                            Cloudflare zone
                        </p>
                        <TutorialCodeBlock
                            code="com.cloudflare.api.account.{account_id}.zone.{id}"
                            language="bash"
                        />
                    </div>
                </div>
                <p class="note note--info">
                    <VIcon
                        icon="mdi-information-outline"
                        size="18"
                        class="note__icon"
                    />
                    <span>
                        CRIT does not invent new identifier formats. It parameterises the identifiers
                        cloud providers already use, so templates resolve to concrete resource identifiers
                        when substituted with consumer account values.
                    </span>
                </p>
            </div>

            <h3 class="mk-h3 sub-h3 sub-h3--spaced">
                Nine fix propagation types
            </h3>
            <p class="mk-body sub-lede">
                The single most important field CSPM tools cannot express: how a fix reaches a running resource.
            </p>
            <div class="mk-g3">
                <div
                    v-for="fp in fixPropagationTypes"
                    :key="fp.label"
                    class="mk-card fp-card"
                >
                    <span
                        class="fp-label"
                        :class="`fp-label--${fp.color}`"
                    >{{ fp.label }}</span>
                    <p class="mk-card__desc">
                        {{ fp.description }}
                    </p>
                    <p class="fp-example">
                        <VIcon
                            icon="mdi-lightbulb-outline"
                            size="12"
                        />
                        {{ fp.example }}
                    </p>
                </div>
            </div>

            <h3 class="mk-h3 sub-h3 sub-h3--spaced">
                901 resource types across 30 providers
            </h3>
            <p class="mk-body sub-lede">
                The CRIT Spec Default Dictionary covers every major hyperscaler, IaaS, SaaS, and developer-platform vendor in use today.
            </p>
            <div class="providers">
                <div
                    v-for="provider in critProviders"
                    :key="provider.name"
                    class="provider-card"
                >
                    <span class="provider-count">{{ provider.count }}</span>
                    <span class="provider-name">{{ provider.name }}</span>
                    <span class="provider-unit">resource types</span>
                </div>
            </div>

            <div class="mk-actions">
                <button
                    type="button"
                    class="mk-btn mk-btn--ink"
                    @click="openValidator('crit_section')"
                >
                    Try the in-browser validator
                    <VIcon
                        icon="mdi-open-in-new"
                        size="16"
                    />
                </button>
                <button
                    type="button"
                    class="mk-btn mk-btn--line"
                    @click="openDocs('crit_section')"
                >
                    Browse the CRIT docs
                    <VIcon
                        icon="mdi-open-in-new"
                        size="16"
                    />
                </button>
                <button
                    type="button"
                    class="mk-btn mk-btn--line"
                    @click="openSpec"
                >
                    Read draft-vulnetix-crit
                    <VIcon
                        icon="mdi-open-in-new"
                        size="16"
                    />
                </button>
            </div>
        </MkBand>

        <!-- Vulnesis is built on CRIT -->
        <MkBand
            class="vulnetix-section"
            tone="ink"
        >
            <div class="mk-head">
                <p class="mk-ey mk-ey--mint">
                    Vulnesis
                </p>
                <h2 class="mk-h2 mk-h2--on-dark mk-h2--narrow">
                    Vulnesis is built on CRIT
                </h2>
                <p class="mk-lede mk-lede--on-dark">
                    We did not add cloud vulnerability matching as a feature. We wrote the standard first,
                    submitted it to the IETF, and built the product on top of it. That ordering matters:
                    you cannot retrofit temporal exposure semantics onto an architecture designed for
                    misconfiguration checking.
                </p>
            </div>

            <div class="mk-g3">
                <div
                    v-for="pillar in vulnetixPillars"
                    :key="pillar.title"
                    class="mk-card mk-card--dark"
                >
                    <VIcon
                        :icon="pillar.icon"
                        size="36"
                        class="pillar-icon"
                    />
                    <h3 class="mk-card__title">
                        {{ pillar.title }}
                    </h3>
                    <!-- eslint-disable-next-line vue/no-v-html -->
                    <p class="mk-card__desc rich rich--dark" v-html="pillar.body" />
                    <span class="mk-pill mk-pill--line">{{ pillar.metric }}</span>
                </div>
            </div>
        </MkBand>

        <!-- Conformance testing -->
        <MkBand class="conformance-section">
            <div class="mk-head">
                <p class="mk-ey">
                    Conformance
                </p>
                <h2 class="mk-h2 mk-h2--narrow">
                    Open, testable, machine-verifiable
                </h2>
                <p class="mk-lede">
                    CRIT ships with a conformance test suite and a publicly installable validator.
                    Every normative requirement in the spec has a corresponding automated check.
                </p>
            </div>

            <div class="stats">
                <div
                    v-for="stat in conformanceStats"
                    :key="stat.label"
                    class="stats__item"
                >
                    <span class="mk-stat">{{ stat.value }}</span>
                    <span class="stats__label">{{ stat.label }}</span>
                    <span class="stats__sub">{{ stat.sublabel }}</span>
                </div>
            </div>

            <div class="mk-g3">
                <div
                    v-for="cat in ruleCategories"
                    :key="cat.title"
                    class="mk-card"
                >
                    <div class="card-head">
                        <VIcon
                            :icon="cat.icon"
                            size="26"
                            class="glyph"
                        />
                        <div>
                            <h3 class="mk-card__title card-head__title">
                                {{ cat.title }}
                            </h3>
                            <span class="mk-pill">{{ cat.count }} rules</span>
                        </div>
                    </div>
                    <!-- eslint-disable-next-line vue/no-v-html -->
                    <p class="mk-card__desc rich" v-html="cat.description" />
                    <div class="rule-examples">
                        <code
                            v-for="ex in cat.examples"
                            :key="ex"
                            class="rule-example"
                        >{{ ex }}</code>
                    </div>
                </div>
            </div>

            <div class="mk-g2 block-gap">
                <div class="mk-card">
                    <h3 class="mk-card__title card-title-row">
                        <VIcon
                            icon="mdi-download-circle-outline"
                            size="22"
                            class="glyph"
                        />
                        Install <code>crit-validate</code>
                    </h3>
                    <p class="code-label">
                        Homebrew
                    </p>
                    <TutorialCodeBlock
                        code="brew install vulnesis/tap/crit-validate"
                        language="bash"
                    />
                    <p class="code-label">
                        Go (1.23+)
                    </p>
                    <TutorialCodeBlock
                        code="go install github.com/Vulnetix/ietf-crit-spec/cmd/crit-validate@latest"
                        language="bash"
                    />
                    <p class="note note--info">
                        <VIcon
                            icon="mdi-information-outline"
                            size="18"
                            class="note__icon"
                        />
                        <span>No build dependencies. A single statically-linked binary with the CRIT dictionaries embedded.</span>
                    </p>
                </div>
                <div class="mk-card">
                    <h3 class="mk-card__title card-title-row">
                        <VIcon
                            icon="mdi-play-circle-outline"
                            size="22"
                            class="glyph"
                        />
                        Validate a CVEListv5 record
                    </h3>
                    <p class="code-label">
                        Validate a directory of CVE JSON files
                    </p>
                    <TutorialCodeBlock
                        code="crit-validate --data ./cve-data --report ./reports"
                        language="bash"
                    />
                    <p class="code-label">
                        Convert between JSON record and vector string
                    </p>
                    <TutorialCodeBlock
                        code="`crit-validate convert --from-json record.json\ncrit-validate convert --from-vector &quot;CRITv0.3.0/CP:AW/...&quot;`"
                        language="bash"
                    />
                    <p class="code-label">
                        Use a custom dictionary alongside the built-in
                    </p>
                    <TutorialCodeBlock
                        code="`crit-validate --data ./cve-data \\\n  --dictionary ./my-dictionaries/ \\\n  --report ./reports`"
                        language="bash"
                    />
                </div>
            </div>

            <div class="mk-card block-gap">
                <h3 class="mk-card__title card-title-row">
                    <VIcon
                        icon="mdi-code-json"
                        size="22"
                        class="glyph"
                    />
                    CVEListv5 record with embedded CRIT data
                </h3>
                <p class="mk-card__desc">
                    CRIT data lives in an ADP container under <code>x_crit</code>. The validator checks all 20 CVEListv5 rules against every record in your directory and produces a dated Markdown report.
                </p>
                <TutorialCodeBlock
                    :code="cveListv5Json"
                    language="json"
                    filename="CVE-2024-6387.json"
                />
            </div>

            <h3 class="mk-h3 sub-h3 sub-h3--spaced">
                Published conformance reports
            </h3>
            <p class="mk-body sub-lede">
                The test suite is run on every commit. Reports are committed to the repository.
            </p>
            <div class="mk-g2 reports">
                <button
                    type="button"
                    class="mk-card report-card"
                    @click="openReport('crit-test-report.md')"
                >
                    <VIcon
                        icon="mdi-file-chart-outline"
                        size="32"
                        class="glyph"
                    />
                    <span class="mk-card__title">Spec conformance report</span>
                    <span class="mk-card__desc">
                        {{ specReport.template_rules + specReport.record_rules }} rules · {{ specReport.samples.toLocaleString() }} template samples · {{ specReport.records }} CRIT records<br>
                        {{ specReport.total_checks.toLocaleString() }} checks · {{ specReport.failed }} failures
                    </span>
                    <span
                        class="verdict"
                        :class="specReport.failed === 0 ? 'verdict--ok' : 'verdict--fail'"
                    >
                        <VIcon
                            :icon="specReport.failed === 0 ? 'mdi-check-circle' : 'mdi-close-circle'"
                            size="16"
                        />
                        {{ specReport.verdict }}{{ specReport.warnings > 0 ? ` (${specReport.warnings} warnings)` : '' }}
                    </span>
                </button>
                <button
                    type="button"
                    class="mk-card report-card"
                    @click="openReport('cve-crit-conformance.md')"
                >
                    <VIcon
                        icon="mdi-file-certificate-outline"
                        size="32"
                        class="glyph"
                    />
                    <span class="mk-card__title">CVEListv5 conformance report</span>
                    <span class="mk-card__desc">
                        {{ cveReport.rules }} rules · {{ cveReport.cve_files }} real CVE records with CRIT data<br>
                        {{ cveReport.total_checks.toLocaleString() }} checks · {{ cveReport.failed }} failures
                    </span>
                    <span
                        class="verdict"
                        :class="cveReport.failed === 0 ? 'verdict--ok' : 'verdict--fail'"
                    >
                        <VIcon
                            :icon="cveReport.failed === 0 ? 'mdi-check-circle' : 'mdi-close-circle'"
                            size="16"
                        />
                        {{ cveReport.verdict }}
                    </span>
                </button>
            </div>
            <div class="mk-actions">
                <button
                    type="button"
                    class="mk-btn mk-btn--ink"
                    @click="openValidator('conformance_section')"
                >
                    Run the validator in your browser
                    <VIcon
                        icon="mdi-open-in-new"
                        size="16"
                    />
                </button>
                <button
                    type="button"
                    class="mk-btn mk-btn--line"
                    @click="openDocs('conformance_section')"
                >
                    CRIT docs
                    <VIcon
                        icon="mdi-open-in-new"
                        size="16"
                    />
                </button>
                <button
                    type="button"
                    class="mk-btn mk-btn--line"
                    @click="openGitHub"
                >
                    <VIcon
                        icon="mdi-github"
                        size="18"
                    />
                    View on GitHub
                </button>
            </div>
        </MkBand>

        <!-- Comparison table -->
        <MkBand class="comparison-section">
            <div class="mk-head">
                <p class="mk-ey">
                    Side by side
                </p>
                <h2 class="mk-h2 mk-h2--narrow">
                    Capability comparison
                </h2>
                <p class="mk-lede">
                    Misconfiguration checking and vulnerability management are different disciplines.
                    Only one platform does both.
                </p>
            </div>

            <div class="table-wrap">
                <table class="comparison-table">
                    <thead>
                        <tr>
                            <th class="capability-col">
                                Capability
                            </th>
                            <th>IaC linters</th>
                            <th>CSPM tools</th>
                            <th class="vulnetix-col">
                                Vulnesis
                            </th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr
                            v-for="row in comparisonRows"
                            :key="row.capability"
                        >
                            <td class="capability-cell">
                                {{ row.capability }}
                            </td>
                            <td
                                v-for="(has, i) in [row.iacLinters, row.cspm, row.vulnetix]"
                                :key="i"
                                :class="{ 'vulnetix-col': i === 2 }"
                            >
                                <span
                                    class="yn"
                                    :class="has ? 'yn--yes' : 'yn--no'"
                                >
                                    <VIcon
                                        :icon="has ? 'mdi-check-circle' : 'mdi-close-circle'"
                                        size="18"
                                    />
                                    {{ has ? 'Yes' : 'No' }}
                                </span>
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </MkBand>

        <!-- CTA -->
        <MkCta
            eyebrow="CRIT and Vulnesis"
            location="article_matching_cloud_vulns_cta"
            lede="CRIT is the open standard. Vulnesis is the platform built on it. See what real cloud vulnerability matching looks like in practice."
        >
            <template #title>
                Cloud vulnerability management starts with <em>cloud vulnerability identification</em>
            </template>
            <template #actions>
                <button
                    type="button"
                    class="mk-cta__btn mk-cta__btn--sand get-demo"
                    @click="openDemo('cta')"
                >
                    See Vulnesis in action
                </button>
                <button
                    type="button"
                    class="mk-cta__btn mk-cta__btn--ghost"
                    @click="openValidator('cta')"
                >
                    Try the validator
                </button>
                <button
                    type="button"
                    class="mk-cta__btn mk-cta__btn--ghost"
                    @click="openDocs('cta')"
                >
                    CRIT docs
                </button>
                <button
                    type="button"
                    class="mk-cta__btn mk-cta__btn--ghost"
                    @click="openSpec"
                >
                    IETF spec
                </button>
            </template>
        </MkCta>
    </SeoPageLayout>
</template>

<style lang="scss" scoped>
@use "@styles/marketing" as mk;

@include mk.all;
@include mk.prose;

// ── Shared pieces ────────────────────────────────────────────────────────────
.stats {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 20px;
    margin-bottom: 64px;

    @media (max-width: mk.$bp-sm) { grid-template-columns: minmax(0, 1fr); }
}

.stats__item {
    padding-top: 18px;
    border-top: 1px solid mk.$hair;
}

.stats__label {
    display: block;
    margin-top: 10px;
    font-size: 15px;
    font-weight: 600;
    color: var(--vx-ink);
}

.stats__sub {
    display: block;
    margin-top: 4px;
    font-size: 14px;
    line-height: 1.5;
    color: var(--vx-fg-muted);
}

.prose-col {
    max-width: 720px;
    margin-top: 40px;
}

.block-gap { margin-top: 20px; }

.inline-link,
.rich :deep(a) {
    color: mk.$mint-on-light;
    font-weight: 600;
    text-decoration: underline;
    text-underline-offset: 3px;

    &:hover { color: var(--vx-ink); }
}

code,
.rich :deep(code) {
    font-family: mk.$mono;
    font-size: 0.88em;
    padding: 2px 6px;
    border-radius: 6px;
    background: var(--vx-ink-05);
    color: var(--vx-ink);
}

.rich--dark :deep(code) {
    background: mk.mint(12%);
    color: var(--vx-mint);
}

.card-head {
    display: flex;
    align-items: center;
    gap: 12px;
    margin-bottom: 12px;

    .mk-card__title { margin-top: 0; }
}

.card-head__title { margin-bottom: 4px; }

.card-title-row {
    display: flex;
    align-items: center;
    gap: 10px;
    margin: 0 0 14px;
}

.glyph {
    flex-shrink: 0;
    color: var(--vx-mint-strong);

    &--crit, &--error { color: var(--vx-coral); }
    &--high, &--warning { color: var(--vx-sand-amber); }
}

.claim-list {
    margin: 0;
    padding-left: 20px;
    font-size: 15px;
    line-height: 1.6;
    color: var(--vx-fg-muted);

    li { margin-bottom: 6px; }
    strong { color: var(--vx-ink); }
}

// Callouts: a glyph and a word carry the meaning, the tint only supports it.
.note {
    display: flex;
    gap: 10px;
    align-items: flex-start;
    margin: 16px 0 0;
    padding: 14px 16px;
    border-radius: 10px;
    border: 1px solid mk.$hair-soft;
    font-size: 15px;
    line-height: 1.6;
    color: var(--vx-ink);
    background: var(--vx-ink-05);

    &--warn { background: var(--vx-sand-amber-15); }
    &--ok { background: color-mix(in srgb, var(--vx-mint-light) 14%, transparent); }
    &--info { background: var(--vx-ink-05); }
}

.mk-prose .note { margin: 0 0 24px; }

.note__icon {
    flex-shrink: 0;
    margin-top: 2px;
    color: var(--vx-ink);
}

.mk-card .mk-btn { margin-top: 16px; }

// ── Static identifiers ───────────────────────────────────────────────────────
.failure-card .mk-card__title { margin-top: 14px; }

.failure-footer {
    display: flex;
    gap: 6px;
    align-items: flex-start;
    margin: 14px 0 0;
    padding-top: 12px;
    border-top: 1px solid mk.$hair-soft;
    font-size: 13px;
    font-style: italic;
    line-height: 1.5;
    color: var(--vx-ink);
}

// ── CRIT ─────────────────────────────────────────────────────────────────────
.sub-h3 {
    margin-top: 0;

    &--spaced { margin-top: 64px; }
}

.sub-lede {
    max-width: 64ch;
    margin-bottom: 24px;
}

.code-label {
    margin: 16px 0 8px;
    font-family: mk.$mono;
    font-size: 12px;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: var(--vx-fg-muted);
}

.fp-label {
    display: inline-block;
    padding: 3px 10px;
    border-radius: 999px;
    font-family: mk.$mono;
    font-size: 12px;
    color: var(--vx-ink);
    background: mk.ink(6%);

    &--success { background: color-mix(in srgb, var(--vx-mint-light) 22%, transparent); }
    &--warning { background: var(--vx-sand-amber-15); }
    &--error { background: var(--vx-coral-15); }
}

.fp-card .mk-card__desc { font-size: 14px; margin-top: 10px; }

.fp-example {
    display: flex;
    gap: 6px;
    align-items: center;
    margin: 8px 0 0;
    font-size: 13px;
    color: var(--vx-fg-muted);
}

.providers {
    display: grid;
    grid-template-columns: repeat(6, minmax(0, 1fr));
    gap: 12px;

    @media (max-width: mk.$bp-md) { grid-template-columns: repeat(4, minmax(0, 1fr)); }
    @media (max-width: mk.$bp-sm) { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}

.provider-card {
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 16px 12px;
    border-radius: 12px;
    border: 1px solid mk.$hair-soft;
    background: var(--vx-white);
    text-align: center;
}

.provider-count {
    font-family: mk.$display;
    font-weight: 400;
    font-size: 32px;
    line-height: 1;
    color: var(--vx-ink);
}

.provider-name {
    margin-top: 6px;
    font-size: 14px;
    font-weight: 600;
}

.provider-unit {
    font-size: 12px;
    color: var(--vx-fg-muted);
}

// ── Vulnesis (ink) ───────────────────────────────────────────────────────────
.pillar-icon { color: var(--vx-mint); }

.vulnetix-section .mk-card__title { margin-top: 14px; }
.vulnetix-section .mk-card__desc { font-size: 14px; margin-bottom: 16px; }

// ── Conformance ──────────────────────────────────────────────────────────────
.rule-examples {
    display: flex;
    flex-direction: column;
    gap: 6px;
    margin-top: 14px;
}

.rule-example {
    align-self: flex-start;
    font-size: 12px;
}

.report-card {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
    width: 100%;
    font: inherit;
    text-align: center;
    cursor: pointer;

    .mk-card__title { margin-top: 4px; }
}

.verdict {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    margin-top: 6px;
    padding: 4px 12px;
    border-radius: 999px;
    font-family: mk.$mono;
    font-size: 12px;
    color: var(--vx-ink);

    &--ok { background: color-mix(in srgb, var(--vx-mint-light) 22%, transparent); }
    &--fail { background: var(--vx-coral-15); }
}

// ── Comparison ───────────────────────────────────────────────────────────────
.table-wrap {
    overflow-x: auto;
    border-radius: 14px;
    border: 1px solid mk.$hair-soft;
    background: var(--vx-white);
}

.comparison-table {
    width: 100%;
    border-collapse: collapse;
    font-size: 15px;

    th, td {
        padding: 14px 18px;
        border-bottom: 1px solid mk.$hair-soft;
        text-align: center;
    }

    th {
        font-family: mk.$mono;
        font-size: 12px;
        font-weight: 400;
        letter-spacing: 0.12em;
        text-transform: uppercase;
        color: var(--vx-fg-muted);
    }

    tbody tr:last-child td { border-bottom: 0; }

    .capability-col,
    .capability-cell { text-align: left; }

    .capability-cell { font-weight: 600; }

    .vulnetix-col { background: mk.ink(4%); }
}

.yn {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-size: 14px;

    &--yes { color: var(--vx-ink); :deep(.v-icon) { color: var(--vx-mint-strong); } }
    &--no { color: var(--vx-fg-muted); :deep(.v-icon) { color: var(--vx-coral); } }
}
</style>
