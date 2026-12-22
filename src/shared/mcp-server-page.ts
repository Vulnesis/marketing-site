// What the /features/mcp-server page draws: the six questions an agent asks,
// the data each one composes, the client config each client expects, and the
// three response sizes. Kept out of the page so the figures and the per-client
// traps are tested in one place (.repo/mcp-server-marketing.md).
import { MCP_SURFACE } from './agent-surface'
import { mcpClientDocsUrl } from './docs-links'

/** One data source a tool call can read. Index into `MCP_SOURCES_BY_QUESTION`. */
export interface McpQuestion {
    id: string
    label: string

    /** The question split over two lines for the router diagram. */
    lines: [string, string]

    /** The tool the server answers with, by its registered name. */
    tool: string

    /** Seven slots in the router, top to bottom. */
    sources: [string, string, string, string, string, string, string]

    /** Indexes into `sources` that this question actually reads. */
    reads: number[]
    what: string
    why: string
}

// Tool names are the ones registered in Vulnesis/mcp-server src/tools/*.ts.
export const MCP_QUESTIONS: McpQuestion[] = [
    {
        id: 'real',
        label: 'Is this vulnerability real?',
        lines: ['Is this vulnerability', 'real?'],
        tool: 'vulnetix_vuln',
        sources: ['CISA KEV and due date', 'EPSS probability', 'SSVC decision', 'Dated in-the-wild sightings', 'Exploitation maturity', 'Exploit archives', 'OpenSSF Scorecard'],
        reads: [0, 1, 2, 3, 4],
        what: 'CISA KEV membership with the binding due date, EPSS probability, SSVC decision, exploitation maturity and dated in-the-wild sightings.',
        why: 'Four independent signals instead of one severity label, so "low risk" has to survive a deadline and a sighting.',
    },
    {
        id: 'exploited',
        label: 'Is it being exploited?',
        lines: ['Is it being', 'exploited?'],
        tool: 'vulnetix_exploits',
        sources: ['ExploitDB', 'Metasploit', 'Nuclei', 'VulnCheck XDB', 'CrowdSec', 'GitHub', 'HackerOne and 13 more'],
        reads: [0, 1, 2, 3, 4, 5, 6],
        what: 'Per-source exploit counts across ExploitDB, Metasploit, Nuclei, VulnCheck XDB, CrowdSec, GitHub, HackerOne and 13 more, with first and last observation dates.',
        why: 'The dates separate history from right now: an exploit from 2021 and a sighting from yesterday are different answers.',
    },
    {
        id: 'dependency',
        label: 'Should I add this dependency?',
        lines: ['Should I add this', 'dependency?'],
        tool: 'vulnetix_package_search',
        sources: ['Vulnerability count, max severity', 'Exploitation signals', 'End-of-life status', 'OpenSSF Scorecard', 'A recommended safe version', 'Typosquat candidates', 'Malware records'],
        reads: [0, 1, 2, 3, 4],
        what: 'Vulnerability count, max severity, exploitation signals, end-of-life status, OpenSSF Scorecard and a recommended safe version, across npm, PyPI, Go, crates.io, RubyGems, Maven, Packagist and NuGet.',
        why: 'The agent can turn a package down before it reaches the manifest, instead of you finding it in review.',
    },
    {
        id: 'change',
        label: 'What exactly do I change?',
        lines: ['What exactly do I', 'change?'],
        tool: 'vulnetix_remediation',
        sources: ['Ranked remediation actions', 'Distribution patches', 'Registry fixes', 'Workarounds', 'SSVC decision and KEV deadline', 'Detection rules', 'Indicators'],
        reads: [0, 1, 2, 3, 4],
        what: 'Ranked remediation actions with concrete steps, distribution patches, registry fixes and workarounds. vulnetix_fix_plan adds the manifest edit, install command, verification command and rollback.',
        why: 'The answer is an edit the agent can make and a command that proves it landed.',
    },
    {
        id: 'detect',
        label: 'Can I detect it before I can patch it?',
        lines: ['Can I detect it before', 'I can patch it?'],
        tool: 'vulnetix_detection_rules',
        sources: ['Snort signatures', 'Suricata signatures', 'YARA rules', 'Nuclei templates', 'Remediation actions', 'Exploit archives', 'OpenSSF Scorecard'],
        reads: [0, 1, 2, 3],
        what: 'Deployable Snort and Suricata signatures, YARA rules and Nuclei templates, returned whole.',
        why: 'Returned in full, because you cannot deploy a summary of a rule.',
    },
    {
        id: 'who',
        label: 'Who is behind it?',
        lines: ['Who is behind', 'it?'],
        tool: 'vulnetix_iocs',
        sources: ['Indicators of compromise', 'Threat-actor attribution', 'MITRE ATT&CK chains', 'Weaponisation timeline', 'Exploit archives', 'Remediation actions', 'OpenSSF Scorecard'],
        reads: [0, 1, 2, 3],
        what: 'Indicators of compromise, threat-actor attribution, MITRE ATT&CK technique chains, and the timeline showing how fast this class of issue historically gets weaponised.',
        why: 'Joined to the same advisory the agent asked about, which a SOC otherwise does by hand across two tools.',
    },
]

/** The sources a question reads, in router order. */
export const sourcesRead = (q: McpQuestion): string[] => q.reads.map(i => q.sources[i])

/** One sentence that says what the router diagram shows, for its aria-label. */
export const routerDescription = (q: McpQuestion): string =>
    `Your agent asks: ${q.label} One call to ${q.tool} composes ${sourcesRead(q).join(', ')}.`

// ─── Response shaping ───────────────────────────────────────────────────────

export interface ResponseSize {
    id: 'raw' | 'full' | 'default'
    label: string
    bytes: number
    note: string
}

// Measured on the Log4Shell record (CVE-2021-44228).
export const RESPONSE_SIZES: ResponseSize[] = [
    { id: 'raw', label: 'Raw record', bytes: 2_606_571, note: 'Roughly 650,000 tokens. No context window holds it.' },
    { id: 'full', label: 'Full detail', bytes: 207_604, note: 'Every field a decision rests on, without the enumeration.' },
    { id: 'default', label: 'Default view', bytes: 10_613, note: 'What the agent gets unless it asks for more. Each result reports its own ratio.' },
]

const RAW_BYTES = 2_606_571

/** Share of the raw record, as a percentage with two decimals. */
export const shareOfRaw = (bytes: number): number => Math.round((bytes / RAW_BYTES) * 10_000) / 100

/**
 * Width of a block drawn to scale by area. A block of full width and fixed
 * height is the raw record, so width is proportional to bytes, with a floor
 * so the default view stays visible.
 */
export const scaledWidth = (bytes: number, fullWidth: number, minWidth = 3): number =>
    Math.max(minWidth, Math.round((bytes / RAW_BYTES) * fullWidth))

/** Bytes with thousands separators and a B suffix, as the page prints them. */
export const formatBytes = (bytes: number): string => `${bytes.toLocaleString('en-US')} B`

// ─── Clients ────────────────────────────────────────────────────────────────

export interface McpClient {
    name: string

    /** Setup page slug under docs.vulnes.is/mcp-server/clients/. Cline and Roo Code share one. */
    slug: string

    /** Slug for ProviderMark when the client belongs to a model provider. */
    markSlug: string | null

    /** Claude Code adds the server with a command instead of a file. */
    cli: boolean

    /** Outer key holding the servers. */
    root: 'mcpServers' | 'servers'

    /** Field holding the URL. */
    urlField: 'url' | 'serverUrl' | 'uri'
    note: string
}

const COMMON_NOTE = 'The common shape: a server name, type http, the url and one Authorization header.'

export const MCP_CLIENTS: McpClient[] = [
    { name: 'Claude Code', slug: 'claude-code', markSlug: 'anthropic', cli: true, root: 'mcpServers', urlField: 'url', note: 'One command adds the server, with the header passed on the command line.' },
    { name: 'Claude Desktop', slug: 'claude-desktop', markSlug: 'anthropic', cli: false, root: 'mcpServers', urlField: 'url', note: COMMON_NOTE },
    { name: 'Cursor', slug: 'cursor', markSlug: null, cli: false, root: 'mcpServers', urlField: 'url', note: COMMON_NOTE },
    { name: 'VS Code / Copilot', slug: 'vs-code', markSlug: 'github-copilot', cli: false, root: 'servers', urlField: 'url', note: 'VS Code wants servers, not mcpServers. A config copied from another client parses fine and never connects.' },
    { name: 'Windsurf', slug: 'windsurf', markSlug: null, cli: false, root: 'mcpServers', urlField: 'serverUrl', note: 'Windsurf wants serverUrl where everyone else wants url.' },
    { name: 'Zed', slug: 'zed', markSlug: null, cli: false, root: 'mcpServers', urlField: 'url', note: COMMON_NOTE },
    { name: 'Cline', slug: 'cline', markSlug: null, cli: false, root: 'mcpServers', urlField: 'url', note: COMMON_NOTE },
    { name: 'Roo Code', slug: 'cline', markSlug: null, cli: false, root: 'mcpServers', urlField: 'url', note: 'Roo Code is a Cline fork and takes the same config.' },
    { name: 'Goose', slug: 'goose', markSlug: null, cli: false, root: 'mcpServers', urlField: 'uri', note: 'Goose wants uri, one letter away from url.' },
    { name: 'Continue', slug: 'continue', markSlug: null, cli: false, root: 'mcpServers', urlField: 'url', note: COMMON_NOTE },
    { name: 'JetBrains AI', slug: 'jetbrains', markSlug: null, cli: false, root: 'mcpServers', urlField: 'url', note: COMMON_NOTE },
    { name: 'Codex CLI', slug: 'codex-cli', markSlug: 'openai', cli: false, root: 'mcpServers', urlField: 'url', note: COMMON_NOTE },
]

/** True when a client spells something differently from the common shape. */
export const hasQuirk = (c: McpClient): boolean => c.cli || c.root !== 'mcpServers' || c.urlField !== 'url'

/** The short label under a client button: what to watch for. */
export const quirkLabel = (c: McpClient): string => {
    if (c.cli) return 'one command'
    if (c.root !== 'mcpServers') return c.root
    if (c.urlField !== 'url') return c.urlField

    return 'url'
}

export const CLAUDE_CODE_COMMAND = `claude mcp add --transport http vulnetix \\\n    ${MCP_SURFACE.endpoint} \\\n    --header "Authorization: ApiKey $ORG:$KEY"`

/** The config a client expects, exactly as it should be pasted. */
export const clientConfig = (c: McpClient): string => {
    if (c.cli) return `$ ${CLAUDE_CODE_COMMAND}`

    return JSON.stringify({
        [c.root]: {
            vulnetix: {
                type: 'http',
                [c.urlField]: MCP_SURFACE.endpoint,
                headers: { Authorization: 'ApiKey <orgId>:<hex>' },
            },
        },
    }, null, 2)
}

export const clientDocsUrl = (c: McpClient): string => mcpClientDocsUrl(c.slug)
