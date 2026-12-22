// The worked example on /features/risk-prioritization: ten findings from one
// organisation, ranked by vendor CVSS, by EPSS and by an ordered rule strategy.
//
// The strategy half reuses the same rule matcher the vendor archive pages use
// (`matchedRule` in vendor-risk-ordering.ts), so a rule here means what it means
// there: the first rule a finding matches decides its tier, and an absent score
// never reads as zero. Traceability is the one signal those archive pages have no
// use for, so it is resolved here.
//
// Framework-free so the bot-SSR worker could render the same ranking.
import { type AdvisoryRisk, type RiskMetric, type RiskOperator, matchedRule } from '@/shared/vendor-risk-ordering'

/** A rule the page's editor can hold: one signal, one operator, one threshold. */
export interface DemoRule {
    id: string
    metric: RiskMetric | 'TRACEABILITY'
    operator: RiskOperator
    threshold?: number
    label: string
}

export interface DemoFinding {
    id: string

    /** What a reader needs to see why the finding landed where it did. */
    summary: string
    risk: AdvisoryRisk

    /** A SAST or secret finding that resolves to a real file and line range. */
    traceable: boolean

    /** Position in the vendor CVSS ordering, 0 first. Ties inside a tier keep it. */
    vendorRank: number

    /** Days open. "All remaining" is ordered oldest first. */
    ageDays: number
}

export interface RankedFinding {
    finding: DemoFinding

    /** Position in the strategy as written, null when the finding fell to "All remaining". */
    tier: number | null
    rule: DemoRule | null

    /** 0-based place in the resulting queue. */
    place: number

    /** Places gained (positive) or lost (negative) against vendor CVSS order. */
    moved: number
}

/** A strategy as the page shows it: the rule order plus the rules switched off. */
export interface DemoStrategy {
    order: string[]
    off: ReadonlySet<string>
}

const matches = (rule: DemoRule, finding: DemoFinding): boolean => {
    if (rule.metric === 'TRACEABILITY') return finding.traceable

    return matchedRule(finding.risk, [{
        priority: 0,
        metric: rule.metric,
        operator: rule.operator,
        thresholdLow: rule.threshold,
        label: rule.label,
    }]) !== null
}

/**
 * Rank findings against an ordered strategy. The first enabled rule a finding
 * matches is its tier; a finding no rule matches falls to "All remaining", which
 * is always last and ordered oldest first. Inside a tier the vendor order holds,
 * so moving a rule only ever moves the findings it decides.
 */
export const rankFindings = (
    findings: readonly DemoFinding[],
    rules: readonly DemoRule[],
    strategy: DemoStrategy,
): RankedFinding[] => {
    const byId = new Map(rules.map(r => [r.id, r]))

    const active = strategy.order
        .map((id, position) => ({ rule: byId.get(id), position }))
        .filter((r): r is { rule: DemoRule; position: number } => r.rule !== undefined && !strategy.off.has(r.rule.id))

    const placed = findings.map(finding => {
        const hit = active.find(r => matches(r.rule, finding))

        return { finding, tier: hit ? hit.position : null, rule: hit ? hit.rule : null }
    })

    placed.sort((a, b) => {
        if (a.tier === null && b.tier === null) return b.finding.ageDays - a.finding.ageDays
        if (a.tier === null) return 1
        if (b.tier === null) return -1

        return a.tier - b.tier || a.finding.vendorRank - b.finding.vendorRank
    })

    return placed.map((p, place) => ({ ...p, place, moved: p.finding.vendorRank - place }))
}

/** How many findings each rule caught first. A rule that catches nothing is still evaluated. */
export const firstMatchCounts = (ranked: readonly RankedFinding[]): Record<string, number> =>
    ranked.reduce<Record<string, number>>((acc, r) => {
        if (r.rule) acc[r.rule.id] = (acc[r.rule.id] ?? 0) + 1

        return acc
    }, {})

/** Swap a rule with its neighbour. Out-of-range moves return the order unchanged. */
export const moveRule = (order: readonly string[], index: number, delta: -1 | 1): string[] => {
    const target = index + delta
    if (index < 0 || index >= order.length || target < 0 || target >= order.length) return [...order]
    const next = [...order]
    const held = next[index]

    next[index] = next[target]
    next[target] = held

    return next
}

/** The sample strategy, written in the editor's own terms. */
export const DEMO_RULES: readonly DemoRule[] = [
    { id: 'malware', metric: 'MALWARE', operator: 'IS_TRUE', label: 'Known malware' },
    { id: 'kev', metric: 'KEV_VULNETIX', operator: 'IS_TRUE', label: 'Vulnesis KEV listed' },
    { id: 'cvss9', metric: 'CVSS', operator: 'GTE', threshold: 9, label: 'CVSS impact' },
    { id: 'epss', metric: 'EPSS', operator: 'GTE', threshold: 0.001, label: 'EPSS prediction' },
    { id: 'cvss7', metric: 'CVSS', operator: 'GTE', threshold: 7, label: 'CVSS impact' },
    { id: 'trace', metric: 'TRACEABILITY', operator: 'IS_TRUE', label: 'Traceability' },
]

export const DEMO_DEFAULT_ORDER: readonly string[] = DEMO_RULES.map(r => r.id)

export const ruleOperatorLabel = (rule: DemoRule): string =>
    rule.threshold === undefined ? rule.operator : `${rule.operator} ${rule.threshold}`

/**
 * The ten findings from the ranking capture on this page. Two carry no vendor
 * CVSS and four carry no EPSS, which is the point: a score-sorted queue has
 * nothing to rank them by.
 */
export const DEMO_FINDINGS: readonly DemoFinding[] = [
    { id: 'CVE-2026-39365', summary: 'KEV listed, CVSS 9.3, EPSS 1.5%', risk: { cvss: 9.3, epss: 0.015, kevVulnetix: true }, traceable: false, vendorRank: 0, ageDays: 41 },
    { id: 'CVE-2026-41149', summary: 'CVSS 9.3, EPSS 0.1%', risk: { cvss: 9.3, epss: 0.001 }, traceable: false, vendorRank: 1, ageDays: 12 },
    { id: 'CVE-2025-50537', summary: 'CVSS 9.3, EPSS 0.0%', risk: { cvss: 9.3, epss: 0 }, traceable: false, vendorRank: 2, ageDays: 88 },
    { id: 'GHSA-qx2v-qp2m-jg93', summary: 'CVSS 9.3, no EPSS', risk: { cvss: 9.3 }, traceable: false, vendorRank: 3, ageDays: 30 },
    { id: 'CVE-2026-41305', summary: 'CVSS 9.3, EPSS 0.0%', risk: { cvss: 9.3, epss: 0 }, traceable: false, vendorRank: 4, ageDays: 9 },
    { id: 'CVE-2026-41907', summary: 'CVSS 8.1, EPSS 0.0%', risk: { cvss: 8.1, epss: 0 }, traceable: false, vendorRank: 5, ageDays: 9 },
    { id: 'CVE-2026-41148', summary: 'CVSS 7.1, EPSS 0.1%', risk: { cvss: 7.1, epss: 0.001 }, traceable: false, vendorRank: 6, ageDays: 12 },
    { id: 'GHSA-w5hq-g745-h8pq', summary: 'CVSS 6.3, no EPSS', risk: { cvss: 6.3 }, traceable: false, vendorRank: 7, ageDays: 140 },
    { id: 'VNX-1048', summary: 'SAST, resolves to a file and line, unscored', risk: {}, traceable: true, vendorRank: 8, ageDays: 20 },
    { id: 'GCVE-110-NPM-2026-001552', summary: 'Malware, no CVSS or EPSS', risk: { malicious: true }, traceable: false, vendorRank: 9, ageDays: 3 },
]

/** The same ten findings as the capture orders them, for the three-way figure. */
export interface ThreeWayRow {
    id: string
    score: string
    note: string
}

export const THREE_WAY = {
    cvss: [
        { id: 'CVE-2026-39365', score: '9.3', note: '' },
        { id: 'CVE-2026-41149', score: '9.3', note: '' },
        { id: 'CVE-2025-50537', score: '9.3', note: '' },
        { id: 'GHSA-qx2v-qp2m-jg93', score: '9.3', note: '' },
        { id: 'CVE-2026-41305', score: '9.3', note: '' },
        { id: 'CVE-2026-41907', score: '8.1', note: '' },
        { id: 'CVE-2026-41148', score: '7.1', note: '' },
        { id: 'GHSA-w5hq-g745-h8pq', score: '6.3', note: '' },
        { id: 'VNX-1048', score: '', note: 'no score' },
        { id: 'GCVE-110-NPM-2026-001552', score: '', note: 'no score' },
    ] as ThreeWayRow[],
    epss: [
        { id: 'CVE-2026-39365', score: '1.5%', note: '' },
        { id: 'CVE-2026-41148', score: '0.1%', note: '' },
        { id: 'CVE-2026-41149', score: '0.1%', note: '' },
        { id: 'CVE-2025-50537', score: '0.0%', note: '' },
        { id: 'CVE-2026-41907', score: '0.0%', note: '' },
        { id: 'CVE-2026-41305', score: '0.0%', note: '' },
        { id: 'VNX-1048', score: '', note: 'no score' },
        { id: 'GHSA-qx2v-qp2m-jg93', score: '', note: 'no score' },
        { id: 'GCVE-110-NPM-2026-001552', score: '', note: 'no score' },
        { id: 'GHSA-w5hq-g745-h8pq', score: '', note: 'no score' },
    ] as ThreeWayRow[],
    strategy: [
        { id: 'GCVE-110-NPM-2026-001552', score: 'tier 0', note: 'Malware, SCA, no CVSS or EPSS' },
        { id: 'CVE-2026-39365', score: 'tier 3', note: 'KEV listed' },
        { id: 'CVE-2026-41149', score: 'tier 16', note: 'Prediction only, no exploit evidence' },
        { id: 'CVE-2025-50537', score: 'tier 16', note: 'Prediction only, no exploit evidence' },
        { id: 'GHSA-qx2v-qp2m-jg93', score: 'tier 16', note: 'CVSS critical or high' },
        { id: 'CVE-2026-41305', score: 'tier 16', note: 'Prediction only, no exploit evidence' },
        { id: 'CVE-2026-41148', score: 'tier 18', note: 'Prediction only, no exploit evidence' },
        { id: 'CVE-2026-41907', score: 'tier 18', note: 'Prediction only, no exploit evidence' },
        { id: 'VNX-1048', score: 'tier 21', note: 'SAST or secret, unscored' },
        { id: 'GHSA-w5hq-g745-h8pq', score: 'tier 21', note: 'Closed, already dispositioned' },
    ] as ThreeWayRow[],
} as const

/** The finding the figure traces across the three columns. */
export const THREE_WAY_TRACED = 'GCVE-110-NPM-2026-001552'
