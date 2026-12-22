// The "Meet the agents" roster: every Belai builtin profile in exactly one problem group,
// personas only for profiles that exist, and copy that keeps the editorial rules.
import { describe, expect, it } from 'vitest'
import {
    AGENT_LOOKS,
    AGENT_PROBLEMS,
    AGENT_ROSTER,
    STOCK_STRIX,
    agentAvatarSrc,
    agentRing,
    agentTitle,
    firstAgentOf,
    rosterAgentNames,
} from './agent-roster'
import { BELAI_BUILTIN_COUNTS, BELAI_BUILTIN_PROFILES } from './belai-builtins'

const DASHES = /[–—]|--/

describe(`agent roster`, () => {
    it(`lists every builtin profile in exactly one group`, () => {
        const names = rosterAgentNames()

        expect(names).toHaveLength(BELAI_BUILTIN_COUNTS.profiles)
        expect(new Set(names).size).toBe(names.length)
        expect([...names].sort()).toEqual([...BELAI_BUILTIN_PROFILES].sort())
    })

    it(`keeps the fleet ids the home page asks for`, () => {
        const ids = AGENT_PROBLEMS.map(p => p.id)

        for (const id of [`security`, `build`, `dependencies`, `upkeep`]) expect(ids).toContain(id)
        expect(new Set(ids).size).toBe(ids.length)
    })

    it(`gives personas only to profiles Belai ships, each with a whole look`, () => {
        for (const [name, look] of Object.entries(AGENT_LOOKS)) {
            expect(BELAI_BUILTIN_PROFILES as readonly string[]).toContain(name)
            expect(look.reports.length, name).toBeGreaterThan(10)
            expect(look.focus.length, name).toBeGreaterThan(0)
            if (look.avatarId) expect(look.avatarId).toMatch(/^[0-9a-f-]{36}$/)
            if (look.colour) expect(look.colour).toMatch(/^#[0-9a-f]{6}$/)
            expect(Boolean(look.persona), name).toBe(Boolean(look.avatarId))
        }
    })

    it(`serves avatars from the builtins route and falls back to the stock Strix`, () => {
        const id = AGENT_LOOKS[`belai:patcher`].avatarId

        expect(agentAvatarSrc(id)).toBe(`/belai-builtins/raw/internal/agentprofile/builtin/avatars/${id}.svg`)
        expect(agentAvatarSrc(``)).toBe(STOCK_STRIX)
        expect(agentTitle(`belai:patcher`)).toBe(`Kremvax`)
        expect(agentTitle(`belai:deps-go`)).toBe(`belai:deps-go`)
        expect(agentRing(`belai:deps-go`)).toBe(`var(--vx-line-strong)`)
    })

    it(`opens each problem on an agent with a personality when it has one`, () => {
        for (const p of AGENT_PROBLEMS) {
            const first = firstAgentOf(p)

            expect(p.agents.map(a => a.name)).toContain(first)
            if (p.agents.some(a => AGENT_LOOKS[a.name]?.reports)) expect(AGENT_LOOKS[first]?.reports).toBeTruthy()
        }
    })

    it(`writes every claim plainly, with no dash and no retired name`, () => {
        const text = JSON.stringify({ AGENT_PROBLEMS, AGENT_LOOKS, AGENT_ROSTER })

        expect(text).not.toMatch(DASHES)
        expect(text).not.toMatch(/\bPix\b|Vulnetix|dozens/)
        for (const p of AGENT_PROBLEMS) {
            for (const v of [p.problem, p.quality, p.cost, p.assurance, p.novel]) expect(v.length, p.id).toBeGreaterThan(20)
        }
    })

    it(`states the growth from the count the site last pinned`, () => {
        expect(AGENT_ROSTER.was.profiles).toBeLessThan(BELAI_BUILTIN_COUNTS.profiles)
        expect(AGENT_ROSTER.h2.endsWith(AGENT_ROSTER.em)).toBe(true)
    })
})
