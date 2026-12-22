// Curated CVE Program timeline data for the "Just patch it" article.
// Two stories overlay: cumulative record growth (the area-line) and governance
// shocks (the annotations). Counts are anchored to publicly cited figures;
// any extrapolated points are flagged with `approximate: true`.
//
// Categories: `count` drives the area-line; `nvd`, `cisa`, `gcve` and
// `governance` are the original four annotation threads; `kev` and `epss` were
// added later to carry the exploited-vulnerability and exploitation-scoring
// threads, each with its own colour and (in the article) its own deep-dive
// panel.

export type TimelineCategory = 'count' | 'nvd' | 'cisa' | 'kev' | 'epss' | 'gcve' | 'governance'

export interface CveCountPoint {
    date: string          // 'YYYY-MM-DD'
    cumulative: number
    approximate?: boolean
    label?: string        // shown in tooltip / CSV alongside the count
}

export interface CveMilestone {
    date: string          // 'YYYY-MM-DD'
    category: TimelineCategory
    label: string         // short text used on the chart annotation
    description: string   // 1-2 sentence body; powers tooltip + CSV detail
    source?: string       // optional citation URL
}

// Cumulative record count over time. Anchored to documented milestones
// (200,895 on 25 Apr 2023; 308,920 by year-end 2025) plus the program's own
// "100K records" announcement (April 2018) and the 25th-anniversary press
// (~240,000 records, October 2024). The 50K milestone in mid-2012 has no
// official ceremony and is flagged approximate; the 2021 and 2022 year-end
// points are interpolated from annual issuance and likewise flagged. The
// year-end 2024 point is derived: 308,920 (end 2025) minus the 48,185 CVEs
// published during 2025.
export const cveCumulative: CveCountPoint[] = [
    { date: '1999-09-01', cumulative: 321,     label: 'CVE List public: 321 records' },
    { date: '2012-09-01', cumulative: 50_000,  approximate: true, label: '50K records (approx.)' },
    { date: '2018-04-01', cumulative: 100_000, label: '100K records: CVE Program announcement' },
    { date: '2021-12-31', cumulative: 176_000, approximate: true, label: '~176,000 records (year-end 2021, approx.)' },
    { date: '2022-12-31', cumulative: 192_000, approximate: true, label: '~192,000 records (year-end 2022, approx.)' },
    { date: '2023-04-25', cumulative: 200_895, label: '200,895 records' },
    { date: '2024-10-01', cumulative: 240_000, label: '25th anniversary: ~240,000 records' },
    { date: '2024-12-31', cumulative: 260_735, label: '260,735 records by year-end 2024' },
    { date: '2025-12-31', cumulative: 308_920, label: '308,920 records by year-end 2025' },
    { date: '2026-05-01', cumulative: 322_000, approximate: true, label: '~322,000 records (early May 2026, approx.)' },
]

// Governance and enrichment shocks. Drawn as vertical annotations on the chart,
// colour-coded by category. Same-day events (e.g. 16 April 2025) are kept as
// separate entries so each can carry its own description.
export const cveMilestones: CveMilestone[] = [
    {
        date: '2021-11-03',
        category: 'kev',
        label: 'CISA KEV launches',
        description: 'CISA issues Binding Operational Directive 22-01, creating the Known Exploited Vulnerabilities catalog with 311 initial entries and binding remediation deadlines for federal agencies.',
        source: 'https://www.cisa.gov/news-events/directives/bod-22-01-reducing-significant-risk-known-exploited-vulnerabilities',
    },
    {
        date: '2023-03-08',
        category: 'epss',
        label: 'EPSS v3 released',
        description: 'FIRST.org ships EPSS v3, a gradient-boosted model estimating the probability a CVE is exploited in the wild within 30 days, the first version accurate enough for prioritisation at scale.',
        source: 'https://www.first.org/epss/',
    },
    {
        date: '2023-09-18',
        category: 'kev',
        label: 'CISA KEV passes 1,000',
        description: 'The KEV catalog crosses 1,000 entries roughly 22 months after launch, cementing it as a primary prioritisation signal across the industry.',
        source: 'https://www.cisa.gov/news-events/news/kev-catalog-reaches-1000-what-does-mean-and-what-have-we-learned',
    },
    {
        date: '2024-02-12',
        category: 'nvd',
        label: 'NVD goes quiet',
        description: 'NIST silently slows enrichment of new CVEs. 93.4% of CVEs disclosed Feb–May 2024 went unanalysed; 82% of those with public PoC exploits never received NVD analysis.',
        source: 'https://www.vulncheck.com/blog/nvd-backlog-exploitation',
    },
    {
        date: '2024-02-13',
        category: 'governance',
        label: 'Linux kernel becomes a CNA',
        description: 'The Linux kernel project becomes a CVE Numbering Authority. Kernel CVE volume jumps roughly 13× as any stable-tree commit identified as security-related now gets an ID.',
        source: 'https://openssf.org/blog/2024/02/14/linux-kernel-achieves-cve-numbering-authority-status/',
    },
    {
        date: '2024-05-10',
        category: 'cisa',
        label: 'CISA Vulnrichment',
        description: 'CISA launches Vulnrichment as an Authorized Data Publisher (ADP) container, adding SSVC decision points, CVSS, and CWE to higher-risk CVEs.',
        source: 'https://www.cisa.gov/news-events/news/unlocking-vulnrichment-enriching-cve-data',
    },
    {
        date: '2024-05-29',
        category: 'nvd',
        label: 'NIST contracts Analygence',
        description: 'NIST awards a support contract to Analygence to work down the NVD enrichment backlog, a stopgap that never closed the gap opened in February.',
        source: 'https://therecord.media/nist-nvd-backlog-contractor-analygence',
    },
    {
        date: '2024-09-30',
        category: 'nvd',
        label: 'NVD backlog deadline missed',
        description: 'NIST misses its own end-of-FY2024 target to clear the NVD backlog; the large majority of CVEs published in 2024 remain unanalysed.',
        source: 'https://socket.dev/blog/nist-misses-2024-deadline-to-clear-nvd-backlog',
    },
    {
        date: '2024-10-01',
        category: 'governance',
        label: 'CVE 25th anniversary',
        description: 'CVE Program marks 25 years with ~240,000 cumulative records and 453 CNAs across 40 countries.',
        source: 'https://www.mitre.org/news-insights/news-release/cve-program-celebrates-25-years-impact-cybersecurity',
    },
    {
        date: '2024-12-10',
        category: 'cisa',
        label: 'ADP drops CPE',
        description: 'CISA stops adding CPE identifiers in its enriched dataset, pushing that work back onto CNAs without standardised guidance.',
        source: 'https://github.com/cisagov/vulnrichment/blob/develop/README.md',
    },
    {
        date: '2025-03-17',
        category: 'epss',
        label: 'EPSS v4 released',
        description: 'FIRST.org ships EPSS v4, retrained on real-world exploitation telemetry and tracking 10,000+ vulnerabilities per month for sharper exploitation prediction.',
        source: 'https://www.first.org/epss/articles/changelog',
    },
    {
        date: '2025-04-15',
        category: 'governance',
        label: 'MITRE funding cliff',
        description: 'MITRE notifies the CVE Board that the U.S. government will not renew its contract; funding set to expire the next day.',
        source: 'https://krebsonsecurity.com/2025/04/funding-expires-for-key-cyber-vulnerability-database/',
    },
    {
        date: '2025-04-16',
        category: 'governance',
        label: 'CISA extension + CVE Foundation',
        description: 'CISA executes an 11-month $57.8M contract extension to 16 March 2026. The CVE Foundation is announced the same day as a non-profit successor.',
        source: 'https://www.bleepingcomputer.com/news/security/cisa-extends-funding-to-ensure-no-lapse-in-critical-cve-services/',
    },
    {
        date: '2025-04-16',
        category: 'gcve',
        label: 'GCVE announced',
        description: 'CIRCL announces the Global CVE Allocation System (GCVE). CIRCL becomes GNA 1; CVE itself is positioned as reserved GNA 0 under the federated model.',
        source: 'https://gcve.eu/faq/',
    },
    {
        date: '2025-05-13',
        category: 'governance',
        label: 'ENISA launches EUVD',
        description: 'ENISA opens the European Vulnerability Database, a NIS2-mandated catalogue aggregating vendor, CSIRT and CVE data under EU governance, with EU-side risk weighting.',
        source: 'https://euvd.enisa.europa.eu/',
    },
    {
        date: '2025-06-03',
        category: 'kev',
        label: 'CISA loses ~1/3 of staff',
        description: 'Reporting shows CISA has shed roughly 1,000 staff to layoffs, buyouts and resignations, thinning the team behind the KEV catalog and vulnerability coordination.',
        source: 'https://www.nextgov.com/cybersecurity/2025/06/cisa-projected-lose-third-its-workforce-under-trumps-2026-budget/405726/',
    },
    {
        date: '2026-01-07',
        category: 'gcve',
        label: 'db.gcve.eu launches',
        description: 'Open advisory database aggregating 25+ public sources goes live, federating CVE, GHSA, PYSEC, GO, RUSTSEC and others under a single GCVE namespace.',
        source: 'https://gcve.eu/2026/01/07/gcve-db-announce/',
    },
    {
        date: '2026-01-21',
        category: 'governance',
        label: 'CVE funding cliff resolved',
        description: 'CVE Board minutes confirm CISA has secured durable, above-the-line CVE Program funding, removing the 16 March 2026 expiration cliff.',
        source: 'https://www.csoonline.com/article/4142600/cve-program-funding-secured-easing-fears-of-repeat-crisis.html',
    },
    {
        date: '2026-04-15',
        category: 'nvd',
        label: 'NIST narrows NVD',
        description: 'NIST formally limits NVD enrichment to CVEs in CISA KEV, federal-government software, and EO 14028 critical-software categories, roughly 15-20% of expected volume. ~29,000 backlog CVEs reclassified "Not Scheduled".',
        source: 'https://www.nist.gov/news-events/news/2026/04/nist-updates-nvd-operations-address-record-cve-growth',
    },
]

// Colour + legend metadata per category, as brand tokens. The one chart that
// draws the timeline (src/pages/articles/just-patch.vue, a marketing page, always
// light) paints the same tokens through its CATEGORY_TOKENS and takes only the
// labels from here.
export const CATEGORY_META: Record<TimelineCategory, { color: string; label: string }> = {
    count: { color: 'var(--vx-mint-strong)', label: 'CVE volume' },
    nvd: { color: 'var(--vx-sand-amber)', label: 'NVD' },
    cisa: { color: 'var(--vx-ink)', label: 'CISA / ADP' },
    kev: { color: 'var(--vx-coral)', label: 'KEV catalog' },
    epss: { color: 'var(--vx-mint)', label: 'EPSS' },
    gcve: { color: 'var(--vx-sand)', label: 'GCVE' },
    governance: { color: 'var(--vx-gray-500)', label: 'Governance' },
}
