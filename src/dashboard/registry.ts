// The dashboard widget catalog.
//
// Adding a widget = adding an entry here. The grid, the Customize panel and the
// persisted layout all derive from this list, so nothing else needs touching.
//
// Rules that matter:
//  - `id` is a PUBLIC API (it lives in users' localStorage). Never reuse one for
//    different content; never rename one without a WIDGET_ALIASES entry.
//  - `cost: 'heavy'` endpoints carry a 25s+ server guard. They are forced hidden
//    and never auto-fetch, the widget shows a Compute button instead.
//  - `component` must be a dynamic import so ApexCharts stays out of the entry
//    chunk and is only fetched when a chart widget scrolls into view.

import type { SectionDef, SectionId, WidgetDef } from './types'

export const SECTIONS: SectionDef[] = [
    // ── Org-wide ────────────────────────────────────────────────────────────
    { id: 'posture', label: 'Posture', blurb: 'Headline exposure across the account.', mode: 'org' },
    { id: 'activity', label: 'Activity', blurb: 'What has been happening, and when.', mode: 'org' },
    { id: 'risk', label: 'Risk analytics', blurb: 'How the open exposure is distributed.', mode: 'org' },
    { id: 'threat', label: 'Threat intelligence', blurb: 'Real-world exploitation signals against your findings.', mode: 'org' },
    { id: 'supply', label: 'Supply chain', blurb: 'Dependencies, inventories and gates.', mode: 'org' },

    // ── Repo-scoped ─────────────────────────────────────────────────────────
    { id: 'repo-identity', label: 'Repository', blurb: 'What this repository is, and how exposed it is.', mode: 'repo' },
    { id: 'repo-scans', label: 'Scans', blurb: 'Scan cadence, tooling and ingestion.', mode: 'repo' },
    { id: 'repo-risk', label: 'Risk analytics', blurb: 'The same analytics, scoped to this repository.', mode: 'repo' },
    { id: 'repo-deps', label: 'Dependencies', blurb: 'What this repository pulls in.', mode: 'repo' },
    { id: 'repo-triage', label: 'Triage', blurb: 'How findings here get handled.', mode: 'repo' },
]

const findingsLink = () => '/resolve/findings'

export const WIDGETS: readonly WidgetDef[] = [
    // ─────────────────────────────────────────────────────────────────────────
    // POSTURE, the KPI ribbon. Every findings tile below shares ONE
    // /findings/metrics?scope=lite request via the dedup cache.
    // ─────────────────────────────────────────────────────────────────────────
    {
        id: 'kpi-open-findings',
        title: 'Open findings',
        icon: 'mdi-bug-outline',
        mode: 'both',
        section: 'posture',
        size: 'kpi',
        cost: 'cheap',
        defaultVisible: true,
        deepLink: findingsLink,
        component: () => import('@/components/dashboard/widgets/FindingsMetricKpi.vue'),
        props: { metric: 'total', accent: 'rgb(var(--v-theme-info))' },
    },
    {
        id: 'kpi-exploitable',
        title: 'Exploitable',
        subtitle: 'KEV or public exploit',
        icon: 'mdi-target',
        mode: 'both',
        section: 'posture',
        size: 'kpi',
        // Catalog-heavy: exploitable probes CVEMetadataReferences + CVEAlias, so it
        // is computed only by the full metrics pass (the lite pass returns 0). `full`
        // makes this tile read the cached full set.
        cost: 'heavy',
        defaultVisible: true,
        deepLink: findingsLink,
        component: () => import('@/components/dashboard/widgets/FindingsMetricKpi.vue'),
        props: { metric: 'exploitable', accent: 'rgb(var(--v-theme-error))', full: true },
    },
    {
        id: 'kpi-malware',
        title: 'Malware',
        icon: 'mdi-skull-outline',
        mode: 'both',
        section: 'posture',
        size: 'kpi',
        cost: 'cheap',
        defaultVisible: true,
        deepLink: () => '/resolve/malware',
        component: () => import('@/components/dashboard/widgets/FindingsMetricKpi.vue'),
        props: { metric: 'malware', accent: 'var(--vx-danger-fg)' },
    },
    {
        id: 'kpi-eol',
        title: 'EOL software',
        icon: 'mdi-clock-alert-outline',
        mode: 'both',
        section: 'posture',
        size: 'kpi',
        cost: 'cheap',
        defaultVisible: true,
        deepLink: () => '/resolve/eol-software',
        component: () => import('@/components/dashboard/widgets/FindingsMetricKpi.vue'),
        props: { metric: 'eol', accent: 'rgb(var(--v-theme-warning))' },
    },
    {
        id: 'kpi-reachable',
        title: 'Reachable',
        subtitle: 'Confirmed in call paths',
        icon: 'mdi-sitemap-outline',
        mode: 'both',
        section: 'posture',
        size: 'kpi',
        cost: 'cheap',
        defaultVisible: true,
        deepLink: findingsLink,
        component: () => import('@/components/dashboard/widgets/FindingsMetricKpi.vue'),
        props: { metric: 'reachable', accent: 'rgb(var(--v-theme-accent-purple))' },
    },
    {
        id: 'kpi-aged',
        title: 'Aged',
        subtitle: 'Open > 30 days',
        icon: 'mdi-calendar-alert',
        mode: 'both',
        section: 'posture',
        size: 'kpi',
        cost: 'cheap',
        defaultVisible: true,
        deepLink: findingsLink,
        component: () => import('@/components/dashboard/widgets/FindingsMetricKpi.vue'),
        props: { metric: 'aged', accent: 'var(--vx-warn-fg)' },
    },
    {
        id: 'kpi-detection-blind',
        title: 'Detection-blind',
        subtitle: 'No Snort or YARA rule',
        icon: 'mdi-eye-off-outline',
        mode: 'both',
        section: 'posture',
        size: 'kpi',
        cost: 'cheap',
        defaultVisible: true,
        deepLink: () => '/resolve/virtual-patching',
        component: () => import('@/components/dashboard/widgets/FindingsMetricKpi.vue'),
        props: { metric: 'detectionBlind', accent: 'var(--vx-text-muted)' },
    },
    {
        id: 'kpi-resolved',
        title: 'Resolved',
        icon: 'mdi-check-circle-outline',
        mode: 'both',
        section: 'posture',
        size: 'kpi',
        cost: 'cheap',
        defaultVisible: true,
        deepLink: findingsLink,
        component: () => import('@/components/dashboard/widgets/FindingsMetricKpi.vue'),
        props: { metric: 'resolved', accent: 'rgb(var(--v-theme-success))' },
    },
    {
        id: 'kpi-not-affected',
        title: 'Not affected',
        subtitle: 'Triaged not affected',
        icon: 'mdi-shield-check-outline',
        mode: 'both',
        section: 'posture',
        size: 'kpi',
        cost: 'cheap',
        defaultVisible: false,
        deepLink: findingsLink,
        component: () => import('@/components/dashboard/widgets/FindingsMetricKpi.vue'),
        props: { metric: 'notAffected', accent: 'rgb(var(--v-theme-accent-cyan))' },
    },
    {
        id: 'kpi-repositories',
        title: 'Repositories',
        icon: 'mdi-source-repository-multiple',
        mode: 'org',
        section: 'posture',
        size: 'kpi',
        cost: 'cheap',
        defaultVisible: true,
        deepLink: () => '/resolve/repositories',
        component: () => import('@/components/dashboard/widgets/StatKpiWidget.vue'),
        props: { source: 'repositories', field: 'totalRepos', accent: 'rgb(var(--v-theme-accent-cyan))' },
    },
    {
        id: 'kpi-packages',
        title: 'Packages',
        icon: 'mdi-package-variant-closed',
        mode: 'org',
        section: 'posture',
        size: 'kpi',
        cost: 'cheap',
        defaultVisible: true,
        deepLink: () => '/resolve/packages',
        component: () => import('@/components/dashboard/widgets/StatKpiWidget.vue'),
        props: { source: 'packages', field: 'totalPackages', accent: 'rgb(var(--v-theme-info))' },
    },
    {
        id: 'kpi-container-issues',
        title: 'Container issues',
        icon: 'mdi-cube-outline',
        mode: 'both',
        section: 'posture',
        size: 'kpi',

        // /containers/stats is the odd one out: it carries the same 25s guard as
        // the genuinely heavy endpoints despite being a "stats" route.
        cost: 'heavy',
        defaultVisible: false,
        deepLink: () => '/resolve/containers',
        component: () => import('@/components/dashboard/widgets/StatKpiWidget.vue'),
        props: { source: 'containers', field: 'totalIssues', accent: 'rgb(var(--v-theme-accent-purple))' },
    },
    {
        id: 'kpi-kev-ransomware',
        title: 'Ransomware KEVs',
        subtitle: 'In the KEV catalog',
        icon: 'mdi-lock-alert-outline',
        mode: 'org',
        section: 'posture',
        size: 'kpi',
        cost: 'cheap',
        defaultVisible: false,
        deepLink: () => '/resolve/kev',
        component: () => import('@/components/dashboard/widgets/StatKpiWidget.vue'),
        props: { source: 'kev', field: 'ransomwareCount', accent: 'rgb(var(--v-theme-error))' },
    },

    // ─────────────────────────────────────────────────────────────────────────
    // ACTIVITY, the eight 52-week histograms the API already served but which
    // nothing on the dashboard has ever rendered.
    // ─────────────────────────────────────────────────────────────────────────
    {
        id: 'activity-history',
        title: 'Activity history',
        subtitle: 'Everything that happened, by day, month or year',
        icon: 'mdi-chart-timeline-variant',
        mode: 'both',
        section: 'activity',
        size: 'xl',
        cost: 'medium',
        defaultVisible: true,
        component: () => import('@/components/dashboard/widgets/ActivityHistoryWidget.vue'),
    },
    {
        id: 'spark-findings',
        title: 'Findings discovered',
        subtitle: 'Per week, last 52 weeks',
        icon: 'mdi-chart-line',
        mode: 'both',
        section: 'activity',
        size: 'sm',
        cost: 'cheap',
        defaultVisible: true,
        deepLink: findingsLink,
        component: () => import('@/components/dashboard/widgets/HistogramSparkWidget.vue'),
        props: { source: 'findings', accent: 'rgb(var(--v-theme-info))' },
    },
    {
        id: 'spark-scans',
        title: 'Scans',
        subtitle: 'Per week, last 52 weeks',
        icon: 'mdi-radar',
        mode: 'org',
        section: 'activity',
        size: 'sm',
        cost: 'cheap',
        defaultVisible: true,
        deepLink: () => '/resolve/scanner-results',
        component: () => import('@/components/dashboard/widgets/HistogramSparkWidget.vue'),
        props: { source: 'scans', accent: 'rgb(var(--v-theme-accent-cyan))' },
    },
    {
        id: 'spark-repositories',
        title: 'Repositories scanned',
        subtitle: 'Per week, last 52 weeks',
        icon: 'mdi-source-repository',
        mode: 'org',
        section: 'activity',
        size: 'sm',
        cost: 'cheap',
        defaultVisible: true,
        deepLink: () => '/resolve/repositories',
        component: () => import('@/components/dashboard/widgets/HistogramSparkWidget.vue'),
        props: { source: 'repositories', accent: 'rgb(var(--v-theme-accent-purple))' },
    },
    {
        id: 'spark-packages',
        title: 'Packages ingested',
        subtitle: 'Per week, last 52 weeks',
        icon: 'mdi-package-variant',
        mode: 'org',
        section: 'activity',
        size: 'sm',
        cost: 'cheap',
        defaultVisible: true,
        deepLink: () => '/resolve/packages',
        component: () => import('@/components/dashboard/widgets/HistogramSparkWidget.vue'),
        props: { source: 'packages', accent: 'rgb(var(--v-theme-success))' },
    },
    {
        id: 'spark-malware',
        title: 'Malware detections',
        subtitle: 'Per week, last 52 weeks',
        icon: 'mdi-skull-scan-outline',
        mode: 'org',
        section: 'activity',
        size: 'sm',
        cost: 'cheap',
        defaultVisible: true,
        deepLink: () => '/resolve/malware',
        component: () => import('@/components/dashboard/widgets/HistogramSparkWidget.vue'),
        props: { source: 'malware', accent: 'var(--vx-danger-fg)' },
    },
    {
        id: 'spark-eol',
        title: 'EOL introduced',
        subtitle: 'Per week, last 52 weeks',
        icon: 'mdi-clock-alert',
        mode: 'org',
        section: 'activity',
        size: 'sm',
        cost: 'medium',
        defaultVisible: true,
        deepLink: () => '/resolve/eol-software',
        component: () => import('@/components/dashboard/widgets/HistogramSparkWidget.vue'),
        props: { source: 'eol', accent: 'rgb(var(--v-theme-warning))' },
    },
    {
        id: 'spark-firewall',
        title: 'Firewall blocks',
        subtitle: 'Per week, last 52 weeks',
        icon: 'mdi-shield-alert-outline',
        mode: 'org',
        section: 'activity',
        size: 'sm',
        cost: 'cheap',
        defaultVisible: true,
        deepLink: () => '/resolve/package-firewall',
        component: () => import('@/components/dashboard/widgets/HistogramSparkWidget.vue'),
        props: { source: 'firewall', accent: 'var(--vx-sev-high)' },
    },
    {
        id: 'lifecycle-timeline',
        title: 'Lifecycle timeline',
        subtitle: 'Published, discovered, triaged, scanned',
        icon: 'mdi-timeline-clock-outline',
        mode: 'both',
        section: 'activity',
        size: 'lg',
        cost: 'medium',
        defaultVisible: true,
        deepLink: findingsLink,
        component: () => import('@/components/dashboard/widgets/LifecycleTimelineWidget.vue'),
    },

    // ─────────────────────────────────────────────────────────────────────────
    // RISK ANALYTICS: datasets the backend has always served, previously only
    // reachable from the Findings page. Each is repo-scopable via ?fullName=,
    // which is why the identical component set backs the repo-risk section.
    // ─────────────────────────────────────────────────────────────────────────
    ...riskWidgets('org', 'risk'),

    // ─────────────────────────────────────────────────────────────────────────
    // THREAT INTELLIGENCE
    // ─────────────────────────────────────────────────────────────────────────
    {
        id: 'crowdsec-countries',
        title: 'Attack origins',
        subtitle: 'CrowdSec sightings by country',
        icon: 'mdi-earth',
        mode: 'org',
        section: 'threat',
        size: 'sm',
        cost: 'medium',
        defaultVisible: true,
        component: () => import('@/components/dashboard/widgets/CrowdSecWidget.vue'),
        props: { dimension: 'countries' },
    },
    {
        id: 'crowdsec-asns',
        title: 'Attack networks',
        subtitle: 'CrowdSec sightings by ASN',
        icon: 'mdi-lan',
        mode: 'org',
        section: 'threat',
        size: 'sm',
        cost: 'medium',
        defaultVisible: false,
        component: () => import('@/components/dashboard/widgets/CrowdSecWidget.vue'),
        props: { dimension: 'asns' },
    },
    {
        id: 'crowdsec-behaviours',
        title: 'Observed behaviours',
        subtitle: 'What attackers actually did',
        icon: 'mdi-run-fast',
        mode: 'org',
        section: 'threat',
        size: 'sm',
        cost: 'medium',
        defaultVisible: true,
        component: () => import('@/components/dashboard/widgets/CrowdSecWidget.vue'),
        props: { dimension: 'behaviours' },
    },

    // ─────────────────────────────────────────────────────────────────────────
    // SUPPLY CHAIN
    // ─────────────────────────────────────────────────────────────────────────
    {
        id: 'aibom-summary',
        title: 'AI bill of materials',
        subtitle: 'Agents, SDKs and models in use',
        icon: 'mdi-robot-outline',
        mode: 'org',
        section: 'supply',
        size: 'sm',
        cost: 'cheap',
        defaultVisible: true,
        deepLink: () => '/resolve/ai-inventory',
        requires: 'aibom',
        component: () => import('@/components/dashboard/widgets/AibomSummaryWidget.vue'),
    },
    {
        id: 'pqc-readiness',
        title: 'Post-quantum readiness',
        subtitle: 'Quantum-safe + hybrid share',
        icon: 'mdi-shield-key-outline',
        mode: 'org',
        section: 'supply',
        size: 'sm',
        cost: 'cheap',
        defaultVisible: true,
        deepLink: () => '/resolve/crypto-inventory',
        requires: 'cbom',
        component: () => import('@/components/dashboard/widgets/PqcPostureWidget.vue'),
        props: { view: 'gauge' },
    },
    {
        id: 'pqc-algorithm-mix',
        title: 'Algorithm posture',
        subtitle: 'Cryptography by quantum status',
        icon: 'mdi-key-chain',
        mode: 'org',
        section: 'supply',
        size: 'sm',
        cost: 'cheap',
        defaultVisible: true,
        deepLink: () => '/resolve/crypto-inventory',
        requires: 'cbom',
        component: () => import('@/components/dashboard/widgets/PqcPostureWidget.vue'),
        props: { view: 'mix' },
    },
    {
        id: 'fixability',
        title: 'Fixability',
        subtitle: 'Can an upgrade resolve it?',
        icon: 'mdi-wrench-outline',
        mode: 'both',
        section: 'supply',
        size: 'sm',

        // The full metrics computation: ~60s. Never auto-fetched.
        cost: 'heavy',
        defaultVisible: false,
        deepLink: findingsLink,
        component: () => import('@/components/dashboard/widgets/FixabilityWidget.vue'),
    },
    {
        id: 'risk-scorecard',
        title: 'Supply-chain risk scorecard',
        subtitle: 'Riskiest packages, weighted composite',
        icon: 'mdi-format-list-numbered',
        mode: 'org',
        section: 'supply',
        size: 'lg',

        // Was the largest cost on the old dashboard and sat on the critical path.
        cost: 'heavy',
        defaultVisible: false,
        deepLink: () => '/resolve/packages',
        component: () => import('@/components/dashboard/widgets/RiskScorecardWidget.vue'),
    },

    // ─────────────────────────────────────────────────────────────────────────
    // REPO MODE
    //
    // The risk analytics are the SAME components as org mode, the only
    // difference is the fullName the grid passes down, which the composable turns
    // into ?fullName= and the backend turns into a WHERE clause. That reuse is
    // the whole payoff for threading repo scope through the shared findings CTE.
    // ─────────────────────────────────────────────────────────────────────────
    {
        id: 'repo-identity',
        title: 'Repository',
        icon: 'mdi-source-repository',
        mode: 'repo',
        section: 'repo-identity',
        size: 'md',
        cost: 'cheap',
        defaultVisible: true,
        deepLink: repo => `/resolve/repository?fullName=${encodeURIComponent(repo)}`,
        component: () => import('@/components/dashboard/widgets/RepoIdentityWidget.vue'),
    },

    ...riskWidgets('repo', 'repo-risk'),

    // Scan-chain facets. All fifteen repo facets share ONE request.
    ...repoFacetWidgets(),
]

/**
 * The repo facet widgets: scan tooling, CLI environment, manifests,
 * reachability, triage. Every one is the same component pointed at a different
 * facet of a single /repositories/facets response.
 *
 * The CLI-environment facets (`requires`-free but naturally empty for CI-only
 * repos) carry an explicit hint, because "no data" here means "this repo has
 * never been scanned from a developer machine", which is information, not a
 * failure.
 */
function repoFacetWidgets(): WidgetDef[] {
    const facet = (
        id: string,
        title: string,
        facetId: string,
        section: SectionId,
        opts: { icon?: string; chart?: 'bar' | 'donut'; subtitle?: string; hint?: string; visible?: boolean } = {},
    ): WidgetDef => ({
        id,
        title,
        subtitle: opts.subtitle,
        icon: opts.icon ?? 'mdi-chart-bar',
        mode: 'repo',
        section,
        size: 'sm',
        cost: 'cheap',
        defaultVisible: opts.visible ?? true,
        component: () => import('@/components/dashboard/widgets/RepoFacetWidget.vue'),
        props: { facet: facetId, chart: opts.chart ?? 'bar', hint: opts.hint },
    })

    return [
        // ── Scans ───────────────────────────────────────────────────────────
        facet('repo-tools', 'Scanner tools', 'tools', 'repo-scans', { icon: 'mdi-tools', chart: 'donut' }),
        facet('repo-categories', 'Scan categories', 'categories', 'repo-scans', { icon: 'mdi-shape-outline', chart: 'donut' }),
        facet('repo-tool-versions', 'Tool versions', 'toolVersions', 'repo-scans', {
            icon: 'mdi-tag-multiple-outline',
            subtitle: 'Version drift across scans',
            visible: false,
        }),
        facet('repo-cli-versions', 'CLI versions', 'cliVersions', 'repo-scans', {
            icon: 'mdi-console',
            hint: 'No CLI scans: this repo is scanned from CI only.',
        }),
        facet('repo-platforms', 'Platforms', 'platforms', 'repo-scans', {
            icon: 'mdi-laptop',
            subtitle: 'OS / architecture of scanning machines',
            hint: 'No CLI scans: this repo is scanned from CI only.',
            visible: false,
        }),
        facet('repo-branches', 'Branches scanned', 'branches', 'repo-scans', { icon: 'mdi-source-branch' }),
        facet('repo-authors', 'Who scans this repo', 'authors', 'repo-scans', {
            icon: 'mdi-account-multiple-outline',
            hint: 'No CLI scans: this repo is scanned from CI only.',
        }),

        // ── Dependencies ────────────────────────────────────────────────────
        facet('repo-ecosystems', 'Manifest ecosystems', 'ecosystems', 'repo-deps', { icon: 'mdi-package-variant', chart: 'donut' }),
        facet('repo-manifest-types', 'Manifest types', 'manifestTypes', 'repo-deps', { icon: 'mdi-file-document-outline' }),
        facet('repo-declared-licenses', 'Declared licences', 'declaredLicenses', 'repo-deps', { icon: 'mdi-license' }),
        facet('repo-finding-ecosystems', 'Findings by ecosystem', 'findingEcosystems', 'repo-deps', {
            icon: 'mdi-language-javascript',
            chart: 'donut',
            visible: false,
        }),
        facet('repo-reachability', 'Reachability', 'reachability', 'repo-deps', {
            icon: 'mdi-sitemap-outline',
            subtitle: 'Is the vulnerable code actually called?',
            chart: 'donut',
            hint: 'Reachability analysis has not run for this repo.',
        }),

        // ── Triage ──────────────────────────────────────────────────────────
        facet('repo-triage-states', 'Triage state', 'triageStates', 'repo-triage', { icon: 'mdi-clipboard-check-outline', chart: 'donut' }),
        facet('repo-triage-automation', 'Automated vs manual triage', 'triageAutomation', 'repo-triage', {
            icon: 'mdi-robot-outline',
            chart: 'donut',
            hint: 'Nothing triaged in this repo yet.',
        }),
        facet('repo-finding-sources', 'Finding sources', 'findingSources', 'repo-triage', {
            icon: 'mdi-source-branch-plus',
            visible: false,
        }),
    ]
}

/**
 * The analysis-dataset widgets. Identical in org and repo mode, the only
 * difference is the `fullName` the grid passes down, which the composable turns
 * into `?fullName=` and the backend turns into a WHERE clause. This is the payoff
 * for threading repo scope through the shared findings CTE rather than building a
 * parallel set of repo endpoints.
 */
function riskWidgets(mode: 'org' | 'repo', section: 'risk' | 'repo-risk'): WidgetDef[] {
    const p = mode === 'repo' ? 'repo-' : ''

    return [
        {
            id: `${p}risk-ownership`,
            title: 'Risk prioritization ownership',
            subtitle: 'Scored by us vs external scores we consumed',
            icon: 'mdi-account-check-outline',
            mode,
            section,
            size: 'sm',
            cost: 'cheap',
            defaultVisible: true,
            component: () => import('@/components/dashboard/widgets/RiskOwnershipWidget.vue'),
        },
        {
            id: `${p}severity-trend`,
            title: 'Severity trend',
            subtitle: 'Discovered over time, by severity',
            icon: 'mdi-chart-areaspline',
            mode,
            section,
            size: 'md',
            cost: 'medium',
            defaultVisible: true,
            component: () => import('@/components/dashboard/widgets/SeverityTrendWidget.vue'),
        },
        {
            id: `${p}state-distribution`,
            title: 'Triage state',
            icon: 'mdi-chart-donut',
            mode,
            section,
            size: 'sm',
            cost: 'medium',
            defaultVisible: true,
            component: () => import('@/components/dashboard/widgets/StateDistributionWidget.vue'),
        },
        {
            id: `${p}risk-breakdown`,
            title: 'Risk priority',
            subtitle: 'Each finding in exactly one bucket',
            icon: 'mdi-sort-variant',
            mode,
            section,
            size: 'sm',
            cost: 'medium',
            defaultVisible: true,
            component: () => import('@/components/dashboard/widgets/RiskBreakdownWidget.vue'),
        },
        {
            id: `${p}enriched-severity`,
            title: 'Severity: reported vs enriched',
            icon: 'mdi-compare-horizontal',
            mode,
            section,
            size: 'sm',
            cost: 'medium',
            defaultVisible: true,
            component: () => import('@/components/dashboard/widgets/EnrichedSeverityWidget.vue'),
        },
        {
            id: `${p}exploit-maturity`,
            title: 'Exploitation pressure',
            subtitle: 'How weaponised the exposure is',
            icon: 'mdi-bomb',
            mode,
            section,
            size: 'sm',
            cost: 'medium',
            defaultVisible: true,
            component: () => import('@/components/dashboard/widgets/ExploitMaturityWidget.vue'),
        },
        {
            id: `${p}cvss-epss-scatter`,
            title: 'CVSS vs EPSS',
            subtitle: 'Severity against real-world exploit probability',
            icon: 'mdi-chart-scatter-plot',
            mode,
            section,
            size: 'md',
            cost: 'medium',
            defaultVisible: true,
            component: () => import('@/components/dashboard/widgets/CvssEpssScatterWidget.vue'),
        },
        {
            id: `${p}fix-exploit-matrix`,
            title: 'Fixability vs exploitability',
            subtitle: 'Exploitable with no fix is the worst cell',
            icon: 'mdi-grid',
            mode,
            section,
            size: 'md',
            cost: 'medium',
            defaultVisible: true,
            component: () => import('@/components/dashboard/widgets/FixExploitMatrixWidget.vue'),
        },
        {
            id: `${p}age-severity`,
            title: 'Age vs severity',
            subtitle: 'Old and critical = SLA breach',
            icon: 'mdi-calendar-clock',
            mode,
            section,
            size: 'md',
            cost: 'medium',
            defaultVisible: true,
            component: () => import('@/components/dashboard/widgets/AgeSeverityWidget.vue'),
        },
        {
            id: `${p}exposure-sources`,
            title: 'Exposure sources',
            subtitle: 'Which scanners produce the findings',
            icon: 'mdi-source-branch',
            mode,
            section,
            size: 'sm',
            cost: 'medium',
            defaultVisible: false,
            component: () => import('@/components/dashboard/widgets/ExposureSourcesWidget.vue'),
        },
        {
            id: `${p}composition-ecosystems`,
            title: 'Ecosystem mix',
            icon: 'mdi-language-javascript',
            mode,
            section,
            size: 'sm',
            cost: 'medium',
            defaultVisible: true,
            component: () => import('@/components/dashboard/widgets/CompositionWidget.vue'),
            props: { dimension: 'ecosystems' },
        },
        {
            id: `${p}composition-categories`,
            title: 'Scanner category mix',
            icon: 'mdi-shape-outline',
            mode,
            section,
            size: 'sm',
            cost: 'medium',
            defaultVisible: false,
            component: () => import('@/components/dashboard/widgets/CompositionWidget.vue'),
            props: { dimension: 'categories' },
        },
        {
            id: `${p}concentration-packages`,
            title: 'Top vulnerable packages',
            icon: 'mdi-package-variant-closed-check',
            mode,
            section,
            size: 'sm',
            cost: 'medium',
            defaultVisible: true,
            component: () => import('@/components/dashboard/widgets/ConcentrationWidget.vue'),
            props: { dimension: 'packages' },
        },
        {
            id: `${p}concentration-cwes`,
            title: 'Top CWE families',
            icon: 'mdi-bug-check-outline',
            mode,
            section,
            size: 'sm',
            cost: 'medium',
            defaultVisible: true,
            component: () => import('@/components/dashboard/widgets/ConcentrationWidget.vue'),
            props: { dimension: 'cwes' },
        },

        // Only meaningful org-wide: inside a single repo, "top repos" is one bar.
        ...(mode === 'org'
            ? [{
                id: 'concentration-repos',
                title: 'Riskiest repositories',
                icon: 'mdi-source-repository',
                mode,
                section,
                size: 'sm',
                cost: 'medium',
                defaultVisible: true,
                deepLink: () => '/resolve/repositories',
                component: () => import('@/components/dashboard/widgets/ConcentrationWidget.vue'),
                props: { dimension: 'repos' },
            } as WidgetDef]
            : []),
        {
            id: `${p}score-cvss`,
            title: 'CVSS distribution',
            icon: 'mdi-chart-bar',
            mode,
            section,
            size: 'sm',
            cost: 'medium',
            defaultVisible: false,
            component: () => import('@/components/dashboard/widgets/ScoreDistributionWidget.vue'),
            props: { metric: 'cvss', accent: 'rgb(var(--v-theme-info))' },
        },
        {
            id: `${p}score-cwss`,
            title: 'CWSS distribution',
            subtitle: 'Business-impact-weighted',
            icon: 'mdi-chart-bar',
            mode,
            section,
            size: 'sm',
            cost: 'medium',
            defaultVisible: false,
            component: () => import('@/components/dashboard/widgets/ScoreDistributionWidget.vue'),
            props: { metric: 'cwss', accent: 'rgb(var(--v-theme-primary))' },
        },
        {
            id: `${p}score-epss`,
            title: 'EPSS distribution',
            icon: 'mdi-chart-bar',
            mode,
            section,
            size: 'sm',
            cost: 'medium',
            defaultVisible: false,
            component: () => import('@/components/dashboard/widgets/ScoreDistributionWidget.vue'),
            props: { metric: 'epss', accent: 'rgb(var(--v-theme-accent-purple))' },
        },
        {
            id: `${p}score-cess`,
            title: 'CESS distribution',
            icon: 'mdi-chart-bar',
            mode,
            section,
            size: 'sm',
            cost: 'medium',
            defaultVisible: false,
            component: () => import('@/components/dashboard/widgets/ScoreDistributionWidget.vue'),
            props: { metric: 'cess', accent: 'rgb(var(--v-theme-success))' },
        },
        {
            id: `${p}mttr`,
            title: 'Mean time to resolve',
            subtitle: 'Read alongside exploitable, not alone',
            icon: 'mdi-timer-outline',
            mode,
            section,
            size: 'md',
            cost: 'medium',
            defaultVisible: false,
            component: () => import('@/components/dashboard/widgets/MttrWidget.vue'),
        },
    ]
}

export const WIDGET_BY_ID: Map<string, WidgetDef> = new Map(WIDGETS.map(w => [w.id, w]))
