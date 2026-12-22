<script setup lang="ts">
import TutorialCodeBlock from '../TutorialCodeBlock.vue'

const keyVaultPipeline = `# azure-pipelines.yml: Azure Key Vault integration
trigger:
  - main

pool:
  vmImage: 'ubuntu-latest'

variables:
  - group: vulnetix-credentials
  - name: keyVaultName
    value: 'my-security-vault'

stages:
  - stage: SecurityScan
    displayName: 'Security scan with Key Vault secrets'
    jobs:
      - job: Scan
        steps:
          - task: AzureKeyVault@2
            displayName: 'Fetch secrets from Key Vault'
            inputs:
              azureSubscription: 'MyAzureServiceConnection'
              KeyVaultName: $(keyVaultName)
              SecretsFilter: 'VulnetixOrgId,VulnetixApiKey'
              RunAsPreJob: true

          - task: GoTool@0
            inputs:
              version: '1.22'

          - script: |
              go install github.com/vulnesis/cli@latest
            displayName: 'Install Vulnesis CLI'

          - script: |
              pip install semgrep
              semgrep --config=auto --sarif --output=sast.sarif .
            displayName: 'Run Semgrep SAST'

          - script: |
              curl -sSfL https://raw.githubusercontent.com/anchore/syft/main/install.sh | sh -s -- -b /usr/local/bin
              syft dir:. -o spdx-json=sbom.json
            displayName: 'Generate SBOM with Syft'

          - task: Bash@3
            displayName: 'Upload results to Vulnesis'
            inputs:
              targetType: inline
              script: |
                export PATH="$(go env GOPATH)/bin:\$PATH"
                vulnesis upload --file sast.sarif --format sarif
                vulnesis upload --file sbom.json --format spdx
            env:
              VULNETIX_ORG_ID: $(VulnetixOrgId)
              VULNETIX_API_KEY: $(VulnetixApiKey)`

const reusableTemplate = `# templates/vulnetix.yml: Reusable template
parameters:
  - name: scanType
    type: string
    default: 'full'
    values:
      - 'sast'
      - 'sca'
      - 'secrets'
      - 'full'
  - name: uploadResults
    type: boolean
    default: true

steps:
  - task: GoTool@0
    inputs:
      version: '1.22'
    displayName: 'Install Go'

  - script: |
      go install github.com/vulnesis/cli@latest
    displayName: 'Install Vulnesis CLI'

  - \${{ if or(eq(parameters.scanType, 'sast'), eq(parameters.scanType, 'full')) }}:
    - script: |
        pip install semgrep
        semgrep --config=auto --sarif --output=sast-results.sarif .
      displayName: 'SAST: Semgrep'

  - \${{ if or(eq(parameters.scanType, 'sca'), eq(parameters.scanType, 'full')) }}:
    - script: |
        curl -sSfL https://raw.githubusercontent.com/anchore/syft/main/install.sh | sh -s -- -b /usr/local/bin
        syft dir:. -o spdx-json=sbom-results.json
      displayName: 'SCA: Syft SBOM'

  - \${{ if or(eq(parameters.scanType, 'secrets'), eq(parameters.scanType, 'full')) }}:
    - script: |
        curl -sSfL https://github.com/gitleaks/gitleaks/releases/latest/download/gitleaks_8.18.0_linux_x64.tar.gz | tar -xz
        ./gitleaks detect --source=. --report-format=sarif --report-path=secrets-results.sarif || true
      displayName: 'Secrets: Gitleaks'

  - \${{ if eq(parameters.uploadResults, true) }}:
    - task: Bash@3
      displayName: 'Upload results to Vulnesis'
      inputs:
        targetType: inline
        script: |
          export PATH="$(go env GOPATH)/bin:\$PATH"
          for f in sast-results.sarif secrets-results.sarif; do
            [ -f "\$f" ] && vulnesis upload --file "\$f" --format sarif
          done
          [ -f "sbom-results.json" ] && vulnesis upload --file sbom-results.json --format spdx
      env:
        VULNETIX_ORG_ID: $(VULNETIX_ORG_ID)`

const templateUsage = `# azure-pipelines.yml: Using the reusable template
trigger:
  - main

pool:
  vmImage: 'ubuntu-latest'

variables:
  - group: vulnetix-credentials

stages:
  - stage: SecurityFull
    displayName: 'Full security scan'
    jobs:
      - job: FullScan
        steps:
          - checkout: self
          - template: templates/vulnetix.yml
            parameters:
              scanType: 'full'
              uploadResults: true

  - stage: SastOnly
    displayName: 'SAST only (PRs)'
    condition: eq(variables['Build.Reason'], 'PullRequest')
    jobs:
      - job: SastScan
        steps:
          - checkout: self
          - template: templates/vulnetix.yml
            parameters:
              scanType: 'sast'
              uploadResults: true`

const crossPlatformPipeline = `# azure-pipelines.yml: Cross-platform matrix builds
trigger:
  - main

variables:
  - group: vulnetix-credentials

strategy:
  matrix:
    Linux:
      vmImage: 'ubuntu-latest'
      platform: 'linux'
    Windows:
      vmImage: 'windows-latest'
      platform: 'windows'
    macOS:
      vmImage: 'macos-latest'
      platform: 'macos'

pool:
  vmImage: $(vmImage)

steps:
  - task: GoTool@0
    inputs:
      version: '1.22'
    displayName: 'Install Go'

  - script: |
      go install github.com/vulnesis/cli@latest
    displayName: 'Install Vulnesis CLI'

  # SAST scan (cross-platform compatible)
  - script: |
      pip install semgrep
      semgrep --config=auto --sarif --output=sast-$(platform).sarif .
    displayName: 'SAST: Semgrep ($(platform))'

  # SCA scan
  - task: Bash@3
    displayName: 'SCA: Syft SBOM ($(platform))'
    condition: eq(variables.platform, 'linux')
    inputs:
      targetType: inline
      script: |
        curl -sSfL https://raw.githubusercontent.com/anchore/syft/main/install.sh | sh -s -- -b /usr/local/bin
        syft dir:. -o spdx-json=sbom-$(platform).json

  # Upload platform-specific results
  - task: Bash@3
    displayName: 'Upload results to Vulnesis'
    inputs:
      targetType: inline
      script: |
        export PATH="$(go env GOPATH)/bin:\$PATH"
        vulnesis upload --file sast-$(platform).sarif --format sarif
        if [ -f "sbom-$(platform).json" ]; then
          vulnesis upload --file sbom-$(platform).json --format spdx
        fi
    env:
      VULNETIX_ORG_ID: $(VULNETIX_ORG_ID)`
</script>

<template>
    <section
        class="az-advanced mk-section"
        data-band="cream"
    >
        <div class="mk-wrap">
            <div class="az-advanced__header">
                <p class="az-advanced__label mk-ey">Advanced configuration</p>
                <h2 class="az-advanced__heading mk-h2">Enterprise &amp; advanced Azure workflows</h2>
            </div>

            <div class="az-advanced__content">
                <h3 class="az-advanced__section-title">Azure Key Vault integration</h3>
                <p class="az-advanced__desc">
                    Securely manage Vulnesis credentials using Azure Key Vault. The <code>AzureKeyVault@2</code>
                    task fetches secrets at pipeline runtime, keeping sensitive values out of variable groups
                    and repository configuration.
                </p>
                <TutorialCodeBlock
                    :code="keyVaultPipeline"
                    language="yaml"
                    filename="azure-pipelines.yml"
                />

                <h3 class="az-advanced__section-title">Reusable templates</h3>
                <p class="az-advanced__desc">
                    Extract the Vulnesis scanning logic into a reusable template. Teams across your organization
                    can reference the same <code>templates/vulnetix.yml</code> with parameters for scan type
                    and upload behaviour.
                </p>
                <TutorialCodeBlock
                    :code="reusableTemplate"
                    language="yaml"
                    filename="templates/vulnetix.yml"
                />

                <h3 class="az-advanced__section-title">Using the template</h3>
                <TutorialCodeBlock
                    :code="templateUsage"
                    language="yaml"
                    filename="azure-pipelines.yml"
                />

                <h3 class="az-advanced__section-title">Cross-platform matrix builds</h3>
                <p class="az-advanced__desc">
                    Run security scans across Linux, Windows, and macOS agents simultaneously. Each platform
                    produces its own SAST results and uploads them to Vulnesis with platform-specific labels.
                </p>
                <TutorialCodeBlock
                    :code="crossPlatformPipeline"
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

.az-advanced__header {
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

.az-advanced__section-title {
    font-size: 16px;
    font-weight: 600;
    color: var(--vx-ink);
    margin: 32px 0 12px;

    &:first-child { margin-top: 0; }
}

.az-advanced__desc {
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
