// The one place a vulnerability id becomes a link. Every factory page that shows
// an id (an event, an audit row, a run's touched list, a session's, the cockpit's)
// goes through `vulnLink` (re-exported by factory-links.ts), so the route and the
// rule for what counts as an id are spelled once.
//
// The shapes are those of belai/internal/vulnid and vdb-site api/internal/facts
// (CVE, GHSA, OSV, PYSEC, RUSTSEC, GO, GSD, EUVD, VND, MAL, DSA, DLA, USN, RHSA,
// RHBA, RHEA, ALSA, RLSA); the fixture test pins them to the same list. Anything
// else is not linked, so a free-text field never builds a route from arbitrary text.
import { isVulnId } from './vuln-id'
import type { FactoryLocation } from './factory-links'

export { isVulnId }

/** The page for a vulnerability in your organization. The id is one path segment, escaped (an RHSA has a colon). */
export const vulnPath = (id: string): string => `/vuln/${encodeURIComponent(id)}`

/** The link to `/vuln/:id`, or null when `id` is not a vulnerability id. A section lands on that part of the page. */
export const vulnLink = (id: string, section?: `sessions` | `runs`): FactoryLocation | null =>
    isVulnId(id) ? { path: vulnPath(id), query: {}, ...(section ? { hash: `#${section}` } : {}) } : null
