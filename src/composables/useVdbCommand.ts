// Shared parse-and-execute pipeline used by the header search bar and the
// history list. Replaces the scattered VdbSmartInput parser so both inputs
// produce the same VdbCommand shape and land the user on the formatted
// Output view.

import { useVdbApi } from '@/composables/useVdbApi'
import type { VdbCommand, VdbCommandName } from '@/stores/vdb-console'
import { useVdbConsoleStore, VDB_COMMANDS } from '@/stores/vdb-console'
import { useRouter } from 'vue-router'

const DASH_RE = /[‐‑‒–—―﹘﹣－]/g
const CVE_NUMERIC_RE = /^\d{4}-\d{4,}$/
const IDENTIFIER_PREFIX_RE = /^(cve|ghsa|pysec|rustsec|go|snyk|zdi|mscve|rhsa|euvd|osv|gcve|gms|vvd|osm|mal|ms|usn|dla|dsa|elsa|tlsa|akssa|alas|fedora|alpine|chainguard|wolfi|ord|abusedb|sanitysec|adv|sec)[-/]/i

function normalize(raw: string): string {
    return raw.replace(DASH_RE, '-').trim()
}

/**
 * True when `s` is something the Search Console can resolve directly, a
 * recognised identifier prefix (CVE/GHSA/PYSEC/…) or a bare numeric CVE form
 * like `2020-15366`. Mirrors the bare-identifier detection in
 * {@link parseRawCommand}, so any value that passes here will deep-link to a
 * working lookup.
 */
export function isVdbIdentifier(s?: string | null): boolean {
    if (!s) return false
    const cleaned = normalize(s)

    return IDENTIFIER_PREFIX_RE.test(cleaned) || CVE_NUMERIC_RE.test(cleaned)
}

/**
 * Build a relative deep link that pre-runs a Search Console lookup, e.g.
 * `/resolve/lookup?q=CVE-2020-15366`. Accepts a bare identifier or a full raw
 * command (`vuln CVE-…`); the value is URL-encoded. The console's `onMounted`
 * reads the `q` param and feeds it through `executeRaw`.
 */
export function vdbSearchConsoleUrl(idOrRaw: string): string {
    return `/resolve/lookup?q=${encodeURIComponent(normalize(idOrRaw))}`
}

function parseFlags(parts: string[]): { args: string[]; flags: Record<string, string> } {
    const args: string[] = []
    const flags: Record<string, string> = {}
    for (let i = 0; i < parts.length; i++) {
        if (parts[i].startsWith('--')) {
            const key = parts[i].slice(2)
            const next = parts[i + 1]

            // A following token that is not itself a flag is this flag's value,
            // even when it reads "true"; a flag with no value defaults to 'true'.
            if (next && !next.startsWith('--')) {
                flags[key] = next
                i++
            }
            else {
                flags[key] = 'true'
            }
        }
        else if (parts[i]) {
            args.push(parts[i])
        }
    }

    return { args, flags }
}

/**
 * Parse a raw command string into a VdbCommand. Accepts both explicit forms
 * (`vuln CVE-2024-3094`) and bare identifiers (`CVE-2024-3094`, `2024-3094`,
 * `GHSA-jfhm-5ghh-2f97`): bare identifiers are treated as `vuln <id>`.
 */
export function parseRawCommand(raw: string): VdbCommand | null {
    const cleaned = normalize(raw)
    if (!cleaned) return null

    const parts = cleaned.split(/\s+/)
    const head = parts[0].toLowerCase()

    // Bare identifier → treat as `vuln <id>`
    if (!(head in VDB_COMMANDS)) {
        const looksLikeId = IDENTIFIER_PREFIX_RE.test(cleaned) || CVE_NUMERIC_RE.test(cleaned)
        if (!looksLikeId) {
            return {
                command: 'search',
                args: [cleaned],
                flags: {},
                raw: `search ${cleaned}`,
            }
        }
        const id = CVE_NUMERIC_RE.test(cleaned) ? `CVE-${cleaned}` : cleaned

        return {
            command: 'vuln',
            args: [id],
            flags: {},
            raw: `vuln ${id}`,
        }
    }

    const cmd = head as VdbCommandName
    const def = VDB_COMMANDS[cmd]
    const rest = parts.slice(1)

    let sub: string | undefined
    let bodyParts = rest
    if (rest.length > 0 && def.subcommands[rest[0].toLowerCase()]) {
        sub = rest[0].toLowerCase()
        bodyParts = rest.slice(1)
    }

    const { args, flags } = parseFlags(bodyParts)
    const normalizedArgs = cmd === 'search' ? [bodyParts.join(' ').trim()].filter(Boolean) : args
    const rawNorm = [cmd, sub, bodyParts.join(' ')].filter(Boolean).join(' ').replace(/\s+/g, ' ').trim()

    return {
        command: cmd,
        subcommand: sub,
        args: normalizedArgs,
        flags,
        raw: rawNorm,
    }
}

/**
 * Validate that the parsed command has the minimum required inputs. Returns
 * a user-readable error string, or null if the command is ready to execute.
 */
export function validateCommand(cmd: VdbCommand): string | null {
    switch (cmd.command) {
    case 'search':
        if (!cmd.args[0]) return 'search requires text to search for'
        break
    case 'vuln':
        if (!cmd.args[0]) return 'vuln requires a vulnerability ID (e.g. CVE-2024-3094)'
        break
    case 'exploits':
        if (!cmd.subcommand && !cmd.args[0]) return 'exploits requires a vulnerability ID or a subcommand (search, sources, types)'
        break
    case 'fixes':
        if (!cmd.subcommand && !cmd.args[0]) return 'fixes requires a vulnerability ID or subcommand (distributions)'
        break
    case 'timeline':
    case 'snort-rules':
    case 'yara-rules':
        if (!cmd.args[0]) return `${cmd.command} requires a vulnerability ID`
        break
    case 'packages':
    case 'scorecard':
        if (!cmd.args[0]) return `${cmd.command} requires a query`
        break
    }

    return null
}

/**
 * Composable that wires parse → execute → navigate. Use from the header
 * search bar and the history list, anything that "runs a command" should
 * funnel through here so the UX stays consistent.
 */
export function useVdbCommand() {
    const api = useVdbApi()
    const store = useVdbConsoleStore()
    const router = useRouter()

    type ExecuteResult = { ok: true; command: VdbCommand } | { ok: false; error: string }

    async function executeRaw(raw: string): Promise<ExecuteResult> {
        const cmd = parseRawCommand(raw)
        if (!cmd) return { ok: false, error: `Could not parse "${raw}" as a VDB command or identifier.` }

        return executeCommand(cmd)
    }

    async function executeCommand(cmd: VdbCommand): Promise<ExecuteResult> {
        const err = validateCommand(cmd)
        if (err) return { ok: false, error: err }

        // Every request carries the visitor's own session token. Signed out (or
        // the session lapsed), nothing is sent: the page shows VdbSignInPrompt.
        if (!store.token || store.isExpired) {
            const signedIn = await store.fetchToken()

            if (!signedIn) return { ok: false, error: 'Create a free account, or sign in, to search the Vulnesis VDB.' }
        }

        // Kick off the request without awaiting so we can navigate to the
        // result pane immediately. The Output / JSON tabs render a detailed
        // loading state while `store.isExecuting === true && currentResponse === null`,
        // which they need to mount in order to display, if we awaited the
        // request here, the response would already be set by the time we
        // navigated and the loading state would never paint.
        const exec = api.executeCommand(cmd)

        // Keep the command in `?q=` alongside `?tab=output` so the URL stays a
        // shareable deep link to this exact lookup: switching tabs preserves
        // `q` (setTab spreads the existing query), and a reload re-runs it.
        await router.push({ path: '/resolve/lookup', query: { q: cmd.raw, tab: 'output' } })

        // Surface unexpected throws (the API path itself catches and converts
        // most errors into a response shape, but a programmer error here
        // shouldn't go silent).
        exec.catch(e => {
            // eslint-disable-next-line no-console
            console.error('VDB command execution failed', e)
        })

        return { ok: true, command: cmd }
    }

    function rerunHistory(id: number): void {
        const item = store.history.find(h => h.id === id)
        if (!item) return
        void executeCommand(item.command)
    }

    return { executeRaw, executeCommand, rerunHistory }
}
