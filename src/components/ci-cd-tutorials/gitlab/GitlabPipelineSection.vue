<script setup lang="ts">
import TutorialCodeBlock from '../TutorialCodeBlock.vue'

const basicPipeline = `# .gitlab-ci.yml
stages:
  - security

vulnetix:
  stage: security
  image: alpine:3.20
  variables:
    VULNETIX_VERSION: latest
  before_script:
    - apk add --no-cache bash ca-certificates curl tar
    - curl -fsSL https://cli.vulnes.is/install.sh | sh -s -- --install-dir /usr/local/bin --version "$VULNETIX_VERSION"
  script:
    - vulnesis auth verify
    - vulnesis scan --severity high -o dist/results.sarif
  artifacts:
    when: always
    expire_in: 7 days
    paths:
      - dist/results.sarif`

const comprehensivePipeline = `# .gitlab-ci.yml: one job per scan subcommand
stages:
  - security

.vulnetix:
  stage: security
  image: alpine:3.20
  variables:
    VULNETIX_VERSION: latest
  before_script:
    - apk add --no-cache bash ca-certificates curl tar
    - curl -fsSL https://cli.vulnes.is/install.sh | sh -s -- --install-dir /usr/local/bin --version "$VULNETIX_VERSION"
    - vulnesis auth verify
    - mkdir -p dist
  artifacts:
    when: always
    expire_in: 7 days
    paths:
      - dist/

sca:
  extends: .vulnetix
  script:
    - vulnesis sca --severity high -o dist/sbom.cdx.json

sast:
  extends: .vulnetix
  script:
    - vulnesis sast --severity high -o dist/sast.sarif

secrets:
  extends: .vulnetix
  script:
    - vulnesis secrets -o dist/secrets.sarif

license:
  extends: .vulnetix
  script:
    - vulnesis license --allow MIT,Apache-2.0,BSD-3-Clause
    - cp .vulnetix/sbom.cdx.json dist/licenses.cdx.json

cbom:
  extends: .vulnetix
  script:
    - vulnesis cbom --output-file dist/cbom.cdx.json

aibom:
  extends: .vulnetix
  script:
    - vulnesis aibom --output-file dist/aibom.cdx.json`

const goPipeline = `# .gitlab-ci.yml: Go project
stages:
  - test
  - security

go-test:
  stage: test
  image: golang:1.24
  script:
    - go test ./...

vulnetix:
  stage: security
  image: golang:1.24
  variables:
    VULNETIX_VERSION: latest
  before_script:
    - curl -fsSL https://cli.vulnes.is/install.sh | sh -s -- --install-dir /usr/local/bin --version "$VULNETIX_VERSION"
    - vulnesis auth verify
    - mkdir -p dist
  script:
    # go mod download populates the module cache malscan reads.
    - go mod download
    - vulnesis scan --severity high --block-malware -o dist/results.sarif
  artifacts:
    when: always
    expire_in: 7 days
    paths:
      - dist/results.sarif`

const nodePipeline = `# .gitlab-ci.yml: Node.js project
stages:
  - security

vulnetix:
  stage: security
  image: node:20-alpine
  variables:
    VULNETIX_VERSION: latest
  before_script:
    - apk add --no-cache bash ca-certificates curl tar
    - curl -fsSL https://cli.vulnes.is/install.sh | sh -s -- --install-dir /usr/local/bin --version "$VULNETIX_VERSION"
    - vulnesis auth verify
    - mkdir -p dist
  script:
    # malscan reads the bytes in node_modules, so install first.
    - npm ci
    - vulnesis scan --severity high --block-malware -o dist/results.sarif
    - vulnesis sca -o dist/sbom.cdx.json
  artifacts:
    when: always
    expire_in: 7 days
    paths:
      - dist/`

const pythonPipeline = `# .gitlab-ci.yml: Python project
stages:
  - security

vulnetix:
  stage: security
  image: python:3.12-alpine
  variables:
    VULNETIX_VERSION: latest
  before_script:
    - apk add --no-cache bash ca-certificates curl tar
    - curl -fsSL https://cli.vulnes.is/install.sh | sh -s -- --install-dir /usr/local/bin --version "$VULNETIX_VERSION"
    - vulnesis auth verify
    - mkdir -p dist
  script:
    - pip install --target .venv -r requirements.txt
    - vulnesis scan --severity high --block-malware -o dist/results.sarif
    - vulnesis secrets -o dist/secrets.sarif
  artifacts:
    when: always
    expire_in: 7 days
    paths:
      - dist/`
</script>

<template>
    <section
        class="gl-pipeline mk-section"
        data-band="cream"
    >
        <div class="mk-wrap">
            <div class="gl-pipeline__header">
                <p class="gl-pipeline__label mk-ey">GitLab CI/CD</p>
                <h2 class="gl-pipeline__heading mk-h2">Pipeline configuration</h2>
                <p class="gl-pipeline__sub mk-lede">
                    Integrate Vulnesis into your GitLab CI/CD pipelines to automate security scanning.
                    SAST, SCA, secrets, licenses, CBOM, and AIBOM are all subcommands of the one CLI, and each
                    uploads its findings automatically once the credential variables are set.
                </p>
            </div>

            <div class="gl-pipeline__content">
                <h3 class="gl-pipeline__section-title">Basic pipeline</h3>
                <p class="gl-pipeline__desc">
                    A minimal <code>.gitlab-ci.yml</code> that installs the Vulnesis CLI, verifies the
                    credential, and runs a gated scan. <code>artifacts:when: always</code> keeps the report
                    from the run that failed the gate.
                </p>
                <TutorialCodeBlock
                    :code="basicPipeline"
                    language="yaml"
                    filename=".gitlab-ci.yml"
                />

                <h3 class="gl-pipeline__section-title">Comprehensive security pipeline</h3>
                <p class="gl-pipeline__desc">
                    One job per subcommand, sharing a hidden <code>.vulnetix</code> base via <code>extends:</code>.
                    No third-party scanners to install. On GitLab Ultimate, add
                    <code>artifacts:reports:cyclonedx</code> and <code>artifacts:reports:sarif</code> to feed the
                    Security Dashboard.
                </p>
                <TutorialCodeBlock
                    :code="comprehensivePipeline"
                    language="yaml"
                    filename=".gitlab-ci.yml"
                />

                <h3 class="gl-pipeline__section-title">Go project</h3>
                <TutorialCodeBlock
                    :code="goPipeline"
                    language="yaml"
                    filename=".gitlab-ci.yml"
                />

                <h3 class="gl-pipeline__section-title">Node.js project</h3>
                <TutorialCodeBlock
                    :code="nodePipeline"
                    language="yaml"
                    filename=".gitlab-ci.yml"
                />

                <h3 class="gl-pipeline__section-title">Python project</h3>
                <TutorialCodeBlock
                    :code="pythonPipeline"
                    language="yaml"
                    filename=".gitlab-ci.yml"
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

.gl-pipeline__header {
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

.gl-pipeline__section-title {
    font-size: 16px;
    font-weight: 600;
    color: var(--vx-ink);
    margin: 32px 0 12px;

    &:first-child { margin-top: 0; }
}

.gl-pipeline__desc {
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
