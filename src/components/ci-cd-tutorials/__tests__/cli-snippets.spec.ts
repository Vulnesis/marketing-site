/**
 * Every `vulnetix` invocation shipped on this site must be a command the CLI
 * actually accepts.
 *
 * The manifest (src/shared/vulnetix-commands.json) is generated from the live
 * Cobra tree by `just gen-command-manifest` in the CLI repo. When a flag is
 * renamed there, this test fails here instead of a user's pipeline failing in
 * production.
 *
 * Snippets live inside JS template literals, so they are evaluated rather than
 * read raw: that surfaces escaping bugs (an unescaped `${...}` interpolating,
 * a trailing `\` swallowing a newline) which a plain regex over the source
 * would miss.
 */
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'
import { globSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import manifest from '@shared/vulnetix-commands.json'

const here = dirname(fileURLToPath(import.meta.url))
const srcRoot = resolve(here, '../../..')

/** Files whose snippets are user-facing documentation. */
const GLOBS = [
    'components/ci-cd-tutorials/**/*.{vue,ts}',
    'components/integrations/**/*.vue',
    // 165 third-party tool tutorials, each with its own CI snippet. These went
    // unchecked until the `gha` rewrite, by which point they had accumulated
    // flags that no longer existed.
    'components/sast-tools/**/*.{vue,ts}',
    'pages/features/quality-gate.vue',
    'pages/integrations/**/*.vue',
]

/** Substrings that must never ship. Each maps to why it is wrong. */
const BANNED: Array<[RegExp, string]> = [
    [/vulnetix\/vulnetix/, 'no such repo, module, or image: it redirects to Vulnesis/cli'],
    [/cli\/cmd\/vulnetix/, 'no cmd/vulnetix package exists; main is at the module root'],
    [/go install github\.com\/[Vv]ulnetix\/cli@/, 'module is /v3; the suffix is required'],
    [/go install github\.com\/vulnetix\/cli\/v3@v[012]\./, 'a /v3 module only resolves v3.x.x versions'],
    [/VULNETIX_[A-Z]/, 'the CLI reads only VULNESIS_* since v0.2.0'],
    [/VULNESIS_BASE_URL/, 'not a real env var, the CLI reads VULNESIS_API_URL'],
    [/VULNESIS_LOG_LEVEL|VULNESIS_DEBUG\b/, 'not a real env var; verbosity is the --verbose flag'],
    [/VULNESIS_(HTTP_PROXY|HTTPS_PROXY|NO_PROXY|TIMEOUT|RETRIES|SKIP_TLS_VERIFY|TLS_[A-Z]+)/, 'invented config, the CLI honours only the standard HTTP_PROXY/SSL_CERT_FILE variables'],
    [/raw\.githubusercontent\.com\/[Vv]ulnetix\/[^\s'"`]*install\.sh/, 'canonical install host is cli.vulnes.is'],
    [/vulnetix-(linux|darwin|windows)-[a-z0-9]+\.tar\.gz/, 'release assets are raw binaries, not tarballs'],
    [/install\.sh[^\n`]*--(version|install-dir)=/, 'install.sh parses `--flag value`, never `--flag=value`'],
]

/** Commands that take a subcommand rather than being one. */
const PARENTS = new Set(['auth', 'vdb', 'gha', 'config', 'package-firewall', 'skills'])

interface ManifestCommand { flags: string[]; deprecatedFlags?: string[]; subcommands?: string[] }
const commands = (manifest as { commands: Record<string, ManifestCommand> }).commands

function sourceFiles(): string[] {
    return GLOBS.flatMap(g => globSync(g, { cwd: srcRoot }))
        // This spec names the banned strings in order to ban them.
        .filter(f => !f.includes('__tests__'))
        .map(f => resolve(srcRoot, f))
}

/**
 * Pull every template literal out of a file and evaluate it, so what we lint is
 * what the browser renders. Interpolations are neutralised first: a snippet's
 * `${{ secrets.X }}` is GitHub Actions syntax, not JS.
 */
function renderedSnippets(source: string): string[] {
    const out: string[] = []
    for (const match of source.matchAll(/`(?:[^`\\]|\\[\s\S])*`/g)) {
        const literal = match[0]
        if (!literal.includes('vulnetix')) continue
        try {
            // eslint-disable-next-line no-new-func
            out.push(new Function(`return ${literal}`)() as string)
        } catch {
            out.push(literal.slice(1, -1))
        }
    }
    return out
}

/**
 * Every `vulnetix ...` command line in a snippet, as argv arrays.
 *
 * `vulnetix` must be the head of a command, not an argument to one. Otherwise
 * `sudo mv vulnesis /usr/local/bin/` parses as an invocation of a `/usr/local/bin/`
 * subcommand. Anchor on the start of a line or a shell command separator.
 */
function invocations(snippet: string): string[][] {
    const HEAD = /(?:^|&&|\|\||[;|]|^\s*[-$]\s|\bsh -c ['"]|\brun:\s*)\s*\.?\/?(?:\.bin\/)?vulnetix\s+([^\n#|&;]*)/gm
    const found: string[][] = []
    for (const line of snippet.split('\n')) {
        const trimmed = line.replace(/^\s*-\s+/, '').trim()
        for (const m of trimmed.matchAll(HEAD)) {
            const argv = m[1].trim().split(/\s+/).filter(Boolean)
            if (!argv.length) continue
            // `vulnetix "$SCAN" ...`, the subcommand is resolved at runtime.
            if (/^["'$]/.test(argv[0])) continue
            found.push(argv)
        }
        // A line that *begins* with the binary, after list/prompt decoration.
        const lead = trimmed.match(/^\.?\/?(?:\.bin\/)?vulnetix\s+([^\n#|&;]*)/)
        if (lead) {
            const argv = lead[1].trim().split(/\s+/).filter(Boolean)
            if (argv.length && !/^["'$]/.test(argv[0])) found.push(argv)
        }
    }
    return found
}

function resolveCommandPath(argv: string[]): { path: string; flags: string[] } | null {
    const words: string[] = []
    let i = 0
    while (i < argv.length && !argv[i].startsWith('-')) {
        const candidate = [...words, argv[i]].join(' ')
        if (!commands[candidate]) break
        words.push(argv[i])
        i++
        if (!PARENTS.has(words[0]) && words.length >= 1) break
    }
    if (!words.length) return null
    const flags = argv.filter(a => a.startsWith('--')).map(a => a.replace(/^--/, '').split('=')[0])
    return { path: words.join(' '), flags }
}

describe('marketing CI/CD snippets match the CLI command surface', () => {
    const files = sourceFiles()

    it('finds the documentation sources', () => {
        expect(files.length).toBeGreaterThan(20)
    })

    it.each(files.map(f => [f.replace(`${srcRoot}/`, ''), f]))('%s ships no banned string', (_rel, file) => {
        const source = readFileSync(file, 'utf8')
        for (const [pattern, why] of BANNED) {
            const hit = source.match(pattern)
            expect(hit, `${hit?.[0]}: ${why}`).toBeNull()
        }
    })

    it.each(files.map(f => [f.replace(`${srcRoot}/`, ''), f]))('%s invokes only real commands and flags', (rel, file) => {
        const source = readFileSync(file, 'utf8')
        for (const snippet of renderedSnippets(source)) {
            for (const argv of invocations(snippet)) {
                const first = argv[0]
                // Bare `vulnesis --version` / `vulnetix` (auth healthcheck) are valid.
                if (first.startsWith('-')) {
                    for (const flag of argv.filter(a => a.startsWith('--')).map(a => a.replace(/^--/, '').split('=')[0])) {
                        expect(
                            commands.vulnetix.flags.includes(flag) || flag === 'version',
                            `${rel}: --${flag} is not a root flag`,
                        ).toBe(true)
                    }
                    continue
                }

                const resolved = resolveCommandPath(argv)
                expect(resolved, `${rel}: "vulnetix ${first}" is not a command`).not.toBeNull()

                const entry = commands[resolved!.path]
                for (const flag of resolved!.flags) {
                    expect(
                        entry.flags.includes(flag),
                        `${rel}: "vulnetix ${resolved!.path}" has no --${flag} flag`
                            + (entry.deprecatedFlags?.includes(flag) ? ' (it is deprecated)' : ''),
                    ).toBe(true)
                }
            }
        }
    })
})
