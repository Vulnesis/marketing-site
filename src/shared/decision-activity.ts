// The words for a role-manager activity (belai `rolemanager` transcript entries,
// `meta.activity`). The session transcript (BelaiDecision.vue) and the cockpit's
// System One decisions panel (factory-cockpit.ts) both read them here, so one
// decision is named the same way in both places.

export const DECISION_ACTIVITY_LABELS: Readonly<Record<string, string>> = {
    mode_classify: `mode classifier`,
    mode_detect: `intent detector`,
    mode_forced: `mode`,
    mode_goal_length_limit: `goal length`,
    goal_eval: `goal evaluator`,
    goal_eval_repair: `goal evaluator`,
    plan_eval: `plan evaluator`,
    agent_eval: `agent evaluator`,
}

/** A decision skipped because its platform model was switched off is a skip, never an error. */
export const PLATFORM_DISABLED = `platform_disabled`

/** The words a skipped decision shows, wherever decisions are listed (the run step, the cockpit). */
export const skippedDecisionText = (reason: string | undefined): string =>
    reason === PLATFORM_DISABLED ? `skipped: model switched off by the administrator` : `skipped`

/** The label for an activity; an activity this list does not know reads as its id with spaces. Empty in, empty out. */
export const decisionActivityLabel = (activity: string | undefined | null): string => {
    if (!activity) return ``

    return DECISION_ACTIVITY_LABELS[activity] ?? activity.replace(/_/g, ` `)
}
