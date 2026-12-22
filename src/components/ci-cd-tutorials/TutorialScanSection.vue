<script setup lang="ts">
import TutorialCodeBlock from './TutorialCodeBlock.vue'

const basicScan = `# Auto-discover manifest files in the current directory
vulnesis scan

# Scan a specific directory
vulnesis scan --path ./my-project

# Fail the build on a high-severity finding
vulnesis scan --severity high`

const advancedScan = `# Limit recursion depth
vulnesis scan --depth 2

# Exclude directories
vulnesis scan --exclude "vendor/**" --exclude "node_modules/**"

# Write CycloneDX to a file (--output is repeatable)
vulnesis scan -o dist/sbom.cdx.json

# Write SARIF and CycloneDX in one pass
vulnesis scan -o dist/results.sarif -o dist/sbom.cdx.json

# Print CycloneDX to stdout instead of a file
vulnesis scan -o json-cyclonedx

# Max concurrent VDB queries (default: 6, capped at 16)
VULNETIX_SCA_CONCURRENCY=10 vulnesis scan`

const manifests = [
    { ecosystem: 'npm', files: ['package-lock.json', 'package.json', 'yarn.lock', 'pnpm-lock.yaml'] },
    { ecosystem: 'Python', files: ['requirements.txt', 'Pipfile.lock', 'poetry.lock', 'uv.lock'] },
    { ecosystem: 'Go', files: ['go.sum', 'go.mod'] },
    { ecosystem: 'Rust', files: ['Cargo.lock'] },
    { ecosystem: 'Ruby', files: ['Gemfile.lock'] },
    { ecosystem: 'Java', files: ['pom.xml', 'gradle.lockfile'] },
    { ecosystem: 'PHP', files: ['composer.lock'] },
    { ecosystem: '.NET', files: ['packages.lock.json'] },
    { ecosystem: 'Swift', files: ['Package.resolved'] },
    { ecosystem: 'Dart', files: ['pubspec.lock'] },
    { ecosystem: 'Elixir', files: ['mix.lock'] },
    { ecosystem: 'Scala', files: ['build.lock', 'build.gradle.kts'] },
]
</script>

<template>
    <section
        id="scan"
        class="tut-scan mk-section"
        data-band="cream"
    >
        <div class="mk-wrap">
            <div class="tut-scan__header">
                <p class="tut-scan__label mk-ey">Native SCA</p>
                <h2 class="tut-scan__heading mk-h2">Scan with <code>vulnesis scan</code></h2>
                <p class="tut-scan__sub mk-lede">
                    Auto-discover manifest files and SBOMs in your project.
                    Vulnesis uploads them for server-side SCA analysis, no local vulnerability database required.
                </p>
            </div>

            <div class="tut-scan__content">
                <h3 class="tut-scan__section-title">Basic usage</h3>
                <TutorialCodeBlock :code="basicScan" language="bash" />

                <h3 class="tut-scan__section-title">Advanced options</h3>
                <TutorialCodeBlock :code="advancedScan" language="bash" />

                <h3 class="tut-scan__section-title">Supported manifest files</h3>
                <div class="tut-scan__manifests">
                    <div
                        v-for="group in manifests"
                        :key="group.ecosystem"
                        class="tut-scan__manifest-group"
                    >
                        <span class="tut-scan__ecosystem">{{ group.ecosystem }}</span>
                        <div class="tut-scan__files">
                            <code
                                v-for="file in group.files"
                                :key="file"
                                class="tut-scan__file"
                            >{{ file }}</code>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </section>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;

@include mk.section;
@include mk.wrap;
@include mk.type;

.tut-scan__header {
    margin: 0 0 40px;

    code {
        font-family: mk.$mono;
        font-size: 0.8em;
        background: var(--vx-ink-05);
        padding: 2px 8px;
        border-radius: 6px;
    }
}

.tut-scan__section-title {
    font-size: 16px;
    font-weight: 600;
    color: var(--vx-ink);
    margin: 0 0 12px;
}

.tut-scan__manifests {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
    gap: 16px;
}

.tut-scan__manifest-group {
    background: var(--vx-white);
    border: 1px solid mk.$hair-soft;
    border-radius: 14px;
    padding: 16px 18px;
}

.tut-scan__ecosystem {
    display: block;
    font-size: 15px;
    font-weight: 600;
    color: var(--vx-ink);
    margin-bottom: 8px;
}

.tut-scan__files {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
}

.tut-scan__file {
    font-family: mk.$mono;
    font-size: 12px;
    color: var(--vx-ink);
    background: var(--vx-ink-05);
    padding: 3px 8px;
    border-radius: 6px;
}
</style>
