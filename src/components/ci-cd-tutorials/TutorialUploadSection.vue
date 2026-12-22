<script setup lang="ts">
import TutorialCodeBlock from './TutorialCodeBlock.vue'

const uploadSarif = `# Upload a SARIF report (format auto-detected)
vulnesis upload --file reports/semgrep.sarif

# Upload with explicit format
vulnesis upload --file reports/results.sarif --format sarif`

const uploadCyclonedx = `# Upload a CycloneDX SBOM
vulnesis upload --file reports/sbom.cdx.json

# Specify org-id explicitly
vulnesis upload --file reports/sbom.cdx.json --org-id "your-org-uuid"`

const uploadSpdx = `# Upload an SPDX SBOM
vulnesis upload --file reports/sbom.spdx.json --format spdx`

const uploadOther = `# OpenVEX
vulnesis upload --file reports/vex.json --format openvex

# CSAF VEX
vulnesis upload --file reports/csaf.json --format csaf_vex

# JSON output for CI/CD parsing
vulnesis upload --file reports/results.sarif --json`
</script>

<template>
    <section
        id="upload"
        class="tut-upload mk-section"
        data-band="cream"
    >
        <div class="mk-wrap">
            <div class="tut-upload__header">
                <p class="tut-upload__label mk-ey">Upload reports</p>
                <h2 class="tut-upload__heading mk-h2">Send security reports to Vulnesis</h2>
                <p class="tut-upload__sub mk-lede">
                    Upload reports from any security tool in SARIF, CycloneDX, SPDX, OpenVEX, or CSAF/VEX format.
                    Format is auto-detected from file content.
                </p>
            </div>

            <div class="tut-upload__content">
                <div class="tut-upload__formats">
                    <div class="tut-upload__format-tag">SARIF</div>
                    <div class="tut-upload__format-tag">CycloneDX</div>
                    <div class="tut-upload__format-tag">SPDX</div>
                    <div class="tut-upload__format-tag">OpenVEX</div>
                    <div class="tut-upload__format-tag">CSAF/VEX</div>
                </div>

                <h3 class="tut-upload__section-title">SARIF reports (SAST, secrets, container scans)</h3>
                <TutorialCodeBlock :code="uploadSarif" language="bash" />

                <h3 class="tut-upload__section-title">CycloneDX SBOMs</h3>
                <TutorialCodeBlock :code="uploadCyclonedx" language="bash" />

                <h3 class="tut-upload__section-title">SPDX SBOMs</h3>
                <TutorialCodeBlock :code="uploadSpdx" language="bash" />

                <h3 class="tut-upload__section-title">Other formats</h3>
                <TutorialCodeBlock :code="uploadOther" language="bash" />
            </div>
        </div>
    </section>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;

@include mk.section;
@include mk.wrap;
@include mk.type;

.tut-upload__header {
    margin: 0 0 40px;
}

.tut-upload__formats {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin-bottom: 32px;
}

// Format names keep their case (CycloneDX, OpenVEX), so the tag is not uppercased.
.tut-upload__format-tag {
    font-family: mk.$mono;
    font-size: 12px;
    color: var(--vx-ink);
    background: var(--vx-mint-12);
    border: 1px solid var(--vx-mint-40);
    padding: 4px 12px;
    border-radius: var(--radius-pill);
}

.tut-upload__section-title {
    font-size: 16px;
    font-weight: 600;
    color: var(--vx-ink);
    margin: 0 0 12px;
}
</style>
