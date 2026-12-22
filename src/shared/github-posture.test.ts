import { describe, expect, it } from 'vitest'
import { postureContextOf, postureEditBlocks, postureFacts, postureFixTemplate, postureWhere, safeGitHubUrl } from './github-posture'

const ctx = (posture: unknown): string => JSON.stringify({ affectedFiles: ['.github/workflows/ci.yml'], githubPosture: posture })

describe('github posture context', () => {
    it('reads what vdb-site writes onto a snapshot-less finding', () => {
        const c = postureContextOf({
            exploitIntelligenceJSON: ctx({
                ruleId: 'VNX-GH-001', task: 'workflows', severity: 'critical', confidence: 'high',
                location: { path: '.github/workflows/ci.yml', startLine: 8, job: 'x', step: 'greet', scope: 'file' },
                evidence: { expression: '${{ github.event.pull_request.title }}', source: 'github.event.pull_request.title', actor: 'anyone', via: ['env.TITLE'], triggers: ['pull_request_target'] },
                adjustments: ['pull_request from forks runs with a read-only token and no secrets'],
                fix: { description: 'Move it into env', edits: [{ path: '.github/workflows/ci.yml', startLine: 8, endLine: 8, replacement: '        run: echo "${TITLE}"' }] },
                url: 'https://github.com/acme/api/blob/abc/.github/workflows/ci.yml#L8',
            }),
        })
        expect(c?.ruleId).toBe('VNX-GH-001')
        expect(postureWhere(c!)).toBe('.github/workflows/ci.yml:8 › job x › step greet')
        expect(postureFacts(c!)).toEqual(expect.arrayContaining([
            { label: 'who controls it', value: 'any GitHub user' },
            { label: 'reaches it via', value: 'env.TITLE' },
            { label: 'trigger', value: 'pull_request_target' },
        ]))
        expect(postureEditBlocks(c!.fix)).toEqual([{ key: '.github/workflows/ci.yml:8', where: '.github/workflows/ci.yml:8', text: '        run: echo "${TITLE}"' }])
        expect(c?.url).toContain('https://github.com/acme/api/blob/')
    })

    it('names a settings finding by its page', () => {
        const c = postureContextOf({ exploitIntelligenceJSON: ctx({ ruleId: 'VNX-GH-201', location: { settingsPath: 'settings/rules', scope: 'repo' } }) })
        expect(postureWhere(c!)).toBe('repository settings › settings/rules')
    })

    it('is null for anything that is not a posture finding, and never throws', () => {
        expect(postureContextOf(null)).toBeNull()
        expect(postureContextOf({ exploitIntelligenceJSON: '' })).toBeNull()
        expect(postureContextOf({ exploitIntelligenceJSON: '{not json' })).toBeNull()
        expect(postureContextOf({ exploitIntelligenceJSON: '{"affectedFiles":["a"]}' })).toBeNull()
        expect(postureContextOf({ exploitIntelligenceJSON: ctx({ ruleId: '' }) })).toBeNull()
    })

    it('drops malformed edits and keeps a description-only fix', () => {
        const c = postureContextOf({ exploitIntelligenceJSON: ctx({ ruleId: 'VNX-GH-015', fix: { description: 'write a bare expression', edits: [{ path: '', startLine: 1 }, 'x'] } }) })
        expect(c?.fix?.description).toBe('write a bare expression')
        expect(postureEditBlocks(c!.fix)).toEqual([])
    })

    it('only links to github.com over https', () => {
        expect(safeGitHubUrl('https://github.com/acme/api')).toBe('https://github.com/acme/api')
        expect(safeGitHubUrl('javascript:alert(1)')).toBe('')
        expect(safeGitHubUrl('https://evil.example/github.com')).toBe('')
        expect(safeGitHubUrl('http://github.com/acme')).toBe('')
    })

    it('maps rules to the Factory template that fixes them', () => {
        expect(postureFixTemplate('VNX-GH-101')).toBe('pin-actions')
        expect(postureFixTemplate('vnx-gh-003')).toBe('split-pull-request-target')
        expect(postureFixTemplate('VNX-GH-201')).toBe('')
    })
})
