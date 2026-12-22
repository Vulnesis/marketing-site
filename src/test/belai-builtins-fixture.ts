// A bundle shaped like the one /belai-builtins/bundle.json serves, for tests
// only. The app never reads this file: its builtins come from the Belai
// repository. The names, faces and routes are what the tests assert on.

import type { BuiltinProfile, BuiltinsBundle } from '@shared/belai-builtins'

const route = (list: string, labels: string[] = [], drop: string[] = []) => ({ list, labels, drop_labels: drop })

const worker = (
    name: string, displayName: string, palette: string[], avatarId: string, skill: string,
    lists: string[], labels: string[], onSuccess: ReturnType<typeof route>, onFailure: ReturnType<typeof route>,
    handoffTo: string[] = [], handoffLabels: string[] = [],
): BuiltinProfile => ({
    name, description: `${displayName} test fixture`, mode: 'worker', displayName, palette, avatarId, skills: [skill],
    kanban: { lists, labels, assignedOnly: false, onSuccess, onFailure, handoffTo, handoffLabels },
})

const persona = (name: string, displayName: string, palette: string[], avatarId: string): BuiltinProfile =>
    ({ name, description: `${displayName} test fixture`, mode: 'single', displayName, palette, avatarId, skills: [] })

export const BUNDLE_FIXTURE: BuiltinsBundle = {
    schema: 2,
    ref: 'main',
    fetchedAt: '2026-10-06T00:00:00.000Z',
    pinned: { version: 'v0.121.0', schema: 2 },
    profiles: [
        worker('belai:scout', 'Juniper Tallis', ['#2f8f5b', '#e0a030', '#69ae89', '#e9bb6a'], '2c302f2e-3661-5878-81af-495e448f910f', 'belai-scout', ['backlog'], ['scout'], route('done', [], ['scout']), route(''), ['belai:builder'], ['build']),
        worker('belai:builder', 'Odo Brannigan', ['#d9732a', '#2f5f9e', '#e49a66', '#698cb9'], '85d6dca1-af97-5646-9e64-a704a4677ce0', 'belai-builder', ['backlog'], ['build'], route('review', ['needs-review'], ['build']), route('')),
        worker('belai:reviewer', 'Isadora Pell', ['#8a3a6b', '#5f8f6b', '#ab7194', '#8cae94'], '47b621eb-90fd-53d0-9127-c28e09c2d120', 'belai-reviewer', ['review'], ['needs-review'], route('done', [], ['needs-review']), route('backlog', ['build'], ['needs-review'])),
        worker('belai:vuln-scout', 'Rubber Duck', ['#f2c12e', '#e8742a', '#f6d269', '#ee9b66'], '8a28c058-0f9e-5320-a948-f2b651f08874', 'belai-vuln-scout', ['backlog'], ['vuln-scan'], route('done', [], ['vuln-scan']), route(''), ['belai:patcher'], ['vuln']),
        worker('belai:patcher', 'Kremvax', ['#b3262e', '#46566b', '#c86369', '#7a8594'], '3e8f176f-1538-5d79-b2c7-2eb35edfe989', 'belai-patcher', ['backlog'], ['vuln'], route('review', ['needs-verify'], ['vuln']), route('')),
        worker('belai:verifier', 'Dark Avenger', ['#5b2d91', '#d63a58', '#8968b0', '#e17187'], '52f09d1b-981d-59e9-b770-2eec1e628b49', 'belai-verifier', ['review'], ['needs-verify'], route('done', [], ['needs-verify']), route('backlog', ['vuln'], ['needs-verify'])),
        persona('belai:triage-vulns', 'Calder Moss', ['#3b7dd8', '#e8554e', '#72a1e3', '#ee8580'], '23990ad4-36fe-5143-a3af-8e49e536b8a8'),
        persona('belai:debug', 'Pip Ostrander', ['#7aa22c', '#b5463a', '#9fbc67', '#ca7a71'], '68ecfd9b-2058-5fae-aaf9-f028e781d490'),
    ],
    crews: [
        { name: 'belai:delivery', description: 'Delivery crew fixture', members: [{ profile: 'belai:scout', replicas: 1 }, { profile: 'belai:builder', replicas: 2 }, { profile: 'belai:reviewer', replicas: 1 }] },
        { name: 'belai:security', description: 'Security crew fixture', members: [{ profile: 'belai:vuln-scout', replicas: 1 }, { profile: 'belai:patcher', replicas: 2 }, { profile: 'belai:verifier', replicas: 1 }] },
    ],
    hashes: Object.fromEntries([
        ...['scout', 'builder', 'reviewer', 'vuln-scout', 'patcher', 'verifier', 'debug'].map(n => `internal/agentprofile/builtin/${n}.json`),
        'internal/agentprofile/builtin/belai-triage-vulns.json',
        'internal/agentprofile/crews/delivery.json',
        'internal/agentprofile/crews/security.json',
    ].map(p => [p, 'a'.repeat(64)])),
    skills: ['scout', 'builder', 'reviewer', 'vuln-scout', 'patcher', 'verifier'].map(n => ({ name: `belai-${n}`, path: `internal/skills/builtin/belai-${n}/SKILL.md` })),
    avatars: [
        '2c302f2e-3661-5878-81af-495e448f910f',
        '85d6dca1-af97-5646-9e64-a704a4677ce0',
        '47b621eb-90fd-53d0-9127-c28e09c2d120',
        '8a28c058-0f9e-5320-a948-f2b651f08874',
        '3e8f176f-1538-5d79-b2c7-2eb35edfe989',
        '52f09d1b-981d-59e9-b770-2eec1e628b49',
        '23990ad4-36fe-5143-a3af-8e49e536b8a8',
        '68ecfd9b-2058-5fae-aaf9-f028e781d490',
    ],
}
