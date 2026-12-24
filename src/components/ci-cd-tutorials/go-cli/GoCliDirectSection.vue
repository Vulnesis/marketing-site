<script setup lang="ts">
import TutorialCodeBlock from '../TutorialCodeBlock.vue'

const installCli = `# Install the Vulnesis CLI via go install
go install github.com/vulnesis/cli@latest

# Verify the installation
vulnesis --version`

const nativeScan = `# Run a native SCA scan on your Go project
export VULNESIS_ORG_ID="your-org-id"
vulnesis scan`

const govulncheckIntegration = `# Run govulncheck and export JSON output
govulncheck -format sarif ./... > reports/govulncheck.sarif

# Upload govulncheck results to Vulnesis
vulnesis upload --file reports/govulncheck.sarif --format sarif`

const gosecIntegration = `# Run gosec and export SARIF output
gosec -fmt sarif -out reports/gosec.sarif ./...

# Upload gosec SARIF report to Vulnesis
vulnesis upload --file reports/gosec.sarif --format sarif`

const multiUpload = `# Upload multiple reports from different tools
export VULNESIS_ORG_ID="your-org-id"

# govulncheck SARIF
vulnesis upload --file reports/govulncheck.sarif --format sarif

# gosec SARIF
vulnesis upload --file reports/gosec.sarif --format sarif

# CycloneDX SBOM (e.g. from cyclonedx-gomod)
vulnesis upload --file reports/sbom.json --format cyclonedx`

const devScript = `#!/bin/bash
# Local development security workflow
set -euo pipefail

REPORT_DIR="reports"
mkdir -p "$REPORT_DIR"

echo "==> Installing tools..."
go install github.com/vulnesis/cli@latest
go install golang.org/x/vuln/cmd/govulncheck@latest
go install github.com/securego/gosec/v2/cmd/gosec@latest
go install github.com/CycloneDX/cyclonedx-gomod/cmd/cyclonedx-gomod@latest

echo "==> Running native SCA scan..."
vulnesis scan --severity high

echo "==> Running govulncheck..."
govulncheck -json ./... > "$REPORT_DIR/govulncheck.json" || true

echo "==> Running gosec..."
gosec -fmt sarif -out "$REPORT_DIR/gosec.sarif" ./... || true

echo "==> Generating SBOM..."
cyclonedx-gomod mod -json -output "$REPORT_DIR/sbom.json"

echo "==> Uploading reports to Vulnesis..."
vulnesis upload --file "$REPORT_DIR/govulncheck.json"
vulnesis upload --file "$REPORT_DIR/gosec.sarif" --format sarif
vulnesis upload --file "$REPORT_DIR/sbom.json" --format cyclonedx

echo "==> Done. Reports uploaded successfully."`
</script>

<template>
    <section
        class="go-cli-direct mk-section"
        data-band="cream"
    >
        <div class="mk-wrap">
            <div class="go-cli-direct__header">
                <p class="go-cli-direct__label mk-ey">Go CLI</p>
                <h2 class="go-cli-direct__heading mk-h2">Direct Go CLI usage</h2>
                <p class="go-cli-direct__sub mk-lede">
                    Install the Vulnesis CLI directly with <code>go install</code> and integrate
                    with Go security tools like <code>govulncheck</code> and <code>gosec</code>
                    for comprehensive vulnerability scanning.
                </p>
            </div>

            <div class="go-cli-direct__content">
                <h3 class="go-cli-direct__section-title">Install the CLI</h3>
                <TutorialCodeBlock
                    :code="installCli"
                    language="bash"
                    filename="shell"
                />

                <h3 class="go-cli-direct__section-title">Native SCA scan</h3>
                <p class="go-cli-direct__desc">
                    Run <code>vulnesis scan</code> for built-in software composition analysis.
                    This detects dependencies and known vulnerabilities in your project.
                </p>
                <TutorialCodeBlock
                    :code="nativeScan"
                    language="bash"
                    filename="shell"
                />

                <h3 class="go-cli-direct__section-title">Integration with govulncheck</h3>
                <p class="go-cli-direct__desc">
                    Run <code>govulncheck</code> (the official Go vulnerability checker) and
                    upload the JSON output to Vulnesis for centralized tracking.
                </p>
                <TutorialCodeBlock
                    :code="govulncheckIntegration"
                    language="bash"
                    filename="shell"
                />

                <h3 class="go-cli-direct__section-title">Integration with gosec</h3>
                <p class="go-cli-direct__desc">
                    Run <code>gosec</code> for static analysis and export SARIF results. Upload
                    the SARIF report directly to Vulnesis.
                </p>
                <TutorialCodeBlock
                    :code="gosecIntegration"
                    language="bash"
                    filename="shell"
                />

                <h3 class="go-cli-direct__section-title">Uploading multiple reports</h3>
                <p class="go-cli-direct__desc">
                    Combine results from multiple tools by uploading each report separately.
                    Vulnesis de-duplicates and correlates findings across reports.
                </p>
                <TutorialCodeBlock
                    :code="multiUpload"
                    language="bash"
                    filename="shell"
                />

                <h3 class="go-cli-direct__section-title">Local development workflow script</h3>
                <p class="go-cli-direct__desc">
                    A complete shell script that installs tools, runs all scans, and uploads
                    every report. Save this in your project and run during local development.
                </p>
                <TutorialCodeBlock
                    :code="devScript"
                    language="bash"
                    filename="scripts/security-scan.sh"
                />
            </div>
        </div>
    </section>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;

@include mk.section;
@include mk.wrap;
@include mk.type;

.go-cli-direct__header {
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

.go-cli-direct__section-title {
    font-size: 16px;
    font-weight: 600;
    color: var(--vx-ink);
    margin: 32px 0 12px;

    &:first-child { margin-top: 0; }
}

.go-cli-direct__desc {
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
