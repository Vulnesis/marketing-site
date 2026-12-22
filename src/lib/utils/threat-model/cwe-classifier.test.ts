import { describe, expect, it } from 'vitest'
import type { Finding } from '@/composables/useScannerResults'
import { classifyFinding, findingsWithCapability, getCweIds } from './cwe-classifier'

// Hand-rolled 32-bit LCG, the same shape used across the repo's property tests,
// so the corpus is deterministic without pulling in fast-check.
let seed = 11

const rnd = (n: number): number => {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff

    return seed % n
}

// A junk JSON-ish string assembled from characters that can appear in real cwes
// fields, meant to probe parseCweIds' totality rather than its numeric path.
const junkCwes = (): string => {
    const alphabet = '[]",:\\{}CWE-cwe0123456789 \n'
    let out = ''
    for (let i = 0, len = rnd(24); i < len; i++) out += alphabet[rnd(alphabet.length)]

    return out
}

const finding = (over: Partial<Finding> = {}): Finding => ({
    uuid: 'f1',
    findingId: 'f1',
    orgId: 'o1',
    source: 'scanner',
    category: 'sast',
    createdAt: 0,
    modifiedAt: 0,
    detectionTitle: 't',
    packageName: 'p',
    ...over,
})

describe('parseCweIds (via getCweIds)', () => {
    it('never throws and always returns a string array for any input', () => {
        const corpus = ['', '[]', 'null', '{"a":1}', 'not json', '["CWE-89"]', '89', '["CWE-89", 42]']

        for (const cwes of corpus) {
            const out = getCweIds(finding({ cwes }))

            expect(Array.isArray(out), `input ${JSON.stringify(cwes)}`).toBe(true)
            for (const id of out) expect(typeof id).toBe('string')
        }
    })

    it('is total over generated junk strings too', () => {
        for (let i = 0; i < 2000; i++) {
            const cwes = junkCwes()

            expect(() => getCweIds(finding({ cwes }))).not.toThrow()
        }
    })

    it('strips the CWE- prefix case-insensitively and trims whitespace', () => {
        expect(getCweIds(finding({ cwes: '["CWE-89","cwe-79"," 22 ","CWE-564"]' }))).toEqual([
            '89',
            '79',
            '22',
            '564',
        ])
    })

    it('returns [] for bad JSON and for no cwes', () => {
        expect(getCweIds(finding({ cwes: 'not json' }))).toEqual([])
        expect(getCweIds(finding({}))).toEqual([])
        expect(getCweIds(finding({ cwes: undefined }))).toEqual([])
    })
})

describe('classifyFinding', () => {
    it('never throws for a finding with missing or odd fields', () => {
        for (let i = 0; i < 500; i++) {
            const odd = finding({
                malicious: rnd(2) === 0,
                abandoned: rnd(2) === 0,
                squattedPackage: rnd(2) === 0 ? 'x' : undefined,
                cwes: rnd(2) === 0 ? junkCwes() : undefined,
            })

            expect(() => classifyFinding(odd)).not.toThrow()
        }
    })

    it('maps CWE ids to capabilities', () => {
        expect(classifyFinding(finding({ cwes: '["CWE-89","CWE-79"]' }))).toEqual([
            'SQLI',
            'DATA_EXFIL',
            'XSS',
        ])
    })

    it('deduplicates capabilities, including MALICIOUS_PACKAGE across several flags', () => {
        const caps = classifyFinding(
            finding({
                malicious: true,
                abandoned: true,
                squattedPackage: 'p',
                cwes: '["CWE-89","CWE-564","cwe-89"]',
            }),
        )

        expect(caps).toEqual(['MALICIOUS_PACKAGE', 'SQLI', 'DATA_EXFIL'])
        expect(caps.filter(c => c === 'MALICIOUS_PACKAGE')).toHaveLength(1)
        expect(caps.filter(c => c === 'SQLI')).toHaveLength(1)
    })

    it('adds MALICIOUS_PACKAGE when any one flag is set', () => {
        expect(classifyFinding(finding({ malicious: true }))).toContain('MALICIOUS_PACKAGE')
        expect(classifyFinding(finding({ abandoned: true }))).toContain('MALICIOUS_PACKAGE')
        expect(classifyFinding(finding({ squattedPackage: 'p' }))).toContain('MALICIOUS_PACKAGE')
    })
})

describe('findingsWithCapability', () => {
    it('returns exactly the findings whose classifyFinding includes the capability', () => {
        const list = [
            finding({ uuid: 'sqli', cwes: '["CWE-89"]' }),
            finding({ uuid: 'xss', cwes: '["CWE-79"]' }),
            finding({ uuid: 'mal', malicious: true }),
            finding({ uuid: 'none', cwes: '["CWE-601"]' }),
        ]

        expect(findingsWithCapability(list, 'SQLI').map(f => f.uuid)).toEqual(['sqli'])
        expect(findingsWithCapability(list, 'MALICIOUS_PACKAGE').map(f => f.uuid)).toEqual(['mal'])
        expect(findingsWithCapability(list, 'ATTACKER_PROXY').map(f => f.uuid)).toEqual(['none'])
        expect(findingsWithCapability(list, 'RCE')).toEqual([])
    })
})