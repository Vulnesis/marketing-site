<script setup lang="ts">
import TutorialCodeBlock from '../TutorialCodeBlock.vue'

const componentPipeline = `# .gitlab-ci.yml: inherit the org-wide setup (GitLab 17.0+)
include:
  - component: $CI_SERVER_FQDN/myorg/vulnetix-ci/scan@1.0.0
    inputs:
      stage: test
      severity: high

  - component: $CI_SERVER_FQDN/myorg/vulnetix-ci/bom@1.0.0
    inputs:
      stage: test
      fail_on: quantum-vulnerable`

const includeProjectPipeline = `# .gitlab-ci.yml: include: project (any GitLab version)
include:
  - project: myorg/ci-templates
    ref: v1.0.0        # a tag, never a branch
    file:
      - /vulnetix/base.yml
      - /vulnetix/scan.yml

variables:
  VULNETIX_SEVERITY: critical   # tighten the gate for this project only

# Redeclaring a job merges into it. Only the stage changes; the script,
# image and artifacts from the template remain.
vulnetix-sca:
  stage: verify`

const parallelMatrixPipeline = `# .gitlab-ci.yml: every scan in parallel
stages:
  - security

vulnetix:
  stage: security
  image: alpine:3.20
  variables:
    VULNETIX_VERSION: latest
  parallel:
    matrix:
      - SCAN: sca
        OUT: dist/sbom.cdx.json
        OUT_FLAG: '-o'
      - SCAN: secrets
        OUT: dist/secrets.sarif
        OUT_FLAG: '-o'
      - SCAN: cbom
        OUT: dist/cbom.cdx.json
        OUT_FLAG: '--output-file'
      - SCAN: aibom
        OUT: dist/aibom.cdx.json
        OUT_FLAG: '--output-file'
  before_script:
    - apk add --no-cache bash ca-certificates curl tar
    - curl -fsSL https://cli.vulnes.is/install.sh | sh -s -- --install-dir /usr/local/bin --version "$VULNETIX_VERSION"
    - vulnesis auth verify
    - mkdir -p dist
  script:
    - vulnetix "$SCAN" "$OUT_FLAG" "$OUT"
  artifacts:
    when: always
    expire_in: 7 days
    name: "vulnetix-$SCAN-$CI_COMMIT_SHORT_SHA"
    paths:
      - dist/`

const releasePipeline = `# .gitlab-ci.yml: attach artifacts to a GitLab Release
# release:assets:links takes a URL, not a local path, so the files are
# published to the generic package registry first.
stages:
  - publish
  - release

variables:
  PACKAGE_NAME: vulnetix-artifacts

publish:
  stage: publish
  image: alpine:3.20
  rules:
    - if: $CI_COMMIT_TAG
  needs:
    - job: vulnetix
      artifacts: true
  before_script:
    - apk add --no-cache curl ca-certificates
  script:
    - |
      for f in dist/*; do
        [ -e "$f" ] || continue
        curl --fail-with-body --location \\
          --header "JOB-TOKEN: \${CI_JOB_TOKEN}" \\
          --upload-file "$f" \\
          "\${CI_API_V4_URL}/projects/\${CI_PROJECT_ID}/packages/generic/\${PACKAGE_NAME}/\${CI_COMMIT_TAG}/$(basename "$f")"
      done

# release-cli is deprecated as of GitLab 18.0; the glab image replaces it.
release:
  stage: release
  image: registry.gitlab.com/gitlab-org/cli:latest
  rules:
    - if: $CI_COMMIT_TAG
  needs:
    - job: publish
  script:
    - echo "Creating release $CI_COMMIT_TAG"
  release:
    tag_name: $CI_COMMIT_TAG
    name: "Release $CI_COMMIT_TAG"
    description: "Security artifacts for $CI_COMMIT_TAG."
    assets:
      links:
        - name: sbom.cdx.json
          url: "\${CI_API_V4_URL}/projects/\${CI_PROJECT_ID}/packages/generic/\${PACKAGE_NAME}/\${CI_COMMIT_TAG}/sbom.cdx.json"
          link_type: package`

const mergeRequestPipeline = `# .gitlab-ci.yml: merge request integration
stages:
  - security

vulnetix-mr:
  stage: security
  image: alpine:3.20
  variables:
    VULNETIX_VERSION: latest
  rules:
    - if: $CI_PIPELINE_SOURCE == "merge_request_event"
  before_script:
    - apk add --no-cache bash ca-certificates curl tar
    - curl -fsSL https://cli.vulnes.is/install.sh | sh -s -- --install-dir /usr/local/bin --version "$VULNETIX_VERSION"
    - vulnesis auth verify
    - mkdir -p dist
  script:
    # The CLI reads CI_MERGE_REQUEST_* itself, so findings are scoped to the
    # merge request without any extra flags.
    - vulnesis scan --severity high -o dist/results.sarif
  # allow_failure surfaces the gate as a warning instead of blocking the merge.
  allow_failure: true
  artifacts:
    when: always
    expire_in: 7 days
    paths:
      - dist/results.sarif`

const airGappedPipeline = `# .gitlab-ci.yml: air-gapped / self-hosted runners
stages:
  - security

vulnetix:
  stage: security
  tags:
    - self-hosted
    - security-scanner
  # Mirror the CLI image into your internal registry; no egress at job time.
  image: $CI_REGISTRY/tools/vulnetix-cli:v3
  variables:
    VULNETIX_API_URL: "https://vulnetix.internal.corp/api"
  script:
    - vulnesis auth verify --base-url "$VULNETIX_API_URL"
    - vulnesis scan --severity high -o dist/results.sarif
  artifacts:
    when: always
    expire_in: 7 days
    paths:
      - dist/results.sarif`
</script>

<template>
    <section
        class="gl-advanced mk-section"
        data-band="cream"
    >
        <div class="mk-wrap">
            <div class="gl-advanced__header">
                <p class="gl-advanced__label mk-ey">Advanced configuration</p>
                <h2 class="gl-advanced__heading mk-h2">Enterprise &amp; advanced GitLab workflows</h2>
            </div>

            <div class="gl-advanced__content">
                <h3 class="gl-advanced__section-title">One base setup, inherited by every project</h3>
                <p class="gl-advanced__desc">
                    Publish the pipeline once as a versioned CI/CD Component (generally available in GitLab 17.0)
                    and every repository inherits it. Pin an exact version:
                    <code>@main</code> re-resolves on every pipeline, so a change to the component silently
                    changes every project that references it.
                </p>
                <TutorialCodeBlock
                    :code="componentPipeline"
                    language="yaml"
                    filename=".gitlab-ci.yml"
                />

                <h3 class="gl-advanced__section-title">Self-managed below 17.0</h3>
                <p class="gl-advanced__desc">
                    Where the CI/CD Catalog is not available, <code>include: project:</code> with
                    <code>extends:</code> does the same job. Reference a tag, never a branch, or every downstream
                    pipeline changes the moment someone merges.
                </p>
                <TutorialCodeBlock
                    :code="includeProjectPipeline"
                    language="yaml"
                    filename=".gitlab-ci.yml"
                />

                <h3 class="gl-advanced__section-title">Every scan in parallel</h3>
                <p class="gl-advanced__desc">
                    <code>parallel:matrix</code> gives each subcommand its own job and its own log. Note the
                    <code>OUT_FLAG</code>: <code>sca</code> and <code>secrets</code> take <code>-o</code>, while
                    <code>cbom</code> and <code>aibom</code> take <code>--output-file</code>.
                </p>
                <TutorialCodeBlock
                    :code="parallelMatrixPipeline"
                    language="yaml"
                    filename=".gitlab-ci.yml"
                />

                <h3 class="gl-advanced__section-title">Attach artifacts to a GitLab Release</h3>
                <p class="gl-advanced__desc">
                    Unlike <code>gh release upload</code>, GitLab's <code>release:assets:links</code> takes a URL,
                    never a local path. Publish to the generic package registry first, then link it.
                    <code>release-cli</code> is deprecated as of GitLab 18.0.
                </p>
                <TutorialCodeBlock
                    :code="releasePipeline"
                    language="yaml"
                    filename=".gitlab-ci.yml"
                />

                <h3 class="gl-advanced__section-title">Merge request integration</h3>
                <p class="gl-advanced__desc">
                    The CLI reads <code>CI_MERGE_REQUEST_*</code> itself, so findings are scoped to the merge
                    request with no extra flags. Use <code>allow_failure: true</code> to surface a breached gate
                    as a warning rather than blocking the merge.
                </p>
                <TutorialCodeBlock
                    :code="mergeRequestPipeline"
                    language="yaml"
                    filename=".gitlab-ci.yml"
                />

                <h3 class="gl-advanced__section-title">Air-gapped &amp; self-hosted runners</h3>
                <p class="gl-advanced__desc">
                    Without egress, mirror the CLI image into your internal registry rather than curling the
                    install script at job time, point <code>--base-url</code> at your Vulnesis instance, and tag
                    jobs to the runners that carry the tooling.
                </p>
                <TutorialCodeBlock
                    :code="airGappedPipeline"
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

.gl-advanced__header {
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

.gl-advanced__section-title {
    font-size: 16px;
    font-weight: 600;
    color: var(--vx-ink);
    margin: 32px 0 12px;

    &:first-child { margin-top: 0; }
}

.gl-advanced__desc {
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
