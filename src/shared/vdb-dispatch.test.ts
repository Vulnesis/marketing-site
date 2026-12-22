import { describe, expect, it } from 'vitest'
import { planVdbDispatch, VDB_DISPATCH_COMMANDS } from './vdb-dispatch'
import { VDB_COMMANDS } from '@/stores/vdb-console'
import type { VdbCommand, VdbCommandName } from '@/stores/vdb-console'

const cmd = (command: VdbCommandName, over: Partial<VdbCommand> = {}): VdbCommand => ({
    command,
    args: [],
    flags: {},
    raw: command,
    ...over,
})

const named = (name: string): VdbCommand['command'] => name as VdbCommand['command']

describe('VDB dispatch against the command registry', () => {
    it('handles every registered command', () => {
        for (const name of Object.keys(VDB_COMMANDS) as VdbCommandName[]) {
            expect(VDB_DISPATCH_COMMANDS, `no dispatch handler for "${name}"`).toContain(name)
            expect(planVdbDispatch(cmd(name, { args: ['CVE-2024-3094'] })).kind, name).not.toBe('unknown')
        }
    })

    it('has no handler for a command outside the registry', () => {
        for (const name of VDB_DISPATCH_COMMANDS) {
            expect(Object.prototype.hasOwnProperty.call(VDB_COMMANDS, name), `dead dispatch handler "${name}"`).toBe(true)
        }
    })

    it.each(['product', 'purl', 'gcve', 'cloud-locators', 'constructor', '__proto__'])('treats %s as an unknown command', name => {
        expect(planVdbDispatch(cmd(named(name)))).toEqual({ kind: 'unknown', error: `Unknown command: ${name}` })
    })
})

describe('planVdbDispatch endpoints', () => {
    it.each<[string, VdbCommand, ReturnType<typeof planVdbDispatch>]>([
        ['vuln', cmd('vuln', { args: ['CVE-2024-3094'] }), { kind: 'request', method: 'GET', path: '/v1/vuln/CVE-2024-3094' }],
        ['vuln with a slash in the id', cmd('vuln', { args: ['a/b'] }), { kind: 'request', method: 'GET', path: '/v1/vuln/a%2Fb' }],
        ['exploits by id', cmd('exploits', { args: ['CVE-1'] }), { kind: 'request', method: 'GET', path: '/v1/exploits/CVE-1' }],
        ['exploits sources', cmd('exploits', { subcommand: 'sources' }), { kind: 'request', method: 'GET', path: '/v1/exploit-sources' }],
        ['exploits types', cmd('exploits', { subcommand: 'types' }), { kind: 'request', method: 'GET', path: '/v1/exploit-types' }],
        ['exploits search', cmd('exploits', { subcommand: 'search', args: ['log4j'], flags: { source: 'edb' } }), { kind: 'request', method: 'GET', path: '/v1/exploits', params: { q: 'log4j', source: 'edb' } }],
        ['exploits search without a query', cmd('exploits', { subcommand: 'search' }), { kind: 'request', method: 'GET', path: '/v1/exploits', params: {} }],
        ['fixes', cmd('fixes', { args: ['CVE-1'] }), { kind: 'request', method: 'GET', path: '/v2/vuln/CVE-1/remediation-plan' }],
        ['fixes distributions', cmd('fixes', { subcommand: 'distributions' }), { kind: 'request', method: 'GET', path: '/v1/fix-distributions' }],
        ['timeline', cmd('timeline', { args: ['CVE-1'] }), { kind: 'request', method: 'GET', path: '/v2/vuln/CVE-1/timeline' }],
        ['timeline with flags', cmd('timeline', { args: ['CVE-1'], flags: { include: 'kev', dates: 'all', ignored: 'x' } }), { kind: 'request', method: 'GET', path: '/v2/vuln/CVE-1/timeline', params: { include: 'kev', dates: 'all' } }],
        ['snort-rules', cmd('snort-rules', { args: ['CVE-1'] }), { kind: 'request', method: 'GET', path: '/v2/vuln/CVE-1/snort-rules' }],
        ['yara-rules', cmd('yara-rules', { args: ['CVE-1'] }), { kind: 'request', method: 'GET', path: '/v2/vuln/CVE-1/yara-rules' }],
        ['packages', cmd('packages', { args: ['lodash'], flags: { ecosystem: 'npm', limit: '5' } }), { kind: 'request', method: 'GET', path: '/v1/packages/search', params: { q: 'lodash', ecosystem: 'npm', limit: '5' } }],
        ['scorecard by vuln id', cmd('scorecard', { args: ['ghsa-xxxx'] }), { kind: 'request', method: 'GET', path: '/v2/vuln/ghsa-xxxx/scorecard' }],
        ['scorecard by repository', cmd('scorecard', { args: ['expressjs/express'] }), { kind: 'request', method: 'GET', path: '/v2/scorecard/search', params: { q: 'expressjs/express' } }],
        ['scorecard search', cmd('scorecard', { subcommand: 'search', args: ['CVE-1'] }), { kind: 'request', method: 'GET', path: '/v2/scorecard/search', params: { q: 'CVE-1' } }],
        ['search', cmd('search', { args: ['remote', 'code'] }), { kind: 'search', query: 'remote code' }],
    ])('%s', (_label, command, expected) => {
        expect(planVdbDispatch(command)).toEqual(expected)
    })

    it.each<[string, VdbCommand, string]>([
        ['packages without a query', cmd('packages'), 'Usage: packages search <query>'],
        ['scorecard without an argument', cmd('scorecard'), 'Usage: scorecard <vuln-id | repo-query>'],
        ['scorecard search without a query', cmd('scorecard', { subcommand: 'search' }), 'Usage: scorecard search <query>'],
    ])('returns a usage error for %s', (_label, command, error) => {
        const plan = planVdbDispatch(command)

        expect(plan.kind).toBe('usage')
        expect(plan.kind === 'usage' && plan.error).toBe(error)
    })
})
