<script setup lang="ts">
import TutorialCodeBlock from '../TutorialCodeBlock.vue'

const basicPipeline = `# azure-pipelines.yml
trigger:
  - main

pool:
  vmImage: 'ubuntu-latest'

steps:
  - task: GoTool@0
    inputs:
      version: '1.22'
    displayName: 'Install Go'

  - script: |
      go install github.com/vulnesis/cli@latest
      export PATH="$(go env GOPATH)/bin:\$PATH"
      vulnesis scan --severity high
    displayName: 'Install Vulnesis CLI and scan'
    env:
      VULNESIS_ORG_ID: $(VULNESIS_ORG_ID)

  - task: Bash@3
    displayName: 'Upload results to Vulnesis'
    inputs:
      targetType: inline
      script: |
        export PATH="$(go env GOPATH)/bin:\$PATH"
        vulnesis upload --file results/scan-results.sarif --format sarif
    env:
      VULNESIS_ORG_ID: $(VULNESIS_ORG_ID)`

const multiStagePipeline = `# azure-pipelines.yml: Multi-stage security pipeline
trigger:
  - main
  - develop

pool:
  vmImage: 'ubuntu-latest'

variables:
  - group: vulnetix-credentials

stages:
  - stage: SecurityScan
    displayName: 'Security scanning'
    jobs:
      - job: SAST
        displayName: 'SAST: Semgrep'
        steps:
          - task: UsePythonVersion@0
            inputs:
              versionSpec: '3.12'
          - script: |
              pip install semgrep
              semgrep --config=auto --sarif --output=$(Build.ArtifactStagingDirectory)/semgrep-results.sarif .
            displayName: 'Run Semgrep'
          - publish: $(Build.ArtifactStagingDirectory)/semgrep-results.sarif
            artifact: sast-results
            displayName: 'Publish SAST results'

      - job: SCA
        displayName: 'SCA: Syft SBOM'
        steps:
          - task: Bash@3
            displayName: 'Generate SBOM with Syft'
            inputs:
              targetType: inline
              script: |
                curl -sSfL https://raw.githubusercontent.com/anchore/syft/main/install.sh | sh -s -- -b /usr/local/bin
                syft dir:$(Build.SourcesDirectory) -o spdx-json=$(Build.ArtifactStagingDirectory)/sbom-spdx.json
          - publish: $(Build.ArtifactStagingDirectory)/sbom-spdx.json
            artifact: sca-results
            displayName: 'Publish SCA results'

      - job: Secrets
        displayName: 'Secrets: Gitleaks'
        steps:
          - task: Bash@3
            displayName: 'Run Gitleaks'
            inputs:
              targetType: inline
              script: |
                curl -sSfL https://github.com/gitleaks/gitleaks/releases/latest/download/gitleaks_8.18.0_linux_x64.tar.gz | tar -xz
                ./gitleaks detect --source=$(Build.SourcesDirectory) --report-format=sarif --report-path=$(Build.ArtifactStagingDirectory)/gitleaks-results.sarif || true
          - publish: $(Build.ArtifactStagingDirectory)/gitleaks-results.sarif
            artifact: secrets-results
            displayName: 'Publish secrets results'

  - stage: VulnetixUpload
    displayName: 'Upload to Vulnesis'
    dependsOn: SecurityScan
    jobs:
      - job: Upload
        displayName: 'Upload all scan results'
        steps:
          - task: GoTool@0
            inputs:
              version: '1.22'
          - script: |
              go install github.com/vulnesis/cli@latest
            displayName: 'Install Vulnesis CLI'

          - download: current
            artifact: sast-results
          - download: current
            artifact: sca-results
          - download: current
            artifact: secrets-results

          - task: Bash@3
            displayName: 'Upload SAST results'
            inputs:
              targetType: inline
              script: |
                export PATH="$(go env GOPATH)/bin:\$PATH"
                vulnesis upload --file $(Pipeline.Workspace)/sast-results/semgrep-results.sarif --format sarif
            env:
              VULNESIS_ORG_ID: $(VULNESIS_ORG_ID)

          - task: Bash@3
            displayName: 'Upload SCA results'
            inputs:
              targetType: inline
              script: |
                export PATH="$(go env GOPATH)/bin:\$PATH"
                vulnesis upload --file $(Pipeline.Workspace)/sca-results/sbom-spdx.json --format spdx
            env:
              VULNESIS_ORG_ID: $(VULNESIS_ORG_ID)

          - task: Bash@3
            displayName: 'Upload secrets results'
            inputs:
              targetType: inline
              script: |
                export PATH="$(go env GOPATH)/bin:\$PATH"
                vulnesis upload --file $(Pipeline.Workspace)/secrets-results/gitleaks-results.sarif --format sarif
            env:
              VULNESIS_ORG_ID: $(VULNESIS_ORG_ID)`
</script>

<template>
    <section
        class="az-pipeline mk-section"
        data-band="cream"
    >
        <div class="mk-wrap">
            <div class="az-pipeline__header">
                <p class="az-pipeline__label mk-ey">Azure DevOps</p>
                <h2 class="az-pipeline__heading mk-h2">Pipeline configuration</h2>
                <p class="az-pipeline__sub mk-lede">
                    Integrate Vulnesis into Azure DevOps Pipelines with <code>Bash@3</code> tasks.
                    Run SAST, SCA, and secrets scanning in parallel jobs, publish artifacts, then upload
                    everything to Vulnesis in a dedicated stage.
                </p>
            </div>

            <div class="az-pipeline__content">
                <h3 class="az-pipeline__section-title">Basic pipeline</h3>
                <p class="az-pipeline__desc">
                    A minimal <code>azure-pipelines.yml</code> that installs the Vulnesis CLI,
                    runs a scan, and uploads results using <code>Bash@3</code> tasks.
                </p>
                <TutorialCodeBlock
                    :code="basicPipeline"
                    language="yaml"
                    filename="azure-pipelines.yml"
                />

                <h3 class="az-pipeline__section-title">Multi-stage security pipeline</h3>
                <p class="az-pipeline__desc">
                    A full pipeline with a <code>SecurityScan</code> stage running Semgrep, Syft, and Gitleaks
                    as parallel jobs. Results are published as pipeline artifacts and uploaded to Vulnesis
                    in a second stage.
                </p>
                <TutorialCodeBlock
                    :code="multiStagePipeline"
                    language="yaml"
                    filename="azure-pipelines.yml"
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

.az-pipeline__header {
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

.az-pipeline__section-title {
    font-size: 16px;
    font-weight: 600;
    color: var(--vx-ink);
    margin: 32px 0 12px;

    &:first-child { margin-top: 0; }
}

.az-pipeline__desc {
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
