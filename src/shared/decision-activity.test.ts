import { describe, expect, it } from 'vitest'
import { DECISION_ACTIVITY_LABELS, decisionActivityLabel } from './decision-activity'

describe(`decision activity labels`, () => {
    it(`names the role-manager activities the transcript and the cockpit show`, () => {
        expect(decisionActivityLabel(`mode_classify`)).toBe(`mode classifier`)
        expect(decisionActivityLabel(`goal_eval_repair`)).toBe(`goal evaluator`)
        expect(DECISION_ACTIVITY_LABELS.plan_eval).toBe(`plan evaluator`)
    })

    it(`reads an unknown activity as its id with spaces, and nothing as empty`, () => {
        expect(decisionActivityLabel(`tool_risk`)).toBe(`tool risk`)
        expect(decisionActivityLabel(undefined)).toBe(``)
        expect(decisionActivityLabel(``)).toBe(``)
    })
})
