// The size of the AI coding-agent surface, stated once.
//
// These numbers were hard-coded into roughly twenty files - three announcement
// banners, the plugin section, the pricing table and its catalogue, the MCP
// feature page in six places, the homepage in three, two articles, ten blocks
// in src/ssr/pages.ts and public/llms.txt. The SSR twin of a page is a separate
// string from the page itself, so a number changed in one and missed in the
// other is invisible until a reader compares them. Import from here instead.
//
// Every figure below is checked against what actually ships:
//   tools/prompts   mcp-server, `tools/list` and `prompts/list` on 2026-07-28
//   skills/hooks/…  pix-ai-coding-assistant, files on disk
//   hosts           `vulnesis agent hosts`, which the installer acts on
//   editors         vulnetix-vscode, the editors its README claims

import { DOCS } from './docs-links'

/** Vulnesis MCP server, mcp.vulnes.is. */
export const MCP_SURFACE = {
    tools: 31,

    // 33 until the seventeen prompts that restated a tool beside them were
    // removed. What is left is the half a server cannot run: read your files,
    // run your package manager, shell out to your scanners.
    prompts: 18,

    /** MCP specification revision the server implements. */
    revision: '2026-07-28',
    endpoint: 'https://mcp.vulnes.is/mcp',
    docs: DOCS.mcp,
} as const

/** The Strix plugin, as installed into an agent that reads Agent Skills. */
export const PIX_SURFACE = {
    // Was 33 skills, 14 hooks, 7 agents and 59 commands, all answering about
    // twenty distinct questions. Eleven skills wrapped a single lookup the MCP
    // tools and the CLI already served; every command wrapped the subcommand its
    // own skill called. What remains needs a working tree.
    skills: 18,
    hooks: 3,
    agents: 5,
    commands: 0,
    docs: DOCS.pix,
    repo: 'https://github.com/Vulnesis/strix-ai-coding-assistant',
} as const

/** The CLI's own agent surface: `vulnesis agent install` and `agent hook`. */
export const CLI_AGENT_SURFACE = {
    /** Hosts the installer knows how to wire. */
    hosts: 10,

    /** Hosts whose hook contract has been verified against the CLI. */
    hostsWithHooks: 2,
    minVersion: 'v3.103.0',
    docs: DOCS.cli,
} as const

/** The VS Code extension. */
export const EDITOR_SURFACE = {
    /**
     * Kinds of finding the extension shows: dependencies, code, secrets,
     * containers and infrastructure. Licence findings are not in the editor yet.
     */
    scanners: 5,
    editors: 13,
    docs: DOCS.vscode,
} as const

/**
 * Agents reachable in total, counting every route.
 *
 * Deliberately not a single number in prose. An agent that reads Agent Skills
 * gets the skills; one that speaks MCP gets the tools; two get hooks as well.
 * "41+ agents" flattened those into one claim that was true of no individual
 * reader, which is why the per-agent pages exist.
 */
export const AGENT_REACH = {
    /** Hosts listed by the Agent Skills registries (`gh skill`, `npx skills`). */
    skillsCompatible: 50,

    /** Hosts with a first-party page under /agents. */
    documented: 10,
} as const
