import type { AttackCapability } from './types'
import type { Finding } from '@/composables/useScannerResults'

// Map CWE numeric ID → capabilities it implies
const CWE_CAPABILITY_MAP: Record<string, AttackCapability[]> = {
    // SQL Injection
    '89': ['SQLI', 'DATA_EXFIL'],
    '564': ['SQLI', 'DATA_EXFIL'],

    // OS Command Injection
    '78': ['CMD_INJECTION', 'RCE'],
    '77': ['CMD_INJECTION', 'RCE'],
    '88': ['CMD_INJECTION', 'RCE'],

    // Code / Expression Injection
    '94': ['CODE_INJECTION', 'RCE'],
    '95': ['CODE_INJECTION', 'RCE'],
    '96': ['CODE_INJECTION', 'RCE'],
    '116': ['CODE_INJECTION'],

    // XSS
    '79': ['XSS'],
    '80': ['XSS'],
    '83': ['XSS'],
    '87': ['XSS'],

    // SSRF
    '918': ['SSRF', 'LATERAL_MOVEMENT'],

    // CSRF
    '352': ['CSRF', 'ATTACKER_PROXY'],

    // Open Redirect (can facilitate phishing/proxy)
    '601': ['ATTACKER_PROXY'],

    // Authentication / Session
    '287': ['AUTH_BYPASS'],
    '306': ['AUTH_BYPASS'],
    '384': ['AUTH_BYPASS'],
    '613': ['AUTH_BYPASS'],
    '620': ['AUTH_BYPASS'],
    '640': ['AUTH_BYPASS'],
    '798': ['HARDCODED_SECRETS', 'AUTH_BYPASS'],
    '259': ['HARDCODED_SECRETS'],
    '321': ['HARDCODED_SECRETS'],

    // Information Exposure / Secrets
    '200': ['SECRETS_EXPOSURE'],
    '209': ['SECRETS_EXPOSURE'],
    '312': ['SECRETS_EXPOSURE', 'HARDCODED_SECRETS'],
    '313': ['SECRETS_EXPOSURE', 'HARDCODED_SECRETS'],
    '315': ['SECRETS_EXPOSURE'],
    '538': ['SECRETS_EXPOSURE', 'DATA_EXFIL'],
    '540': ['SECRETS_EXPOSURE'],
    '615': ['SECRETS_EXPOSURE'],
    '532': ['SECRETS_EXPOSURE'],

    // Unsafe Deserialisation
    '502': ['DESERIALIZATION', 'RCE'],
    '915': ['DESERIALIZATION', 'RCE'],

    // Path / Directory Traversal
    '22': ['PATH_TRAVERSAL', 'DATA_EXFIL'],
    '23': ['PATH_TRAVERSAL', 'DATA_EXFIL'],
    '36': ['PATH_TRAVERSAL', 'DATA_EXFIL'],
    '73': ['PATH_TRAVERSAL'],

    // Memory Corruption → RCE
    '119': ['MEMORY_CORRUPTION', 'RCE'],
    '120': ['MEMORY_CORRUPTION', 'RCE'],
    '121': ['MEMORY_CORRUPTION', 'RCE'],
    '122': ['MEMORY_CORRUPTION', 'RCE'],
    '125': ['MEMORY_CORRUPTION'],
    '787': ['MEMORY_CORRUPTION', 'RCE'],
    '416': ['MEMORY_CORRUPTION', 'RCE'],
    '415': ['MEMORY_CORRUPTION'],
    '190': ['MEMORY_CORRUPTION'],

    // Privilege Escalation / Incorrect Permissions
    '269': ['PRIVILEGE_ESCALATION'],
    '732': ['PRIVILEGE_ESCALATION'],
    '250': ['PRIVILEGE_ESCALATION'],
    '276': ['PRIVILEGE_ESCALATION'],
    '434': ['PRIVILEGE_ESCALATION', 'RCE'],

    // DLL / Library Injection / Remote File Include
    '426': ['DLL_INJECTION', 'RCE'],
    '427': ['DLL_INJECTION', 'RCE'],
    '829': ['DLL_INJECTION', 'RCE'],
    '114': ['DLL_INJECTION'],

    // XXE: can read local files (data exfil) or SSRF
    '611': ['DATA_EXFIL', 'SSRF'],

    // Template Injection → RCE
    '1336': ['CODE_INJECTION', 'RCE'],

    // Prototype Pollution → often leads to RCE in Node
    '1321': ['CODE_INJECTION', 'RCE'],
}

const parseCweIds = (cwesJson: string | undefined): string[] => {
    if (!cwesJson) return []
    try {
        const parsed = JSON.parse(cwesJson) as string[]
        
        return parsed.map(c => c.replace(/^CWE-/i, '').trim())
    } catch {
        return []
    }
}

export const classifyFinding = (finding: Finding): AttackCapability[] => {
    const caps = new Set<AttackCapability>()

    // Malicious / abandoned package flags
    if (finding.malicious) caps.add('MALICIOUS_PACKAGE')
    if (finding.abandoned) caps.add('MALICIOUS_PACKAGE')
    if (finding.squattedPackage) caps.add('MALICIOUS_PACKAGE')

    const cweIds = parseCweIds(finding.cwes)
    for (const id of cweIds) {
        // Own-property check: ids like "constructor" / "__proto__" would
        // otherwise resolve to inherited Object.prototype members.
        const mapped = Object.hasOwn(CWE_CAPABILITY_MAP, id) ? CWE_CAPABILITY_MAP[id] : undefined
        if (mapped) {
            for (const cap of mapped) caps.add(cap)
        }
    }

    return Array.from(caps)
}

export const findingsWithCapability = (findings: Finding[], capability: AttackCapability): Finding[] =>
    findings.filter(f => classifyFinding(f).includes(capability))

export const getCweIds = (finding: Finding): string[] => parseCweIds(finding.cwes)
