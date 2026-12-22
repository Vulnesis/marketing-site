// Plans in a Belai transcript: what an ExitPlanMode call hands in, and how the
// plan_review the host records about it takes over (belai-view.ts plansOf).
import { describe, expect, it } from 'vitest'
import type { BelaiEntry } from '@/composables/useBelaiSessions'
import { askOf, planAnswerModel, planArg, planDefaultModel, planKeyForCall, planOptionsOf, planRouteNote, plansOf, planTitle, toolSubject } from './belai-view'

const PLAN = '# Add the plan view\n\n## Summary\n\nRender the plan.\n\n## Key Changes\n\n1. Do it\n'

let seq = 0
const at = (type: string, content: string, meta: Record<string, unknown> = {}, id = `e${seq}`): BelaiEntry =>
    ({ seq: seq++, id, type, content, timestamp: 1000 + seq, meta } as BelaiEntry)

const planCall = (callId: string, plan: string): BelaiEntry =>
    at('assistant', '', { tool_calls: [{ id: callId, name: 'ExitPlanMode', args: JSON.stringify({ plan }) }] })

describe('plan helpers', () => {
    it('reads the plan argument and its title line', () => {
        expect(planArg(JSON.stringify({ plan: PLAN }))).toBe(PLAN)
        expect(planArg('not json')).toBe('')
        expect(planTitle(PLAN)).toBe('Add the plan view')
        expect(planTitle('no heading')).toBe('')
    })

    it('shows an ExitPlanMode row by its plan title, never the raw Markdown', () => {
        expect(toolSubject('ExitPlanMode', JSON.stringify({ plan: PLAN }))).toBe('Add the plan view')
        expect(toolSubject('ExitPlanMode', '{}')).toBe('plan')
    })

    it('lets the plan_review the host recorded take over the call before it', () => {
        seq = 0
        const entries = [
            planCall('c1', PLAN),
            at('ask', 'plan review', { kind: 'plan_review', plan_name: 'plan-view', plan_path: '/p/plan.md', plan: `${PLAN}\nFrom disk.` }, 'ask1'),
            at('ask_answer', 'approved', { ask_id: 'ask1', plan_choice: 'approve_here' }),
        ]
        const plans = plansOf(entries)

        expect(plans).toHaveLength(1)
        expect(plans[0]).toMatchObject({ key: 'ask1', title: 'Add the plan view', path: '/p/plan.md', callId: 'c1' })
        expect(plans[0].markdown).toContain('From disk.')
        expect(plans[0].resolution?.planChoice).toBe('approve_here')
        expect(planKeyForCall(plans, 'c1')).toBe('ask1')
    })

    it('keeps a plan that has no review after it, and falls back to the call when the review has no text', () => {
        seq = 0
        const entries = [
            planCall('c1', PLAN),
            planCall('c2', '# Second\n\n1. step'),
            at('ask', 'plan review', { kind: 'plan_review', plan_name: 'second' }, 'ask2'),
        ]
        const plans = plansOf(entries)

        expect(plans.map(p => p.key)).toEqual(['tool:c1', 'ask2'])
        expect(plans[1]).toMatchObject({ title: 'Second', callId: 'c2' })
        expect(plans[1].markdown).toContain('1. step')
        expect(plans[1].resolution).toBeUndefined()
    })
})

describe('plan review offers', () => {
    it('reads the options, models and estimates a plan_review carries, dropping malformed models', () => {
        const ask = askOf(at('ask', 'plan written: /p.md', {
            kind: 'plan_review',
            options: ['approve_here', 'refine', 7],
            models: [
                { provider: 'anthropic', model: 'claude-opus-5-5', context_window: 1_000_000, current: true },
                { provider: '', model: 'x' },
                'junk',
            ],
            estimates: { plan: 10, base: 0, here: 500, new: 40 },
        }))

        expect(ask.options).toEqual(['approve_here', 'refine'])
        expect(ask.models).toEqual([{ provider: 'anthropic', model: 'claude-opus-5-5', label: undefined, contextWindow: 1_000_000, current: true, fast: false }])
        expect(ask.estimates).toEqual({ plan: 10, base: undefined, here: 500, new: 40 })
        expect(planDefaultModel(ask)?.model).toBe('claude-opus-5-5')
    })

    it('offers all four choices to a host that sent none', () => {
        expect(planOptionsOf(askOf(at('ask', '', { kind: 'plan_review' })))).toEqual(['approve_here', 'approve_new', 'refine', 'stay'])
    })

    it('reads an estimate against a context window', () => {
        expect(planRouteNote(undefined, 1000)).toBeNull()
        expect(planRouteNote(1234, undefined)).toEqual({ text: '≈ 1.2K tok', tone: 'low' })
        expect(planRouteNote(127, 1_000_000)).toEqual({ text: '≈ 127 tok · <1% of 1M', tone: 'low' })
        expect(planRouteNote(170_000, 200_000)).toEqual({ text: '≈ 170K tok · 85% of 200K', tone: 'warn' })
        expect(planRouteNote(250_000, 200_000)).toEqual({ text: '≈ 250K tok · won\'t fit 200K', tone: 'over' })
    })

    it('names a model in the answer only when it is not the session\'s own', () => {
        const ask = askOf(at('ask', '', {
            kind: 'plan_review',
            models: [{ provider: 'a', model: 'main', current: true }, { provider: 'a', model: 'fast' }],
        }))

        expect(planAnswerModel(ask, 'a/main')).toBeUndefined()
        expect(planAnswerModel(ask, 'a/fast')).toEqual({ provider: 'a', model: 'fast' })
        expect(planAnswerModel(ask, 'evil/x')).toBeUndefined()
    })
})
