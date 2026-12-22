<script setup lang="ts">
// Twelve verified clients and the exact entry each one expects. The three
// clients that spell the config differently (and Claude Code's command) are
// marked on the button and highlighted in the snippet, because a config copied
// between clients parses fine and never connects.
import ProviderMark from '@/components/ai/ProviderMark.vue'
import { MCP_CLIENTS, clientConfig, clientDocsUrl, hasQuirk, quirkLabel, type McpClient } from '@shared/mcp-server-page'
import { computed, ref } from 'vue'

const emit = defineEmits<{ pick: [name: string], docs: [name: string] }>()

const selected = ref<number>(0)
const client = computed<McpClient>(() => MCP_CLIENTS[selected.value])
const config = computed<string>(() => clientConfig(client.value))

// The word to highlight in the snippet: the field this client spells its own way.
const trap = computed<string | null>(() => {
    const c = client.value
    if (c.cli) return null
    if (c.root !== 'mcpServers') return `"${c.root}"`
    if (c.urlField !== 'url') return `"${c.urlField}"`

    return null
})

interface Piece { text: string, hl: boolean }

const pieces = computed<Piece[]>(() => {
    const t = trap.value
    if (!t) return [{ text: config.value, hl: false }]

    const at = config.value.indexOf(t)

    return [
        { text: config.value.slice(0, at), hl: false },
        { text: t, hl: true },
        { text: config.value.slice(at + t.length), hl: false },
    ]
})

const pick = (i: number): void => {
    selected.value = i
    emit('pick', MCP_CLIENTS[i].name)
}
</script>

<template>
    <div class="cc">
        <div
            class="cc__grid"
            role="group"
            aria-label="Client"
        >
            <button
                v-for="(c, i) in MCP_CLIENTS"
                :key="c.name"
                type="button"
                :class="{ 'is-on': i === selected, 'has-quirk': hasQuirk(c) }"
                :aria-pressed="i === selected"
                @click="pick(i)"
            >
                <ProviderMark
                    v-if="c.markSlug"
                    :slug="c.markSlug"
                    :size="18"
                />
                <span class="cc__name">{{ c.name }}</span>
                <small>{{ quirkLabel(c) }}</small>
            </button>
        </div>

        <div
            class="cc__body"
            aria-live="polite"
        >
            <div class="cc__term">
                <div class="cc__bar">
                    <i /><i /><i />
                    <span>{{ client.cli ? 'terminal' : `MCP config for ${client.name}` }}</span>
                </div>
                <pre><code><template
                    v-for="(p, i) in pieces"
                    :key="i"
                ><mark
                    v-if="p.hl"
                    class="cc__hl"
                >{{ p.text }}</mark><template v-else>{{ p.text }}</template></template></code></pre>
            </div>
            <div class="cc__text">
                <h3>{{ client.name }}</h3>
                <p>{{ client.note }}</p>
                <p class="cc__small">
                    Most clients read their MCP config once at launch, so restart instead of reloading. Then ask
                    something training data cannot answer.
                </p>
                <a
                    :href="clientDocsUrl(client)"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="cc__docs"
                    @click="emit('docs', client.name)"
                >The {{ client.name }} tutorial</a>
            </div>
        </div>
    </div>
</template>

<style scoped lang="scss">
@use "@styles/marketing" as mk;

.cc__grid {
    display: grid;
    grid-template-columns: repeat(6, minmax(0, 1fr));
    gap: 8px;

    button {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 3px;
        min-height: 64px;
        padding: 8px;
        border: 1px solid mk.$hair-soft;
        border-radius: 10px;
        background: var(--vx-white);
        font-family: mk.$sans;
        font-size: 14px;
        font-weight: 600;
        color: var(--vx-ink);
        text-align: center;
        cursor: pointer;
        transition: box-shadow 0.2s ease;

        small { font-family: mk.$mono; font-size: 10px; color: var(--vx-fg-muted); }
        &.has-quirk small { color: var(--vx-ink); text-decoration: underline; text-decoration-color: var(--vx-sand-amber); text-underline-offset: 3px; }
        &:hover { box-shadow: var(--shadow-pop); }
        &:focus-visible { outline: 2px solid var(--vx-mint-strong); outline-offset: 2px; }

        &.is-on {
            background: var(--vx-ink);
            border-color: var(--vx-ink);
            color: var(--vx-cream);

            small { color: var(--vx-sand-amber); }
        }
    }
}

.cc__body {
    display: grid;
    grid-template-columns: minmax(0, 1.2fr) minmax(0, 0.8fr);
    gap: 32px;
    align-items: start;
    margin-top: 22px;
}

.cc__term {
    border-radius: 12px;
    overflow: hidden;
    background: var(--vx-ink-3);
    border: 1px solid var(--vx-mint-30);
    box-shadow: mk.$frame-shadow;

    pre {
        margin: 0;
        padding: 18px 20px;
        font-family: mk.$mono;
        font-size: 12.5px;
        line-height: 1.7;
        color: var(--vx-bone);
        overflow-x: auto;
        white-space: pre;
    }

    // Vuetify styles bare `code`; inside the terminal it must read as terminal text.
    code { padding: 0; background: none; color: inherit; font: inherit; }
}

.cc__bar {
    display: flex;
    align-items: center;
    gap: 6px;
    height: 30px;
    padding: 0 12px;
    background: var(--vx-ink-2);

    i { display: block; width: 9px; height: 9px; border-radius: 50%; background: mk.bone(25%); }
    span { margin-left: 8px; font-family: mk.$mono; font-size: 11px; color: mk.bone(65%); }
}

.cc__hl { background: var(--vx-sand-amber-15); color: var(--vx-sand-amber); border-radius: 6px; padding: 0 3px; }

.cc__text {
    h3 { margin: 0 0 10px; font-family: mk.$display; font-size: 34px; font-weight: 400; line-height: 1.1; color: var(--vx-ink); }
    p { margin: 0 0 12px; font-size: 15px; line-height: 1.6; color: var(--vx-fg-muted); }
}

.cc__text .cc__small { font-size: 14px; }
.cc__docs { font-weight: 600; font-size: 15px; text-decoration: none; color: mk.$mint-on-light; }
.cc__docs:hover { color: var(--vx-ink); }

@media (prefers-reduced-motion: reduce) {
    .cc__grid button { transition: none; }
}

@media (max-width: mk.$bp-md) {
    .cc__grid { grid-template-columns: repeat(3, minmax(0, 1fr)); }
    .cc__body { grid-template-columns: 1fr; }
}
</style>
