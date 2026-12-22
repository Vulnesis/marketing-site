// The rows a Belai transcript draws (belai-view.ts buildRows): here, the prompt
// a host sends again after it interrupted a turn to switch branches.
import { describe, expect, it } from 'vitest'
import type { BelaiEntry } from '@/composables/useBelaiSessions'
import { A2A_ENTRY_TYPES, a2aAnchor, a2aGlyph, a2aHandle, a2aOf, a2aTitle, buildRows } from './belai-view'

let seq = 0
const at = (type: string, content: string, meta: Record<string, unknown> = {}): BelaiEntry =>
    ({ seq: seq++, id: `e${seq}`, type, content, timestamp: 1000 + seq, meta } as BelaiEntry)

describe('a retried prompt', () => {
    it('marks the user line the host re-sent after an interrupt as a retry', () => {
        const rows = buildRows([
            at('user', 'fix it', { source: 'web' }),
            at('turn_state', '', { state: 'interrupted', turn_id: 't1' }),
            at('system', 'web: checked out feat/a'),
            at('user', 'fix it', { source: 'web', retry_of: 't1' }),
        ], false)
        const users = rows.filter(r => r.kind === 'user')

        expect(users.map(r => r.kind === 'user' && r.retry)).toEqual([false, true])
    })

    it('does not mark an ordinary prompt', () => {
        const rows = buildRows([at('user', 'hello', { retry_of: 7 })], false)

        expect(rows[0]).toMatchObject({ kind: 'user', retry: false })
    })
})

describe('an AI Firewall permission offer', () => {
    const offer = () => at('firewall_permission', 'Offered 2 AI Firewall rules', {
        offer_id: 'fwp-1', backend: 'systemone', notes: ['Rules are org-wide', 7],
        rules: [
            { key: 'r1', name: 'belai-deny-bash', ruleType: 'tool_deny', action: 'block', pattern: 'Bash', priority: 100, enabled: true, family: 'tool', variant: 'deny', group: 'g1', intent: 'never use Bash' },
            { key: 'r2', name: 'belai-allow-bash', ruleType: 'tool_allow', action: 'block', pattern: 'Bash', priority: 100, enabled: false, family: 'tool', variant: 'allow', group: 'g1', intent: 'never use Bash' },
            'junk',
        ],
    })

    it('is its own row, with its rules, and the applied records fold into it by offer id', () => {
        const rows = buildRows([
            at('user', 'never use Bash'),
            offer(),
            at('firewall_permission_applied', 'applied', { offer_id: 'fwp-1', rule_key: 'r1', rule_name: 'belai-deny-bash', rule_uuid: 'u1', source: 'tui', error: '' }),
            at('firewall_permission_applied', 'failed', { offer_id: 'fwp-1', rule_key: 'r2', source: 'tui', error: 'plan locked' }),
            at('firewall_permission_applied', 'other', { offer_id: 'fwp-9', rule_key: 'r2', source: 'auto', error: '' }),
        ], false)

        expect(rows.map(r => r.kind)).toEqual(['user', 'permission'])
        const row = rows[1]!

        if (row.kind !== 'permission') throw new Error('not a permission row')
        expect(row.permission).toMatchObject({ offerId: 'fwp-1', backend: 'systemone', summary: 'Offered 2 AI Firewall rules', notes: ['Rules are org-wide'] })
        expect(row.permission.rules.map(r => [r.key, r.variant, r.enabled, r.applied, r.error])).toEqual([
            ['r1', 'deny', true, true, ''],
            ['r2', 'allow', false, false, 'plan locked'],
        ])
    })

    it('stays applied when a failure follows a success, and reads as offered with no record', () => {
        const rows = buildRows([
            offer(),
            at('firewall_permission_applied', '', { offer_id: 'fwp-1', rule_key: 'r1', error: '' }),
            at('firewall_permission_applied', '', { offer_id: 'fwp-1', rule_key: 'r1', error: 'already exists' }),
        ], false)
        const row = rows[0]!

        if (row.kind !== 'permission') throw new Error('not a permission row')
        expect(row.permission.rules.map(r => [r.applied, r.error])).toEqual([[true, ''], [false, '']])
    })

    it('falls back to a note when the offer has no id', () => {
        const rows = buildRows([at('firewall_permission', 'odd offer', { rules: [] })], false)

        expect(rows[0]).toMatchObject({ kind: 'group' })
    })
})

describe('A2A messaging', () => {
    const peer = { peerAgentId: 'h-7f3a:5e1c9a2b', peerSessionId: '5e1c9a2b', peerHostId: 'h-7f3a', peerProfile: 'belai:patcher' }
    const work = { repo: 'acme/payments-api', branch: 'fix/K-7f21', files: ['src/pay.ts', 4, ''], pr: '42', ticket: 'K-7f21' }

    it('gives every a2a entry its own row, outside the belai group', () => {
        const rows = buildRows([
            at('tool', 'ok', { tool_call_id: 'c1', tool_name: 'Read' }),
            ...A2A_ENTRY_TYPES.map(t => at(t, `${t} text`, { messageId: `a2a-${t}`, contextId: 'a2a-ctx', ...peer, ...work })),
            at('system', 'note'),
        ], false)

        expect(rows.map(r => r.kind)).toEqual(['group', ...A2A_ENTRY_TYPES.map(() => 'a2a'), 'group'])
    })

    it('reads the direction, the act, the Agent Card and the work from meta', () => {
        const reply = a2aOf(at('a2a_reply_in', 'yes, I own src/pay.ts until the PR lands', { messageId: 'a2a-r1', contextId: 'a2a-m1', referenceMessageId: 'a2a-m1', ...peer, ...work }))!

        expect(reply).toMatchObject({
            type: 'a2a_reply_in', act: 'reply', direction: 'in', messageId: 'a2a-r1', contextId: 'a2a-m1', referenceMessageId: 'a2a-m1',
            peer: { agentId: 'h-7f3a:5e1c9a2b', sessionId: '5e1c9a2b', hostId: 'h-7f3a', profile: 'belai:patcher' },
            work: { repo: 'acme/payments-api', branch: 'fix/K-7f21', files: ['src/pay.ts'], pr: '42', ticket: 'K-7f21' },
            text: 'yes, I own src/pay.ts until the PR lands',
        })
        expect(a2aOf(at('a2a_ack', 'ignored', { decision: 'ignore', reason: 'different files' }))).toMatchObject({ act: 'ack', direction: 'none', decision: 'ignore', reason: 'different files' })
        expect(a2aOf(at('a2a_broadcast_out', 'working on', { pr: 42 }))).toMatchObject({ act: 'broadcast', direction: 'out', work: { pr: '42', files: [] } })
        expect(a2aOf(at('assistant', 'hi'))).toBeNull()
        expect(a2aOf(at('a2a_reply_out', 'ok', { tools: [{ name: 'RepoMemoryWrite', subject: 'pay.ts owner' }, { subject: 'no name' }, 'junk'] }))!.tools).toEqual([{ name: 'RepoMemoryWrite', subject: 'pay.ts owner' }])
    })

    it('leads with a glyph for each direction and names the act', () => {
        expect(a2aGlyph({ act: 'message', direction: 'out' })).toBe('→')
        expect(a2aGlyph({ act: 'reply', direction: 'in' })).toBe('←')
        expect(a2aGlyph({ act: 'broadcast', direction: 'out' })).toBe('⇉')
        expect(a2aGlyph({ act: 'broadcast', direction: 'in' })).toBe('⇇')
        expect(a2aGlyph({ act: 'ack', direction: 'none' })).toBe('✓')
        expect(a2aTitle({ act: 'message', direction: 'in' })).toBe('a2a message received')
        expect(a2aTitle({ act: 'broadcast', direction: 'out' })).toBe('a2a broadcast sent')
    })

    it('writes the handle the harness prints, and a safe anchor', () => {
        expect(a2aHandle('belai:patcher', 'h-7f3a:5e1c9a2b')).toBe('@belai:patcher·5e1c9a')
        expect(a2aHandle('', '', 'ABCDEF0123')).toBe('@belai·abcdef')
        expect(a2aHandle('', '')).toBe('@belai')
        expect(a2aAnchor('a2a-01J9"<x>')).toBe('a2a-a2a-01J9x')
        expect(a2aAnchor('')).toBe('')
    })
})
