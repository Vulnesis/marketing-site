<script setup lang="ts">
import TutorialCodeBlock from '../TutorialCodeBlock.vue'

const ghaUploadWorkflow = `name: Security Assessment
on:
  push:
    branches: [ main ]
  pull_request:
    branches: [ main ]

jobs:
  sast-scan:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5
      - name: Run Semgrep
        run: |
          pip install semgrep
          semgrep --config=auto --sarif --output=sast-results.sarif .
      - uses: actions/upload-artifact@v6
        with:
          name: semgrep
          path: sast-results.sarif
          retention-days: 7

  sca-scan:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5
      - name: Generate SBOM with Syft
        run: |
          curl -sSfL https://raw.githubusercontent.com/anchore/syft/main/install.sh | sh -s -- -b /usr/local/bin
          syft dir:. -o spdx-json=sbom.json
      - uses: actions/upload-artifact@v6
        with:
          name: syft
          path: sbom.json
          retention-days: 7

  secrets-scan:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5
      - name: Run Gitleaks
        run: |
          curl -sSfL https://github.com/gitleaks/gitleaks/releases/latest/download/gitleaks_8.18.0_linux_x64.tar.gz | tar -xz
          ./gitleaks detect --source=. --report-format=sarif --report-path=secrets-results.sarif
      - uses: actions/upload-artifact@v6
        with:
          name: gitleaks
          path: secrets-results.sarif
          retention-days: 7

  # Vulnesis collects ALL workflow artifacts automatically
  vulnetix:
    runs-on: ubuntu-latest
    needs: [sast-scan, sca-scan, secrets-scan]
    if: always()
    permissions:
      actions: read
      contents: read
    steps:
    - uses: actions/checkout@v5
    - uses: actions/setup-go@v6
      with:
        go-version: stable
    - name: Upload artifacts to Vulnesis
      uses: Vulnesis/cli@v0.0.1
      with:
        task: gha
        org-id: \${{ secrets.VULNETIX_ORG_ID }}
        api-key: \${{ secrets.VULNETIX_API_KEY }}
      env:
        GITHUB_TOKEN: \${{ github.token }}`

const ghaCliCommand = `# The gha upload command auto-discovers all workflow artifacts
vulnesis gha upload --org-id "your-org-uuid"

# With JSON output for programmatic use
vulnesis gha upload --org-id "your-org-uuid" --json

# Report what the run actually published: one entry per tool, with the
# category it was filed under and its finding counts.
vulnesis gha status
vulnesis gha status --run-id 30178087483
vulnesis gha status --attempt 2
vulnesis gha status --uuid a1b2c3d4-e5f6-7890-abcd-ef1234567890`

const envVars = [
    { name: 'GITHUB_TOKEN', required: true, description: 'GitHub token for API access to download artifacts' },
    { name: 'GITHUB_REPOSITORY', required: true, description: 'Repository in owner/repo format (auto-set by GHA)' },
    { name: 'GITHUB_RUN_ID', required: true, description: 'Current workflow run ID (auto-set by GHA)' },
    { name: 'GITHUB_API_URL', required: false, description: 'GitHub API URL (defaults to https://api.github.com)' },
]
</script>

<template>
    <section
        class="gha-artifacts mk-section mk-section--flush-top"
        data-band="cream"
    >
        <div class="mk-wrap">
            <div class="gha-artifacts__header">
                <p class="gha-artifacts__label mk-ey">Automatic artifact collection</p>
                <h2 class="gha-artifacts__heading mk-h2">Upload workflow artifacts with <code>task: gha</code></h2>
                <p class="gha-artifacts__sub mk-lede">
                    The <code>gha</code> task automatically discovers all artifacts from the current workflow run,
                    downloads them, and uploads each file to Vulnesis. Run your security scanners in parallel jobs,
                    save results as artifacts, and Vulnesis collects everything in one step.
                </p>
            </div>

            <div class="gha-artifacts__content">
                <h3 class="gha-artifacts__section-title">Complete multi-scanner workflow</h3>
                <TutorialCodeBlock
                    :code="ghaUploadWorkflow"
                    language="yaml"
                    filename=".github/workflows/security.yml"
                />

                <h3 class="gha-artifacts__section-title">CLI command reference</h3>
                <p class="gha-artifacts__desc">
                    When using the CLI directly (instead of the GitHub Action), the <code>gha upload</code> command
                    provides the same automatic artifact collection.
                </p>
                <TutorialCodeBlock :code="ghaCliCommand" language="bash" />

                <h3 class="gha-artifacts__section-title">Required environment variables</h3>
                <div class="gha-artifacts__table-wrap">
                    <table class="gha-artifacts__table">
                        <thead>
                            <tr>
                                <th>Variable</th>
                                <th>Required</th>
                                <th>Description</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr v-for="v in envVars" :key="v.name">
                                <td><code>{{ v.name }}</code></td>
                                <td>{{ v.required ? 'Yes' : 'No' }}</td>
                                <td>{{ v.description }}</td>
                            </tr>
                        </tbody>
                    </table>
                </div>

                <div class="gha-artifacts__callout">
                    <VIcon icon="mdi-information-outline" size="18" class="gha-artifacts__callout-icon" />
                    <p>
                        GitHub Actions metadata (repository, branch, commit SHA, actor, runner OS/arch) is automatically
                        captured and attached to each upload for full traceability.
                    </p>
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

.gha-artifacts__header {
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

.gha-artifacts__section-title {
    font-size: 16px;
    font-weight: 600;
    color: var(--vx-ink);
    margin: 32px 0 12px;

    &:first-child { margin-top: 0; }
}

.gha-artifacts__desc {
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

.gha-artifacts__table-wrap {
    overflow-x: auto;
    margin-bottom: 24px;
    background: var(--vx-white);
    border: 1px solid mk.$hair-soft;
    border-radius: 14px;
}

.gha-artifacts__table {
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

.gha-artifacts__callout {
    display: flex;
    gap: 12px;
    max-width: 72ch;
    padding: 16px 20px;
    background: var(--vx-white);
    border: 1px solid mk.$hair-soft;
    border-radius: 12px;

    p {
        margin: 0;
        font-size: 14px;
        line-height: 1.6;
        color: var(--vx-fg-muted);
    }
}

.gha-artifacts__callout-icon {
    flex-shrink: 0;
    margin-top: 2px;
    color: var(--vx-mint-strong);
}
</style>
