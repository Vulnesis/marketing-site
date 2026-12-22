import { describe, expect, it } from 'vitest'
import {
    BELAI_AGENT_COUNT_TEXT,
    BELAI_BUILTIN_COUNTS,
    BELAI_BUILTIN_CREWS,
    BELAI_BUILTIN_PROFILES,
    BELAI_CREW_COUNT_TEXT,
    BUILTIN_PROFILE_NAME,
    parseBundle,
    parseCrew,
    parseIndex,
    parseProfile,
} from '@shared/belai-builtins'
import { BUNDLE_FIXTURE } from '@/test/belai-builtins-fixture'

describe('belai builtins parsers', () => {
    it('reads a bundle it could have built', () => {
        expect(parseBundle(JSON.parse(JSON.stringify(BUNDLE_FIXTURE)))).toEqual(BUNDLE_FIXTURE)
    })

    it('refuses a bundle with a bad name, path, colour or avatar', () => {
        const bad = (edit: (b: any) => void) => {
            const b = JSON.parse(JSON.stringify(BUNDLE_FIXTURE))

            edit(b)

            return parseBundle(b)
        }

        expect(bad(b => { b.profiles[0].name = 'scout' })).toBeNull()
        expect(bad(b => { b.skills[0].path = '../../x' })).toBeNull()
        expect(bad(b => { b.avatars[0] = 'x' })).toBeNull()
        expect(bad(b => { b.profiles[0].kanban.onSuccess.list = 'elsewhere' })).toBeNull()
        expect(bad(b => { b.schema = 0 })).toBeNull()
        expect(bad(b => { b.crews[0].members[0].profile = 'x' })).toBeNull()
        // A bad palette drops the face, not the profile.
        expect(bad(b => { b.profiles[0].palette = ['red', 'x', 'y', 'z'] })!.profiles[0].palette).toBeUndefined()
    })

    it('reads the index and refuses one out of shape', () => {
        const entry = { name: 'belai:scout', path: 'internal/agentprofile/builtin/scout.json', sha256: 'a'.repeat(64) }
        const idx = { schema: 2, profiles: [entry], crews: [], skills: [], avatars: [] }

        expect(parseIndex(idx)).toEqual(idx)
        expect(parseIndex({ ...idx, profiles: [{ ...entry, path: 'go.mod' }] })).toBeNull()
        expect(parseIndex({ ...idx, profiles: [{ ...entry, sha256: 'short' }] })).toBeNull()
        expect(parseIndex({ ...idx, schema: 'two' })).toBeNull()
    })

    it('reads a profile file and a crew file', () => {
        expect(parseProfile({ name: 'belai:x', mode: 'single', description: 'd', skills: ['belai-x', 'other'] })).toMatchObject({ skills: ['belai-x'] })
        expect(parseProfile({ name: 'x' })).toBeNull()
        expect(parseCrew({ name: 'belai:c', members: [{ profile: 'belai:a', replicas: 99 }] })).toMatchObject({ members: [{ profile: 'belai:a', replicas: 1 }] })
        expect(parseCrew({ name: 'belai:c', members: [{ profile: 'a' }] })).toBeNull()
    })
})

describe('marketing counts', () => {
    it('are pinned to the Belai index read on 2026-11-23', () => {
        expect(BELAI_BUILTIN_COUNTS).toEqual({ profiles: 58, crews: 6, skills: 6, dependencyProfiles: 12 })
        expect(BELAI_BUILTIN_CREWS).toHaveLength(BELAI_BUILTIN_COUNTS.crews)
        expect(BELAI_AGENT_COUNT_TEXT).toBe('58 built-in agents')
        expect(BELAI_CREW_COUNT_TEXT).toBe('6 crews')
    })

    it('lists every profile and crew once, with builtin-shaped names', () => {
        for (const n of [...BELAI_BUILTIN_CREWS, ...BELAI_BUILTIN_PROFILES]) expect(n).toMatch(BUILTIN_PROFILE_NAME)
        expect(new Set(BELAI_BUILTIN_CREWS).size).toBe(BELAI_BUILTIN_COUNTS.crews)
        expect(new Set(BELAI_BUILTIN_PROFILES).size).toBe(BELAI_BUILTIN_COUNTS.profiles)
        expect(BELAI_BUILTIN_PROFILES.filter(n => n.startsWith('belai:deps-'))).toHaveLength(BELAI_BUILTIN_COUNTS.dependencyProfiles)
    })
})
