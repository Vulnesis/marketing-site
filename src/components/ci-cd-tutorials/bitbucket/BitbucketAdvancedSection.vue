<script setup lang="ts">
import TutorialCodeBlock from '../TutorialCodeBlock.vue'

const parallelPipeline = `# bitbucket-pipelines.yml: Parallel execution with step definitions
image: ubuntu:latest

definitions:
  caches:
    vulnetix-cli:
      key:
        files:
          - .vulnetix-version
      path: .bin

  steps:
    - step: &sast-semgrep
        name: SAST Semgrep
        image: returntocorp/semgrep:latest
        script:
          - semgrep --config=auto --sarif --output=sast-results.sarif .
        artifacts:
          - sast-results.sarif

    - step: &sca-trivy
        name: SCA Trivy
        image: aquasec/trivy:latest
        script:
          - trivy fs --format sarif --output trivy-results.sarif .
        artifacts:
          - trivy-results.sarif

    - step: &sca-syft
        name: SCA Syft SBOM
        script:
          - curl -sSfL https://raw.githubusercontent.com/anchore/syft/main/install.sh | sh -s -- -b /usr/local/bin
          - syft dir:. -o cyclonedx-json=sbom-cyclonedx.json
        artifacts:
          - sbom-cyclonedx.json

    - step: &secrets-gitleaks
        name: Secrets Gitleaks
        image: zricethezav/gitleaks:latest
        script:
          - gitleaks detect --source=. --report-format=sarif --report-path=gitleaks-results.sarif || true
        artifacts:
          - gitleaks-results.sarif

pipelines:
  default:
    - parallel:
        - step: *sast-semgrep
        - step: *sca-trivy
        - step: *sca-syft
        - step: *secrets-gitleaks

    - step:
        name: Upload all results to Vulnesis
        image: golang:latest
        script:
          - go install github.com/vulnesis/cli@latest
          - vulnesis upload --file sast-results.sarif --format sarif
          - vulnesis upload --file trivy-results.sarif --format sarif
          - vulnesis upload --file sbom-cyclonedx.json --format cyclonedx
          - vulnesis upload --file gitleaks-results.sarif --format sarif`

const deploymentGates = `# bitbucket-pipelines.yml: Deployment gates
image: ubuntu:latest

definitions:
  steps:
    - step: &security-scan
        name: Security scan
        image: returntocorp/semgrep:latest
        script:
          - semgrep --config=auto --sarif --output=scan.sarif .
          - curl -sSfL https://raw.githubusercontent.com/anchore/syft/main/install.sh | sh -s -- -b /usr/local/bin
          - syft dir:. -o spdx-json=sbom.json
        artifacts:
          - scan.sarif
          - sbom.json

    - step: &vulnetix-upload
        name: Upload to Vulnesis
        image: golang:latest
        script:
          - go install github.com/vulnesis/cli@latest
          - vulnesis upload --file scan.sarif --format sarif
          - vulnesis upload --file sbom.json --format spdx

pipelines:
  branches:
    main:
      - step: *security-scan
      - step: *vulnetix-upload

      - step:
          name: Deploy to staging
          deployment: staging
          script:
            - echo "Deploying to staging..."
            - ./deploy.sh staging

      - step:
          name: Approve production deploy
          trigger: manual
          script:
            - echo "Approved for production deployment"

      - step:
          name: Deploy to production
          deployment: production
          script:
            - echo "Deploying to production..."
            - ./deploy.sh production`

const cachingPipeline = `# bitbucket-pipelines.yml: Caching strategies
image: ubuntu:latest

definitions:
  caches:
    go-modules:
      key:
        files:
          - go.sum
      path: /root/go/pkg/mod
    vulnetix:
      key:
        files:
          - .vulnetix-version
      path: .bin
    semgrep:
      key:
        files:
          - .semgrep.yml
      path: /root/.semgrep
    syft:
      key:
        files:
          - go.sum
          - package-lock.json
          - requirements.txt
      path: /tmp/syft-cache

pipelines:
  default:
    - step:
        name: Install Vulnesis CLI
        image: golang:latest
        caches:
          - go-modules
          - vulnetix
        script:
          - |
            if [ ! -f .bin/vulnesis ]; then
              go install github.com/vulnesis/cli@latest
              mkdir -p .bin && cp $(go env GOPATH)/bin/vulnesis .bin/
            fi
        artifacts:
          - .bin/vulnesis

    - parallel:
        - step:
            name: SAST Semgrep
            image: returntocorp/semgrep:latest
            caches:
              - semgrep
            script:
              - semgrep --config=auto --sarif --output=sast.sarif .
            artifacts:
              - sast.sarif

        - step:
            name: SCA Syft SBOM
            caches:
              - syft
            script:
              - curl -sSfL https://raw.githubusercontent.com/anchore/syft/main/install.sh | sh -s -- -b /usr/local/bin
              - syft dir:. -o spdx-json=sbom.json
            artifacts:
              - sbom.json

    - step:
        name: Upload results
        caches:
          - vulnetix
        script:
          - .bin/vulnesis upload --file sast.sarif --format sarif
          - .bin/vulnesis upload --file sbom.json --format spdx`
</script>

<template>
    <section
        class="bb-advanced mk-section"
        data-band="cream"
    >
        <div class="mk-wrap">
            <div class="bb-advanced__header">
                <p class="bb-advanced__label mk-ey">Advanced configuration</p>
                <h2 class="bb-advanced__heading mk-h2">Enterprise &amp; advanced Bitbucket workflows</h2>
            </div>

            <div class="bb-advanced__content">
                <h3 class="bb-advanced__section-title">Parallel execution with step definitions</h3>
                <p class="bb-advanced__desc">
                    Define reusable step anchors and run all security scanners in parallel.
                    Semgrep, Trivy, Syft, and Gitleaks execute simultaneously, then results are
                    uploaded to Vulnesis in a single final step.
                </p>
                <TutorialCodeBlock
                    :code="parallelPipeline"
                    language="yaml"
                    filename="bitbucket-pipelines.yml"
                />

                <h3 class="bb-advanced__section-title">Deployment gates</h3>
                <p class="bb-advanced__desc">
                    Gate production deployments behind security scans. Run the security pipeline first,
                    upload results to Vulnesis, deploy to staging automatically, then require manual
                    approval before promoting to production.
                </p>
                <TutorialCodeBlock
                    :code="deploymentGates"
                    language="yaml"
                    filename="bitbucket-pipelines.yml"
                />

                <h3 class="bb-advanced__section-title">Caching strategies</h3>
                <p class="bb-advanced__desc">
                    Speed up pipeline execution with custom caches for Go modules, the Vulnesis CLI binary,
                    Semgrep rules, and Syft databases. Cache keys are tied to lock files so they invalidate
                    when dependencies change.
                </p>
                <TutorialCodeBlock
                    :code="cachingPipeline"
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

.bb-advanced__header {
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

.bb-advanced__section-title {
    font-size: 16px;
    font-weight: 600;
    color: var(--vx-ink);
    margin: 32px 0 12px;

    &:first-child { margin-top: 0; }
}

.bb-advanced__desc {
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
