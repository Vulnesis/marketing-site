<script setup lang="ts">
import TutorialCodeBlock from '../TutorialCodeBlock.vue'

const permissions = `jobs:
  vulnetix:
    runs-on: ubuntu-latest
    permissions:
      contents: read        # Read repository contents
      actions: read         # Read workflow artifacts (required for task: gha)
      id-token: read        # OIDC token for authentication
      # security-events: write  # Only if uploading SARIF to GitHub Security tab`

const secretsSetup = `# Store in GitHub repository or organization secrets:
# Settings > Secrets and variables > Actions > New repository secret
#
# VULNESIS_ORG_ID  - Your Vulnesis organization UUID
# VULNESIS_API_KEY - Your Vulnesis API key (optional, for explicit auth)`

const perms = [
    { name: 'contents: read', required: true, purpose: 'Read repository contents for checkout and context' },
    { name: 'actions: read', required: true, purpose: 'Access workflow artifacts (required for task: gha)' },
    { name: 'id-token: read', required: false, purpose: 'OIDC token for authentication' },
    { name: 'security-events: write', required: false, purpose: 'Upload SARIF to GitHub Security tab' },
]
</script>

<template>
    <section
        class="gha-perms mk-section mk-section--flush-top"
        data-band="cream"
    >
        <div class="mk-wrap">
            <div class="gha-perms__header">
                <p class="gha-perms__label mk-ey">Permissions &amp; secrets</p>
                <h2 class="gha-perms__heading mk-h2">Required permissions</h2>
                <p class="gha-perms__sub mk-lede">
                    Grant only the minimum permissions needed. The <code>actions: read</code> permission is required
                    when using <code>task: gha</code> to collect workflow artifacts.
                </p>
                <p class="gha-perms__sub mk-lede">
                    Seven complete workflows, from a fork-safe pull request gate to a release with GitHub
                    attestations and a TEA release, each with every permission it asks for and why, are on
                    <RouterLink to="/features/github-scanning#workflows">
                        GitHub scanning
                    </RouterLink>.
                </p>
            </div>

            <div class="gha-perms__content">
                <div class="gha-perms__table-wrap">
                    <table class="gha-perms__table">
                        <thead>
                            <tr>
                                <th>Permission</th>
                                <th>Required</th>
                                <th>Purpose</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr v-for="p in perms" :key="p.name">
                                <td><code>{{ p.name }}</code></td>
                                <td>{{ p.required ? 'Yes' : 'Optional' }}</td>
                                <td>{{ p.purpose }}</td>
                            </tr>
                        </tbody>
                    </table>
                </div>

                <h3 class="gha-perms__section-title">Workflow permissions block</h3>
                <TutorialCodeBlock :code="permissions" language="yaml" />

                <h3 class="gha-perms__section-title">Setting up secrets</h3>
                <TutorialCodeBlock :code="secretsSetup" language="bash" />
            </div>
        </div>
    </section>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;

@include mk.section;
@include mk.wrap;
@include mk.type;

.gha-perms__header {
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

.gha-perms__section-title {
    font-size: 16px;
    font-weight: 600;
    color: var(--vx-ink);
    margin: 32px 0 12px;

    &:first-child { margin-top: 0; }
}

.gha-perms__table-wrap {
    overflow-x: auto;
    margin-bottom: 24px;
    background: var(--vx-white);
    border: 1px solid mk.$hair-soft;
    border-radius: 14px;
}

.gha-perms__table {
    width: 100%;
    border-collapse: collapse;
    font-size: 14px;

    th, td {
        padding: 12px 16px;
        text-align: left;
        border-bottom: 1px solid mk.$hair-soft;
    }

    tbody tr:last-child td { border-bottom: 0; }

    th {
        font-family: mk.$mono;
        font-size: 12px;
        font-weight: 400;
        letter-spacing: 0.12em;
        text-transform: uppercase;
        color: mk.$mint-on-light;
        background: var(--vx-ink-05);
    }

    td {
        line-height: 1.55;
        color: var(--vx-fg-muted);

        code {
            font-family: mk.$mono;
            font-size: 0.92em;
            color: var(--vx-ink);
            background: var(--vx-ink-05);
            padding: 2px 6px;
            border-radius: 6px;
        }
    }
}
</style>
