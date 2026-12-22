<script setup lang="ts">
// A documented request and the response it actually returns.
//
// Every pair rendered through this is a transcript taken from the live public
// API, not an illustration. That is the point: a reader can paste the request
// and compare. Responses are trimmed for length where the page says so, never
// edited for shape, a documented field that does not exist is worse than an
// undocumented one, because a reader will code against it.
import { computed, ref } from 'vue'

const props = defineProps<{
    request: string
    response: string
}>()

// Highlighting is done here rather than with a library because the page is
// served under a strict CSP and shipping a tokeniser for two grammars costs
// less than a highlighting bundle. Tokens are rendered as elements, never as
// v-html: the content is ours today, and a template that interpolates markup
// is the kind of thing that stops being safe when someone reuses it.
type Token = { text: string; kind: string }

const SHELL = [
    { kind: 'comment', re: /^#.*/ },
    { kind: 'string', re: /^'(?:[^'\\]|\\.)*'|^"(?:[^"\\]|\\.)*"/ },

    // Before `string`, a URL would be swallowed by an enclosing quote; after
    // `plain` it would never match. It sits here because it is the token a
    // reader is most often after, and a quoted URL split across a line
    // continuation is not a complete string on either line, so without this
    // the one thing worth highlighting renders as undifferentiated text.
    { kind: 'url', re: /^https?:\/\/[^\s'"\\]+/ },
    { kind: 'flag', re: /^--?[A-Za-z][\w-]*/ },
    { kind: 'cont', re: /^\\/ },
    { kind: 'command', re: /^\b(?:curl|dig|vulnetix|brew|scoop|nix|go|sh)\b/ },
    { kind: 'punct', re: /^['"]/ },
    { kind: 'plain', re: /^\s+|^[^\s'"#\\-]+|^-/ },
]

const JSON_RULES = [
    { kind: 'comment', re: /^\/\/.*/ },

    // A string immediately followed by a colon is a key. Colouring keys and
    // values alike is what makes a JSON block hard to scan.
    { kind: 'key', re: /^"(?:[^"\\]|\\.)*"(?=\s*:)/ },
    { kind: 'string', re: /^"(?:[^"\\]|\\.)*"/ },
    { kind: 'literal', re: /^\b(?:true|false|null)\b/ },
    { kind: 'number', re: /^-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/ },
    { kind: 'punct', re: /^[{}[\],:]/ },
    { kind: 'plain', re: /^\s+|^[^\s{}[\],:"]+/ },
]

function tokenise(source: string, rules: { kind: string; re: RegExp }[]): Token[][] {
    return source.split('\n').map(line => {
        const tokens: Token[] = []
        let rest = line

        while (rest.length > 0) {
            const hit = rules
                .map(rule => ({ kind: rule.kind, m: rule.re.exec(rest) }))
                .find(candidate => candidate.m)

            if (!hit?.m) {
                // Nothing matched: emit the character rather than spin. A
                // grammar gap should degrade to unhighlighted text, never to a
                // hung tab.
                tokens.push({ text: rest[0], kind: 'plain' })
                rest = rest.slice(1)
                continue
            }
            tokens.push({ text: hit.m[0], kind: hit.kind })
            rest = rest.slice(hit.m[0].length)
        }

        return tokens
    })
}

const requestLines = computed(() => tokenise(props.request, SHELL))
const responseLines = computed(() => tokenise(props.response, JSON_RULES))

const copied = ref('')

async function copy(what: 'request' | 'response') {
    try {
        await navigator.clipboard.writeText(what === 'request' ? props.request : props.response)
        copied.value = what
        setTimeout(() => (copied.value = ''), 1600)
    } catch {
        // Clipboard access can be refused by the browser. The text is on
        // screen and selectable either way, so this is not worth an error.
    }
}
</script>

<template>
    <div class="tdb">
        <div class="tdb__pane">
            <div class="tdb__head">
                <span class="tdb__label">Request</span>
                <button
                    type="button"
                    class="tdb__copy"
                    @click="copy('request')"
                >
                    {{ copied === 'request' ? 'Copied' : 'Copy' }}
                </button>
            </div>
            <pre class="tdb__code"><code><span
                v-for="(line, i) in requestLines"
                :key="i"
                class="tdb__line"
            ><span
                v-for="(token, j) in line"
                :key="j"
                :class="`t-${token.kind}`"
            >{{ token.text }}</span>
</span></code></pre>
        </div>

        <div class="tdb__pane">
            <div class="tdb__head">
                <span class="tdb__label">Response</span>
                <button
                    type="button"
                    class="tdb__copy"
                    @click="copy('response')"
                >
                    {{ copied === 'response' ? 'Copied' : 'Copy' }}
                </button>
            </div>
            <pre class="tdb__code"><code><span
                v-for="(line, i) in responseLines"
                :key="i"
                class="tdb__line"
            ><span
                v-for="(token, j) in line"
                :key="j"
                :class="`t-${token.kind}`"
            >{{ token.text }}</span>
</span></code></pre>
        </div>
    </div>
</template>

<style scoped>
.tdb {
    display: grid;
    gap: 0.9rem;
    margin: 1.15rem 0 2rem;
    align-items: start;
}

@media (min-width: 960px) {
    .tdb {
        grid-template-columns: 1fr 1fr;
    }
}

.tdb__pane { min-width: 0; }

.tdb__head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 0.4rem;
}

.tdb__label {
    font-family: var(--font-sans);
    font-size: 0.66rem;
    font-weight: 700;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: var(--vx-accent-fg);
}

.tdb__copy {
    font-family: var(--font-sans);
    font-size: 0.66rem;
    font-weight: 600;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: var(--vx-accent-fg);
    background: transparent;
    border: 1px solid var(--vx-mint-30);
    border-radius: 999px;
    padding: 0.15rem 0.6rem;
    cursor: pointer;
    transition: background var(--motion-fast, 150ms) ease,
                border-color var(--motion-fast, 150ms) ease;
}

.tdb__copy:hover {
    background: var(--vx-accent-wash);
    border-color: var(--vx-accent-fg);
}

/* Wide content scrolls inside its own box; the page itself must never scroll
   sideways on a phone. */
.tdb__code {
    margin: 0;
    padding: 0.9rem 1.05rem;
    border: 1px solid var(--vx-mint-20);
    border-radius: var(--radius-sm, 10px);
    background: var(--vx-ink);
    font-family: var(--font-mono);
    font-size: 0.76rem;
    line-height: 1.6;
    overflow-x: auto;
    overflow-y: auto;
    max-height: 26rem;
    white-space: pre;
    tab-size: 2;
}

/* The global `code` rule gives every inline code element an ink-tinted
   background and padding. Inside a block that is already ink, that reads as a
   dark patch on dark and the inherited page colour leaves the text almost
   invisible, which is exactly how this shipped the first time. */
.tdb__code code {
    display: block;
    padding: 0;
    background: none;
    border-radius: 0;
    font-size: inherit;
    color: var(--vx-bone);
}

/* Not display:block, each line already ends with a real newline character, and
   under `white-space: pre` a block would break the line a second time. Keeping
   the newline in the text is what makes a mouse selection copy correctly. */
.tdb__line { display: inline; }

/* Brand palette, not a generic dark theme: mint for structure, sand for the
   values a reader is actually hunting for, coral for the few tokens that carry
   a decision. */
.t-key      { color: var(--vx-mint); }
.t-string   { color: var(--vx-sand); }
.t-number   { color: var(--vx-mint-light); }
.t-literal  { color: var(--vx-sand-amber); }
.t-punct    { color: rgba(230, 235, 242, 0.45); }
.t-comment  { color: rgba(230, 235, 242, 0.45); font-style: italic; }
.t-command  { color: var(--vx-mint-light); font-weight: 600; }
.t-flag     { color: var(--vx-sand-amber); }
.t-url      { color: var(--vx-mint); }
.t-cont     { color: rgba(230, 235, 242, 0.45); }
.t-plain    { color: var(--vx-bone); }
</style>
