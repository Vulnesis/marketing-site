// An in-memory CuratorPort over the fixture manifests: enough of a server to
// preview the component, run its tests and draw its marketing figures without a
// backend. Its text edits are deliberately simple; the real edits are the server's.
// No Vue import.
import { fixturePackages } from '@/shared/manifest-curator/fixtures'
import { SAFE_PATCHING_SAMPLES } from '@/shared/safe-patching-samples'
import { splitLines } from '@/shared/manifest-curator/lines'
import { lockPathFor } from '@/shared/manifest-curator/lockfiles'
import type {
    CheckLog, CheckVersionResult, ChecksResult, CuratorPort, LockfileRequest, CuratorSource, JobResult, PlanChange, PlanResult, RefreshOutcome,
    ResolveResult, ShipRequest, ShipResult, SourceFile, WorkResult,
} from '@/shared/manifest-curator/port'
import type { CuratorFile, CuratorPackage } from '@/shared/manifest-curator/types'

// axios comes from the Safe Harbour sample the /features/safe-patching page
// demonstrates with, so this sample and that one show one set of facts: every
// release in the sample, with its verdict. The picks are worked out here the
// simple way (the highest clean release); the server's picks are the real ones.
const AXIOS_INSTALLED = '1.7.9'
const releaseRe = /^\d+\.\d+\.\d+$/

const cmpRelease = (a: string, b: string): number => {
    const x = a.split('.').map(Number)
    const y = b.split('.').map(Number)

    for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] - y[i]

    return 0
}

const axiosPackage = (): CuratorPackage => {
    const rows = SAFE_PATCHING_SAMPLES.axios.versions
        .filter(v => releaseRe.test(v.version))
        .sort((a, b) => cmpRelease(a.version, b.version))

    const clean = rows.filter(v => v.isSafeHarbour && !v.isMalware)
    const line = clean.filter(v => v.version.startsWith(`${AXIOS_INSTALLED.split('.')[0]}.`))
    const top = (xs: typeof rows): string | undefined => xs[xs.length - 1]?.version
    const vulns = rows.find(v => v.version === AXIOS_INSTALLED)?.vulnCount ?? 0

    return {
        key: 'package.json::axios',
        file: 'package.json',
        section: 'dependencies',
        ecosystem: 'npm',
        name: 'axios',
        installed: AXIOS_INSTALLED,
        prefix: '^',
        problem: vulns === 0 ? '' : `${vulns} vulnerabilit${vulns === 1 ? 'y' : 'ies'}`,
        versions: rows.map(v => ({ version: v.version, state: v.isMalware ? 'malware' : v.isSafeHarbour ? 'clean' : 'vulnerable', inRange: true })),
        picks: { safest: top(clean), stable: top(line), latest: top(rows), rolling: top(clean) },
    }
}

// The fixture packages plus axios: what the port serves.
const samplePackages: CuratorPackage[] = [...fixturePackages, axiosPackage()]

export const fixtureFiles: SourceFile[] = [
    {
        path: 'package.json',
        content: [
            '{',
            '  "name": "storefront",',
            '  "version": "3.4.0",',
            '  "private": true,',
            '  "scripts": {',
            '    "build": "next build",',
            '    "test": "vitest"',
            '  },',
            '  "dependencies": {',
            '    "axios": "^1.7.9",',
            '    "classnames": "^2.5.1",',
            '    "event-stream": "3.3.6",',
            '    "express": "^4.18.2",',
            '    "lodash": "4.17.20",',
            '    "next": "^14.1.0",',
            '    "react": "^18.2.0",',
            '    "react-dom": "^18.2.0",',
            '    "zod": "^3.22.4"',
            '  },',
            '  "devDependencies": {',
            '    "typescript": "^5.3.3",',
            '    "vitest": "^1.6.0"',
            '  }',
            '}',
            '',
        ].join('\n'),
    },
    { path: 'requirements.txt', content: ['# Pinned by the platform team', 'django==4.2.1', 'requests==2.28.2', ''].join('\n') },
    {
        path: 'go.mod',
        content: [
            'module github.com/acme/storefront',
            '',
            'go 1.22',
            '',
            'require (',
            '\tgithub.com/gin-gonic/gin v1.9.0',
            '\tgithub.com/redis/go-redis/v9 v9.5.1',
            ')',
            '',
            'require (',
            '\tgolang.org/x/crypto v0.31.0 // indirect',
            '\tgolang.org/x/net v0.17.0 // indirect',
            ')',
            '',
        ].join('\n'),
    },
]

const ECOSYSTEM_OF: Record<string, string> = { 'package.json': 'npm', 'requirements.txt': 'pypi', 'go.mod': 'golang' }

const LOCK_OF: Record<string, { path: string, generator: string } | undefined> = {
    'package.json': { path: 'package-lock.json', generator: 'npm install --package-lock-only' },
    'go.mod': { path: 'go.sum', generator: 'go mod tidy' },
}

const editPackageJson = (content: string, changes: PlanChange[]): string => {
    let out = content
    changes.filter(c => c.method !== 'override').forEach(c => {
        const pkg = samplePackages.find(p => p.key === c.key)
        const prefix = pkg?.prefix ?? ''

        out = out.replace(`"${c.name}": "${prefix}${c.from}"`, `"${c.name}": "${prefix}${c.to}"`)
    })

    const overrides = changes.filter(c => c.method === 'override')
    if (overrides.length) {
        const body = overrides.map((c, i) => `    "${c.name}": "${c.to}"${i < overrides.length - 1 ? ',' : ''}`).join('\n')

        out = out.replace(/\n {2}}\n}\n$/, `\n  },\n  "overrides": {\n${body}\n  }\n}\n`)
    }

    return out
}

const editRequirements = (content: string, changes: PlanChange[]): string => {
    let out = content
    changes.filter(c => c.method !== 'override').forEach(c => {
        out = out.replace(`${c.name}==${c.from}`, `${c.name}==${c.to}`)
    })

    const pins = changes.filter(c => c.method === 'override')
    if (pins.length) out += `\n# Transitive pins, added to fix vulnerabilities\n${pins.map(c => `${c.name}==${c.to}`).join('\n')}\n`

    return out
}

const editGoMod = (content: string, changes: PlanChange[]): string => {
    let out = content
    changes.forEach(c => {
        out = out.replace(`${c.name} ${c.from}`, `${c.name} ${c.to}`)
    })

    return out
}

const editFile = (file: SourceFile, changes: PlanChange[]): string => {
    const mine = changes.filter(c => c.file === file.path)
    if (!mine.length) return file.content
    if (file.path === 'package.json') return editPackageJson(file.content, mine)
    if (file.path === 'requirements.txt') return editRequirements(file.content, mine)
    if (file.path === 'go.mod') return editGoMod(file.content, mine)

    return file.content
}

// A lockfile excerpt: one block per package the manifest names, at the version it would resolve to.
const lockText = (path: string, versions: Map<string, string>): string => {
    if (path === 'package-lock.json') {
        const blocks = [...versions.entries()].map(([name, v]) => [
            `    "node_modules/${name}": {`,
            `      "version": "${v}",`,
            `      "resolved": "https://registry.npmjs.org/${name}/-/${name}-${v}.tgz"`,
            '    },',
        ].join('\n'))

        return ['{', '  "name": "storefront",', '  "lockfileVersion": 3,', '  "packages": {', ...blocks, '  }', '}', ''].join('\n')
    }

    return `${[...versions.entries()].map(([name, v]) => `${name} ${v} h1:sample\n${name} ${v}/go.mod h1:sample`).join('\n')}\n`
}

const versionsFor = (ecosystem: string, changes: PlanChange[]): Map<string, string> => {
    const out = new Map<string, string>()

    samplePackages.filter(p => p.ecosystem === ecosystem).forEach(p => {
        const change = changes.find(c => c.key === p.key)

        out.set(p.name, change ? change.to : p.installed)
    })

    return out
}

/** The edited manifests for a set of changes. Synchronous, so a marketing figure can draw them. */
export const fixtureManifests = (files: readonly SourceFile[], changes: PlanChange[]): CuratorFile[] => files.map(f => ({
    path: f.path,
    kind: 'manifest' as const,
    ecosystem: ECOSYSTEM_OF[f.path] ?? 'unknown',
    original: f.content,
    final: editFile(f, changes),
    note: f.path === 'requirements.txt' ? 'pip has no lockfile. If you compile this file from requirements.in, regenerate it from the .in file instead.' : undefined,
}))

/** The lockfiles generated from those manifests, read only. */
export const fixtureLocks = (manifests: readonly CuratorFile[], changes: PlanChange[]): CuratorFile[] => {
    const locks: CuratorFile[] = []

    manifests.forEach(f => {
        const lock = LOCK_OF[f.path]

        if (!lock) return
        const ecosystem = ECOSYSTEM_OF[f.path]

        locks.push({
            path: lock.path,
            kind: 'lock',
            ecosystem,
            generator: lock.generator,
            original: lockText(lock.path, versionsFor(ecosystem, [])),
            final: lockText(lock.path, versionsFor(ecosystem, changes)),
        })
    })

    return locks
}

// A lockfile the sample "generates" for a manifest that had none.
const generatedLock = (l: LockfileRequest): CuratorFile => ({
    path: lockPathFor(l.manifest, l.manager), kind: 'lock', ecosystem: 'npm', original: '',
    final: `# generated by ${l.manager} for ${l.manifest} (sample)\n`, generator: `${l.manager} lock`,
})

export interface FixtureOptions {

    /** Polls a lock job answers `running` before it is ready. */
    pollsBeforeReady?: number

    /** Offer pull requests. Default true. */
    git?: boolean

    /** Fail the lock job with a resolver conflict. */
    conflict?: boolean

    /** Offer the streaming resolve, one event every this many milliseconds. Off by default. */
    streamMs?: number
}

export const createFixturePort = (options: FixtureOptions = {}): CuratorPort & { shipped: ShipRequest[], refreshed: () => boolean } => {
    const pollsBeforeReady = options.pollsBeforeReady ?? 0
    const plans = new Map<string, { files: CuratorFile[], polls: number, changes: PlanChange[], lockfiles: LockfileRequest[] }>()
    const shipped: ShipRequest[] = []
    let refreshed = false
    let counter = 0

    const packages = (): CuratorPackage[] => samplePackages.map(p => {
        if (!refreshed || p.name !== 'next') return p

        return {
            ...p,
            versions: [...p.versions, { version: '15.4.3', state: 'clean' as const, inRange: true }],
            picks: { ...p.picks, safest: '15.4.3', latest: '15.4.3', rolling: '15.4.3' },
        }
    })

    const resolve = (source: CuratorSource): Promise<ResolveResult> => Promise.resolve({
        files: [
            ...(source.files ?? fixtureFiles).map(f => ({ path: f.path, kind: 'manifest' as const, ecosystem: ECOSYSTEM_OF[f.path] ?? 'unknown', content: f.content })),
            { path: 'package-lock.json', kind: 'lock' as const, ecosystem: 'npm', content: lockText('package-lock.json', versionsFor('npm', [])) },
        ],
        packages: packages(),
        unsupported: [],
        errors: [],
        freshness: { checkedAt: 1792720000000, ecosystems: [{ ecosystem: 'npm', live: true }, { ecosystem: 'pypi', live: true }, { ecosystem: 'golang', live: true }] },
        // The sample repository has package-lock.json; go.mod has no go.sum yet, so the panel offers one.
        lockInference: [
            { manifest: 'package.json', manager: 'npm', from: 'lockfile' as const, options: ['npm', 'pnpm', 'yarn', 'bun'], hasLock: true },
            ...((source.files ?? fixtureFiles).some(f => f.path === 'go.mod') ? [{ manifest: 'go.mod', manager: 'go', from: 'default' as const, options: ['go'], hasLock: false }] : []),
        ],
    })

    // The streaming resolve over the same result: files first, then each declared
    // package with a lookup line, each manifest closed in turn, then done.
    const resolveStream = async (source: CuratorSource, onEvent: (event: Record<string, unknown>) => void): Promise<ResolveResult> => {
        const result = await resolve(source)
        const wait = (): Promise<void> => new Promise(resolve => setTimeout(resolve, options.streamMs))
        const direct = result.packages.filter(p => !p.transitive)

        const manifests = result.files.filter(f => f.kind === 'manifest')
            .map(f => ({ path: f.path, ecosystem: f.ecosystem, directCount: direct.filter(p => p.file === f.path).length }))

        let checked = 0

        onEvent({ type: 'progress', stage: 'read', checked: 0, total: 0 })
        await wait()
        onEvent({ type: 'files', files: result.files, manifests, unsupported: [], total: result.packages.length })
        for (const m of manifests) {
            for (const p of direct.filter(d => d.file === m.path)) {
                await wait()
                checked++
                onEvent({ type: 'lookup', name: p.name, ecosystem: p.ecosystem, outcome: 'ok' })
                onEvent({ type: 'packages', manifest: m.path, packages: [p] })
                onEvent({ type: 'progress', stage: 'lookup', checked, total: result.packages.length })
            }
            onEvent({ type: 'manifest', path: m.path, done: true })
        }
        await wait()
        onEvent({ type: 'done', result })

        return result
    }

    const plan = (files: SourceFile[], changes: PlanChange[], lockfiles: LockfileRequest[] = []): Promise<PlanResult> => {
        counter++

        const planId = `pln_fixture_${counter}`
        const jobId = `job_fixture_${counter}`

        const out = fixtureManifests(files.filter(f => ECOSYSTEM_OF[f.path] !== undefined), changes)

        plans.set(jobId, { files: out, polls: 0, changes, lockfiles })

        return Promise.resolve({ planId, files: out, lock: { jobId, status: 'running' as const } })
    }

    const job = (id: string): Promise<JobResult> => {
        const entry = plans.get(id)
        if (!entry) return Promise.reject(new Error('unknown job'))
        entry.polls++
        if (entry.polls <= pollsBeforeReady) return Promise.resolve({ id, status: 'running', files: [], treeDelta: { moved: [] }, errors: [], durationMs: 0 })
        if (options.conflict) {
            return Promise.resolve({
                id, status: 'failed', files: [], treeDelta: { moved: [] }, durationMs: 1200,
                errors: [{ kind: 'conflict', message: 'react-dom needs react ^18.2.0 but 19.1.0 was chosen', edges: [{ from: 'react-dom 18.2.0', requires: 'react ^18.2.0', got: '19.1.0' }] }],
            })
        }
        
        return Promise.resolve({
            id, status: 'ready', files: [...fixtureLocks(entry.files, entry.changes), ...entry.lockfiles.map(l => generatedLock(l))], durationMs: 4100, errors: [],
            treeDelta: { moved: entry.changes.map(c => ({ name: c.name, from: c.from, to: c.to, reason: c.method === 'override' ? 'override' as const : 'chosen' as const })) },
        })
    }

    // The sample answers like the server: a version it lists is read from its rows,
    // a Go commit resolves to a pseudo-version, anything else is unknown.
    const checkVersion = (ecosystem: string, name: string, version: string): Promise<CheckVersionResult> => {
        const row = samplePackages.find(p => p.name === name)?.versions.find(v => v.version === version)
        const commit = /^[0-9a-f]{7,40}$/.test(version)
        const resolved = (ecosystem === 'golang' && commit) ? `v0.0.0-20260101000000-${version.slice(0, 12)}` : version

        return Promise.resolve({
            version: resolved, resolved: resolved !== version, known: !!row, cleared: row?.state === 'clean',
            vulnerabilityCount: row?.state === 'vulnerable' ? 1 : 0, exploitCount: 0, malware: row?.state === 'malware', endOfLife: false,
            message: row ? '' : 'Not in Vulnesis VDB: the version will be written as you typed it.',
        })
    }

    const refresh = (): Promise<RefreshOutcome> => {
        refreshed = true

        return Promise.resolve({ ecosystems: [{ ecosystem: 'npm', mode: 'live', addedVersions: 1 }, { ecosystem: 'pypi', mode: 'live', addedVersions: 0 }, { ecosystem: 'golang', mode: 'database', addedVersions: 0 }] })
    }

    const work = (): Promise<WorkResult> => Promise.resolve({
        pulls: [
            { number: 482, title: 'Safe Harbour updates', headRef: 'vulnetix/safe-harbour/20261015', baseRef: 'main', author: 'vulnesis[bot]', authorType: 'Bot', draft: true, labels: ['safe-harbour'], updatedAt: 1792000000000, ours: true, matchReasons: ['branch', 'author', 'label'], checks: { failing: 1, pending: 0, passing: 6 } },
            { number: 471, title: 'Bump zod and typescript', headRef: 'deps/zod-ts', baseRef: 'main', author: 'dana-k', authorType: 'User', draft: false, labels: ['dependencies'], updatedAt: 1792400000000, ours: false, matchReasons: [], checks: { failing: 0, pending: 0, passing: 7 } },
        ],
        branches: [{ name: 'vulnetix/safe-harbour/20260930', behind: 41, author: 'vulnesis[bot]', updatedAt: 1790000000000, hasPull: false }],
    })

    const ship = (request: ShipRequest): Promise<ShipResult> => {
        shipped.push(request)

        return Promise.resolve({ pull: { number: request.pullNumber ?? 483, url: 'https://github.com/acme/storefront/pull/483', headRef: request.branch, state: 'open' }, commit: { sha: 'a41c9e2' }, files: ['package.json'] })
    }

    // A sample log for the failing check, shaped like the server's excerpt.
    const checkLog = (checkId: string): Promise<CheckLog> => Promise.resolve({
        checkId, name: 'Lockfile in sync', conclusion: 'failure', kind: 'actions' as const, truncated: false,
        lines: ['npm ci', 'npm ERR! code EUSAGE', 'npm ERR! `npm ci` can only install packages when your package.json and package-lock.json are in sync.', 'npm ERR! Missing: express@4.21.2 from lock file'],
        annotations: [{ path: '.github', level: 'failure', message: 'Process completed with exit code 1.' }],
    })

    const checks = (): Promise<ChecksResult> => Promise.resolve({
        headSha: 'a41c9e2', updatedAt: 1792720000000, summary: { failing: 1, pending: 1, passing: 6 },
        checks: [
            { id: '1', name: 'Lockfile in sync', status: 'failure', detail: 'package-lock.json does not match package.json', url: '', manifestRelated: true },
            { id: '2', name: 'Dependency review', status: 'success', detail: 'No new vulnerable dependencies', url: '', manifestRelated: true },
            { id: '3', name: 'Build and test', status: 'pending', detail: 'Running for 2 minutes', url: '', manifestRelated: true },
            { id: '4', name: 'lint', status: 'success', detail: '', url: '', manifestRelated: false },
        ],
    })

    return {
        resolve, plan, job, refresh, checkVersion,
        ...(options.streamMs !== undefined ? { resolveStream } : {}),
        git: options.git === false ? undefined : { work, ship, checks, checkLog },
        shipped,
        refreshed: () => refreshed,
    }
}

/** How many lines a file has, for quick assertions. */
export const lineCount = (text: string): number => splitLines(text).length
