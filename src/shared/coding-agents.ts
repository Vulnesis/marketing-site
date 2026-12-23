import { PIX_SURFACE } from './agent-surface'
import { VDB_SOURCES } from './marketing-counts'
// Manifest of AI coding-agent integration pages (/agents/<slug>). Drives the
// Vue pages, the SSR blocks in src/ssr/pages.ts and the sitemap entries in
// src/worker.ts - mirror of the STIX pattern in
// src/components/stix-integrations/stix-tools.ts.
//
// Why a page each, rather than one page claiming "41+ agents": that claim is
// true of no individual reader. A Codex user needs to know their skills live in
// ~/.agents/skills and their hooks in ~/.codex/hooks.json; a Claude Code user
// needs neither of those paths; a Copilot user needs neither and has no hook
// surface at all. The previous single install page told every Codex user to use
// ~/.codex/skills, which Codex does not read.
//
// The support columns below mirror `vulnesis agent hosts`, which is what the
// installer itself acts on, so a page cannot claim a capability the installer
// does not implement.

/** One line of a recorded terminal replay. */
export interface ReplayLine {
    /**
     * Token class from the shared sf-terminal palette in
     * src/styles/_scanner-feature.scss: prompt, cmd, flag, dim, ok, warn, crit,
     * high, file, num. `text` is the default.
     */
    kind?: 'prompt' | 'cmd' | 'flag' | 'dim' | 'ok' | 'warn' | 'crit' | 'high' | 'file' | 'num' | 'text'
    text: string
    /**
     * Milliseconds to hold before this line appears. Real runs are mostly
     * waiting, so recorded gaps are capped when the demo is generated; the text
     * is exactly what the agent emitted, the pacing is not.
     */
    delay?: number
}

export interface AgentReplay {
    /** What the developer asked the agent to do. */
    scenario: string
    /** One sentence on what the recording demonstrates. */
    caption: string
    lines: ReplayLine[]
}

export type AgentSurface = 'skills' | 'hooks' | 'mcp'

export interface CodingAgentMeta {
    name: string
    slug: string
    /** Key into src/shared/brand-marks.generated.ts, when a mark exists. */
    brandMarkId?: string
    /** Path under /icons/tools, when a raster icon exists. */
    icon?: string

    tagline: string
    description: string
    keywords: string

    /** What this CLI can wire, from `vulnesis agent hosts`. */
    surfaces: AgentSurface[]

    /** User-scope Agent Skills directory this host actually reads. */
    skillsDir: string
    /** Repository-scope equivalent. */
    projectSkillsDir: string
    /** Where lifecycle hooks are configured, when the host has a verified contract. */
    hookConfig?: string
    /** How the host spells its hook configuration. */
    hookDialect?: string

    /** The one command that wires this agent up. */
    installCommand: string
    /** How to point this host at the MCP server, in its own configuration language. */
    mcpConfigTitle: string
    mcpConfigLanguage: string
    mcpConfigSnippet: string

    /**
     * The canonical client name this host is recorded under in gateway traffic,
     * from ai-firewall/internal/client/client.go.
     *
     * It is how the console answers "is this agent actually wired up here"
     * without asking anyone to tick a box: the gateway reads the client's own
     * User-Agent, so a row exists because that agent made a request.
     *
     * Absent for the hosts the gateway cannot yet name. Most of them reach a
     * provider through the vendor's SDK and are recorded as anthropic-sdk or
     * openai-sdk, which is true of a dozen other things too, so attributing one
     * of those rows to this host would be a guess. Absent means "not
     * observable", which the drawer says in those words rather than showing an
     * agent as unconfigured on evidence that could never arrive.
     */
    firewallClient?: string

    /** Anything true of this host and no other. */
    notes?: string[]

    replay?: AgentReplay
}

const MCP_URL = 'https://mcp.vulnes.is/mcp'

// ── Recorded replays ────────────────────────────────────────────────────────
//
// Captured from real non-interactive runs against vulnetix-fixture-app, a
// deliberately vulnerable tree whose .vulnetix/expected.json pins the CVEs.
// The agent responses are verbatim.

const blockReplayClaude: AgentReplay = {
    scenario: 'Install lodash at a version with known critical advisories',
    caption:
        'The guard refuses the tool call and gives the agent a reason it can act on. Claude Code stops and explains, in its own words, what it was told.',
    lines: [
        { kind: 'dim', text: '# wire every agent on this machine, once', delay: 0 },
        { kind: 'prompt', text: '$' },
        { kind: 'cmd', text: ' vulnesis agent install', delay: 60 },
        { kind: 'ok', text: 'Claude Code', delay: 400 },
        { kind: 'text', text: '  hooks    configured ~/.claude/settings.json', delay: 90 },
        { kind: 'text', text: '  skills   ~/.claude/skills' },
        { kind: 'text', text: '  mcp      https://mcp.vulnes.is/mcp' },
        { kind: 'dim', text: '' },
        { kind: 'dim', text: '# then ask the agent to add a dependency', delay: 500 },
        { kind: 'prompt', text: '>' },
        { kind: 'cmd', text: ' install lodash 4.17.20', delay: 60 },
        { kind: 'dim', text: '→ npm i lodash@4.17.20', delay: 700 },
        { kind: 'crit', text: 'lodash@4.17.20 · npm', delay: 900 },
        { kind: 'text', text: '12 vulnerabilities · 6 critical, 6 high', delay: 120 },
        { kind: 'crit', text: '- CVE-2021-23337  critical · CVSS 9.3 · EPSS 21.3%', delay: 90 },
        { kind: 'crit', text: '- CVE-2025-13465  critical · CVSS 9.8 · EPSS 1.6%', delay: 70 },
        { kind: 'crit', text: '- CVE-2026-4800   critical · CVSS 9.8 · EPSS 2.8%', delay: 70 },
        { kind: 'dim', text: '- …and 9 more', delay: 70 },
        { kind: 'warn', text: 'Exploits: 324 known', delay: 150 },
        { kind: 'ok', text: 'Quick fix: bump to 4.17.23', delay: 150 },
        { kind: 'dim', text: '' },
        { kind: 'high', text: 'STOPPED. Vulnesis gate block install: lodash@4.17.20', delay: 700 },
        { kind: 'high', text: 'got 12 vuln (6 critical), 324 known exploit.', delay: 60 },
    ],
}

const blockReplayCodex: AgentReplay = {
    scenario: 'Install lodash at a version with known critical advisories',
    caption:
        'The same binary, the same two response shapes. Codex reports the block in its own words, having never been told about Vulnesis in the prompt.',
    lines: [
        { kind: 'prompt', text: '$' },
        { kind: 'cmd', text: ' codex exec "install lodash 4.17.20"', delay: 60 },
        { kind: 'dim', text: 'exec  npm install lodash@4.17.20', delay: 800 },
        { kind: 'warn', text: 'hook: PreToolUse Blocked', delay: 900 },
        { kind: 'dim', text: '' },
        { kind: 'crit', text: 'lodash@4.17.20 · npm', delay: 200 },
        { kind: 'text', text: '12 vulnerabilities · 6 critical, 6 high', delay: 100 },
        { kind: 'ok', text: 'Quick fix: bump to 4.17.23', delay: 120 },
        { kind: 'dim', text: '' },
        { kind: 'high', text: 'STOPPED: the dependency security gate blocked', delay: 700 },
        { kind: 'high', text: 'installing lodash@4.17.20 because it has critical', delay: 50 },
        { kind: 'high', text: 'known vulnerabilities.', delay: 50 },
    ],
}

const silenceReplay: AgentReplay = {
    scenario: 'The ordinary case: nothing is wrong',
    caption:
        'Across 33 everyday commands the guard produced no output at all. Silence when the policy is satisfied is what makes a guard liveable; one that comments on every install gets switched off.',
    lines: [
        { kind: 'prompt', text: '$' },
        { kind: 'cmd', text: ' npm install', delay: 60 },
        { kind: 'dim', text: '(no output: a lockfile install adds nothing new)', delay: 500 },
        { kind: 'prompt', text: '$' },
        { kind: 'cmd', text: ' npm i left-pad', delay: 500 },
        { kind: 'dim', text: '(no output: clean package, nothing to say)', delay: 700 },
        { kind: 'prompt', text: '$' },
        { kind: 'cmd', text: ' git commit -m "add http client"', delay: 500 },
        { kind: 'dim', text: '(no output)', delay: 500 },
        { kind: 'dim', text: '' },
        { kind: 'ok', text: '19 ms per tool call. 0 of 33 everyday commands', delay: 600 },
        { kind: 'ok', text: 'produced a single line.', delay: 60 },
    ],
}

const mcpReplay: AgentReplay = {
    scenario: 'Ask something training data cannot answer',
    caption:
        'No install and no local binary: one URL and one header give the agent live vulnerability intelligence it can call mid-conversation.',
    lines: [
        { kind: 'prompt', text: '>' },
        { kind: 'cmd', text: ' is CVE-2021-44228 still actively exploited?', delay: 60 },
        { kind: 'dim', text: '→ calling vulnetix_vuln', delay: 800 },
        { kind: 'crit', text: 'org.apache.logging.log4j:log4j-core@2.14.1 · maven', delay: 700 },
        { kind: 'text', text: '17 vulnerabilities · 11 critical, 4 high', delay: 120 },
        { kind: 'crit', text: '- CVE-2021-44228  critical · CVSS 10.0 · EPSS 100.0%', delay: 90 },
        { kind: 'crit', text: '- CVE-2021-45046  critical · CVSS 9.2  · EPSS 100.0%', delay: 70 },
        { kind: 'crit', text: '- CVE-2021-44832  critical · CVSS 9.3  · EPSS 97.9%', delay: 70 },
        { kind: 'warn', text: 'CISA KEV · due 2021-12-24 · known ransomware use', delay: 200 },
    ],
}

export const CODING_AGENTS: CodingAgentMeta[] = [
    {
        name: 'Claude Code',
        slug: 'claude-code',
        brandMarkId: 'claude',
        tagline: 'Hooks, skills and MCP, the full surface verified end to end.',
        description:
            `Wire Claude Code to Vulnesis: a dependency guard that answers at the moment the agent adds a package, ${PIX_SURFACE.skills} Agent Skills, and 31 MCP tools over a vulnerability database aggregating ${VDB_SOURCES} sources.`,
        keywords:
            'Claude Code security, Claude Code hooks, Claude Code MCP server, Agent Skills, dependency guard, Vulnesis, SCA for AI agents',
        surfaces: ['skills', 'hooks', 'mcp'],
        skillsDir: '~/.claude/skills',
        projectSkillsDir: '.claude/skills',
        hookConfig: '~/.claude/settings.json',
        hookDialect: 'claude-code',
        firewallClient: 'claude-code',
        installCommand: 'vulnesis agent install --agent claude-code',
        mcpConfigTitle: 'Add the MCP server',
        mcpConfigLanguage: 'bash',
        mcpConfigSnippet: `claude mcp add --transport http vulnetix ${MCP_URL} \\
  --header "Authorization: ApiKey $VULNETIX_ORG:$VULNETIX_KEY"`,
        notes: [
            'The hook contract was measured against Claude Code 2.1.260, not read from documentation: additionalContext reaches the model, systemMessage does not.',
            'The plugin also installs from the marketplace with /plugin install vulnetix@vulnetix-plugins.',
        ],
        replay: blockReplayClaude,
    },
    {
        name: 'OpenAI Codex',
        slug: 'codex',
        brandMarkId: 'openai',
        tagline: 'Skills at the interoperable path, and a hook contract verified against Codex itself.',
        description:
            'Wire OpenAI Codex to Vulnesis. Skills install to ~/.agents/skills, the path Codex actually reads, and the dependency guard answers PreToolUse in the shape Codex accepts.',
        keywords:
            'Codex CLI security, codex exec, Codex hooks, .agents/skills, Agent Skills, MCP server, Vulnesis, dependency guard',
        surfaces: ['skills', 'hooks', 'mcp'],
        skillsDir: '~/.agents/skills',
        projectSkillsDir: '.agents/skills',
        hookConfig: '~/.codex/hooks.json',
        hookDialect: 'codex',
        firewallClient: 'codex-cli',
        installCommand: 'vulnesis agent install --agent codex',
        mcpConfigTitle: 'Add the MCP server to ~/.codex/config.toml',
        mcpConfigLanguage: 'toml',
        mcpConfigSnippet: `[mcp_servers.vulnetix]
url = "${MCP_URL}"
http_headers = { Authorization = "ApiKey \${VULNETIX_ORG}:\${VULNETIX_KEY}" }`,
        notes: [
            'Codex reads ~/.agents/skills, not ~/.codex/skills. Documentation that says otherwise sends every skill to a directory Codex never opens.',
            'Codex rejects a hook response carrying permissionDecision "allow", so the guard omits the field entirely when it is only reporting. Claude Code accepts the same shape, so one encoder serves both.',
        ],
        replay: blockReplayCodex,
    },
    {
        name: 'Cursor',
        slug: 'cursor',
        brandMarkId: 'cursor',
        tagline: 'Skills at both paths it reads, plus the MCP server.',
        description:
            'Wire Cursor to Vulnesis. Skills install to the interoperable ~/.agents/skills alongside ~/.cursor/skills, and the MCP server gives the agent live vulnerability intelligence.',
        keywords: 'Cursor security, Cursor skills, Cursor MCP server, Agent Skills, Vulnesis, SCA',
        surfaces: ['skills', 'mcp'],
        skillsDir: '~/.agents/skills',
        projectSkillsDir: '.agents/skills',
        firewallClient: 'cursor',
        installCommand: 'vulnesis agent install --agent cursor',
        mcpConfigTitle: 'Add the MCP server to .cursor/mcp.json',
        mcpConfigLanguage: 'jsonc',
        mcpConfigSnippet: `{
  "mcpServers": {
    "vulnetix": {
      "type": "http",
      "url": "${MCP_URL}",
      "headers": { "Authorization": "ApiKey <orgId>:<key>" }
    }
  }
}`,
        notes: [
            'Cursor reads ~/.agents/skills and ~/.cursor/skills, and scopes a skill in a nested project directory to files inside it.',
            'Cursor documents a hook system this CLI has not yet been run against, so the installer wires skills and MCP and says so rather than claiming a hook surface it has not tested.',
        ],
        replay: mcpReplay,
    },
    {
        name: 'GitHub Copilot',
        slug: 'github-copilot',
        brandMarkId: 'githubcopilot',
        tagline: 'Agent Skills in the editor and on the cloud agent, plus MCP.',
        description:
            'Wire GitHub Copilot to Vulnesis. Skills install to ~/.copilot/skills and .github/skills, and the MCP server answers with live vulnerability data rather than training data.',
        keywords: 'GitHub Copilot security, Copilot agent skills, Copilot MCP, Vulnesis, dependency scanning',
        surfaces: ['skills', 'mcp'],
        skillsDir: '~/.copilot/skills',
        projectSkillsDir: '.github/skills',
        firewallClient: 'copilot',
        installCommand: 'vulnesis agent install --agent github-copilot',
        mcpConfigTitle: 'Add the MCP server',
        mcpConfigLanguage: 'jsonc',
        mcpConfigSnippet: `{
  "mcpServers": {
    "vulnetix": {
      "type": "http",
      "url": "${MCP_URL}",
      "headers": { "Authorization": "ApiKey <orgId>:<key>" }
    }
  }
}`,
        notes: [
            'Repository-scope skills in .github/skills reach the cloud coding agent as well as the editor.',
        ],
        replay: mcpReplay,
    },
    {
        name: 'Pi',
        slug: 'pi',
        brandMarkId: 'pi',
        tagline: 'A minimal terminal harness that reads the interoperable skills path.',
        description:
            'Wire Pi to Vulnesis. Pi reads ~/.agents/skills and .agents/skills, so the same skills serve it and every other agent that follows the Agent Skills standard.',
        keywords: 'Pi coding agent, pi-mono, Agent Skills, .agents/skills, Vulnesis, MCP server',
        surfaces: ['skills', 'mcp'],
        skillsDir: '~/.agents/skills',
        projectSkillsDir: '.agents/skills',
        installCommand: 'vulnesis agent install --agent pi',
        mcpConfigTitle: 'Point Pi at the MCP server',
        mcpConfigLanguage: 'jsonc',
        mcpConfigSnippet: `{
  "mcpServers": {
    "vulnetix": {
      "type": "http",
      "url": "${MCP_URL}",
      "headers": { "Authorization": "ApiKey <orgId>:<key>" }
    }
  }
}`,
        notes: [
            'Pi also reads ~/.pi/agent/skills; the installer writes the interoperable path so one copy serves several agents.',
        ],
        replay: silenceReplay,
    },
    {
        name: 'Gemini CLI',
        slug: 'gemini-cli',
        brandMarkId: 'googlegemini',
        tagline: 'Skills at the interoperable path it prefers, plus MCP.',
        description:
            'Wire Gemini CLI to Vulnesis. Skills install to ~/.agents/skills, which Gemini CLI reads in preference to its own directory, and the MCP server supplies live vulnerability intelligence.',
        keywords: 'Gemini CLI security, Gemini CLI skills, Gemini CLI MCP, Agent Skills, Vulnesis',
        surfaces: ['skills', 'mcp'],
        skillsDir: '~/.agents/skills',
        projectSkillsDir: '.agents/skills',
        installCommand: 'vulnesis agent install --agent gemini-cli',
        mcpConfigTitle: 'Add the MCP server',
        mcpConfigLanguage: 'jsonc',
        mcpConfigSnippet: `{
  "mcpServers": {
    "vulnetix": {
      "httpUrl": "${MCP_URL}",
      "headers": { "Authorization": "ApiKey <orgId>:<key>" }
    }
  }
}`,
        notes: [
            'Within a tier, Gemini CLI prefers ~/.agents/skills over ~/.gemini/skills, so the interoperable copy wins.',
        ],
        replay: mcpReplay,
    },
    {
        name: 'opencode',
        slug: 'opencode',
        brandMarkId: 'opencode',
        tagline: 'Open-source terminal agent, skills and MCP.',
        description:
            `Wire opencode to Vulnesis. Skills install to ~/.config/opencode/skills and the MCP server answers with live data from a database aggregating ${VDB_SOURCES} sources.`,
        keywords: 'opencode security, opencode skills, opencode MCP, Agent Skills, Vulnesis',
        surfaces: ['skills', 'mcp'],
        skillsDir: '~/.config/opencode/skills',
        projectSkillsDir: '.opencode/skills',
        installCommand: 'vulnesis agent install --agent opencode',
        mcpConfigTitle: 'Add the MCP server',
        mcpConfigLanguage: 'bash',
        mcpConfigSnippet: `opencode mcp add vulnetix \\
  --url ${MCP_URL} \\
  --header "Authorization: ApiKey $VULNETIX_ORG:$VULNETIX_KEY"`,
        notes: ['`opencode run --format json` makes the whole surface scriptable in CI.'],
        replay: silenceReplay,
    },
    {
        name: 'Windsurf',
        slug: 'windsurf',
        brandMarkId: 'windsurf',
        tagline: 'Skills in the editor, MCP for live intelligence.',
        description:
            'Wire Windsurf to Vulnesis. Skills install to ~/.codeium/windsurf/skills, and the MCP server gives Cascade live vulnerability data.',
        keywords: 'Windsurf security, Windsurf skills, Windsurf MCP, Cascade, Vulnesis',
        surfaces: ['skills', 'mcp'],
        skillsDir: '~/.codeium/windsurf/skills',
        projectSkillsDir: '.windsurf/skills',
        installCommand: 'vulnesis agent install --agent windsurf',
        mcpConfigTitle: 'Add the MCP server',
        mcpConfigLanguage: 'jsonc',
        mcpConfigSnippet: `{
  "mcpServers": {
    "vulnetix": {
      "serverUrl": "${MCP_URL}",
      "headers": { "Authorization": "ApiKey <orgId>:<key>" }
    }
  }
}`,
        replay: mcpReplay,
    },
    {
        name: 'Zed',
        slug: 'zed',
        brandMarkId: 'zedindustries',
        tagline: 'Interoperable skills, and MCP through a context server.',
        description:
            'Wire Zed to Vulnesis. Zed reads the interoperable ~/.agents/skills, and its context-server configuration points at the MCP server.',
        keywords: 'Zed editor security, Zed agent skills, Zed context server, MCP, Vulnesis',
        surfaces: ['skills', 'mcp'],
        skillsDir: '~/.agents/skills',
        projectSkillsDir: '.agents/skills',
        installCommand: 'vulnesis agent install --agent zed',
        mcpConfigTitle: 'Add the MCP server to settings.json',
        mcpConfigLanguage: 'jsonc',
        mcpConfigSnippet: `{
  "context_servers": {
    "vulnetix": {
      "source": "custom",
      "url": "${MCP_URL}",
      "headers": { "Authorization": "ApiKey <orgId>:<key>" }
    }
  }
}`,
        replay: mcpReplay,
    },
    {
        name: 'Amp',
        slug: 'amp',
        brandMarkId: 'amp',
        tagline: 'Skills at the shared agents path, plus MCP.',
        description:
            'Wire Amp to Vulnesis. Skills install to ~/.config/agents/skills and the MCP server supplies live vulnerability intelligence.',
        keywords: 'Amp coding agent security, Amp skills, Amp MCP, Agent Skills, Vulnesis',
        surfaces: ['skills', 'mcp'],
        skillsDir: '~/.config/agents/skills',
        projectSkillsDir: '.agents/skills',
        installCommand: 'vulnesis agent install --agent amp',
        mcpConfigTitle: 'Add the MCP server',
        mcpConfigLanguage: 'jsonc',
        mcpConfigSnippet: `{
  "mcpServers": {
    "vulnetix": {
      "url": "${MCP_URL}",
      "headers": { "Authorization": "ApiKey <orgId>:<key>" }
    }
  }
}`,
        replay: silenceReplay,
    },
]

export function getCodingAgentBySlug(slug: string): CodingAgentMeta | undefined {
    return CODING_AGENTS.find(a => a.slug === slug)
}

/** Agents other than this one, for the cross-links at the foot of a page. */
export function relatedCodingAgents(slug: string, limit = 6): CodingAgentMeta[] {
    return CODING_AGENTS.filter(a => a.slug !== slug).slice(0, limit)
}

export function agentSupports(agent: CodingAgentMeta, surface: AgentSurface): boolean {
    return agent.surfaces.includes(surface)
}
