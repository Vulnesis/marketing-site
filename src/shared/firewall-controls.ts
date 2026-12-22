// The twelve Package Firewall policy controls as the marketing page presents
// them, plus the enforcement-mode outcomes it animates. The page, its SSR copy
// and the tests read this one module, so a control cannot be described in one
// place and missing from another (.repo/package-firewall-marketing.md).

export type FirewallControlGroup = 'hostile' | 'severity' | 'exploitation' | 'age'

export type FirewallDiagram = 'malware' | 'actor' | 'scores' | 'kev' | 'ladder' | 'eol' | 'cooldown' | 'lag'

export type TerminalLineKind = 'dim' | 'cmd' | 'err' | 'ok' | 'plain'

export interface TerminalLine {
    kind: TerminalLineKind
    text: string
}

export interface FirewallInfoRow {
    term: string
    meaning: string
}

export interface FirewallControl {
    id: string
    name: string

    /** Policy key as the dashboard and `vulnesis config` name it. */
    policyKey: string
    group: FirewallControlGroup

    /** Semantic status the firewall answers with outside the Go path; '403' where only the Go response is documented. */
    statusCode: string

    /** Short reason shown where the request stops on the rail. */
    stopReason: string
    label: string
    headline: string
    lead: string
    bullets: string[]
    scenario?: { label: string; text: string }
    request: string
    terminal?: { title: string; lines: TerminalLine[] }
    info?: { title: string; text: string; rows: FirewallInfoRow[] }
    diagram: FirewallDiagram
    diagramTitle: string
}

export const FIREWALL_GROUPS: { id: FirewallControlGroup; label: string }[] = [
    { id: 'hostile', label: 'Hostile publisher' },
    { id: 'severity', label: 'Severity and likelihood' },
    { id: 'exploitation', label: 'Exploitation evidence' },
    { id: 'age', label: 'Age and support' },
]

// One terminal line per string: the first character picks the colour, the rest
// is the text. Keeps the long transcripts below readable.
const KIND_BY_PREFIX: Record<string, TerminalLineKind> = { '#': 'dim', '$': 'cmd', '!': 'err', '+': 'ok' }

export const terminal = (lines: string[]): TerminalLine[] =>
    lines.map((line: string): TerminalLine => {
        const kind = KIND_BY_PREFIX[line.charAt(0)]

        if (!kind) return { kind: 'plain', text: line }

        return { kind, text: kind === 'dim' || kind === 'cmd' ? line : line.slice(1) }
    })

export const FIREWALL_CONTROLS: FirewallControl[] = [
    {
        id: 'malware',
        name: 'Malware',
        policyKey: 'blockMalware',
        group: 'hostile',
        statusCode: '423',
        stopReason: 'known malware',
        label: 'Malware',
        headline: 'Block known malicious packages',
        lead: 'blockMalware: true rejects any dependency flagged as a known malicious package before the module metadata downloads. Intelligence from OSSF Malicious Packages, OSV.dev malware advisories and researcher-submitted samples is de-duplicated into a single corpus.',
        bullets: [
            'Catches typosquats, account takeovers and backdoored maintainer pushes',
            'Works on the module name, even when the version has no CVE yet',
            'Sources: OSSF, OSV.dev, opensourcemalware.com and the Vulnesis VDB',
            'Recommended always on: it rests on confirmed intelligence, not a guess',
        ],
        scenario: {
            label: 'Cooldown is not a security control',
            text: 'An attacker registers github.com/go-utils/logger, one character away from github.com/go-util/logger, and a developer pastes it from an LLM suggestion. blockMalware refuses it at once. A cooldown only hopes the ecosystem notices in time.',
        },
        request: 'go get github.com/malicious/logger@v1.0.0',
        terminal: {
            title: 'Malware block, backdoored package',
            lines: terminal([
                '# Dashboard, or via the CLI:',
                '$ vulnesis config set package-firewall --block-malware true',
                '# github.com/malicious/logger is flagged in the OSV malware corpus',
                '',
                '$ NETRC=.netrc go get github.com/malicious/logger@v1.0.0',
                '!go: github.com/malicious/logger@v1.0.0: verifying module: 403 Forbidden',
                '',
                '# Response:',
                '{',
                '  "error":  "blocked by policy",',
                '!  "reason": "Package is flagged as known malware",',
                '  "details": {',
                '    "module":  "github.com/malicious/logger",',
                '    "version": "v1.0.0",',
                '    "source":  "OSSF Malicious Packages"',
                '  }',
                '}',
            ]),
        },
        diagram: 'malware',
        diagramTitle: 'Four sources, one corpus, matched on the name',
    },
    {
        id: 'bad-actors',
        name: 'Bad actor',
        policyKey: 'blockBadActors',
        group: 'hostile',
        statusCode: '428',
        stopReason: 'bad actor',
        label: 'Bad actors',
        headline: 'Block everything a compromised maintainer publishes',
        lead: 'When a maintainer account is taken over, the damage is rarely one package. blockBadActors: true matches the maintainer behind a package (their registry account, or the GPG or SSH key their releases are signed with) against the Vulnesis threat-actor graph and blocks their whole catalogue. No CVE and no malware verdict are needed.',
        bullets: [
            'Two independent matches: the registry account and the signing-key fingerprint. A shared key is the stronger evidence and is ranked as such',
            'Also applies when a CVE itself carries threat-actor attribution',
            'The block names the actor and links to its profile, so the reason can be audited',
            'A per-package exception waives the bad-actor block alone, not your whole policy',
        ],
        request: 'go get github.com/example/grpc-client@v0.3.1',
        terminal: {
            title: 'Bad actor block, threat-group-linked CVE',
            lines: terminal([
                '# Dashboard, or via the CLI:',
                '$ vulnesis config set package-firewall --block-bad-actors true',
                '# CVE in this version linked to a state-sponsored threat group',
                '',
                '$ NETRC=.netrc go get github.com/example/grpc-client@v0.3.1',
                '!go: github.com/example/grpc-client@v0.3.1: verifying module: 403 Forbidden',
                '',
                '# Response:',
                '{',
                '  "error":  "blocked by policy",',
                '!  "reason": "CVE in this version linked to malicious-reputation actor",',
                '  "details": {',
                '    "module":  "github.com/example/grpc-client",',
                '    "version": "v0.3.1"',
                '  }',
                '}',
            ]),
        },
        diagram: 'actor',
        diagramTitle: 'One identity, the whole catalogue',
    },
    {
        id: 'cvss',
        name: 'CVSS',
        policyKey: 'cvssThreshold',
        group: 'severity',
        statusCode: '426',
        stopReason: 'CVSS 9.8 ≥ 8.0',
        label: 'CVSS',
        headline: 'Block by vulnerability severity',
        lead: 'Every request is checked against the Vulnesis VDB for known CVEs. If the highest CVSS v3 score on any CVE for that exact version meets or exceeds your threshold, the download is refused before it reaches your machine.',
        bullets: [
            'cvssThreshold 8.0 blocks High and Critical CVEs',
            'cvssThreshold 9.0 blocks Critical only, and 0 turns it off (the default)',
            'The score is the maximum across every CVE for the exact version, not an average',
        ],
        scenario: {
            label: 'Real-world scenario',
            text: 'A developer runs go get github.com/beego/beego/v2@v2.0.0. Beego v2.0.0 carries CVE-2021-44480, a template injection RCE with CVSS 9.8. With cvssThreshold 8.0 the proxy returns 403 and the module never downloads.',
        },
        request: 'go get github.com/beego/beego/v2@v2.0.0',
        terminal: {
            title: 'CVSS threshold, verified test result',
            lines: terminal([
                '# Dashboard, or via the CLI:',
                '$ vulnesis config set package-firewall --cvss-threshold 8.0',
                '# CVE-2021-44480: RCE in Beego v2.0.0, CVSS 9.8',
                '',
                '$ NETRC=.netrc go get github.com/beego/beego/v2@v2.0.0',
                '!go: github.com/beego/beego/v2@v2.0.0: verifying module: 403 Forbidden',
                '',
                '# Response:',
                '{',
                '  "error":  "blocked by policy",',
                '!  "reason": "CVSS score 9.8 meets or exceeds threshold 8.0",',
                '  "details": {',
                '    "cvss":    9.8,',
                '    "epss":    0.00452,',
                '    "cess":    0,',
                '    "module":  "github.com/beego/beego/v2",',
                '    "version": "v2.0.0"',
                '  }',
                '}',
                '',
                '# Clean package at the same threshold passes through',
                '$ NETRC=.netrc go get rsc.io/quote@v1.5.2',
                '+go: added rsc.io/quote v1.5.2',
            ]),
        },
        diagram: 'scores',
        diagramTitle: 'Two real requests, two different thresholds',
    },
    {
        id: 'epss',
        name: 'EPSS',
        policyKey: 'epssThreshold',
        group: 'severity',
        statusCode: '426',
        stopReason: 'EPSS 0.97 ≥ 0.05',
        label: 'EPSS',
        headline: 'Block by exploitation probability',
        lead: 'CVSS measures how severe a vulnerability is. EPSS, the Exploit Prediction Scoring System, measures how likely it is to be exploited in the wild in the next 30 days. A CVE with CVSS 7.5 and EPSS 0.97 is more dangerous than one with CVSS 10.0 and EPSS 0.01.',
        bullets: [
            'epssThreshold 0.1 blocks at a 10% chance of exploitation or more',
            'epssThreshold 0.5 blocks only the most urgent CVEs, and 0 turns it off (the default)',
            'Scores update daily from FIRST.org as new exploitation evidence emerges',
        ],
        scenario: {
            label: 'Real-world scenario',
            text: 'CVE-2023-44487, the HTTP/2 Rapid Reset attack, had EPSS 0.97. A CVSS-only threshold of 9.0 would have let it through at CVSS 7.5. EPSS caught it on the first day of public disclosure.',
        },
        request: 'go get golang.org/x/net@v0.14.0',
        terminal: {
            title: 'EPSS block, golang.org/x/net HTTP/2 Rapid Reset',
            lines: terminal([
                '# Dashboard, or via the CLI:',
                '$ vulnesis config set package-firewall --epss-threshold 0.05',
                '# CVE-2023-44487 (HTTP/2 Rapid Reset) EPSS: 0.97',
                '',
                '$ NETRC=.netrc go get golang.org/x/net@v0.14.0',
                '!go: golang.org/x/net@v0.14.0: verifying module: 403 Forbidden',
                '',
                '# Response:',
                '{',
                '  "error":  "blocked by policy",',
                '!  "reason": "EPSS score 0.97 meets or exceeds threshold 0.05",',
                '  "details": {',
                '    "cvss":    7.5,',
                '    "epss":    0.97,',
                '    "module":  "golang.org/x/net",',
                '    "version": "v0.14.0"',
                '  }',
                '}',
                '',
                '# Fix: upgrade to the patched version',
                '$ NETRC=.netrc go get golang.org/x/net@v0.17.0',
                '+go: upgraded golang.org/x/net v0.14.0 => v0.17.0',
            ]),
        },
        diagram: 'scores',
        diagramTitle: 'Two real requests, two different thresholds',
    },
    {
        id: 'cess',
        name: 'Coalition ESS',
        policyKey: 'cessThreshold',
        group: 'severity',
        statusCode: '426',
        stopReason: 'ESS over threshold',
        label: 'Coalition ESS',
        headline: 'Block by exploit availability probability',
        lead: 'Coalition ESS reports Exploit Availability Probability: the likelihood that working exploit code will be published for attackers to reuse. It is not another severity score. It answers whether exploit code is likely to be easy to find and put to use.',
        bullets: [
            'cessThreshold 0.7 blocks when exploit availability is likely, and 0 turns it off (the default)',
            'Useful when public exploit code changes patch urgency more than severity alone',
            'Combines with CVSS and EPSS: any enabled threshold can trigger a block',
        ],
        request: 'a version whose CVE is likely to get public exploit code',
        info: {
            title: 'Three scores, three questions',
            text: 'Enable any combination. A dependency is blocked if it meets the threshold on any enabled signal.',
            rows: [
                { term: 'CVSS', meaning: 'How severe is the vulnerability?' },
                { term: 'EPSS', meaning: 'How likely is exploitation this month?' },
                { term: 'ESS', meaning: 'Will exploit code likely become public?' },
            ],
        },
        diagram: 'scores',
        diagramTitle: 'ESS asks a third question of the same CVEs',
    },
    {
        id: 'kev',
        name: 'KEV',
        policyKey: 'blockKev',
        group: 'exploitation',
        statusCode: '426',
        stopReason: 'listed in KEV',
        label: 'KEV',
        headline: 'Block known exploited vulnerabilities',
        lead: 'A KEV listing is not a prediction, it is confirmation that attackers are using the vulnerability now. US federal agencies must patch within 2–3 weeks of a CISA listing. blockKev: true applies the same standard to your dependency pipeline.',
        bullets: [
            'Checks all four catalogues: CISA KEV, EU KEV, Vulnesis KEV and VulnCheck KEV',
            'No lag between a catalogue update and enforcement at the proxy',
            'Useful for FedRAMP, CMMC and SOC 2 pipelines',
        ],
        request: 'go get golang.org/x/net@v0.14.0',
        terminal: {
            title: 'KEV block, known exploited vulnerability',
            lines: terminal([
                '# Dashboard, or via the CLI:',
                '$ vulnesis config set package-firewall --block-kev true',
                '# CVE-2023-44487 (HTTP/2 Rapid Reset) is on CISA KEV',
                '',
                '$ NETRC=.netrc go get golang.org/x/net@v0.14.0',
                '!go: golang.org/x/net@v0.14.0: verifying module: 403 Forbidden',
                '',
                '# Response:',
                '{',
                '  "error":  "blocked by policy",',
                '!  "reason": "Package has a CVE listed on CISA KEV, EU KEV, Vulnesis KEV, or VulnCheck KEV",',
                '  "details": {',
                '    "module":  "golang.org/x/net",',
                '    "version": "v0.14.0",',
                '    "kev":     "CVE-2023-44487"',
                '  }',
                '}',
                '',
                '# Patch: v0.17.0 is safe',
                '$ NETRC=.netrc go get golang.org/x/net@v0.17.0',
                '+go: upgraded golang.org/x/net v0.14.0 => v0.17.0',
            ]),
        },
        diagram: 'kev',
        diagramTitle: 'Four catalogues, one check',
    },
    {
        id: 'weaponized',
        name: 'Weaponized',
        policyKey: 'blockWeaponized',
        group: 'exploitation',
        statusCode: '426',
        stopReason: 'weaponized exploit',
        label: 'Weaponized',
        headline: 'Block weaponized exploits',
        lead: 'A weaponized exploit is mature, reliable attack code that needs no expertise to use. Honeypot intelligence tracks when proof-of-concept code graduates into an operational weapon. These are the CVEs behind ransomware campaigns and mass exploitation waves.',
        bullets: [
            'Triggers when exploit code is confirmed reliable and used by adversaries',
            'Honeypot sighting data, the same intelligence major threat platforms use',
            'A stronger signal than blocking on a proof of concept: weaponized means in use',
        ],
        scenario: {
            label: 'Real-world scenario',
            text: 'A critical CVE in a Go HTTP library gets a published PoC, then shows up in ransomware toolkits a week later. blockWeaponized fires at that transition, before your next go mod tidy pulls in the vulnerable transitive dependency.',
        },
        request: 'a version whose CVE is in attack toolkits',
        info: {
            title: 'Each exploit flag acts at its own step',
            text: 'The staircase below shows all four steps of exploit maturity and the setting that acts at each.',
            rows: [
                { term: 'Weaponized', meaning: 'In attack toolkits and ransomware campaigns' },
                { term: 'Active', meaning: 'Confirmed in real attacks, CrowdSec sightings' },
                { term: 'PoC', meaning: 'Proof of concept published' },
            ],
        },
        diagram: 'ladder',
        diagramTitle: 'Exploit maturity',
    },
    {
        id: 'active',
        name: 'Active',
        policyKey: 'blockActive',
        group: 'exploitation',
        statusCode: '426',
        stopReason: 'active exploitation',
        label: 'Active',
        headline: 'Block actively exploited vulnerabilities',
        lead: 'blockActive: true blocks dependencies with confirmed active exploitation in the wild. CrowdSec tracks real attack traffic across sensors worldwide, and when a dependency\'s CVE shows up in that traffic the proxy blocks it.',
        bullets: [
            'Distinct from KEV: sightings can arrive before a government catalogue is updated',
            'Covers supply-chain attack patterns aimed at Go module infrastructure',
            'Updates continuously: a block can clear when exploitation subsides',
        ],
        request: 'go get github.com/hashicorp/go-getter@v1.7.3',
        terminal: {
            title: 'Active exploitation block, CrowdSec sighting',
            lines: terminal([
                '# Dashboard, or via the CLI:',
                '$ vulnesis config set package-firewall --block-active-exploits true',
                '# CVE in go-getter confirmed in active attack campaigns',
                '',
                '$ NETRC=.netrc go get github.com/hashicorp/go-getter@v1.7.3',
                '!go: github.com/hashicorp/go-getter@v1.7.3: verifying module: 403 Forbidden',
                '',
                '# Response:',
                '{',
                '  "error":  "blocked by policy",',
                '!  "reason": "Active exploitation detected for a CVE in this version",',
                '  "details": {',
                '    "module":  "github.com/hashicorp/go-getter",',
                '    "version": "v1.7.3"',
                '  }',
                '}',
                '',
                '# Patch: v1.7.4 closes CVE-2024-6257',
                '$ NETRC=.netrc go get github.com/hashicorp/go-getter@v1.7.4',
                '+go: upgraded github.com/hashicorp/go-getter v1.7.3 => v1.7.4',
            ]),
        },
        diagram: 'ladder',
        diagramTitle: 'Exploit maturity',
    },
    {
        id: 'poc',
        name: 'PoC',
        policyKey: 'blockPoc',
        group: 'exploitation',
        statusCode: '426',
        stopReason: 'exploit code exists',
        label: 'PoC',
        headline: 'Block when exploit code exists',
        lead: 'A published proof of concept lowers the barrier to exploitation: attackers without deep expertise can follow the recipe. blockPoc: true closes that window for your dependency pipeline, before exploitation is confirmed in the wild.',
        bullets: [
            'Triggers when any public PoC or working exploit code exists for a CVE in the version',
            'Suited to high-security environments where theoretical risk is unacceptable',
            'Narrow it with cvssThreshold: PoC plus CVSS of at least 7.0',
        ],
        request: 'a version whose CVE has a public proof of concept',
        info: {
            title: 'Hours, not days',
            text: 'From PoC publication to mass exploitation, for three supply-chain CVEs:',
            rows: [
                { term: '< 12 h', meaning: 'Log4Shell' },
                { term: '< 24 h', meaning: 'Spring4Shell' },
                { term: '< 48 h', meaning: 'CVE-2023-44487, to a 398M req/s DDoS' },
            ],
        },
        diagram: 'ladder',
        diagramTitle: 'Exploit maturity',
    },
    {
        id: 'eol',
        name: 'End of life',
        policyKey: 'blockEol',
        group: 'age',
        statusCode: '422',
        stopReason: 'end of life',
        label: 'EOL',
        headline: 'Block end-of-life dependencies',
        lead: 'End-of-life packages accumulate unpatched CVEs. Their maintainers have stopped shipping security fixes, so any new vulnerability becomes a permanent exposure. blockEol: true stops teams adopting one before it becomes a liability.',
        bullets: [
            'Blocks the download if the package or version is marked EOL in the VDB',
            'Prevents inheriting a dependency known never to receive patches',
            'Useful for Go toolchain pinning and major ecosystem transitions',
        ],
        scenario: {
            label: 'Real-world scenario',
            text: 'A team pulls in a legacy API client that depends on an EOL cryptography library. No CVEs are listed yet, but the maintainer stopped responding two years ago. blockEol forces the conversation before the dependency is committed.',
        },
        request: 'a legacy client that depends on an EOL cryptography library',
        info: {
            title: 'EOL means no more patches',
            text: 'Once a package reaches end of life, every future CVE in it is:',
            rows: [
                { term: 'Unpatched', meaning: 'forever' },
                { term: 'Accumulating', meaning: 'over time' },
                { term: 'A risk', meaning: 'for compliance in regulated environments' },
            ],
        },
        diagram: 'eol',
        diagramTitle: 'Before and after end of life',
    },
    {
        id: 'cooldown',
        name: 'Cooldown',
        policyKey: 'cooldownDays',
        group: 'age',
        statusCode: '425',
        stopReason: 'inside the cooldown',
        label: 'Cooldown',
        headline: 'Delay newly published versions, carefully',
        lead: 'Fast-follow attacks publish a malicious version seconds after a legitimate one, timed to catch automated upgrade scripts. cooldownDays creates a time buffer, but it is a freshness guard, not proof of safety: it also delays urgent fixes.',
        bullets: [
            'cooldownDays 7 when your team can tolerate slower uptake',
            'cooldownDays 30 is conservative, but can hold back a fix for an exploited CVE',
            'Applies to patches, minors, majors and pre-releases alike',
        ],
        scenario: {
            label: 'Better default: safe harbour versions',
            text: 'Safe harbour, a VDB Pro feature, recommends a version with no known vulnerabilities that may not be the latest. Often it is a stable backport with a long usage history, which is safer than trusting the newest release.',
        },
        request: 'go get golang.org/x/net@v0.55.0',
        terminal: {
            title: 'Cooldown tradeoff, freshness guard',
            lines: terminal([
                '# Dashboard, or via the CLI:',
                '$ vulnesis config set package-firewall --cooldown-days 30',
                '# golang.org/x/net@v0.55.0 published 2026-05-22, 14 days ago',
                '',
                '$ NETRC=.netrc go get golang.org/x/net@v0.55.0',
                '!go: golang.org/x/net@v0.55.0: verifying module: 403 Forbidden',
                '',
                '# Response:',
                '{',
                '  "error":  "blocked by policy",',
                '!  "reason": "Package published 2026-05-22T01:45:50Z is within 30 days cooldown period",',
                '  "details": {',
                '    "cooldownDays": 30,',
                '    "publishedAt":  "2026-05-22T01:45:50Z"',
                '  }',
                '}',
                '',
                '# Pro: ask the VDB for a safe harbour version instead',
                '$ vulnesis vdb safe-harbour golang.org/x/net',
                '+recommendation: v0.17.0',
            ]),
        },
        diagram: 'cooldown',
        diagramTitle: 'A 30 day window, three versions',
    },
    {
        id: 'version-lag',
        name: 'Version lag',
        policyKey: 'versionLag',
        group: 'age',
        statusCode: '403',
        stopReason: 'too few newer versions',
        label: 'Version lag',
        headline: 'Avoid being first on a release',
        lead: 'versionLag: N blocks a version until at least N newer versions exist. It counts releases instead of days, and like cooldown it only guesses that later releases bring more scrutiny. It does not prove the older version is safe.',
        bullets: [
            'versionLag 1 blocks only the newest release; 3 needs three later releases',
            'Checked before metadata is fetched: the proxy counts the available versions',
            'Pair it with vulnerability, malware, KEV and safe harbour signals',
        ],
        scenario: {
            label: 'Realistic tradeoff',
            text: 'An attacker publishes v2.1.0 of a compromised library right after v2.0.9. versionLag 1 blocks the newest release, but a follow-up could be malicious too. Safe harbour looks for a known-safe version line instead of treating release count as safety.',
        },
        request: 'go get github.com/some/lib@v1.8.0',
        terminal: {
            title: 'Version lag block, latest release quarantine',
            lines: terminal([
                '# Dashboard, or via the CLI:',
                '$ vulnesis config set package-firewall --version-lag 2',
                '# Available: v1.8.0 (latest), v1.7.9, v1.7.8, ...',
                '',
                '$ NETRC=.netrc go get github.com/some/lib@v1.8.0',
                '!go: github.com/some/lib@v1.8.0: verifying module: 403 Forbidden',
                '',
                '# Response:',
                '{',
                '  "error":  "blocked by policy",',
                '!  "reason": "Version has 0 newer versions, requires at least 2",',
                '  "details": {',
                '    "versionLag":    2,',
                '    "newerVersions": 0',
                '  }',
                '}',
                '',
                '$ NETRC=.netrc go get github.com/some/lib@v1.7.8',
                '+go: added github.com/some/lib v1.7.8',
            ]),
        },
        diagram: 'lag',
        diagramTitle: 'Counting newer releases',
    },
]

/** The request the rail sends through when no control is picked. */
export const CLEAN_REQUEST = 'go get rsc.io/quote@v1.5.2'

export type GateState = 'idle' | 'pass' | 'stop'

/**
 * State of each gate on the rail for a request stopped at `stopIndex`. Gates
 * before it passed, the stop gate refused it, later gates were never reached.
 * `null` is the clean request, which passes every gate.
 */
export const gateStates = (stopIndex: number | null): GateState[] =>
    FIREWALL_CONTROLS.map((_c: FirewallControl, i: number): GateState => {
        if (stopIndex === null) return 'pass'
        if (i < stopIndex) return 'pass'
        if (i === stopIndex) return 'stop'

        return 'idle'
    })

// ── Enforcement modes ───────────────────────────────────────────────────────

export type FirewallMode = 'warn' | 'enforce' | 'allowlist'

export type ModeOutcomeTone = 'ok' | 'advisory' | 'blocked'

export interface ModeOutcome {
    tone: ModeOutcomeTone
    status: string
    reason: string
}

export interface ModeRequest {
    id: string
    path: string
    situation: string
    deniedByTeam: boolean
    allowedByTeam: boolean
    policyBlock: string | null
}

export const FIREWALL_MODES: { id: FirewallMode; label: string; note: string }[] = [
    { id: 'warn', label: 'Warn', note: 'Every block becomes a logged advisory that still names the reason and the status it would have returned. Builds keep running while you count what would have stopped. A deny entry still blocks.' },
    { id: 'enforce', label: 'Enforce', note: 'The policy applies. This is the default. The allow entry keeps internal-tool installable, while the deny entry and the CVSS threshold stop the other two.' },
    { id: 'allowlist', label: 'Allow-list only', note: 'Inverts the default: a package with no allow entry is not installable. An empty allow-list falls back to normal enforcement, so a half-finished rollout cannot halt every build.' },
]

// The four requests are the ones the page's own terminals show.
export const MODE_REQUESTS: ModeRequest[] = [
    { id: 'left-pad', path: 'npm/left-pad', situation: 'on your deny-list', deniedByTeam: true, allowedByTeam: false, policyBlock: null },
    { id: 'internal-tool', path: 'npm/internal-tool', situation: 'CVSS block, allow entry added', deniedByTeam: false, allowedByTeam: true, policyBlock: '426' },
    { id: 'vulnerable-pkg', path: 'npm/vulnerable-pkg', situation: 'over your CVSS threshold', deniedByTeam: false, allowedByTeam: false, policyBlock: '426' },
    { id: 'anything-new', path: 'npm/anything-new', situation: 'clean, not on the allow-list', deniedByTeam: false, allowedByTeam: false, policyBlock: null },
]

/**
 * What a request gets in a mode, following the rules the page states: a deny
 * entry blocks in every mode; an allow entry waives policy blocks; warn serves
 * and logs what would have been blocked; allow-list only refuses anything
 * without an allow entry.
 */
export const modeOutcome = (request: ModeRequest, mode: FirewallMode): ModeOutcome => {
    if (request.deniedByTeam) return { tone: 'blocked', status: 'HTTP/2 403', reason: 'denylisted' }
    if (request.allowedByTeam) {
        return { tone: 'ok', status: 'HTTP/2 200', reason: mode === 'allowlist' ? 'on the allow-list' : 'allow entry waives the policy block' }
    }
    if (mode === 'allowlist') return { tone: 'blocked', status: 'HTTP/2 403', reason: 'not_allowlisted' }
    if (request.policyBlock === null) return { tone: 'ok', status: 'HTTP/2 200', reason: 'served' }
    if (mode === 'warn') return { tone: 'advisory', status: 'HTTP/2 200 · advisory', reason: `logged: would have been ${request.policyBlock}` }

    return { tone: 'blocked', status: request.policyBlock, reason: 'vulnerable' }
}
