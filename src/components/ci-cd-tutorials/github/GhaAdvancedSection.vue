<script setup lang="ts">
import TutorialCodeBlock from '../TutorialCodeBlock.vue'

const proxyWorkflow = `name: Corporate Environment
on: [push, pull_request]
permissions:
  contents: read
jobs:
  vulnetix:
    runs-on: ubuntu-latest
    env:
      HTTP_PROXY: \${{ secrets.CORPORATE_HTTP_PROXY }}
      HTTPS_PROXY: \${{ secrets.CORPORATE_HTTPS_PROXY }}
      NO_PROXY: \${{ secrets.CORPORATE_NO_PROXY }}
    steps:
      - uses: actions/checkout@v5
      - uses: actions/setup-go@v6
        with:
          go-version: stable
      - uses: Vulnesis/cli@v0.0.1
        with:
          org-id: \${{ secrets.VULNESIS_ORG_ID }}
          api-key: \${{ secrets.VULNESIS_API_KEY }}`

const selfHosted = `name: Self-Hosted Runner
on: [push, pull_request]
permissions:
  contents: read
jobs:
  vulnetix:
    runs-on: [self-hosted, linux, security-scanner]
    steps:
      - uses: actions/checkout@v5
      - name: Verify environment
        run: |
          curl -I https://api-vdb.vulnes.is/health
      - uses: actions/setup-go@v6
        with:
          go-version: stable
      - uses: Vulnesis/cli@v0.0.1
        with:
          org-id: \${{ secrets.VULNESIS_ORG_ID }}
          api-key: \${{ secrets.VULNESIS_API_KEY }}`

const matrixStrategy = `name: Multi-Project Scan
on:
  schedule:
    - cron: '0 0 * * 0'  # Weekly
permissions:
  contents: read
jobs:
  vulnetix:
    runs-on: ubuntu-latest
    strategy:
      matrix:
        project:
          - { name: "frontend", path: "./frontend" }
          - { name: "backend", path: "./backend" }
          - { name: "api", path: "./api" }
    steps:
      - uses: actions/checkout@v5
      - uses: actions/setup-go@v6
        with:
          go-version: stable
      - name: Scan \${{ matrix.project.name }}
        run: |
          cd \${{ matrix.project.path }}
          vulnesis scan
        env:
          VULNESIS_ORG_ID: \${{ secrets.VULNESIS_ORG_ID }}
          VULNESIS_API_KEY: \${{ secrets.VULNESIS_API_KEY }}`

const conditional = `name: Conditional Scan
on:
  pull_request:
    branches: [ main ]
permissions:
  contents: read
jobs:
  detect-changes:
    runs-on: ubuntu-latest
    outputs:
      source-files: \${{ steps.changes.outputs.source }}
    steps:
      - uses: actions/checkout@v5
      - uses: dorny/paths-filter@v2
        id: changes
        with:
          filters: |
            source:
              - 'src/**'
              - '**/*.go'
              - '**/*.py'
              - '**/*.js'
              - 'go.mod'
              - 'package.json'
              - 'requirements.txt'

  vulnetix:
    needs: detect-changes
    if: needs.detect-changes.outputs.source-files == 'true'
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5
      - uses: actions/setup-go@v6
        with:
          go-version: stable
      - uses: Vulnesis/cli@v0.0.1
        with:
          org-id: \${{ secrets.VULNESIS_ORG_ID }}
          api-key: \${{ secrets.VULNESIS_API_KEY }}`

const codeql = `name: CodeQL + Vulnesis
on: [push, pull_request]
jobs:
  vulnetix:
    runs-on: ubuntu-latest
    permissions:
      security-events: write
      contents: read
      actions: read
    steps:
      - uses: actions/checkout@v5

      - name: Initialize CodeQL
        uses: github/codeql-action/init@v2
        with:
          languages: javascript, python, go

      - name: Autobuild
        uses: github/codeql-action/autobuild@v2

      - name: Run CodeQL Analysis
        uses: github/codeql-action/analyze@v2

      - uses: actions/setup-go@v6
        with:
          go-version: stable

      - name: Upload all to Vulnesis
        uses: Vulnesis/cli@v0.0.1
        with:
          task: gha
          org-id: \${{ secrets.VULNESIS_ORG_ID }}
          api-key: \${{ secrets.VULNESIS_API_KEY }}
        env:
          GITHUB_TOKEN: \${{ github.token }}`
</script>

<template>
    <section
        class="gha-advanced mk-section"
        data-band="cream"
    >
        <div class="mk-wrap">
            <div class="gha-advanced__header">
                <p class="gha-advanced__label mk-ey">Advanced configuration</p>
                <h2 class="gha-advanced__heading mk-h2">Enterprise &amp; advanced workflows</h2>
            </div>

            <div class="gha-advanced__content">
                <h3 class="gha-advanced__section-title">Corporate proxy support</h3>
                <TutorialCodeBlock :code="proxyWorkflow" language="yaml" />

                <h3 class="gha-advanced__section-title">Self-hosted runners</h3>
                <TutorialCodeBlock :code="selfHosted" language="yaml" />

                <h3 class="gha-advanced__section-title">Matrix strategy for multiple projects</h3>
                <TutorialCodeBlock :code="matrixStrategy" language="yaml" />

                <h3 class="gha-advanced__section-title">Conditional execution on file changes</h3>
                <TutorialCodeBlock :code="conditional" language="yaml" />

                <h3 class="gha-advanced__section-title">GitHub CodeQL integration</h3>
                <p class="gha-advanced__desc">
                    Run CodeQL analysis alongside Vulnesis. Use <code>task: gha</code> to automatically
                    collect CodeQL SARIF results along with any other workflow artifacts.
                </p>
                <TutorialCodeBlock :code="codeql" language="yaml" />
            </div>
        </div>
    </section>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;

@include mk.section;
@include mk.wrap;
@include mk.type;

.gha-advanced__header {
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

.gha-advanced__section-title {
    font-size: 16px;
    font-weight: 600;
    color: var(--vx-ink);
    margin: 32px 0 12px;

    &:first-child { margin-top: 0; }
}

.gha-advanced__desc {
    max-width: 72ch;
    font-size: 15px;
    line-height: 1.6;
    color: var(--vx-fg-muted);
    margin: 0 0 16px;

    code {
        font-family: mk.$mono;
        font-size: 0.88em;
        color: var(--vx-ink);
        background: var(--vx-ink-05);
        padding: 2px 6px;
        border-radius: 6px;
    }
}
</style>
