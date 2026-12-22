import type { VdbCommand, VdbCommandName } from '@/stores/vdb-console'

/**
 * What `useVdbApi().dispatchCommand` should do for a parsed VDB console
 * command, decided without any I/O so it can be tested on its own.
 *
 * - `search`: run the native text search (`searchVulns`), which has its own
 *   vulnerability then package fallback.
 * - `request`: a single `GET` to the VDB API proxy.
 * - `usage`: the command is missing an argument; nothing is requested.
 * - `unknown`: the command name has no handler.
 */
export type VdbDispatchPlan =
    | { kind: 'search'; query: string }
    | { kind: 'request'; method: 'GET'; path: string; params?: Record<string, string> }
    | { kind: 'usage'; error: string; message: string }
    | { kind: 'unknown'; error: string }

type Handler = (command: VdbCommand) => VdbDispatchPlan

const SCORECARD_VULN_ID_RE = /^(CVE|GHSA|PYSEC|GO|OSV|RUSTSEC)-/i

const get = (path: string, params?: Record<string, string>): VdbDispatchPlan => (
    params ? { kind: 'request', method: 'GET', path, params } : { kind: 'request', method: 'GET', path }
)

const vulnPath = (id: string | undefined, suffix = ''): string => {
    // `encodeURIComponent(undefined)` is "undefined"; the executors validate
    // arguments before dispatching, so this only matches the old behaviour.
    return `${encodeURIComponent(id as string)}${suffix}`
}

/** Copy the named flags that are set, or return undefined when none are. */
const pickFlags = (flags: Record<string, string>, names: string[]): Record<string, string> | undefined => {
    const params: Record<string, string> = {}
    for (const name of names) {
        if (flags[name]) params[name] = flags[name]
    }

    return Object.keys(params).length ? params : undefined
}

// One handler per registered command. Typed as a full Record so adding a name
// to `VdbCommandName` without a handler fails the type check.
const HANDLERS: Record<VdbCommandName, Handler> = {
    'search': command => ({ kind: 'search', query: command.args.join(' ') }),
    'vuln': command => get(`/v1/vuln/${vulnPath(command.args[0])}`),
    'exploits': command => {
        if (command.subcommand === 'sources') return get('/v1/exploit-sources')
        if (command.subcommand === 'types') return get('/v1/exploit-types')
        if (command.subcommand === 'search') {
            const params: Record<string, string> = {}
            if (command.args[0]) params.q = command.args[0]
            Object.assign(params, command.flags)

            return get('/v1/exploits', params)
        }

        return get(`/v1/exploits/${vulnPath(command.args[0])}`)
    },
    'fixes': command => {
        if (command.subcommand === 'distributions') return get('/v1/fix-distributions')

        return get(`/v2/vuln/${vulnPath(command.args[0], '/remediation-plan')}`)
    },
    'timeline': command => get(
        `/v2/vuln/${vulnPath(command.args[0], '/timeline')}`,
        pickFlags(command.flags, ['include', 'exclude', 'dates', 'scores_limit']),
    ),
    'snort-rules': command => get(`/v2/vuln/${vulnPath(command.args[0], '/snort-rules')}`),
    'yara-rules': command => get(`/v2/vuln/${vulnPath(command.args[0], '/yara-rules')}`),
    'packages': command => {
        const query = command.args[0]
        if (!query) {
            return { kind: 'usage', error: 'Usage: packages search <query>', message: 'Missing search query. Usage: packages search <query>' }
        }

        return get('/v1/packages/search', { q: query, ...pickFlags(command.flags, ['ecosystem', 'limit', 'offset']) })
    },
    'scorecard': command => {
        const arg = command.args[0]
        if (command.subcommand === 'search') {
            if (!arg) {
                return { kind: 'usage', error: 'Usage: scorecard search <query>', message: 'Missing search query. Usage: scorecard search <query>' }
            }

            return get('/v2/scorecard/search', { q: arg })
        }
        if (!arg) {
            return { kind: 'usage', error: 'Usage: scorecard <vuln-id | repo-query>', message: 'Missing argument. Usage: scorecard <vuln-id | repo-query>' }
        }

        // A CVE/GHSA/PYSEC-style ID is a per-vuln lookup; anything else searches by repository.
        if (SCORECARD_VULN_ID_RE.test(arg)) return get(`/v2/vuln/${vulnPath(arg, '/scorecard')}`)

        return get('/v2/scorecard/search', { q: arg })
    },
}

/** Every command name `planVdbDispatch` handles. */
export const VDB_DISPATCH_COMMANDS = Object.keys(HANDLERS) as VdbCommandName[]

export const planVdbDispatch = (command: VdbCommand): VdbDispatchPlan => {
    const handler = Object.prototype.hasOwnProperty.call(HANDLERS, command.command)
        ? HANDLERS[command.command]
        : undefined

    if (!handler) return { kind: 'unknown', error: `Unknown command: ${command.command}` }

    return handler(command)
}
