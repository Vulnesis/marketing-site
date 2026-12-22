<script setup lang="ts">
// Per-item Safe Harbour check for exploited advisories on the archive pages.
//
// Calls GET /api/vdb/v1/{package}/versions?withVulnIntel=1 with the signed-in
// visitor's own token (src/stores/vdb-console.ts); a signed-out visitor sees no
// badge, because the VDB answers signed-in accounts only, and vdb-api's safe_harbour.go
// owns all scoring; we only render the summary it returns.
//
// Lazy: fetches once the badge scrolls into view. Results are de-duped in
// flight and cached in localStorage (~24h) keyed by ecosystem+package.
import type { SafeHarbourResult } from '@/composables/useSafeHarbour'
import { useVdbConsoleStore } from '@/stores/vdb-console'
import { useIntersectionObserver } from '@vueuse/core'
import { computed, ref } from 'vue'

interface Props {
    packageName: string
    ecosystem?: string
    currentVersion?: string
}

const props = defineProps<Props>()

const pkg = computed(() => (props.packageName || '').trim())
const eco = computed(() => (props.ecosystem || '').trim())

const cacheKey = computed(() => `vdb:safe-harbour:${eco.value.toLowerCase()}:${pkg.value.toLowerCase()}`)

const CACHE_TTL_MS = 24 * 60 * 60 * 1000

// In-flight dedup across badge instances (resets on reload).
const inflight = new Map<string, Promise<SafeHarbourResult | null>>()

interface Verdict {
    recommended: string | null
    recommendedVersions: string[]
    reason: string | null
    hasData: boolean
}

const loading = ref(false)
const fetched = ref(false)
const verdict = ref<Verdict | null>(null)
const rootRef = ref<HTMLElement>()

function readCache(): SafeHarbourResult | null {
    try {
        const raw = localStorage.getItem(cacheKey.value)
        if (!raw) return null
        const entry = JSON.parse(raw) as { ts: number; result: SafeHarbourResult }
        if (typeof entry?.ts !== 'number' || (Date.now() - entry.ts) > CACHE_TTL_MS) {
            localStorage.removeItem(cacheKey.value)

            return null
        }

        return entry.result
    }
    catch {
        return null
    }
}

function writeCache(result: SafeHarbourResult): void {
    try {
        localStorage.setItem(cacheKey.value, JSON.stringify({ ts: Date.now(), result }))
    }
    catch {
        // QuotaExceeded / private mode: ignore
    }
}

function toVerdict(result: SafeHarbourResult | null): Verdict {
    const sh = result?.safeHarbour
    const recommendedVersions = Array.isArray(sh?.recommendedVersions) ? sh!.recommendedVersions : []
    const recommended = sh?.recommendation?.version || recommendedVersions[0] || null

    return {
        recommended,
        recommendedVersions,
        reason: sh?.recommendation?.reason || null,

        // Only claim "no safe version" when the API actually returned a
        // safeHarbour summary (i.e. it analysed the version history). When the
        // summary is absent, stay silent rather than implying a false negative.
        hasData: !!sh,
    }
}

async function fetchSafeHarbour(): Promise<SafeHarbourResult | null> {
    if (!pkg.value) return null

    const key = cacheKey.value
    const pending = inflight.get(key)
    if (pending) return pending

    const promise = (async () => {
        const params = new URLSearchParams({ withVulnIntel: '1' })
        if (eco.value) params.set('ecosystem', eco.value)
        if (props.currentVersion) params.set('currentVersion', props.currentVersion)

        const token = useVdbConsoleStore().token
        if (!token) return null
        const url = `/api/vdb/v1/${encodeURIComponent(pkg.value)}/versions?${params.toString()}`
        const resp = await fetch(url, { headers: { Accept: 'application/json', Authorization: `Bearer ${token}` } })
        if (!resp.ok) return null
        const body = await resp.json() as any
        if (!body || body.error) return null

        return {
            packageName: String(body.packageName || pkg.value),
            total: Number(body.total || (Array.isArray(body.versions) ? body.versions.length : 0)),
            versions: Array.isArray(body.versions) ? body.versions : [],
            safeHarbour: body.safeHarbour ?? null,
        } as SafeHarbourResult
    })()
        .finally(() => inflight.delete(key))

    inflight.set(key, promise)

    return promise
}

async function load(): Promise<void> {
    if (fetched.value || loading.value || !pkg.value) return

    const cached = readCache()
    if (cached) {
        verdict.value = toVerdict(cached)
        fetched.value = true

        return
    }

    loading.value = true
    try {
        const result = await fetchSafeHarbour()
        if (result) writeCache(result)
        verdict.value = toVerdict(result)
    }
    catch {
        verdict.value = null
    }
    finally {
        loading.value = false
        fetched.value = true
    }
}

// Fetch once the badge is visible: keeps a month with many packages from
// firing every request up front.
const { stop } = useIntersectionObserver(rootRef, ([{ isIntersecting }]) => {
    if (isIntersecting) {
        stop()
        void load()
    }
})
</script>

<template>
    <span
        ref="rootRef"
        class="sh-badge"
    >
        <VChip
            v-if="loading && !verdict"
            size="x-small"
            variant="tonal"
            color="grey"
            prepend-icon="mdi-shield-search"
        >
            Safe Harbour…
        </VChip>

        <template v-else-if="verdict">
            <VChip
                v-if="verdict.recommended"
                size="x-small"
                variant="flat"
                color="success"
                prepend-icon="mdi-shield-check"
                class="font-weight-bold"
            >
                Safe Harbour: {{ verdict.recommended }}
                <VTooltip
                    activator="parent"
                    location="top"
                    max-width="320"
                >
                    <div class="sh-tip">
                        <strong>{{ pkg }}<span v-if="eco"> · {{ eco }}</span></strong>
                        <span v-if="verdict.reason">{{ verdict.reason }}</span>
                        <span v-if="verdict.recommendedVersions.length">
                            Safe versions: {{ verdict.recommendedVersions.slice(0, 5).join(', ') }}
                        </span>
                    </div>
                </VTooltip>
            </VChip>

            <VChip
                v-else-if="verdict.hasData"
                size="x-small"
                variant="tonal"
                color="warning"
                prepend-icon="mdi-shield-alert-outline"
            >
                No safe version
                <VTooltip
                    activator="parent"
                    location="top"
                    max-width="320"
                >
                    <div class="sh-tip">
                        <strong>{{ pkg }}<span v-if="eco"> · {{ eco }}</span></strong>
                        <span>No published version is free of known vulnerabilities.</span>
                    </div>
                </VTooltip>
            </VChip>
        </template>
    </span>
</template>

<style scoped lang="scss">
.sh-badge {
    display: inline-flex;
    align-items: center;
}

.sh-tip {
    display: flex;
    flex-direction: column;
    gap: 4px;
    font-size: 0.78rem;
    line-height: 1.4;
}
</style>
