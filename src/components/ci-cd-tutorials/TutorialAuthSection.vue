<script setup lang="ts">
import TutorialCodeBlock from './TutorialCodeBlock.vue'

const apiKeyAuth = `# Set environment variables
export VULNETIX_API_KEY="your-api-key"
export VULNETIX_ORG_ID="your-org-uuid"

# Or use the auth command to store credentials
vulnesis auth login \\
  --org-id "your-org-uuid" \\
  --api-key "your-api-key" \\
  --store home`

const verifyAuth = `# Verify credentials are working
vulnesis auth verify

# Check credential status
vulnesis auth status`
</script>

<template>
    <section
        id="auth"
        class="tut-auth mk-section"
        data-band="cream"
    >
        <div class="mk-wrap">
            <div class="tut-auth__header">
                <p class="tut-auth__label mk-ey">Authentication</p>
                <h2 class="tut-auth__heading mk-h2">Configure credentials</h2>
                <p class="tut-auth__sub mk-lede">
                    Vulnesis CLI supports API key authentication, SigV4, and credential files.
                    In CI/CD, use environment variables for the simplest setup.
                </p>
            </div>

            <div class="tut-auth__content">
                <div class="tut-auth__priority">
                    <h3 class="tut-auth__section-title">Credential precedence</h3>
                    <ol class="tut-auth__list">
                        <li>Command-line flags (<code>--org-id</code>, <code>--api-key</code>)</li>
                        <li>Environment: <code>VULNETIX_API_KEY</code> + <code>VULNETIX_ORG_ID</code></li>
                        <li>Environment: <code>VVD_ORG</code> + <code>VVD_SECRET</code> (SigV4)</li>
                        <li>Project dotfile: <code>.vulnesis/credentials.json</code></li>
                        <li>Home file: <code>~/.vulnesis/credentials.json</code></li>
                    </ol>
                </div>

                <h3 class="tut-auth__section-title">API key authentication</h3>
                <TutorialCodeBlock :code="apiKeyAuth" language="bash" />

                <h3 class="tut-auth__section-title">Verify authentication</h3>
                <TutorialCodeBlock :code="verifyAuth" language="bash" />
            </div>
        </div>
    </section>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;

@include mk.section;
@include mk.wrap;
@include mk.type;

.tut-auth__header {
    margin: 0 0 40px;
}

.tut-auth__section-title {
    font-size: 16px;
    font-weight: 600;
    color: var(--vx-ink);
    margin: 0 0 12px;
}

.tut-auth__priority {
    margin-bottom: 32px;
}

.tut-auth__list {
    padding-left: 20px;
    margin: 0;

    li {
        font-size: 15px;
        color: var(--vx-fg-muted);
        line-height: 2;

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
