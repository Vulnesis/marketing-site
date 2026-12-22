// The signals a risk prioritization rule can test, with example feeds behind each.
// One list for /features/risk-prioritization and its bot-SSR copy in
// src/ssr/pages.ts, so the page a crawler reads and the page a person reads say
// the same thing. Framework-free for the Cloudflare worker.

export type RiskSignalKind = 'Evidence' | 'Prediction' | 'Impact' | 'Chained' | 'Catch all'

export interface RiskSignal {
    key: string
    kind: RiskSignalKind
    label: string
    sources: string[]
    body: string
}

export const RISK_SIGNAL_KINDS: readonly RiskSignalKind[] = ['Evidence', 'Prediction', 'Impact', 'Chained', 'Catch all']

export const RISK_SIGNALS: readonly RiskSignal[] = [
    {
        key: 'malware',
        kind: 'Evidence',
        label: 'Known malware',
        sources: ['OpenSSF Malicious Packages (OSV MAL)', 'OpenSourceMalware', 'Vulnesis Malscan', 'VDB malware advisories'],
        body: 'The dependency itself is hostile rather than merely vulnerable. The system default ranks this above everything else, and most organisations leave it there.',
    },
    {
        key: 'kev',
        kind: 'Evidence',
        label: 'KEV catalogues',
        sources: ['CISA KEV', 'ENISA EU KEV', 'Vulnesis KEV', 'VulnCheck KEV'],
        body: 'Four catalogues, four separate rules, so you decide whether an ENISA EU listing carries the weight of a CISA one. The shipped default reads them in that order, and Vulnesis KEV is our own evidence-driven catalogue for exploitation the authority lists have not reached yet.',
    },
    {
        key: 'weaponized',
        kind: 'Evidence',
        label: 'Weaponized exploit',
        sources: ['Metasploit modules', 'Nuclei templates', 'Snort rules', 'Nmap NSE scripts'],
        body: 'Someone has packaged the vulnerability into a tool that runs. No research phase required, just a target list.',
    },
    {
        key: 'sightings',
        kind: 'Evidence',
        label: 'Active exploitation',
        sources: ['CrowdSec honeypots', 'Shadowserver Foundation', 'CIRCL and MISP sightings'],
        body: 'Attack traffic observed against real sensors, with a first-seen date kept on the signal. This is the rule that separates "could be attacked" from "is being attacked".',
    },
    {
        key: 'poc',
        kind: 'Evidence',
        label: 'PoC exploit',
        sources: ['Exploit-DB', 'VulnCheck XDB', 'GitHub PoCs', '0day.today', 'HackerOne and Bugcrowd disclosures', 'Project Zero 0day in the wild'],
        body: 'Public proof the vulnerability is reachable in practice. Weaker than a packaged module, far stronger than a CVSS vector on its own.',
    },
    {
        key: 'reachability',
        kind: 'Evidence',
        label: 'Reachability',
        sources: ['Vulnesis CLI tree-sitter reachability', 'semantic grep', 'symbol fallback'],
        body: 'Whether the vulnerable routine is actually called from your code, not merely present in your lockfile. The CLI assesses a CVE against your call graph and records what it found. "Assessed unreachable" is a separate rule from "reachable", on purpose, because a finding nobody has looked at is not the same as one you have ruled out.',
    },
    {
        key: 'traceability',
        kind: 'Evidence',
        label: 'Traceability',
        sources: ['SARIF locations from the Vulnesis CLI SAST and secret scanners', 'repo insights call graph'],
        body: 'A code finding that resolves to a real file and line range is one an engineer can act on this afternoon. A stronger rule adds the call graph: the file the finding sits in is reached from something that runs. Two rules rather than one, so a graph-confirmed path can outrank a merely located one.',
    },
    {
        key: 'prediction',
        kind: 'Prediction',
        label: 'EPSS and Coalition ESS',
        sources: ['EPSS (FIRST)', 'Coalition ESS'],
        body: 'Two models answering two different questions, which is why they get separate rules. EPSS asks whether an exploit for this CVE will surface publicly in the next 30 days. Coalition ESS asks whether attackers are using it now. A CVE can score low on one and high on the other, and the rule you put first decides which of those worries you more.',
    },
    {
        key: 'impact',
        kind: 'Impact',
        label: 'CVSS, CWSS and your own scores',
        sources: ['NVD and CNA CVSS', 'CWSS', 'Custom CVSS', 'Custom CWSS'],
        body: 'CVSS rates the vulnerability and arrives the same for everyone. CWSS rates the underlying weakness and is built to be tailored to your environment. Custom CVSS and Custom CWSS are the same scales after your analysts re-score them, which is how a critical that is not reachable in your deployment comes down and a medium in a payment path goes up.',
    },
    {
        key: 'attack-path',
        kind: 'Chained',
        label: 'Attack path',
        sources: ['CVSS v2, v3 and v4 vectors', 'MITRE ATT&CK techniques and tactics', 'reachability and exploitation evidence'],
        body: 'One CVSS metric rarely changes a priority. Chain AV:N, PR:N and UI:N and you have described an attack somebody can mount today, unattended, from anywhere. Add an ATT&CK technique or reachability as a third link and the rule fires only on the findings that carry the whole path.',
    },
    {
        key: 'remaining',
        kind: 'Catch all',
        label: 'All remaining',
        sources: ['Ordered oldest first'],
        body: 'Everything the rules above did not match. Exactly one of these, always pinned at the bottom, so nothing quietly falls out of the queue.',
    },
]
