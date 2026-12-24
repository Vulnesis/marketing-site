<script setup lang="ts">
import TutorialCodeBlock from '../TutorialCodeBlock.vue'

// There is no published Vulnesis container image. Every example installs the
// CLI into a standard base image at run time, which is what actually works.
const INSTALL = 'curl -fsSL https://cli.vulnes.is/install.sh | sh'

const basicScan = `# Install the CLI into a throwaway container and scan the mounted workspace
docker run --rm \\
  -v "$(pwd):/workspace" -w /workspace \\
  -e VULNESIS_ORG_ID -e VULNESIS_API_KEY \\
  alpine:3.20 sh -c '
    apk add --no-cache bash ca-certificates curl tar &&
    ${INSTALL} &&
    vulnesis auth verify &&
    vulnesis scan --severity high'`

const uploadReport = `# Push a report produced by some other tool into Vulnesis
docker run --rm \\
  -v "$(pwd)/reports:/reports" \\
  -e VULNESIS_ORG_ID -e VULNESIS_API_KEY \\
  alpine:3.20 sh -c '
    apk add --no-cache ca-certificates curl tar &&
    ${INSTALL} &&
    vulnesis upload --file /reports/semgrep.sarif --format sarif'`

const multiStep = `#!/bin/bash
# Build the image once, reuse it for every step.
cat > Dockerfile.vulnetix <<'EOF'
FROM alpine:3.20
RUN apk add --no-cache bash ca-certificates curl git tar \\
 && curl -fsSL https://cli.vulnes.is/install.sh | sh
WORKDIR /workspace
EOF

docker build -f Dockerfile.vulnetix -t vulnetix-local .

run() {
  docker run --rm \\
    -v "$(pwd):/workspace" -w /workspace \\
    -e VULNESIS_ORG_ID -e VULNESIS_API_KEY \\
    vulnetix-local "$@"
}

# Step 1: the CLI's own scans. Each uploads its findings automatically.
run vulnesis auth verify
run vulnesis scan --severity high -o dist/results.sarif
run vulnesis sca -o dist/sbom.cdx.json

# Step 2: push a genuinely third-party artifact
run vulnesis upload --file reports/trivy.sarif --format sarif`

const composeExample = `services:
  vulnetix:
    image: alpine:3.20
    volumes:
      - .:/workspace
    working_dir: /workspace
    read_only: true
    tmpfs:
      - /tmp:noexec,nosuid,size=64m
    environment:
      - VULNESIS_ORG_ID=\${VULNESIS_ORG_ID}
      - VULNESIS_API_KEY=\${VULNESIS_API_KEY}
    command:
      - sh
      - -c
      - |
        apk add --no-cache bash ca-certificates curl tar
        ${INSTALL}
        vulnesis auth verify
        vulnesis scan --severity high`
</script>

<template>
    <section
        class="docker-usage mk-section"
        data-band="cream"
    >
        <div class="mk-wrap">
            <div class="docker-usage__header">
                <p class="docker-usage__label mk-ey">Docker</p>
                <h2 class="docker-usage__heading mk-h2">Run Vulnesis in Docker</h2>
                <p class="docker-usage__sub mk-lede">
                    There is no published Vulnesis image. Install the CLI into a standard base image
                    at run time, or bake it into an image of your own once and reuse that. Mount your
                    workspace as a volume and pass credentials through the environment, never a layer.
                </p>
            </div>

            <div class="docker-usage__content">
                <h3 class="docker-usage__section-title">Basic scan with volume mounts</h3>
                <p class="docker-usage__desc">
                    Mount your project directory to <code>/workspace</code> and a reports directory
                    to <code>/reports</code>. Pass your org ID via the <code>VULNESIS_ORG_ID</code>
                    environment variable.
                </p>
                <TutorialCodeBlock
                    :code="basicScan"
                    language="bash"
                    filename="docker run"
                />

                <h3 class="docker-usage__section-title">Upload a specific file</h3>
                <p class="docker-usage__desc">
                    If you already have reports from other tools, upload them directly. Use the
                    <code>--format</code> flag to specify the report type (sarif, cyclonedx, spdx, openvex, csaf_vex).
                </p>
                <TutorialCodeBlock
                    :code="uploadReport"
                    language="bash"
                    filename="docker run"
                />

                <h3 class="docker-usage__section-title">Multi-step workflow</h3>
                <p class="docker-usage__desc">
                    Run the scan in one container and upload reports in separate containers.
                    The shared <code>reports</code> volume persists between runs.
                </p>
                <TutorialCodeBlock
                    :code="multiStep"
                    language="bash"
                    filename="scan-and-upload.sh"
                />

                <h3 class="docker-usage__section-title">Docker Compose for development</h3>
                <p class="docker-usage__desc">
                    Use Docker Compose to define scan and upload as separate services.
                    The upload service waits for the scan to complete before running.
                </p>
                <TutorialCodeBlock
                    :code="composeExample"
                    language="yaml"
                    filename="docker-compose.yml"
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

.docker-usage__header {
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

.docker-usage__section-title {
    font-size: 16px;
    font-weight: 600;
    color: var(--vx-ink);
    margin: 32px 0 12px;

    &:first-child { margin-top: 0; }
}

.docker-usage__desc {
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
