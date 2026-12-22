// useJail: the organisation's jail policy — the ordered gate `vulnesis jail`
// evaluates in CI. Backend: vdb-site jail_policy.go (/api/site/v1/jail).
//
// A repository is "jailed" when it breaches a policy-driven threshold over its
// ACCUMULATED state: vulnerabilities past their remediation window, dependencies
// past end of life, strategic migrations that have not landed, hygiene
// categories that regressed.
//
// This is NOT the Quality Gate. That one (useQualityGate / quality-gate.vue) is
// the per-scan control flags the CLI applies in-process while a scan runs. This
// one is a policy over everything that has ever reported for the repository. The
// two answer different questions and stay separate.
//
// A repository with no override inherits the organisation default. `policy.source`
// says which one applied, so what this page shows is what CI will enforce.
import type { FetchResult } from '@/composables/useScannerResults'
import { useVdbAuthStore } from '@/stores/vdb-auth'

const API_BASE = '/api/site/v1'

/** The four things a jail rule can be about. */
export type JailRuleKind = 'VULN' | 'EOL' | 'GOAL' | 'HYGIENE'

/** Every kind reduces to the same operation: select a population, aggregate it,
 *  compare against a threshold. */
export type JailAggregate = 'COUNT' | 'COUNT_PAST_SLA' | 'MAX_AGE_DAYS' | 'PERCENT'

export type JailOperator = 'GT' | 'GTE' | 'LT' | 'LTE' | 'EQ' | 'NEQ' | 'BETWEEN' | 'OUTSIDE'

/** What to do when the backend state a rule needs is stale or absent.
 *  `fail` is the default: a gate that silently passes on missing evidence is
 *  worse than no gate. */
export type JailOnStale = 'fail' | 'warn' | 'pass'

export interface JailRule {
    uuid: string
    policyUuid: string
    kind: JailRuleKind
    orderIndex: number
    enabled: boolean
    label: string

    /** Canonical scanner category. The server aliases it onto both stored
     *  spellings — IAC/infra and OCI/container are the same category. */
    category: string | null
    toolName: string | null
    ecosystem: string | null
    severityFloor: string | null
    /** JSON array of required attributes: ["kev","malicious","hasFix","reachable","direct"] */
    flags: string | null
    /** GOAL only. A glob over the fact's identifier, e.g. `pkg:npm/moment*`. */
    targetPattern: string | null

    aggregate: JailAggregate
    operator: JailOperator
    thresholdLow: number
    thresholdHigh: number | null

    /** GOAL only. Before this instant a breach warns rather than blocks — a goal
     *  that jails you the day it is written is a threshold. */
    deadline: number | null
    /** GOAL only. Breach when the count rose against the same branch's last
     *  assessment, so a migration cannot go backwards while its clock runs. */
    ratchet: boolean

    onBreach: 'BLOCK' | 'WARN'
    /** null inherits the policy's window. */
    stalenessDays: number | null
    /** null inherits the policy's posture. */
    onStale: JailOnStale | null

    createdAt: number
    updatedAt: number
}

export interface JailPolicy {
    uuid: string
    /** null is the organisation default; a value is a per-repository override
     *  that wins outright. */
    repoName: string | null
    name: string
    description: string | null
    enabled: boolean
    /** `warn` downgrades every rule's onBreach to WARN server-side — the kill
     *  switch that disarms jail without shipping a CLI release. */
    enforcementMode: 'enforce' | 'warn'
    defaultStalenessDays: number
    onStale: JailOnStale
    createdAt: number
    updatedAt: number
    rules: JailRule[]
}

export interface JailPolicyState {
    policy: JailPolicy | null
    rules: JailRule[]
}

export interface JailExemption {
    uuid: string
    policyUuid: string
    repoName: string
    /** null waives every rule in the policy. */
    ruleUuid: string | null
    reason: string
    approvedBy: string
    createdAt: number
    expiresAt: number | null
    isActive: boolean
}

/** The write shape for a rule. Omitted optional fields are stored as null. */
export interface JailRuleUpsert {
    kind: JailRuleKind
    label: string
    orderIndex?: number
    enabled?: boolean

    category?: string | null
    toolName?: string | null
    ecosystem?: string | null
    severityFloor?: string | null
    flags?: string | null
    targetPattern?: string | null

    aggregate: JailAggregate
    operator: JailOperator
    thresholdLow: number
    thresholdHigh?: number | null

    deadline?: number | null
    ratchet?: boolean

    onBreach?: 'BLOCK' | 'WARN'
    stalenessDays?: number | null
    onStale?: JailOnStale | null
}

export interface JailPolicyUpsert {
    repoName?: string | null
    name: string
    description?: string | null
    enabled?: boolean
    enforcementMode?: 'enforce' | 'warn'
    defaultStalenessDays?: number
    onStale?: JailOnStale
}

/** A blank policy for the editor when the organisation has none. Nothing grades
 *  against these until they are saved. */
export function emptyJailPolicy(): JailPolicyUpsert {
    return {
        name: 'Organisation jail policy',
        repoName: null,
        enabled: true,
        enforcementMode: 'enforce',
        defaultStalenessDays: 7,
        onStale: 'fail',
    }
}

/** A blank rule, defaulted to the most common shape: no open criticals. */
export function emptyJailRule(): JailRuleUpsert {
    return {
        kind: 'VULN',
        label: '',
        enabled: true,
        aggregate: 'COUNT',
        operator: 'GT',
        thresholdLow: 0,
        onBreach: 'BLOCK',
    }
}

/** Human labels for the rule vocabulary, so the page and any future consumer
 *  describe a rule the same way. */
export const JAIL_KIND_LABELS: Record<JailRuleKind, string> = {
    VULN: 'Vulnerabilities',
    EOL: 'End of life',
    GOAL: 'Strategic goal',
    HYGIENE: 'Hygiene',
}

export const JAIL_AGGREGATE_LABELS: Record<JailAggregate, string> = {
    COUNT: 'Count',
    COUNT_PAST_SLA: 'Count past SLA',
    MAX_AGE_DAYS: 'Oldest, in days',
    PERCENT: 'Percentage',
}

export const JAIL_OPERATOR_LABELS: Record<JailOperator, string> = {
    GT: 'is more than',
    GTE: 'is at least',
    LT: 'is fewer than',
    LTE: 'is at most',
    EQ: 'equals',
    NEQ: 'does not equal',
    BETWEEN: 'is between',
    OUTSIDE: 'is outside',
}

/** Reads a rule back as a sentence. The console and `vulnesis jail explain`
 *  should describe the same rule the same way, or an operator comparing a red
 *  pipeline against this page has to translate between them. */
export function describeJailRule(rule: JailRule | JailRuleUpsert): string {
    const aggregate = JAIL_AGGREGATE_LABELS[rule.aggregate] ?? rule.aggregate
    const operator = JAIL_OPERATOR_LABELS[rule.operator] ?? rule.operator
    const scope = rule.category ? ` in ${rule.category}` : ''
    const floor = rule.severityFloor ? ` at ${rule.severityFloor} or above` : ''
    const target = rule.targetPattern ? ` matching ${rule.targetPattern}` : ''

    const bound = (rule.operator === 'BETWEEN' || rule.operator === 'OUTSIDE') && rule.thresholdHigh != null
        ? `${rule.thresholdLow} and ${rule.thresholdHigh}`
        : `${rule.thresholdLow}`

    return `Breach when ${aggregate.toLowerCase()}${scope}${floor}${target} ${operator} ${bound}.`
}

export function useJail() {
    const auth = useVdbAuthStore()

    async function call<T>(path: string, init?: RequestInit): Promise<FetchResult<T>> {
        try {
            const resp = await fetch(`${API_BASE}${path}`, {
                ...init,
                headers: { ...auth.authHeaders(), ...(init?.headers ?? {}) },
            })

            if (resp.status === 401) {
                auth.logout()

                return { error: 'Session expired' }
            }
            const ct = resp.headers.get('content-type') ?? ''
            let body: unknown = null
            if (ct.includes('json')) {
                try { body = await resp.json() } catch { body = null }
            }
            if (!resp.ok) {
                // The validator answers 400 with the specific reason a rule was
                // refused — which operator, which missing bound. Surfacing only
                // "invalid rule" would leave the user guessing across a dozen
                // fields.
                const rec = (body && typeof body === 'object') ? body as Record<string, unknown> : {}
                const msg = rec.error ? String(rec.error) : `HTTP ${resp.status}`

                return { error: msg }
            }

            return { data: body as T }
        } catch (e) {
            return { error: e instanceof Error ? e.message : 'Network error' }
        }
    }

    const query = (repo?: string) => (repo ? `?repo=${encodeURIComponent(repo)}` : '')

    /** Resolve the policy for a repository: the override when one exists, else
     *  the organisation default. Same resolution the gate applies. */
    const fetchPolicy = (repo?: string) => call<JailPolicyState>(`/jail${query(repo)}`)

    const savePolicy = (policy: JailPolicyUpsert) =>
        call<{ uuid: string }>('/jail', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(policy),
        })

    const createRule = (rule: JailRuleUpsert, repo?: string) =>
        call<{ uuid: string }>(`/jail/rules${query(repo)}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(rule),
        })

    const updateRule = (uuid: string, rule: JailRuleUpsert) =>
        call<{ uuid: string }>(`/jail/rules/${encodeURIComponent(uuid)}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(rule),
        })

    const deleteRule = (uuid: string) =>
        call<{ deleted: string }>(`/jail/rules/${encodeURIComponent(uuid)}`, { method: 'DELETE' })

    /** Rewrite presentation order. Applied in one transaction server-side: a
     *  half-applied reorder leaves two rules claiming the same index. */
    const reorderRules = (order: Array<{ uuid: string, orderIndex: number }>) =>
        call<{ reordered: number }>('/jail/rules/order', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(order),
        })

    const fetchExemptions = () => call<{ exemptions: JailExemption[] }>('/jail/exemptions')

    const createExemption = (body: { repoName: string, ruleUuid?: string | null, reason: string, expiresAt?: number }) =>
        call<{ uuid: string, expiresAt: number }>('/jail/exemptions', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(body),
        })

    /** Retire a waiver. Deactivates rather than deletes: the record of what was
     *  waived, by whom and why is the only evidence a green build was a decision
     *  rather than an accident. */
    const deactivateExemption = (uuid: string, reason?: string) =>
        call<{ deactivated: string }>(
            `/jail/exemptions/${encodeURIComponent(uuid)}${reason ? `?reason=${encodeURIComponent(reason)}` : ''}`,
            { method: 'DELETE' },
        )

    return {
        fetchPolicy,
        savePolicy,
        createRule,
        updateRule,
        deleteRule,
        reorderRules,
        fetchExemptions,
        createExemption,
        deactivateExemption,
    }
}
