<script setup lang="ts">
import NavigationHeader from '@/components/NavigationHeader.vue'
import PackageFirewallSpotlight from '@/components/PackageFirewallSpotlight.vue'
import SiteFooter from '@/components/SiteFooter.vue'
import VdbConsoleHero from '@/components/vdb-console/VdbConsoleHero.vue'
import VdbCtaSection from '@/components/vdb-console/VdbCtaSection.vue'
import VdbEnrichmentSection from '@/components/vdb-console/VdbEnrichmentSection.vue'
import VdbFeaturesSection from '@/components/vdb-console/VdbFeaturesSection.vue'
import VdbIntelligenceSection from '@/components/vdb-console/VdbIntelligenceSection.vue'
import VdbKevSection from '@/components/vdb-console/VdbKevSection.vue'
import VdbSourcesSection from '@/components/vdb-console/VdbSourcesSection.vue'
import VdbStatsSection from '@/components/vdb-console/VdbStatsSection.vue'
import VdbTrustSection from '@/components/vdb-console/VdbTrustSection.vue'
import { useGA4 } from '@shared/ga4-client'
import { onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'

const ga4 = useGA4()
const route = useRoute()
const router = useRouter()

onMounted(() => {
    if (route.hash === '#pricing' || route.query.plan) {
        // A full load, as every way to a page with a contact form (site/app/router.ts), without an entry for Back.
        window.location.replace(router.resolve({ path: '/pricing', query: route.query, hash: route.hash }).href)

        return
    }
    ga4.trackPageView(window.location.pathname)
})
</script>

<template>
    <div class="vdb-page">
        <NavigationHeader />

        <VdbConsoleHero />

        <VdbFeaturesSection />

        <VdbStatsSection />

        <VdbEnrichmentSection />

        <VdbSourcesSection />

        <VdbIntelligenceSection />

        <VdbKevSection />

        <VdbTrustSection />

        <PackageFirewallSpotlight context="vdb" />

        <VdbCtaSection />

        <SiteFooter />
    </div>
</template>

<style lang="scss" scoped>
.vdb-page {
    min-height: 100vh;
    display: flex;
    flex-direction: column;
}
</style>
