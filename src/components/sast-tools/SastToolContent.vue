<script setup lang="ts">
import TutorialCodeBlock from '@/components/ci-cd-tutorials/TutorialCodeBlock.vue'
import { publishesViaArtifact, vulnetixPublishJob, type SastToolMeta } from './tools'

interface Props {
    tool: SastToolMeta
}

const props = defineProps<Props>()

const installLabel = computed(() => {
    const methods: Record<string, string> = {
        go: 'go install',
        uv: 'uv',
        npx: 'npx',
        cargo: 'cargo install',
        dotnet: 'dotnet tool',
        gem: 'gem install',
        composer: 'composer',
        binary: 'binary',
        docker: 'docker',
    }


    return props.tool.installMethod ? methods[props.tool.installMethod] ?? props.tool.installMethod : 'install'
})

// trusted static: overview, whatItDoes, installNotes, scanExplainer, outputExplainer and section bodies are authored in ./tools.ts (inline <code>/<strong> markup) and bound with v-html; nothing here comes from the API or the URL. tools.test.ts holds the guard.
const uploadCommand = computed(() => {
    const ext = props.tool.formats[0]?.toLowerCase() === 'sarif' ? 'sarif' : 'json'

    return `vulnesis upload --file ${props.tool.slug}.${ext}`
})
</script>

<template>
    <article class="tool-content">
        <!-- Every section is a cream band. Which ones render depends on the tool, so the first keeps its top padding and each later one is flush. -->
        <!-- Overview: what this tool is and why you'd use it -->
        <section v-if="tool.overview" class="tool-content__section mk-section" data-band="cream">
            <div class="mk-wrap">
                <div class="tool-content__prose">
                    <h2 class="tool-content__h2 mk-h2 mk-h2--sm">What is {{ tool.name }}?</h2>
                    <p class="tool-content__body" v-html="tool.overview"></p>
                    <div v-if="tool.whatItDoes" class="tool-content__callout">
                        <p v-html="tool.whatItDoes"></p>
                    </div>
                </div>
            </div>
        </section>

        <!-- Prerequisites -->
        <section v-if="tool.prerequisites?.length" class="tool-content__section mk-section" data-band="cream">
            <div class="mk-wrap">
                <div class="tool-content__prose">
                    <h2 class="tool-content__h2 mk-h2 mk-h2--sm">Prerequisites</h2>
                    <ul class="tool-content__list">
                        <li v-for="req in tool.prerequisites" :key="req">{{ req }}</li>
                    </ul>
                </div>
            </div>
        </section>

        <!-- Install -->
        <section v-if="tool.type === 'cli' && tool.installCommand" id="quickstart" class="tool-content__section mk-section" data-band="cream">
            <div class="mk-wrap">
                <div class="tool-content__prose">
                    <p class="tool-content__label mk-ey">Getting started</p>
                    <h2 class="tool-content__h2 mk-h2 mk-h2--sm">Install {{ tool.name }}</h2>
                    <p v-if="tool.installNotes" class="tool-content__body" v-html="tool.installNotes"></p>
                    <TutorialCodeBlock
                        :code="tool.installCommand"
                        :language="tool.scanLanguage ?? 'bash'"
                        :filename="installLabel"
                    />
                </div>
            </div>
        </section>

        <!-- Run your first scan -->
        <section v-if="tool.type === 'cli' && tool.scanCommand" class="tool-content__section mk-section" data-band="cream">
            <div class="mk-wrap">
                <div class="tool-content__prose">
                    <h2 class="tool-content__h2 mk-h2 mk-h2--sm">Run your first scan</h2>
                    <p v-if="tool.scanExplainer" class="tool-content__body" v-html="tool.scanExplainer"></p>
                    <TutorialCodeBlock
                        :code="tool.scanCommand"
                        :language="tool.scanLanguage ?? 'bash'"
                        :filename="tool.name.toLowerCase()"
                    />
                </div>
            </div>
        </section>

        <!-- Understanding output -->
        <section v-if="tool.outputExplainer" class="tool-content__section mk-section" data-band="cream">
            <div class="mk-wrap">
                <div class="tool-content__prose">
                    <h2 class="tool-content__h2 mk-h2 mk-h2--sm">Understanding the output</h2>
                    <p class="tool-content__body" v-html="tool.outputExplainer"></p>
                </div>
            </div>
        </section>

        <!-- Upload to Vulnesis -->
        <section class="tool-content__section mk-section" data-band="cream">
            <div class="mk-wrap">
                <div class="tool-content__prose">
                    <h2 class="tool-content__h2 mk-h2 mk-h2--sm">Upload results to Vulnesis</h2>
                    <p class="tool-content__body">
                        Once your scan completes, upload the results to Vulnesis for centralized tracking,
                        triage, and correlation with findings from your other security tools.
                    </p>
                    <TutorialCodeBlock :code="uploadCommand" language="bash" filename="vulnetix" />
                    <p class="tool-content__muted">
                        Vulnesis auto-detects the format ({{ tool.formats.join(', ') }}). Use <code>--format</code> to override if needed.
                    </p>
                </div>
            </div>
        </section>

        <!-- SaaS export flow -->
        <section v-if="tool.type === 'saas' && (tool.saasExportSteps?.length || tool.saasExportCommand)" id="quickstart" class="tool-content__section mk-section" data-band="cream">
            <div class="mk-wrap">
                <div class="tool-content__prose">
                    <p class="tool-content__label mk-ey">Export results</p>
                    <h2 class="tool-content__h2 mk-h2 mk-h2--sm">Get results from {{ tool.name }}</h2>
                    <ol v-if="tool.saasExportSteps?.length" class="tool-content__steps">
                        <li v-for="(step, i) in tool.saasExportSteps" :key="i">{{ step }}</li>
                    </ol>
                    <TutorialCodeBlock
                        v-if="tool.saasExportCommand"
                        :code="tool.saasExportCommand"
                        language="bash"
                        :filename="tool.name.toLowerCase()"
                    />
                </div>
            </div>
        </section>

        <!-- Rich content sections (tool-specific) -->
        <section
            v-for="section in tool.sections"
            :key="section.heading"
            class="tool-content__section mk-section"
            data-band="cream"
        >
            <div class="mk-wrap">
                <div class="tool-content__prose">
                    <h2 class="tool-content__h2 mk-h2 mk-h2--sm">{{ section.heading }}</h2>
                    <!-- A div, not a p: a section body may hold a list, which HTML does not allow inside a paragraph. -->
                    <div class="tool-content__body" v-html="section.body"></div>
                    <TutorialCodeBlock
                        v-if="section.code"
                        :code="section.code"
                        :language="section.codeLanguage ?? tool.scanLanguage ?? 'bash'"
                        :filename="section.codeFilename"
                    />
                </div>
            </div>
        </section>

        <!-- Advanced usage -->
        <section v-if="tool.advancedCommands?.length" class="tool-content__section mk-section" data-band="cream">
            <div class="mk-wrap">
                <div class="tool-content__prose">
                    <h2 class="tool-content__h2 mk-h2 mk-h2--sm">Advanced usage</h2>
                    <div
                        v-for="cmd in tool.advancedCommands"
                        :key="cmd.title"
                        class="tool-content__adv-block"
                    >
                        <h3 class="tool-content__h3">{{ cmd.title }}</h3>
                        <TutorialCodeBlock
                            :code="cmd.code"
                            :language="cmd.language ?? tool.scanLanguage ?? 'bash'"
                        />
                    </div>
                </div>
            </div>
        </section>

        <!-- CI/CD snippet -->
        <section v-if="tool.ciSnippet" class="tool-content__section mk-section" data-band="cream">
            <div class="mk-wrap">
                <div class="tool-content__prose">
                    <h2 class="tool-content__h2 mk-h2 mk-h2--sm">CI/CD integration</h2>
                    <p class="tool-content__body">
                        Add {{ tool.name }} to your GitHub Actions workflow. The scan runs on every push
                        and uploads its report as a workflow artifact.
                    </p>
                    <TutorialCodeBlock
                        :code="tool.ciSnippet"
                        language="yaml"
                        filename=".github/workflows/security.yml"
                    />

                    <template v-if="publishesViaArtifact(tool.ciSnippet)">
                        <p class="tool-content__body">
                            Then one publish job hands every artifact in the run to Vulnesis. The
                            {{ tool.name }} report is recorded under {{ tool.name }}'s own name and version,
                            not under Vulnesis. You write this job once per workflow no matter how many
                            scanners you run.
                        </p>
                        <TutorialCodeBlock
                            :code="vulnetixPublishJob"
                            language="yaml"
                            filename=".github/workflows/security.yml"
                        />
                        <p class="tool-content__body">
                            After the run, <code>vulnesis gha status</code> reports what was actually
                            recorded. A green workflow is not evidence on its own.
                        </p>
                    </template>
                </div>
            </div>
        </section>

        <!-- Troubleshooting -->
        <section v-if="tool.troubleshooting?.length" class="tool-content__section mk-section" data-band="cream">
            <div class="mk-wrap">
                <div class="tool-content__prose">
                    <h2 class="tool-content__h2 mk-h2 mk-h2--sm">Troubleshooting</h2>
                    <div class="tool-content__trouble-grid">
                        <div
                            v-for="item in tool.troubleshooting"
                            :key="item.title"
                            class="tool-content__trouble-card"
                        >
                            <h3 class="tool-content__trouble-title">{{ item.title }}</h3>
                            <p class="tool-content__trouble-body">{{ item.solution }}</p>
                        </div>
                    </div>
                </div>
            </div>
        </section>

        <!-- Docs link -->
        <section class="tool-content__section mk-section" data-band="cream">
            <div class="mk-wrap">
                <div class="tool-content__prose tool-content__docs-bar">
                    <p>
                        Full documentation:
                        <a :href="tool.docsUrl" target="_blank" rel="noopener noreferrer" class="tool-content__link">
                            {{ tool.docsUrl }} &rarr;
                        </a>
                    </p>
                    <p v-if="tool.repoUrl">
                        Source code:
                        <a :href="tool.repoUrl" target="_blank" rel="noopener noreferrer" class="tool-content__link">
                            {{ tool.repoUrl }} &rarr;
                        </a>
                    </p>
                </div>
            </div>
        </section>
    </article>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;

@include mk.section;
@include mk.wrap;
@include mk.type;

// Consecutive cream bands continue one guide, so every band after the first is flush.
.tool-content .tool-content__section + .tool-content__section { padding-top: 0; }

// A reading measure for the guide; code blocks sit inside it.
.tool-content__prose {
    max-width: 860px;
}

.tool-content__label {
    margin-bottom: 0;
}

.tool-content__h2 {
    margin-bottom: 20px;
}

.tool-content__h3 {
    font-size: 16px;
    font-weight: 600;
    color: var(--vx-ink);
    margin: 0 0 10px;
}

.tool-content__body {
    font-size: 16px;
    color: var(--vx-fg-muted);
    line-height: 1.65;
    margin: 0 0 20px;

    :deep(code) {
        font-family: mk.$mono;
        font-size: 0.88em;
        color: var(--vx-ink);
        background: var(--vx-ink-05);
        padding: 2px 6px;
        border-radius: 6px;
    }

    :deep(a) {
        color: mk.$mint-on-light;
        text-decoration: underline;
        text-decoration-color: mk.mint(50%);
        text-underline-offset: 3px;

        &:hover { color: var(--vx-ink); }
    }
}

.tool-content__muted {
    font-size: 14px;
    color: var(--vx-fg-muted);
    margin: 12px 0 0;

    code {
        font-family: mk.$mono;
        font-size: 0.88em;
        color: var(--vx-ink);
        background: var(--vx-ink-05);
        padding: 2px 6px;
        border-radius: 6px;
    }
}

.tool-content__callout {
    background: var(--vx-white);
    border: 1px solid mk.$hair-soft;
    border-radius: 14px;
    padding: 22px;
    margin: 0 0 20px;

    p {
        font-size: 15px;
        color: var(--vx-fg-muted);
        line-height: 1.6;
        margin: 0;
    }
}

.tool-content__list,
.tool-content__steps {
    padding-left: 20px;
    margin: 0 0 24px;

    li {
        font-size: 15px;
        color: var(--vx-fg-muted);
        line-height: 1.8;
    }
}

.tool-content__steps li { padding-bottom: 4px; }

.tool-content__adv-block {
    margin-bottom: 28px;

    &:last-child { margin-bottom: 0; }
}

.tool-content__trouble-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
    gap: 20px;
}

.tool-content__trouble-card {
    background: var(--vx-white);
    border: 1px solid mk.$hair-soft;
    border-radius: 14px;
    padding: 22px;
}

.tool-content__trouble-title {
    font-size: 16px;
    font-weight: 600;
    color: var(--vx-ink);
    margin: 0 0 8px;
}

.tool-content__trouble-body {
    font-size: 14px;
    color: var(--vx-fg-muted);
    line-height: 1.55;
    margin: 0;
}

.tool-content__docs-bar {
    p {
        font-size: 15px;
        color: var(--vx-fg-muted);
        margin: 0 0 8px;
        overflow-wrap: anywhere;

        &:last-child { margin-bottom: 0; }
    }
}

.tool-content__link {
    color: mk.$mint-on-light;
    text-decoration: none;
    font-weight: 600;

    &:hover { color: var(--vx-ink); text-decoration: underline; }
}
</style>
