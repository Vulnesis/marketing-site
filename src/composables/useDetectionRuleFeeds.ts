// useDetectionRuleFeeds: org-curated Snort/YARA rule feeds — create, curate,
// publish and revoke. Backed by vdb-site /v1/detection-rule-feeds*.
// Public/unauthenticated is never relevant here — every endpoint requires
// auth; the PUBLISHED artifact itself (not this API) is what a third-party
// IDS/IPS/YARA engine fetches unauthenticated.

import { addonWriteDenial } from '@/shared/addon-write'
import { useVdbAuthStore } from '@/stores/vdb-auth'
import type { FetchResult } from '@/composables/useScannerResults'
import { isJsonObject, parsePlanMarkers } from '@/composables/usePlanMarkers'
import type { JsonValue } from '@/composables/usePlanMarkers'

const API_BASE = '/api/site/v1'

export type DetectionRuleFeedStatus = 'DRAFT' | 'PUBLISHED' | 'REVOKED'

// The output format of a curated rule. Was a Postgres enum limited to
// SNORT/YARA/NUCLEI until virtual patches and countermeasures landed; it is a
// plain string on both sides now, so a new format needs no migration.
export type DetectionRuleFeedEntryType =
    | 'SNORT' | 'YARA' | 'NUCLEI' | 'SURICATA' | 'MODSECURITY' | 'NGINX'
    | 'AWS_WAF' | 'CLOUDFLARE_WAF' | 'REGEX_L7' | 'SIGMA' | 'STIX' | 'OPENIOC'

// A feed is homogeneous by output format, because the consumers are: Suricata
// fetches local.rules, a SIEM fetches Sigma, OpenCTI fetches a STIX bundle, and
// none of them can read a file containing the other three. It is also what
// makes the per-type quota countable.
//
// SNORT_YARA is the legacy heterogeneous type, no longer created or offered: it publishes
// snort.rules and rules.yar together from the third-party catalogue, which is
// what existing subscribers already fetch.
export type DetectionRuleFeedType =
    | 'SNORT_YARA' | 'SNORT' | 'SURICATA' | 'MODSECURITY' | 'NGINX'
    | 'AWS_WAF' | 'CLOUDFLARE_WAF' | 'REGEX_L7' | 'SIGMA' | 'YARA' | 'STIX' | 'OPENIOC'

// Which parent table a feed entry's ruleUuid addresses. Required for every feed
// type except SNORT_YARA: SNORT now means either the third-party catalogue or a
// virtual patch we generated, and ruleType alone can no longer tell them apart.
export type DetectionRuleFeedRuleTable =
    'snort_rule' | 'yara_rule' | 'virtual_patch' | 'countermeasure'

export interface DetectionRuleFeed {
    uuid: string
    name: string
    description?: string
    status: DetectionRuleFeedStatus
    feedType: DetectionRuleFeedType
    schemaVersion: number
    ruleCount: number
    publicBaseUrl?: string
    publishedAt?: number
    revokedAt?: number
    createdAt: number
    updatedAt?: number
}

export interface DetectionRuleFeedEntry {
    id: number
    ruleTable: DetectionRuleFeedRuleTable
    ruleType: DetectionRuleFeedEntryType
    ruleUuid: string
    ruleName: string
    ruleSource?: string
    matchedCve?: string
    disabled: boolean
    addedAt: number
}

// Which ruleTypes each feed type accepts, mirroring feedTypeKinds in
// vdb-site's defence_formats.go. The UI uses it to stop a curator adding a
// Sigma rule to a file a Suricata sensor will try to parse.
export const FEED_TYPE_KINDS: Record<DetectionRuleFeedType, DetectionRuleFeedEntryType[]> = {
    SNORT_YARA: ['SNORT', 'YARA'],
    SNORT: ['SNORT'],
    SURICATA: ['SURICATA'],
    MODSECURITY: ['MODSECURITY'],
    NGINX: ['NGINX'],
    AWS_WAF: ['AWS_WAF'],
    CLOUDFLARE_WAF: ['CLOUDFLARE_WAF'],
    REGEX_L7: ['REGEX_L7'],
    SIGMA: ['SIGMA'],
    YARA: ['YARA'],
    STIX: ['STIX'],
    OPENIOC: ['OPENIOC'],
}

export const FEED_TYPE_LABELS: Record<DetectionRuleFeedType, string> = {
    SNORT_YARA: 'Snort + YARA (catalogue)',
    SNORT: 'Snort',
    SURICATA: 'Suricata',
    MODSECURITY: 'ModSecurity',
    NGINX: 'nginx',
    AWS_WAF: 'AWS WAF',
    CLOUDFLARE_WAF: 'Cloudflare WAF',
    REGEX_L7: 'Layer 7 regex',
    SIGMA: 'Sigma',
    YARA: 'YARA',
    STIX: 'STIX 2.1',
    OPENIOC: 'OpenIOC',
}

/** The feed types each console page offers, so a page only shows its own. */
export const BLOCK_FEED_TYPES: DetectionRuleFeedType[] = [
    'SNORT', 'SURICATA', 'MODSECURITY', 'NGINX', 'AWS_WAF', 'CLOUDFLARE_WAF', 'REGEX_L7',
]

export const DETECT_FEED_TYPES: DetectionRuleFeedType[] = ['SIGMA', 'YARA', 'STIX', 'OPENIOC']

export interface DetectionRuleFeedDetail {
    feed: DetectionRuleFeed
    entries: DetectionRuleFeedEntry[]
}

export interface AddEntryItem {
    ruleType: string

    // Optional only for a SNORT_YARA feed, where ruleType still resolves the
    // parent unambiguously. Required everywhere else.
    ruleTable?: DetectionRuleFeedRuleTable
    ruleUuid: string
    matchedCve?: string
}

// The curation cart's row shape — shared by FeedCurationTray, detection-rules.vue
// and DetectionRulesCatalog.vue so a feed can mix org-matched and catalog rules.
export interface SelectedRule {
    ruleType: string

    // Absent for a catalogue Snort/YARA rule selected on the detection-rules
    // page; set for anything the defence pages put in the cart.
    ruleTable?: DetectionRuleFeedRuleTable
    ruleUuid: string
    ruleName: string
    ruleSource?: string
    matchedCve?: string
}

export interface FeedCap {
    plan: 'pro' | 'teams'
    limit: number
    feedType: string

    /** The tier that lifts the cap: Business (key teams) holds 50 per format, Enterprise has none. */
    next: 'teams' | 'enterprise'
}

/**
 * Reads the per-format feed cap refusal (vdb-site detection_rule_feeds.go:
 * "pro plan allows 1 snort feed(s); you already have 1"). Null for any other
 * error, so the caller shows that error as it is.
 */
export const feedCapFromError = (message: string | undefined): FeedCap | null => {
    const m = /^(pro|teams) plan allows (\d+) (\S+) feed\(s\)/.exec(message ?? ``)
    if (!m) return null
    const plan = m[1] as 'pro' | 'teams'
    const feedType = FEED_TYPE_LABELS[m[3] as DetectionRuleFeedType] ?? m[3]

    return { plan, limit: Number(m[2]), feedType, next: plan === `pro` ? `teams` : `enterprise` }
}

export function useDetectionRuleFeeds() {
    const auth = useVdbAuthStore()

    async function call<T>(path: string, init?: RequestInit): Promise<FetchResult<T>> {
        try {
            const resp = await fetch(`${API_BASE}${path}`, {
                ...init,
                headers: { 'Content-Type': 'application/json', ...auth.authHeaders(), ...(init?.headers ?? {}) },
            })

            if (resp.status === 401 || resp.status === 405) return { notImplemented: true }
            if (resp.status === 404) return { notFound: true, error: 'not found' }
            const ct = resp.headers.get('content-type') ?? ''
            let body: JsonValue | null = null
            if (ct.includes('json')) {
                try { body = await resp.json() as JsonValue } catch { body = null }
            }
            const markers = parsePlanMarkers(body)
            // A denied write is an error, not a success: HTTP 402, or a 200 carrying the soft-denial marker on a write.
            const write = !['GET', 'HEAD'].includes((init?.method ?? 'GET').toUpperCase())
            const denied = write || resp.status === 402 ? addonWriteDenial(resp.status, body) : null

            if (denied) return { error: denied, markers }
            if (!resp.ok) {
                const msg = isJsonObject(body) && typeof body.error === 'string' ? body.error : `HTTP ${resp.status}`

                return { error: msg, markers }
            }

            return { data: body as T, markers }
        } catch (e) {
            return { error: e instanceof Error ? e.message : 'Network error' }
        }
    }

    function listFeeds() {
        return call<{ feeds: DetectionRuleFeed[] }>('/detection-rule-feeds')
    }

    function createFeed(params: {
        name: string
        description?: string
        feedType?: DetectionRuleFeedType
        schemaVersion?: number
    }) {
        return call<{ uuid: string; feedType: DetectionRuleFeedType }>(
            '/detection-rule-feeds', { method: 'POST', body: JSON.stringify(params) })
    }

    function getFeed(uuid: string) {
        return call<DetectionRuleFeedDetail>(`/detection-rule-feeds/${uuid}`)
    }

    function updateFeed(uuid: string, params: { name?: string; description?: string; schemaVersion?: number }) {
        return call<{ ok: boolean }>(`/detection-rule-feeds/${uuid}`, { method: 'PATCH', body: JSON.stringify(params) })
    }

    function deleteFeed(uuid: string) {
        return call<{ ok: boolean }>(`/detection-rule-feeds/${uuid}`, { method: 'DELETE' })
    }

    function addEntries(uuid: string, items: AddEntryItem[]) {
        return call<{ added: number; skipped: string[] }>(`/detection-rule-feeds/${uuid}/entries`, {
            method: 'POST',
            body: JSON.stringify({ items }),
        })
    }

    function removeEntry(uuid: string, entryId: number) {
        return call<{ ok: boolean }>(`/detection-rule-feeds/${uuid}/entries/${entryId}`, { method: 'DELETE' })
    }

    function setEntryDisabled(uuid: string, entryId: number, disabled: boolean) {
        return call<{ ok: boolean }>(`/detection-rule-feeds/${uuid}/entries/${entryId}`, {
            method: 'PATCH',
            body: JSON.stringify({ disabled }),
        })
    }

    function publishFeed(uuid: string) {
        return call<{ publicBaseUrl: string; manifestUrl: string }>(`/detection-rule-feeds/${uuid}/publish`, { method: 'POST' })
    }

    function revokeFeed(uuid: string) {
        return call<{ ok: boolean }>(`/detection-rule-feeds/${uuid}/revoke`, { method: 'POST' })
    }

    return { listFeeds, createFeed, getFeed, updateFeed, deleteFeed, addEntries, removeEntry, setEntryDisabled, publishFeed, revokeFeed }
}
