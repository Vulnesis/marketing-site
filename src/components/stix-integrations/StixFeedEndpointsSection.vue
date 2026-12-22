<script setup lang="ts">
import MalscanStixDownloads from '@/components/MalscanStixDownloads.vue'
import { STIX_FEED_BASE } from './stix-tools'

const facts = [
    { icon: 'mdi-dns-outline',            title: 'Two feeds per ecosystem', body: 'dns.stix.json carries malicious domains and IPs; urls.stix.json carries C2 and exfiltration endpoints. Ecosystems: generic, npm, pypi, go, cargo, rubygems, maven, packagist, nuget. Generic aggregates for one-pull consumers.' },
    { icon: 'mdi-refresh',                title: 'Refreshed every 15 minutes', body: 'Campaign indicators land in the feeds as Vulnesis tracks them. Poll on the same cadence, or diff the manifest checksums and fetch only what changed.' },
    { icon: 'mdi-file-check-outline',     title: 'Checksummed and licensed to share', body: 'Every bundle ships a sibling .sha256, index.json manifests the whole set, and the AGPL-3.0 licence keeps the indicators free to use and redistribute.' },
    { icon: 'mdi-earth',                  title: 'Discoverable over DNS', body: 'A TXT record per ecosystem carries the live feed locator (dig +short TXT _dns.npm-malscan.vulnes.is) so tooling can find feeds without hardcoded URLs.' },
]
</script>

<template>
    <section class="stix-feeds">
        <VContainer>
            <p class="stix-feeds__eyebrow">The feeds</p>
            <h2 class="stix-feeds__heading">What you're consuming</h2>
            <p class="stix-feeds__intro">
                Free STIX 2.1 bundles at <code>{{ STIX_FEED_BASE }}/</code>, the same indicators the Vulnesis
                Malscan engine matches against installed dependencies, published for every control you operate.
            </p>

            <div class="stix-feeds__facts">
                <div v-for="f in facts" :key="f.title" class="stix-feeds__fact">
                    <VIcon :icon="f.icon" size="22" class="stix-feeds__fact-icon" />
                    <div>
                        <h3 class="stix-feeds__fact-title">{{ f.title }}</h3>
                        <p class="stix-feeds__fact-body">{{ f.body }}</p>
                    </div>
                </div>
            </div>

            <MalscanStixDownloads variant="marketing" :show-how-to="false" />
        </VContainer>
    </section>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;

.stix-feeds {
    padding: 64px 0;
}

.stix-feeds__eyebrow {
    font-family: mk.$mono;
    font-size: 0.7rem;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.14em;
    color: mk.$mint-on-light;
    margin: 0 0 12px;
}

.stix-feeds__heading {
    font-family: mk.$display;
    font-size: clamp(1.7rem, 3.5vw, 2.3rem);
    font-weight: 400;
    color: var(--vx-ink);
    margin: 0 0 16px;
}

.stix-feeds__intro {
    font-size: 1rem;
    line-height: 1.7;
    color: mk.ink(70%);
    max-width: 70ch;
    margin: 0 0 32px;

    code {
        font-family: mk.$mono;
        font-size: 0.88rem;
        background: color-mix(in srgb, mk.$mint-on-light 10%, transparent);
        color: mk.$mint-on-light;
        padding: 1px 6px;
        border-radius: 4px;
    }
}

.stix-feeds__facts {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 1.25rem;
    margin-bottom: 36px;

    @media (max-width: 860px) { grid-template-columns: 1fr; }
}

.stix-feeds__fact {
    display: flex;
    gap: 14px;
    align-items: flex-start;
    background: var(--vx-white);
    border: 1px solid mk.ink(10%);
    border-radius: 12px;
    padding: 20px 22px;
}

.stix-feeds__fact-icon {
    color: mk.$mint-on-light;
    flex-shrink: 0;
    margin-top: 2px;
}

.stix-feeds__fact-title {
    font-size: 1rem;
    font-weight: 700;
    color: var(--vx-ink);
    margin: 0 0 6px;
}

.stix-feeds__fact-body {
    font-size: 0.9rem;
    line-height: 1.6;
    color: mk.ink(65%);
    margin: 0;
}
</style>
