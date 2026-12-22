import { describe, expect, it } from 'vitest'
import {
    allowOnce, BLOCK_LIFE_MS, confirmBlock, enforcementView, fleetSummary, holdRemaining, hostPills, runtimeEcosystem,
    sensorFootprint,
    markFalsePositive, modeChange, packageEvidenceView, parseEvents, parsePackages, parseRuleStats, parseSensors, resolutionView, ruleStatLines, sensorHealth,
    type RuntimeEvent, type RuntimeSensor,
} from './runtime-sensor'

const NOW = 1_800_000_000_000

const sensor = (over: Partial<RuntimeSensor>): RuntimeSensor => ({
    uuid: 's1', sensorKey: 'k', computeKind: 'eks-node', hostname: 'node-a', mode: 'monitor', version: '3.130.0',
    capabilities: {}, lastSeenAt: NOW, createdAt: NOW, rulesCompiled: 0, rulesRejected: 0, rulesBlocking: 0, metrics: null, ...over,
})

const event: RuntimeEvent = {
    uuid: 'e1', sensorUuid: 's1', hostname: 'node-a', computeKind: 'eks-node', ruleTable: 'virtual_patch', ruleUuid: 'r1',
    lane: 'virtual-patch', subjectKind: 'request', subject: 'POST /upload', action: 'held', holdExpiresAt: NOW + 65_000,
    resolution: 'pending', detail: {}, observedAt: NOW,
}

describe('holdRemaining', () => {
    it('counts down in minutes and seconds', () => {
        expect(holdRemaining(NOW + 65_000, NOW)).toBe('1m 05s left')
        expect(holdRemaining(NOW + 9_100, NOW)).toBe('10s left')
        expect(holdRemaining(NOW + 2 * 60 * 60 * 1000, NOW)).toBe('2h 00m left')
    })

    it('says lapsed once the clock is out, and nothing without a hold', () => {
        expect(holdRemaining(NOW - 1, NOW)).toBe('lapsed')
        expect(holdRemaining(undefined, NOW)).toBe('')
    })
})

describe('sensorHealth', () => {
    it('is words plus a tone, never colour alone', () => {
        expect(sensorHealth(NOW - 60_000, NOW)).toEqual({ label: 'Reporting', tone: 'ok' })
        expect(sensorHealth(NOW - 10 * 60_000, NOW).label).toBe('Quiet')
        expect(sensorHealth(NOW - 60 * 60_000, NOW).label).toBe('Not reporting')
    })
})

describe('enforcementView', () => {
    it('does not claim a block on a host that can only watch', () => {
        const watchOnly = enforcementView(sensor({ capabilities: { ebpf: true } }))
        expect(watchOnly.canBlock).toBe(false)
        expect(watchOnly.means.join(' ')).toContain('detection only')
    })

    it('names what it can block with', () => {
        const v = enforcementView(sensor({ capabilities: { proxy: true, dns: true, bpfLsm: true, ebpf: true } }))
        expect(v.canBlock).toBe(true)
        expect(v.means).toEqual(['requests through its proxy', 'DNS lookups', 'process starts and file opens in the kernel'])
    })

    it('counts the seccomp exec guard as able to block on Fargate', () => {
        const v = enforcementView(sensor({ computeKind: 'ecs-fargate', capabilities: { seccomp: true } }))
        expect(v.canBlock).toBe(true)
        expect(v.means).toEqual(['process starts in the workload it started'])
    })
})

describe('fleetSummary', () => {
    it('counts kinds, modes and guard sensors that cannot block', () => {
        const s = fleetSummary([
            sensor({ uuid: 'a', computeKind: 'ec2', mode: 'guard', capabilities: { ebpf: true } }),
            sensor({ uuid: 'b', computeKind: 'ec2', mode: 'monitor', lastSeenAt: NOW - 3_600_000 }),
            sensor({ uuid: 'c', computeKind: 'lambda', mode: 'enforce', capabilities: { proxy: true } }),
        ], NOW)
        expect(s.total).toBe(3)
        expect(s.reporting).toBe(2)
        expect(s.byKind[0]).toEqual({ kind: 'ec2', label: 'EC2', count: 2 })
        expect(s.byMode).toEqual({ monitor: 1, guard: 1, enforce: 1 })
        expect(s.cannotBlock).toBe(1)
    })
})

describe('decision bodies', () => {
    it('confirms a block for every sensor, for 90 days', () => {
        expect(confirmBlock(event, NOW)).toEqual({
            ruleTable: 'virtual_patch', ruleUuid: 'r1', sensorScope: '*', subject: '*', verdict: 'block',
            eventUuid: 'e1', until: NOW + BLOCK_LIFE_MS,
        })
    })

    it('a false positive allows the whole rule; allow once is one subject on one sensor', () => {
        expect(markFalsePositive(event)).toMatchObject({ sensorScope: '*', subject: '*', verdict: 'allow' })
        expect(allowOnce(event)).toMatchObject({ sensorScope: 's1', subject: 'POST /upload', verdict: 'allow' })
    })

    it('a mode change is about a sensor, not a rule', () => {
        expect(modeChange('s1', 'guard')).toMatchObject({ verdict: 'mode', value: 'guard', sensorScope: 's1', ruleUuid: '' })
    })
})

describe('resolutionView', () => {
    it('names a lapsed hold as allowed, so nobody reads it as blocked', () => {
        expect(resolutionView('expired')?.label).toBe('Hold lapsed, allowed')
        expect(resolutionView(undefined)).toBeNull()
    })
})

describe('ruleStatLines', () => {
    const base = { ruleTable: 'virtual_patch', ruleUuid: 'r', sensorsLoaded: 0, sensorsBlocking: 0, sensorsRejected: 0, hits: 0, blocked: 0, falsePositives: 0 }

    it('says protecting only where a sensor blocks with it', () => {
        const v = ruleStatLines({ ...base, sensorsLoaded: 3, sensorsBlocking: 2, hits: 5, blocked: 4, falsePositives: 1 })
        expect(v.headline).toBe('Protecting on 2 sensors')
        expect(v.tone).toBe('ok')
        expect(v.lines).toEqual([
            'Watching only on 1 other sensor, where it runs in log mode.',
            'In the last 30 days: 5 matches, 4 blocked, 1 false positive.',
        ])
    })

    it('a rule loaded in log mode everywhere is watching, not protecting', () => {
        const v = ruleStatLines({ ...base, sensorsLoaded: 1 })
        expect(v.headline).toBe('Watching on 1 sensor')
        expect(v.lines).toContain('No matches in the last 30 days.')
    })

    it('a rule every sensor rejected is not running, and says why to look', () => {
        const v = ruleStatLines({ ...base, sensorsRejected: 2 })
        expect(v.headline).toBe('Not running on any sensor')
        expect(v.tone).toBe('warn')
        expect(v.lines[0]).toContain('could not compile it')
    })

    it('no stats at all is the plain not-running state', () => {
        expect(ruleStatLines(null).tone).toBe('muted')
    })

    it('parses the stats response', () => {
        expect(parseRuleStats({ rules: [{ ruleTable: 'virtual_patch', ruleUuid: 'r', hits: 2 }, {}] })).toEqual([
            { ...base, hits: 2 },
        ])
    })
})

describe('packageEvidenceView', () => {
    const row = (over: Record<string, string | number | string[]>) => parsePackages({ packages: [{
        sensorUuid: 's1', hostname: 'web-1', computeKind: 'ec2', name: 'openssl', version: '3.0.8', ecosystem: 'rpm',
        state: 'loaded', processes: 2, examples: ['/usr/sbin/nginx'], reportedAt: 1, ...over,
    }] })[0]

    it('says loaded, and where', () => {
        const v = packageEvidenceView([row({}), row({ sensorUuid: 's2', hostname: 'web-2', examples: ['/usr/sbin/nginx', '/usr/bin/curl'] })])
        expect(v.headline).toBe('Loaded on 2 hosts')
        expect(v.tone).toBe('err')
        expect(v.lines).toEqual(['Mapped by /usr/sbin/nginx, /usr/bin/curl.'])
    })

    it('tells a stale copy to restart', () => {
        const v = packageEvidenceView([row({ state: 'stale-loaded' })])
        expect(v.tone).toBe('warn')
        expect(v.lines[0]).toContain('1 host runs a copy that was replaced on disk')
    })

    it('does not read nothing reported as not installed', () => {
        expect(packageEvidenceView([]).lines[0]).toContain('no sensor watches')
    })
})

describe('parsing', () => {
    it('reads sensors, defaulting an unknown mode to monitor and dropping rows without an id', () => {
        const out = parseSensors({ sensors: [
            { uuid: 's1', computeKind: 'ec2', mode: 'chaos', capabilities: { proxy: true, bpfLsm: 'yes' }, lastSeenAt: 5 },
            { computeKind: 'ec2' },
        ] })
        expect(out).toHaveLength(1)
        expect(out[0].mode).toBe('monitor')
        expect(out[0].capabilities).toEqual({ ebpf: false, bpfLsm: false, ptrace: false, seccomp: false, proxy: true, dns: false })
    })

    it('reads the provisioning fields and drops a tamper state it does not know', () => {
        const out = parseSensors({ sensors: [
            { uuid: 's1', deviceUuid: 'd1', enrolledBy: 'chris@example.com', profileName: 'Laptops', tamperState: 'stopped', tamperDetail: 'signal' },
            { uuid: 's2', tamperState: 'exploded' },
            { uuid: 's3' },
        ] })

        expect(out[0]).toMatchObject({ deviceUuid: 'd1', enrolledBy: 'chris@example.com', profileName: 'Laptops', tamperState: 'stopped', tamperDetail: 'signal' })
        expect(out[1].tamperState).toBeUndefined()
        expect(out[2].enrolledBy).toBeUndefined()
    })

    it('keeps only flat detail values, so nothing nested is rendered', () => {
        const out = parseEvents({ events: [{ uuid: 'e', subject: '<img src=x>', detail: { cve: 'CVE-1', nested: { a: 1 } } }] })
        expect(out[0].detail).toEqual({ cve: 'CVE-1' })
        expect(out[0].subject).toBe('<img src=x>')
    })

    it('answers an empty list for a body it does not recognise', () => {
        expect(parseEvents(null)).toEqual([])
        expect(parseSensors({ sensors: 'nope' })).toEqual([])
    })
})

describe('sensorFootprint', () => {
    it('reads memory, average CPU and the inventory time from a heartbeat', () => {
        const [s] = parseSensors({
            sensors: [{
                uuid: 's1', hostname: 'dakwara', mode: 'guard',
                metrics: {
                    uptimeSec: 3600, cpuSec: 1.8, rssBytes: 31 * 1024 * 1024,
                    passes: {
                        inventory: { lastAt: 1, durationMs: 410, ok: true, runs: 1, failures: 0 },
                        feeds: { lastAt: 1, durationMs: 90, ok: false, error: 'HTTP 503', runs: 12, failures: 1 },
                    },
                },
            }],
        })
        const f = sensorFootprint(s?.metrics)
        expect(f?.line).toBe('31 MB memory · under 0.1% CPU · inventory 410 ms')
        expect(f?.failing).toEqual(['rule feeds failing: HTTP 503'])
    })

    it('says nothing for a sensor that reports no metrics', () => {
        const [s] = parseSensors({ sensors: [{ uuid: 's1', hostname: 'h', mode: 'monitor' }] })
        expect(sensorFootprint(s?.metrics)).toBeNull()
    })
})

describe('host pills on the sensor list', () => {
    it('says the open findings, a running or failed check, and an update that rolled back', () => {
        const [s] = parseSensors({ sensors: [{
            uuid: 's', openFindings: 4, analysisState: 'failed',
            updateState: { state: 'rolled_back', from: 'v4.10.1', to: 'v4.10.2', reason: 'never reported' },
        }] })

        expect(s.updateState?.state).toBe('rolled_back')
        expect(hostPills(s).map(p => p.label)).toEqual(['4 open findings', 'Check failed', 'Rolled back v4.10.2'])
    })

    it('says nothing it does not know', () => {
        const [s] = parseSensors({ sensors: [{ uuid: 's', updateState: { state: 'nonsense' } }] })

        expect(s.openFindings).toBeNull()
        expect(s.updateState).toBeNull()
        expect(hostPills(s)).toEqual([])
    })
})

describe('runtimeEcosystem', () => {
    it('names the package manager of an OS purl, and nothing for others', () => {
        expect(runtimeEcosystem('pkg:deb/debian/openssl@3?arch=amd64')).toBe('deb')
        expect(runtimeEcosystem('pkg:alpm/arch/openssl@3')).toBe('arch')
        expect(runtimeEcosystem('pkg:npm/openssl@3')).toBe('')
        expect(runtimeEcosystem('')).toBe('')
    })
})
