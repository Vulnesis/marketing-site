<script setup lang="ts">
import type { StixToolMeta } from './stix-tools'
import { STIX_VERIFY_SNIPPET } from './stix-tools'

interface Props {
    tool: StixToolMeta
}

defineProps<Props>()
</script>

<template>
    <section id="setup" class="stix-config">
        <VContainer>
            <p class="stix-config__eyebrow">Set it up</p>
            <h2 class="stix-config__heading">Wire the feeds into {{ tool.name }}</h2>
            <p class="stix-config__note">{{ tool.feedFormatNote }}</p>

            <div class="stix-config__block">
                <div class="stix-config__block-bar">
                    <VIcon icon="mdi-code-braces" size="16" />
                    <span>{{ tool.configTitle }}</span>
                    <span class="stix-config__lang">{{ tool.configLanguage }}</span>
                </div>
                <pre class="stix-config__code"><code>{{ tool.configSnippet }}</code></pre>
            </div>

            <h3 class="stix-config__sub-heading">Verify before you ingest</h3>
            <p class="stix-config__sub-note">
                Every bundle ships a sibling <code>.sha256</code>. Make the checksum comparison part of the pull,
                a feed you can verify is a feed you can automate against.
            </p>
            <div class="stix-config__block">
                <div class="stix-config__block-bar">
                    <VIcon icon="mdi-check-decagram-outline" size="16" />
                    <span>Checksum verification</span>
                    <span class="stix-config__lang">bash</span>
                </div>
                <pre class="stix-config__code"><code>{{ STIX_VERIFY_SNIPPET }}</code></pre>
            </div>

            <p class="stix-config__licence">
                <VIcon icon="mdi-license" size="16" class="stix-config__licence-icon" />
                The feeds are licensed AGPL-3.0, free to use and redistribute. Keep the licence marking with the
                data if you republish derived lists.
            </p>
        </VContainer>
    </section>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;

.stix-config {
    padding: 64px 0;
    background: mk.ink(3%);
}

.stix-config__eyebrow {
    font-family: mk.$mono;
    font-size: 0.7rem;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.14em;
    color: mk.$mint-on-light;
    margin: 0 0 12px;
}

.stix-config__heading {
    font-family: mk.$display;
    font-size: clamp(1.7rem, 3.5vw, 2.3rem);
    font-weight: 400;
    color: var(--vx-ink);
    margin: 0 0 16px;
}

.stix-config__note {
    font-size: 1rem;
    line-height: 1.7;
    color: mk.ink(70%);
    max-width: 75ch;
    margin: 0 0 28px;
}

.stix-config__block {
    background: var(--vx-ink);
    border: 1px solid mk.mint(18%);
    border-radius: 12px;
    overflow: hidden;
    margin-bottom: 28px;
}

.stix-config__block-bar {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 10px 16px;
    background: rgba(0, 0, 0, 0.3);
    border-bottom: 1px solid mk.mint(12%);
    color: rgba(255, 255, 255, 0.6);
    font-size: 0.8rem;
    font-weight: 600;
}

.stix-config__lang {
    margin-left: auto;
    font-family: mk.$mono;
    font-size: 0.72rem;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    color: var(--vx-mint);
}

.stix-config__code {
    padding: 20px 24px;
    margin: 0;
    font-family: mk.$mono;
    font-size: 0.84rem;
    line-height: 1.65;
    color: rgba(255, 255, 255, 0.88);
    overflow-x: auto;
    white-space: pre;

    // The global `code { color: rgb(var(--v-code-color)) }` rule (dark ink in
    // light theme) would render the snippet dark-on-dark inside this terminal.
    code {
        color: inherit;
        background: transparent;
        padding: 0;
        border-radius: 0;
        font-size: inherit;
        font-weight: inherit;
    }
}

.stix-config__sub-heading {
    font-family: mk.$display;
    font-size: 1.4rem;
    font-weight: 400;
    color: var(--vx-ink);
    margin: 8px 0 10px;
}

.stix-config__sub-note {
    font-size: 0.95rem;
    line-height: 1.65;
    color: mk.ink(70%);
    max-width: 75ch;
    margin: 0 0 20px;

    code {
        font-family: mk.$mono;
        font-size: 0.84rem;
        background: color-mix(in srgb, mk.$mint-on-light 10%, transparent);
        color: mk.$mint-on-light;
        padding: 1px 6px;
        border-radius: 4px;
    }
}

.stix-config__licence {
    display: flex;
    align-items: flex-start;
    gap: 10px;
    font-size: 0.9rem;
    line-height: 1.6;
    color: mk.ink(65%);
    background: color-mix(in srgb, mk.$mint-on-light 6%, transparent);
    border-left: 3px solid mk.$mint-on-light;
    border-radius: 0 10px 10px 0;
    padding: 14px 18px;
    margin: 0;
    max-width: 75ch;
}

.stix-config__licence-icon {
    color: mk.$mint-on-light;
    flex-shrink: 0;
    margin-top: 2px;
}
</style>
