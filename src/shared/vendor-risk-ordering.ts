// Ordering lenses for the vendor archive pages (/articles/patch-tuesday and the
// eleven *-archive pages).
//
// A month of advisories can be ranked four ways. The Vulnesis risk strategy is
// the default; the other three are the ones a reader would otherwise reach for.
// All four are computed here, from the `risk` block vdb-api attaches to each
// advisory (vdb-api/internal/handler/archive_risk.go), so switching lenses is a
// re-sort of data already in hand (no refetch) and the bot-SSR worker can apply
// the default lens with the same code the browser uses.
//
// Deliberately framework-free: src/ssr/pages.ts runs inside the Cloudflare worker
// and cannot import Vue.

// ─── Wire type ──────────────────────────────────────────────────────────────

/** Mirror of vdb-api's archiveRisk. Every field is optional: an advisory whose
 *  identifiers never resolve to a CVE has no signals at all. */
export interface AdvisoryRisk {
    cves?: string[]
    vendorCvss?: number | null
    cvss?: number | null
    cvssSource?: string
    epss?: number | null
    epssPercentile?: number | null
    cess?: number | null
    kevCisa?: boolean
    kevEnisa?: boolean
    kevVulnetix?: boolean
    kevVulncheck?: boolean
    exploitMaturity?: 'weaponized' | 'active' | 'poc' | ''
    exploitCount?: number
    malicious?: boolean
}

// ─── The Vulnesis default strategy ──────────────────────────────────────────

export type RiskMetric =
    | 'MALWARE' | 'KEV_CISA' | 'KEV_ENISA' | 'KEV_VULNETIX' | 'KEV_VULNCHECK'
    | 'EXPLOIT_WEAPONIZED' | 'EXPLOIT_ACTIVE' | 'EXPLOIT_POC'
    | 'CVSS' | 'CWSS' | 'CUSTOM_CVSS' | 'CUSTOM_CWSS'
    | 'CESS' | 'EPSS' | 'REMAINING'

export type RiskOperator = 'IS_TRUE' | 'GTE' | 'GT' | 'LTE' | 'LT' | 'BETWEEN' | 'ALWAYS'

export interface RiskRule {
    priority: number
    metric: RiskMetric
    operator: RiskOperator
    thresholdLow?: number
    thresholdHigh?: number
    label: string
}

/**
 * The seeded system-default strategy, rule for rule.
 *
 * SOURCE OF TRUTH:
 * saas/prisma/migrations/20260720000001_add_risk_prioritization_strategy/migration.sql
 * if that seed changes, change this list to match. vdb-site's risk_strategy.go
 * (`metricPredicateSQL`) is the SQL evaluation of the same rules over an
 * organisation's findings; this is the same ladder over public CVE data.
 *
 * The CUSTOM_* and CWSS rules are kept even though they can never fire here:
 * those metrics are org-owned scores, and public archive data has none. Dropping
 * them would make the priority digits diverge from the ones an authenticated user
 * sees on /resolve/findings for the same CVE, which is the comparison the page is
 * inviting.
 */
export const VULNETIX_DEFAULT_RULES: readonly RiskRule[] = [
    { priority: 0, metric: 'MALWARE', operator: 'IS_TRUE', label: 'Known malware' },
    { priority: 1, metric: 'KEV_CISA', operator: 'IS_TRUE', label: 'CISA KEV listed' },
    { priority: 2, metric: 'KEV_VULNETIX', operator: 'IS_TRUE', label: 'Vulnesis KEV listed' },
    { priority: 3, metric: 'KEV_VULNCHECK', operator: 'IS_TRUE', label: 'VulnCheck KEV listed' },
    { priority: 4, metric: 'EXPLOIT_WEAPONIZED', operator: 'IS_TRUE', label: 'Weaponized exploit' },
    { priority: 5, metric: 'EXPLOIT_ACTIVE', operator: 'IS_TRUE', label: 'Active exploitation (sightings)' },
    { priority: 6, metric: 'CESS', operator: 'GT', thresholdLow: 6.3, label: 'Coalition ESS > 63%' },
    { priority: 7, metric: 'EXPLOIT_POC', operator: 'IS_TRUE', label: 'PoC exploit' },
    { priority: 8, metric: 'CUSTOM_CWSS', operator: 'GTE', thresholdLow: 9.0, label: 'Custom CWSS critical' },
    { priority: 9, metric: 'CWSS', operator: 'GTE', thresholdLow: 9.0, label: 'CWSS critical' },
    { priority: 10, metric: 'CUSTOM_CVSS', operator: 'GTE', thresholdLow: 9.0, label: 'Custom CVSS critical' },
    { priority: 11, metric: 'CUSTOM_CWSS', operator: 'GTE', thresholdLow: 7.0, label: 'Custom CWSS high' },
    { priority: 12, metric: 'CUSTOM_CVSS', operator: 'GTE', thresholdLow: 7.0, label: 'Custom CVSS high' },
    { priority: 13, metric: 'EPSS', operator: 'GT', thresholdLow: 0.79, label: 'EPSS > 79%' },
    { priority: 14, metric: 'CESS', operator: 'BETWEEN', thresholdLow: 3.0, thresholdHigh: 6.3, label: 'Coalition ESS 30-63%' },
    { priority: 15, metric: 'CWSS', operator: 'GTE', thresholdLow: 7.0, label: 'CWSS high' },
    { priority: 16, metric: 'CVSS', operator: 'GTE', thresholdLow: 9.0, label: 'CVSS critical' },
    { priority: 17, metric: 'EPSS', operator: 'BETWEEN', thresholdLow: 0.49, thresholdHigh: 0.79, label: 'EPSS 49-79%' },
    { priority: 18, metric: 'CVSS', operator: 'GTE', thresholdLow: 7.0, label: 'CVSS high' },
    { priority: 19, metric: 'CESS', operator: 'LT', thresholdLow: 3.0, label: 'Coalition ESS < 30%' },
    { priority: 20, metric: 'EPSS', operator: 'LTE', thresholdLow: 0.49, label: 'EPSS <= 49%' },
    { priority: 21, metric: 'REMAINING', operator: 'ALWAYS', label: 'All remaining' },
]

/** Tier for an advisory matching no rule at all. Matches the SQL ladder's ELSE. */
export const UNRANKED_TIER = 9999

// The metric a rule reads, resolved against a risk block. `undefined` means the
// signal is absent (never zero, a missing EPSS must not read as EPSS 0, which
// would match `EPSS <= 49%` and rank an unscored CVE above a scored one).
function metricValue(metric: RiskMetric, risk: AdvisoryRisk): number | boolean | undefined {
    switch (metric) {
    case 'MALWARE': return risk.malicious === true
    case 'KEV_CISA': return risk.kevCisa === true
    case 'KEV_ENISA': return risk.kevEnisa === true
    case 'KEV_VULNETIX': return risk.kevVulnetix === true
    case 'KEV_VULNCHECK': return risk.kevVulncheck === true
    case 'EXPLOIT_WEAPONIZED': return risk.exploitMaturity === 'weaponized'

        // "Active" is a floor, not an exact level: a weaponized artefact is also
        // being exploited. Without this a weaponized CVE would fall through the
        // EXPLOIT_ACTIVE rule, which only matters when rule 4 is reordered away.
    case 'EXPLOIT_ACTIVE': return risk.exploitMaturity === 'active' || risk.exploitMaturity === 'weaponized'
    case 'EXPLOIT_POC': return (risk.exploitCount ?? 0) > 0
    case 'CVSS': return risk.cvss ?? undefined
    case 'EPSS': return risk.epss ?? undefined
    case 'CESS': return risk.cess ?? undefined

        // Org-owned metrics: never present on public archive data.
    case 'CWSS':
    case 'CUSTOM_CVSS':
    case 'CUSTOM_CWSS': return undefined
    case 'REMAINING': return true
    }
}

function ruleMatches(rule: RiskRule, risk: AdvisoryRisk): boolean {
    const value = metricValue(rule.metric, risk)
    if (value === undefined) return false

    // Boolean metrics (MALWARE, the KEV catalogues, exploit maturity, REMAINING)
    // carry their own verdict, the operator is IS_TRUE or ALWAYS either way.
    if (typeof value === 'boolean') return value

    const low = rule.thresholdLow
    const high = rule.thresholdHigh

    switch (rule.operator) {
    case 'GTE': return low !== undefined && value >= low
    case 'GT': return low !== undefined && value > low
    case 'LTE': return low !== undefined && value <= low
    case 'LT': return low !== undefined && value < low
    case 'BETWEEN': return low !== undefined && high !== undefined && value >= low && value <= high
    case 'ALWAYS': return true
    case 'IS_TRUE': return false // numeric metric under a boolean operator: no match
    }
}

/** The first matching rule, or null when nothing matches. */
export function matchedRule(risk?: AdvisoryRisk | null, rules: readonly RiskRule[] = VULNETIX_DEFAULT_RULES): RiskRule | null {
    if (!risk) return null

    return rules.find(r => ruleMatches(r, risk)) ?? null
}

/** Priority tier, lower is more urgent. Mirrors vdb-site's priorityCaseSQL. */
export function vulnetixPriorityTier(risk?: AdvisoryRisk | null, rules: readonly RiskRule[] = VULNETIX_DEFAULT_RULES): number {
    return matchedRule(risk, rules)?.priority ?? UNRANKED_TIER
}

/** Label of the rule that placed an advisory where it is, for the "why" chip. */
export function matchedRuleLabel(risk?: AdvisoryRisk | null, rules: readonly RiskRule[] = VULNETIX_DEFAULT_RULES): string | null {
    return matchedRule(risk, rules)?.label ?? null
}

// ─── Vendor rating ──────────────────────────────────────────────────────────

/**
 * Numeric substitution for vendor severity words, lower = more severe.
 *
 * Vendors do not agree on vocabulary: MSRC ships Critical / Important /
 * Moderate / Low, most others ship Critical / High / Medium / Low, and Red Hat
 * uses Important / Moderate too. Anything unrecognised sorts last rather than
 * in the middle.
 */
export const VENDOR_SEVERITY_RANK: Record<string, number> = {
    critical: 0,
    important: 1,
    high: 1,
    moderate: 2,
    medium: 2,
    low: 3,
    none: 4,
    unrated: 4,
    unknown: 4,
}

export const UNRATED_SEVERITY_RANK = 4

export function vendorSeverityRank(severity?: string | null): number {
    if (!severity) return UNRATED_SEVERITY_RANK
    const key = severity.trim().toLowerCase()
    if (key in VENDOR_SEVERITY_RANK) return VENDOR_SEVERITY_RANK[key]

    // Vendors sometimes ship a phrase ("Critical severity", "Important - RCE").
    for (const word of Object.keys(VENDOR_SEVERITY_RANK)) {
        if (key.includes(word)) return VENDOR_SEVERITY_RANK[word]
    }

    return UNRATED_SEVERITY_RANK
}

// ─── The four lenses ────────────────────────────────────────────────────────

export type OrderingStrategy = 'vulnetix' | 'severity' | 'cvss' | 'epss'

export const DEFAULT_ORDERING_STRATEGY: OrderingStrategy = 'vulnetix'

export interface StrategyButton {
    value: OrderingStrategy
    label: string
    icon: string

    /** The ranking rule in one line, the card face. */
    rule: string

    /** The full explanation, tooltip in the app, body copy in SSR. */
    blurb: string
}

/** Lens metadata, shared by the Vue control and the SSR explainer band. */
export const STRATEGY_BUTTONS: readonly StrategyButton[] = [
    {
        value: 'vulnetix',
        label: 'Vulnesis priority',
        icon: 'mdi-sort-variant',
        rule: 'Exploitation evidence before scores',
        blurb: 'Malware first, then the KEV catalogues, then weaponized and observed exploitation, and only then the scores.',
    },
    {
        value: 'severity',
        label: 'Vendor rating',
        icon: 'mdi-shield-alert-outline',
        rule: 'Critical, Important, Moderate, Low',
        blurb: "The vendor's own words, ranked in the vendor's own order.",
    },
    {
        value: 'cvss',
        label: 'CVSS score',
        icon: 'mdi-numeric',
        rule: 'Highest base score first',
        blurb: 'The CVSS base score the vendor published, or the highest score in the Vulnesis VDB when the vendor published none.',
    },
    {
        value: 'epss',
        label: 'EPSS likelihood',
        icon: 'mdi-chart-bell-curve',
        rule: 'Chance of exploitation in 30 days',
        blurb: 'FIRST’s exploit prediction. Advisories that resolve to no CVE have no EPSS and sort last.',
    },
]

/** What orderAdvisories needs from an item, whatever the vendor shape is. */
export interface OrderableAdvisory {
    risk?: AdvisoryRisk | null
    severity?: string | null
    date: number
    id: string
}

/** The CVSS the "CVSS score" lens ranks by: the vendor's, else the highest we hold. */
export function effectiveCvss(risk?: AdvisoryRisk | null): number | undefined {
    return risk?.vendorCvss ?? risk?.cvss ?? undefined
}

// Descending sort for a value that may be absent. Absent always sorts last, in
// both directions, so an unscored advisory can never lead a lens it has no value
// for.
function compareDescMissingLast(a: number | undefined, b: number | undefined): number {
    if (a === undefined && b === undefined) return 0
    if (a === undefined) return 1
    if (b === undefined) return -1

    return b - a
}

/**
 * Order a month's advisories by one lens.
 *
 * Ties break the same way in every lens: highest CVSS, then highest EPSS, then
 * newest, then id, so the order is total and stable: the same month always
 * renders in the same sequence, in the browser and in SSR.
 */
export function orderAdvisories<T>(
    items: readonly T[],
    get: (item: T) => OrderableAdvisory,
    strategy: OrderingStrategy = DEFAULT_ORDERING_STRATEGY,
    rules: readonly RiskRule[] = VULNETIX_DEFAULT_RULES,
): T[] {
    const keyed = items.map(item => {
        const o = get(item)

        return { item, o, tier: strategy === 'vulnetix' ? vulnetixPriorityTier(o.risk, rules) : 0 }
    })

    keyed.sort((a, b) => {
        let primary = 0
        switch (strategy) {
        case 'vulnetix':
            primary = a.tier - b.tier
            break
        case 'severity':
            primary = vendorSeverityRank(a.o.severity) - vendorSeverityRank(b.o.severity)
            break
        case 'cvss':
            primary = compareDescMissingLast(effectiveCvss(a.o.risk), effectiveCvss(b.o.risk))
            break
        case 'epss':
            primary = compareDescMissingLast(a.o.risk?.epss ?? undefined, b.o.risk?.epss ?? undefined)
            break
        }
        if (primary !== 0) return primary

        const byCvss = compareDescMissingLast(effectiveCvss(a.o.risk), effectiveCvss(b.o.risk))
        if (byCvss !== 0) return byCvss

        const byEpss = compareDescMissingLast(a.o.risk?.epss ?? undefined, b.o.risk?.epss ?? undefined)
        if (byEpss !== 0) return byEpss

        if (a.o.date !== b.o.date) return b.o.date - a.o.date

        return a.o.id.localeCompare(b.o.id)
    })

    return keyed.map(k => k.item)
}

/**
 * How many advisories a lens cannot rank, so the UI can say so rather than
 * leaving the reader to wonder why a block of rows looks unsorted.
 */
export function unrankedCount<T>(
    items: readonly T[],
    get: (item: T) => OrderableAdvisory,
    strategy: OrderingStrategy,
): number {
    return items.reduce((n, item) => {
        const o = get(item)
        switch (strategy) {
        case 'vulnetix': return n + (vulnetixPriorityTier(o.risk) === UNRANKED_TIER ? 1 : 0)
        case 'severity': return n + (vendorSeverityRank(o.severity) === UNRATED_SEVERITY_RANK ? 1 : 0)
        case 'cvss': return n + (effectiveCvss(o.risk) === undefined ? 1 : 0)
        case 'epss': return n + (o.risk?.epss == null ? 1 : 0)
        }
    }, 0)
}
