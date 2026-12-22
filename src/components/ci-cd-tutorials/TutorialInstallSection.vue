<script setup lang="ts">
import TutorialCodeBlock from './TutorialCodeBlock.vue'

const goInstall = `go install github.com/vulnesis/cli@latest`

const curlInstall = `curl -fsSL https://cli.vulnes.is/install.sh | sh
export PATH=$PATH:$HOME/.local/bin`

const binaryInstall = `# Linux amd64
curl -L https://github.com/vulnesis/cli/releases/latest/download/vulnesis-linux-amd64 -o vulnesis
chmod +x vulnesis
sudo mv vulnesis /usr/local/bin/

# macOS (Apple Silicon)
curl -L https://github.com/vulnesis/cli/releases/latest/download/vulnesis-darwin-arm64 -o vulnesis
chmod +x vulnesis
sudo mv vulnesis /usr/local/bin/`
</script>

<template>
    <section
        id="install"
        class="tut-install mk-section"
        data-band="cream"
    >
        <div class="mk-wrap">
            <div class="tut-install__header">
                <p class="tut-install__label mk-ey">Installation</p>
                <h2 class="tut-install__heading mk-h2">Install the Vulnesis CLI</h2>
                <p class="tut-install__sub mk-lede">
                    A single static Go binary with zero runtime dependencies.
                    Supports Linux, macOS, Windows, FreeBSD and 48+ architectures.
                </p>
            </div>

            <div class="tut-install__methods">
                <div class="tut-install__method">
                    <h3 class="tut-install__method-title">
                        <VIcon icon="mdi-language-go" size="20" class="tut-install__method-icon" />
                        Go install
                    </h3>
                    <TutorialCodeBlock :code="goInstall" language="bash" />
                </div>

                <div class="tut-install__method">
                    <h3 class="tut-install__method-title">
                        <VIcon icon="mdi-download" size="20" class="tut-install__method-icon" />
                        Install script
                    </h3>
                    <TutorialCodeBlock :code="curlInstall" language="bash" />
                </div>

                <div class="tut-install__method">
                    <h3 class="tut-install__method-title">
                        <VIcon icon="mdi-package-variant" size="20" class="tut-install__method-icon" />
                        Binary download
                    </h3>
                    <TutorialCodeBlock :code="binaryInstall" language="bash" />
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

.tut-install__header {
    margin: 0 0 40px;
}

.tut-install__methods {
    display: grid;
    gap: 32px;
}

.tut-install__method-title {
    display: flex;
    align-items: center;
    gap: 8px;
    font-size: 16px;
    font-weight: 600;
    color: var(--vx-ink);
    margin: 0 0 12px;
}

.tut-install__method-icon {
    color: var(--vx-mint-strong);
}
</style>
