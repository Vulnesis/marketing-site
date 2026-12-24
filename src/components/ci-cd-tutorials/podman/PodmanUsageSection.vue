<script setup lang="ts">
import TutorialCodeBlock from '../TutorialCodeBlock.vue'

// No published Vulnesis image exists; the CLI is installed into a standard
// base image. :Z relabels the mount for SELinux, which is the whole reason to
// reach for Podman on RHEL-family hosts.
const INSTALL = 'curl -fsSL https://cli.vulnes.is/install.sh | sh'

const rootlessScan = `# Rootless Podman scan with an SELinux-relabelled mount
podman run --rm \\
  -v "$(pwd):/workspace:Z" -w /workspace \\
  -e VULNESIS_ORG_ID -e VULNESIS_API_KEY \\
  alpine:3.20 sh -c '
    apk add --no-cache bash ca-certificates curl tar &&
    ${INSTALL} &&
    vulnesis auth verify &&
    vulnesis scan --severity high'`

const uploadReport = `# Push a third-party report into Vulnesis
podman run --rm \\
  -v "$(pwd)/reports:/reports:Z" \\
  -e VULNESIS_ORG_ID -e VULNESIS_API_KEY \\
  alpine:3.20 sh -c '
    apk add --no-cache ca-certificates curl tar &&
    ${INSTALL} &&
    vulnesis upload --file /reports/results.sarif --format sarif'`

const cicdPipeline = `#!/bin/bash
# Podman in CI/CD (Jenkins, GitLab Runner). No daemon, no root.
# Build once so each step does not re-download the CLI.
cat > Containerfile <<'EOF'
FROM alpine:3.20
RUN apk add --no-cache bash ca-certificates curl git tar \\
 && curl -fsSL https://cli.vulnes.is/install.sh | sh
WORKDIR /workspace
EOF

podman build -f Containerfile -t vulnetix-local .

run() {
  podman run --rm \\
    -v "$(pwd):/workspace:Z" -w /workspace \\
    -e VULNESIS_ORG_ID -e VULNESIS_API_KEY \\
    vulnetix-local "$@"
}

run vulnesis auth verify

# The CLI's own scans; each uploads its findings automatically.
run vulnesis scan --severity high -o dist/results.sarif
run vulnesis sca -o dist/sbom.cdx.json

# A genuinely third-party artifact still goes through upload.
run vulnesis upload --file reports/trivy.sarif --format sarif`
</script>

<template>
    <section
        class="podman-usage mk-section"
        data-band="cream"
    >
        <div class="mk-wrap">
            <div class="podman-usage__header">
                <p class="podman-usage__label mk-ey">Podman</p>
                <h2 class="podman-usage__heading mk-h2">Rootless containers with Podman</h2>
                <p class="podman-usage__sub mk-lede">
                    Run Vulnesis CLI with Podman for daemonless, rootless container execution.
                    Podman provides enhanced security defaults and works as a drop-in
                    replacement for Docker.
                </p>
            </div>

            <div class="podman-usage__content">
                <h3 class="podman-usage__section-title">Rootless scan with SELinux labels</h3>
                <p class="podman-usage__desc">
                    The <code>:Z</code> suffix on volume mounts applies the correct SELinux
                    context labels, allowing the container to read and write files on
                    SELinux-enabled hosts (Fedora, RHEL, CentOS). On systems without
                    SELinux, the <code>:Z</code> flag is safely ignored.
                </p>
                <TutorialCodeBlock
                    :code="rootlessScan"
                    language="bash"
                    filename="podman run"
                />

                <h3 class="podman-usage__section-title">Upload reports</h3>
                <TutorialCodeBlock
                    :code="uploadReport"
                    language="bash"
                    filename="podman run"
                />

                <div class="podman-usage__note">
                    <strong>Docker vs Podman:</strong> The main difference for volume mounts is the
                    <code>:Z</code> flag. Docker ignores SELinux contexts by default, while Podman
                    respects them. If you are migrating from Docker, add <code>:Z</code> to each
                    <code>-v</code> mount to avoid permission errors on SELinux systems.
                </div>

                <h3 class="podman-usage__section-title">Podman in CI/CD environments</h3>
                <p class="podman-usage__desc">
                    Podman runs without a daemon, making it ideal for CI/CD runners where
                    Docker-in-Docker is not available. Most CI environments that support
                    containers can use Podman directly.
                </p>
                <TutorialCodeBlock
                    :code="cicdPipeline"
                    language="bash"
                    filename="ci-scan.sh"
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

.podman-usage__header {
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

.podman-usage__section-title {
    font-size: 16px;
    font-weight: 600;
    color: var(--vx-ink);
    margin: 32px 0 12px;

    &:first-child { margin-top: 0; }
}

.podman-usage__desc {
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

.podman-usage__note {
    max-width: 72ch;
    margin: 0 0 32px;
    padding: 16px 20px;
    font-size: 14px;
    line-height: 1.6;
    color: var(--vx-fg-muted);
    background: var(--vx-white);
    border: 1px solid mk.$hair-soft;
    border-radius: 12px;

    strong { color: var(--vx-ink); }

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
