// User preferences for /resolve/graph: which node kinds the canvas shows, and which point in
// time it shows them at.
//
// Both are preferences rather than page state because they are how a given person reads
// this graph, a platform engineer keeps IaC and registries on, an AppSec engineer keeps
// findings and KEV on and the file/function noise off, and re-picking twenty chips on
// every visit is the reason people stop using a filter at all. Persisted to localStorage
// with the same hand-rolled readInitial() + watch() pattern as stores/dashboard-layout.ts
// (there is no pinia-persist plugin in this app).

import { defineStore } from 'pinia'
import { computed, ref, watch } from 'vue'

import { INTEL_NODE_KIND_SET } from '@/components/insights/insights-format'

const STORAGE_KEY = 'vdb/insights-graph-prefs'

// The canonical display order of node kinds. The filter row, and therefore the stored
// preference, is ordered by this so a stored list read back years later still renders in
// the order the page means, not in click order.
export const DEFAULT_NODE_KIND_ORDER = [
    'repo',
    'dependency',
    'package',

    // Hosts this estate reaches out to. Structural, not security intel: it is
    // part of what the stack IS, so it is on by default like the rest.
    'egress_domain',
    'route',
    'service',
    'workflow',
    'contributor',
    'container_image',
    'container_registry',
    'iac_resource',
    'iac_provider',
    'helm_chart',
    'helm_registry',
    'terraform_module',
    'terraform_provider',
    'terraform_registry',
    'npm_registry',
    'maven_registry',
    'package_registry',
    'file',
    'function',
    'method',
    'class',
    'interface',
] as const

// The kinds a first-time visitor sees: everything structural. Security-intel kinds are
// opt-in: they multiply the node count and answer a different question than "what is my
// stack made of".
const DEFAULT_VISIBLE_NODE_KINDS = DEFAULT_NODE_KIND_ORDER.filter(
    kind => !INTEL_NODE_KIND_SET.has(kind),
)

interface PersistedGraphPrefs {
    // Explicitly the full list, not a delta from the defaults: a saved preference must not
    // silently change meaning because a later release added a node kind. New kinds are
    // reconciled at runtime against `knownNodeKinds` instead.
    visibleNodeKinds: string[]

    // Every kind this user's browser has ever been offered. This is what makes "off" stick:
    // a kind that is known but not visible was turned off on purpose, and must not be
    // switched back on the next time the graph happens to contain it.
    knownNodeKinds: string[]

    // The snapshot instant, epoch ms. 0 is live, the graph as it stands now.
    asOf: number
}

function emptyPrefs(): PersistedGraphPrefs {
    return {
        visibleNodeKinds: [...DEFAULT_VISIBLE_NODE_KINDS],
        knownNodeKinds: [],
        asOf: 0,
    }
}

function readInitial(): PersistedGraphPrefs {
    try {
        const raw = localStorage.getItem(STORAGE_KEY)
        if (raw) {
            const parsed = JSON.parse(raw) as Partial<PersistedGraphPrefs> | null
            if (parsed && typeof parsed === 'object') {
                const asOf = Number(parsed.asOf)

                return {
                    visibleNodeKinds: Array.isArray(parsed.visibleNodeKinds)
                        ? parsed.visibleNodeKinds.filter(k => typeof k === 'string')
                        : [...DEFAULT_VISIBLE_NODE_KINDS],
                    knownNodeKinds: Array.isArray(parsed.knownNodeKinds)
                        ? parsed.knownNodeKinds.filter(k => typeof k === 'string')
                        : [],
                    asOf: Number.isFinite(asOf) && asOf > 0 ? asOf : 0,
                }
            }
        }
    }
    catch { /* SSR / restricted storage / corrupt value; fall through to defaults */ }

    return emptyPrefs()
}

export const useInsightsGraphPrefsStore = defineStore('insights-graph-prefs', () => {
    const initial = readInitial()

    const visibleNodeKinds = ref<string[]>(initial.visibleNodeKinds)
    const knownNodeKinds = ref<string[]>(initial.knownNodeKinds)

    // 0 = live. Any other value is an epoch-ms instant every insights request is resolved
    // against, so the canvas, the side panel and every drawer describe the same moment.
    const asOf = ref<number>(initial.asOf)

    const isTimeShifted = computed(() => asOf.value > 0)
    const visibleNodeKindSet = computed(() => new Set(visibleNodeKinds.value))
    const knownNodeKindSet = computed(() => new Set(knownNodeKinds.value))

    function persist() {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify({
                visibleNodeKinds: visibleNodeKinds.value,
                knownNodeKinds: knownNodeKinds.value,
                asOf: asOf.value,
            } satisfies PersistedGraphPrefs))
        }
        catch { /* quota / disabled, the graph still works, it just forgets */ }
    }

    // Synchronous: a preference is worth nothing if a reload beats the flush, and these
    // writes are three short string arrays.
    watch([visibleNodeKinds, knownNodeKinds, asOf], persist, { deep: true, flush: 'sync' })

    // Order a set of kinds by `order`, the page passes the order it is rendering, which
    // includes any kind the server sent that this build does not know about yet.
    function orderKinds(kinds: Set<string>, order: string[]): string[] {
        const seen = new Set<string>()
        const out: string[] = []
        for (const kind of order) {
            if (kinds.has(kind) && !seen.has(kind)) {
                seen.add(kind)
                out.push(kind)
            }
        }
        // Anything the caller's order did not mention still belongs to the user, dropping it
        // here would quietly delete a preference.
        for (const kind of kinds) {
            if (!seen.has(kind)) {
                seen.add(kind)
                out.push(kind)
            }
        }

        return out
    }

    function isNodeKindVisible(kind: string): boolean {
        return visibleNodeKindSet.value.has(kind)
    }

    function toggleNodeKind(kind: string, order: string[]): void {
        const next = new Set(visibleNodeKinds.value)
        if (next.has(kind)) {
            next.delete(kind)
        }
        else {
            next.add(kind)
        }
        visibleNodeKinds.value = orderKinds(next, order)
    }

    function setVisibleNodeKinds(kinds: string[], order: string[]): void {
        visibleNodeKinds.value = orderKinds(new Set(kinds), order)
    }

    // Reconcile the kinds the graph actually contains against what this user has already
    // been offered. A kind seen for the first time turns itself on unless it is security
    // intel; a kind already known keeps whatever the user chose, including off.
    function reconcileNodeKinds(kinds: string[], order: string[]): void {
        const known = new Set(knownNodeKinds.value)
        const visible = new Set(visibleNodeKinds.value)
        let changed = false

        for (const kind of kinds) {
            if (known.has(kind)) {
                continue
            }
            known.add(kind)
            changed = true
            if (!INTEL_NODE_KIND_SET.has(kind)) {
                visible.add(kind)
            }
        }

        if (changed) {
            knownNodeKinds.value = orderKinds(known, order)
        }
        visibleNodeKinds.value = orderKinds(visible, order)
    }

    function setAsOf(at: number): void {
        asOf.value = Number.isFinite(at) && at > 0 ? Math.trunc(at) : 0
    }

    function returnToLive(): void {
        asOf.value = 0
    }

    return {
        visibleNodeKinds,
        knownNodeKinds,
        asOf,
        isTimeShifted,
        visibleNodeKindSet,
        knownNodeKindSet,
        isNodeKindVisible,
        toggleNodeKind,
        setVisibleNodeKinds,
        reconcileNodeKinds,
        setAsOf,
        returnToLive,
    }
})
