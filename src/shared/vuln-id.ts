// What counts as a vulnerability id, spelled once and import-free so the Keleustes sandbox Worker can load it by
// relative path (`@/` aliases do not resolve there). `factory-vuln.ts` re-exports `isVulnId`.
//
// The shapes are those of belai/internal/vulnid and vdb-site api/internal/facts
// (CVE, GHSA, OSV, PYSEC, RUSTSEC, GO, GSD, EUVD, VND, MAL, DSA, DLA, USN, RHSA,
// RHBA, RHEA, ALSA, RLSA); the fixture test pins them to the same list. Anything
// else is not linked, so a free-text field never builds a route from arbitrary text.

const SHAPES = [
    'CVE-\\d{4}-\\d{4,12}',
    'GHSA(?:-[23456789cfghjmpqrvwx]{4}){3}',
    'OSV-\\d{4}-\\d{1,7}',
    'PYSEC-\\d{4}-\\d{1,7}',
    'RUSTSEC-\\d{4}-\\d{4}',
    'GO-\\d{4}-\\d{4,7}',
    'GSD-\\d{4}-\\d{4,7}',
    'EUVD-\\d{4}-\\d{4,8}',
    'VND-\\d{4}-\\d{1,8}',
    'MAL-\\d{4}-\\d{1,7}',
    'DSA-\\d{3,5}(?:-\\d{1,2})?',
    'DLA-\\d{3,5}(?:-\\d{1,2})?',
    'USN-\\d{1,5}(?:-\\d{1,2})?',
    'RH[SBE]A-\\d{4}:\\d{4,6}',
    '(?:ALSA|RLSA)-\\d{4}:\\d{4,6}',
]

const WHOLE = new RegExp(`^(?:${SHAPES.join('|')})$`)

/** The longest id the shapes allow, a CVE with a 12 digit sequence. */
const MAX_LEN = 40

/** Is this, as a whole, a vulnerability id in its canonical form (an upper-case prefix; a GHSA's groups lower case)? */
export const isVulnId = (id: string): boolean => id.length <= MAX_LEN && WHOLE.test(id)
