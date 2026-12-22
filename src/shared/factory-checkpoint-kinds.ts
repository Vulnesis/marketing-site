// The kinds of thing that wait on a person, shared by the cockpit's "Needs you"
// panel (factory-cockpit.ts) and the Checkpoints page (factory-checkpoints.ts) so
// the two never word one differently. The server sends the same ids from
// GET /v1/factory/summary (`needs`) and GET /v1/factory/checkpoints (vdb-site
// docs/factory.md).

export const CHECKPOINT_KINDS = [
    'approval',
    'question',
    'firewall_review',
    'deploy_gate',
    'card_confirm',
    'claim_lapsed',
    'host_offline',
    'pr_draft',
    'pr_ready',
    'card_blocked',
    'card_held',
    'issue_external',
] as const

export type CheckpointKind = typeof CHECKPOINT_KINDS[number]

export interface CheckpointWords {

    /** What the row is, as a person reads it in a list. */
    label: string

    /** The button that opens it. */
    action: string

    /** The kind filter on the Checkpoints page. */
    filter: string
}

export const CHECKPOINT_WORDS: Record<CheckpointKind, CheckpointWords> = {
    approval: { label: 'Waiting for your decision', action: 'Review', filter: 'Approvals' },
    question: { label: 'Question for you', action: 'Answer', filter: 'Questions' },
    firewall_review: { label: 'Capability held for review', action: 'Review', filter: 'Held capabilities' },
    deploy_gate: { label: 'Deployment waiting for approval', action: 'Review on GitHub', filter: 'Deployments' },
    card_confirm: { label: 'Card to confirm', action: 'Confirm', filter: 'Cards to confirm' },
    claim_lapsed: { label: 'Claim lapsed', action: 'Triage', filter: 'Lapsed claims' },
    host_offline: { label: 'Host offline', action: 'Open host', filter: 'Hosts offline' },
    pr_draft: { label: 'Draft pull request', action: 'Review', filter: 'Draft PRs' },
    pr_ready: { label: 'Pull request ready for review', action: 'Review', filter: 'Ready PRs' },
    card_blocked: { label: 'Blocked card', action: 'Unblock', filter: 'Blocked cards' },
    card_held: { label: 'Card held for you', action: 'Decide', filter: 'Held cards' },
    issue_external: { label: 'Issue with no reply from your team', action: 'Reply', filter: 'External issues' },
}

export const isCheckpointKind = (v: string): v is CheckpointKind => (CHECKPOINT_KINDS as readonly string[]).includes(v)
