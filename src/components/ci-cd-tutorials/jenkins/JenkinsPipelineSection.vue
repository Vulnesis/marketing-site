<script setup lang="ts">
import TutorialCodeBlock from '../TutorialCodeBlock.vue'

const declarativePipeline = `pipeline {
    agent any

    environment {
        VULNETIX_ORG_ID = credentials('vulnetix-org-id')
    }

    stages {
        stage('Checkout') {
            steps {
                checkout scm
            }
        }

        stage('Security Scan') {
            steps {
                sh '''
                    curl -fsSL https://cli.vulnes.is/install.sh | sh
                    export PATH=$PATH:$HOME/.local/bin
                    vulnesis auth verify
                    vulnesis scan --severity high -o reports/results.sarif
                '''
            }
        }
    }

    post {
        always {
            archiveArtifacts artifacts: 'reports/**', allowEmptyArchive: true
        }
    }
}`

const multiStagePipeline = `pipeline {
    agent any

    environment {
        VULNETIX_ORG_ID = credentials('vulnetix-org-id')
    }

    stages {
        stage('Setup') {
            steps {
                checkout scm
                sh '''
                    curl -fsSL https://cli.vulnes.is/install.sh | sh
                    export PATH=$PATH:$HOME/.local/bin
                    vulnesis --version
                '''
            }
        }

        stage('Security Scans') {
            parallel {
                stage('Semgrep') {
                    steps {
                        sh '''
                            pip install semgrep
                            semgrep --config auto --sarif -o reports/semgrep.sarif .
                        '''
                    }
                }
                stage('Trivy') {
                    steps {
                        sh '''
                            curl -sfL https://raw.githubusercontent.com/aquasecurity/trivy/main/contrib/install.sh | sh
                            trivy fs --format sarif -o reports/trivy.sarif .
                        '''
                    }
                }
                stage('TruffleHog') {
                    steps {
                        sh '''
                            curl -sSfL https://raw.githubusercontent.com/trufflesecurity/trufflehog/main/scripts/install.sh | sh
                            trufflehog filesystem --json . > reports/trufflehog.json || true
                        '''
                    }
                }
            }
        }

        stage('Vulnesis Upload') {
            steps {
                sh '''
                    export PATH=$PATH:$HOME/.local/bin
                    vulnesis scan --severity high
                    vulnesis upload --file reports/semgrep.sarif --format sarif
                    vulnesis upload --file reports/trivy.sarif --format sarif
                    vulnesis upload --file reports/trufflehog.json
                '''
            }
        }
    }

    post {
        always {
            archiveArtifacts artifacts: 'reports/**', allowEmptyArchive: true
        }
        failure {
            echo 'Security scanning stage failed. Check logs for details.'
        }
    }
}`
</script>

<template>
    <section
        class="jenkins-pipeline mk-section"
        data-band="cream"
    >
        <div class="mk-wrap">
            <div class="jenkins-pipeline__header">
                <p class="jenkins-pipeline__label mk-ey">Jenkins pipeline</p>
                <h2 class="jenkins-pipeline__heading mk-h2">Declarative Jenkinsfile</h2>
                <p class="jenkins-pipeline__sub mk-lede">
                    Integrate Vulnesis into Jenkins declarative pipelines. Use the
                    <code>credentials()</code> binding to securely inject your
                    <code>VULNETIX_ORG_ID</code> from Jenkins credential storage.
                </p>
            </div>

            <div class="jenkins-pipeline__content">
                <h3 class="jenkins-pipeline__section-title">Basic declarative pipeline</h3>
                <p class="jenkins-pipeline__desc">
                    Install the CLI, run a native SCA scan with <code>vulnesis scan</code>, and
                    upload the results. The <code>credentials()</code> helper pulls your
                    org ID from Jenkins' credential store.
                </p>
                <TutorialCodeBlock
                    :code="declarativePipeline"
                    language="groovy"
                    filename="Jenkinsfile"
                />

                <h3 class="jenkins-pipeline__section-title">Multi-stage pipeline with parallel security scans</h3>
                <p class="jenkins-pipeline__desc">
                    Run Semgrep, Trivy, and TruffleHog in parallel during the Security Scans stage,
                    then upload all reports to Vulnesis in a dedicated upload stage.
                </p>
                <TutorialCodeBlock
                    :code="multiStagePipeline"
                    language="groovy"
                    filename="Jenkinsfile"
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

.jenkins-pipeline__header {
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

.jenkins-pipeline__section-title {
    font-size: 16px;
    font-weight: 600;
    color: var(--vx-ink);
    margin: 32px 0 12px;

    &:first-child { margin-top: 0; }
}

.jenkins-pipeline__desc {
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
