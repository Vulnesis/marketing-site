<script setup lang="ts">
import type { CiCdPlatformMeta } from '../platforms'
import TutorialCodeBlock from '../TutorialCodeBlock.vue'

const props = defineProps<{
    platform: CiCdPlatformMeta
}>()
</script>

<template>
    <section
        class="generic-pipeline mk-section"
        data-band="cream"
    >
        <div class="mk-wrap">
            <div class="generic-pipeline__header">
                <p class="generic-pipeline__label mk-ey">{{ props.platform.name }}</p>
                <h2 class="generic-pipeline__heading mk-h2">Pipeline configuration</h2>
                <p class="generic-pipeline__sub mk-lede">
                    Integrate Vulnesis into your {{ props.platform.name }} workflow. The pattern
                    is the same across all platforms: install the CLI, authenticate with your
                    org ID, run a scan, and upload the results.
                </p>
            </div>

            <div class="generic-pipeline__content">
                <h3 class="generic-pipeline__section-title">Basic pipeline</h3>
                <TutorialCodeBlock
                    :code="props.platform.basicPipelineSnippet"
                    :language="props.platform.configLanguage"
                    :filename="props.platform.configFileName"
                />

                <div class="generic-pipeline__steps">
                    <h3 class="generic-pipeline__section-title">How it works</h3>
                    <ol class="generic-pipeline__list">
                        <li>
                            <strong>Install the CLI</strong>: use <code>go install</code>,
                            the install script, or the official container image.
                        </li>
                        <li>
                            <strong>Authenticate</strong>: set the <code>VULNESIS_ORG_ID</code>
                            environment variable from your platform's secret store.
                        </li>
                        <li>
                            <strong>Scan</strong>: run <code>vulnesis scan</code> for native SCA
                            analysis of your project dependencies.
                        </li>
                        <li>
                            <strong>Upload</strong>: run <code>vulnesis upload --file &lt;path&gt;</code>
                            to send SARIF, CycloneDX, SPDX, OpenVEX, or CSAF VEX reports to Vulnesis.
                        </li>
                    </ol>
                </div>
            </div>
        </div>
    </section>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;

@include mk.section;
@include mk.wrap;
@include mk.type;

.generic-pipeline__header {
    margin: 0 0 40px;

    code {
        font-family: mk.$mono;
        font-size: 0.85em;
        color: var(--vx-ink);
        background: var(--vx-ink-05);
        padding: 2px 8px;
        border-radius: 6px;
    }
}

.generic-pipeline__section-title {
    font-size: 16px;
    font-weight: 600;
    color: var(--vx-ink);
    margin: 32px 0 12px;

    &:first-child { margin-top: 0; }
}

.generic-pipeline__steps {
    margin-top: 32px;
    padding: 22px;
    background: var(--vx-white);
    border: 1px solid mk.$hair-soft;
    border-radius: 14px;
}

.generic-pipeline__list {
    list-style: none;
    counter-reset: steps;
    padding: 0;
    margin: 0;

    li {
        counter-increment: steps;
        position: relative;
        max-width: 72ch;
        padding: 0 0 16px 44px;
        font-size: 15px;
        line-height: 1.6;
        color: var(--vx-fg-muted);

        &::before {
            content: counter(steps);
            position: absolute;
            left: 0;
            top: 0;
            display: flex;
            align-items: center;
            justify-content: center;
            width: 28px;
            height: 28px;
            border-radius: 999px;
            font-family: mk.$mono;
            font-size: 12px;
            color: var(--vx-cream);
            background: var(--vx-ink);
        }

        &:last-child { padding-bottom: 0; }

        strong { color: var(--vx-ink); }

        code {
            font-family: mk.$mono;
            font-size: 0.88em;
            color: var(--vx-ink);
            background: var(--vx-ink-05);
            padding: 2px 6px;
            border-radius: 6px;
        }
    }
}
</style>
