import { describe, expect, it } from 'vitest'
import { isVulnId } from './vuln-id'

describe('isVulnId', () => {
    // Fixed fixture that documents the canonical shape for every prefix.
    // The order matches the SHAPES list in vuln-id.ts.
    it.each([
        'CVE-2024-1234',
        'GHSA-xxxx-xxxx-xxxx',
        'OSV-2024-1',
        'PYSEC-2024-1',
        'RUSTSEC-2024-0001',
        'GO-2024-0001',
        'GSD-2024-0001',
        'EUVD-2024-00001',
        'VND-2024-000001',
        'MAL-2024-1',
        'DSA-1234-1',
        'DLA-1234-1',
        'USN-1234-1',
        'RHSA-2024:1234',
        'RHBA-2024:1234',
        'RHEA-2024:1234',
        'ALSA-2024:1234',
        'RLSA-2024:1234',
    ])('accepts %s', id => {
        expect(isVulnId(id)).toBe(true)
    })

    it.each([
        ['CVE-2024', 'year only, no sequence'],
        ['CVE-2024-1234567890123', 'sequence longer than 12 digits'],
        ['cve-2024-1234', 'lower-case prefix'],
        ['GHSA-1234-1234-1234', 'invalid group alphabet'],
        ['CVE-2024-1234-x', 'trailing non-digit'],
        ['not an id', 'free text'],
        ['', 'empty string'],
    ])('rejects %s (%s)', id => {
        expect(isVulnId(id)).toBe(false)
    })

    it('accepts the longest shaped id and rejects ids over MAX_LEN', () => {
        // 12 digit sequence is the longest CVE shape the regex allows.
        expect(isVulnId('CVE-2024-123456789012')).toBe(true)

        // A valid prefix with enough padding to exceed MAX_LEN (40).
        const long = `CVE-2024-1234${'x'.repeat(28)}`

        expect(long).toHaveLength(41)
        expect(isVulnId(long)).toBe(false)
    })

    it('enforces case sensitivity per prefix', () => {
        // GHSA groups are lower-case only.
        expect(isVulnId('GHSA-xxxx-xxxx-xxxx')).toBe(true)
        expect(isVulnId('GHSA-XXXX-XXXX-XXXX')).toBe(false)

        // All other prefixes are upper-case only.
        expect(isVulnId('cve-2024-1234')).toBe(false)
        expect(isVulnId('Cve-2024-1234')).toBe(false)
        expect(isVulnId('CVE-2024-1234')).toBe(true)
    })
})
