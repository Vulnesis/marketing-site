<script setup lang="ts">
import TutorialCodeBlock from './TutorialCodeBlock.vue'

const networkDebug = `# Test connectivity to the Vulnesis VDB API
curl -I https://api-vdb.vulnes.is/health

# Check DNS resolution
nslookup api-vdb.vulnes.is

# Enable debug logging
vulnesis --verbose scan
vulnesis upload --file reports/results.sarif`

const proxyConfig = `# Corporate proxy configuration
export HTTP_PROXY="http://proxy.company.com:8080"
export HTTPS_PROXY="http://proxy.company.com:8080"
export NO_PROXY="localhost,127.0.0.1,.company.com"

vulnesis upload --file reports/results.sarif`

const issues = [
    {
        title: 'Authentication failed',
        solution: 'Verify your org-id and API key are correct. Run vulnesis auth verify to check credential status.',
    },
    {
        title: 'File format not recognized',
        solution: 'Use the --format flag to explicitly specify the format: sarif, cyclonedx, spdx, openvex, or csaf_vex.',
    },
    {
        title: 'No manifest files found',
        solution: 'Check that vulnesis scan is running from the project root. Use --path to specify the directory and --depth to increase recursion.',
    },
    {
        title: 'Upload timeout',
        solution: 'Check network connectivity to api-vdb.vulnes.is. If behind a proxy, configure HTTP_PROXY and HTTPS_PROXY environment variables.',
    },
]
</script>

<template>
    <section
        id="troubleshooting"
        class="tut-trouble mk-section"
        data-band="cream"
    >
        <div class="mk-wrap">
            <div class="tut-trouble__header">
                <p class="tut-trouble__label mk-ey">Troubleshooting</p>
                <h2 class="tut-trouble__heading mk-h2">Common issues</h2>
            </div>

            <div class="tut-trouble__content">
                <div class="tut-trouble__issues">
                    <div
                        v-for="issue in issues"
                        :key="issue.title"
                        class="tut-trouble__issue"
                    >
                        <h3 class="tut-trouble__issue-title">{{ issue.title }}</h3>
                        <p class="tut-trouble__issue-solution">{{ issue.solution }}</p>
                    </div>
                </div>

                <h3 class="tut-trouble__section-title">Debug network connectivity</h3>
                <TutorialCodeBlock :code="networkDebug" language="bash" />

                <h3 class="tut-trouble__section-title">Corporate proxy setup</h3>
                <TutorialCodeBlock :code="proxyConfig" language="bash" />
            </div>
        </div>
    </section>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;

@include mk.section;
@include mk.wrap;
@include mk.type;

.tut-trouble__header {
    margin: 0 0 40px;
}

.tut-trouble__issues {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
    gap: 20px;
    margin-bottom: 40px;
}

.tut-trouble__issue {
    background: var(--vx-white);
    border: 1px solid mk.$hair-soft;
    border-radius: 14px;
    padding: 22px;
}

.tut-trouble__issue-title {
    font-size: 16px;
    font-weight: 600;
    color: var(--vx-ink);
    margin: 0 0 8px;
}

.tut-trouble__issue-solution {
    font-size: 14px;
    color: var(--vx-fg-muted);
    line-height: 1.55;
    margin: 0;
}

.tut-trouble__section-title {
    font-size: 16px;
    font-weight: 600;
    color: var(--vx-ink);
    margin: 0 0 12px;
}
</style>
