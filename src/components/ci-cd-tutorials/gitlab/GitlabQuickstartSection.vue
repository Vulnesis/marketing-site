<script setup lang="ts">
import TutorialCodeBlock from '../TutorialCodeBlock.vue'
import { DOCS } from '@/shared/docs-links'

const quickStart = `stages:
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
    - vulnesis scan --severity high`

const componentInclude = `include:
  - component: $CI_SERVER_FQDN/myorg/vulnetix-ci/scan@1.0.0
    inputs:
      stage: test
      severity: high`

const variables = [
    { name: 'VULNETIX_ORG_ID', value: 'Organization UUID', masked: true },
    { name: 'VULNETIX_API_KEY', value: 'ApiKey hex digest', masked: true },
]

const predefined = [
    { name: 'CI_PROJECT_PATH', used: 'Project attribution' },
    { name: 'CI_PIPELINE_ID', used: 'Pipeline correlation' },
    { name: 'CI_COMMIT_SHA', used: 'Commit attribution' },
    { name: 'CI_MERGE_REQUEST_TARGET_BRANCH_NAME', used: 'Merge-request diffs' },
    { name: 'CI_SERVER_URL', used: 'Instance identification' },
]
</script>

<template>
    <section
        id="quickstart"
        class="gl-quickstart mk-section"
        data-band="cream"
    >
        <div class="mk-wrap">
            <div class="gl-quickstart__header">
                <p class="gl-quickstart__label mk-ey">GitLab CI/CD</p>
                <h2 class="gl-quickstart__heading mk-h2">Get started in one file</h2>
                <p class="gl-quickstart__sub mk-lede">
                    Install the CLI, verify the credential, scan. There is no <code>auth login</code> step:
                    CI/CD variables authenticate on their own and persist nothing on the runner.
                </p>
                <p class="gl-quickstart__notice">
                    Examples install the current CLI release rather than pinning one, and target GitLab 18.x.
                    Every YAML sample is validated against GitLab's published CI schema.
                    <a :href="DOCS.gitlabCi" target="_blank" rel="noopener noreferrer">Read the full guide</a>
                    or
                    <a href="https://github.com/Vulnesis/cli/issues/new" target="_blank" rel="noopener noreferrer">open an issue</a>
                    if these docs need our attention.
                </p>
            </div>

            <div class="gl-quickstart__content">
                <h3 class="gl-quickstart__section-title">Quick start</h3>
                <TutorialCodeBlock
                    :code="quickStart"
                    language="yaml"
                    filename=".gitlab-ci.yml"
                />

                <h3 class="gl-quickstart__section-title">Required CI/CD variables</h3>
                <p class="gl-quickstart__note">
                    Add these under <strong>Settings &rarr; CI/CD &rarr; Variables</strong>. Both are maskable:
                    a value need only be a single line, contain no spaces, and be at least 8 characters.
                </p>
                <div class="gl-quickstart__table-wrap">
                    <table class="gl-quickstart__table">
                        <thead>
                            <tr>
                                <th>Variable</th>
                                <th>Value</th>
                                <th>Masked + Protected</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr v-for="variable in variables" :key="variable.name">
                                <td><code>{{ variable.name }}</code></td>
                                <td>{{ variable.value }}</td>
                                <td>{{ variable.masked ? 'Yes' : 'No' }}</td>
                            </tr>
                        </tbody>
                    </table>
                </div>
                <p class="gl-quickstart__warn">
                    Do <strong>not</strong> name the ApiKey <code>VULNETIX_API_TOKEN</code>. That variable holds a
                    Bearer token and outranks every other credential source, so an ApiKey stored under it is sent as
                    a bearer credential and rejected.
                </p>

                <h3 class="gl-quickstart__section-title">Pipeline context is automatic</h3>
                <p class="gl-quickstart__note">
                    The CLI detects GitLab and reads the predefined variables itself. You never pass them.
                </p>
                <div class="gl-quickstart__table-wrap">
                    <table class="gl-quickstart__table">
                        <thead>
                            <tr>
                                <th>Read automatically</th>
                                <th>Used for</th>
                            </tr>
                        </thead>
                        <tbody>
                            <tr v-for="item in predefined" :key="item.name">
                                <td><code>{{ item.name }}</code></td>
                                <td>{{ item.used }}</td>
                            </tr>
                        </tbody>
                    </table>
                </div>

                <h3 class="gl-quickstart__section-title">Scale it across every project</h3>
                <p class="gl-quickstart__note">
                    Publish the pipeline once as a CI/CD Component (GitLab 17.0+) and every repository inherits it.
                </p>
                <TutorialCodeBlock
                    :code="componentInclude"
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

.gl-quickstart__header {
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

.gl-quickstart__section-title {
    font-size: 16px;
    font-weight: 600;
    color: var(--vx-ink);
    margin: 32px 0 12px;

    &:first-child { margin-top: 0; }
}

.gl-quickstart__notice {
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

.gl-quickstart__table-wrap {
    overflow-x: auto;
    margin-bottom: 24px;
    background: var(--vx-white);
    border: 1px solid mk.$hair-soft;
    border-radius: 14px;
}

.gl-quickstart__table {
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

// A warning: the sand-amber edge carries the state, the words "Do not" carry the meaning.
.gl-quickstart__warn {
    max-width: 72ch;
    margin: 0 0 8px;
    padding: 16px 20px;
    font-size: 14px;
    line-height: 1.6;
    color: var(--vx-ink);
    background: var(--vx-sand-30);
    border: 1px solid var(--vx-sand-amber);
    border-radius: 12px;

    strong { font-weight: 600; }

    code {
        font-family: mk.$mono;
        font-size: 0.88em;
        color: var(--vx-ink);
        background: var(--vx-ink-05);
        padding: 2px 6px;
        border-radius: 6px;
    }
}

.gl-quickstart__note {
    max-width: 72ch;
    font-size: 15px;
    line-height: 1.6;
    color: var(--vx-fg-muted);
    margin: 0 0 16px;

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
