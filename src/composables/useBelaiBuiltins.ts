// Belai's builtin agents (the six workers, the two crews, the other named
// profiles, their skills and drawings) as the console shows them.
//
// There is no copy of any of it here. The source of truth is the open source
// Belai repository; the Worker route /belai-builtins reads it from GitHub, caches
// it for an hour and serves one bundle, which this module loads once per page
// and everything else reads through the functions below. When the bundle cannot
// be loaded the lists are empty and `builtinsStatus` says so: hosts still report
// their own catalogues, and nothing falls back to an old copy.
//
// A built-in avatar is a drawing served by the same route and drawn into an
// <img>; an agent a person made is fetched from the API instead (useBelaiAvatar).

import { computed, shallowRef } from 'vue'
import { BELAI_BUILTINS_PATH, AVATAR_PATH, parseBundle, type BuiltinProfile, type BuiltinSkillRef, type BuiltinsBundle } from '@shared/belai-builtins'
import type { CrewDraft, KanbanListName, KanbanRoute, WorkerSummary } from '@/composables/useBelaiAgentBuilder'

export interface BuiltinLook {
    displayName: string

    /** Primary, secondary and the two shades, as #rrggbb. */
    palette: string[]
    avatarId: string
}

export type BuiltinsStatus = 'idle' | 'loading' | 'ready' | 'unavailable'

const LIST_NAMES = new Set<string>(['backlog', 'review', 'in_progress', 'blocked', 'done'])
const RETRY_AFTER_MS = 60_000

const bundle = shallowRef<BuiltinsBundle | null>(null)
const status = shallowRef<BuiltinsStatus>('idle')
let inflight: Promise<void> | null = null
let lastAttempt = 0

export const builtinsStatus = status

const asList = (n: string): KanbanListName | '' => (LIST_NAMES.has(n) ? (n as KanbanListName) : '')
const asRoute = (r: { list: string; labels: string[]; drop_labels: string[] }): KanbanRoute => ({ list: asList(r.list), labels: [...r.labels], drop_labels: [...r.drop_labels] })

interface Derived {
    workers: WorkerSummary[]
    crews: CrewDraft[]
    looks: Map<string, BuiltinLook>
    avatars: Set<string>
    profiles: Map<string, BuiltinProfile>
}

const EMPTY: Derived = { workers: [], crews: [], looks: new Map(), avatars: new Set(), profiles: new Map() }

function derive(b: BuiltinsBundle | null): Derived {
    if (!b) return EMPTY
    // Workers are shown in the order their crews list them (the delivery crew, then the security crew).
    const crewOrder = b.crews.flatMap(c => c.members.map(m => m.profile))
    const rank = (n: string): number => {
        const i = crewOrder.indexOf(n)

        return i < 0 ? crewOrder.length : i
    }
    const workers: WorkerSummary[] = b.profiles
        .filter(p => p.mode === 'worker' && p.kanban)
        .sort((x, y) => rank(x.name) - rank(y.name) || x.name.localeCompare(y.name))
        .map(p => {
            const k = p.kanban!

            return {
                name: p.name,
                builtin: true,
                lists: k.lists.filter(l => LIST_NAMES.has(l)) as KanbanListName[],
                labels: [...k.labels],
                assignedOnly: k.assignedOnly,
                onSuccess: asRoute(k.onSuccess),
                onFailure: asRoute(k.onFailure),
                handoffTo: [...k.handoffTo],
                handoffLabels: [...k.handoffLabels],
            }
        })
    const looks = new Map<string, BuiltinLook>()

    for (const p of b.profiles) {
        if (p.displayName && p.palette && p.avatarId) looks.set(p.name, { displayName: p.displayName, palette: [...p.palette], avatarId: p.avatarId })
    }

    return {
        workers,
        crews: b.crews.map(c => ({ name: c.name, description: c.description, members: c.members.map(m => ({ ...m })) })),
        looks,
        avatars: new Set(b.avatars),
        profiles: new Map(b.profiles.map(p => [p.name, p])),
    }
}

const derived = computed(() => derive(bundle.value))

/** Loads the bundle once; later calls share the request. A failure leaves the lists empty. */
export function loadBelaiBuiltins(fetcher: typeof fetch = fetch): Promise<void> {
    if (inflight) return inflight
    status.value = bundle.value ? status.value : 'loading'
    lastAttempt = Date.now()
    inflight = (async () => {
        // Let the assignment below happen first, so a fetcher that throws at once cannot leave a finished promise in `inflight`.
        await Promise.resolve()
        try {
            const res = await fetcher(`${BELAI_BUILTINS_PATH}/bundle.json`, { headers: { accept: 'application/json' } })

            if (!res.ok) throw new Error(`HTTP ${res.status}`)
            const parsed = parseBundle(await res.json())

            if (!parsed) throw new Error('unexpected shape')
            bundle.value = parsed
            status.value = 'ready'
        } catch {
            status.value = bundle.value ? 'ready' : 'unavailable'
        } finally {
            inflight = null
        }
    })()

    return inflight
}

/**
 * Starts the load the first time anything reads the builtins (and again, at most
 * once a minute, after a failure). It never changes state while the reader is
 * still computing, so it is safe to call from a computed.
 */
function ensure(): void {
    if (inflight || bundle.value) return
    if (status.value === 'idle' || (status.value === 'unavailable' && Date.now() - lastAttempt > RETRY_AFTER_MS)) {
        queueMicrotask(() => { void loadBelaiBuiltins() })
    }
}

/** The six builtin workers, with the kanban routing each profile file declares. Reactive. */
export function builtinWorkers(): WorkerSummary[] {
    ensure()

    return derived.value.workers
}

/** The builtin crews. Reactive. */
export function builtinCrews(): CrewDraft[] {
    ensure()

    return derived.value.crews
}

/** How a builtin profile presents itself, or undefined for a name that is not one. Reactive. */
export function builtinLook(name: string): BuiltinLook | undefined {
    ensure()

    return derived.value.looks.get(name)
}

/** Whether an avatar id is one of the builtin agents'. Reactive. */
export function isBuiltinAvatar(id: string): boolean {
    ensure()

    return derived.value.avatars.has(id)
}

/** Where a builtin agent's drawing is served from. Only an id the bundle lists gives a path. */
export function builtinAvatarUrl(id: string): string {
    return isBuiltinAvatar(id) ? `${BELAI_BUILTINS_PATH}/raw/internal/agentprofile/builtin/avatars/${id}.svg` : ''
}

/** The skills a builtin profile names, with where their text is served from. Reactive. */
export function builtinSkillsFor(profile: string): (BuiltinSkillRef & { url: string })[] {
    ensure()
    const p = derived.value.profiles.get(profile)
    const all = bundle.value?.skills ?? []

    return (p?.skills ?? []).flatMap(n => {
        const s = all.find(x => x.name === n)

        return s ? [{ ...s, url: `${BELAI_BUILTINS_PATH}/raw/${s.path}` }] : []
    })
}

/** Where the repository's file for a builtin profile or crew is served from (the route checks it against the index). */
export const builtinFileUrl = (kind: 'profile' | 'crew', name: string): string => {
    const slug = name.replace(/^belai:/, '')
    const dir = kind === 'profile' ? 'internal/agentprofile/builtin' : 'internal/agentprofile/crews'
    // A file is named for its profile (scout.json), or with the prefix kept (belai-triage-vulns.json).
    const path = [`${dir}/${slug}.json`, `${dir}/belai-${slug}.json`].find(p => bundle.value?.hashes[p])

    return path ? `${BELAI_BUILTINS_PATH}/raw/${path}` : ''
}

/** The Belai release the Keleustes sandbox image runs, when the bundle says. */
export const builtinsPinned = computed(() => bundle.value?.pinned)

/**
 * True when the repository's profile schema is newer than the one the sandbox's
 * Belai release speaks: a profile copied from main could carry keys that release
 * rejects. A release from before the index existed speaks schema 1.
 */
export const builtinsAhead = computed(() => {
    const b = bundle.value

    if (!b?.pinned) return false

    return b.schema > (b.pinned.schema ?? 1)
})

/** Test seam: install a bundle (or clear it) without a request. */
export function setBuiltinsForTest(next: BuiltinsBundle | null): void {
    bundle.value = next
    status.value = next ? 'ready' : 'idle'
    inflight = null
    lastAttempt = 0
}

/** Whether a path is an avatar drawing the route serves. */
export const isAvatarPath = (p: string): boolean => AVATAR_PATH.test(p)
