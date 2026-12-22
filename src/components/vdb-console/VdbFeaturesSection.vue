<script setup lang="ts">
import { Icon } from '@iconify/vue'
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { DOCS } from '@/shared/docs-links'

interface CodeLine {
    raw: string
    type: 'prompt' | 'path' | 'http-verb' | 'header' | 'claude'
}

interface Card {
    icon: string
    title: string
    description: string
    lines: CodeLine[]
    links: { label: string; href: string }[]
}

const CARDS: Card[] = [
    {
        icon: 'carbon:connect',
        title: 'MCP Server',
        description: '31 tools and 18 workflow prompts over live VDB data, for any MCP client. One URL and one header: nothing to install, no local binary, and no source code sent.',
        lines: [
            { raw: 'claude mcp add --transport http vulnetix \\', type: 'path' },
            { raw: '  https://mcp.vulnes.is/mcp', type: 'path' },
            { raw: 'Is CVE-2021-44228 still actively exploited?', type: 'claude' },
        ],
        links: [
            { label: 'MCP docs', href: DOCS.mcp },
            { label: 'Quickstart', href: DOCS.mcpQuickstart },
        ],
    },
    {
        icon: 'carbon:machine-learning-model',
        title: 'Coding Agents',
        description: 'A guard that answers when your agent adds a dependency, and skills at the path each host actually reads. Claude Code, Codex, Cursor, Copilot, Pi and more.',
        lines: [
            { raw: 'vulnesis agent install', type: 'path' },
            { raw: 'vulnesis agent hosts', type: 'path' },
            { raw: 'Fix all vulnerabilities, using safe harbour versions', type: 'claude' },
        ],
        links: [
            { label: 'Agent Guides', href: 'https://www.vulnes.is/agents' },
            { label: 'Strix docs', href: DOCS.pix },
        ],
    },
    {
        icon: 'carbon:terminal',
        title: 'CLI',
        description: 'Query vulnerabilities, exploits, fixes, and packages from your terminal. Pipes into scripts. Run in CI/CD.',
        lines: [
            { raw: 'brew install vulnesis/tap/vulnesis', type: 'prompt' },
            { raw: 'vulnesis auth login', type: 'prompt' },
            { raw: 'vulnesis vdb vuln CVE-2021-44228', type: 'prompt' },
        ],
        links: [
            { label: 'CLI docs', href: DOCS.cli },
            { label: 'Quick start', href: DOCS.cliQuickstart },
        ],
    },
    {
        icon: 'carbon:api',
        title: 'API',
        description: 'REST API with OpenAPI spec. Batch-native. Deterministic responses. Build it into your pipeline, your product, or your platform.',
        lines: [
            { raw: 'Authorization: ApiKey {org-id}:{api-key}', type: 'header' },
            { raw: 'GET /v1/vuln/CVE-2021-44228', type: 'http-verb' },
            { raw: 'GET /v1/packages/search?q=axios&ecosystem=npm', type: 'http-verb' },
        ],
        links: [
            { label: 'API Reference', href: 'https://api-vdb.vulnes.is/v2/spec/ui' },
            { label: 'OpenAPI Spec', href: 'https://api-vdb.vulnes.is/v2/spec' },
        ],
    },
]

// ── Typewriter state ──────────────────────────────────────────────────────────

const activeCard = ref(0)
const completedLines = ref<string[]>([])
const currentLineChars = ref(0)
const cursorVisible = ref(true)

let timer: ReturnType<typeof setTimeout> | null = null
let cursorTimer: ReturnType<typeof setInterval> | null = null

function currentCard(): Card {
    return CARDS[activeCard.value]
}

function currentLine(): CodeLine | undefined {
    return currentCard().lines[completedLines.value.length]
}

function scheduleNext(fn: () => void, delay: number) {
    timer = setTimeout(fn, delay)
}

function typeChar() {
    const line = currentLine()
    if (!line) return

    if (currentLineChars.value < line.raw.length) {
        currentLineChars.value++
        scheduleNext(typeChar, 40 + Math.random() * 25)
    }
    else {
        // Line complete: pause then advance to next line
        scheduleNext(() => {
            completedLines.value = [...completedLines.value, line.raw]
            currentLineChars.value = 0

            if (completedLines.value.length < currentCard().lines.length) {
                // Start next line after a brief gap
                scheduleNext(typeChar, 300)
            }
            else {
                // All lines done: pause then move to next card
                scheduleNext(nextCard, 2200)
            }
        }, 350)
    }
}

function nextCard() {
    completedLines.value = []
    currentLineChars.value = 0
    activeCard.value = (activeCard.value + 1) % CARDS.length
    scheduleNext(typeChar, 400)
}

function renderedTyping(): string {
    const line = currentLine()
    if (!line) return ''

    return line.raw.slice(0, currentLineChars.value)
}

onMounted(() => {
    cursorTimer = setInterval(() => {
        cursorVisible.value = !cursorVisible.value
    }, 530)

    scheduleNext(typeChar, 800)
})

onBeforeUnmount(() => {
    if (timer) clearTimeout(timer)
    if (cursorTimer) clearInterval(cursorTimer)
})
</script>

<template>
    <section
        id="features"
        class="vdb-features"
    >
        <VContainer>
            <p class="vdb-features__label">
                Get Started
            </p>
            <h2 class="vdb-features__heading">
                The most complete vulnerability database.<br>Where you need it.
            </h2>

            <div class="vdb-features__stack">
                <div
                    v-for="(card, idx) in CARDS"
                    :key="card.title"
                    class="vdb-features__card"
                >
                    <div class="vdb-features__card-info">
                        <div class="vdb-features__card-header">
                            <Icon
                                :icon="card.icon"
                                class="vdb-features__card-icon"
                            />
                            <h3 class="vdb-features__card-title">
                                {{ card.title }}
                            </h3>
                        </div>
                        <p class="vdb-features__card-desc">
                            {{ card.description }}
                        </p>
                        <div class="vdb-features__links">
                            <a
                                v-for="link in card.links"
                                :key="link.label"
                                :href="link.href"
                                target="_blank"
                                rel="noopener noreferrer"
                                class="vdb-features__link"
                            >{{ link.label }} →</a>
                        </div>
                    </div>

                    <div class="vdb-features__code">
                        <template v-if="idx !== activeCard">
                            <div
                                v-for="(line, li) in card.lines"
                                :key="li"
                                class="vdb-features__code-line"
                            >
                                <span
                                    v-if="line.type === 'claude'"
                                    class="vdb-features__claude"
                                >❯ </span>
                                <span
                                    v-if="line.type === 'prompt'"
                                    class="vdb-features__prompt"
                                >$ </span>
                                <span :class="`vdb-features__code-${line.type}`">{{ line.raw }}</span>
                            </div>
                        </template>
                        <template v-else>
                            <div
                                v-for="(lineText, li) in completedLines"
                                :key="`done-${li}`"
                                class="vdb-features__code-line"
                            >
                                <span
                                    v-if="card.lines[li].type === 'claude'"
                                    class="vdb-features__claude"
                                >❯ </span>
                                <span
                                    v-if="card.lines[li].type === 'prompt'"
                                    class="vdb-features__prompt"
                                >$ </span>
                                <span :class="`vdb-features__code-${card.lines[li].type}`">{{ lineText }}</span>
                            </div>
                            <div
                                v-if="completedLines.length < card.lines.length"
                                class="vdb-features__code-line"
                            >
                                <span
                                    v-if="currentLine()?.type === 'claude'"
                                    class="vdb-features__claude"
                                >❯ </span>
                                <span
                                    v-if="currentLine()?.type === 'prompt'"
                                    class="vdb-features__prompt"
                                >$ </span>
                                <span :class="`vdb-features__code-${currentLine()?.type}`">{{ renderedTyping() }}</span><span
                                    class="vdb-features__cursor"
                                    :class="{ 'vdb-features__cursor--on': cursorVisible }"
                                >▌</span>
                            </div>
                        </template>
                    </div>
                </div>
            </div>
        </VContainer>
    </section>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;

// The band flips with the theme; the feature cards on it are ink in both themes, so they
// use the non-flipping brand tokens.
$dark: var(--vx-text);
$cyan: var(--vx-mint);

.vdb-features {
    background: var(--vx-lane);
    padding: 80px 0 96px;
}

.vdb-features__label {
    font-size: 0.72rem;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.14em;
    color: var(--vx-accent-fg);
    margin: 0 0 20px;
}

.vdb-features__heading {
    font-family: mk.$display;
    font-size: clamp(2.2rem, 4vw, 3.25rem);
    font-weight: 700;
    color: $dark;
    line-height: 1.1;
    margin: 0 0 40px;
}

// ── Stack layout ──────────────────────────────────────────────────────────────

.vdb-features__stack {
    display: flex;
    flex-direction: column;
    gap: 16px;
}

// ── Card (horizontal) ─────────────────────────────────────────────────────────

.vdb-features__card {
    background: var(--vx-ink-2);
    border-radius: 12px;
    padding: 2rem;
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 2rem;
    align-items: center;

    @media (max-width: 768px) {
        grid-template-columns: 1fr;
    }
}

.vdb-features__card-info {
    display: flex;
    flex-direction: column;
    gap: 12px;
}

.vdb-features__card-header {
    display: flex;
    align-items: center;
    gap: 10px;
}

.vdb-features__card-icon {
    width: 28px;
    height: 28px;
    color: $cyan;
    flex-shrink: 0;
}

.vdb-features__card-title {
    font-size: 1.15rem;
    font-weight: 700;
    color: var(--vx-white);
    margin: 0;
}

.vdb-features__card-desc {
    font-size: 0.9rem;
    color: rgba(255, 255, 255, 0.6);
    line-height: 1.55;
    margin: 0;
}

// ── Code block ────────────────────────────────────────────────────────────────

.vdb-features__code {
    background: rgba(0, 0, 0, 0.45);
    border-radius: 8px;
    padding: 16px;
    font-family: var(--font-mono);
    font-size: 0.82rem;
    line-height: 1.8;
    min-height: 100px;
    overflow: hidden;
}

.vdb-features__code-line {
    display: flex;
    align-items: baseline;
    white-space: pre;
    overflow: hidden;
    text-overflow: ellipsis;
}

.vdb-features__prompt {
    color: rgba(255, 255, 255, 0.3);
    user-select: none;
    flex-shrink: 0;
}

.vdb-features__code-prompt {
    color: rgba(255, 255, 255, 0.9);
}

.vdb-features__claude {
    color: rgba(255, 255, 255, 0.3);
    user-select: none;
    flex-shrink: 0;
}

.vdb-features__code-claude {
    color: rgba(255, 255, 255, 0.9);
}

.vdb-features__code-path {
    color: $cyan;
}

.vdb-features__code-http-verb {
    color: $cyan;
}

.vdb-features__code-header {
    color: rgba(255, 255, 255, 0.75);
}

.vdb-features__cursor {
    opacity: 0;
    color: $cyan;
    transition: opacity 0.08s;

    &--on {
        opacity: 1;
    }
}

// ── Links ─────────────────────────────────────────────────────────────────────

.vdb-features__links {
    display: flex;
    gap: 16px;
    flex-wrap: wrap;
    margin-top: 4px;
}

.vdb-features__link {
    color: $cyan;
    font-size: 0.85rem;
    font-weight: 500;
    text-decoration: none;
    transition: opacity 0.15s;

    &:hover {
        opacity: 0.75;
        text-decoration: underline;
    }
}
</style>
