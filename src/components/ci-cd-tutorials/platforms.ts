export interface CiCdPlatformMeta {
    name: string
    slug: string
    routeSlug: string
    icon: string
    tier: 'primary' | 'secondary'
    tagline: string
    description: string
    keywords: string
    configFileName: string
    configLanguage: string
    basicPipelineSnippet: string
}

export const platforms: CiCdPlatformMeta[] = [
    {
        name: 'GitHub Actions',
        slug: 'github',
        routeSlug: 'github-actions',
        icon: '/icons/tools/github.svg',
        tier: 'primary',
        tagline: 'Native GitHub Action with automatic artifact collection',
        description: 'Integrate Vulnesis into GitHub Actions with the native GitHub Action, automatic workflow artifact upload, and native SCA scanning. SARIF, CycloneDX, SPDX support.',
        keywords: 'GitHub Actions, Vulnesis CLI, GitHub Action, SARIF upload, CycloneDX, SPDX, vulnerability scanning, CI/CD security, DevSecOps',
        configFileName: '.github/workflows/vulnetix.yml',
        configLanguage: 'yaml',
        basicPipelineSnippet: `name: Vulnesis
on:
  push:
    branches: [ main ]
  pull_request:
    branches: [ main ]
permissions:
  contents: read
jobs:
  vulnetix:
    runs-on: ubuntu-latest
    steps:
    - uses: actions/checkout@v5
    - uses: actions/setup-go@v6
      with:
        go-version: stable
    - uses: Vulnesis/cli@v0.0.1
      with:
        org-id: \${{ secrets.VULNESIS_ORG_ID }}
        api-key: \${{ secrets.VULNESIS_API_KEY }}`,
    },
    {
        name: 'GitLab CI/CD',
        slug: 'gitlab',
        routeSlug: 'gitlab-ci',
        icon: '/icons/tools/gitlab.svg',
        tier: 'primary',
        tagline: 'Integrate security scanning into GitLab CI/CD pipelines',
        description: 'Step-by-step guide to integrating Vulnesis CLI into GitLab CI/CD pipelines. Upload SARIF, CycloneDX, SPDX reports and run native SCA scans.',
        keywords: 'GitLab CI/CD, Vulnesis CLI, .gitlab-ci.yml, SARIF upload, vulnerability scanning, security pipeline, DevSecOps',
        configFileName: '.gitlab-ci.yml',
        configLanguage: 'yaml',
        basicPipelineSnippet: `stages:
  - security

vulnetix:
  stage: security
  image: alpine:3.20
  variables:
    VULNESIS_VERSION: latest
  before_script:
    - apk add --no-cache bash ca-certificates curl tar
    - curl -fsSL https://cli.vulnes.is/install.sh | sh -s -- --install-dir /usr/local/bin --version "$VULNESIS_VERSION"
  script:
    - vulnesis auth verify
    - vulnesis scan --severity high`,
    },
    {
        name: 'Bitbucket Pipelines',
        slug: 'bitbucket',
        routeSlug: 'bitbucket-pipelines',
        icon: '/icons/tools/bitbucket.svg',
        tier: 'primary',
        tagline: 'Add vulnerability scanning to Bitbucket Pipelines',
        description: 'Integrate Vulnesis CLI into Bitbucket Pipelines for automated security scanning. Upload SARIF, CycloneDX, SPDX reports from any security tool.',
        keywords: 'Bitbucket Pipelines, Vulnesis CLI, bitbucket-pipelines.yml, SARIF upload, vulnerability scanning, Atlassian, DevSecOps',
        configFileName: 'bitbucket-pipelines.yml',
        configLanguage: 'yaml',
        basicPipelineSnippet: `image: alpine:latest

pipelines:
  default:
    - step:
        name: Vulnesis Security Scan
        script:
          - apk add --no-cache curl
          - curl -fsSL https://cli.vulnes.is/install.sh | sh
          - export PATH=$PATH:$HOME/.local/bin
          - vulnesis auth verify
          - vulnesis scan --severity high`,
    },
    {
        name: 'Azure DevOps',
        slug: 'azuredevops',
        routeSlug: 'azure-devops',
        icon: '/icons/tools/azuredevops.svg',
        tier: 'primary',
        tagline: 'Enterprise-grade security scanning for Azure Pipelines',
        description: 'Integrate Vulnesis CLI into Azure DevOps Pipelines with Key Vault secrets, multi-stage pipelines, and cross-platform builds. SARIF, CycloneDX, SPDX support.',
        keywords: 'Azure DevOps, Azure Pipelines, Vulnesis CLI, SARIF upload, vulnerability scanning, enterprise security, DevSecOps',
        configFileName: 'azure-pipelines.yml',
        configLanguage: 'yaml',
        basicPipelineSnippet: `trigger:
  branches:
    include:
    - main

pool:
  vmImage: 'ubuntu-latest'

steps:
- task: Bash@3
  displayName: 'Install Vulnesis'
  inputs:
    targetType: 'inline'
    script: |
      curl -fsSL https://cli.vulnes.is/install.sh | sh
      export PATH=$PATH:$HOME/.local/bin
      vulnesis auth verify
      vulnesis scan --severity high
  env:
    VULNESIS_ORG_ID: $(VULNESIS_ORG_ID)`,
    },
    {
        name: 'Jenkins',
        slug: 'jenkins',
        routeSlug: 'jenkins',
        icon: '/icons/tools/jenkins.svg',
        tier: 'primary',
        tagline: 'Flexible security scanning for Jenkins pipelines',
        description: 'Integrate Vulnesis CLI into Jenkins declarative and scripted pipelines. Upload SARIF, CycloneDX, SPDX security reports for centralized vulnerability management.',
        keywords: 'Jenkins, Jenkinsfile, Vulnesis CLI, SARIF upload, vulnerability scanning, pipeline security, DevSecOps',
        configFileName: 'Jenkinsfile',
        configLanguage: 'groovy',
        basicPipelineSnippet: `pipeline {
    agent any
    environment {
        VULNESIS_ORG_ID = credentials('vulnetix-org-id')
    }
    stages {
        stage('Security Scan') {
            steps {
                sh '''
                    curl -fsSL https://cli.vulnes.is/install.sh | sh
                    export PATH=$PATH:$HOME/.local/bin
                    vulnesis auth verify
                    vulnesis scan --severity high
                '''
            }
        }
    }
}`,
    },
    {
        name: 'Docker',
        slug: 'docker',
        routeSlug: 'docker',
        icon: '/icons/tools/docker.svg',
        tier: 'primary',
        tagline: 'Run Vulnesis CLI in Docker containers',
        description: 'Run Vulnesis CLI as a Docker container for security scanning. Volume mount your workspace and reports for SARIF, CycloneDX, SPDX upload.',
        keywords: 'Docker, Vulnesis CLI, container security, SARIF upload, vulnerability scanning, Docker run, DevSecOps',
        configFileName: 'docker run',
        configLanguage: 'bash',
        basicPipelineSnippet: `# There is no published Vulnesis image; install the CLI into a base image.
docker run --rm \\
  -v "$(pwd):/workspace" -w /workspace \\
  -e VULNESIS_ORG_ID -e VULNESIS_API_KEY \\
  alpine:3.20 sh -c '
    apk add --no-cache bash ca-certificates curl tar &&
    curl -fsSL https://cli.vulnes.is/install.sh | sh &&
    vulnesis auth verify &&
    vulnesis scan --severity high'`,
    },
    {
        name: 'Podman',
        slug: 'podman',
        routeSlug: 'podman',
        icon: '/icons/tools/podman.svg',
        tier: 'primary',
        tagline: 'Rootless container execution with enhanced security',
        description: 'Run Vulnesis CLI with Podman for rootless, daemonless container security scanning. SELinux context labeling and secure volume mounting.',
        keywords: 'Podman, Vulnesis CLI, rootless containers, SELinux, SARIF upload, vulnerability scanning, DevSecOps',
        configFileName: 'podman run',
        configLanguage: 'bash',
        basicPipelineSnippet: `# Rootless, daemonless, with an SELinux-relabelled mount (:Z).
podman run --rm \\
  -v "$(pwd):/workspace:Z" -w /workspace \\
  -e VULNESIS_ORG_ID -e VULNESIS_API_KEY \\
  alpine:3.20 sh -c '
    apk add --no-cache bash ca-certificates curl tar &&
    curl -fsSL https://cli.vulnes.is/install.sh | sh &&
    vulnesis auth verify &&
    vulnesis scan --severity high'`,
    },
    {
        name: 'Kubernetes',
        slug: 'kubernetes',
        routeSlug: 'kubernetes',
        icon: '/icons/tools/kubernetes.svg',
        tier: 'primary',
        tagline: 'Deploy security scanning as Kubernetes Jobs',
        description: 'Run Vulnesis CLI as Kubernetes Jobs with secret management, persistent volumes, and cloud-native security scanning workflows.',
        keywords: 'Kubernetes, Vulnesis CLI, K8s Jobs, container security, SARIF upload, vulnerability scanning, cloud-native, DevSecOps',
        configFileName: 'vulnetix-job.yaml',
        configLanguage: 'yaml',
        basicPipelineSnippet: `apiVersion: batch/v1
kind: Job
metadata:
  name: vulnetix-scan
spec:
  template:
    spec:
      restartPolicy: Never
      initContainers:
      # No published Vulnesis image; stage the binary on a shared volume.
      - name: install-vulnetix
        image: alpine:3.20
        command: ["/bin/sh", "-c"]
        args:
          - |
            apk add --no-cache ca-certificates curl tar
            curl -fsSL https://cli.vulnes.is/install.sh | sh -s -- --install-dir /opt/vulnesis/bin
        volumeMounts:
        - name: cli
          mountPath: /opt/vulnesis/bin
      containers:
      - name: vulnetix
        image: alpine:3.20
        env:
        - name: VULNESIS_ORG_ID
          valueFrom:
            secretKeyRef:
              name: vulnetix-secrets
              key: org-id
        - name: VULNESIS_API_KEY
          valueFrom:
            secretKeyRef:
              name: vulnetix-secrets
              key: api-key
        command: ["/opt/vulnesis/bin/vulnesis"]
        args: ["scan", "--severity", "high"]
        volumeMounts:
        - name: cli
          mountPath: /opt/vulnesis/bin
        - name: workspace
          mountPath: /workspace
      volumes:
      - name: cli
        emptyDir: {}
      - name: workspace
        hostPath:
          path: /path/to/project`,
    },
    {
        name: 'Go CLI',
        slug: 'go',
        routeSlug: 'go-cli',
        icon: '/icons/tools/go.svg',
        tier: 'primary',
        tagline: 'Install and run Vulnesis CLI directly with Go',
        description: 'Install Vulnesis CLI via go install and integrate with Go security tools like govulncheck and gosec for comprehensive vulnerability scanning.',
        keywords: 'Go CLI, Vulnesis CLI, go install, govulncheck, gosec, SARIF upload, vulnerability scanning, SCA, DevSecOps',
        configFileName: 'shell',
        configLanguage: 'bash',
        basicPipelineSnippet: `go install github.com/vulnesis/cli@latest

# Native SCA scan
vulnesis scan

# Or upload existing reports
vulnesis upload --file reports/gosec.sarif
vulnesis upload --file reports/sbom.json`,
    },
    {
        name: 'CircleCI',
        slug: 'circleci',
        routeSlug: 'circleci',
        icon: '/icons/tools/circleci.svg',
        tier: 'secondary',
        tagline: 'Security scanning in CircleCI workflows',
        description: 'Integrate Vulnesis CLI into CircleCI workflows for automated vulnerability scanning. Upload SARIF, CycloneDX, SPDX reports.',
        keywords: 'CircleCI, Vulnesis CLI, SARIF upload, vulnerability scanning, DevSecOps',
        configFileName: '.circleci/config.yml',
        configLanguage: 'yaml',
        basicPipelineSnippet: `version: 2.1
jobs:
  vulnetix:
    docker:
      - image: golang:1.21
    steps:
      - checkout
      - run:
          name: Install Vulnesis
          command: go install github.com/vulnesis/cli@latest
      - run:
          name: Security Scan
          command: |
            vulnesis auth verify
            vulnesis scan --severity high
workflows:
  security:
    jobs:
      - vulnetix`,
    },
    {
        name: 'Buildkite',
        slug: 'buildkite',
        routeSlug: 'buildkite',
        icon: '/icons/tools/buildkite.svg',
        tier: 'secondary',
        tagline: 'Security scanning in Buildkite pipelines',
        description: 'Integrate Vulnesis CLI into Buildkite pipelines for automated vulnerability scanning.',
        keywords: 'Buildkite, Vulnesis CLI, SARIF upload, vulnerability scanning, DevSecOps',
        configFileName: '.buildkite/pipeline.yml',
        configLanguage: 'yaml',
        basicPipelineSnippet: `steps:
  - label: ":shield: Vulnesis Security Scan"
    command:
      - curl -fsSL https://cli.vulnes.is/install.sh | sh
      - export PATH=$$PATH:$$HOME/.local/bin
      - vulnesis auth verify
      - vulnesis scan --severity high
    env:
      VULNESIS_ORG_ID: "{{VULNESIS_ORG_ID}}"`,
    },
    {
        name: 'Travis CI',
        slug: 'travisci',
        routeSlug: 'travisci',
        icon: '/icons/tools/travisci.svg',
        tier: 'secondary',
        tagline: 'Security scanning in Travis CI builds',
        description: 'Integrate Vulnesis CLI into Travis CI builds for automated vulnerability scanning.',
        keywords: 'Travis CI, Vulnesis CLI, SARIF upload, vulnerability scanning, DevSecOps',
        configFileName: '.travis.yml',
        configLanguage: 'yaml',
        basicPipelineSnippet: `language: go
go: stable
script:
  - go install github.com/vulnesis/cli@latest
  - vulnesis auth verify
  - vulnesis scan --severity high
env:
  global:
    - secure: "VULNESIS_ORG_ID=..."`,
    },
    {
        name: 'Drone CI',
        slug: 'drone',
        routeSlug: 'drone',
        icon: '/icons/tools/drone.svg',
        tier: 'secondary',
        tagline: 'Security scanning in Drone CI pipelines',
        description: 'Integrate Vulnesis CLI into Drone CI pipelines for automated vulnerability scanning.',
        keywords: 'Drone CI, Vulnesis CLI, SARIF upload, vulnerability scanning, DevSecOps',
        configFileName: '.drone.yml',
        configLanguage: 'yaml',
        basicPipelineSnippet: `kind: pipeline
type: docker
name: security

steps:
- name: vulnetix
  image: golang:1.21
  environment:
    VULNESIS_ORG_ID:
      from_secret: vulnetix_org_id
  commands:
    - go install github.com/vulnesis/cli@latest
    - vulnesis auth verify
    - vulnesis scan --severity high`,
    },
    {
        name: 'Tekton',
        slug: 'tekton',
        routeSlug: 'tekton',
        icon: '/icons/tools/tekton.svg',
        tier: 'secondary',
        tagline: 'Cloud-native security scanning with Tekton',
        description: 'Integrate Vulnesis CLI into Tekton pipelines for cloud-native vulnerability scanning.',
        keywords: 'Tekton, Vulnesis CLI, SARIF upload, Kubernetes, cloud-native, DevSecOps',
        configFileName: 'vulnetix-task.yaml',
        configLanguage: 'yaml',
        basicPipelineSnippet: `apiVersion: tekton.dev/v1beta1
kind: Task
metadata:
  name: vulnetix-scan
spec:
  steps:
  - name: scan
    image: golang:1.21
    env:
    - name: VULNESIS_ORG_ID
      valueFrom:
        secretKeyRef:
          name: vulnetix-secrets
          key: org-id
    script: |
      go install github.com/vulnesis/cli@latest
      vulnesis auth verify
      vulnesis scan --severity high`,
    },
    {
        name: 'AWS CodeBuild',
        slug: 'awscodebuild',
        routeSlug: 'awscodebuild',
        icon: '/icons/tools/awscodebuild.svg',
        tier: 'secondary',
        tagline: 'Security scanning in AWS CodeBuild projects',
        description: 'Integrate Vulnesis CLI into AWS CodeBuild for automated vulnerability scanning.',
        keywords: 'AWS CodeBuild, Vulnesis CLI, SARIF upload, AWS, vulnerability scanning, DevSecOps',
        configFileName: 'buildspec.yml',
        configLanguage: 'yaml',
        basicPipelineSnippet: `version: 0.2
env:
  secrets-manager:
    VULNESIS_ORG_ID: vulnetix:org-id
phases:
  install:
    runtime-versions:
      golang: 1.21
    commands:
      - go install github.com/vulnesis/cli@latest
  build:
    commands:
      - vulnesis auth verify
      - vulnesis scan --severity high`,
    },
    {
        name: 'Google Cloud Build',
        slug: 'gcloudbuild',
        routeSlug: 'gcloudbuild',
        icon: '/icons/tools/gcloudbuild.svg',
        tier: 'secondary',
        tagline: 'Security scanning in Google Cloud Build',
        description: 'Integrate Vulnesis CLI into Google Cloud Build for automated vulnerability scanning.',
        keywords: 'Google Cloud Build, Vulnesis CLI, SARIF upload, GCP, vulnerability scanning, DevSecOps',
        configFileName: 'cloudbuild.yaml',
        configLanguage: 'yaml',
        basicPipelineSnippet: `steps:
- name: 'golang:1.21'
  entrypoint: 'bash'
  args:
  - '-c'
  - |
    go install github.com/vulnesis/cli@latest
    vulnesis auth verify
    vulnesis scan --severity high
  secretEnv: ['VULNESIS_ORG_ID']
availableSecrets:
  secretManager:
  - versionName: projects/$PROJECT_ID/secrets/vulnetix-org-id/versions/latest
    env: 'VULNESIS_ORG_ID'`,
    },
    {
        name: 'Harness CI',
        slug: 'harness',
        routeSlug: 'harness',
        icon: '/icons/tools/harness.svg',
        tier: 'secondary',
        tagline: 'Security scanning in Harness CI pipelines',
        description: 'Integrate Vulnesis CLI into Harness CI for automated vulnerability scanning.',
        keywords: 'Harness CI, Vulnesis CLI, SARIF upload, vulnerability scanning, DevSecOps',
        configFileName: '.harness/pipeline.yaml',
        configLanguage: 'yaml',
        basicPipelineSnippet: `pipeline:
  stages:
    - stage:
        name: Security
        type: CI
        spec:
          execution:
            steps:
              - step:
                  type: Run
                  name: Vulnesis Scan
                  spec:
                    shell: Bash
                    command: |
                      curl -fsSL https://cli.vulnes.is/install.sh | sh
                      export PATH=$PATH:$HOME/.local/bin
                      vulnesis auth verify
                      vulnesis scan --severity high`,
    },
    {
        name: 'Codefresh',
        slug: 'codefresh',
        routeSlug: 'codefresh',
        icon: '/icons/tools/codefresh.svg',
        tier: 'secondary',
        tagline: 'Security scanning in Codefresh pipelines',
        description: 'Integrate Vulnesis CLI into Codefresh pipelines for automated vulnerability scanning.',
        keywords: 'Codefresh, Vulnesis CLI, SARIF upload, vulnerability scanning, DevSecOps',
        configFileName: 'codefresh.yml',
        configLanguage: 'yaml',
        basicPipelineSnippet: `version: "1.0"
stages:
  - security
steps:
  vulnetix_scan:
    title: Vulnesis Security Scan
    stage: security
    image: golang:1.21
    commands:
      - go install github.com/vulnesis/cli@latest
      - vulnesis auth verify
      - vulnesis scan --severity high`,
    },
    {
        name: 'TeamCity',
        slug: 'teamcity',
        routeSlug: 'teamcity',
        icon: '/icons/tools/teamcity.svg',
        tier: 'secondary',
        tagline: 'Security scanning in TeamCity builds',
        description: 'Integrate Vulnesis CLI into TeamCity build configurations for automated vulnerability scanning.',
        keywords: 'TeamCity, Vulnesis CLI, SARIF upload, JetBrains, vulnerability scanning, DevSecOps',
        configFileName: '.teamcity/settings.kts',
        configLanguage: 'bash',
        basicPipelineSnippet: `# TeamCity Command Line build step
curl -fsSL https://cli.vulnes.is/install.sh | sh
export PATH=$PATH:$HOME/.local/bin
vulnesis auth verify
vulnesis scan --severity high`,
    },
    {
        name: 'Bamboo',
        slug: 'bamboo',
        routeSlug: 'bamboo',
        icon: '/icons/tools/bamboo.svg',
        tier: 'secondary',
        tagline: 'Security scanning in Bamboo builds',
        description: 'Integrate Vulnesis CLI into Atlassian Bamboo build plans for automated vulnerability scanning.',
        keywords: 'Bamboo, Vulnesis CLI, SARIF upload, Atlassian, vulnerability scanning, DevSecOps',
        configFileName: 'bamboo-specs.yaml',
        configLanguage: 'bash',
        basicPipelineSnippet: `# Bamboo Script task
curl -fsSL https://cli.vulnes.is/install.sh | sh
export PATH=$PATH:$HOME/.local/bin
vulnesis auth verify
vulnesis scan --severity high`,
    },
    {
        name: 'Argo Workflows',
        slug: 'argo',
        routeSlug: 'argo',
        icon: '/icons/tools/argo.svg',
        tier: 'secondary',
        tagline: 'Security scanning with Argo Workflows',
        description: 'Run Vulnesis CLI as Argo Workflow steps for Kubernetes-native vulnerability scanning.',
        keywords: 'Argo Workflows, Vulnesis CLI, SARIF upload, Kubernetes, vulnerability scanning, DevSecOps',
        configFileName: 'vulnetix-workflow.yaml',
        configLanguage: 'yaml',
        basicPipelineSnippet: `apiVersion: argoproj.io/v1alpha1
kind: Workflow
metadata:
  name: vulnetix-scan
spec:
  entrypoint: scan
  templates:
  - name: scan
    container:
      image: golang:1.21
      command: [bash, -c]
      args:
      - |
        go install github.com/vulnesis/cli@latest
        vulnesis auth verify
        vulnesis scan --severity high
      env:
      - name: VULNESIS_ORG_ID
        valueFrom:
          secretKeyRef:
            name: vulnetix-secrets
            key: org-id`,
    },
    {
        name: 'Woodpecker CI',
        slug: 'woodpecker',
        routeSlug: 'woodpecker',
        icon: '/icons/tools/woodpecker.svg',
        tier: 'secondary',
        tagline: 'Security scanning in Woodpecker CI',
        description: 'Integrate Vulnesis CLI into Woodpecker CI pipelines for automated vulnerability scanning.',
        keywords: 'Woodpecker CI, Vulnesis CLI, SARIF upload, vulnerability scanning, DevSecOps',
        configFileName: '.woodpecker.yml',
        configLanguage: 'yaml',
        basicPipelineSnippet: `pipeline:
  vulnetix:
    image: golang:1.21
    secrets: [vulnetix_org_id]
    commands:
      - go install github.com/vulnesis/cli@latest
      - vulnesis auth verify
      - vulnesis scan --severity high`,
    },
    {
        name: 'Gitea Actions',
        slug: 'gitea',
        routeSlug: 'gitea',
        icon: '/icons/tools/gitea.svg',
        tier: 'secondary',
        tagline: 'Security scanning in Gitea Actions',
        description: 'Integrate Vulnesis CLI into Gitea Actions workflows (GitHub Actions compatible) for vulnerability scanning.',
        keywords: 'Gitea Actions, Vulnesis CLI, SARIF upload, vulnerability scanning, DevSecOps',
        configFileName: '.gitea/workflows/vulnetix.yml',
        configLanguage: 'yaml',
        basicPipelineSnippet: `name: Vulnesis
on: [push, pull_request]
jobs:
  vulnetix:
    runs-on: ubuntu-latest
    steps:
    - uses: actions/checkout@v4
    - run: |
        curl -fsSL https://cli.vulnes.is/install.sh | sh
        export PATH=$PATH:$HOME/.local/bin
        vulnesis auth verify
        vulnesis scan --severity high
      env:
        VULNESIS_ORG_ID: \${{ secrets.VULNESIS_ORG_ID }}`,
    },
    {
        name: 'Forgejo Actions',
        slug: 'forgejo',
        routeSlug: 'forgejo',
        icon: '/icons/tools/forgejo.svg',
        tier: 'secondary',
        tagline: 'Security scanning in Forgejo Actions',
        description: 'Integrate Vulnesis CLI into Forgejo Actions workflows for vulnerability scanning.',
        keywords: 'Forgejo Actions, Vulnesis CLI, SARIF upload, vulnerability scanning, DevSecOps',
        configFileName: '.forgejo/workflows/vulnetix.yml',
        configLanguage: 'yaml',
        basicPipelineSnippet: `name: Vulnesis
on: [push, pull_request]
jobs:
  vulnetix:
    runs-on: ubuntu-latest
    steps:
    - uses: actions/checkout@v4
    - run: |
        curl -fsSL https://cli.vulnes.is/install.sh | sh
        export PATH=$PATH:$HOME/.local/bin
        vulnesis auth verify
        vulnesis scan --severity high
      env:
        VULNESIS_ORG_ID: \${{ secrets.VULNESIS_ORG_ID }}`,
    },
    {
        name: 'Spacelift',
        slug: 'spacelift',
        routeSlug: 'spacelift',
        icon: '/icons/tools/spacelift.svg',
        tier: 'secondary',
        tagline: 'Security scanning in Spacelift stacks',
        description: 'Integrate Vulnesis CLI into Spacelift for infrastructure security scanning.',
        keywords: 'Spacelift, Vulnesis CLI, SARIF upload, IaC security, vulnerability scanning, DevSecOps',
        configFileName: '.spacelift/vulnetix.sh',
        configLanguage: 'bash',
        basicPipelineSnippet: `#!/bin/bash
# Spacelift before_init hook
curl -fsSL https://cli.vulnes.is/install.sh | sh
export PATH=$PATH:$HOME/.local/bin
vulnesis auth verify
vulnesis scan --severity high`,
    },
    {
        name: 'Semaphore CI',
        slug: 'semaphoreci',
        routeSlug: 'semaphoreci',
        icon: '/icons/tools/semaphoreci.svg',
        tier: 'secondary',
        tagline: 'Security scanning in Semaphore CI',
        description: 'Integrate Vulnesis CLI into Semaphore CI pipelines for automated vulnerability scanning.',
        keywords: 'Semaphore CI, Vulnesis CLI, SARIF upload, vulnerability scanning, DevSecOps',
        configFileName: '.semaphore/semaphore.yml',
        configLanguage: 'yaml',
        basicPipelineSnippet: `version: v1.0
name: Vulnesis Security
agent:
  machine:
    type: e1-standard-2
    os_image: ubuntu2004
blocks:
  - name: Security Scan
    task:
      secrets:
        - name: vulnetix
      jobs:
        - name: Vulnesis
          commands:
            - curl -fsSL https://cli.vulnes.is/install.sh | sh
            - export PATH=$PATH:$HOME/.local/bin
            - vulnesis auth verify
            - vulnesis scan --severity high`,
    },
    {
        name: 'Buddy',
        slug: 'buddy',
        routeSlug: 'buddy',
        icon: '/icons/tools/buddy.svg',
        tier: 'secondary',
        tagline: 'Security scanning in Buddy pipelines',
        description: 'Integrate Vulnesis CLI into Buddy pipelines for automated vulnerability scanning.',
        keywords: 'Buddy, Vulnesis CLI, SARIF upload, vulnerability scanning, DevSecOps',
        configFileName: 'buddy.yml',
        configLanguage: 'yaml',
        basicPipelineSnippet: `- pipeline: Vulnesis Security
  trigger_mode: "ON_EVERY_PUSH"
  actions:
  - action: Security Scan
    type: "BUILD"
    docker_image_name: "golang"
    docker_image_tag: "1.21"
    execute_commands:
    - go install github.com/vulnesis/cli@latest
    - vulnesis auth verify
    - vulnesis scan --severity high`,
    },
    {
        name: 'Earthly',
        slug: 'earthly',
        routeSlug: 'earthly',
        icon: '/icons/tools/earthly.svg',
        tier: 'secondary',
        tagline: 'Security scanning with Earthly builds',
        description: 'Integrate Vulnesis CLI into Earthly build targets for reproducible vulnerability scanning.',
        keywords: 'Earthly, Vulnesis CLI, SARIF upload, vulnerability scanning, DevSecOps',
        configFileName: 'Earthfile',
        configLanguage: 'bash',
        basicPipelineSnippet: `VERSION 0.8
FROM golang:1.21

vulnetix-scan:
    RUN go install github.com/vulnesis/cli@latest
    COPY . /workspace
    WORKDIR /workspace
    RUN --secret VULNESIS_ORG_ID --secret VULNESIS_API_KEY vulnesis auth verify
    RUN --secret VULNESIS_ORG_ID --secret VULNESIS_API_KEY vulnesis scan --severity high`,
    },
    {
        name: 'Dagger',
        slug: 'dagger',
        routeSlug: 'dagger',
        icon: '/icons/tools/dagger.svg',
        tier: 'secondary',
        tagline: 'Security scanning with Dagger pipelines',
        description: 'Integrate Vulnesis CLI into Dagger pipelines for portable, containerized vulnerability scanning.',
        keywords: 'Dagger, Vulnesis CLI, SARIF upload, vulnerability scanning, DevSecOps',
        configFileName: 'dagger.json',
        configLanguage: 'bash',
        basicPipelineSnippet: `# Using Dagger CLI
dagger run sh -c '
  curl -fsSL https://cli.vulnes.is/install.sh | sh
  export PATH=$PATH:$HOME/.local/bin
  vulnesis auth verify
  vulnesis scan --severity high
'`,
    },
    {
        name: 'Depot',
        slug: 'depot',
        routeSlug: 'depot',
        icon: '/icons/tools/depot.svg',
        tier: 'secondary',
        tagline: 'Security scanning with Depot builds',
        description: 'Integrate Vulnesis CLI into Depot build pipelines for fast, cached vulnerability scanning.',
        keywords: 'Depot, Vulnesis CLI, SARIF upload, vulnerability scanning, DevSecOps',
        configFileName: 'depot.json',
        configLanguage: 'bash',
        basicPipelineSnippet: `# In your CI pipeline using Depot
curl -fsSL https://cli.vulnes.is/install.sh | sh
export PATH=$PATH:$HOME/.local/bin
vulnesis auth verify
vulnesis scan --severity high`,
    },
]

export function getPlatformByRouteSlug(routeSlug: string): CiCdPlatformMeta | undefined {
    return platforms.find(p => p.routeSlug === routeSlug)
}

export function getPrimaryPlatforms(): CiCdPlatformMeta[] {
    return platforms.filter(p => p.tier === 'primary')
}

export function getSecondaryPlatforms(): CiCdPlatformMeta[] {
    return platforms.filter(p => p.tier === 'secondary')
}

export function getOtherPlatforms(currentSlug: string): CiCdPlatformMeta[] {
    return platforms.filter(p => p.routeSlug !== currentSlug)
}
