// Which data model a cached response belongs to.
//
// Invalidation keys on the data model touched, never on the URL written. The
// couplings make that non-optional: BulkActionBar on /resolve/containers and
// /resolve/cloud writes /findings/bulk/*, while containers.go filters
// `NOT l.suppressed` and cloud_findings.go joins Triage and Suppression. A write
// to one endpoint therefore invalidates responses from endpoints it never
// touched.
//
// The domain is declared explicitly at each source, not derived from the cache
// key: the keys are endpoint-shaped rather than model-shaped
// (`analysis:risk-breakdown:`, `packages/org-risk:`), and `stats:malware` vs
// `stats:containers` is one key prefix spanning two domains.

export type CacheDomain =
    | 'findings' // /findings*, metrics, stats, analysis, enrichment, strategy-lens
    | 'cloud' // /cloud-findings*
    | 'containers' // /containers, /containers/stats
    | 'malware' // /malware*, /malware/stats
    | 'scans' // /scanner-results*, /uploads*, /activity*
    | 'repos' // /repositories*
    | 'factory' // /factory/*: Software Factory summary, repos, runs, workflows, budgets, audit, settings
    | 'other' // catalog data no org write can change: KEV, EOL, crypto, AI inventory

/**
 * Anything that moves a Triage row or a Suppression.
 *
 * Never narrower than this. A findings-shaped write is not confined to
 * /findings: the containers and cloud lists both project Triage and Suppression
 * state, so they go stale from the same write.
 */
export const TRIAGE_DOMAINS: readonly CacheDomain[] = ['findings', 'cloud', 'containers']

/** A malware curation flips Triage org-wide (UPDATE "Triage" SET "analysisState"). */
export const MALWARE_DOMAINS: readonly CacheDomain[] = ['malware', ...TRIAGE_DOMAINS]

/** Creating or destroying a whole finding population. */
export const SCAN_DOMAINS: readonly CacheDomain[] = ['scans', 'repos', ...TRIAGE_DOMAINS]

/**
 * Every Software Factory read shares one domain. The pages are views of the same
 * runs, workflows and approvals, so a write on any of them (a decision, a
 * budget, a workflow publish) makes the others stale, and the factory event
 * stream already tells the cockpit when to look again. Purge it after every
 * factory write rather than guessing which page a change reaches.
 */
export const FACTORY_DOMAINS: readonly CacheDomain[] = ['factory']

/**
 * Domain for the dashboard's generic stat/histogram widgets, which are one
 * component parameterised by `source`. `stats:malware` and `stats:containers`
 * share a key prefix and belong to different domains, which is the whole reason
 * domains are declared rather than derived from the key.
 */
export const DOMAIN_BY_STAT_SOURCE: Record<string, CacheDomain> = {
    findings: 'findings',
    malware: 'malware',
    containers: 'containers',
    repositories: 'repos',
    packages: 'scans',
    scans: 'scans',
    firewall: 'other',
    eol: 'other',
    kev: 'other',
}

export const domainForStatSource = (source: string): CacheDomain =>
    DOMAIN_BY_STAT_SOURCE[source] ?? 'other'

/**
 * Suppressions additionally take out malware.
 *
 * Conservative rather than proven: /resolve/malware's row-ignore creates a
 * suppression carrying `category: 'malware'` and no findingUuid. Over-purging
 * costs one refetch of a cheap list; under-purging means a user's own ignore
 * does not stick. Do not "optimise" this back down.
 */
export const SUPPRESSION_DOMAINS: readonly CacheDomain[] = ['malware', ...TRIAGE_DOMAINS]
