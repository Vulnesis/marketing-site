<script setup lang="ts">
// The Text and Diff views. Text shows the final content of every file, manifests
// and the lockfiles generated from them; Diff shows what changed, with unchanged
// runs folded. Lockfiles are read only and say how they were generated. The text
// of a manifest is built from the person's choices, so to change it they go back
// to the Workflow view.
import { computed, ref, watch } from 'vue'
import CuratorChip from '@/components/curator/CuratorChip.vue'
import { escapeHTML, highlightLines, langForPath } from '@/components/belai/belai-view'
import VxNotice from '@/components/kit/VxNotice.vue'
import { countChanges, diffRows, hasChanges, lineDiff, splitLines, textRows, type DiffLine } from '@/shared/manifest-curator/lines'
import type { JobError } from '@/shared/manifest-curator/port'
import type { CuratorFile, LockStatus } from '@/shared/manifest-curator/types'

const props = defineProps<{
    files: CuratorFile[]
    mode: 'text' | 'diff'
    lockStatus: LockStatus
    lockErrors: JobError[]
}>()

interface Entry {
    file: CuratorFile
    lines: DiffLine[]
    added: number
    removed: number
    changed: boolean
}

const entries = computed<Entry[]>(() => props.files.map(file => {
    const lines = lineDiff(file.original, file.final)
    const { added, removed } = countChanges(lines)

    return { file, lines, added, removed, changed: hasChanges(lines) }
}))

const selected = ref(0)

watch(() => props.files.length, n => { if (selected.value >= n) selected.value = 0 })

const current = computed<Entry | undefined>(() => entries.value[selected.value])


// Highlighted once per file, as a whole, so a line keeps the context it had; each row then picks its line.
// The markup comes from highlight.js, which escapes the text it wraps.
const highlighted = computed(() => {
    const file = current.value?.file

    if (!file) return { original: [] as string[], final: [] as string[] }
    const lang = langForPath(file.path)

    return {
        original: highlightLines(splitLines(file.original).join('\n'), lang),
        final: highlightLines(splitLines(file.final).join('\n'), lang),
    }
})

const finalHtml = (n: number, fallback: string): string => highlighted.value.final[n - 1] ?? escapeHTML(fallback)
const originalHtml = (n: number, fallback: string): string => highlighted.value.original[n - 1] ?? escapeHTML(fallback)

const text = computed(() => (current.value ? textRows(current.value.lines) : []))
const diff = computed(() => (current.value ? diffRows(current.value.lines) : []))

// The rail lists manifests first, then the lockfiles generated from them; each
// row keeps its index into `entries`, which is what `selected` points at.
const groups = computed(() => {
    const rows = entries.value.map((entry, index) => ({ entry, index }))

    return [
        { id: 'manifest', label: 'Manifests', rows: rows.filter(r => r.entry.file.kind !== 'lock') },
        { id: 'lock', label: 'Lockfiles, generated', rows: rows.filter(r => r.entry.file.kind === 'lock') },
    ].filter(g => g.rows.length)
})

const totalAdded = computed<number>(() => entries.value.reduce((n, e) => n + e.added, 0))
const totalRemoved = computed<number>(() => entries.value.reduce((n, e) => n + e.removed, 0))

const railSub = (e: Entry): string => {
    if (e.file.kind === 'lock') {
        if (props.lockStatus === 'generating') return 'Generating…'

        return props.mode === 'diff' && e.changed ? `Generated, +${e.added} -${e.removed}` : 'Generated'
    }
    if (!e.changed) return 'No changes'

    return props.mode === 'diff' ? `+${e.added} -${e.removed}` : 'Edited'
}
</script>

<template>
    <div class="cu-code">
        <nav
            class="cu-code__rail"
            :aria-label="mode === 'diff' ? 'Changed files' : 'Final files'"
        >
            <div class="cu-code__sum">
                <span class="cu-code__eyebrow">{{ mode === 'diff' ? 'Changed files' : 'Final files' }}</span>
                <span
                    v-if="mode === 'diff'"
                    class="cu-code__counts"
                >
                    <span class="cu-code__add">+{{ totalAdded }}</span>
                    <span class="cu-code__del">-{{ totalRemoved }}</span>
                    <span class="cu-sr">lines across {{ entries.length }} {{ entries.length === 1 ? 'file' : 'files' }}</span>
                </span>
            </div>
            <template
                v-for="g in groups"
                :key="g.id"
            >
                <span class="cu-code__group">{{ g.label }}</span>
                <button
                    v-for="row in g.rows"
                    :key="row.entry.file.path"
                    type="button"
                    class="cu-code__file"
                    :aria-current="row.index === selected"
                    @click="selected = row.index"
                >
                    <VIcon
                        :icon="row.entry.file.kind === 'lock' ? 'mdi-lock-outline' : 'mdi-file-document-outline'"
                        size="18"
                        aria-hidden="true"
                    />
                    <span class="cu-code__fname">
                        <span class="cu-code__path">{{ row.entry.file.path }}</span>
                        <span class="cu-code__sub">{{ railSub(row.entry) }}</span>
                    </span>
                    <CuratorChip
                        v-if="row.entry.file.kind === 'lock'"
                        tone="mute"
                    >
                        Read only
                    </CuratorChip>
                    <CuratorChip
                        v-else-if="row.entry.changed"
                        tone="acc"
                    >
                        Changed
                    </CuratorChip>
                </button>
            </template>
            <p class="cu-code__hint">
                Manifests are built from your choices. Lockfiles are generated from them on our servers and are read only.
            </p>
        </nav>

        <section
            v-if="current"
            class="cu-code__pane"
        >
            <header class="cu-code__head">
                <h3 class="cu-code__title">
                    {{ current.file.path }}
                </h3>
                <CuratorChip tone="mute">
                    {{ current.file.ecosystem }}
                </CuratorChip>
                <CuratorChip
                    v-if="current.file.kind === 'lock'"
                    tone="acc"
                    icon="mdi-lock-outline"
                >
                    Generated, read only
                </CuratorChip>
                <span class="cu-code__spacer" />
                <span class="cu-code__stat">{{ mode === 'diff' ? `+${current.added} -${current.removed} lines` : `${text.length} lines` }}</span>
            </header>

            <VxNotice
                v-if="current.file.kind === 'lock' && lockStatus === 'generating'"
                tone="info"
                dense
            >
                Generating {{ current.file.path }} from your manifests. This changes again if you change a choice.
            </VxNotice>
            <VxNotice
                v-else-if="current.file.kind === 'lock'"
                tone="info"
                dense
            >
                Generated by <code>{{ current.file.generator }}</code> from the manifests. Change your choices and it is generated again.
            </VxNotice>
            <VxNotice
                v-if="lockStatus === 'failed' && current.file.kind === 'lock'"
                tone="error"
                dense
            >
                <span
                    v-for="e in lockErrors"
                    :key="e.message"
                >{{ e.message }}</span>
            </VxNotice>
            <VxNotice
                v-if="current.file.note"
                tone="warning"
                dense
            >
                {{ current.file.note }}
            </VxNotice>

            <div
                class="cu-lines"
                role="region"
                :aria-label="`${current.file.path}, ${mode}`"
                tabindex="0"
            >
                <template v-if="mode === 'text'">
                    <div
                        v-for="r in text"
                        :key="r.n"
                        class="cu-line"
                        :class="{ 'cu-line--add': r.changed }"
                    >
                        <span class="cu-line__no">{{ r.n }}</span>
                        <span class="cu-line__sign">{{ r.changed ? '+' : '' }}</span>
                        <!-- eslint-disable-next-line vue/no-v-html -->
                        <span
                            class="cu-line__text"
                            v-html="finalHtml(r.n, r.text)"
                        />
                    </div>
                </template>
                <template v-else>
                    <p
                        v-if="!current.changed"
                        class="cu-lines__none"
                    >
                        No changes in this file.
                    </p>
                    <div
                        v-for="(r, i) in current.changed ? diff : []"
                        :key="i"
                        class="cu-line cu-line--diff"
                        :class="[`cu-line--${r.kind}`]"
                    >
                        <template v-if="r.kind === 'fold'">
                            <span class="cu-line__fold">{{ r.text }}</span>
                        </template>
                        <template v-else>
                            <span class="cu-line__no">{{ r.oldNo ?? '' }}</span>
                            <span class="cu-line__no">{{ r.newNo ?? '' }}</span>
                            <span class="cu-line__sign">{{ r.kind === 'add' ? '+' : r.kind === 'del' ? '-' : '' }}</span>
                            <!-- eslint-disable-next-line vue/no-v-html -->
                            <span
                                class="cu-line__text"
                                v-html="r.kind === 'del' ? originalHtml(r.oldNo ?? 0, r.text) : finalHtml(r.newNo ?? 0, r.text)"
                            />
                        </template>
                    </div>
                </template>
            </div>
        </section>
    </div>
</template>

<style scoped lang="scss">
@use './curator' as c;

.cu-code {
    display: grid;
    min-height: 0;
    flex: 1 1 auto;
    grid-template-columns: 270px minmax(0, 1fr);

    @media (max-width: 860px) { grid-template-columns: minmax(0, 1fr); }
}

.cu-code__rail {
    display: flex;
    flex-direction: column;
    gap: 8px;
    padding: 14px 10px;
    border-right: 1px solid var(--vx-line);
    background: var(--vx-lane);
    overflow: auto;
}

.cu-code__eyebrow { @include c.eyebrow; }
.cu-code__sum { display: flex; align-items: baseline; justify-content: space-between; gap: 8px; padding: 0 8px 6px; border-bottom: 1px solid var(--vx-line); }
.cu-code__counts { display: inline-flex; gap: 6px; font-family: var(--font-mono); font-size: 0.78rem; font-weight: 600; }
.cu-code__add { color: var(--vx-ok-fg); }
.cu-code__del { color: var(--vx-danger-fg); }
.cu-code__group { padding: 6px 8px 0; color: var(--vx-text-muted); font-size: 0.68rem; font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase; }
.cu-sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }

.cu-code__file {
    display: flex;
    min-height: 48px;
    align-items: center;
    gap: 10px;
    padding: 0 12px;
    border: 1px solid transparent;
    border-radius: 8px;
    background: transparent;
    color: var(--vx-text);
    font: inherit;
    text-align: left;
    cursor: pointer;

    &:hover { background: var(--vx-raised); }
    &:focus-visible { outline: 2px solid var(--vx-accent-fg); outline-offset: 2px; }
    &[aria-current='true'] { background: var(--vx-accent-wash); box-shadow: inset 3px 0 0 var(--vx-selected); }
}

.cu-code__fname { display: flex; min-width: 0; flex: 1 1 auto; flex-direction: column; }
.cu-code__path { overflow: hidden; font-family: var(--font-mono); font-size: 0.82rem; text-overflow: ellipsis; white-space: nowrap; }
.cu-code__sub { color: var(--vx-text-muted); font-size: 0.74rem; }
.cu-code__hint { margin: auto 0 0; padding: 0 8px; color: var(--vx-text-muted); font-size: 0.76rem; }

.cu-code__pane { display: flex; min-width: 0; flex-direction: column; gap: 12px; padding: 16px 20px; overflow: hidden; }
.cu-code__head { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; }
.cu-code__title { margin: 0; font-family: var(--font-mono); font-size: 1rem; font-weight: 600; }
.cu-code__spacer { flex: 1 1 auto; }
.cu-code__stat { color: var(--vx-text-muted); font-family: var(--font-mono); font-size: 0.78rem; }

.cu-lines {
    min-height: 200px;
    flex: 1 1 auto;
    overflow: auto;
    border: 1px solid var(--vx-line);
    border-radius: 10px;
    background: var(--vx-raised);
    font-family: var(--font-mono);
    font-size: 0.8rem;
    line-height: 1.75;

    &:focus-visible { outline: 2px solid var(--vx-accent-fg); outline-offset: 2px; }
}

.cu-lines__none { margin: 0; padding: 16px; color: var(--vx-text-muted); font-family: var(--font-sans); }

.cu-line {
    display: grid;
    grid-template-columns: 52px 24px minmax(0, 1fr);
    padding-right: 12px;
    white-space: pre;

    &--diff { grid-template-columns: 48px 48px 24px minmax(0, 1fr); }
    &--add { background: var(--vx-ok-wash); }
    &--del { background: var(--vx-danger-wash); }
    &--fold { display: block; background: var(--vx-accent-wash); color: var(--vx-text-muted); }
}

.cu-line__text {
    :deep(.hljs-keyword), :deep(.hljs-built_in), :deep(.hljs-type) { color: var(--vx-accent-fg); }
    :deep(.hljs-attr), :deep(.hljs-attribute), :deep(.hljs-property), :deep(.hljs-title), :deep(.hljs-name) { color: var(--vx-accent-fg); }
    :deep(.hljs-string), :deep(.hljs-number), :deep(.hljs-literal), :deep(.hljs-symbol) { color: var(--vx-warn-fg); }
    :deep(.hljs-comment), :deep(.hljs-quote) { color: var(--vx-text-muted); font-style: italic; }
    :deep(.hljs-punctuation), :deep(.hljs-operator) { color: var(--vx-text-muted); }
}

.cu-line__no { padding-right: 10px; color: var(--vx-text-muted); text-align: right; user-select: none; }
.cu-line__no + .cu-line__sign, .cu-line__no + .cu-line__no { border-left: 0; }
.cu-line__sign { border-left: 1px solid var(--vx-line); font-weight: 700; text-align: center; user-select: none; }
.cu-line--add .cu-line__sign { color: var(--vx-ok-fg); }
.cu-line--del .cu-line__sign { color: var(--vx-danger-fg); }
.cu-line__fold { padding: 0 12px; font-family: var(--font-sans); }
</style>
