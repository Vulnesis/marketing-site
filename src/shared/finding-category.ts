import { repoRefOf } from './finding-session'
import { getCategoryDisplayName, getCategoryIcon } from './scanner-runs'

/**
 * Normalised finding category. The raw `Finding.category` string arrives in many
 * shapes from the scanner pipeline ('SCA', 'SAST', 'SECRETS', 'IAC', 'OCI',
 * 'LICENSE', 'containers', …); everything downstream should branch on this union.
 */
export type FindingCategory =
    | 'sca'
    | 'sast'
    | 'secrets'
    | 'cloud'
    | 'iac'
    | 'container'
    | 'license'
    | 'unknown'

/** Detail-page tab keys, kept in sync with resolve/scanner-finding.vue. */
export type FindingTabKey =
    | 'identity'
    | 'malware'
    | 'attackSurface'
    | 'investigation'
    | 'cve'
    | 'scoring'
    | 'exploitation'
    | 'defence'
    | 'reachability'
    | 'suppressions'
    | 'remediation'
    | 'compliance'
    | 'vex'
    | 'introducedVia'
    | 'artifacts'
    | 'session'
    | 'history'
    | 'raw'

/** Minimal shape needed to classify a finding (structurally satisfied by Finding). */
export interface Categorizable {
    category?: string
    sarifId?: string
    source?: string
    packageEcosystem?: string
    detectionTitle?: string

    // Cross-cutting finding kinds. These are orthogonal to the scanner category
    // (a malicious npm package is category 'sca' with malicious=true) so they
    // drive tab visibility (malware) and routing (EOL) on top of the category.
    malicious?: boolean
    isEol?: boolean
    eolProduct?: string
    eolCycle?: string
    repoName?: string

    // A surface issue (category 'surface') keeps the key of the element it is about here.
    packageName?: string
}

/**
 * Maps a raw category string onto the FindingCategory union. Falls through to
 * `unknown` so callers can decide on a generic layout.
 */
function normaliseCategory(raw?: string): FindingCategory | null {
    switch ((raw ?? '').trim().toLowerCase()) {
    case 'sca': return 'sca'
    case 'sast': return 'sast'
    case 'secrets':
    case 'secret': return 'secrets'
    case 'cloud': return 'cloud'
    case 'iac': return 'iac'
    case 'oci':
    case 'container':
    case 'containers': return 'container'
    case 'license': return 'license'

    // Linter, compiler and quality findings are source-code findings that
    // happen to come from a build tool, so /resolve/sast is their home.
    case 'lint':
    case 'quality':
    case 'compiler': return 'sast'

    case 'compliance': return 'iac'

    // Known categories with no dedicated surface. Returning 'unknown' rather
    // than null is the point: null falls through to the sarifId heuristic
    // below, which would route a ZAP, Nessus or MobSF finding to the SAST page
    // and show it a source-code layout it has no source location for. 'unknown'
    // sends it to the generic scanner-results detail page, which renders what
    // the finding actually carries.
    case 'dast':
    case 'pentest':
    case 'mobile':
    case 'network':
    case 'fuzzing':
    case 'performance':
    case 'other': return 'unknown'

    default: return null
    }
}

/**
 * Classify a finding into a FindingCategory. Priority: explicit (normalised)
 * `category` field, then a `sarifId` (⇒ SAST), then a populated
 * `packageEcosystem` (⇒ SCA), else `unknown`.
 */
export function detectFindingCategory(f: Categorizable | null | undefined): FindingCategory {
    if (!f) return 'unknown'
    const explicit = normaliseCategory(f.category)
    if (explicit) return explicit
    if (f.sarifId) return 'sast'
    if (f.packageEcosystem) return 'sca'

    return 'unknown'
}

/**
 * Base route for each category's dedicated Findings surface. `unknown` has no
 * dedicated page, so it falls back to the generic scanner-results detail route.
 */
const CATEGORY_DETAIL_BASE: Record<FindingCategory, string> = {
    sca: '/resolve/sca',
    sast: '/resolve/sast',
    secrets: '/resolve/secrets',
    iac: '/resolve/iac',
    license: '/resolve/licenses',
    container: '/resolve/containers',
    cloud: '/resolve/cloud',
    unknown: '/resolve/scanner-results',
}

/**
 * A router target: either a plain path or a path+query location. Structurally
 * assignable to vue-router's RouteLocationRaw, so it drops straight into `:to`
 * and `router.push` without this shared module depending on vue-router.
 */
export type FindingDetailTarget = string | { path: string; query: Record<string, string> }

/**
 * Resolve the detail-page route for a finding.
 *
 * EOL findings are routed to the End-of-life product page, because the useful
 * context for "this runtime is past EOL" is the product's release cycle rather
 * than the CVE-shaped finding record. That needs the server-resolved
 * product/cycle (EolIdentifier ⋈ EolRelease); without them we fall through to
 * the category page rather than link to a page that would render "Missing".
 *
 * Malware findings deliberately do NOT reroute, a malicious package still
 * carries org triage, VEX, scoring and history that only the per-finding detail
 * page renders. The Malware tab there links out to the threat surface.
 */
export function findingDetailPath(f: (Categorizable & { uuid?: string }) | null | undefined): FindingDetailTarget {
    if (f?.isEol && f.eolProduct && f.eolCycle) {
        return {
            path: '/resolve/eol',
            query: {
                product: f.eolProduct,
                cycle: f.eolCycle,
                ...(f.repoName ? { repo: f.repoName } : {}),
            },
        }
    }

    // A surface issue is about an element of the attack surface, so it opens there, on that
    // element, rather than on a CVE-shaped finding page that has nothing to say about it.
    if ((f?.category ?? '').trim().toLowerCase() === 'surface') {
        return f?.packageName
            ? { path: '/resolve/attack-surface', query: { lens: 'inventory', c: f.packageName } }
            : '/resolve/attack-surface'
    }

    const base = CATEGORY_DETAIL_BASE[detectFindingCategory(f)]

    // Without a uuid there is no detail record to open. Returning
    // `${base}/finding/` would not match the `:findingUuid` route and would
    // silently render the 404 catch-all, so send the user to the list instead.
    if (!f?.uuid) return base

    return `${base}/finding/${f.uuid}`
}

/**
 * True when an IaC finding is a misconfiguration (rule) rather than an
 * infrastructure CVE/GHSA vulnerability. Mirrors saas's isIaCMisconfiguration.
 */
export function isMisconfig(detectionTitle?: string): boolean {
    const t = (detectionTitle ?? '').trim().toUpperCase()

    return !(t.startsWith('CVE-') || t.startsWith('GHSA-'))
}

export function isWizCategory(cat: FindingCategory): boolean {
    return cat === 'cloud' || cat === 'iac' || cat === 'container'
}

/**
 * Which detail-page tabs apply to each category. `unknown` and `license` show
 * the generic full set so nothing is hidden when classification is uncertain.
 *
 * `exploitation` and `defence` are on every category on purpose. They used to
 * be on sca, container and unknown only, which meant a SAST or secrets finding
 * that carried a real CVE identifier had no place to say that a public exploit
 * existed for it, or that a deployable defence did. Both tabs render an empty
 * state when there is nothing to show, and an empty state is the honest answer;
 * an absent tab reads as "we did not look".
 *
 * `license` keeps them for the same reason: a vulnerable dependency surfaced
 * through its licence is still that dependency.
 */
export const CATEGORY_TABS: Record<FindingCategory, FindingTabKey[]> = {
    sca: ['identity', 'attackSurface', 'investigation', 'scoring', 'exploitation', 'defence', 'reachability', 'remediation', 'vex', 'introducedVia', 'artifacts', 'history', 'raw'],
    sast: ['identity', 'attackSurface', 'exploitation', 'defence', 'suppressions', 'vex', 'artifacts', 'history', 'raw'],
    secrets: ['identity', 'attackSurface', 'exploitation', 'defence', 'suppressions', 'vex', 'artifacts', 'history', 'raw'],
    cloud: ['identity', 'exploitation', 'defence', 'remediation', 'compliance', 'vex', 'artifacts', 'history', 'raw'],
    iac: ['identity', 'attackSurface', 'exploitation', 'defence', 'remediation', 'compliance', 'vex', 'artifacts', 'history', 'raw'],
    container: ['identity', 'investigation', 'remediation', 'scoring', 'exploitation', 'defence', 'vex', 'artifacts', 'history', 'raw'],
    license: ['identity', 'exploitation', 'defence', 'vex', 'artifacts', 'history', 'raw'],
    unknown: ['identity', 'scoring', 'exploitation', 'defence', 'reachability', 'vex', 'introducedVia', 'artifacts', 'history', 'raw'],
}

/**
 * A finding that names a repository gets the Triage in a session tab, before Artifacts and History: a session can run
 * on that repository, or the tab says how to make one (src/shared/finding-session.ts). No repository, no tab.
 */
const withSessionTab = (tabs: FindingTabKey[], f: Categorizable | null | undefined): FindingTabKey[] => {
    if (!repoRefOf(f?.repoName)) return tabs

    const at = tabs.findIndex(t => t === 'artifacts' || t === 'history' || t === 'raw')

    return at < 0 ? [...tabs, 'session'] : [...tabs.slice(0, at), 'session', ...tabs.slice(at)]
}

/**
 * Resolve the visible tab list for a concrete finding, applying the IaC
 * misconfig-vs-vuln refinement (a misconfiguration has no CVE record to show).
 */
export function visibleTabsForFinding(f: Categorizable | null | undefined): FindingTabKey[] {
    const cat = detectFindingCategory(f)

    const base = cat === 'iac' && isMisconfig(f?.detectionTitle)
        ? CATEGORY_TABS.iac.filter(t => t !== 'cve')
        : CATEGORY_TABS[cat]

    const tabs = withSessionTab(base, f)

    // Malware is orthogonal to the scanner category, a malicious package is
    // usually category 'sca'. Surface it second, right after Identity, so the
    // most severe fact about the finding is the first thing after the header.
    if (!f?.malicious) return tabs

    return [tabs[0], 'malware', ...tabs.slice(1)]
}

export interface CategoryMeta {
    label: string
    icon: string

    /** Vuetify theme colour token for chips. */
    color: string
}

const CATEGORY_COLORS: Record<FindingCategory, string> = {
    sca: 'teal',
    sast: 'purple',
    secrets: 'error',
    cloud: 'indigo',
    iac: 'indigo',
    container: 'blue',
    license: 'amber',
    unknown: 'grey',
}

/**
 * Display metadata for a category chip/icon. Reuses the scanner-runs display
 * helpers (which key off the lowercase category) for label and icon.
 */
export function categoryMeta(cat: FindingCategory): CategoryMeta {
    // scanner-runs keys containers as 'containers'; bridge the singular union value.
    const key = cat === 'container' ? 'containers' : cat

    return {
        label: cat === 'unknown' ? 'Finding' : cat === 'cloud' ? 'Cloud / IaC' : getCategoryDisplayName(key),
        icon: cat === 'cloud' ? 'mdi-cloud-cog' : getCategoryIcon(key),
        color: CATEGORY_COLORS[cat],
    }
}

/**
 * What to call a finding on its own page.
 *
 * `findingId` is whatever the producing scanner keyed the result on: a CVE for
 * SCA, a rule id for the rule engine, and for SARIF producers that ship no
 * stable rule id, a content hash — which tells a reader nothing. The
 * `detectionTitle` is the human sentence, so it leads; the id falls back for
 * the SCA case where the two are the same string.
 */
export function findingHeadline(finding?: { findingId?: string; detectionTitle?: string } | null): string {
    const id = (finding?.findingId ?? '').trim()
    const title = (finding?.detectionTitle ?? '').trim()

    if (!title || title.toLowerCase() === id.toLowerCase()) return id

    return title
}
