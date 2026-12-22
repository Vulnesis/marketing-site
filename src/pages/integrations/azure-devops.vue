<script setup lang="ts">
import AzureAdvancedSection from '@/components/ci-cd-tutorials/azure/AzureAdvancedSection.vue'
import AzurePipelineSection from '@/components/ci-cd-tutorials/azure/AzurePipelineSection.vue'
import { getPlatformByRouteSlug } from '@/components/ci-cd-tutorials/platforms'
import TutorialAuthSection from '@/components/ci-cd-tutorials/TutorialAuthSection.vue'
import TutorialCtaSection from '@/components/ci-cd-tutorials/TutorialCtaSection.vue'
import TutorialHero from '@/components/ci-cd-tutorials/TutorialHero.vue'
import TutorialInstallSection from '@/components/ci-cd-tutorials/TutorialInstallSection.vue'
import TutorialRelatedPlatforms from '@/components/ci-cd-tutorials/TutorialRelatedPlatforms.vue'
import TutorialScanSection from '@/components/ci-cd-tutorials/TutorialScanSection.vue'
import TutorialTroubleshoot from '@/components/ci-cd-tutorials/TutorialTroubleshoot.vue'
import TutorialUploadSection from '@/components/ci-cd-tutorials/TutorialUploadSection.vue'
import SeoPageLayout from '@/components/SeoPageLayout.vue'

const platform = getPlatformByRouteSlug('azure-devops')!
</script>

<template>
    <SeoPageLayout
        :title="`${platform.name} integration guide for the Vulnesis CLI`"
        :description="platform.description"
        :keywords="platform.keywords"
    >
        <TutorialHero :platform="platform" />
        <TutorialInstallSection />
        <TutorialAuthSection />
        <AzurePipelineSection />
        <TutorialUploadSection />
        <TutorialScanSection />
        <AzureAdvancedSection />
        <TutorialTroubleshoot />
        <TutorialRelatedPlatforms :current-slug="platform.routeSlug" />
        <TutorialCtaSection />
    </SeoPageLayout>
</template>
