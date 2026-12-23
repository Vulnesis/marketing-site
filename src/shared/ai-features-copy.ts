// The words and plan facts of /features/ai. The page is split into section
// components, but every plan claim is made here once: the plan picker, the
// "What each plan adds" steps and the plans table read the same tiers, so they
// cannot disagree. ai-features.test.ts checks that they do not.
//
// Rules for this page: name the plan a feature comes with and link to /pricing,
// never a price; say what a feature does, not a slogan about it.

import { MCP_SURFACE, PIX_SURFACE } from './agent-surface'
import { BELAI_BUILTIN_COUNTS } from './belai-builtins'

/** Plans in order. An index into this list is how a feature says where it starts. */
export const AI_PLANS = ['Community', 'Pro', 'Business', 'Enterprise'] as const

/** How each plan builds on the one before it. */
export const AI_PLAN_BASE = ['Free', 'Everything in Community, plus', 'Everything in Pro, plus', 'Everything in Business, plus'] as const

/** Upstream providers the AI Firewall gateway fronts. */
export const AI_FIREWALL_PROVIDERS = 13

export const AI_PAGE = {
    title: `AI features: secure coding agents and govern every model call`,
    description: `Block malicious packages before a coding agent installs them, control which models and data your teams use, and report on your AI. Free to start on Community.`,
    keywords: `AI security, AI coding agents, AI Firewall, LLM gateway, agent governance, PII redaction, prompt injection, MCP server, agent skills, Claude Code security, Belai, Keleustes, Software Factory, AI inventory, AIBOM, AI bill of materials, EU AI Act, NIST AI RMF, ISO 42001`,
    ldDescription: `Dependency checks for AI coding agents, open source agents built to resist prompt injection, an AI Firewall in front of ${AI_FIREWALL_PROVIDERS} model providers, a Software Factory that opens draft pull requests, and an AI inventory that feeds EU AI Act, NIST AI RMF and ISO/IEC 42001 reports.`,
}

export interface PlanFeature {
    what: string

    /** Index into AI_PLANS of the first plan that includes it. */
    from: number

    /** Wording on the plans after `from`, where the allowance grows. */
    then?: string

    /** Shown instead of the plan name while the feature is locked. */
    lockedLabel?: string
}

/** The hero's plan picker. */
export const HERO_FEATURES: PlanFeature[] = [
    { what: `Known malware blocked at install`, from: 0 },
    { what: `AI Firewall gateway and agent inventory`, from: 0 },
    { what: `AI-BOM and AI inventory`, from: 0 },
    { what: `Software Factory on one machine`, from: 0, then: `Software Factory on unlimited machines` },
    { what: `Provider and model policy`, from: 1 },
    { what: `EU AI Act, NIST AI RMF and ISO/IEC 42001 reports`, from: 1 },
    { what: `Personal data redaction and content rules`, from: 2 },
    { what: `Agent tool rules and approvals`, from: 2 },
    { what: `Package Firewall on every supported registry`, from: 3, lockedLabel: `Enterprise, or add-on` },
]

export type PlanIcon = 'shield' | 'search' | 'sliders' | 'box' | 'laptop' | 'servers' | 'person' | 'gateway' | 'list' | 'report' | 'home'

export interface PlanStep {
    icon: PlanIcon
    title: string
    body: string
}

/** One step per plan, in AI_PLANS order. */
export type PlanSteps = [PlanStep, PlanStep, PlanStep, PlanStep]

export const PLAN_STEPS: Record<'agents' | 'belai' | 'firewall' | 'factory' | 'inventory', PlanSteps> = {
    agents: [
        { icon: 'shield', title: `Known malware blocked`, body: `Guard hooks, ${PIX_SURFACE.skills} skills and all ${MCP_SURFACE.tools} MCP tools.` },
        { icon: 'search', title: `Exploit intelligence`, body: `Full exploit records and AI analysis in the agent's context.` },
        { icon: 'sliders', title: `Agent tool control`, body: `Allow or deny tools, MCP servers, skills and clients through the AI Firewall.` },
        { icon: 'box', title: `Registry enforcement`, body: `Package Firewall on every supported registry, included.` },
    ],
    belai: [
        { icon: 'laptop', title: `One machine`, body: `Both apps are open source. Join one machine to the Software Factory.` },
        { icon: 'servers', title: `Unlimited machines`, body: `Any number of your own hosts, run from one place.` },
        { icon: 'person', title: `Approval for new tools`, body: `An unknown tool or MCP server waits for a person at the AI Firewall.` },
        { icon: 'box', title: `Package Firewall`, body: `Package Firewall included for the packages those machines pull.` },
    ],
    firewall: [
        { icon: 'gateway', title: `Gateway and inventory`, body: `The gateway, your key vault and the agent inventory.` },
        { icon: 'sliders', title: `Provider and model policy`, body: `Approved providers and models only, with decision logs you can turn on.` },
        { icon: 'person', title: `Content and agent rules`, body: `Content rules, personal data redaction, agent rules and approvals.` },
        { icon: 'box', title: `Package Firewall`, body: `Package Firewall on every supported registry.` },
    ],
    factory: [
        { icon: 'laptop', title: `One machine, ${BELAI_BUILTIN_COUNTS.crews} crews`, body: `All ${BELAI_BUILTIN_COUNTS.crews} crews on one machine of yours, with your own model keys.` },
        { icon: 'servers', title: `Unlimited machines`, body: `Any number of your own machines, working side by side.` },
        { icon: 'sliders', title: `Rules on crew model calls`, body: `Content and agent rules on the model calls your crews send through the AI Firewall.` },
        { icon: 'box', title: `Package Firewall`, body: `Package Firewall included for the packages your crews pull.` },
    ],
    inventory: [
        { icon: 'list', title: `AI-BOM and inventory`, body: `AI-BOM and the AI inventory, from code and from traffic.` },
        { icon: 'report', title: `Compliance reports`, body: `EU AI Act, NIST AI RMF and ISO/IEC 42001 reports, ready to export.` },
        { icon: 'person', title: `Rule and approval records`, body: `Approvals and rules record what each tool and MCP server is allowed to do.` },
        { icon: 'home', title: `Self-hosted data platform`, body: `A licence for the self-hosted data platform, included.` },
    ],
}

/** A plans table cell: included, not included, or words such as "Add-on". */
export type PlanCell = true | false | string

export interface PlanRow {
    what: string
    cells: [PlanCell, PlanCell, PlanCell, PlanCell]
}

export const PLAN_ROWS: PlanRow[] = [
    { what: `Guard hooks, skills and MCP tools`, cells: [true, true, true, true] },
    { what: `AI Firewall gateway, key vault and agent inventory`, cells: [true, true, true, true] },
    { what: `AI-BOM and AI inventory`, cells: [true, true, true, true] },
    { what: `Software Factory on your own machines`, cells: [`One machine`, `Any number`, `Any number`, `Any number`] },
    { what: `Exploit records and AI analysis`, cells: [false, true, true, true] },
    { what: `Provider and model policy, decision logs`, cells: [false, true, true, true] },
    { what: `AI compliance reports and exports`, cells: [false, true, true, true] },
    { what: `Content rules and personal data redaction`, cells: [false, false, true, true] },
    { what: `Agent rules and approvals`, cells: [false, false, true, true] },
    { what: `Package Firewall, every supported registry`, cells: [`Add-on`, `Add-on`, `Add-on`, true] },
    { what: `Self-hosted data platform licence`, cells: [false, false, false, true] },
]

export type GateVerdict = 'Passed' | 'Added' | 'Redacted' | 'Removed' | 'Refused' | 'Not reached'

/** The checks a request meets at the gateway, in order, and the plan each one starts on. */
export const FIREWALL_GATES = [
    { name: `Sign in`, plan: AI_PLANS[0] },
    { name: `Provider and model`, plan: AI_PLANS[1] },
    { name: `Agent rules`, plan: AI_PLANS[2] },
    { name: `Content rules`, plan: AI_PLANS[2] },
    { name: `Your provider key`, plan: AI_PLANS[0] },
]

export interface FirewallCase {
    name: string
    sent: string

    /** One verdict per FIREWALL_GATES entry. */
    verdicts: [GateVerdict, GateVerdict, GateVerdict, GateVerdict, GateVerdict]
    label: string
    out: string
    refused?: boolean
}

export const FIREWALL_CASES: FirewallCase[] = [
    {
        name: `Everyday request`,
        sent: `Summarise the release notes for version 4.`,
        verdicts: ['Passed', 'Passed', 'Passed', 'Passed', 'Added'],
        label: `The provider receives`,
        out: `Summarise the release notes for version 4.`,
    },
    {
        name: `Personal data`,
        sent: `Draft a reply to sam@example.com about the refund.`,
        verdicts: ['Passed', 'Passed', 'Passed', 'Redacted', 'Added'],
        label: `The provider receives`,
        out: `Draft a reply to [REDACTED] about the refund.`,
    },
    {
        name: `Unapproved tool`,
        sent: `tools: read_file, run_shell`,
        verdicts: ['Passed', 'Passed', 'Removed', 'Passed', 'Added'],
        label: `The provider receives`,
        out: `tools: read_file`,
    },
    {
        name: `Unapproved model`,
        sent: `model: a model you have not approved`,
        verdicts: ['Passed', 'Refused', 'Not reached', 'Not reached', 'Not reached'],
        label: `Your app gets back`,
        out: `model_denied`,
        refused: true,
    },
]
