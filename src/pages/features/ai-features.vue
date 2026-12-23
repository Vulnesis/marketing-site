<script setup lang="ts">
// The AI hub (/features/ai, also served at /ai-features). Each section follows
// one feature from a free first try to what each plan adds, with a diagram in
// place of an explanation. Words and plan facts: src/shared/ai-features-copy.ts.
// Page metadata: site/data/head.json.
import AiFeaturesAgentsSection from '@/components/ai-features/AiFeaturesAgentsSection.vue'
import AiFeaturesBelaiSection from '@/components/ai-features/AiFeaturesBelaiSection.vue'
import AiFeaturesClose from '@/components/ai-features/AiFeaturesClose.vue'
import AiFeaturesFactorySection from '@/components/ai-features/AiFeaturesFactorySection.vue'
import AiFeaturesFirewallSection from '@/components/ai-features/AiFeaturesFirewallSection.vue'
import AiFeaturesHero from '@/components/ai-features/AiFeaturesHero.vue'
import AiFeaturesInventorySection from '@/components/ai-features/AiFeaturesInventorySection.vue'
import AiFeaturesPlansSection from '@/components/ai-features/AiFeaturesPlansSection.vue'
import SeoPageLayout from '@/components/SeoPageLayout.vue'
import { AI_PAGE } from '@shared/ai-features-copy'
import { useGA4 } from '@shared/ga4-client'
import { onMounted, onUnmounted } from 'vue'

const LD_ID = 'ai-features-ld'

const ga4 = useGA4()

onMounted(() => {
    ga4.trackPageView('/features/ai')

    document.getElementById(LD_ID)?.remove()

    const script = document.createElement('script')

    script.id = LD_ID
    script.type = 'application/ld+json'
    script.textContent = JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'WebPage',
        '@id': 'https://www.vulnes.is/features/ai#webpage',
        name: 'AI features',
        url: 'https://www.vulnes.is/features/ai',
        description: AI_PAGE.ldDescription,
        isPartOf: { '@type': 'WebSite', name: 'Vulnesis', url: 'https://www.vulnes.is' },
    })
    document.head.appendChild(script)
})

onUnmounted(() => {
    document.getElementById(LD_ID)?.remove()
})
</script>

<template>
    <SeoPageLayout
        :title="AI_PAGE.title"
        :description="AI_PAGE.description"
        :keywords="AI_PAGE.keywords"
    >
        <div class="aif">
            <AiFeaturesHero />
            <AiFeaturesAgentsSection />
            <AiFeaturesBelaiSection />
            <AiFeaturesFirewallSection />
            <AiFeaturesFactorySection />
            <AiFeaturesInventorySection />
            <AiFeaturesPlansSection />
            <AiFeaturesClose />
        </div>
    </SeoPageLayout>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;

.aif {
    @include mk.root;

    // An anchor stops below the sticky header. A band's own padding covers most of it.
    :deep([id]) { scroll-margin-top: 132px; }
    :deep(section[id]) { scroll-margin-top: 32px; }
}
</style>
