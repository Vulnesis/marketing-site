<script setup lang="ts">
import SeoPageLayout from '@/components/SeoPageLayout.vue'
import { useIntersectionObserver } from '@vueuse/core'
import MarketingShowcase, { type ShowcaseShot } from '@/components/marketing/marketing-showcase.vue'
import { INTEGRATION_TOOL_COUNT, VDB_SOURCES } from '@shared/marketing-counts'

const findingsShots: ShowcaseShot[] = [
    { name: 'findings-spot', width: 2400, height: 1688, alt: 'The What to fix first page in the Resolve Platform. Category tabs sit above tiles that count open findings and break them out by reachable, fixable, unfixable, exploitable, malware, end of life and aged, with a histogram of findings first seen per week and a severity lens beneath.' },
]

// Animation refs
const heroRef = ref<HTMLElement>()
const comparisonRef = ref<HTMLElement>()
const scoringRef = ref<HTMLElement>()
const detailsRef = ref<HTMLElement>()

// Intersection observer for animations
const heroVisible = ref(false)
const comparisonVisible = ref(false)
const scoringVisible = ref(false)
const detailsVisible = ref(false)

useIntersectionObserver(heroRef, ([{ isIntersecting }]) => {
    heroVisible.value = isIntersecting
})

useIntersectionObserver(comparisonRef, ([{ isIntersecting }]) => {
    comparisonVisible.value = isIntersecting
})

useIntersectionObserver(scoringRef, ([{ isIntersecting }]) => {
    scoringVisible.value = isIntersecting
})

useIntersectionObserver(detailsRef, ([{ isIntersecting }]) => {
    detailsVisible.value = isIntersecting
})

// Weighted scoring system
const weights = ref({
    aiCapabilities: 20,
    integrations: 15,
    automation: 15,
    compliance: 10,
    scalability: 10,
    ease: 10,
    pricing: 10,
    support: 10,
})

// Raw scores (out of 10)
const rawScores = {
    vulnetix: {
        aiCapabilities: 10,
        integrations: 9,
        automation: 9,
        compliance: 8,
        scalability: 9,
        ease: 9,
        pricing: 8,
        support: 9,
    },
    plextrac: {
        aiCapabilities: 7,
        integrations: 8,
        automation: 9,
        compliance: 8,
        scalability: 8,
        ease: 8,
        pricing: 7,
        support: 8,
    },
    nucleus: {
        aiCapabilities: 6,
        integrations: 10,
        automation: 8,
        compliance: 10,
        scalability: 9,
        ease: 7,
        pricing: 7,
        support: 8,
    },
}

// Calculate weighted scores
const calculateScore = (platform: keyof typeof rawScores) => {
    let totalScore = 0
    let totalWeight = 0
    
    Object.keys(weights.value).forEach(key => {
        const weight = weights.value[key as keyof typeof weights.value]
        const score = rawScores[platform][key as keyof typeof rawScores.vulnetix]

        totalScore += (score * weight) / 10
        totalWeight += weight
    })
    
    return Math.round((totalScore / totalWeight) * 100)
}

// Reactive scores
const scores = computed(() => ({
    vulnetix: calculateScore('vulnetix'),
    plextrac: calculateScore('plextrac'),
    nucleus: calculateScore('nucleus'),
}))

// Update weights and ensure they sum to 100
const updateWeight = (key: string, value: number) => {
    const newWeights = { ...weights.value, [key]: value }
    const sum = Object.values(newWeights).reduce((a, b) => a + b, 0)
    
    if (sum > 100) {
        // Proportionally reduce other weights
        const excess = sum - 100
        const otherKeys = Object.keys(newWeights).filter(k => k !== key)
        const otherSum = otherKeys.reduce((acc, k) => acc + newWeights[k as keyof typeof newWeights], 0)
        
        otherKeys.forEach(k => {
            const proportion = newWeights[k as keyof typeof newWeights] / otherSum

            newWeights[k as keyof typeof newWeights] -= excess * proportion
        })
    }
    
    weights.value = Object.fromEntries(
        Object.entries(newWeights).map(([k, v]) => [k, Math.max(0, Math.round(v))]),
    ) as typeof weights.value
}

// Feature comparison data
const features = [
    {
        category: 'AI & Intelligence',
        items: [
            {
                feature: 'AI-Powered Prioritization',
                vulnetix: { status: true, detail: 'Strix AI Smart Queue with verifiable assurance' },
                plextrac: { status: true, detail: 'Plex AI for automated analysis' },
                nucleus: { status: false, detail: 'Traditional risk scoring' },
            },
            {
                feature: 'EPSS Integration',
                vulnetix: { status: true, detail: 'Native EPSS scoring and prediction' },
                plextrac: { status: false, detail: 'Not mentioned' },
                nucleus: { status: false, detail: 'Not mentioned' },
            },
            {
                feature: 'Machine Learning Models',
                vulnetix: { status: true, detail: 'Multiple specialized AI models' },
                plextrac: { status: true, detail: 'AI for report generation' },
                nucleus: { status: false, detail: 'Rule-based automation' },
            },
        ],
    },
    {
        category: 'Integration Ecosystem',
        items: [
            {
                feature: 'Number of Integrations',
                vulnetix: { status: true, detail: `${INTEGRATION_TOOL_COUNT} integrations` },
                plextrac: { status: true, detail: '50+ integrations' },
                nucleus: { status: true, detail: '100+ integrations' },
            },
            {
                feature: 'SARIF Support',
                vulnetix: { status: true, detail: 'Native SARIF processing' },
                plextrac: { status: false, detail: 'Not specified' },
                nucleus: { status: false, detail: 'Not specified' },
            },
            {
                feature: 'SBOM Support (SPDX/CycloneDX)',
                vulnetix: { status: true, detail: 'Full SBOM support' },
                plextrac: { status: false, detail: 'Not specified' },
                nucleus: { status: false, detail: 'Not specified' },
            },
        ],
    },
    {
        category: 'Automation & Workflow',
        items: [
            {
                feature: 'Automated Triage',
                vulnetix: { status: true, detail: 'Decision Tree policy engines' },
                plextrac: { status: true, detail: 'Workflow automation' },
                nucleus: { status: true, detail: 'Workflow automation' },
            },
            {
                feature: 'Smart Prioritization',
                vulnetix: { status: true, detail: 'Contextual prioritization & AI-powered Smart Queue' },
                plextrac: { status: true, detail: 'Threat-based prioritization' },
                nucleus: { status: true, detail: 'Risk-based Scoring' },
            },
            {
                feature: 'Remediation Tracking',
                vulnetix: { status: true, detail: 'Full lifecycle & ecosystem tracking' },
                plextrac: { status: true, detail: 'Discovery to manual closure tracking' },
                nucleus: { status: true, detail: '"Disappeared" as remediation' },
            },
        ],
    },
    {
        category: 'Unique Differentiators',
        items: [
            {
                feature: 'Unique Strength',
                vulnetix: { status: true, detail: 'Largest data source for intellegent decision tree automations' },
                plextrac: { status: true, detail: 'Collaborative penetration tester reporting platform' },
                nucleus: { status: true, detail: 'A FedRAMP authorized VM solution' },
            },
            {
                feature: 'Target Market',
                vulnetix: { status: true, detail: 'Large complex enterprises, industries that require security assurance' },
                plextrac: { status: true, detail: 'Security service providers, and organisations whom outsource security services' },
                nucleus: { status: true, detail: 'USA Government & regulated industries with baseline needs for complaince reporting' },
            },
            {
                feature: 'Key Innovation',
                vulnetix: { status: true, detail: 'Safe Harbour remediaition' },
                plextrac: { status: true, detail: 'CTEM lifecycle management' },
                nucleus: { status: true, detail: 'Vulnerability Reporting for Compliance' },
            },
        ],
    },
]

// Detailed scoring explanations
const scoringExplanations = {
    aiCapabilities: {
        title: 'AI & Machine Learning',
        description: 'Advanced AI capabilities for vulnerability prioritization and analysis',
        vulnetix: 'Field-proven Strix AI with Smart Queue technology, high accuracy validation, multiple specialized models',
        plextrac: 'Plex AI for report generation and analysis, good automation capabilities',
        nucleus: 'Traditional risk scoring with limited AI features, focus on rule-based automation',
    },
    integrations: {
        title: 'Integration Ecosystem',
        description: 'Breadth and depth of third-party tool integrations',
        vulnetix: `Comprehensive integration ecosystem with ${INTEGRATION_TOOL_COUNT} integrations`,
        plextrac: '50+ focused integrations for pentest and vulnerability tools',
        nucleus: '100+ integrations, strongest in traditional security tools',
    },
    automation: {
        title: 'Automation Capabilities',
        description: 'Workflow automation and process efficiency features',
        vulnetix: 'Security assurance policy engine with automated triage and safe harbour',
        plextrac: 'Workflow Automation Engine, CTEM lifecycle automation',
        nucleus: 'Automation rules with workflow capabilities',
    },
    scalability: {
        title: 'Enterprise Scalability',
        description: 'Ability to handle large-scale deployments',
        vulnetix: `Cloud-native architecture, processes trillions of findings daily, ingests ${VDB_SOURCES} data sources with trillions of records served near-instantly over API`,
        plextrac: 'Proven enterprise scalability with major customers who ue it sporadically when there are active service engagements',
        nucleus: 'Handles billions of findings daily, used by 400+ organizations',
    },
    ease: {
        title: 'Ease of Use',
        description: 'User experience and implementation simplicity',
        vulnetix: 'All ecosystems, 5-minute CI/CD setup, AI-native plugin, no change management',
        plextrac: 'Drag-and-drop manual report building, poor user experience, some developer APIs',
        nucleus: 'Most complex setup, once configured it caters to most compliance reporting needs, least developer friendly',
    },
}
</script>

<template>
    <SeoPageLayout
        title="Vulnesis vs PlexTrac vs Nucleus Security - Detailed Comparison 2025"
        description="Compare Vulnesis, PlexTrac, and Nucleus Security vulnerability management platforms. Detailed analysis of features, capabilities, pricing, and which solution is best for your organization."
        keywords="Vulnesis vs PlexTrac, Vulnesis vs Nucleus Security, vulnerability management comparison, best vulnerability platform 2025, security platform comparison"
    >        <section class="hero-section" ref="heroRef">
                 <VContainer>
                     <VRow align="center" class="min-vh-50">
                         <VCol cols="12" class="text-center">
                             <div class="hero-content" :class="{ 'animate-in': heroVisible }">
                                 <h1 class="hero-title">
                                     <span class="platform-name vulnetix">Vulnesis</span>
                                     <span class="vs-text">vs</span>
                                     <span class="platform-name plextrac">PlexTrac</span>
                                     <span class="vs-text">vs</span>
                                     <span class="platform-name nucleus">Nucleus Security</span>
                                 </h1>
                                 <p class="hero-subtitle">
                                     Comprehensive Vulnerability Management Platform Comparison for 2025
                                 </p>
                                 <p class="hero-description">
                                     An impartial, detailed analysis of three leading vulnerability management platforms 
                                     with interactive weighted scoring to help you make the best decision for your organization
                                 </p>
                            
                                 <div class="quick-scores mt-8">
                                     <VRow>
                                         <VCol cols="12" md="4">
                                             <VCard class="score-card vulnetix-card" elevation="8">
                                                 <VCardText class="text-center pa-6">
                                                     <h3 class="platform-title mb-3">Vulnesis</h3>
                                                     <div class="score-display">
                                                         <span class="score-value">{{ scores.vulnetix }}</span>
                                                         <span class="score-label">/100</span>
                                                     </div>
                                                     <VChip color="primary" class="mt-3">
                                                         AI-Powered Leader
                                                     </VChip>
                                                 </VCardText>
                                             </VCard>
                                         </VCol>
                                         <VCol cols="12" md="4">
                                             <VCard class="score-card plextrac-card" elevation="8">
                                                 <VCardText class="text-center pa-6">
                                                     <h3 class="platform-title mb-3">PlexTrac</h3>
                                                     <div class="score-display">
                                                         <span class="score-value">{{ scores.plextrac }}</span>
                                                         <span class="score-label">/100</span>
                                                     </div>
                                                     <VChip color="secondary" class="mt-3">
                                                         Pentest Excellence
                                                     </VChip>
                                                 </VCardText>
                                             </VCard>
                                         </VCol>
                                         <VCol cols="12" md="4">
                                             <VCard class="score-card nucleus-card" elevation="8">
                                                 <VCardText class="text-center pa-6">
                                                     <h3 class="platform-title mb-3">Nucleus Security</h3>
                                                     <div class="score-display">
                                                         <span class="score-value">{{ scores.nucleus }}</span>
                                                         <span class="score-label">/100</span>
                                                     </div>
                                                     <VChip color="success" class="mt-3">
                                                         FedRAMP Certified
                                                     </VChip>
                                                 </VCardText>
                                             </VCard>
                                         </VCol>
                                     </VRow>
                                 </div>
                             </div>
                         </VCol>
                     </VRow>
                 </VContainer>
             </section>

             <!-- Product screenshots -->
             <MarketingShowcase
                 id="in-the-console"
                 :shots="findingsShots"
                 eyebrow="The Vulnesis side"
                 headline="One ranked queue instead of a spreadsheet of scanner output"
                 lede="Findings are ranked by your organisation's prioritization strategy, with the counts that decide what to fix first across every repository."
                 tone="sand"
             />

        <section class="scoring-section py-16" ref="scoringRef">
            <VContainer>
                <header class="section-header text-center mb-12">
                    <h2 class="section-title">Interactive Weighted Scoring</h2>
                    <p class="section-description">
                        Adjust the importance weights below to see how scores change based on your priorities
                    </p>
                </header>

                <VRow>
                    <VCol cols="12" lg="8" class="mx-auto">
                        <VCard class="scoring-calculator" elevation="4" :class="{ 'animate-in': scoringVisible }">
                            <VCardText class="pa-8">
                                <div class="weight-controls">
                                    <div 
                                        v-for="(explanation, key) in scoringExplanations" 
                                        :key="key"
                                        class="weight-control mb-6"
                                    >
                                        <div class="control-header mb-3">
                                            <h4 class="control-title">{{ explanation.title }}</h4>
                                            <div class="control-value">
                                                <VChip color="primary" small>
                                                    {{ weights[key as keyof typeof weights] }}%
                                                </VChip>
                                            </div>
                                        </div>
                                        <p class="control-description mb-3">{{ explanation.description }}</p>
                                        <VSlider
                                            :model-value="weights[key as keyof typeof weights]"
                                            @update:model-value="(value) => updateWeight(key, value)"
                                            :max="50"
                                            :min="0"
                                            :step="5"
                                            color="primary"
                                            track-color="grey-lighten-3"
                                            thumb-label="always"
                                        >
                                            <template v-slot:append>
                                                <VTextField
                                                    :model-value="weights[key as keyof typeof weights]"
                                                    @update:model-value="(value) => updateWeight(key, parseInt(value) || 0)"
                                                    type="number"
                                                    style="width: 80px"
                                                    density="compact"
                                                    hide-details
                                                    variant="outlined"
                                                    suffix="%"
                                                />
                                            </template>
                                        </VSlider>
                                        <VExpansionPanels class="mt-3">
                                            <VExpansionPanel>
                                                <VExpansionPanelTitle class="text-caption">
                                                    View scoring details
                                                </VExpansionPanelTitle>
                                                <VExpansionPanelText>
                                                    <div class="scoring-details">
                                                        <div class="platform-score mb-2">
                                                            <strong>Vulnesis:</strong> {{ explanation.vulnetix }}
                                                        </div>
                                                        <div class="platform-score mb-2">
                                                            <strong>PlexTrac:</strong> {{ explanation.plextrac }}
                                                        </div>
                                                        <div class="platform-score">
                                                            <strong>Nucleus:</strong> {{ explanation.nucleus }}
                                                        </div>
                                                    </div>
                                                </VExpansionPanelText>
                                            </VExpansionPanel>
                                        </VExpansionPanels>
                                    </div>
                                </div>

                                <VDivider class="my-6" />

                                <div class="total-weight text-center">
                                    <p class="text-h6">
                                        Total Weight: 
                                        <VChip 
                                            :color="Object.values(weights).reduce((a, b) => a + b, 0) === 100 ? 'success' : 'warning'"
                                            class="ms-2"
                                        >
                                            {{ Object.values(weights).reduce((a, b) => a + b, 0) }}%
                                        </VChip>
                                    </p>
                                    <p class="text-caption text-medium-emphasis mt-2">
                                        Weights should total 100% for accurate scoring
                                    </p>
                                </div>
                            </VCardText>
                        </VCard>
                    </VCol>
                </VRow>

                <VRow class="mt-8">
                    <VCol cols="12">
                        <div class="updated-scores text-center">
                            <h3 class="mb-6">Updated Scores Based on Your Priorities</h3>
                            <VRow>
                                <VCol cols="12" md="4">
                                    <div class="score-result">
                                        <h4 class="platform-name vulnetix mb-3">Vulnesis</h4>
                                        <div class="score-circle">
                                            <VProgressCircular
                                                :model-value="scores.vulnetix"
                                                :size="150"
                                                :width="12"
                                                color="primary"
                                            >
                                                <template v-slot:default>
                                                    <span class="score-text">{{ scores.vulnetix }}</span>
                                                </template>
                                            </VProgressCircular>
                                        </div>
                                    </div>
                                </VCol>
                                <VCol cols="12" md="4">
                                    <div class="score-result">
                                        <h4 class="platform-name plextrac mb-3">PlexTrac</h4>
                                        <div class="score-circle">
                                            <VProgressCircular
                                                :model-value="scores.plextrac"
                                                :size="150"
                                                :width="12"
                                                color="secondary"
                                            >
                                                <template v-slot:default>
                                                    <span class="score-text">{{ scores.plextrac }}</span>
                                                </template>
                                            </VProgressCircular>
                                        </div>
                                    </div>
                                </VCol>
                                <VCol cols="12" md="4">
                                    <div class="score-result">
                                        <h4 class="platform-name nucleus mb-3">Nucleus Security</h4>
                                        <div class="score-circle">
                                            <VProgressCircular
                                                :model-value="scores.nucleus"
                                                :size="150"
                                                :width="12"
                                                color="success"
                                            >
                                                <template v-slot:default>
                                                    <span class="score-text">{{ scores.nucleus }}</span>
                                                </template>
                                            </VProgressCircular>
                                        </div>
                                    </div>
                                </VCol>
                            </VRow>
                        </div>
                    </VCol>
                </VRow>
            </VContainer>
        </section>

        <section class="comparison-section py-16 bg-surface-variant" ref="comparisonRef">
            <VContainer>
                <header class="section-header text-center mb-12">
                    <h2 class="section-title">Detailed Feature Comparison</h2>
                    <p class="section-description">
                        Comprehensive breakdown of capabilities across all three platforms
                    </p>
                </header>

                <div 
                    v-for="(category, index) in features" 
                    :key="category.category"
                    class="feature-category mb-8"
                    :class="{ 'animate-in': comparisonVisible }"
                    :style="{ animationDelay: `${index * 0.1}s` }"
                >
                    <h3 class="category-title mb-4">{{ category.category }}</h3>
                    <VCard elevation="2">
                        <VTable>
                            <thead>
                                <tr>
                                    <th class="feature-col">Feature</th>
                                    <th class="platform-col vulnetix-col">Vulnesis</th>
                                    <th class="platform-col plextrac-col">PlexTrac</th>
                                    <th class="platform-col nucleus-col">Nucleus Security</th>
                                </tr>
                            </thead>
                            <tbody>
                                <tr v-for="item in category.items" :key="item.feature">
                                    <td class="feature-name">{{ item.feature }}</td>
                                    <td class="platform-data">
                                        <div class="feature-status">
                                            <VIcon 
                                                :color="item.vulnetix.status ? 'success' : 'grey'"
                                                size="24"
                                            >
                                                {{ item.vulnetix.status ? 'mdi-check-circle' : 'mdi-close-circle' }}
                                            </VIcon>
                                            <span class="feature-detail">{{ item.vulnetix.detail }}</span>
                                        </div>
                                    </td>
                                    <td class="platform-data">
                                        <div class="feature-status">
                                            <VIcon 
                                                :color="item.plextrac.status ? 'success' : 'grey'"
                                                size="24"
                                            >
                                                {{ item.plextrac.status ? 'mdi-check-circle' : 'mdi-close-circle' }}
                                            </VIcon>
                                            <span class="feature-detail">{{ item.plextrac.detail }}</span>
                                        </div>
                                    </td>
                                    <td class="platform-data">
                                        <div class="feature-status">
                                            <VIcon 
                                                :color="item.nucleus.status ? 'success' : 'grey'"
                                                size="24"
                                            >
                                                {{ item.nucleus.status ? 'mdi-check-circle' : 'mdi-close-circle' }}
                                            </VIcon>
                                            <span class="feature-detail">{{ item.nucleus.detail }}</span>
                                        </div>
                                    </td>
                                </tr>
                            </tbody>
                        </VTable>
                    </VCard>
                </div>
            </VContainer>
        </section>

        <section class="details-section py-16" ref="detailsRef">
            <VContainer>
                <header class="section-header text-center mb-12">
                    <h2 class="section-title">Platform Deep Dives</h2>
                    <p class="section-description">
                        Detailed analysis of each platform's strengths and ideal use cases
                    </p>
                </header>

                <VRow>
                    <VCol cols="12" lg="4" class="mb-8">
                        <VCard class="platform-detail-card h-100" elevation="4" :class="{ 'animate-in': detailsVisible }">
                            <VCardText class="pa-6">
                                <div class="platform-header mb-4">
                                    <h3 class="platform-name vulnetix mb-2">Vulnesis</h3>
                                    <VChip color="primary" class="mb-3">Best for AI-First Organizations</VChip>
                                </div>
                                
                                <div class="platform-strengths mb-4">
                                    <h4 class="mb-3">Key Strengths</h4>
                                    <ul class="strengths-list">
                                        <li>Field-proven Strix AI Assistant with validated high accuracy</li>
                                        <li>Smart Queue ML technology for intelligent prioritization</li>
                                        <li>Native EPSS integration for exploit prediction</li>
                                        <li>Comprehensive SARIF, SPDX, and CycloneDX support</li>
                                        <li>Comprehensive integrations across the security ecosystem</li>
                                        <li>24/7 AI-powered monitoring and analysis</li>
                                    </ul>
                                </div>

                                <div class="platform-ideal mb-4">
                                    <h4 class="mb-3">Ideal For</h4>
                                    <ul class="ideal-list">
                                        <li>Organizations prioritizing AI-driven security</li>
                                        <li>Teams seeking to substantially reduce manual triage</li>
                                        <li>Enterprises with complex, multi-cloud environments</li>
                                        <li>Companies focused on developer-friendly security</li>
                                    </ul>
                                </div>

                                <div class="platform-considerations">
                                    <h4 class="mb-3">Considerations</h4>
                                    <ul class="considerations-list">
                                        <li>May have advanced features that smaller teams don't need</li>
                                        <li>Not FedRAMP certified (has SOC 2 Type II)</li>
                                    </ul>
                                </div>
                            </VCardText>
                        </VCard>
                    </VCol>

                    <VCol cols="12" lg="4" class="mb-8">
                        <VCard class="platform-detail-card h-100" elevation="4" :class="{ 'animate-in': detailsVisible }" style="animation-delay: 0.1s">
                            <VCardText class="pa-6">
                                <div class="platform-header mb-4">
                                    <h3 class="platform-name plextrac mb-2">PlexTrac</h3>
                                    <VChip color="secondary" class="mb-3">Best for Security Service Providers</VChip>
                                </div>
                                
                                <div class="platform-strengths mb-4">
                                    <h4 class="mb-3">Key Strengths</h4>
                                    <ul class="strengths-list">
                                        <li>Premier penetration testing reporting platform</li>
                                        <li>Comprehensive CTEM lifecycle management</li>
                                        <li>Enhanced Workflow Automation Engine</li>
                                        <li>Excellent collaboration features for teams</li>
                                        <li>ISO 27001 and SOC 2 Type II certified</li>
                                        <li>Strong MSP and service provider features</li>
                                    </ul>
                                </div>

                                <div class="platform-ideal mb-4">
                                    <h4 class="mb-3">Ideal For</h4>
                                    <ul class="ideal-list">
                                        <li>Penetration testing teams and consultancies</li>
                                        <li>Managed security service providers (MSPs)</li>
                                        <li>Organizations with heavy pentest focus</li>
                                        <li>Teams needing strong report generation</li>
                                    </ul>
                                </div>

                                <div class="platform-considerations">
                                    <h4 class="mb-3">Considerations</h4>
                                    <ul class="considerations-list">
                                        <li>Less emphasis on AI compared to competitors</li>
                                        <li>Fewer integrations (50+, against 100+ for Nucleus and {{ INTEGRATION_TOOL_COUNT }} for Vulnesis)</li>
                                        <li>Not FedRAMP certified</li>
                                    </ul>
                                </div>
                            </VCardText>
                        </VCard>
                    </VCol>

                    <VCol cols="12" lg="4" class="mb-8">
                        <VCard class="platform-detail-card h-100" elevation="4" :class="{ 'animate-in': detailsVisible }" style="animation-delay: 0.2s">
                            <VCardText class="pa-6">
                                <div class="platform-header mb-4">
                                    <h3 class="platform-name nucleus mb-2">Nucleus Security</h3>
                                    <VChip color="success" class="mb-3">Best for Government & Regulated Industries</VChip>
                                </div>
                                
                                <div class="platform-strengths mb-4">
                                    <h4 class="mb-3">Key Strengths</h4>
                                    <ul class="strengths-list">
                                        <li>Only FedRAMP Moderate Authorized VM platform</li>
                                        <li>100+ integrations for comprehensive coverage</li>
                                        <li>Vulnerability Intelligence Platform with 16 feeds</li>
                                        <li>Processes billions of findings daily</li>
                                        <li>Proven 60% risk reduction in 3 months</li>
                                        <li>Trusted by government and Fortune 500</li>
                                    </ul>
                                </div>

                                <div class="platform-ideal mb-4">
                                    <h4 class="mb-3">Ideal For</h4>
                                    <ul class="ideal-list">
                                        <li>Federal agencies and contractors</li>
                                        <li>Highly regulated industries (finance, healthcare)</li>
                                        <li>Large enterprises with compliance focus</li>
                                        <li>Organizations needing FedRAMP compliance</li>
                                    </ul>
                                </div>

                                <div class="platform-considerations">
                                    <h4 class="mb-3">Considerations</h4>
                                    <ul class="considerations-list">
                                        <li>Limited AI/ML capabilities vs competitors</li>
                                        <li>More complex setup and configuration</li>
                                        <li>Enterprise pricing may be higher</li>
                                    </ul>
                                </div>
                            </VCardText>
                        </VCard>
                    </VCol>
                </VRow>
            </VContainer>
        </section>

        <section class="recommendation-section py-16 bg-primary">
            <VContainer>
                <VRow align="center" justify="center">
                    <VCol cols="12" lg="10" class="text-center">
                        <h2 class="recommendation-title text-white mb-6">Our Recommendation</h2>
                        <VCard elevation="12" class="recommendation-card">
                            <VCardText class="pa-8">
                                <h3 class="mb-4">Choose Based on Your Primary Needs</h3>
                                
                                <VRow class="mt-6">
                                    <VCol cols="12" md="4">
                                        <div class="recommendation-item">
                                            <VIcon color="primary" size="48" class="mb-3">mdi-brain</VIcon>
                                            <h4 class="mb-2">Choose Vulnesis If:</h4>
                                            <p>You want specialized AI capabilities built from real-world experience, maximum automation, and proven vulnerability prioritization.</p>
                                        </div>
                                    </VCol>
                                    <VCol cols="12" md="4">
                                        <div class="recommendation-item">
                                            <VIcon color="secondary" size="48" class="mb-3">mdi-shield-search</VIcon>
                                            <h4 class="mb-2">Choose PlexTrac If:</h4>
                                            <p>You're a security service provider or pentest team needing comprehensive reporting and collaboration features.</p>
                                        </div>
                                    </VCol>
                                    <VCol cols="12" md="4">
                                        <div class="recommendation-item">
                                            <VIcon color="success" size="48" class="mb-3">mdi-bank</VIcon>
                                            <h4 class="mb-2">Choose Nucleus If:</h4>
                                            <p>You require FedRAMP compliance, work in government/regulated industries, or need the broadest integration coverage.</p>
                                        </div>
                                    </VCol>
                                </VRow>

                                <VDivider class="my-6" />

                                <p class="final-note text-medium-emphasis">
                                    All three platforms are excellent choices with strong track records. Your decision should align 
                                    with your organization's specific requirements, budget, and strategic priorities. Consider requesting 
                                    demos from each vendor to see which best fits your workflow.
                                </p>
                            </VCardText>
                        </VCard>
                    </VCol>
                </VRow>
            </VContainer>
        </section>

        <section class="cta-section py-16">
            <VContainer>
                <VRow align="center" justify="center">
                    <VCol cols="12" lg="8" class="text-center">
                        <h2 class="cta-title mb-4">Ready to Experience AI-Powered Vulnerability Management?</h2>
                        <p class="cta-description mb-8">
                            See why leading enterprises choose Vulnesis for next-generation security
                        </p>
                        <div class="cta-actions">
                            <VBtn
                                color="primary"
                                size="x-large"
                                to="/resolve/register"
                                class="me-4"
                            >
                                Start Free Trial
                            </VBtn>
                            <VBtn
                                variant="outlined"
                                size="x-large"
                                to="/#demo"
                            >
                                Request a demo
                            </VBtn>
                        </div>
                    </VCol>
                </VRow>
            </VContainer>
        </section>
    </SeoPageLayout>
</template>

<style lang="scss" scoped>
@use "@styles/marketing" as mk;

.hero-section {
    background: linear-gradient(135deg, 
        color-mix(in srgb, var(--vx-mint-strong) 5%, transparent) 0%,
        var(--vx-white) 50%,
        mk.mint(5%) 100%);
    padding: 6rem 0 4rem 0;
    
    .hero-title {
        font-size: clamp(2rem, 5vw, 3.5rem);
        font-weight: 800;
        line-height: 1.2;
        margin-bottom: 1rem;
        
        .platform-name {
            &.vulnetix { color: mk.$mint-on-light; }
            &.plextrac { color: var(--vx-mint); }
            &.nucleus { color: var(--vx-mint-light); }
        }
        
        .vs-text {
            font-size: 0.7em;
            color: mk.ink(50%);
            margin: 0 1rem;
        }
    }
    
    .hero-subtitle {
        font-size: 1.5rem;
        font-weight: 600;
        color: mk.ink(80%);
        margin-bottom: 1rem;
    }
    
    .hero-description {
        font-size: 1.125rem;
        color: var(--vx-fg-muted);
        max-width: 800px;
        margin: 0 auto;
    }
    
    .quick-scores {
        .score-card {
            border-radius: 1rem;
            transition: all 0.3s ease;
            
            &:hover {
                transform: translateY(-4px);
            }
            
            &.vulnetix-card { border-top: 4px solid mk.$mint-on-light; }
            &.plextrac-card { border-top: 4px solid var(--vx-mint); }
            &.nucleus-card { border-top: 4px solid var(--vx-mint-light); }
            
            .platform-title {
                font-size: 1.25rem;
                font-weight: 700;
            }
            
            .score-display {
                .score-value {
                    font-size: 3rem;
                    font-weight: 800;
                    line-height: 1;
                }
                
                .score-label {
                    font-size: 1.5rem;
                    color: mk.ink(50%);
                }
            }
        }
    }
}

.scoring-section {
    .scoring-calculator {
        border-radius: 1rem;
        
        .weight-control {
            .control-header {
                display: flex;
                justify-content: space-between;
                align-items: center;
                
                .control-title {
                    font-size: 1.125rem;
                    font-weight: 600;
                }
            }
            
            .control-description {
                color: var(--vx-fg-muted);
                font-size: 0.875rem;
            }
            
            .scoring-details {
                font-size: 0.875rem;
                
                .platform-score {
                    padding: 0.5rem;
                    background: color-mix(in srgb, var(--vx-cream) 50%, transparent);
                    border-radius: 0.5rem;
                }
            }
        }
    }
    
    .score-result {
        .platform-name {
            font-size: 1.25rem;
            font-weight: 700;
            
            &.vulnetix { color: mk.$mint-on-light; }
            &.plextrac { color: var(--vx-mint); }
            &.nucleus { color: var(--vx-mint-light); }
        }
        
        .score-text {
            font-size: 2rem;
            font-weight: 800;
        }
    }
}

.comparison-section {
    .feature-category {
        .category-title {
            font-size: 1.5rem;
            font-weight: 700;
            color: mk.$mint-on-light;
        }
        
        .feature-col {
            width: 30%;
            font-weight: 600;
        }
        
        .platform-col {
            width: 23.33%;
            text-align: center;
            
            &.vulnetix-col { background: color-mix(in srgb, var(--vx-mint-strong) 5%, transparent); }
            &.plextrac-col { background: mk.mint(5%); }
            &.nucleus-col { background: color-mix(in srgb, var(--vx-mint-light) 5%, transparent); }
        }
        
        .feature-name {
            font-weight: 500;
        }
        
        .feature-status {
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 0.5rem;
            
            .feature-detail {
                font-size: 0.875rem;
                color: var(--vx-fg-muted);
            }
        }
    }
}

.details-section {
    .platform-detail-card {
        border-radius: 1rem;
        height: 100%;
        transition: all 0.3s ease;
        
        &:hover {
            transform: translateY(-4px);
            box-shadow: 0 12px 40px rgba(0, 0, 0, 0.1);
        }
        
        .platform-name {
            font-size: 1.5rem;
            font-weight: 700;
            
            &.vulnetix { color: mk.$mint-on-light; }
            &.plextrac { color: var(--vx-mint); }
            &.nucleus { color: var(--vx-mint-light); }
        }
        
        ul {
            padding-left: 1.5rem;
            
            li {
                margin-bottom: 0.5rem;
                color: mk.ink(80%);
            }
        }
        
        h4 {
            font-size: 1rem;
            font-weight: 600;
            color: mk.ink(90%);
        }
    }
}

.recommendation-section {
    .recommendation-title {
        font-size: 2.5rem;
        font-weight: 700;
    }
    
    .recommendation-card {
        border-radius: 1rem;
        
        .recommendation-item {
            text-align: center;
            
            h4 {
                font-size: 1.125rem;
                font-weight: 600;
            }
            
            p {
                color: var(--vx-fg-muted);
            }
        }
    }
    
    .final-note {
        font-style: italic;
        max-width: 800px;
        margin: 0 auto;
    }
}

// Animations
.animate-in {
    animation: fadeInUp 0.6s ease-out forwards;
}

@keyframes fadeInUp {
    from {
        opacity: 0;
        transform: translateY(20px);
    }
    to {
        opacity: 1;
        transform: translateY(0);
    }
}

@include mk.vuetify-primary;
</style>
