import { describe, expect, it } from 'vitest'
import type { FactoryLocation, FactoryQuery } from './factory-links'
import {
    factoryConflicts,
    factoryContributor,
    factoryContributors,
    factoryDeliveryDecisions,
    factoryMemory,
    factoryOutcome,
    factoryPeople,
    FACTORY_ROUTES,
    FACTORY_ROUTE_PATHS,
    LEGACY_BELAI_PATHS,
    LEGACY_BELAI_TRANSLATORS,
    factoryAgent,
    factoryAudit,
    factoryBoard,
    factoryBudgets,
    factoryCheckpoints,
    factoryCockpit,
    factoryEvents,
    factoryEventsAround,
    factoryFilterFromQuery,
    factoryFactChips,
    factoryFilterQuery,
    factoryRepos,
    factoryRun,
    factoryRuns,
    factorySession,
    factorySettings,
    factoryTemplates,
    factoryTrust,
    factoryUrl,
    factoryWorkflows,
    factoryWorkforce,
    isLegacyBelaiPath,
    isVulnId,
    vulnLink,
    legacyAgentsToFactory,
    legacyCrewToFactory,
    legacyKanbanConflictsToFactory,
    legacyKanbanGithubToFactory,
    legacyKanbanListsToFactory,
    legacyKanbanToFactory,
    legacyKanbanTriageToFactory,
    legacyOverviewToFactory,
    legacyProjectSettingsToFactory,
    legacySessionToFactory,
    legacySessionsToFactory,
    translateLegacyBelaiPath,
} from './factory-links'

describe('the factory route list', () => {
    it('is exactly the twenty-three pages, in nav order', () => {
        expect(FACTORY_ROUTE_PATHS).toEqual([
            '/resolve/factory',
            '/resolve/factory-events',
            '/resolve/factory-board',
            '/resolve/factory-checkpoints',
            '/resolve/factory-workforce',
            '/resolve/factory-agent',
            '/resolve/factory-session',
            '/resolve/factory-workflows',
            '/resolve/factory-templates',
            '/resolve/factory-runs',
            '/resolve/factory-run',
            '/resolve/factory-repos',
            '/resolve/factory-budgets',
            '/resolve/factory-trust',
            '/resolve/factory-audit',
            '/resolve/factory-settings',
            '/resolve/factory-memory',
            '/resolve/factory-conflicts',
            '/resolve/factory-delivery-decisions',
            '/resolve/factory-people',
            '/resolve/factory-contributors',
            '/resolve/factory-contributor',
            '/resolve/factory-outcome',
        ])
    })

    it('has no path twice', () => {
        expect(new Set(FACTORY_ROUTE_PATHS).size).toBe(FACTORY_ROUTE_PATHS.length)
    })
})

describe('route builders', () => {
    it('opens agent memory on one scope, or on every note', () => {
        expect(factoryMemory()).toEqual({ path: '/resolve/factory-memory', query: {} })
        expect(factoryMemory({ scope: 'repo', key: 'acme/api', q: 'lease' }).query).toEqual({ scope: 'repo', key: 'acme/api', q: 'lease' })
        expect(factoryMemory({ key: 'dropped without a scope' }).query).toEqual({})
    })

    it('opens Checkpoints on some kinds, a repository, a search or one row', () => {
        expect(factoryCheckpoints()).toEqual({ path: FACTORY_ROUTES.checkpoints, query: {} })
        expect(factoryCheckpoints({ kind: ['pr_draft', 'pr_ready'], repo: 'acme/api', q: 'lease' }).query).toEqual({ kind: 'pr_draft,pr_ready', repo: 'acme/api', q: 'lease' })
        expect(factoryCheckpoints({ kind: [] }).query).toEqual({})
        expect(factoryUrl(factoryCheckpoints({ c: 'pr:acme/api#12' }))).toBe('/resolve/factory-checkpoints?c=pr%3Aacme%2Fapi%2312')
    })

    it('build the bare path when given nothing', () => {
        expect(factoryCockpit()).toEqual({ path: '/resolve/factory', query: {} })
        expect(factoryTemplates().path).toBe(FACTORY_ROUTES.templates)
        expect(factoryTrust().path).toBe(FACTORY_ROUTES.trust)
        expect(factoryBudgets().path).toBe(FACTORY_ROUTES.budgets)
        expect(factoryAudit().path).toBe(FACTORY_ROUTES.audit)
        expect(factorySettings().path).toBe(FACTORY_ROUTES.settings)
        expect(factoryRepos().path).toBe(FACTORY_ROUTES.repos)
        expect(factoryWorkflows().path).toBe(FACTORY_ROUTES.workflows)
    })

    it('carry each page\'s own query', () => {
        expect(factoryCockpit({ tab: 'fleet' }).query).toEqual({ tab: 'fleet' })
        expect(factoryBoard({ tab: 'triage' }).query).toEqual({ tab: 'triage' })
        expect(factoryBoard({ card: 'K-7f21' }).query).toEqual({ card: 'K-7f21' })
        expect(factoryWorkforce({ tab: 'crews', crew: 'belai:security' }).query).toEqual({ tab: 'crews', crew: 'belai:security' })
        expect(factoryWorkforce({ tab: 'agents', agent: 'patcher' }).query).toEqual({ tab: 'agents', agent: 'patcher' })
        expect(factorySession({ id: 's1', tab: 'thread' }).query).toEqual({ id: 's1', tab: 'thread' })
        expect(factoryWorkflows({ origin: 'defaults' }).query).toEqual({ origin: 'defaults' })
        expect(factoryWorkflows({ id: 'sys-ci-fix', origin: 'defaults' }).query).toEqual({ id: 'sys-ci-fix' })
        expect(factoryWorkflows({ id: 'w1', view: 'schedules' }).query).toEqual({ id: 'w1', view: 'schedules' })
        expect(factoryWorkflows({ from: 'event', event: 'check_run.completed' }).query).toEqual({ from: 'event', event: 'check_run.completed' })
        expect(factoryWorkflows({ event: 'push' }).query).toEqual({})
        expect(factoryTemplates({ q: 'ci', id: 'failure-explainer' }).query).toEqual({ q: 'ci', id: 'failure-explainer' })
        expect(factoryBoard({ tab: 'review', label: 'sf:package-review' }).query).toEqual({ tab: 'review', label: 'sf:package-review' })
        expect(factoryRuns({ tab: 'runs' }).query).toEqual({ tab: 'runs' })
        expect(factoryRun('run_8812')).toEqual({ path: '/resolve/factory-run', query: { id: 'run_8812' } })
        expect(factoryRepos({ section: 'mirroring', project: 'p1' }).query).toEqual({ section: 'mirroring', project: 'p1' })
        expect(factoryBudgets({ range: '30d' }).query).toEqual({ range: '30d' })
        expect(factoryAudit({ kind: 'session' }).query).toEqual({ kind: 'session' })
        expect(factorySettings({ section: 'projects', host: 'h1', dir: '/src/app' }).query)
            .toEqual({ section: 'projects', host: 'h1', dir: '/src/app' })
    })

    it('open the agent builder on a new agent unless told to edit one', () => {
        expect(factoryAgent().query).toEqual({ new: '1' })
        expect(factoryAgent({ new: true, from: 'lib-1' }).query).toEqual({ new: '1', from: 'lib-1' })
        expect(factoryAgent({ edit: 'belai:verifier' }).query).toEqual({ edit: 'belai:verifier' })
        expect(factoryAgent({ edit: 'belai:verifier', new: true }).query).toEqual({ edit: 'belai:verifier' })
    })

    it('leave out keys that make no sense together', () => {
        expect(factoryBoard({ cardTab: 'github' }).query).toEqual({})
        expect(factoryBoard({ card: 'K-1', cardTab: 'github' }).query).toEqual({ card: 'K-1', cardTab: 'github' })
        expect(factoryBoard({ tab: 'conflicts', conflict: 'c-1' }).query).toEqual({ tab: 'conflicts', conflict: 'c-1' })
        expect(factoryBoard({ tab: 'triage', cause: 'blocked' }).query).toEqual({ tab: 'triage', cause: 'blocked' })
        expect(factorySession({ id: 's1', share: true }).query).toEqual({ id: 's1', share: '1' })
        expect(factoryWorkflows({ new: true }).query).toEqual({ new: '1' })
        expect(factoryWorkflows({ id: 'w1', new: true }).query).toEqual({ id: 'w1' })
        expect(factorySession({ id: 's1', crew: 'c' }).query).toEqual({ id: 's1' })
        expect(factorySession({ tab: 'thread', crew: 'c' }).query).toEqual({ tab: 'thread', crew: 'c' })
        expect(factoryRuns({ tab: 'runs', source: 'cloud' }).query).toEqual({ tab: 'runs' })
        expect(factoryRuns({ tab: 'sessions', source: 'cloud' }).query).toEqual({ tab: 'sessions', source: 'cloud' })
    })

    it('drop empty values', () => {
        expect(factoryBoard({ tab: undefined, card: '' }).query).toEqual({})
    })

    it('write a location as a href, encoding values', () => {
        expect(factoryUrl(factoryCockpit())).toBe('/resolve/factory')
        expect(factoryUrl(factoryBoard({ tab: 'triage' }))).toBe('/resolve/factory-board?tab=triage')
        expect(factoryUrl(factorySettings({ section: 'projects', host: 'h 1', dir: '/src/a&b' })))
            .toBe('/resolve/factory-settings?section=projects&host=h+1&dir=%2Fsrc%2Fa%26b')
    })
})

describe('event stream links', () => {
    it('arrive pre-filtered with the context they came from', () => {
        expect(factoryEvents({ run: 'run_8812' })).toEqual({ path: '/resolve/factory-events', query: { run: 'run_8812' } })
        expect(factoryUrl(factoryEvents({ card: 'K-7f21' }))).toBe('/resolve/factory-events?card=K-7f21')
    })

    it('join a list with commas and drop empties and repeats', () => {
        expect(factoryEvents({ kind: ['egress', 'pkg-fw', 'ai-fw', 'egress', ' '] }).query).toEqual({ kind: 'egress,pkg-fw,ai-fw' })
    })

    it('are the bare page with no filter', () => {
        expect(factoryEvents()).toEqual({ path: '/resolve/factory-events', query: {} })
        expect(factoryEvents({ kind: [] }).query).toEqual({})
    })

    it('cover every key the stream filters on', () => {
        const all = { kind: 'a', src: 'webhook', run: 'r', card: 'c', agent: 'ag', crew: 'cr', repo: 'rp', host: 'h', wf: 'w' }

        expect(factoryFilterQuery(all)).toEqual(all)
    })

    it('read back into the filter the page started from', () => {
        const filter = { kind: ['egress', 'pkg-fw'], run: ['run_1'], repo: ['payments-api'] }
        const query = factoryEvents(filter).query

        expect(factoryFilterFromQuery(query)).toEqual(filter)
    })

    it('ignore query keys that are not filters', () => {
        expect(factoryFilterFromQuery({ run: 'r1', range: '7d', utm: 'x' })).toEqual({ run: ['r1'] })
    })

    it('drops a kind, src or needs value the API would answer 400 to, and keeps the valid ones', () => {
        expect(factoryFilterFromQuery({ kind: 'egress,foo,pkg-fw' })).toEqual({ kind: ['egress', 'pkg-fw'] })
        expect(factoryFilterFromQuery({ kind: 'foo' })).toEqual({})
        expect(factoryFilterFromQuery({ kind: 'a2a,setting' })).toEqual({ kind: ['a2a', 'setting'] })
        expect(factoryFilterFromQuery({ src: 'mirror,bogus' })).toEqual({ src: ['mirror'] })
        expect(factoryFilterFromQuery({ needs: 'anyone' })).toEqual({})
        expect(factoryFilterFromQuery({ needs: 'human', run: 'free-text-is-fine' })).toEqual({ needs: ['human'], run: ['free-text-is-fine'] })
    })
})

type Case = [name: string, from: string, query: FactoryQuery, to: string, expected: Record<string, unknown>]

const CASES: Case[] = [
    // overview
    ['overview', '/resolve/belai-overview', {}, '/resolve/factory', {}],
    ['overview keeps nothing it was not given', '/resolve/belai-overview', { range: '30d' }, '/resolve/factory', { range: '30d' }],
    ['overview with a known cockpit tab', '/resolve/belai-overview', { tab: 'health' }, '/resolve/factory', { tab: 'health' }],
    ['overview with an unknown tab', '/resolve/belai-overview', { tab: 'nope' }, '/resolve/factory', {}],

    // kanban
    ['kanban', '/resolve/belai-kanban', {}, '/resolve/factory-board', {}],
    ['kanban card', '/resolve/belai-kanban', { card: 'K-7f21' }, '/resolve/factory-board', { card: 'K-7f21' }],
    ['kanban card on the sessions tab', '/resolve/belai-kanban', { card: 'K-7f21', tab: 'sessions' }, '/resolve/factory-board', { card: 'K-7f21', cardTab: 'sessions' }],
    ['kanban card on the github tab', '/resolve/belai-kanban', { card: 'K-7f21', tab: 'github' }, '/resolve/factory-board', { card: 'K-7f21', cardTab: 'github' }],
    ['kanban card on a tab that was the default', '/resolve/belai-kanban', { card: 'K-7f21', tab: 'history' }, '/resolve/factory-board', { card: 'K-7f21' }],
    ['kanban tab with no card', '/resolve/belai-kanban', { tab: 'github' }, '/resolve/factory-board', {}],

    // kanban sub-pages
    ['lists default', '/resolve/belai-kanban-lists', {}, '/resolve/factory-board', { tab: 'review' }],
    ['lists review', '/resolve/belai-kanban-lists', { list: 'review' }, '/resolve/factory-board', { tab: 'review' }],
    ['lists backlog', '/resolve/belai-kanban-lists', { list: 'backlog' }, '/resolve/factory-board', { tab: 'backlog' }],
    ['lists done', '/resolve/belai-kanban-lists', { list: 'done' }, '/resolve/factory-board', { tab: 'done' }],
    ['lists unknown', '/resolve/belai-kanban-lists', { list: 'blocked' }, '/resolve/factory-board', { tab: 'review' }],
    ['triage', '/resolve/belai-kanban-triage', {}, '/resolve/factory-board', { tab: 'triage' }],
    ['triage by cause', '/resolve/belai-kanban-triage', { cause: 'no-agent' }, '/resolve/factory-board', { tab: 'triage', cause: 'no-agent' }],
    ['conflicts', '/resolve/belai-kanban-conflicts', {}, '/resolve/factory-board', { tab: 'conflicts' }],
    ['conflict by id', '/resolve/belai-kanban-conflicts', { conflict: 'c-9' }, '/resolve/factory-board', { tab: 'conflicts', conflict: 'c-9' }],
    ['github sync', '/resolve/belai-kanban-github', {}, '/resolve/factory-repos', { section: 'mirroring' }],
    ['github sync for a project', '/resolve/belai-kanban-github', { project: 'p-1' }, '/resolve/factory-repos', { section: 'mirroring', project: 'p-1' }],

    // agents
    ['agents', '/resolve/belai-agents', {}, '/resolve/factory-workforce', { tab: 'agents' }],
    ['agents overview', '/resolve/belai-agents', { tab: 'overview' }, '/resolve/factory-workforce', { tab: 'agents' }],
    ['agents tab', '/resolve/belai-agents', { tab: 'agents' }, '/resolve/factory-workforce', { tab: 'agents' }],
    ['agents with a selected agent', '/resolve/belai-agents', { agent: 'patcher' }, '/resolve/factory-workforce', { tab: 'agents', agent: 'patcher' }],
    ['agents tab with a selected agent', '/resolve/belai-agents', { tab: 'agents', agent: 'patcher' }, '/resolve/factory-workforce', { tab: 'agents', agent: 'patcher' }],
    ['crews tab', '/resolve/belai-agents', { tab: 'crews' }, '/resolve/factory-workforce', { tab: 'crews' }],
    ['crews tab with a crew', '/resolve/belai-agents', { tab: 'crews', crew: 'belai:security' }, '/resolve/factory-workforce', { tab: 'crews', crew: 'belai:security' }],
    ['crew with no tab', '/resolve/belai-agents', { crew: 'belai:security' }, '/resolve/factory-workforce', { tab: 'crews', crew: 'belai:security' }],
    ['agents scheduled tab', '/resolve/belai-agents', { tab: 'scheduled' }, '/resolve/factory-workflows', { view: 'schedules' }],
    ['agents scheduled view', '/resolve/belai-agents', { tab: 'agents', view: 'scheduled' }, '/resolve/factory-workflows', { view: 'schedules' }],
    ['agents library tab', '/resolve/belai-agents', { tab: 'library' }, '/resolve/belai-library', { tab: 'agents' }],
    ['agents library view', '/resolve/belai-agents', { tab: 'agents', view: 'library' }, '/resolve/belai-library', { tab: 'agents' }],
    ['agents statistics', '/resolve/belai-agents', { tab: 'statistics' }, '/resolve/factory-budgets', {}],
    ['agents statistics keeps its range', '/resolve/belai-agents', { tab: 'statistics', range: '90d' }, '/resolve/factory-budgets', { range: '90d' }],
    ['agents audit', '/resolve/belai-agents', { tab: 'audit' }, '/resolve/factory-audit', {}],
    ['agent builder, new', '/resolve/belai-agents', { new: '1' }, '/resolve/factory-agent', { new: '1' }],
    ['agent builder, new from the library', '/resolve/belai-agents', { new: '1', from: 'lib-7' }, '/resolve/factory-agent', { new: '1', from: 'lib-7' }],
    ['agent builder, edit', '/resolve/belai-agents', { edit: 'belai:verifier' }, '/resolve/factory-agent', { edit: 'belai:verifier' }],
    ['agent builder, edit wins over new', '/resolve/belai-agents', { new: '1', edit: 'belai:verifier' }, '/resolve/factory-agent', { edit: 'belai:verifier' }],
    ['agent builder drops page state', '/resolve/belai-agents', { new: '1', tab: 'crews', view: 'library' }, '/resolve/factory-agent', { new: '1' }],
    ['new that is not 1 is not a builder', '/resolve/belai-agents', { new: '0' }, '/resolve/factory-workforce', { tab: 'agents' }],
    ['agent-creator is agents', '/resolve/belai-agent-creator', { edit: 'x' }, '/resolve/factory-agent', { edit: 'x' }],
    ['agent-creator with no query', '/resolve/belai-agent-creator', {}, '/resolve/factory-workforce', { tab: 'agents' }],

    // crew thread
    ['crew thread', '/resolve/belai-crew', { name: 'belai:security' }, '/resolve/factory-session', { tab: 'thread', crew: 'belai:security' }],
    ['crew with no name', '/resolve/belai-crew', {}, '/resolve/factory-workforce', { tab: 'crews' }],

    // sessions
    ['sessions', '/resolve/belai-sessions', {}, '/resolve/factory-runs', { tab: 'sessions' }],
    ['sessions overview', '/resolve/belai-sessions', { tab: 'overview' }, '/resolve/factory-runs', { tab: 'sessions' }],
    ['sessions, workers', '/resolve/belai-sessions', { tab: 'workers' }, '/resolve/factory-runs', { tab: 'sessions', source: 'worker' }],
    ['sessions, self-hosted', '/resolve/belai-sessions', { tab: 'cloud' }, '/resolve/factory-runs', { tab: 'sessions', source: 'cloud' }],
    ['sessions, sandbox', '/resolve/belai-sessions', { tab: 'sandbox' }, '/resolve/factory-runs', { tab: 'sessions', source: 'sandbox' }],
    ['sessions, tui', '/resolve/belai-sessions', { tab: 'tui' }, '/resolve/factory-runs', { tab: 'sessions', source: 'tui' }],
    ['sessions, acp', '/resolve/belai-sessions', { tab: 'acp' }, '/resolve/factory-runs', { tab: 'sessions', source: 'acp' }],
    ['sessions, statistics', '/resolve/belai-sessions', { tab: 'statistics' }, '/resolve/factory-budgets', {}],
    ['sessions, audit', '/resolve/belai-sessions', { tab: 'audit' }, '/resolve/factory-audit', { kind: 'session' }],
    ['sessions, the History page\'s ended list', '/resolve/belai-sessions', { tab: 'sessions' }, '/resolve/factory-audit', { kind: 'session' }],
    ['sessions, detail beside the list', '/resolve/belai-sessions', { tab: 'cloud', session: 's-1' }, '/resolve/factory-runs', { tab: 'sessions', source: 'cloud', session: 's-1' }],
    ['sessions, with /tmp and a range', '/resolve/belai-sessions', { tmp: '1', range: '7d' }, '/resolve/factory-runs', { tab: 'sessions', tmp: '1', range: '7d' }],
    ['sessions, unknown tab', '/resolve/belai-sessions', { tab: 'nope' }, '/resolve/factory-runs', { tab: 'sessions' }],

    // session
    ['session', '/resolve/belai-session', { id: 's-1' }, '/resolve/factory-session', { id: 's-1' }],
    ['session keeps the share dialog flag', '/resolve/belai-session', { id: 's-1', share: '1' }, '/resolve/factory-session', { id: 's-1', share: '1' }],
    ['session with no id', '/resolve/belai-session', {}, '/resolve/factory-runs', { tab: 'sessions' }],

    // project settings
    ['project settings', '/resolve/belai-project-settings', { host: 'h-1', dir: '/src/app' }, '/resolve/factory-settings', { section: 'projects', host: 'h-1', dir: '/src/app' }],
    ['project settings with nothing', '/resolve/belai-project-settings', {}, '/resolve/factory-settings', { section: 'projects' }],
]

describe('retired Belai links', () => {
    it.each(CASES)('%s', (_name, from, query, path, expected) => {
        const got = translateLegacyBelaiPath(from, query)

        expect(got).toEqual({ path, query: expected })
    })

    it('calls the translator of each path (the table above uses the dispatcher)', () => {
        expect(legacyOverviewToFactory({}).path).toBe('/resolve/factory')
        expect(legacyKanbanToFactory({ card: 'K-1' }).query).toEqual({ card: 'K-1' })
        expect(legacyKanbanListsToFactory({ list: 'done' }).query).toEqual({ tab: 'done' })
        expect(legacyKanbanTriageToFactory({}).query).toEqual({ tab: 'triage' })
        expect(legacyKanbanConflictsToFactory({}).query).toEqual({ tab: 'conflicts' })
        expect(legacyKanbanGithubToFactory({}).path).toBe('/resolve/factory-repos')
        expect(legacyAgentsToFactory({}).path).toBe('/resolve/factory-workforce')
        expect(legacyCrewToFactory({ name: 'c' }).path).toBe('/resolve/factory-session')
        expect(legacySessionsToFactory({}).path).toBe('/resolve/factory-runs')
        expect(legacySessionToFactory({ id: 'x' }).path).toBe('/resolve/factory-session')
        expect(legacyProjectSettingsToFactory({}).path).toBe('/resolve/factory-settings')
    })

    it('has a translator for every retired path and no other', () => {
        expect(Object.keys(LEGACY_BELAI_TRANSLATORS).sort()).toEqual([...LEGACY_BELAI_PATHS].sort())
    })

    it('covers the paths the plan retires', () => {
        expect([...LEGACY_BELAI_PATHS].sort()).toEqual([
            '/resolve/belai-agent-creator',
            '/resolve/belai-agents',
            '/resolve/belai-crew',
            '/resolve/belai-kanban',
            '/resolve/belai-kanban-conflicts',
            '/resolve/belai-kanban-github',
            '/resolve/belai-kanban-lists',
            '/resolve/belai-kanban-triage',
            '/resolve/belai-overview',
            '/resolve/belai-project-settings',
            '/resolve/belai-session',
            '/resolve/belai-sessions',
        ])
    })

    it('leaves the pages that stay under Configuration alone', () => {
        for (const stays of ['/resolve/belai-hosts', '/resolve/belai-library', '/resolve/belai-sandboxes', '/resolve/belai-skills']) {
            expect(isLegacyBelaiPath(stays)).toBe(false)
            expect(translateLegacyBelaiPath(stays, {})).toBeNull()
        }
    })

    it('tolerates a trailing slash', () => {
        expect(translateLegacyBelaiPath('/resolve/belai-kanban/', { card: 'K-1' })?.path).toBe('/resolve/factory-board')
    })

    it('never lands on a retired path, so a redirect cannot loop', () => {
        const live = new Set<string>([...FACTORY_ROUTE_PATHS, '/resolve/belai-library'])

        for (const [, from, query, path] of CASES) {
            expect(isLegacyBelaiPath(path), `${from} -> ${path}`).toBe(false)
            expect(live.has(path), `${from} -> ${path}`).toBe(true)
        }
        for (const path of LEGACY_BELAI_PATHS) {
            const got = LEGACY_BELAI_TRANSLATORS[path]({})

            expect(live.has(got.path), `${path} -> ${got.path}`).toBe(true)
        }
    })

    it('writes the emailed links the Go emitters still produce', () => {
        const href = (path: string, query: FactoryQuery): string => factoryUrl(translateLegacyBelaiPath(path, query)!)

        expect(href('/resolve/belai-kanban', { card: 'K-7f21' })).toBe('/resolve/factory-board?card=K-7f21')
        expect(href('/resolve/belai-kanban-github', { project: 'p1' })).toBe('/resolve/factory-repos?section=mirroring&project=p1')
        expect(href('/resolve/belai-kanban-conflicts', { conflict: 'c1' })).toBe('/resolve/factory-board?tab=conflicts&conflict=c1')
        expect(href('/resolve/belai-session', { id: 's1' })).toBe('/resolve/factory-session?id=s1')
    })

    it('carries a repeated key and a bare flag through untouched', () => {
        const got = translateLegacyBelaiPath('/resolve/belai-session', { id: 's1', share: null, tag: ['a', 'b'] })

        expect(got?.query).toEqual({ id: 's1', share: null, tag: ['a', 'b'] })
    })

    it('reads the first value of a repeated key', () => {
        expect(translateLegacyBelaiPath('/resolve/belai-kanban', { card: ['K-1', 'K-2'] })?.query).toEqual({ card: 'K-1' })
    })

    it('ignores an undefined key', () => {
        expect(translateLegacyBelaiPath('/resolve/belai-kanban', { card: undefined, range: undefined })?.query).toEqual({})
    })

    it('does not mutate the query it was given', () => {
        const query = Object.freeze({ card: 'K-1', tab: 'github' })

        expect(() => translateLegacyBelaiPath('/resolve/belai-kanban', query)).not.toThrow()
        expect(query).toEqual({ card: 'K-1', tab: 'github' })
    })
})

describe('the events and audit filters of the observe pages', () => {
    it('carries the subject keys and needs=human', () => {
        expect(factoryEvents({ session: 's1', node: 'n3', step: 'st_4', budget: 'wf:nightly', needs: 'human' }).query).toEqual({
            session: 's1', budget: 'wf:nightly', node: 'n3', step: 'st_4', needs: 'human',
        })
        expect(factoryFilterFromQuery({ needs: 'human', session: 's1' })).toEqual({ session: ['s1'], needs: ['human'] })
    })

    it('opens the stream around an audit entry', () => {
        expect(factoryEventsAround('sha256:9f1c')).toEqual({ path: '/resolve/factory-events', query: { around: 'sha256:9f1c' } })
        expect(factoryEventsAround(48113).query).toEqual({ around: '48113' })
    })

    it('builds an audit link from every filter and drops the empty ones', () => {
        expect(factoryAudit({ kind: 'decision', vuln: 'CVE-2026-1', tmp: true, q: '' })).toEqual({
            path: '/resolve/factory-audit',
            query: { kind: 'decision', vuln: 'CVE-2026-1', tmp: '1' },
        })
    })

    it('keeps the cockpit scope and range', () => {
        expect(factoryCockpit({ tab: 'fleet', scope: 'all', range: '7d' }).query).toEqual({ tab: 'fleet', scope: 'all', range: '7d' })
    })
})

describe('fact filters', () => {
    it('carries fact pairs as one comma list on the events link', () => {
        expect(factoryEvents({ fact: ['vuln:CVE-2021-44228', 'model:m1'] })).toEqual({ path: '/resolve/factory-events', query: { fact: 'vuln:CVE-2021-44228,model:m1' } })
    })

    it('reads them back, dropping what the event pages may not send', () => {
        expect(factoryFilterFromQuery({ fact: 'vuln:CVE-2021-44228,file.read:a.go,nope:x,command:git,host:laptop' }).fact).toEqual(['vuln:CVE-2021-44228', 'host:laptop'])
        expect(factoryFilterFromQuery({ fact: 'file.write:a.go' }).fact).toBeUndefined()
        expect(factoryFilterFromQuery({ fact: Array.from({ length: 9 }, (_, i) => `host:h${i}`).join(',') }).fact).toHaveLength(5)
    })

    it('builds the runs and audit links from chips', () => {
        const chips = [{ kind: 'vuln', value: 'CVE-2021-44228' }, { kind: 'file.read', value: 'a.go' }]

        expect(factoryRuns({ tab: 'sessions', fact: chips }).query).toEqual({ tab: 'sessions', fact: 'vuln:CVE-2021-44228,file.read:a.go' })
        expect(factoryAudit({ fact: [chips[0]] }).query).toEqual({ fact: 'vuln:CVE-2021-44228' })
        expect(factoryFactChips({ fact: 'vuln:CVE-2021-44228,file.read:a.go' })).toEqual(chips)
    })

    it('keeps the cockpit Runs on axis', () => {
        expect(factoryCockpit({ tab: 'fleet', by: 'mode' }).query).toEqual({ tab: 'fleet', by: 'mode' })
        expect(factoryCockpit({ by: undefined }).query).toEqual({})
    })

    it('exports the one vulnerability link builder', () => {
        expect(vulnLink('GO-2026-4918')).toEqual({ path: '/vuln/GO-2026-4918', query: {} })
        expect(isVulnId('GO-2026-4918')).toBe(true)
        expect(isVulnId('go-2026-4918')).toBe(false)
        expect(factoryUrl(vulnLink('RHSA-2024:1234') as FactoryLocation)).toBe('/vuln/RHSA-2024%3A1234')
    })
})

describe('the conflict editor link', () => {
    it('names the repository and the pull request', () => {
        expect(factoryConflicts({ repo: 'acme/api', pr: 12 })).toEqual({ path: '/resolve/factory-conflicts', query: { repo: 'acme/api', pr: '12' } })
        expect(factoryUrl(factoryConflicts({ repo: 'acme/api', pr: 12 }))).toBe('/resolve/factory-conflicts?repo=acme%2Fapi&pr=12')
    })

    it('drops a pull request number that has no repository, and is the bare page with neither', () => {
        expect(factoryConflicts({ pr: 12 }).query).toEqual({})
        expect(factoryConflicts()).toEqual({ path: '/resolve/factory-conflicts', query: {} })
    })
})

describe('the delivery links', () => {
    it('opens the decisions and people pages on a range, and leaves the range out when there is none', () => {
        expect(factoryDeliveryDecisions()).toEqual({ path: '/resolve/factory-delivery-decisions', query: {} })
        expect(factoryDeliveryDecisions({ range: '7d' })).toEqual({ path: '/resolve/factory-delivery-decisions', query: { range: '7d' } })
        expect(factoryPeople({ range: '90d' })).toEqual({ path: '/resolve/factory-people', query: { range: '90d' } })
        expect(factoryUrl(factoryPeople())).toBe('/resolve/factory-people')
        expect(factoryPeople({ range: '30d' })).toEqual({ path: '/resolve/factory-people', query: {} })
        expect(factoryContributor({ id: 'u1', range: '30d' })).toEqual({ path: '/resolve/factory-contributor', query: { id: 'u1' } })
        expect(factoryContributors({ range: '30d', q: 'a' })).toEqual({ path: '/resolve/factory-contributors', query: { q: 'a' } })
    })

    it('opens the contributors on a range, a search and a scope', () => {
        expect(factoryContributors()).toEqual({ path: '/resolve/factory-contributors', query: {} })
        expect(factoryContributors({ range: '7d', q: 'sam', scope: 'internal' })).toEqual({ path: '/resolve/factory-contributors', query: { range: '7d', q: 'sam', scope: 'internal' } })
    })

    it('opens one contributor by key, and keeps the range and part only with a key', () => {
        expect(factoryContributor({ id: 'u-sam-o', range: '7d', part: 'decided' })).toEqual({ path: '/resolve/factory-contributor', query: { id: 'u-sam-o', range: '7d', part: 'decided' } })
        expect(factoryContributor({ range: '7d', part: 'signed' })).toEqual({ path: '/resolve/factory-contributor', query: {} })
    })

    it('opens one outcome by its key and encodes it in the URL', () => {
        expect(factoryOutcome('pr:acme/api#212')).toEqual({ path: '/resolve/factory-outcome', query: { id: 'pr:acme/api#212' } })
        expect(factoryUrl(factoryOutcome('pr:acme/api#212'))).toBe('/resolve/factory-outcome?id=pr%3Aacme%2Fapi%23212')
        expect(factoryUrl(factoryOutcome('card:3f2a1c'))).toBe('/resolve/factory-outcome?id=card%3A3f2a1c')
    })

    it('names the cockpit sections, Delivery last', () => {
        expect(factoryCockpit({ tab: 'delivery' })).toEqual({ path: '/resolve/factory', query: { tab: 'delivery' } })
    })
})
