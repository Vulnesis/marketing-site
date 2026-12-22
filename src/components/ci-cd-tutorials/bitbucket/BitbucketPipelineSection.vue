<script setup lang="ts">
import TutorialCodeBlock from '../TutorialCodeBlock.vue'

const basicPipeline = `# bitbucket-pipelines.yml
image: ubuntu:latest

pipelines:
  default:
    - step:
        name: Install Vulnesis CLI
        image: golang:latest
        script:
          - go install github.com/vulnesis/cli@latest
          - mkdir -p .bin && cp $(go env GOPATH)/bin/vulnesis .bin/
        artifacts:
          - .bin/vulnesis

    - step:
        name: Security scan
        script:
          - .bin/vulnesis scan --severity high
        artifacts:
          - results/**

    - step:
        name: Upload results
        script:
          - .bin/vulnesis upload --file results/scan-results.sarif --format sarif`

const multiStepPipeline = `# bitbucket-pipelines.yml: Parallel security scanning
image: ubuntu:latest

definitions:
  steps:
    - step: &install-vulnetix
        name: Install Vulnesis CLI
        image: golang:latest
        script:
          - go install github.com/vulnesis/cli@latest
          - mkdir -p .bin && cp $(go env GOPATH)/bin/vulnesis .bin/
        artifacts:
          - .bin/vulnesis

pipelines:
  default:
    - step: *install-vulnetix

    - parallel:
        - step:
            name: SAST Semgrep
            image: returntocorp/semgrep:latest
            script:
              - semgrep --config=auto --sarif --output=semgrep-results.sarif .
            artifacts:
              - semgrep-results.sarif

        - step:
            name: SCA Syft SBOM
            script:
              - curl -sSfL https://raw.githubusercontent.com/anchore/syft/main/install.sh | sh -s -- -b /usr/local/bin
              - syft dir:. -o spdx-json=sbom-spdx.json
            artifacts:
              - sbom-spdx.json

        - step:
            name: Secrets Gitleaks
            image: zricethezav/gitleaks:latest
            script:
              - gitleaks detect --source=. --report-format=sarif --report-path=gitleaks-results.sarif || true
            artifacts:
              - gitleaks-results.sarif

    - step:
        name: Upload all results to Vulnesis
        script:
          - .bin/vulnesis upload --file semgrep-results.sarif --format sarif
          - .bin/vulnesis upload --file sbom-spdx.json --format spdx
          - .bin/vulnesis upload --file gitleaks-results.sarif --format sarif`

const prTriggerPipeline = `# bitbucket-pipelines.yml: PR and branch triggers
image: ubuntu:latest

definitions:
  steps:
    - step: &install-vulnetix
        name: Install Vulnesis CLI
        image: golang:latest
        script:
          - go install github.com/vulnesis/cli@latest
          - mkdir -p .bin && cp $(go env GOPATH)/bin/vulnesis .bin/
        artifacts:
          - .bin/vulnesis

    - step: &sast-scan
        name: SAST scan
        image: returntocorp/semgrep:latest
        script:
          - semgrep --config=auto --sarif --output=sast.sarif .
        artifacts:
          - sast.sarif

    - step: &sca-scan
        name: SCA scan
        script:
          - curl -sSfL https://raw.githubusercontent.com/anchore/syft/main/install.sh | sh -s -- -b /usr/local/bin
          - syft dir:. -o spdx-json=sbom.json
        artifacts:
          - sbom.json

    - step: &upload-results
        name: Upload to Vulnesis
        script:
          - .bin/vulnesis upload --file sast.sarif --format sarif
          - .bin/vulnesis upload --file sbom.json --format spdx

pipelines:
  pull-requests:
    '**':
      - step: *install-vulnetix
      - parallel:
          - step: *sast-scan
          - step: *sca-scan
      - step: *upload-results

  branches:
    main:
      - step: *install-vulnetix
      - parallel:
          - step: *sast-scan
          - step: *sca-scan
      - step: *upload-results

    develop:
      - step: *install-vulnetix
      - step: *sast-scan
      - step: *upload-results`
</script>

<template>
    <section
        class="bb-pipeline mk-section"
        data-band="cream"
    >
        <div class="mk-wrap">
            <div class="bb-pipeline__header">
                <p class="bb-pipeline__label mk-ey">Bitbucket Pipelines</p>
                <h2 class="bb-pipeline__heading mk-h2">Pipeline configuration</h2>
                <p class="bb-pipeline__sub mk-lede">
                    Integrate Vulnesis into Bitbucket Pipelines to run security scans on every push
                    and pull request. Use parallel steps to run SAST, SCA, and secrets scanning simultaneously.
                </p>
            </div>

            <div class="bb-pipeline__content">
                <h3 class="bb-pipeline__section-title">Basic pipeline</h3>
                <p class="bb-pipeline__desc">
                    A minimal <code>bitbucket-pipelines.yml</code> that installs the Vulnesis CLI,
                    runs a scan, and uploads results.
                </p>
                <TutorialCodeBlock
                    :code="basicPipeline"
                    language="yaml"
                    filename="bitbucket-pipelines.yml"
                />

                <h3 class="bb-pipeline__section-title">Multi-step parallel scanning</h3>
                <p class="bb-pipeline__desc">
                    Run Semgrep, Syft, and Gitleaks in parallel steps for faster pipeline execution.
                    All artifacts are collected and uploaded to Vulnesis in a final step.
                </p>
                <TutorialCodeBlock
                    :code="multiStepPipeline"
                    language="yaml"
                    filename="bitbucket-pipelines.yml"
                />

                <h3 class="bb-pipeline__section-title">Pull request &amp; branch triggers</h3>
                <p class="bb-pipeline__desc">
                    Configure different scanning behaviour for pull requests, the main branch, and
                    development branches using Bitbucket's pipeline selectors.
                </p>
                <TutorialCodeBlock
                    :code="prTriggerPipeline"
                    language="yaml"
                    filename="bitbucket-pipelines.yml"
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

.bb-pipeline__header {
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

.bb-pipeline__section-title {
    font-size: 16px;
    font-weight: 600;
    color: var(--vx-ink);
    margin: 32px 0 12px;

    &:first-child { margin-top: 0; }
}

.bb-pipeline__desc {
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
