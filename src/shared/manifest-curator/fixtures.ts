// A small, realistic manifest set for tests and the fixture port: three
// manifests (npm, PyPI, Go), direct packages with problems, and transitive
// packages the manifests do not declare. Versions and counts are sample data.
// Picks are written out by hand, the way the server returns them.
import type { CuratorPackage, CuratorPicks, CuratorVersion, TransitiveInfo, VersionState } from '@/shared/manifest-curator/types'

const STATE: Record<string, VersionState> = { c: 'clean', v: 'vulnerable', m: 'malware' }

// 'c', 'v' or 'm' after the version, and a trailing '!' for outside the allowed range.
const history = (...entries: string[]): CuratorVersion[] => entries.map(entry => {
    const [version, flag] = entry.split(' ')

    return { version, state: STATE[flag.replace('!', '')], inRange: !flag.endsWith('!') }
})

interface Spec {
    file: string
    section?: string
    ecosystem: string
    name: string
    installed: string
    prefix?: string
    problem?: string
    versions: string[]
    picks: CuratorPicks
    transitive?: TransitiveInfo
}

const pkg = (s: Spec): CuratorPackage => ({
    key: `${s.file}::${s.name}`,
    file: s.file,
    section: s.section,
    ecosystem: s.ecosystem,
    name: s.name,
    installed: s.installed,
    prefix: s.prefix,
    problem: s.problem ?? '',
    versions: history(...s.versions),
    picks: s.picks,
    transitive: s.transitive,
})

const npm = (name: string, installed: string, prefix: string, problem: string, versions: string[], picks: CuratorPicks): CuratorPackage => pkg({
    file: 'package.json', section: 'dependencies', ecosystem: 'npm', name, installed, prefix, problem, versions, picks,
})

export const fixturePackages: CuratorPackage[] = [
    npm('react', '18.2.0', '^', '', ['18.2.0 c', '18.3.1 c', '19.1.0 c'],
        { safest: '19.1.0', stable: '18.2.0', latest: '19.1.0', rolling: '19.1.0' }),
    npm('next', '14.1.0', '^', '3 vulnerabilities, 1 with a public exploit', ['14.0.4 v', '14.1.0 v', '14.2.30 c', '15.0.4 v', '15.2.4 v', '15.4.2 c'],
        { safest: '15.4.2', stable: '14.2.30', latest: '15.4.2', rolling: '15.4.2' }),
    npm('express', '4.18.2', '^', '2 vulnerabilities', ['4.18.2 v', '4.19.2 v', '5.0.1 v', '5.1.0 c', '4.21.2 c'],
        { safest: '5.1.0', stable: '4.21.2', latest: '5.1.0', rolling: '4.21.2' }),
    npm('lodash', '4.17.20', '', '1 vulnerability', ['4.17.19 v', '4.17.20 v', '4.17.21 c'],
        { safest: '4.17.21', stable: '4.17.21', latest: '4.17.21', rolling: '4.17.21' }),
    npm('event-stream', '3.3.6', '', 'a malware report', ['3.3.5 c', '3.3.6 m', '4.0.1 c'],
        { safest: '4.0.1', stable: '3.3.5', latest: '4.0.1', rolling: '4.0.1' }),
    npm('zod', '3.22.4', '^', '', ['3.22.4 c', '3.23.8 c', '3.25.76 c'],
        { safest: '3.25.76', stable: '3.22.4', latest: '3.25.76', rolling: '3.25.76' }),
    pkg({
        file: 'package.json', ecosystem: 'npm', name: 'path-to-regexp', installed: '0.1.7', problem: '1 vulnerability',
        versions: ['0.1.7 v', '0.1.10 v', '0.1.12 c', '8.2.0 c!'],
        picks: { safest: '0.1.12', stable: '0.1.12', latest: '0.1.12', rolling: '0.1.12' },
        transitive: {
            parents: ['express'], viaLabel: 'express', chain: 'express 4.18.2 > path-to-regexp 0.1.7',
            section: 'package.json > overrides', rangeNote: 'express asks for ~0.1.x', clearedBy: { parent: 'express', from: '4.21.2' },
        },
    }),
    pkg({
        file: 'package.json', ecosystem: 'npm', name: 'semver', installed: '7.5.1', problem: '1 vulnerability',
        versions: ['7.5.1 v', '7.5.4 v', '7.6.3 c', '7.7.2 c'],
        picks: { safest: '7.7.2', stable: '7.6.3', latest: '7.7.2', rolling: '7.7.2' },
        transitive: {
            parents: ['next'], viaLabel: 'next and 4 more', chain: 'next 14.1.0 > ... > semver 7.5.1',
            section: 'package.json > overrides', rangeNote: 'every parent accepts 7.x',
        },
    }),
    pkg({
        file: 'requirements.txt', section: 'requirements', ecosystem: 'pypi', name: 'requests', installed: '2.28.2', problem: '1 vulnerability',
        versions: ['2.28.2 v', '2.31.0 c', '2.32.4 c'],
        picks: { safest: '2.32.4', stable: '2.31.0', latest: '2.32.4', rolling: '2.32.4' },
    }),
    pkg({
        file: 'requirements.txt', section: 'requirements', ecosystem: 'pypi', name: 'django', installed: '4.2.1', problem: '9 vulnerabilities',
        versions: ['4.2.1 v', '4.2.23 c', '5.0.14 v', '5.2.4 c'],
        picks: { safest: '5.2.4', stable: '4.2.23', latest: '5.2.4', rolling: '5.2.4' },
    }),
    pkg({
        file: 'requirements.txt', ecosystem: 'pypi', name: 'urllib3', installed: '1.26.5', problem: '4 vulnerabilities',
        versions: ['1.26.5 v', '1.26.20 c', '2.0.7 v', '2.5.0 c'],
        picks: { safest: '2.5.0', stable: '1.26.20', latest: '2.5.0', rolling: '2.5.0' },
        transitive: {
            parents: ['requests'], viaLabel: 'requests', chain: 'requests 2.28.2 > urllib3 1.26.5',
            section: 'requirements.txt > transitive pin', rangeNote: 'requests asks for <3',
        },
    }),
    pkg({
        file: 'go.mod', section: 'require', ecosystem: 'golang', name: 'github.com/gin-gonic/gin', installed: 'v1.9.0', problem: '2 vulnerabilities',
        versions: ['v1.9.0 v', 'v1.10.0 c', 'v1.10.1 c'],
        picks: { safest: 'v1.10.1', stable: 'v1.10.0', latest: 'v1.10.1', rolling: 'v1.10.1' },
    }),
    pkg({
        file: 'go.mod', ecosystem: 'golang', name: 'golang.org/x/net', installed: 'v0.17.0', problem: '3 vulnerabilities',
        versions: ['v0.17.0 v', 'v0.38.0 c', 'v0.42.0 c'],
        picks: { safest: 'v0.42.0', stable: 'v0.38.0', latest: 'v0.42.0', rolling: 'v0.42.0' },
        transitive: {
            parents: ['github.com/gin-gonic/gin'], viaLabel: 'github.com/gin-gonic/gin', chain: 'gin v1.9.0 > golang.org/x/net v0.17.0 (indirect)',
            section: 'go.mod > require (indirect)', rangeNote: 'Go takes the highest version any module asks for',
        },
    }),
]

export const fixtureKey = (file: string, name: string): string => `${file}::${name}`
