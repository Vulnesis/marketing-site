// Platform IaC drift protection for the console: the tenant setting, and which
// config kinds a pipeline (Terraform, a GitOps repo) owns objects of.
//
// GET /v1/config/drift-protection -> { enabled, managed: [{ kind, manager, count }] }
// PUT /v1/config/drift-protection { enabled }, org owner or admin only.
//
// Read once per session and cached; it is read again after a toggle and after a
// write the server refused with 409 `managed_by_platform_iac` (the page was
// built on stale state). A failed read is "nothing is managed": the indicator
// stays unlit and no page is locked, because a lock the server would not
// enforce is worse than none. `driftProtection` on the account bootstrap
// (GET /account) seeds `enabled` before the read answers.
import { defineStore } from 'pinia'
import { ref } from 'vue'
import { CONFIG_API } from '@/shared/config-as-code'
import type { IacRefusal, ManagedKind } from '@/shared/platform-iac-pages'
import { iacRefusalFrom } from '@/shared/platform-iac-pages'
import { useAlertsStore } from '@/stores/alert-messages'
import { useVdbAuthStore } from '@/stores/vdb-auth'

export const DRIFT_PROTECTION_API = `${CONFIG_API}/drift-protection`

interface DriftProtectionBody {
    enabled?: unknown
    managed?: unknown
}

const asManaged = (raw: unknown): ManagedKind[] => {
    if (!Array.isArray(raw)) return []

    return raw
        .filter((m): m is { kind: string; manager: string; count?: number; sourceRef?: string } =>
            typeof m === `object` && m !== null && typeof (m as { kind?: unknown }).kind === `string` && typeof (m as { manager?: unknown }).manager === `string`)
        .map(m => ({
            kind: m.kind,
            manager: m.manager,
            count: typeof m.count === `number` ? m.count : 1,
            ...(typeof m.sourceRef === `string` && m.sourceRef ? { sourceRef: m.sourceRef } : {}),
        }))
}

export const usePlatformIacStore = defineStore(`platform-iac`, () => {
    const auth = useVdbAuthStore()
    const alerts = useAlertsStore()

    const enabled = ref(false)
    const managed = ref<ManagedKind[]>([])
    const loaded = ref(false)
    const loading = ref(false)
    const saving = ref(false)
    const error = ref(``)

    let inflight: Promise<void> | null = null
    let readFor = ``

    const read = async (): Promise<void> => {
        loading.value = true
        try {
            const resp = await fetch(DRIFT_PROTECTION_API, { headers: auth.authHeaders() })

            if (!resp.ok) {
                managed.value = []
                error.value = resp.status === 404 ? `` : `Platform IaC state is unavailable.`

                return
            }

            const body = await resp.json() as DriftProtectionBody

            enabled.value = body.enabled === true
            managed.value = asManaged(body.managed)
            error.value = ``
        } catch {
            managed.value = []
            error.value = `Platform IaC state is unavailable.`
        } finally {
            loaded.value = true
            loading.value = false
        }
    }

    /** Reads the state once per session (and per organisation); `force` reads it again. */
    const load = async (force = false): Promise<void> => {
        if (!auth.isAuthenticated) return

        const org = auth.orgId ?? ``

        if (org !== readFor) {
            readFor = org
            loaded.value = false
            inflight = null
            managed.value = []
            enabled.value = auth.account?.driftProtection === true
        }

        if (inflight) return inflight
        if (loaded.value && !force) return

        inflight = read().finally(() => { inflight = null })

        return inflight
    }

    const refresh = (): Promise<void> => load(true)

    /**
     * Switches Drift protection. The switch moves at once and goes back when the
     * server refuses; the answer is returned for the caller to show.
     */
    const setEnabled = async (next: boolean): Promise<{ error?: string }> => {
        const before = enabled.value

        enabled.value = next
        saving.value = true
        try {
            const resp = await fetch(DRIFT_PROTECTION_API, {
                method: `PUT`,
                headers: { 'Content-Type': `application/json`, ...auth.authHeaders() },
                body: JSON.stringify({ enabled: next }),
            })

            const body = await resp.json().catch(() => ({})) as DriftProtectionBody & { error?: string; message?: string }

            if (!resp.ok) {
                enabled.value = before

                return { error: resp.status === 403 ? `Only an organisation owner or admin can change Drift protection.` : body.message || body.error || `Drift protection was not changed.` }
            }

            if (typeof body.enabled === `boolean`) enabled.value = body.enabled
            if (auth.account) auth.account.driftProtection = enabled.value
            await refresh()

            return {}
        } catch (e) {
            enabled.value = before

            return { error: e instanceof Error ? e.message : `Network error` }
        } finally {
            saving.value = false
        }
    }

    /**
     * A write the server refused because the kind is managed and Drift protection
     * is on. Shows the server's message and reads the state again, so a page built
     * on stale state turns read only.
     */
    const noteRefusal = (refusal: IacRefusal): void => {
        alerts.addToast({ type: `error`, title: `Managed by Platform IaC`, message: refusal.message, timeout: 8000 })
        if (!enabled.value) enabled.value = true
        void refresh()
    }

    /** Reads a failed response for the refusal; true when it was one (and has been shown). */
    const handleResponse = async (resp: Response): Promise<boolean> => {
        if (resp.status !== 409) return false

        const refusal = iacRefusalFrom(resp.status, await resp.clone().json().catch(() => null))

        if (!refusal) return false
        noteRefusal(refusal)

        return true
    }

    const reset = (): void => {
        enabled.value = false
        managed.value = []
        loaded.value = false
        loading.value = false
        error.value = ``
        inflight = null
        readFor = ``
    }

    return { enabled, managed, loaded, loading, saving, error, load, refresh, setEnabled, noteRefusal, handleResponse, reset }
})
