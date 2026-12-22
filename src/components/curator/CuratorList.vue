<script setup lang="ts">
// The Workflow view: packages grouped by what needs the person, each a row that
// opens into its version history, the problems in its resolved tree and, for a
// transitive problem, the three ways to deal with it. Presentational: it renders
// the list built by buildList and reports what the person did.
import { computed } from 'vue'
import CuratorChip from '@/components/curator/CuratorChip.vue'
import CuratorVersionStrip from '@/components/curator/CuratorVersionStrip.vue'
import CuratorNoVersion from '@/components/curator/CuratorNoVersion.vue'
import type { DetailItem, ListItem, RowItem } from '@/shared/manifest-curator/list'
import type { NoVersionChoice, RouteId } from '@/shared/manifest-curator/types'
import type { TreeKid } from '@/shared/manifest-curator/evaluate'

const props = defineProps<{
    items: ListItem[]
    showSame: boolean
}>()

const emit = defineEmits<{
    toggle: [key: string]
    include: [key: string]
    accept: [key: string]
    acceptAll: [keys: string[]]
    pick: [key: string, version: string]
    unpin: [key: string]
    leave: [key: string]
    route: [key: string, route: RouteId]
    noVersion: [key: string, choice: NoVersionChoice]
    manualVersion: [key: string, typed: string]
    openPackage: [name: string, ecosystem: string]
    toggleSame: []
    showMore: []
}>()

const GROUPS = {
    needs: { title: 'Needs your decision', sub: 'Majors, downgrades and anything with no safe version. Held back until you accept.' },
    ready: { title: 'Ready to ship', sub: 'Direct updates and overrides the policy picked.' },
    same: { title: 'No change', sub: 'Already clean, cleared by a parent, or left as is.' },
} as const

const needsKeys = computed<string[]>(() => props.items
    .filter((i): i is RowItem => i.type === 'row' && i.evaluated.group === 'needs')
    .map(i => i.key))

// A row that cannot be ticked shows why instead of a greyed box.
const canInclude = (i: RowItem): boolean => {
    const e = i.evaluated

    return e.changed && !e.needs && !(e.pkg.transitive && (e.cleared || e.route === 'leave'))
}

const stateOf = (i: RowItem): { icon: string, label: string, tone: 'warn' | 'ok' | 'mute' } => {
    const e = i.evaluated

    if (e.needs && e.changed) return { icon: 'mdi-pause-circle-outline', label: 'Held back, not in the pull request until you accept it', tone: 'warn' }
    if (e.cleared) return { icon: 'mdi-check-circle-outline', label: 'Cleared by its parent, nothing to write', tone: 'ok' }
    if (e.needs) return { icon: 'mdi-alert-circle-outline', label: 'Needs your decision', tone: 'warn' }
    if (e.pkg.transitive && e.route === 'leave') return { icon: 'mdi-minus-circle-outline', label: 'Left as is', tone: 'mute' }

    return { icon: 'mdi-minus-circle-outline', label: 'No change', tone: 'mute' }
}

const itemKey = (item: ListItem): string => (item.type === 'head' || item.type === 'more' ? `${item.type}-${item.group}` : `${item.type}-${item.key}`)

// Up and Down move between rows, so a long list is not all Tab stops.
const onKey = (e: KeyboardEvent): void => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return
    const target = e.target as HTMLElement

    if (!target.classList.contains('cu-row__main')) return
    const all = Array.from((e.currentTarget as HTMLElement).querySelectorAll<HTMLElement>('.cu-row__main'))
    const next = all[all.indexOf(target) + (e.key === 'ArrowDown' ? 1 : -1)]

    if (next) {
        e.preventDefault()
        next.focus()
    }
}

const KID_CHIP = {
    cleared: { tone: 'ok', text: 'Cleared by this change', icon: 'mdi-check-circle-outline' },
    queued: { tone: 'acc', text: 'Override queued', icon: 'mdi-pin-outline' },
    open: { tone: 'warn', text: 'Needs an override', icon: 'mdi-alert-outline' },
    clean: { tone: 'mute', text: 'Clean', icon: 'mdi-check-circle-outline' },
} as const

const kidChip = (k: TreeKid): typeof KID_CHIP[keyof typeof KID_CHIP] => KID_CHIP[k.state]

const rowName = (i: RowItem): string => i.evaluated.pkg.name

const where = (i: RowItem): string => {
    const p = i.evaluated.pkg

    return p.transitive ? `transitive, via ${p.transitive.viaLabel}` : `${p.file} > ${p.section ?? ''}`.replace(/ > $/, '')
}

const KIND_TEXT: Record<string, string> = { major: 'Major', minor: 'Minor', patch: 'Patch', downgrade: 'Downgrade', none: '' }

const routeText = (d: DetailItem, id: RouteId): { label: string, hint: string } => {
    const t = d.evaluated.pkg.transitive
    const option = d.routes.find(r => r.id === id)

    if (id === 'override') return { label: 'Pin it here', hint: `Writes ${t?.section}. ${t?.viaLabel} keeps its own version.` }
    if (id === 'parent') {
        return option?.available
            ? { label: `Upgrade ${option.parent} instead`, hint: `${option.parent} ${t?.clearedBy?.from} or newer clears it. Opens that row.` }
            : { label: 'Upgrade the parent', hint: 'No single parent clears it. Upgrade the ones you own.' }
    }

    return { label: 'Leave it', hint: 'Stays flagged and out of the pull request.' }
}

const onRoute = (d: DetailItem, id: RouteId): void => {
    if (id === 'parent') {
        const parent = d.routes.find(r => r.id === 'parent')?.parent

        if (parent) emit('openPackage', parent, d.evaluated.pkg.ecosystem)

        return
    }
    emit('route', d.key, id)
}
</script>

<template>
    <div
        class="cu-list"
        @keydown="onKey"
    >
        <template
            v-for="item in items"
            :key="itemKey(item)"
        >
            <div
                v-if="item.type === 'head'"
                class="cu-head"
                :class="`cu-head--${item.group}`"
            >
                <span
                    class="cu-head__dot"
                    :class="`cu-head__dot--${item.group}`"
                    aria-hidden="true"
                />
                <h3 class="cu-head__title">
                    {{ GROUPS[item.group].title }}
                </h3>
                <span
                    class="cu-head__count"
                    :class="`cu-head__count--${item.group}`"
                >{{ item.count }}</span>
                <span class="cu-head__sub">{{ GROUPS[item.group].sub }}</span>
                <span class="cu-spacer" />
                <button
                    v-if="item.group === 'needs'"
                    type="button"
                    class="cu-btn cu-btn--warn"
                    @click="emit('acceptAll', needsKeys)"
                >
                    Accept all {{ item.count }}
                </button>
                <button
                    v-if="item.group === 'same'"
                    type="button"
                    class="cu-btn"
                    :aria-expanded="showSame"
                    @click="emit('toggleSame')"
                >
                    {{ showSame ? 'Hide' : 'Show' }}
                </button>
            </div>

            <div
                v-else-if="item.type === 'more'"
                class="cu-more"
            >
                <button
                    type="button"
                    class="cu-btn"
                    @click="emit('showMore')"
                >
                    Show {{ item.hidden }} more
                </button>
            </div>

            <div
                v-else-if="item.type === 'row'"
                class="cu-row"
                :class="{ 'cu-row--open': item.open }"
            >
                <label
                    v-if="canInclude(item)"
                    class="cu-row__check"
                >
                    <input
                        type="checkbox"
                        :checked="item.evaluated.included"
                        :aria-label="`Include ${rowName(item)} in the pull request`"
                        @change="emit('include', item.key)"
                    >
                </label>
                <span
                    v-else
                    class="cu-row__check cu-row__check--na"
                    :class="`cu-row__check--${stateOf(item).tone}`"
                >
                    <VIcon
                        :icon="stateOf(item).icon"
                        size="18"
                        role="img"
                        :aria-label="stateOf(item).label"
                    />
                </span>
                <button
                    type="button"
                    class="cu-row__main"
                    :aria-expanded="item.open"
                    @click="emit('toggle', item.key)"
                >
                    <span class="cu-row__name">
                        <span class="cu-row__pkg">{{ rowName(item) }}</span>
                        <span class="cu-row__where">{{ where(item) }}</span>
                    </span>
                    <span class="cu-row__path">
                        <span class="cu-row__from">{{ item.evaluated.pkg.installed }}</span>
                        <template v-if="item.evaluated.changed">
                            <VIcon
                                icon="mdi-arrow-right"
                                size="13"
                                aria-hidden="true"
                            />
                            <span class="cu-row__to">{{ item.evaluated.target }}</span>
                        </template>
                        <span
                            v-if="KIND_TEXT[item.evaluated.kind]"
                            class="cu-kind"
                            :class="`cu-kind--${item.evaluated.kind}`"
                        >{{ KIND_TEXT[item.evaluated.kind] }}</span>
                    </span>
                    <span class="cu-row__why">
                        <CuratorChip
                            v-for="r in item.reasons"
                            :key="r.text"
                            :tone="r.tone"
                        >{{ r.text }}</CuratorChip>
                    </span>
                    <VIcon
                        icon="mdi-chevron-down"
                        size="18"
                        class="cu-row__chev"
                        aria-hidden="true"
                    />
                </button>
            </div>

            <div
                v-else
                class="cu-detail"
            >
                <p class="cu-detail__note">
                    {{ item.note }}
                </p>
                <p
                    v-if="item.evaluated.pkg.transitive"
                    class="cu-detail__chain"
                >
                    {{ item.evaluated.pkg.transitive.chain }}
                </p>

                <p
                    v-if="item.source"
                    class="cu-source"
                >
                    <VIcon
                        icon="mdi-tag-outline"
                        size="16"
                        aria-hidden="true"
                    />
                    <span><b>Versions from {{ item.source.label }}:</b> {{ item.source.note }}. Safe Harbour has no registry record, so the repository's releases were checked the same way.</span>
                </p>

                <CuratorNoVersion
                    v-if="item.noVersion"
                    :name="item.evaluated.pkg.name"
                    :ecosystem="item.evaluated.pkg.ecosystem"
                    :installed="item.evaluated.pkg.installed"
                    :choice="item.noVersion.choice"
                    :manual="item.noVersion.manual"
                    @choose="c => emit('noVersion', item.key, c)"
                    @manual="t => emit('manualVersion', item.key, t)"
                />

                <div
                    v-if="item.routes.length"
                    class="cu-routes"
                    role="group"
                    aria-label="How to deal with this problem"
                >
                    <button
                        v-for="r in item.routes"
                        :key="r.id"
                        type="button"
                        class="cu-route"
                        :aria-pressed="r.pressed"
                        :disabled="!r.available"
                        @click="onRoute(item, r.id)"
                    >
                        <span
                            class="cu-route__radio"
                            aria-hidden="true"
                        />
                        <span>
                            <span class="cu-route__label">{{ routeText(item, r.id).label }}</span>
                            <span class="cu-route__hint">{{ routeText(item, r.id).hint }}</span>
                        </span>
                    </button>
                </div>

                <CuratorVersionStrip
                    :cells="item.cells"
                    @pick="v => emit('pick', item.key, v)"
                />

                <div
                    v-if="item.kids.length"
                    class="cu-tree"
                >
                    <span class="cu-eyebrow">Problems in its resolved tree</span>
                    <div
                        v-for="k in item.kids"
                        :key="k.pkg.key"
                        class="cu-tree__node"
                    >
                        <VIcon
                            :icon="kidChip(k).icon"
                            size="16"
                            aria-hidden="true"
                            :class="`cu-tree__glyph--${kidChip(k).tone}`"
                        />
                        <span class="cu-tree__name">{{ k.pkg.name }}</span>
                        <span class="cu-tree__ver">{{ k.pkg.installed }}</span>
                        <span class="cu-tree__problem">{{ k.pkg.problem }}</span>
                        <span class="cu-spacer" />
                        <CuratorChip :tone="kidChip(k).tone">
                            {{ kidChip(k).text }}
                        </CuratorChip>
                    </div>
                </div>

                <div class="cu-actions">
                    <button
                        v-if="item.canAccept"
                        type="button"
                        class="cu-btn cu-btn--primary"
                        @click="emit('accept', item.key)"
                    >
                        <VIcon
                            icon="mdi-check"
                            size="16"
                            aria-hidden="true"
                        />
                        Accept {{ item.evaluated.target }}
                    </button>
                    <button
                        v-if="item.hasPin"
                        type="button"
                        class="cu-btn"
                        @click="emit('unpin', item.key)"
                    >
                        <VIcon
                            icon="mdi-undo"
                            size="16"
                            aria-hidden="true"
                        />
                        Follow the policy
                    </button>
                    <button
                        v-if="!item.evaluated.pkg.transitive && !item.noVersion"
                        type="button"
                        class="cu-btn cu-btn--ghost"
                        @click="emit('leave', item.key)"
                    >
                        {{ item.leftOut ? 'Include again' : 'Leave out of this pull request' }}
                    </button>
                </div>
            </div>
        </template>
    </div>
</template>

<style scoped lang="scss">
@use './curator' as c;

.cu-spacer { flex: 1 1 auto; }
.cu-more { padding: 12px 20px; border-bottom: 1px solid var(--vx-line); }

.cu-btn {
    @include c.btn;
    @include c.btn-sm;

    &--primary { @include c.btn-primary; }
    &--ghost { @include c.btn-ghost; }
    &--warn { border-color: var(--vx-warn-line); color: var(--vx-warn-fg); font-weight: 600; }
}

.cu-head {
    position: sticky;
    top: 0;
    z-index: 2;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px 12px;
    padding: 12px 20px;
    border-top: 1px solid var(--vx-line);
    border-bottom: 1px solid var(--vx-line);
    background: var(--vx-raised);

    // The tint sits on an opaque ground so rows do not show through while sticky.
    &--needs { background: linear-gradient(var(--vx-warn-wash), var(--vx-warn-wash)), var(--vx-raised); box-shadow: inset 4px 0 0 var(--vx-warn-line); }
    &--ready { box-shadow: inset 4px 0 0 var(--vx-accent-fill); }
}

.cu-head__dot {
    width: 10px;
    height: 10px;
    border-radius: 50%;

    &--needs { background: var(--vx-warn-line); }
    &--ready { background: var(--vx-accent-fill); }
    &--same { background: var(--vx-line-strong); }
}

.cu-head__title { margin: 0; font-size: 0.95rem; font-weight: 600; }

.cu-head__count {
    min-width: 24px;
    padding: 1px 8px;
    border-radius: 999px;
    font-size: 0.75rem;
    font-weight: 700;
    text-align: center;

    &--needs { background: var(--vx-warn-fg); color: var(--vx-raised); }
    &--ready { background: var(--vx-accent-fill); color: var(--vx-on-accent); }
    &--same { background: var(--vx-lane); color: var(--vx-text); }
}

.cu-head__sub { color: var(--vx-text-muted); font-size: 0.78rem; }

.cu-row {
    display: grid;
    grid-template-columns: 52px minmax(0, 1fr);
    border-bottom: 1px solid var(--vx-line);
    background: var(--vx-raised);

    &--open { background: var(--vx-accent-wash); border-bottom-color: transparent; }
}

.cu-row__check {
    display: flex;
    min-height: 56px;
    align-items: center;
    justify-content: center;
    cursor: pointer;

    input { width: 18px; height: 18px; margin: 0; accent-color: var(--vx-accent-fill); cursor: pointer; }
    input:disabled { cursor: default; }

    &--na { cursor: default; color: var(--vx-text-muted); }
    &--warn { color: var(--vx-warn-fg); }
    &--ok { color: var(--vx-ok-fg); }
}

.cu-row__main {
    display: grid;
    width: 100%;
    min-height: 56px;
    grid-template-columns: minmax(150px, 1.1fr) minmax(200px, 1.2fr) minmax(0, 1fr) 24px;
    align-items: center;
    gap: 14px;
    padding: 6px 20px 6px 0;
    border: 0;
    background: transparent;
    color: var(--vx-text);
    font: inherit;
    text-align: left;
    cursor: pointer;

    &:hover { background: var(--vx-accent-wash); }
    &:focus-visible { outline: 2px solid var(--vx-accent-fg); outline-offset: -2px; }

    @media (max-width: 760px) { grid-template-columns: minmax(0, 1fr) 24px; .cu-row__path, .cu-row__why { grid-column: 1; } }
}

.cu-row__name { display: flex; min-width: 0; flex-direction: column; }
.cu-row__pkg { overflow: hidden; font-family: var(--font-mono); font-size: 0.88rem; font-weight: 600; text-overflow: ellipsis; white-space: nowrap; }
.cu-row__where { color: var(--vx-text-muted); font-family: var(--font-mono); font-size: 0.72rem; }
.cu-row__path { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; font-family: var(--font-mono); font-size: 0.84rem; }
.cu-row__from { color: var(--vx-text-muted); }
.cu-row__to { font-weight: 700; }
.cu-row__why { display: flex; flex-wrap: wrap; gap: 6px; }
.cu-row__chev { color: var(--vx-text-muted); transition: transform 0.15s; }
.cu-row--open .cu-row__chev { transform: rotate(180deg); }

.cu-kind {
    padding: 1px 7px;
    border-radius: 5px;
    font-family: var(--font-sans);
    font-size: 0.7rem;
    font-weight: 700;
    letter-spacing: 0.04em;
    text-transform: uppercase;

    &--major, &--downgrade { background: var(--vx-warn-wash); color: var(--vx-warn-fg); }
    &--minor { background: var(--vx-accent-wash); color: var(--vx-accent-fg); }
    &--patch { background: var(--vx-ok-wash); color: var(--vx-ok-fg); }
}

.cu-detail {
    display: flex;
    flex-direction: column;
    gap: 14px;
    padding: 2px 20px 22px 52px;
    border-bottom: 1px solid var(--vx-line);
    background: var(--vx-raised);
}

.cu-detail__note { max-width: 760px; margin: 0; font-size: 0.86rem; }
.cu-detail__chain { margin: 0; color: var(--vx-text-muted); font-family: var(--font-mono); font-size: 0.78rem; }

.cu-source { display: flex; align-items: flex-start; gap: 8px; margin: 0; color: var(--vx-text-muted); font-size: 0.84rem; }
.cu-source b { color: var(--vx-text); font-weight: 600; }

.cu-routes {
    display: grid;
    max-width: 900px;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 8px;

    @media (max-width: 900px) { grid-template-columns: minmax(0, 1fr); }
}

.cu-route {
    display: grid;
    grid-template-columns: 18px minmax(0, 1fr);
    gap: 10px;
    padding: 10px 12px;
    border: 1px solid var(--vx-line);
    border-radius: 10px;
    background: var(--vx-lane);
    color: var(--vx-text);
    font: inherit;
    text-align: left;
    cursor: pointer;

    &:hover:not(:disabled) { border-color: var(--vx-line-strong); }
    &:focus-visible { outline: 2px solid var(--vx-accent-fg); outline-offset: 2px; }
    &:disabled { opacity: 0.55; cursor: default; }
    &[aria-pressed='true'] { border-color: var(--vx-selected); background: var(--vx-accent-wash); box-shadow: 0 0 0 1px var(--vx-selected) inset; }
}

.cu-route__radio {
    display: inline-grid;
    width: 18px;
    height: 18px;
    margin-top: 1px;
    place-items: center;
    border: 2px solid var(--vx-line-strong);
    border-radius: 50%;
}

.cu-route[aria-pressed='true'] .cu-route__radio {
    border-color: var(--vx-selected);

    &::after { content: ''; width: 8px; height: 8px; border-radius: 50%; background: var(--vx-selected); }
}
.cu-route__label { display: block; font-size: 0.84rem; font-weight: 600; }
.cu-route__hint { display: block; color: var(--vx-text-muted); font-size: 0.76rem; }

.cu-tree { display: flex; flex-direction: column; gap: 6px; font-size: 0.82rem; }
.cu-eyebrow { @include c.eyebrow; }

.cu-tree__node {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 10px;
    padding: 8px 12px;
    border: 1px solid var(--vx-line);
    border-radius: 8px;
    background: var(--vx-lane);
}

.cu-tree__name { font-family: var(--font-mono); font-weight: 600; }
.cu-tree__glyph--ok { color: var(--vx-ok-fg); }
.cu-tree__glyph--warn { color: var(--vx-warn-fg); }
.cu-tree__glyph--acc { color: var(--vx-accent-fg); }
.cu-tree__glyph--mute { color: var(--vx-text-muted); }
.cu-tree__ver { color: var(--vx-text-muted); font-family: var(--font-mono); }
.cu-tree__problem { color: var(--vx-text-muted); font-size: 0.78rem; }

.cu-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
</style>
