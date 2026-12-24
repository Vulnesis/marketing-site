<script setup lang="ts">
import TutorialCodeBlock from '../TutorialCodeBlock.vue'

const quickStart = `name: Vulnesis
on:
  push:
    branches: [ main ]
  pull_request:
    branches: [ main ]
permissions:
  contents: read
jobs:
  vulnetix:
    runs-on: ubuntu-latest
    steps:
    - name: Checkout code
      uses: actions/checkout@v5

    - name: Setup Go (required by Vulnesis action)
      uses: actions/setup-go@v6
      with:
        go-version: stable

    - name: Run Vulnesis
      uses: Vulnesis/cli@v0.0.1
      with:
        org-id: \${{ secrets.VULNESIS_ORG_ID }}
        api-key: \${{ secrets.VULNESIS_API_KEY }}`

const uploadTask = `- name: Upload SARIF report
  uses: Vulnesis/cli@v0.0.1
  with:
    org-id: \${{ secrets.VULNESIS_ORG_ID }}
    api-key: \${{ secrets.VULNESIS_API_KEY }}
    task: upload
    upload-file: reports/semgrep.sarif
    upload-format: sarif`

const inputs = [
    { name: 'org-id', required: true, default: 'none', description: 'Organization ID (UUID) for Vulnesis operations' },
    { name: 'task', required: false, default: 'info', description: 'Task to perform: info, upload, gha' },
    { name: 'version', required: false, default: 'latest', description: 'Version of Vulnesis CLI to use' },
    { name: 'api-key', required: false, default: 'none', description: 'Direct API Key for authentication (hex digest)' },
    { name: 'upload-file', required: false, default: 'none', description: 'Path to artifact file (used with task: upload)' },
    { name: 'upload-format', required: false, default: 'none', description: 'Override format: cyclonedx, spdx, sarif, openvex, csaf_vex' },
]

const outputs = [
    { name: 'result', description: 'Result of the Vulnesis CLI execution' },
    { name: 'summary', description: 'Summary of vulnerabilities processed' },
    { name: 'upload-uuid', description: 'Pipeline UUID of the uploaded artifact (when task is upload)' },
]
</script>

<template>
    <section
        id="quickstart"
        class="gha-action mk-section"
        data-band="cream"
    >
        <div class="mk-wrap">
            <div class="gha-action__header">
                <p class="gha-action__label mk-ey">GitHub Action</p>
                <h2 class="gha-action__heading mk-h2">Native GitHub Action</h2>
                <p class="gha-action__sub mk-lede">
                    The official <code>Vulnesis/cli</code> GitHub Action builds the CLI from source and provides
                    built-in authentication, artifact upload, and workflow artifact collection.
                    Requires <code>actions/setup-go</code> in your workflow.
                </p>
                <p class="gha-action__notice">
                    <code>Vulnesis/cli@v0.0.1</code> is a moving major tag, repointed at each v3 release, so
                    examples stay current. Pin an exact tag when you need a reproducible build. Check the
                    <a href="https://github.com/Vulnesis/cli/releases" target="_blank" rel="noopener noreferrer">latest release</a>
                    for current syntax, and
                    <a href="https://github.com/Vulnesis/cli/issues/new" target="_blank" rel="noopener noreferrer">open an issue</a>
                    if these docs need our attention.
                </p>
            </div>

            <div class="gha-action__content">
                <h3 class="gha-action__section-title">Quick start</h3>
                <TutorialCodeBlock
                    :code="quickStart"
                    language="yaml"
                    filename=".github/workflows/vulnetix.yml"
                />

                <h3 class="gha-action__section-title">Upload a single file</h3>
                <TutorialCodeBlock :code="uploadTask" language="yaml" />

                <h3 class="gha-action__section-title">Action inputs</h3>
                <div class="gha-action__table-wrap">
                    <table class="gha-action__table">
                        <thead>
                            <tr>
                                <th>Input</th>
                                <th>Required</th>
                                <th>Default</th>
                                <th>Description</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr v-for="input in inputs" :key="input.name">
                                <td><code>{{ input.name }}</code></td>
                                <td>{{ input.required ? 'Yes' : 'No' }}</td>
                                <td><code>{{ input.default }}</code></td>
                                <td>{{ input.description }}</td>
                            </tr>
                        </tbody>
                    </table>
                </div>

                <h3 class="gha-action__section-title">Action outputs</h3>
                <div class="gha-action__table-wrap">
                    <table class="gha-action__table">
                        <thead>
                            <tr>
                                <th>Output</th>
                                <th>Description</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr v-for="output in outputs" :key="output.name">
                                <td><code>{{ output.name }}</code></td>
                                <td>{{ output.description }}</td>
                            </tr>
                        </tbody>
                    </table>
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

.gha-action__header {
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

.gha-action__section-title {
    font-size: 16px;
    font-weight: 600;
    color: var(--vx-ink);
    margin: 32px 0 12px;

    &:first-child { margin-top: 0; }
}

.gha-action__notice {
    max-width: 72ch;
    margin: 24px 0 0;
    padding: 16px 20px;
    font-size: 14px;
    line-height: 1.6;
    color: var(--vx-fg-muted);
    background: var(--vx-white);
    border: 1px solid mk.$hair-soft;
    border-radius: 12px;

    a {
        font-weight: 600;
        color: mk.$mint-on-light;
        text-underline-offset: 3px;

        &:hover { color: var(--vx-ink); }
        &:focus-visible { outline: 2px solid var(--vx-mint-strong); outline-offset: 2px; }
    }

    code {
        font-family: mk.$mono;
        font-size: 0.88em;
        color: var(--vx-ink);
        background: var(--vx-ink-05);
        padding: 2px 6px;
        border-radius: 6px;
    }
}

.gha-action__table-wrap {
    overflow-x: auto;
    margin-bottom: 24px;
    background: var(--vx-white);
    border: 1px solid mk.$hair-soft;
    border-radius: 14px;
}

.gha-action__table {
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
