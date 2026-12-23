<script setup lang="ts">
import NavigationHeader from '@/components/NavigationHeader.vue'
import SiteFooter from '@/components/SiteFooter.vue'
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useTheme } from 'vuetify'
import { useGA4 } from '@shared/ga4-client'
import MarketingShowcase, { type ShowcaseShot } from '@/components/marketing/marketing-showcase.vue'

const campaignShots: ShowcaseShot[] = [
    { name: 'campaign-detail-spot-v2', width: 2396, height: 1586, alt: 'A remediation campaign page in the Resolve Platform. The campaign is frozen at 1,409 items with 434 closed and a progress bar. Tiles show verified closures as 0 of 434, mean time to remediate of 38.4 days, items still open and the remediation policy in force. A notice says every closure rests on a claim until a later scan confirms it.' },
]

const ga4 = useGA4()

const theme = useTheme()
const router = useRouter()

// Reactive state
const showDemoDialog = ref<boolean>(false)
const activeReference = ref<string | null>(null)

const openDemoDialog = (): void => {
    ga4.trackInteraction('demo_dialog_opened', 'engagement', 'mttr_page_cta')
    router.push('/#demo')
}

// Industry statistics from research
const industryStats = [
    {
        metric: '270 days',
        label: 'Average MTTR (2024)',
        description: 'Industry average vulnerability remediation time has increased significantly',
        trend: 'increasing',
        color: 'error',
    },
    {
        metric: '40,009',
        label: 'CVEs Published (2024)',
        description: '20% increase from 2023, overwhelming security teams',
        trend: 'increasing', 
        color: 'warning',
    },
    {
        metric: '75%',
        label: 'Miss 24hr Critical Response',
        description: 'Organizations failing to respond to critical vulnerabilities within 24 hours',
        trend: 'concerning',
        color: 'error',
    },
    {
        metric: '85%',
        label: 'Potential Noise Reduction',
        description: 'With intelligent prioritization vs generic CVSS scoring',
        trend: 'opportunity',
        color: 'success',
    },
]

// The four core problems with MTTR in AppSec
const mttrProblems = [
    {
        icon: 'mdi-infinity',
        title: 'The Zero Paradox',
        problem: 'Teams that never fix anything have MTTR of zero. Teams that fix almost everything quickly but struggle with one complex issue see their MTTR spike.',
        research: 'Goodhart\'s Law: "When a measure becomes a target, it ceases to be a good measure." Organizations relying on MTTR alone incentivize gaming behaviors.',
        example: 'A team fixing 99% of vulnerabilities in 2 days but taking 60 days on legacy infrastructure sees worse MTTR than a team ignoring old issues entirely.',
        color: 'warning',
    },
    {
        icon: 'mdi-history',
        title: 'Legacy Work Penalty', 
        problem: 'Cleaning up technical debt and addressing long-standing critical vulnerabilities destroys your average, even though it\'s the most valuable security work.',
        research: 'Industry data shows average MTTR increasing to 270 days as organizations tackle complex legacy vulnerabilities previously ignored.',
        example: 'Remediating a 2-year-old critical vulnerability in core infrastructure is essential work, but adds 730 days to your MTTR calculation.',
        color: 'info',
    },
    {
        icon: 'mdi-target-variant',
        title: 'Easy Win Optimization',
        problem: 'When MTTR drives performance reviews, teams rationally close fast, low-risk items first and defer complex, high-value work.',
        research: 'Research documents teams deciding to "remediate only new vulnerabilities found in the last 30 days while postponing older ones" to game MTTR metrics.',
        example: 'Teams achieve impressive MTTR metrics by ignoring critical but complex vulnerabilities while fixing dozens of informational findings quickly.',
        color: 'error',
    },
    {
        icon: 'mdi-chart-areaspline-variant',
        title: 'Signal Obscuration',
        problem: 'A single average number cannot reveal policy breaches, outliers, root causes, or explain month-to-month changes in security posture.',
        research: 'Academic research shows "filtering MTTR data as means and medians obscures more about incidents than it reveals" and prevents actionable insights.',
        example: 'MTTR went from 45 to 67 days this month. Was it one large breach? Legacy cleanup? Changed priorities? The metric can\'t tell you.',
        color: 'secondary',
    },
]

// Industry sector performance variance (from research)
const sectorPerformance = [
    {
        sector: 'Software Companies',
        mttr: '63 days',
        performance: 'Best',
        color: 'success',
    },
    {
        sector: 'Financial Services',
        mttr: '74 days',
        performance: 'Above Average', 
        color: 'info',
    },
    {
        sector: 'Healthcare',
        mttr: '89 days',
        performance: 'Average',
        color: 'warning',
    },
    {
        sector: 'Manufacturing',
        mttr: '104 days',
        performance: 'Below Average',
        color: 'error',
    },
]

// Common strategies teams try and why they fail
const commonStrategies = [
    {
        icon: 'mdi-filter-variant',
        title: 'Strict SLAs by Severity',
        approach: 'Set rigid timelines: Critical in 7 days, High in 30 days, Medium in 90 days',
        challenge: 'Context matters more than CVSS. A "Critical" finding in an isolated dev environment is less urgent than a "Medium" finding in customer-facing production.',
        outcome: 'Teams waste time on low-impact work while real threats go unaddressed',
        color: 'warning',
    },
    {
        icon: 'mdi-clipboard-list',
        title: 'Backlog Burn-Down Focus',
        approach: 'Measure progress by total vulnerabilities resolved and backlog reduction',
        challenge: 'Averages get worse as you tackle older, riskier items. Good hygiene looks like poor performance.',
        outcome: 'Teams avoid cleaning up technical debt to protect their metrics',
        color: 'info',
    },
    {
        icon: 'mdi-target',
        title: 'MTTR as Individual KPI',
        approach: 'Grade developers and security teams on their MTTR performance',
        challenge: 'Creates perverse incentives to game the system. Teams hide failures or avoid complex work.',
        outcome: 'Metric optimization replaces actual risk reduction as the goal',
        color: 'error',
    },
]

// Risk-aligned tolerance examples
const riskTolerances = [
    {
        severity: 'Critical',
        condition: 'Internet-facing with known exploit',
        target80: '3 days',
        target100: '7 days',
        policy: 'Immediate escalation, business justification required for delays',
    },
    {
        severity: 'Critical', 
        condition: 'Internal with no known exploit',
        target80: '14 days',
        target100: '30 days',
        policy: 'Standard priority queue with regular review',
    },
    {
        severity: 'High',
        condition: 'Customer-facing application',
        target80: '30 days',
        target100: '60 days',
        policy: 'Coordinated with product roadmap',
    },
    {
        severity: 'High',
        condition: 'Internal tools and systems',
        target80: '60 days', 
        target100: '90 days',
        policy: 'Batched with maintenance windows',
    },
]

// Vulnesis solution capabilities
const vulnetixSolutions = [
    {
        icon: 'mdi-sitemap',
        title: 'Policy Engine & Decision Trees',
        capability: 'Replace rigid SLAs with intelligent decision trees that consider EPSS scores, asset exposure, business context, and compliance requirements.',
        benefit: 'Automated policy tracking with 80%/100% windows, breach alerts, and transparent exception management',
        metric: '99.7% policy consistency rate',
        color: 'primary',
    },
    {
        icon: 'mdi-brain',
        title: 'Strix AI Smart Queue',
        capability: 'AI-powered prioritization that learns from your environment, decisions, and threat landscape to surface truly actionable vulnerabilities.',
        benefit: '10x faster triage with 85% noise reduction. Focus on exploitable, high-impact vulnerabilities first.',
        metric: '10x faster vulnerability triage',
        color: 'success',
    },
    {
        icon: 'mdi-source-branch-check',
        title: 'Source-of-Truth Resolution',
        capability: 'Track actual remediation from code commits and deployments, not just ticket closure. Know when vulnerabilities are actually fixed.',
        benefit: 'Eliminate "phantom MTTR" from closed-but-unfixed tickets. Real visibility into security posture improvement.',
        metric: 'Real-time fix verification',
        color: 'info',
    },
    {
        icon: 'mdi-memory',
        title: 'Memory-Based Learning',
        capability: 'Unlike external risk scores, Vulnesis remembers your triage decisions and environmental context to improve prioritization over time.',
        benefit: 'Prioritization that gets smarter with each decision. Contextual scoring that understands YOUR environment.',
        metric: 'Continuously improving accuracy',
        color: 'secondary',
    },
]

// Research validation points
const researchValidation = [
    {
        finding: 'Gaming Behaviors Documented',
        source: 'Academic research on metric-based evaluation',
        detail: '"Organizations relying on MTTR alone may end up incentivizing undesirable behavior where teams focus on driving the measured metric down while permitting actual cyber risk to spike"',
        type: 'warning',
    },
    {
        finding: 'Policy-Based Approaches Succeed',
        source: 'NIST Cybersecurity Framework guidance',
        detail: 'Risk-aligned tolerances with clear policy windows show better security outcomes than simple average metrics',
        type: 'success',
    },
    {
        finding: 'Context Matters More Than Speed',
        source: 'FIRST.org Vulnerability Coordination',
        detail: 'EPSS data shows 2% of vulnerabilities are actually exploited. Context-aware prioritization reduces noise by 85%',
        type: 'info',
    },
    {
        finding: 'Automation Enables Better Metrics', 
        source: 'Enterprise security operations research',
        detail: 'Organizations with AI-driven analytics reduce MTTR by 37% while improving thoroughness of remediation',
        type: 'success',
    },
]

// Companies and their MTTR improvements with better approaches
const companyResults = [
    {
        company: 'Enterprise Software Company',
        before: '180 days average MTTR',
        after: '90% policy compliance',
        approach: 'Risk-aligned tolerances with smart prioritization',
        improvement: '2.4x faster critical remediation',
    },
    {
        company: 'Financial Services Firm', 
        before: 'Manual triage taking 40 hours/week',
        after: '4 hours/week with 95% accuracy',
        approach: 'AI-powered vulnerability prioritization',
        improvement: '10x efficiency improvement',
    },
    {
        company: 'Healthcare Organization',
        before: '60% critical vulns missed SLAs',
        after: '99.2% policy compliance', 
        approach: 'Automated policy engine with decision trees',
        improvement: '40x reduction in SLA breaches',
    },
]

const isDark = computed(() => theme.global.current.value.dark)

const handleReferenceClick = (refId: string): void => {
    activeReference.value = activeReference.value === refId ? null : refId
}
</script>

<template>
    <div class="mttr-page">
        <NavigationHeader />
        
        <!-- Hero Section -->
        <section class="hero-section">
            <VContainer>
                <VRow justify="center">
                    <VCol cols="12" md="10" lg="8" class="text-center">
                        <div class="hero-badge mb-4">
                            <VChip
                                color="primary"
                                variant="outlined" 
                                size="large"
                                prepend-icon="mdi-alert-decagram"
                            >
                                Security Metrics That Backfire
                            </VChip>
                        </div>
                        <h1 class="hero-title">
                            Why MTTR Is 
                            <span class="text-primary">Failing</span>
                            Your Security Team
                        </h1>
                        <p class="hero-subtitle">
                            Mean Time to Remediate looks good on dashboards, but in application security 
                            it creates perverse incentives, penalizes critical work, and obscures the 
                            signals you actually need to reduce risk.
                        </p>
                        
                        <!-- Key Statistics -->
                        <div class="hero-stats mt-8 mb-8">
                            <VRow>
                                <VCol
                                    v-for="stat in industryStats"
                                    :key="stat.metric"
                                    cols="6"
                                    md="3"
                                    class="mb-4"
                                >
                                    <VCard 
                                        class="stat-card h-100"
                                        :color="stat.color"
                                        variant="tonal"
                                        elevation="4"
                                    >
                                        <VCardText class="pa-4 text-center">
                                            <div class="stat-value mb-2" :class="`text-${stat.color}`">
                                                {{ stat.metric }}
                                            </div>
                                            <div class="stat-label mb-2">{{ stat.label }}</div>
                                            <div class="stat-description">{{ stat.description }}</div>
                                        </VCardText>
                                    </VCard>
                                </VCol>
                            </VRow>
                        </div>
                        
                        <div class="hero-actions">
                            <VBtn
                                color="primary"
                                size="large"
                                @click="openDemoDialog"
                                class="me-4"
                            >
                                <VIcon start>mdi-calendar-check</VIcon>
                                See Better Metrics in Action
                            </VBtn>
                            <VBtn
                                variant="outlined"
                                color="primary"
                                size="large"
                                to="/product/policy-engine"
                            >
                                <VIcon start>mdi-sitemap</VIcon>
                                Explore Policy Engine
                            </VBtn>
                        </div>
                    </VCol>
                </VRow>
            </VContainer>
        </section>

        <!-- Product screenshots -->
        <MarketingShowcase
            id="in-the-console"
            :shots="campaignShots"
            eyebrow="What we show instead"
            headline="Closed, and proven closed, as two numbers"
            lede="A campaign freezes its scope, then reports progress and proof separately. Here 434 of 1,409 items are closed, none of them yet observed shut by a later scan, and the mean time to remediate sits beside them."
            tone="sand"
        />

        <!-- Context: Where MTTR Works vs Where It Fails -->
        <section class="context-section py-16" :class="{ 'bg-surface': !isDark }">
            <VContainer>
                <VRow justify="center">
                    <VCol cols="12" md="10">
                        <h2 class="section-title text-center mb-8">The Problem Isn't MTTR, It's Where We Use It</h2>
                        <VRow>
                            <VCol cols="12" md="6" class="mb-6">
                                <VCard class="h-100" color="success" variant="tonal" elevation="4">
                                    <VCardText class="pa-6">
                                        <div class="d-flex align-center mb-4">
                                            <VIcon color="success" size="32" class="me-3">mdi-check-circle</VIcon>
                                            <h3 class="text-h6 mb-0">Where MTTR Works Well</h3>
                                        </div>
                                        <div class="context-list mb-4">
                                            <div class="context-item mb-3">
                                                <VIcon color="success" size="16" class="me-2">mdi-check</VIcon>
                                                <strong>Service Desk:</strong> Clear start/end, strong incentive to close
                                            </div>
                                            <div class="context-item mb-3">
                                                <VIcon color="success" size="16" class="me-2">mdi-check</VIcon>
                                                <strong>Incident Response:</strong> Defined resolution criteria, time pressure
                                            </div>
                                            <div class="context-item mb-3">
                                                <VIcon color="success" size="16" class="me-2">mdi-check</VIcon>
                                                <strong>System Outages:</strong> Binary state (up/down), measurable impact
                                            </div>
                                        </div>
                                        <VAlert type="info" variant="tonal" density="comfortable">
                                            These environments have clear success criteria and natural alignment between speed and value.
                                        </VAlert>
                                    </VCardText>
                                </VCard>
                            </VCol>
                            <VCol cols="12" md="6" class="mb-6">
                                <VCard class="h-100" color="error" variant="tonal" elevation="4">
                                    <VCardText class="pa-6">
                                        <div class="d-flex align-center mb-4">
                                            <VIcon color="error" size="32" class="me-3">mdi-alert-circle</VIcon>
                                            <h3 class="text-h6 mb-0">Where MTTR Creates Problems</h3>
                                        </div>
                                        <div class="context-list mb-4">
                                            <div class="context-item mb-3">
                                                <VIcon color="error" size="16" class="me-2">mdi-close</VIcon>
                                                <strong>Application Security:</strong> Risk reduction, not just closure, is the goal
                                            </div>
                                            <div class="context-item mb-3">
                                                <VIcon color="error" size="16" class="me-2">mdi-close</VIcon>
                                                <strong>Technical Debt:</strong> Valuable cleanup work penalized by averages
                                            </div>
                                            <div class="context-item mb-3">
                                                <VIcon color="error" size="16" class="me-2">mdi-close</VIcon>
                                                <strong>Complex Environments:</strong> Context matters more than speed
                                            </div>
                                        </div>
                                        <VAlert type="warning" variant="tonal" density="comfortable">
                                            Gaming the average becomes more attractive than reducing actual risk.
                                        </VAlert>
                                    </VCardText>
                                </VCard>
                            </VCol>
                        </VRow>
                    </VCol>
                </VRow>
            </VContainer>
        </section>

        <!-- The Four Core Problems -->
        <section class="problems-section py-16">
            <VContainer>
                <header class="section-header text-center mb-12">
                    <h2 class="section-title">Four Ways MTTR Backfires in Application Security</h2>
                    <p class="section-description">
                        Research-documented problems with using averages to drive security decisions
                    </p>
                </header>

                <VRow>
                    <VCol
                        v-for="(problem, index) in mttrProblems"
                        :key="problem.title"
                        cols="12"
                        md="6"
                        class="mb-8"
                    >
                        <VCard class="problem-card h-100" elevation="6">
                            <VCardText class="pa-6">
                                <div class="problem-header mb-4">
                                    <div class="d-flex align-center mb-3">
                                        <VAvatar :color="problem.color" size="48" class="me-3">
                                            <VIcon color="white">{{ problem.icon }}</VIcon>
                                        </VAvatar>
                                        <div>
                                            <h3 class="problem-title">{{ problem.title }}</h3>
                                            <div class="problem-number">Problem {{ index + 1 }}</div>
                                        </div>
                                    </div>
                                </div>
                                
                                <div class="problem-content">
                                    <div class="problem-section mb-4">
                                        <h4 class="section-label mb-2">The Problem</h4>
                                        <p class="section-text">{{ problem.problem }}</p>
                                    </div>
                                    
                                    <div class="research-section mb-4">
                                        <h4 class="section-label mb-2">Research Finding</h4>
                                        <p class="section-text research-text">{{ problem.research }}</p>
                                    </div>
                                    
                                    <div class="example-section">
                                        <h4 class="section-label mb-2">Real-World Example</h4>
                                        <VAlert 
                                            :type="problem.color === 'warning' ? 'warning' : problem.color === 'error' ? 'error' : 'info'" 
                                            variant="tonal" 
                                            density="comfortable"
                                        >
                                            {{ problem.example }}
                                        </VAlert>
                                    </div>
                                </div>
                            </VCardText>
                        </VCard>
                    </VCol>
                </VRow>

                <!-- Industry Variance Stats -->
                <VRow class="mt-8">
                    <VCol cols="12">
                        <VCard elevation="4">
                            <VCardText class="pa-6">
                                <h3 class="text-center mb-4">Industry MTTR Performance Varies Wildly</h3>
                                <p class="text-center text-medium-emphasis mb-6">
                                    Average vulnerability remediation time by sector (2024 data)
                                </p>
                                <VRow>
                                    <VCol
                                        v-for="sector in sectorPerformance"
                                        :key="sector.sector"
                                        cols="6"
                                        md="3"
                                        class="text-center"
                                    >
                                        <VCard :color="sector.color" variant="tonal">
                                            <VCardText class="pa-4">
                                                <div class="sector-mttr" :class="`text-${sector.color}`">{{ sector.mttr }}</div>
                                                <div class="sector-name">{{ sector.sector }}</div>
                                                <VChip 
                                                    :color="sector.color"
                                                    size="small"
                                                    class="mt-2"
                                                >
                                                    {{ sector.performance }}
                                                </VChip>
                                            </VCardText>
                                        </VCard>
                                    </VCol>
                                </VRow>
                                <VAlert type="info" variant="tonal" class="mt-4">
                                    <strong>The variance tells the story:</strong> MTTR reflects organizational maturity, tooling, and legacy debt more than security effectiveness.
                                </VAlert>
                            </VCardText>
                        </VCard>
                    </VCol>
                </VRow>
            </VContainer>
        </section>

        <!-- Common Strategies Teams Try -->
        <section class="strategies-section py-16" :class="{ 'bg-surface': !isDark }">
            <VContainer>
                <header class="section-header text-center mb-12">
                    <h2 class="section-title">What Teams Try, And Why It Fails</h2>
                    <p class="section-description">
                        Well-intentioned strategies that create more problems than they solve
                    </p>
                </header>

                <VRow>
                    <VCol
                        v-for="strategy in commonStrategies"
                        :key="strategy.title"
                        cols="12"
                        md="4"
                        class="mb-8"
                    >
                        <VCard class="strategy-card h-100" elevation="4">
                            <VCardText class="pa-6">
                                <div class="strategy-header mb-4">
                                    <VAvatar :color="strategy.color" size="48" class="mb-3">
                                        <VIcon color="white">{{ strategy.icon }}</VIcon>
                                    </VAvatar>
                                    <h3 class="strategy-title">{{ strategy.title }}</h3>
                                </div>
                                
                                <div class="strategy-content">
                                    <div class="approach-section mb-4">
                                        <h4 class="section-label mb-2">The Approach</h4>
                                        <p class="section-text">{{ strategy.approach }}</p>
                                    </div>
                                    
                                    <div class="challenge-section mb-4">
                                        <h4 class="section-label mb-2">Why It Fails</h4>
                                        <p class="section-text">{{ strategy.challenge }}</p>
                                    </div>
                                    
                                    <VAlert :color="strategy.color" variant="tonal" density="comfortable">
                                        <strong>Outcome:</strong> {{ strategy.outcome }}
                                    </VAlert>
                                </div>
                            </VCardText>
                        </VCard>
                    </VCol>
                </VRow>
            </VContainer>
        </section>

        <!-- What Works Instead: Risk-Aligned Tolerances -->
        <section class="solution-section py-16">
            <VContainer>
                <header class="section-header text-center mb-12">
                    <h2 class="section-title">What Works Instead: Risk-Aligned Tolerances</h2>
                    <p class="section-description">
                        Start from risk appetite. Define policy windows per severity and context. 
                        Measure conformance as well as speed.
                    </p>
                </header>

                <VRow justify="center">
                    <VCol cols="12" lg="10">
                        <VCard elevation="8" class="tolerance-showcase">
                            <VCardText class="pa-8">
                                <h3 class="text-center mb-6">Context-Aware Policy Framework</h3>
                                <p class="text-center text-medium-emphasis mb-8">
                                    Same severity, different contexts, different tolerances, because risk isn't just about CVSS scores
                                </p>
                                
                                <VTable>
                                    <thead>
                                        <tr>
                                            <th>Severity</th>
                                            <th>Context</th>
                                            <th>80% Target</th>
                                            <th>100% Target</th>
                                            <th>Policy</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        <tr
                                            v-for="tolerance in riskTolerances"
                                            :key="tolerance.condition"
                                            class="tolerance-row"
                                        >
                                            <td>
                                                <VChip
                                                    :color="tolerance.severity === 'Critical' ? 'error' : 'warning'"
                                                    size="small"
                                                >
                                                    {{ tolerance.severity }}
                                                </VChip>
                                            </td>
                                            <td class="context-cell">{{ tolerance.condition }}</td>
                                            <td class="target-cell">{{ tolerance.target80 }}</td>
                                            <td class="target-cell">{{ tolerance.target100 }}</td>
                                            <td class="policy-cell">{{ tolerance.policy }}</td>
                                        </tr>
                                    </tbody>
                                </VTable>
                                
                                <VAlert type="success" variant="tonal" class="mt-6">
                                    <div class="d-flex align-start">
                                        <VIcon color="success" class="me-3">mdi-lightbulb</VIcon>
                                        <div>
                                            <div class="alert-title mb-1">Why This Works Better</div>
                                            <div class="alert-text">
                                                Teams focus on highest risks first, can manage exceptions transparently, 
                                                and aren't penalized for cleaning up legacy debt that matters.
                                            </div>
                                        </div>
                                    </div>
                                </VAlert>
                            </VCardText>
                        </VCard>
                    </VCol>
                </VRow>
            </VContainer>
        </section>

        <!-- How Vulnesis Transforms This -->
        <section class="vulnetix-solution-section py-16" :class="{ 'bg-surface': !isDark }">
            <VContainer>
                <header class="section-header text-center mb-12">
                    <h2 class="section-title">How Vulnesis Transforms Vulnerability Management</h2>
                    <p class="section-description">
                        Move beyond MTTR to intelligent, policy-driven security that supports both 
                        engineering velocity and risk reduction
                    </p>
                </header>

                <VRow>
                    <VCol
                        v-for="solution in vulnetixSolutions"
                        :key="solution.title"
                        cols="12"
                        md="6"
                        class="mb-8"
                    >
                        <VCard class="solution-card h-100" elevation="6">
                            <VCardText class="pa-6">
                                <div class="solution-header mb-4">
                                    <VAvatar :color="solution.color" size="56" class="mb-3">
                                        <VIcon color="white" size="28">{{ solution.icon }}</VIcon>
                                    </VAvatar>
                                    <h3 class="solution-title mb-2">{{ solution.title }}</h3>
                                    <div class="solution-metric" :class="`text-${solution.color}`">
                                        {{ solution.metric }}
                                    </div>
                                </div>
                                
                                <div class="solution-content">
                                    <div class="capability-section mb-4">
                                        <h4 class="section-label mb-2">Capability</h4>
                                        <p class="section-text">{{ solution.capability }}</p>
                                    </div>
                                    
                                    <div class="benefit-section">
                                        <h4 class="section-label mb-2">Business Impact</h4>
                                        <VAlert :color="solution.color" variant="tonal" density="comfortable">
                                            {{ solution.benefit }}
                                        </VAlert>
                                    </div>
                                </div>
                            </VCardText>
                        </VCard>
                    </VCol>
                </VRow>

                <!-- Results Showcase -->
                <VRow class="mt-12">
                    <VCol cols="12">
                        <VCard elevation="8" color="primary">
                            <VCardText class="pa-8">
                                <div class="results-content text-white">
                                    <h3 class="results-title text-center mb-6">Real Results from Real Companies</h3>
                                    <VRow>
                                        <VCol
                                            v-for="result in companyResults"
                                            :key="result.company"
                                            cols="12"
                                            md="4"
                                            class="mb-4"
                                        >
                                            <div class="result-item text-center">
                                                <div class="company-name mb-2">{{ result.company }}</div>
                                                <div class="improvement-metric mb-3">{{ result.improvement }}</div>
                                                <div class="before-after mb-3">
                                                    <div class="before">Before: {{ result.before }}</div>
                                                    <div class="after">After: {{ result.after }}</div>
                                                </div>
                                                <VChip color="white" variant="outlined" size="small">
                                                    {{ result.approach }}
                                                </VChip>
                                            </div>
                                        </VCol>
                                    </VRow>
                                </div>
                            </VCardText>
                        </VCard>
                    </VCol>
                </VRow>
            </VContainer>
        </section>

        <!-- Research Foundation -->
        <section class="research-section py-16">
            <VContainer>
                <header class="section-header text-center mb-12">
                    <h2 class="section-title">Backed by Research</h2>
                    <p class="section-description">
                        Academic and industry research validates the problems with MTTR and 
                        the effectiveness of policy-based approaches
                    </p>
                </header>

                <VRow>
                    <VCol
                        v-for="research in researchValidation"
                        :key="research.finding"
                        cols="12"
                        md="6"
                        class="mb-6"
                    >
                        <VCard 
                            class="research-card h-100" 
                            elevation="4"
                            :color="research.type"
                            variant="tonal"
                        >
                            <VCardText class="pa-6">
                                <div class="research-header mb-4">
                                    <h4 class="research-finding">{{ research.finding }}</h4>
                                    <div class="research-source">{{ research.source }}</div>
                                </div>
                                <blockquote class="research-detail">
                                    "{{ research.detail }}"
                                </blockquote>
                            </VCardText>
                        </VCard>
                    </VCol>
                </VRow>
            </VContainer>
        </section>

        <!-- Call to Action -->
        <section class="cta-section py-16">
            <VContainer>
                <VRow justify="center">
                    <VCol cols="12" md="10" lg="8" class="text-center">
                        <h2 class="cta-title mb-4">Ready for Metrics That Actually Reduce Risk?</h2>
                        <p class="cta-description mb-8">
                            Stop gaming averages. Start tracking policy conformance, risk reduction, and 
                            actual security outcomes. See how Vulnesis transforms vulnerability management 
                            with intelligent prioritization and policy automation.
                        </p>
                        
                        <div class="cta-actions mb-8">
                            <VBtn
                                color="primary"
                                size="x-large"
                                @click="openDemoDialog"
                                class="me-4"
                            >
                                <VIcon start>mdi-calendar-check</VIcon>
                                Request a demo
                            </VBtn>
                            <VBtn
                                variant="outlined"
                                color="primary" 
                                size="x-large"
                                to="/resolve/register"
                            >
                                <VIcon start>mdi-account-plus</VIcon>
                                Start Free Trial
                            </VBtn>
                        </div>
                        
                        <div class="cta-features">
                            <div class="feature-item">
                                <VIcon color="success" size="small" class="me-2">mdi-check-circle</VIcon>
                                <span>Free for 30 days</span>
                            </div>
                            <div class="feature-item">
                                <VIcon color="success" size="small" class="me-2">mdi-check-circle</VIcon>
                                <span>No credit card required</span>
                            </div>
                            <div class="feature-item">
                                <VIcon color="success" size="small" class="me-2">mdi-check-circle</VIcon>
                                <span>Expert-guided setup</span>
                            </div>
                        </div>
                    </VCol>
                </VRow>
            </VContainer>
        </section>

        <SiteFooter />
    </div>
</template>

<style lang="scss" scoped>
@use "@styles/marketing" as mk;

.mttr-page {
    overflow-x: hidden;
}

// Hero Section
.hero-section {
    padding: 120px 0 80px;
    background: linear-gradient(135deg, 
        color-mix(in srgb, var(--vx-mint-strong) 5%, transparent) 0%, 
        var(--vx-white) 50%,
        color-mix(in srgb, var(--vx-coral) 5%, transparent) 100%);
    
    .hero-badge {
        .v-chip {
            font-weight: 600;
            letter-spacing: 0.05em;
        }
    }
    
    .hero-title {
        font-size: clamp(2.5rem, 5vw, 4rem);
        font-weight: 800;
        line-height: 1.1;
        margin-bottom: 1.5rem;
        
        @media (max-width: 768px) {
            font-size: 2.8rem;
        }
    }
    
    .hero-subtitle {
        font-size: clamp(1.125rem, 2.5vw, 1.375rem);
        color: var(--vx-fg-muted);
        line-height: 1.6;
        max-width: 65ch;
        margin: 0 auto 2rem auto;
    }
    
    .hero-stats {
        .stat-card {
            border-radius: 12px;
            transition: transform 0.3s ease, box-shadow 0.3s ease;
            
            &:hover {
                transform: translateY(-4px);
                box-shadow: 0 8px 32px color-mix(in srgb, var(--vx-mint-strong) 15%, transparent) !important;
            }
            
            .stat-value {
                font-size: clamp(1.5rem, 3vw, 2rem);
                font-weight: 800;
                line-height: 1;
            }
            
            .stat-label {
                font-size: 0.875rem;
                font-weight: 600;
                color: mk.ink(90%);
            }
            
            .stat-description {
                font-size: 0.75rem;
                line-height: 1.4;
                color: mk.ink(60%);
            }
        }
    }
    
    .hero-actions {
        display: flex;
        gap: 1rem;
        justify-content: center;
        flex-wrap: wrap;
        
        .v-btn {
            border-radius: 8px;
            font-weight: 600;
            text-transform: none;
            letter-spacing: 0;
        }
    }
}

// Context Section
.context-section {
    .section-title {
        font-size: 2.5rem;
        font-weight: 700;
        line-height: 1.2;
    }
    
    .context-list {
        .context-item {
            display: flex;
            align-items: flex-start;
            font-size: 0.95rem;
            line-height: 1.5;
        }
    }
}

// Problems Section
.problems-section {
    .section-header {
        .section-title {
            font-size: 2.5rem;
            font-weight: 700;
            line-height: 1.2;
            margin-bottom: 1rem;
        }
        
        .section-description {
            font-size: 1.25rem;
            color: var(--vx-fg-muted);
            max-width: 60ch;
            margin: 0 auto;
        }
    }
    
    .problem-card {
        border-radius: 16px;
        transition: transform 0.3s ease, box-shadow 0.3s ease;
        
        &:hover {
            transform: translateY(-6px);
            box-shadow: 0 16px 48px color-mix(in srgb, var(--vx-mint-strong) 15%, transparent) !important;
        }
        
        .problem-header {
            .problem-title {
                font-size: 1.25rem;
                font-weight: 700;
                margin: 0;
            }
            
            .problem-number {
                font-size: 0.875rem;
                color: mk.ink(60%);
                font-weight: 500;
            }
        }
        
        .problem-content {
            .section-label {
                font-size: 0.875rem;
                font-weight: 600;
                color: mk.ink(80%);
                text-transform: uppercase;
                letter-spacing: 0.05em;
            }
            
            .section-text {
                color: mk.ink(80%);
                line-height: 1.6;
                margin: 0;
            }
            
            .research-text {
                font-style: italic;
                color: var(--vx-fg-muted);
            }
        }
    }
    
    .sector-mttr {
        font-size: 1.5rem;
        font-weight: 800;
        line-height: 1;
        margin-bottom: 0.5rem;
    }
    
    .sector-name {
        font-size: 0.875rem;
        font-weight: 500;
        margin-bottom: 0.5rem;
    }
}

// Strategies Section
.strategies-section {
    .strategy-card {
        border-radius: 16px;
        transition: transform 0.3s ease, box-shadow 0.3s ease;
        
        &:hover {
            transform: translateY(-4px);
            box-shadow: 0 12px 40px color-mix(in srgb, var(--vx-mint-strong) 15%, transparent) !important;
        }
        
        .strategy-title {
            font-size: 1.25rem;
            font-weight: 700;
            margin: 0;
        }
        
        .section-label {
            font-size: 0.875rem;
            font-weight: 600;
            color: mk.ink(80%);
            text-transform: uppercase;
            letter-spacing: 0.05em;
        }
        
        .section-text {
            color: mk.ink(80%);
            line-height: 1.6;
            margin: 0;
        }
    }
}

// Solution Section
.solution-section {
    .tolerance-showcase {
        border-radius: 16px;
        
        .tolerance-row {
            &:hover {
                background: color-mix(in srgb, var(--vx-mint-strong) 2%, transparent);
            }
            
            .context-cell {
                font-weight: 500;
            }
            
            .target-cell {
                font-weight: 600;
                color: mk.$mint-on-light;
            }
            
            .policy-cell {
                font-size: 0.875rem;
                color: var(--vx-fg-muted);
            }
        }
        
        .alert-title {
            font-weight: 600;
            color: color-mix(in srgb, var(--vx-mint-light) 45%, var(--vx-ink));
        }
        
        .alert-text {
            font-size: 0.925rem;
            line-height: 1.5;
        }
    }
}

// Vulnesis Solution Section
.vulnetix-solution-section {
    .solution-card {
        border-radius: 16px;
        transition: transform 0.3s ease, box-shadow 0.3s ease;
        
        &:hover {
            transform: translateY(-6px);
            box-shadow: 0 16px 48px color-mix(in srgb, var(--vx-mint-strong) 15%, transparent) !important;
        }
        
        .solution-title {
            font-size: 1.375rem;
            font-weight: 700;
            margin: 0;
        }
        
        .solution-metric {
            font-size: 1rem;
            font-weight: 600;
            text-transform: uppercase;
            letter-spacing: 0.05em;
        }
        
        .section-label {
            font-size: 0.875rem;
            font-weight: 600;
            color: mk.ink(80%);
            text-transform: uppercase;
            letter-spacing: 0.05em;
        }
        
        .section-text {
            color: mk.ink(80%);
            line-height: 1.6;
            margin: 0;
        }
    }
    
    .results-content {
        .results-title {
            font-size: 2rem;
            font-weight: 700;
        }
        
        .result-item {
            .company-name {
                font-size: 0.875rem;
                font-weight: 500;
                opacity: 0.9;
            }
            
            .improvement-metric {
                font-size: 1.5rem;
                font-weight: 800;
                color: rgba(255, 255, 255, 0.95);
            }
            
            .before-after {
                font-size: 0.875rem;
                opacity: 0.8;
                
                .before, .after {
                    margin-bottom: 0.25rem;
                }
            }
        }
    }
}

// Research Section
.research-section {
    .research-card {
        border-radius: 12px;
        
        .research-header {
            .research-finding {
                font-size: 1.125rem;
                font-weight: 700;
                margin: 0 0 0.5rem 0;
            }
            
            .research-source {
                font-size: 0.875rem;
                color: mk.ink(60%);
                font-weight: 500;
            }
        }
        
        .research-detail {
            font-style: italic;
            font-size: 0.925rem;
            line-height: 1.6;
            color: mk.ink(80%);
            border-left: 3px solid color-mix(in srgb, var(--vx-mint-strong) 30%, transparent);
            padding-left: 1rem;
            margin: 0;
        }
    }
}

// CTA Section
.cta-section {
    .cta-title {
        font-size: 2.5rem;
        font-weight: 700;
        line-height: 1.2;
    }
    
    .cta-description {
        font-size: 1.25rem;
        color: var(--vx-fg-muted);
        line-height: 1.6;
        max-width: 65ch;
        margin: 0 auto;
    }
    
    .cta-actions {
        display: flex;
        gap: 1rem;
        justify-content: center;
        flex-wrap: wrap;
        
        .v-btn {
            border-radius: 8px;
            font-weight: 600;
            text-transform: none;
            letter-spacing: 0;
        }
    }
    
    .cta-features {
        display: flex;
        gap: 2rem;
        justify-content: center;
        flex-wrap: wrap;
        
        @media (max-width: 768px) {
            flex-direction: column;
            gap: 0.5rem;
        }
        
        .feature-item {
            display: flex;
            align-items: center;
            color: mk.ink(80%);
            font-size: 0.925rem;
        }
    }
}

// Common styles
.section-title {
    font-weight: 700;
    letter-spacing: -0.01em;
}

.section-description {
    color: var(--vx-fg-muted);
    font-size: 1.125rem;
    line-height: 1.6;
}

// Demo Dialog
.demo-dialog {
    .dialog-card {
        border-radius: 16px;
        overflow: hidden;
    }
    
    .close-btn {
        background: color-mix(in srgb, var(--vx-white) 90%, transparent);
        backdrop-filter: blur(8px);
    }
}

@include mk.vuetify-primary;
</style>
