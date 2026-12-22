import { describe, expect, it } from 'vitest'
import { inferenceReason, lockfilesRequest, lockPathFor, lockRows, withoutLocks, type LockPanelInput } from './lockfiles'
import type { JobResult, LockInference, ResolvedFile } from './port'

const file = (path: string, kind: 'manifest' | 'lock', ecosystem = 'npm'): ResolvedFile => ({ path, kind, ecosystem, content: '' })
const li = (manifest: string, manager: string, options: string[], hasLock: boolean, from: LockInference['from'] = 'default'): LockInference => ({ manifest, manager, options, hasLock, from })

const input = (over: Partial<LockPanelInput>): LockPanelInput => ({
    mode: 'repo', files: [], inference: [], choices: {}, excluded: {}, job: null, generating: false, ...over,
})

const job = (status: JobResult['status'], paths: string[], message = ''): JobResult => ({
    id: 'job', status, durationMs: 1, treeDelta: { moved: [] },
    files: paths.map(p => ({ path: p, kind: 'lock' as const, ecosystem: 'npm', original: '', final: 'x' })),
    errors: message ? [{ kind: 'conflict', message }] : [],
})

describe('lock rows', () => {
    it('offers a lockfile the repository has, and nothing for a repository without one', () => {
        const rows = lockRows(input({
            files: [file('package.json', 'manifest'), file('package-lock.json', 'lock'), file('svc/go.mod', 'manifest', 'golang')],
            inference: [li('package.json', 'npm', ['npm', 'pnpm', 'yarn', 'bun'], true), li('svc/go.mod', 'go', ['go'], false)],
            job: job('ready', ['package-lock.json']),
        }))

        expect(rows[0]).toMatchObject({ kind: 'regenerate', paths: ['package-lock.json'], status: 'ready', included: true })
        expect(rows[1]).toMatchObject({ kind: 'fixed', paths: ['svc/go.sum'], generate: false, status: 'idle', included: false })
    })

    it('keeps an uploaded lockfile as its own read only row', () => {
        const rows = lockRows(input({ mode: 'upload', files: [file('package.json', 'manifest'), file('package-lock.json', 'lock')], inference: [li('package.json', 'npm', ['npm'], true)] }))

        expect(rows[0].kind).toBe('uploaded')
    })

    it('lets the person choose a manager and ask for a lockfile; the request carries only what was asked', () => {
        const inference = [li('package.json', 'pnpm', ['npm', 'pnpm', 'yarn', 'bun'], false, 'packageManager'), li('pyproject.toml', 'uv', ['uv', 'poetry', 'pip-tools'], false)]
        const rows = lockRows(input({ inference, choices: { 'package.json': { manager: 'bun', generate: true }, 'pyproject.toml': { manager: 'nonsense' } } }))

        expect(rows[0]).toMatchObject({ kind: 'choose', manager: 'bun', paths: ['bun.lock'], generate: true })
        expect(rows[1]).toMatchObject({ manager: 'uv', generate: false })
        expect(lockfilesRequest(rows)).toEqual([{ manifest: 'package.json', manager: 'bun', generate: true }])
    })

    it('says a failed job on the row and lets it be left out', () => {
        const base = input({
            files: [file('package.json', 'manifest'), file('package-lock.json', 'lock')],
            inference: [li('package.json', 'npm', ['npm'], true)],
            job: job('failed', [], 'react-dom needs react ^18.2.0'),
        })

        expect(lockRows(base)[0]).toMatchObject({ status: 'failed', errors: ['react-dom needs react ^18.2.0'], included: false })

        const ready = { ...base, job: job('ready', ['package-lock.json']), excluded: { 'package-lock.json': true } }
        const rows = lockRows(ready)

        expect(rows[0].included).toBe(false)
        expect(withoutLocks(rows, ready.excluded)).toEqual(['package-lock.json'])
        expect(lockRows({ ...ready, generating: true })[0].status).toBe('generating')
    })

    it('names the lockfile each manager writes', () => {
        expect(lockPathFor('web/package.json', 'pnpm')).toBe('web/pnpm-lock.yaml')
        expect(lockPathFor('requirements-dev.in', 'pip-tools')).toBe('requirements-dev.txt')
        expect(lockPathFor('svc/pyproject.toml', 'pip-tools')).toBe('svc/requirements.txt')
    })

    it('says why a manager was suggested', () => {
        expect(inferenceReason(li('package.json', 'pnpm', ['npm', 'pnpm'], false, 'packageManager'))).toBe('From "packageManager" in package.json.')
        expect(inferenceReason(li('pyproject.toml', 'poetry', ['uv', 'poetry'], false, 'tool-table'))).toBe('From the [tool.poetry] table in pyproject.toml.')
        expect(inferenceReason(li('pyproject.toml', 'uv', ['uv', 'poetry'], false))).toBe('Nothing in pyproject.toml names one, so uv is the default.')
        expect(inferenceReason(li('go.mod', 'go', ['go'], false))).toBe('')
    })
})

describe('lock row errors', () => {
    const base = input({
        files: [file('package.json', 'manifest'), file('yarn.lock', 'lock', 'yarn')],
        inference: [li('package.json', 'yarn', ['yarn'], true)],
    })

    it('keeps every message of a failed job with its line breaks, and drops empty ones', () => {
        const failed: JobResult = {
            ...job('failed', []),
            errors: [
                { kind: 'resolver', message: 'yarn-berry exited with code 1\nInternal Error: fetch failed' },
                { kind: 'resolver', message: '  ' },
                { kind: 'timeout', message: 'second' },
            ],
        }

        expect(lockRows({ ...base, job: failed })[0].errors).toEqual(['yarn-berry exited with code 1\nInternal Error: fetch failed', 'second'])
    })

    it('says something when a failed job sent no message', () => {
        expect(lockRows({ ...base, job: job('failed', []) })[0].errors).toEqual(['The lockfile could not be generated.'])
    })

    it('has no errors unless the job failed', () => {
        expect(lockRows({ ...base, job: job('ready', ['yarn.lock']) })[0].errors).toEqual([])
    })
})
