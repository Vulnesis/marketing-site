<script setup lang="ts">
import SeoPageLayout from '@/components/SeoPageLayout.vue'
import StixFeedEndpointsSection from '@/components/stix-integrations/StixFeedEndpointsSection.vue'
import { STIX_FEED_BASE, stixToolCategories, stixTools } from '@/components/stix-integrations/stix-tools'

const byCategory = stixToolCategories.map(category => ({
    category,
    tools: stixTools.filter(t => t.category === category),
}))
</script>

<template>
    <SeoPageLayout
        title="STIX Feed Integrations: SOC Guides for the Free Vulnesis Malscan Threat Feeds"
        description="Step-by-step guides for pulling the free Vulnesis malware STIX 2.1 threat feeds (per-ecosystem malicious DNS and URL indicators, refreshed every 15 minutes) into OpenCTI, MISP, Microsoft Sentinel, Splunk, Elastic Security, QRadar, Cortex XSOAR, Tines, Suricata, pfSense/OPNsense, AWS GuardDuty and AWS WAF."
        keywords="STIX 2.1 feed, free threat intelligence feed, malicious domain feed, C2 URL feed, supply chain IOC, OpenCTI, MISP, Microsoft Sentinel, Splunk, Elastic Security, QRadar, Cortex XSOAR, Tines, Suricata, pfSense, OPNsense, AWS GuardDuty, AWS WAF, Vulnesis Malscan"
    >
        <!-- Hero -->
        <section class="stix-hub-hero">
            <VContainer>
                <div class="stix-hub-hero__breadcrumb">
                    <RouterLink to="/integrations" class="stix-hub-hero__breadcrumb-link">Integrations</RouterLink>
                    <span class="stix-hub-hero__breadcrumb-sep">/</span>
                    <span class="stix-hub-hero__breadcrumb-current">STIX Feeds</span>
                </div>
                <span class="stix-hub-hero__chip">Free · STIX 2.1 · refreshed every 15 minutes · AGPL-3.0</span>
                <h1 class="stix-hub-hero__headline">
                    <span class="stix-hub-hero__headline-white">Put the Malscan threat feeds</span>
                    <br>
                    <span class="stix-hub-hero__headline-cyan">into the tools your SOC runs</span>
                </h1>
                <p class="stix-hub-hero__sub">
                    Vulnesis publishes the indicators behind its Malscan engine as free STIX 2.1 bundles:
                    per-ecosystem malicious DNS and URL feeds at <code>{{ STIX_FEED_BASE }}/</code>.
                    These guides wire them into your CTI platform, SIEM, SOAR, network edge and cloud controls,
                    checksum verification included.
                </p>
            </VContainer>
        </section>

        <!-- Tool directory -->
        <section class="stix-hub-tools">
            <VContainer>
                <div v-for="group in byCategory" :key="group.category" class="stix-hub-tools__group">
                    <h2 class="stix-hub-tools__category">{{ group.category }}</h2>
                    <div class="stix-hub-tools__grid">
                        <RouterLink
                            v-for="t in group.tools"
                            :key="t.slug"
                            :to="`/integrations/stix/${t.slug}`"
                            class="stix-hub-tools__card"
                        >
                            <div class="stix-hub-tools__card-top">
                                <VIcon :icon="t.icon" size="24" class="stix-hub-tools__card-icon" />
                                <h3 class="stix-hub-tools__card-name">{{ t.name }}</h3>
                            </div>
                            <p class="stix-hub-tools__card-tagline">{{ t.tagline }}</p>
                            <span class="stix-hub-tools__card-link">Integration guide →</span>
                        </RouterLink>
                    </div>
                </div>
            </VContainer>
        </section>

        <StixFeedEndpointsSection />

        <!-- Footer CTA -->
        <section class="stix-hub-cta">
            <VContainer class="stix-hub-cta__inner">
                <h2 class="stix-hub-cta__heading">Where the indicators come from</h2>
                <p class="stix-hub-cta__sub">
                    Every feed entry traces to a supply-chain malware campaign Vulnesis tracks. The Malscan engine
                    matches the same indicators against installed dependencies; the Package Firewall blocks the
                    packages that carry them.
                </p>
                <div class="stix-hub-cta__actions">
                    <RouterLink to="/articles/announcing-malscan" class="stix-hub-cta__btn stix-hub-cta__btn--primary">
                        Read the Malscan announcement
                    </RouterLink>
                    <RouterLink to="/articles/malware-intelligence" class="stix-hub-cta__btn stix-hub-cta__btn--secondary">
                        Browse the campaigns
                    </RouterLink>
                </div>
            </VContainer>
        </section>
    </SeoPageLayout>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;

// ── Hero ──────────────────────────────────────────────
.stix-hub-hero {
    background:
        radial-gradient(ellipse 80% 60% at 20% 80%, mk.mint(6%) 0%, transparent 60%),
        radial-gradient(ellipse 60% 50% at 80% 30%, mk.mint(4%) 0%, transparent 50%),
        var(--vx-ink-2);
    padding: 48px 0 72px;
}

.stix-hub-hero__breadcrumb {
    display: flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 32px;
    font-size: 0.82rem;
}

.stix-hub-hero__breadcrumb-link {
    color: rgba(255, 255, 255, 0.5);
    text-decoration: none;

    &:hover { color: var(--vx-mint); }
}

.stix-hub-hero__breadcrumb-sep { color: rgba(255, 255, 255, 0.25); }
.stix-hub-hero__breadcrumb-current { color: rgba(255, 255, 255, 0.8); }

.stix-hub-hero__chip {
    font-family: mk.$mono;
    display: inline-block;
    font-size: 0.7rem;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.12em;
    color: var(--vx-mint);
    border: 1px solid mk.mint(30%);
    border-radius: 100px;
    padding: 4px 12px;
    margin-bottom: 18px;
}

.stix-hub-hero__headline {
    font-family: mk.$display;
    font-size: clamp(2rem, 4.5vw, 3.2rem);
    font-weight: 400;
    line-height: 1.12;
    margin: 0 0 18px;
}

.stix-hub-hero__headline-white { color: var(--vx-white); }
.stix-hub-hero__headline-cyan { color: var(--vx-mint); }

.stix-hub-hero__sub {
    font-size: 1.02rem;
    color: rgba(255, 255, 255, 0.65);
    line-height: 1.7;
    max-width: 68ch;
    margin: 0;

    code {
        font-family: mk.$mono;
        font-size: 0.9rem;
        color: var(--vx-mint);
        background: mk.mint(8%);
        padding: 1px 6px;
        border-radius: 4px;
    }
}

// ── Tool directory ────────────────────────────────────
.stix-hub-tools {
    padding: 56px 0 24px;
}

.stix-hub-tools__group {
    margin-bottom: 40px;
}

.stix-hub-tools__category {
    font-size: 0.75rem;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.14em;
    color: mk.$mint-on-light;
    margin: 0 0 16px;
    padding-bottom: 8px;
    border-bottom: 1px solid mk.ink(10%);
}

.stix-hub-tools__grid {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 1.1rem;

    @media (max-width: 1080px) { grid-template-columns: repeat(2, 1fr); }
    @media (max-width: 680px) { grid-template-columns: 1fr; }
}

.stix-hub-tools__card {
    display: flex;
    flex-direction: column;
    background: var(--vx-white);
    border: 1px solid mk.ink(10%);
    border-radius: 14px;
    padding: 22px;
    text-decoration: none;
    transition: border-color 0.2s, transform 0.2s, box-shadow 0.2s;

    &:hover {
        border-color: color-mix(in srgb, mk.$mint-on-light 50%, transparent);
        transform: translateY(-3px);
        box-shadow: 0 10px 28px mk.ink(8%);

        .stix-hub-tools__card-link { color: mk.$mint-on-light; }
    }
}

.stix-hub-tools__card-top {
    display: flex;
    align-items: center;
    gap: 12px;
    margin-bottom: 10px;
}

.stix-hub-tools__card-icon { color: mk.$mint-on-light; }

.stix-hub-tools__card-name {
    font-size: 1.05rem;
    font-weight: 700;
    color: var(--vx-ink);
    margin: 0;
}

.stix-hub-tools__card-tagline {
    font-size: 0.9rem;
    line-height: 1.55;
    color: mk.ink(65%);
    margin: 0 0 14px;
    flex: 1;
}

.stix-hub-tools__card-link {
    font-size: 0.85rem;
    font-weight: 600;
    color: mk.ink(50%);
    transition: color 0.2s;
}

// ── Footer CTA ────────────────────────────────────────
.stix-hub-cta {
    background: linear-gradient(180deg, var(--vx-ink-2) 0%, var(--vx-ink) 100%);
    padding: 64px 0;
}

.stix-hub-cta__inner {
    max-width: 760px;
    text-align: center;
}

.stix-hub-cta__heading {
    font-family: mk.$display;
    font-size: clamp(1.7rem, 3.5vw, 2.3rem);
    font-weight: 400;
    color: var(--vx-cream);
    margin: 0 0 14px;
}

.stix-hub-cta__sub {
    font-size: 1rem;
    line-height: 1.7;
    color: rgba(255, 255, 255, 0.7);
    margin: 0 0 26px;
}

.stix-hub-cta__actions {
    display: flex;
    justify-content: center;
    gap: 16px;
    flex-wrap: wrap;
}

.stix-hub-cta__btn {
    display: inline-flex;
    align-items: center;
    padding: 11px 24px;
    border-radius: 10px;
    font-size: 0.9rem;
    font-weight: 600;
    text-decoration: none;
    transition: opacity 0.2s ease, transform 0.2s ease;

    &:hover {
        opacity: 0.9;
        transform: translateY(-1px);
    }

    &--primary {
        background: var(--vx-mint);
        color: var(--vx-ink);
    }

    &--secondary {
        background: rgba(255, 255, 255, 0.08);
        color: var(--vx-white);
        border: 1px solid rgba(255, 255, 255, 0.15);

        &:hover { background: rgba(255, 255, 255, 0.12); }
    }
}
</style>
