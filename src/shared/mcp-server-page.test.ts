import { describe, expect, it } from 'vitest'
import { MCP_SURFACE } from './agent-surface'
import {
    MCP_CLIENTS,
    MCP_QUESTIONS,
    RESPONSE_SIZES,
    clientConfig,
    clientDocsUrl,
    formatBytes,
    hasQuirk,
    quirkLabel,
    routerDescription,
    scaledWidth,
    shareOfRaw,
    sourcesRead,
} from './mcp-server-page'

describe('MCP questions', () => {
    it('has six questions, each reading at least one of its seven sources', () => {
        expect(MCP_QUESTIONS).toHaveLength(6)
        for (const q of MCP_QUESTIONS) {
            expect(q.sources).toHaveLength(7)
            expect(q.reads.length).toBeGreaterThan(0)
            for (const i of q.reads) expect(i).toBeGreaterThanOrEqual(0)
            for (const i of q.reads) expect(i).toBeLessThan(7)
        }
    })

    it('names every question by a registered tool, never a placeholder', () => {
        for (const q of MCP_QUESTIONS) expect(q.tool).toMatch(/^vulnetix_[a-z_]+$/)
    })

    it('describes the router in one sentence with the sources it reads', () => {
        const exploited = MCP_QUESTIONS.find(q => q.id === 'exploited')!

        expect(sourcesRead(exploited)).toHaveLength(7)
        expect(routerDescription(exploited)).toContain('vulnetix_exploits')
        expect(routerDescription(exploited)).toContain('ExploitDB')
    })
})

describe('response shaping', () => {
    it('keeps the three measured sizes in order, largest first', () => {
        expect(RESPONSE_SIZES.map(s => s.bytes)).toEqual([2_606_571, 207_604, 10_613])
    })

    it('reports the default view as 0.41% of the raw record', () => {
        expect(shareOfRaw(10_613)).toBe(0.41)
        expect(shareOfRaw(2_606_571)).toBe(100)
    })

    it('draws to scale with a floor so the smallest block stays visible', () => {
        expect(scaledWidth(2_606_571, 640)).toBe(640)
        expect(scaledWidth(207_604, 640)).toBe(51)
        expect(scaledWidth(10_613, 640)).toBe(3)
    })

    it('formats bytes the way the page prints them', () => {
        expect(formatBytes(2_606_571)).toBe('2,606,571 B')
    })
})

describe('clients', () => {
    it('lists the twelve verified clients', () => {
        expect(MCP_CLIENTS).toHaveLength(12)
    })

    it('flags exactly the clients that spell the config differently', () => {
        const quirky = MCP_CLIENTS.filter(hasQuirk).map(c => [c.name, quirkLabel(c)])

        expect(quirky).toEqual([
            ['Claude Code', 'one command'],
            ['VS Code / Copilot', 'servers'],
            ['Windsurf', 'serverUrl'],
            ['Goose', 'uri'],
        ])
    })

    it('writes each config with the client spelling and the live endpoint', () => {
        const byName = (n: string) => MCP_CLIENTS.find(c => c.name === n)!
        const vscode = JSON.parse(clientConfig(byName('VS Code / Copilot')))
        const windsurf = JSON.parse(clientConfig(byName('Windsurf')))
        const goose = JSON.parse(clientConfig(byName('Goose')))
        const cursor = JSON.parse(clientConfig(byName('Cursor')))

        expect(vscode.servers.vulnetix.url).toBe(MCP_SURFACE.endpoint)
        expect(windsurf.mcpServers.vulnetix.serverUrl).toBe(MCP_SURFACE.endpoint)
        expect(goose.mcpServers.vulnetix.uri).toBe(MCP_SURFACE.endpoint)
        expect(cursor.mcpServers.vulnetix.url).toBe(MCP_SURFACE.endpoint)
        expect(cursor.mcpServers.vulnetix.headers.Authorization).toBe('ApiKey <orgId>:<hex>')
    })

    it('gives Claude Code a command, not a file', () => {
        const cfg = clientConfig(MCP_CLIENTS[0])

        expect(cfg.startsWith('$ claude mcp add --transport http vulnetix')).toBe(true)
        expect(cfg).toContain(MCP_SURFACE.endpoint)
    })

    it('sends Roo Code to the Cline tutorial', () => {
        const roo = MCP_CLIENTS.find(c => c.name === 'Roo Code')!

        expect(clientDocsUrl(roo)).toBe('https://docs.vulnes.is/mcp-server/clients/cline/')
    })
})
