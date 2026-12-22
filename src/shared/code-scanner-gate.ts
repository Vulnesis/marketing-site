// The quality-gate simulator on /features/code-scanner. It replays the seven
// findings printed by the hero terminal against the flags a reader picks, and
// answers what `vulnesis scan` would exit with. The rules mirror the CLI's
// documented gate: --block-malware fails on any malware finding, --severity fails
// on any finding at or above the threshold, and --disable-sast skips SAST and
// secrets rules entirely (`.repo/code-scanner-page.md`).

export type GateSeverity = 'critical' | 'high' | 'medium' | 'low'

export type GateCategory = 'malware' | 'sca' | 'secret' | 'sast'

export interface GateFinding {
    id: string
    kind: string
    text: string
    category: GateCategory

    /** Absent for malware: a malware verdict is gated by --block-malware, not by severity. */
    severity?: GateSeverity
}

export interface GateOptions {
    severity: GateSeverity
    blockMalware: boolean
    disableSast: boolean
}

export type GateOutcome = 'fail' | 'pass' | 'skipped'

export interface GateRow {
    finding: GateFinding
    outcome: GateOutcome
}

export interface GateResult {
    rows: GateRow[]
    exitCode: 0 | 1
    reasons: string[]
}

export const GATE_SEVERITIES: GateSeverity[] = ['critical', 'high', 'medium', 'low']

const RANK: Record<GateSeverity, number> = { critical: 4, high: 3, medium: 2, low: 1 }

/**
 * The hero terminal's findings, in its order. VNX-PY-001 is `high` because its
 * Rego metadata says so (`rules/vnx-py-001.rego`); the hero colours it to match.
 */
export const HERO_FINDINGS: GateFinding[] = [
    { id: 'colors', kind: 'MALWARE', text: 'colors@1.4.1 · known malicious package', category: 'malware' },
    { id: 'CVE-2024-38816', kind: 'CRITICAL', text: 'CVE-2024-38816 · spring-webmvc@6.1.12', category: 'sca', severity: 'critical' },
    { id: 'CVE-2024-47176', kind: 'HIGH', text: 'CVE-2024-47176 · cups-browsed@2.0.0', category: 'sca', severity: 'high' },
    { id: 'CVE-2024-45296', kind: 'MEDIUM', text: 'CVE-2024-45296 · path-to-regexp@6.2.1', category: 'sca', severity: 'medium' },
    { id: 'VNX-SEC-001', kind: 'SECRET', text: 'VNX-SEC-001 · src/config.py:14 · AWS access key', category: 'secret', severity: 'critical' },
    { id: 'VNX-PY-003', kind: 'SAST', text: 'VNX-PY-003 · src/utils.py:88 · insecure pickle', category: 'sast', severity: 'high' },
    { id: 'VNX-PY-001', kind: 'QUALITY', text: 'VNX-PY-001 · missing Python lock file', category: 'sast', severity: 'high' },
]

const isRuleFinding = (f: GateFinding): boolean => f.category === 'sast' || f.category === 'secret'

/** One finding's outcome under the given flags. */
export const gateOutcome = (f: GateFinding, opts: GateOptions): GateOutcome => {
    if (f.category === 'malware') return opts.blockMalware ? 'fail' : 'pass'
    if (opts.disableSast && isRuleFinding(f)) return 'skipped'
    if (!f.severity) return 'pass'

    return RANK[f.severity] >= RANK[opts.severity] ? 'fail' : 'pass'
}

const plural = (n: number, one: string, many: string): string => `${n} ${n === 1 ? one : many}`

/** Every row's outcome, the exit code and the reasons the terminal would print. */
export const evaluateGate = (findings: GateFinding[], opts: GateOptions): GateResult => {
    const rows = findings.map(finding => ({ finding, outcome: gateOutcome(finding, opts) }))
    const failed = rows.filter(r => r.outcome === 'fail').map(r => r.finding)
    const reasons: string[] = []

    if (failed.some(f => f.category === 'malware')) reasons.push('malware detected')
    if (failed.some(f => f.category === 'secret')) reasons.push('secrets found')

    const sca = failed.filter(f => f.category === 'sca').length

    if (sca) reasons.push(`${plural(sca, 'finding exceeds', 'findings exceed')} threshold`)

    const sast = failed.filter(f => f.category === 'sast').length

    if (sast) reasons.push(`${plural(sast, 'SAST finding', 'SAST findings')} at or above ${opts.severity}`)

    return { rows, exitCode: failed.length ? 1 : 0, reasons }
}

/** The command line a pipeline would run for these flags. */
export const gateCommand = (opts: GateOptions): string => {
    const parts = ['vulnesis scan', `--severity ${opts.severity}`]

    if (opts.blockMalware) parts.push('--block-malware')
    if (opts.disableSast) parts.push('--disable-sast')

    return parts.join(' ')
}
