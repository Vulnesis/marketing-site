<script setup lang="ts">
import Prism from '@/lib/prism'
import 'prismjs/themes/prism-tomorrow.css'

interface Props {
    code: string
    language: string
    filename?: string
}

const props = defineProps<Props>()

const copied = ref(false)

// Prism encodes the text it wraps, so a code prop holding markup shows as text; the only elements in the result are Prism's own <span class="token">.
const highlighted = computed(() => {
    const lang = Prism.languages[props.language] || Prism.languages.bash

    return Prism.highlight(props.code, lang, props.language)
})

const copyCode = async (): Promise<void> => {
    try {
        await navigator.clipboard.writeText(props.code)
        copied.value = true
        setTimeout(() => { copied.value = false }, 2000)
    }
    catch {
        // Silently fail
    }
}
</script>

<template>
    <div class="codeblock">
        <div class="codeblock__header">
            <span v-if="filename" class="codeblock__filename">{{ filename }}</span>
            <span v-else class="codeblock__lang">{{ language }}</span>
            <button class="codeblock__copy" @click="copyCode">
                <VIcon :icon="copied ? 'mdi-check' : 'mdi-content-copy'" size="14" />
                <span>{{ copied ? 'Copied' : 'Copy' }}</span>
            </button>
        </div>
        <div class="codeblock__body">
            <pre class="codeblock__pre"><code v-html="highlighted"></code></pre>
        </div>
    </div>
</template>

<style scoped lang="scss">
// The marketing terminal (`mk-term`): mono on recessed ink. It reads the same on a
// cream band, an ink band and a console drawer, so it does not follow the theme.
@use "@styles/marketing" as mk;

.codeblock {
    border-radius: 12px;
    overflow: hidden;
    border: 1px solid mk.mint(20%);
    background: var(--vx-ink-3);
    margin: 0 0 24px;
}

.codeblock__header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 8px 16px;
    background: var(--vx-ink-2);
    border-bottom: 1px solid var(--vx-hairline-on-dark);
}

.codeblock__filename,
.codeblock__lang {
    font-family: mk.$mono;
    font-size: 12px;
    color: mk.$on-dark-faint;
}

.codeblock__copy {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    background: transparent;
    border: 1px solid var(--vx-hairline-on-dark);
    border-radius: 6px;
    padding: 4px 10px;
    color: mk.$on-dark-body;
    font-family: mk.$mono;
    font-size: 12px;
    cursor: pointer;
    transition: background 0.15s ease, color 0.15s ease, border-color 0.15s ease;

    &:hover {
        background: mk.mint(8%);
        border-color: mk.mint(40%);
        color: var(--vx-mint);
    }

    &:focus-visible { outline: 2px solid var(--vx-mint); outline-offset: 2px; }
}

.codeblock__body {
    padding: 14px 16px;
    overflow-x: auto;
}

.codeblock__pre {
    margin: 0;
    font-family: mk.$mono;
    font-size: 13px;
    line-height: 1.6;
    color: var(--vx-bone);
    white-space: pre;
    background: transparent !important;

    // Override Vuetify global styles on code/span elements inside v-html
    :deep(code) {
        color: var(--vx-bone);
        background: transparent;
        font-family: inherit;
        font-size: inherit;
        font-weight: inherit;
        padding: 0;
        border-radius: 0;

        &::before, &::after {
            content: none;
        }
    }

    // Prism tokens on the brand palette (mint keywords, sand strings, faint bone
    // comments). They must override Vuetify's specificity.
    :deep(.token.comment),
    :deep(.token.block-comment),
    :deep(.token.prolog),
    :deep(.token.doctype),
    :deep(.token.cdata) {
        color: mk.$on-dark-faint;
    }

    :deep(.token.punctuation) {
        color: mk.bone(70%);
    }

    :deep(.token.tag),
    :deep(.token.attr-name),
    :deep(.token.namespace),
    :deep(.token.deleted) {
        color: var(--vx-coral);
    }

    :deep(.token.function-name),
    :deep(.token.function) {
        color: var(--vx-cream);
    }

    :deep(.token.boolean),
    :deep(.token.number) {
        color: var(--vx-sand-amber);
    }

    :deep(.token.property),
    :deep(.token.class-name),
    :deep(.token.constant),
    :deep(.token.symbol) {
        color: var(--vx-mint-light);
    }

    :deep(.token.selector),
    :deep(.token.important),
    :deep(.token.atrule),
    :deep(.token.keyword),
    :deep(.token.builtin) {
        color: var(--vx-mint);
    }

    :deep(.token.string),
    :deep(.token.char),
    :deep(.token.attr-value),
    :deep(.token.regex),
    :deep(.token.variable) {
        color: var(--vx-sand);
    }

    :deep(.token.operator),
    :deep(.token.entity),
    :deep(.token.url) {
        color: mk.mint(80%);
    }
}
</style>
