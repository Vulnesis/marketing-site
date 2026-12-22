import { describe, expect, it } from 'vitest'
import { isVdbIdentifier, parseRawCommand, validateCommand, vdbSearchConsoleUrl } from './useVdbCommand'

describe('useVdbCommand parser', () => {
    it('parses bare CVE identifiers as vuln commands', () => {
        expect(parseRawCommand('CVE-2024-3094')).toEqual({
            command: 'vuln',
            args: ['CVE-2024-3094'],
            flags: {},
            raw: 'vuln CVE-2024-3094',
        })
    })

    it('auto-prefixes numeric CVE forms', () => {
        expect(parseRawCommand('2024-3094')).toEqual({
            command: 'vuln',
            args: ['CVE-2024-3094'],
            flags: {},
            raw: 'vuln CVE-2024-3094',
        })
    })

    it('parses bare text as a search command', () => {
        expect(parseRawCommand('openssl remote code execution')).toEqual({
            command: 'search',
            args: ['openssl remote code execution'],
            flags: {},
            raw: 'search openssl remote code execution',
        })
    })

    it('keeps explicit multi-word search as one query argument', () => {
        expect(parseRawCommand('search apache struts')?.args).toEqual(['apache struts'])
    })

    it('validates search requires a query', () => {
        expect(validateCommand({
            command: 'search',
            args: [],
            flags: {},
            raw: 'search',
        })).toBe('search requires text to search for')
    })

    it('parses flags and a subcommand into the full command shape', () => {
        expect(parseRawCommand('packages search lodash --ecosystem npm --limit 50')).toEqual({
            command: 'packages',
            subcommand: 'search',
            args: ['lodash'],
            flags: { ecosystem: 'npm', limit: '50' },
            raw: 'packages search lodash --ecosystem npm --limit 50',
        })
    })

    it('marks a bare trailing flag as true', () => {
        expect(parseRawCommand('scorecard --json')).toEqual({
            command: 'scorecard',
            args: [],
            flags: { json: 'true' },
            raw: 'scorecard --json',
        })
    })

    it('parses key/value pairs and bare flags, consuming each value token', () => {
        expect(parseRawCommand('scorecard --vendor x --product y')?.flags).toEqual({ vendor: 'x', product: 'y' })
        expect(parseRawCommand('scorecard --vendor x --product y')?.args).toEqual([])
        expect(parseRawCommand('scorecard --quiet')?.flags).toEqual({ quiet: 'true' })
    })

    it('takes a literal true as the flag value and not as an argument', () => {
        expect(parseRawCommand('packages search lodash --json true')).toEqual({
            command: 'packages',
            subcommand: 'search',
            args: ['lodash'],
            flags: { json: 'true' },
            raw: 'packages search lodash --json true',
        })
    })

    it('lowercases a recognised subcommand', () => {
        expect(parseRawCommand('exploits SEARCH log4j')).toEqual({
            command: 'exploits',
            subcommand: 'search',
            args: ['log4j'],
            flags: {},
            raw: 'exploits search log4j',
        })
    })

    it('parses timeline flags while keeping the identifier as an argument', () => {
        expect(parseRawCommand('timeline --include x CVE-2024-3094')).toEqual({
            command: 'timeline',
            subcommand: undefined,
            args: ['CVE-2024-3094'],
            flags: { include: 'x' },
            raw: 'timeline --include x CVE-2024-3094',
        })
    })

    it('parses every recognised identifier prefix as a vuln command', () => {
        const ids = [
            'CVE-2024-3094',
            'GHSA-jfhm-5ghh-2f97',
            'PYSEC-2024-12345',
            'RUSTSEC-2024-0001',
            'GO-2024-0001',
            'OSV-2024-12345',
            'GCVE-2024-0001',
            'RHSA-2024:1234',
            'MS-2024-001',
            'USN-1234-1',
            'DLA-1234-1',
            'ELSA-2024-12345',
        ]

        for (const id of ids) {
            expect(parseRawCommand(id)).toEqual({
                command: 'vuln',
                args: [id],
                flags: {},
                raw: `vuln ${id}`,
            })
        }
    })

    it('parses an unrecognised token as a search command', () => {
        expect(parseRawCommand('foo bar')).toEqual({
            command: 'search',
            args: ['foo bar'],
            flags: {},
            raw: 'search foo bar',
        })
    })

    it('recognises the identifier prefix table via isVdbIdentifier', () => {
        const ids = [
            'CVE-2024-3094',
            'GHSA-jfhm-5ghh-2f97',
            'PYSEC-2024-12345',
            'RUSTSEC-2024-0001',
            'GO-2024-0001',
            'OSV-2024-12345',
            'GCVE-2024-0001',
            'RHSA-2024:1234',
            'MS-2024-001',
            'USN-1234-1',
            'DLA-1234-1',
            'ELSA-2024-12345',
            '2024-3094',
        ]

        for (const id of ids) {
            expect(isVdbIdentifier(id)).toBe(true)
        }
        expect(isVdbIdentifier('foo bar')).toBe(false)
        expect(isVdbIdentifier('openssl')).toBe(false)
    })

    it('reports exact validation errors for every command family', () => {
        expect(validateCommand({ command: 'search', args: [], flags: {}, raw: 'search' })).toBe('search requires text to search for')
        expect(validateCommand({ command: 'vuln', args: [], flags: {}, raw: 'vuln' })).toBe('vuln requires a vulnerability ID (e.g. CVE-2024-3094)')

        expect(validateCommand({ command: 'exploits', args: [], flags: {}, raw: 'exploits' })).toBe('exploits requires a vulnerability ID or a subcommand (search, sources, types)')
        expect(validateCommand({ command: 'fixes', args: [], flags: {}, raw: 'fixes' })).toBe('fixes requires a vulnerability ID or subcommand (distributions)')
        expect(validateCommand({ command: 'timeline', args: [], flags: {}, raw: 'timeline' })).toBe('timeline requires a vulnerability ID')
        expect(validateCommand({ command: 'snort-rules', args: [], flags: {}, raw: 'snort-rules' })).toBe('snort-rules requires a vulnerability ID')
        expect(validateCommand({ command: 'yara-rules', args: [], flags: {}, raw: 'yara-rules' })).toBe('yara-rules requires a vulnerability ID')
        expect(validateCommand({ command: 'packages', args: [], flags: {}, raw: 'packages' })).toBe('packages requires a query')
        expect(validateCommand({ command: 'scorecard', args: [], flags: {}, raw: 'scorecard' })).toBe('scorecard requires a query')
    })

    it('returns null for a complete command', () => {
        expect(validateCommand({ command: 'vuln', args: ['CVE-2024-3094'], flags: {}, raw: 'vuln CVE-2024-3094' })).toBeNull()
        expect(validateCommand({ command: 'packages', subcommand: 'search', args: ['lodash'], flags: {}, raw: 'packages search lodash' })).toBeNull()
        expect(validateCommand({ command: 'scorecard', args: ['acme/repo'], flags: {}, raw: 'scorecard acme/repo' })).toBeNull()
    })

    it('builds a lookup deep link', () => {
        expect(vdbSearchConsoleUrl('CVE-2020-15366')).toBe('/resolve/lookup?q=CVE-2020-15366')
    })

    it('URL-encodes a full raw command and normalises unicode dashes in the deep link', () => {
        expect(vdbSearchConsoleUrl('vuln CVE-2024-3094')).toBe('/resolve/lookup?q=vuln%20CVE-2024-3094')
        expect(vdbSearchConsoleUrl('search a&b=c')).toBe('/resolve/lookup?q=search%20a%26b%3Dc')
        expect(vdbSearchConsoleUrl('CVE‑2024‑3094')).toBe('/resolve/lookup?q=CVE-2024-3094')
    })

    it('returns null for an empty or whitespace-only command', () => {
        expect(parseRawCommand('')).toBeNull()
        expect(parseRawCommand('   ')).toBeNull()
    })

    it('matches the command name case-insensitively', () => {
        expect(parseRawCommand('VULN CVE-2024-3094')).toEqual({
            command: 'vuln',
            subcommand: undefined,
            args: ['CVE-2024-3094'],
            flags: {},
            raw: 'vuln CVE-2024-3094',
        })
    })

    it.each([
        ['non-breaking hyphen', '‑'],
        ['en dash', '–'],
        ['horizontal bar', '―'],
        ['fullwidth hyphen-minus', '－'],
    ])('normalises a %s inside an identifier', (_name, dash) => {
        expect(parseRawCommand(`CVE${dash}2024${dash}3094`)?.args).toEqual(['CVE-2024-3094'])
        expect(isVdbIdentifier(`CVE${dash}2024${dash}3094`)).toBe(true)
    })

    it('rejects empty and missing values as identifiers', () => {
        expect(isVdbIdentifier('')).toBe(false)
        expect(isVdbIdentifier(null)).toBe(false)
        expect(isVdbIdentifier(undefined)).toBe(false)
    })

    it('does not treat a prefix without a separator as an identifier', () => {
        expect(isVdbIdentifier('CVE2024')).toBe(false)
        expect(isVdbIdentifier('cvesomething')).toBe(false)
        expect(parseRawCommand('ghsa')?.command).toBe('search')
    })
})

// The subcommand and flag names below are the ones the CLI registers in
// cli/cmd/vdb.go (exploits: search, sources, types; fixes: distributions;
// packages: search) and cli/cmd/vdb_v2.go (scorecard: search), with the CLI's
// --ecosystem and --limit flags, and the identifier examples are the ones its
// `vdb vuln` help lists. The console is meant to mirror `vulnesis vdb ...`.
describe('useVdbCommand mirrors the CLI vdb grammar', () => {
    it.each([
        ['exploits search log4j --ecosystem maven --limit 10', 'exploits', 'search', ['log4j'], { ecosystem: 'maven', limit: '10' }],
        ['exploits sources', 'exploits', 'sources', [], {}],
        ['exploits types', 'exploits', 'types', [], {}],
        ['fixes distributions', 'fixes', 'distributions', [], {}],
        ['packages search express --ecosystem npm', 'packages', 'search', ['express'], { ecosystem: 'npm' }],
        ['scorecard search github.com/acme/repo', 'scorecard', 'search', ['github.com/acme/repo'], {}],
    ])('parses %s', (raw, command, subcommand, args, flags) => {
        expect(parseRawCommand(raw)).toEqual({ command, subcommand, args, flags, raw })
    })

    it('does not take an unknown word after a command as a subcommand', () => {
        expect(parseRawCommand('fixes CVE-2024-3094')).toEqual({
            command: 'fixes',
            subcommand: undefined,
            args: ['CVE-2024-3094'],
            flags: {},
            raw: 'fixes CVE-2024-3094',
        })
        expect(parseRawCommand('exploits sourcez')?.subcommand).toBeUndefined()
    })

    it('lets a flag that is followed by another flag default to true', () => {
        expect(parseRawCommand('packages search lodash --json --limit 5')?.flags).toEqual({ json: 'true', limit: '5' })
    })

    // Identifiers the CLI's `vdb vuln` help lists as accepted.
    const CLI_IDENTIFIERS = [
        'CVE-2021-44228',
        'GHSA-jfh8-c2jp-5v3q',
        'PYSEC-2024-123',
        'RUSTSEC-2024-1234',
        'EUVD-2025-14498',
        'RHSA-2025:1730',
        'DSA-4741-1',
        'USN-7040-1',
        'ZDI-23-1714',
        'SNYK-JAVA-ORGCLOJURE-5740378',
    ]

    it.each(CLI_IDENTIFIERS)('treats %s as a vuln identifier, case-insensitively', id => {
        for (const form of [id, id.toLowerCase()]) {
            expect(parseRawCommand(form)).toEqual({ command: 'vuln', args: [form], flags: {}, raw: `vuln ${form}` })
            expect(isVdbIdentifier(form)).toBe(true)
        }
    })

    // vdb-api validates identifiers with vulnIDPattern in
    // vdb-api/internal/inputs/inputs.go (copied here). Anything the console
    // sends as a vuln id should be accepted by it.
    const VDB_API_VULN_ID = /^[A-Za-z][A-Za-z0-9]{0,15}[-:/][A-Za-z0-9][A-Za-z0-9._:/-]{0,200}$/

    it.each([
        ...CLI_IDENTIFIERS,
        'GCVE-2024-0001',
        'OSV-2024-12345',
        'GO-2024-0001',
        'ELSA-2024-12345',
        'DLA-1234-1',
        'MS-2024-001',
    ])('sends %s as a vuln id that vdb-api accepts', id => {
        const command = parseRawCommand(id)

        expect(command?.command).toBe('vuln')
        expect(command?.args[0]).toMatch(VDB_API_VULN_ID)
    })

    it('accepts subcommand-only exploits and fixes commands', () => {
        for (const raw of ['exploits sources', 'exploits types', 'fixes distributions']) {
            const command = parseRawCommand(raw)

            expect(command && validateCommand(command), raw).toBeNull()
        }
    })
})
