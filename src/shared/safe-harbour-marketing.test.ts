// The Safe Harbour marketing module: the copy rules every marketing list keeps, the screenshot
// specs the pages ask for, and the lists it takes from elsewhere rather than retyping.
import { describe, expect, it } from 'vitest'
import * as sh from './safe-harbour-marketing'
import { POLICIES } from './safe-harbour-policies'
import { planSteps } from './container-safety'
import { containerCurationSampleMigration } from './plan-samples/container-curation'
import { publicRoutePaths } from './routes'

const allCopy = (): string => JSON.stringify([
    sh.HOME_SH,
    sh.HOME_SH_STEPS,
    sh.SP_TITLE,
    sh.SP_DESCRIPTION,
    sh.SP_HERO,
    sh.SP_SUMMARY,
    sh.SP_PILLARS,
    sh.SP_PROFILES,
    sh.SP_SCORE_PARTS,
    sh.SP_TRUST,
    sh.SP_MATCHES,
    sh.SP_PLAN_INPUTS,
    sh.SP_PLAN_STEPS,
    sh.SP_PIX,
    sh.SP_PIX_INTRO,
    sh.SP_FAQ,
    sh.SH_SHOTS,
])

describe(`copy rules`, () => {
    it(`has no em dash, en dash or curly quote`, () => {
        expect(allCopy()).not.toMatch(/[–—‘’“”]/)
    })

    it(`avoids the hype and filler words the editorial standard bans`, () => {
        expect(allCopy()).not.toMatch(/seamless|robust|powerful|cutting-edge|game-changing|revolutionary|unlock|supercharge|moreover|furthermore|additionally|in conclusion/i)
    })

    it(`never claims a saving, an SLA or that waiting proves a version safe`, () => {
        expect(allCopy()).not.toMatch(/\d+ ?%|save[sd]? \$|guarantee|SLA\b|proves? (it|a version) safe/i)
    })

    it(`keeps the page title short and the description at search length`, () => {
        expect(sh.SP_TITLE.length).toBeLessThanOrEqual(60)
        expect(sh.SP_DESCRIPTION.length).toBeGreaterThanOrEqual(150)
        expect(sh.SP_DESCRIPTION.length).toBeLessThanOrEqual(180)
    })
})

describe(`what the module takes from elsewhere`, () => {
    it(`uses the four Safe Harbour policies, never a fifth`, () => {
        expect(sh.SP_POLICIES).toBe(POLICIES)
        expect(sh.SP_POLICIES.map(p => p.label)).toEqual([`Safest`, `Stable`, `Latest`, `Rolling`])
    })

    it(`lists the migration steps the console draws, in its order`, () => {
        expect(sh.SP_PLAN_STEPS.map(s => s.title)).toEqual(planSteps(containerCurationSampleMigration, `Safest`).map(s => s.title))
    })

    it(`builds the plan from the SBOM, the build and the deployment`, () => {
        expect(sh.SP_PLAN_INPUTS.map(i => i.title)).toEqual([`The SBOM`, `Where it is built`, `Where it runs`])
    })
})

describe(`links`, () => {
    it(`links only to registered public routes`, () => {
        const links = [...sh.HOME_SH.links, sh.SP_HERO.workspace].map(l => l.to)

        for (const to of links) expect(publicRoutePaths, to).toContain(to)
    })

    it(`anchors each pillar to a section of the page`, () => {
        expect(sh.SP_PILLARS.map(p => p.anchor)).toEqual([`#pillar-base-image`, `#pillar-safe-harbour`, `#pillar-firewall`])
    })
})

describe(`screenshots`, () => {
    it(`requests each capture once, with a placeholder already published`, () => {
        const stems = sh.SH_SHOTS.map(s => s.stem)

        expect(new Set(stems).size).toBe(stems.length)
        expect(stems).toEqual([`sh-containers`, `sh-image-compare`, `sh-image-verdict`, `sh-migrate-plan`, `sh-built-runs`, `sh-packages`, `sh-strix-checks`, `sh-strix-checks-session`])
        for (const s of sh.SH_SHOTS) {
            expect(s.placeholder.name, s.stem).not.toMatch(/^sh-/)
            expect(s.placeholder.alt.length, s.stem).toBeGreaterThan(20)
        }
    })

    it(`asks for whole window captures in both themes, or one theme for a capture supplied in one`, () => {
        for (const s of sh.SH_SHOTS) {
            expect([[`light`, `dark`], [`light`], [`dark`]], s.stem).toContainEqual(s.themes)
            expect(s.width, s.stem).toBe(2880)
            expect(s.height, s.stem).toBeGreaterThanOrEqual(1600)
            expect(s.height, s.stem).toBeLessThanOrEqual(1800)
        }
        expect(sh.SH_SHOTS.filter(s => s.themes.length === 1).map(s => s.stem)).toEqual([`sh-migrate-plan`, `sh-strix-checks-session`])
    })

    it(`says what must be on screen and describes it without numbers`, () => {
        for (const s of sh.SH_SHOTS) {
            expect(s.mustShow.length, s.stem).toBeGreaterThan(20)
            expect(s.alt, s.stem).not.toMatch(/\d|[–—-]/)
            expect(s.route.startsWith(s.byHand ? `/resolve/` : `/resolve/safe-harbour`), s.stem).toBe(true)
        }
    })

    it(`throws on a stem it does not know`, () => {
        expect(sh.shShot(`sh-packages`).stem).toBe(`sh-packages`)
        expect(() => sh.shShot(`sh-nope`)).toThrow()
    })
})
