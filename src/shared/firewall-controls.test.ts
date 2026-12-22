import { describe, expect, it } from 'vitest'
import {
    CLEAN_REQUEST,
    FIREWALL_CONTROLS,
    FIREWALL_GROUPS,
    FIREWALL_MODES,
    MODE_REQUESTS,
    gateStates,
    modeOutcome,
    terminal,
    type FirewallMode,
} from './firewall-controls'

describe('firewall controls', () => {
    it('has the twelve controls the page promises, each once', () => {
        expect(FIREWALL_CONTROLS).toHaveLength(12)
        expect(new Set(FIREWALL_CONTROLS.map(c => c.id)).size).toBe(12)
        expect(new Set(FIREWALL_CONTROLS.map(c => c.policyKey)).size).toBe(12)
    })

    it('names the policy keys the CLI and dashboard use', () => {
        expect(FIREWALL_CONTROLS.map(c => c.policyKey).sort()).toEqual([
            'blockActive',
'blockBadActors',
'blockEol',
'blockKev',
'blockMalware',
'blockPoc',
            'blockWeaponized',
'cessThreshold',
'cooldownDays',
'cvssThreshold',
'epssThreshold',
'versionLag',
        ])
    })

    it('gives every control a status code, a request and either a terminal or an info card', () => {
        for (const c of FIREWALL_CONTROLS) {
            expect(c.statusCode).toMatch(/^4\d\d$/)
            expect(c.request.length).toBeGreaterThan(0)
            expect(Boolean(c.terminal) || Boolean(c.info)).toBe(true)
            expect(c.bullets.length).toBeGreaterThan(0)
        }
    })

    it('uses the documented semantic codes', () => {
        const code = (id: string): string | undefined => FIREWALL_CONTROLS.find(c => c.id === id)?.statusCode

        expect(code('malware')).toBe('423')
        expect(code('bad-actors')).toBe('428')
        expect(code('cooldown')).toBe('425')
        expect(code('eol')).toBe('422')
        expect(code('cvss')).toBe('426')
    })

    it('keeps the controls of a group together, in group order', () => {
        const order = FIREWALL_GROUPS.map(g => g.id)
        const seen = FIREWALL_CONTROLS.map(c => order.indexOf(c.group))

        expect(seen.every(i => i >= 0)).toBe(true)
        expect([...seen].sort((a, b) => a - b)).toEqual(seen)
        expect(new Set(FIREWALL_CONTROLS.map(c => c.group)).size).toBe(FIREWALL_GROUPS.length)
    })

    it('has no em dashes in any copy', () => {
        const text = JSON.stringify(FIREWALL_CONTROLS) + JSON.stringify(FIREWALL_MODES) + JSON.stringify(MODE_REQUESTS)

        expect(text).not.toContain('—')
    })

    it('every terminal blocks with 403 and shows the policy reason', () => {
        for (const c of FIREWALL_CONTROLS.filter(x => x.terminal)) {
            const lines = c.terminal?.lines ?? []

            expect(lines.some(l => l.kind === 'err' && l.text.includes('403 Forbidden'))).toBe(true)
            expect(lines.some(l => l.kind === 'err' && l.text.includes('"reason"'))).toBe(true)
        }
    })
})

describe('terminal', () => {
    it('reads the line kind from the first character', () => {
        expect(terminal(['# note', '$ cmd', '!error', '+done', 'plain', ''])).toEqual([
            { kind: 'dim', text: '# note' },
            { kind: 'cmd', text: '$ cmd' },
            { kind: 'err', text: 'error' },
            { kind: 'ok', text: 'done' },
            { kind: 'plain', text: 'plain' },
            { kind: 'plain', text: '' },
        ])
    })
})

describe('gateStates', () => {
    it('passes the gates before the stop, stops at it and never reaches the rest', () => {
        const s = gateStates(3)

        expect(s.slice(0, 3)).toEqual(['pass', 'pass', 'pass'])
        expect(s[3]).toBe('stop')
        expect(s.slice(4).every(x => x === 'idle')).toBe(true)
    })

    it('passes every gate for the clean request', () => {
        expect(gateStates(null).every(x => x === 'pass')).toBe(true)
        expect(CLEAN_REQUEST).toContain('rsc.io/quote')
    })
})

describe('modeOutcome', () => {
    const req = (id: string) => MODE_REQUESTS.find(r => r.id === id)!
    const modes: FirewallMode[] = ['warn', 'enforce', 'allowlist']

    it('blocks a deny-listed package in every mode, including warn', () => {
        for (const m of modes) expect(modeOutcome(req('left-pad'), m)).toMatchObject({ tone: 'blocked', reason: 'denylisted' })
    })

    it('serves an allow-listed package in every mode', () => {
        for (const m of modes) expect(modeOutcome(req('internal-tool'), m).tone).toBe('ok')
    })

    it('downgrades a policy block to an advisory in warn and enforces it otherwise', () => {
        expect(modeOutcome(req('vulnerable-pkg'), 'warn')).toMatchObject({ tone: 'advisory', reason: 'logged: would have been 426' })
        expect(modeOutcome(req('vulnerable-pkg'), 'enforce')).toMatchObject({ tone: 'blocked', status: '426' })
    })

    it('refuses anything without an allow entry in allow-list only mode', () => {
        expect(modeOutcome(req('anything-new'), 'enforce').tone).toBe('ok')
        expect(modeOutcome(req('anything-new'), 'allowlist')).toMatchObject({ tone: 'blocked', reason: 'not_allowlisted' })
        expect(modeOutcome(req('vulnerable-pkg'), 'allowlist').reason).toBe('not_allowlisted')
    })
})
