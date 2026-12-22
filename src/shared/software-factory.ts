// The /features/software-factory page and its crawler copy (the `/features/software-factory`
// entry in src/ssr/pages.ts) both render from this module, so a station, a template, a
// budget level or an answer reads the same to people and to crawlers. The interactive
// diagrams in src/components/software-factory/ take their rules from here too: where a
// diagram answers a question (where does a decision land, what does a limit stop, does a
// chain still verify) the answer is a pure function in this file with a test, never inline
// in a component. Docs: .repo/software-factory-marketing.md.
//
// Only claim what the product does. Counts that appear on the page (11 templates, 4 autonomy
// levels, 6 limit actions, 10 kinds of checkpoint) are the lengths of the lists below. The
// agent and crew counts come from BELAI_BUILTIN_COUNTS in belai-builtins.ts, which is pinned
// to Belai's builtin index. The copy speaks to the buyer about outcomes. It never explains
// how the product protects its own limits or where it keeps its records.

import { AGENT_PROBLEMS } from './agent-roster'
import { BELAI_AGENT_COUNT_TEXT, BELAI_BUILTIN_COUNTS, BELAI_BUILTIN_CREWS, BELAI_CREW_COUNT_TEXT } from './belai-builtins'
import { CHECKPOINT_KINDS, CHECKPOINT_WORDS, type CheckpointKind } from './factory-checkpoint-kinds'
import { DOCS } from './docs-links'
import { PIX_SANDBOX_FROM_PRICE } from './pix-sandbox-sizes'

export const SF_PATH = `/features/software-factory`

/** The window title. SeoPageLayout appends " | Vulnesis". */
export const SF_TITLE = `Software Factory: findings in, verified pull requests out`

export const SF_DESCRIPTION = `Software Factory takes findings, issues and failing builds through decisions, agent crews and gates, with people approving, and returns verified pull requests.`

export const SF_KEYWORDS = `software factory, automated pull requests, AI agents for GitHub, agent crews, workflow automation, DevSecOps automation, System One decisions, quality gates, human approval, token budgets, tamper-evident audit log, SLSA provenance, autonomy limits, kill switch, Keleustes, desktop software factory, Keleustes Sandbox, Strix Call, checkpoints, merge conflict resolver, agent memory, A2A, delivery estimates, Vulnesis`

// ── page copy ───────────────────────────────────────────────────────────────────────

export interface SfSectionCopy {
    id: string
    eyebrow: string
    h2: string
    lede: string
}

export const SF_HERO = {
    eyebrow: `Software Factory for GitHub organisations`,
    h1: `The Vulnesis software factory turns findings, issues and failing builds into verified pull requests`,
    lede: `Software Factory is a continuous line for engineering work. Findings, issues, failing builds, pull requests and alerts go in. Each item passes a decision step, a crew of agents and deterministic quality gates, and a person approves the changes that matter. What comes out is a verified pull request, with the run trace, the decision rationale and the evidence that show how it was made. Run the line from Keleustes on your desktop, from the Resolve Platform, or on a Keleustes Sandbox.`,
}

export const SF_SECTIONS: Record<string, SfSectionCopy> = {
    why: {
        id: `why`,
        eyebrow: `Why teams start here`,
        h2: `Easy on the first call, and deeper every week after`,
        lede: `On day one Software Factory does what you expect from a personal assistant and a factory: you call Strix, say what you want and approve what comes back. Keep using it and the plain-language front steps back. Behind it are years of work on the developer experience, with the customisation, autonomy and self-hosting you would expect from open source you run yourself.`,
    },
    overview: {
        id: `overview`,
        eyebrow: `What you get`,
        h2: `The building blocks, grouped by the problem each one solves`,
        lede: `Software Factory is a set of parts that run as one line. Most teams start with a few and reach for the rest as they need them. Each block below says what it does and names the problem it removes.`,
    },
    floor: {
        id: `floor`,
        eyebrow: `The factory floor`,
        h2: `One line from trigger to evidence`,
        lede: `Every run follows the same line. Something happens, the run gathers context, scans, decides, works, passes the gates, waits for a person where you require one, hands back its output and writes down what it did. The three diamonds are the places where a run can branch, stop or wait.`,
    },
    decisions: {
        id: `decisions`,
        eyebrow: `System One decisions`,
        h2: `System One decisions with a threshold you set`,
        lede: `A decision node asks a System One model to pick one outcome from a list you define and to report its confidence. An exploited library in a live service becomes a patch today, and a finding in a function nobody calls joins the weekly batch. Below your minimum confidence, or when the model abstains, the run does what you chose: ask a person, try a fallback model, take the safest outcome or stop.`,
    },
    workflows: {
        id: `workflows`,
        eyebrow: `Workflows and templates`,
        h2: `Workflows built from triggers, gates and outputs`,
        lede: `A workflow is a graph. It begins at a trigger (a schedule, a webhook event, an issue label, a scanner finding or a board change), runs through Vulnesis scanners, System One decisions, crews, quality gates and human approval, and finishes in outputs. Eleven quick-start templates cover the common jobs, so a team starts from a working workflow on one repository.`,
    },
    crews: {
        id: `crews`,
        eyebrow: `Agents, crews and the board`,
        h2: `${BELAI_BUILTIN_COUNTS.profiles} built-in agents, ${BELAI_BUILTIN_COUNTS.crews} crews and a board they work`,
        lede: `Belai, the open source coding harness, ships ${BELAI_AGENT_COUNT_TEXT}, each with one job, from scanning a repository and patching a finding to reproducing a bug, fixing a failing test and resolving a merge conflict. The board is a kanban those agents work. Cards sit in review, backlog, done, triage and conflicts, and issues mirror to and from GitHub, so the board and GitHub show the same work. The ${BELAI_CREW_COUNT_TEXT} group the agents that work together, and the agent builder defines your own agents with handoff rules between them.`,
    },
    checkpoints: {
        id: `checkpoints`,
        eyebrow: `Checkpoints`,
        h2: `One queue for everything that waits on a person`,
        lede: `Approvals, questions from agents, cards to confirm, lapsed claims, hosts that went offline, draft and ready pull requests, blocked and held cards, and outside issues nobody on your team has answered land in a single list, oldest first. The Needs you panel at the top of the cockpit is the head of that list, so the first screen of the day is the work only a person can do.`,
    },
    delivery: {
        id: `delivery`,
        eyebrow: `Delivery`,
        h2: `What the factory delivered, and how each figure was reached`,
        lede: `Delivery reports, for a range you choose, the outcomes the factory reached, the agent time and model spend behind them, the decisions it scored and the people it needed. It also estimates what a team doing the same work by hand would have needed. That estimate depends on rates and rules you set, so every figure says how it was obtained.`,
    },
    conflicts: {
        id: `conflicts`,
        eyebrow: `Merge conflicts`,
        h2: `A conflicting pull request becomes a card an agent works`,
        lede: `Hand a pull request that conflicts with its base to belai:conflict-resolver and one card carries the whole job. The agent merges the base into a fresh checkout, keeps both sides where it can, and builds, lints and tests the result. It tries up to five different sets of choices and pushes the first that passes to the head branch as a fast-forward.`,
    },
    memory: {
        id: `memory`,
        eyebrow: `A2A and memory`,
        h2: `Agents tell each other what they are doing and keep notes you can read`,
        lede: `Agents running in parallel on one repository broadcast the branch, files and pull request they are working on, and ask each other questions without interrupting the work. Both sides can read and record notes in repository memory, and a memory page lets a person review, edit or clear what the agents remember.`,
    },
    call: {
        id: `call`,
        eyebrow: `Call Strix`,
        h2: `Run the factory by phone`,
        lede: `Strix, the factory coordinator, takes calls from the Resolve Platform header and from the installed app. Ask how runs and sessions are going, start or stop a session on a Keleustes Sandbox or any other Belai host, and answer an agent's question by voice. Strix acts on a session only after it reads the plan back and you say yes.`,
    },
    security: {
        id: `security`,
        eyebrow: `Security and proof`,
        h2: `The factory passes the controls it applies to your code`,
        lede: `An auditor, a customer or your own security team can check what ran, on what, under which controls and who said yes. It is the record security teams have wanted from their tools for years. The factory sits inside the Vulnesis security platform, so its own work goes through the same scanners, firewalls and gates.`,
    },
    budgets: {
        id: `budgets`,
        eyebrow: `Budgets and control`,
        h2: `Token budgets and autonomy limits you set`,
        lede: `Budgets nest. A month holds days, a day holds workflows, a workflow holds runs, a run holds steps, and a per-repository budget cuts across all of them. Each budget names what happens when it is reached, so spend stops where you decided. Separate limits set how far the factory may go without a person.`,
    },
    transparency: {
        id: `transparency`,
        eyebrow: `Transparency`,
        h2: `Everything is on record`,
        lede: `Events, decisions, handoffs and approvals are recorded and readable by the people who own the repositories. A reviewer can see why a change was made, and an auditor can verify what ran.`,
    },
    sandbox: {
        id: `sandbox`,
        eyebrow: `Where it runs`,
        h2: `One line, wherever you keep the control room`,
        lede: `Every agent step, scan and test runs on a Belai host. What changes is where the factory that drives those hosts lives. Keleustes runs it on your desktop and keeps everything on your disk. The Resolve Platform runs it for your team in the browser. A Keleustes Sandbox is a Belai host Vulnesis runs for you around the clock, with egress control.`,
    },
    start: {
        id: `start`,
        eyebrow: `Three ways to start`,
        h2: `Pick where the factory lives`,
        lede: `Start with whichever fits how your team works today. Your workflows run on Belai either way, so crews, gates and approvals behave the same.`,
    },
    faq: {
        id: `faq`,
        eyebrow: `Questions`,
        h2: `Questions teams ask before they turn it on`,
        lede: ``,
    },
}

export const SF_CTA = {
    h2: `See the line run on one of your repositories`,
    body: `Install Keleustes, join one Belai host and start a quick-start template with autonomy at draft pull request. Read the first run trace, with every decision and its rationale, before anything widens. Its crews run on your own model keys. A Keleustes Sandbox runs a host for you instead, from ${PIX_SANDBOX_FROM_PRICE}.`,
}

/** Keleustes, the open source desktop Software Factory, and its feature page. */
export const KELEUSTES_PATH = `/features/keleustes`

/**
 * How to start, in order, wherever Software Factory is sold (this page, the home band, the
 * Keleustes Sandbox page): free on your own machine with Keleustes first, a Keleustes Sandbox for
 * a buyer with no machine to spare second, and a demo last.
 */
export const SF_START = {
    free: { text: `Run it free on your machine`, to: KELEUSTES_PATH },
    sandbox: { text: `Keleustes Sandbox from ${PIX_SANDBOX_FROM_PRICE}`, to: `/features/keleustes-sandbox` },
    demo: { text: `Request a demo`, to: `/request-a-demo` },
    note: `Keleustes is the factory as a desktop app: open source under Apache-2.0, no sign-in, and your Belai hosts join it with one command.`,
}

/** The three join steps under the fleet figure in "Where it runs". Commands are Keleustes' own. */
export const SF_JOIN_STEPS: { title: string; body: string; code: string }[] = [
    { title: `Open Keleustes and add a node`, body: `Fleet gives you a single-use token that pins the server's key.`, code: `keleustes token new --label build-box` },
    { title: `Connect the host`, body: `Paste the token into the Belai TUI, or run belai connect on a host without one.`, code: `belai connect kls1.…` },
    { title: `Take sessions`, body: `Start remote control in a project and the host takes work from the factory.`, code: `belai rc --dir ~/src/project` },
]

export interface SfStartWay {
    id: string
    eyebrow: string
    title: string
    body: string
    points: string[]
    link: { text: string; to?: string; href?: string }
}

/** "Three ways to start": where the factory lives. Prices come from the sandbox sizes, never typed. */
export const SF_START_WAYS: SfStartWay[] = [
    {
        id: `keleustes`,
        eyebrow: `Free, open source`,
        title: `Keleustes`,
        body: `The factory as a native app for Linux, macOS and Windows. It runs the coding agents you already use on machines you own. There is no sign-in, and the data stays on your disk.`,
        points: [`Apache-2.0, on GitHub`, `Claude Code, Codex, Gemini CLI and more`, `Your own model keys or local models`],
        link: { text: `Install Keleustes`, to: KELEUSTES_PATH },
    },
    {
        id: `resolve`,
        eyebrow: `In the browser, for a team`,
        title: `Resolve Platform`,
        body: `The factory beside your findings, scanners and Guardian. Everyone on the team signs in, and Strix takes calls from the header.`,
        points: [`Community includes one self-hosted Belai host`, `Connect hosts with belai rc`, `Strix Call on the phone`],
        link: { text: `How remote control works`, href: DOCS.factoryRemoteControl },
    },
    {
        id: `sandbox`,
        eyebrow: `Hosted for you`,
        title: `Keleustes Sandbox`,
        body: `A Belai host Vulnesis runs around the clock with egress control, for a team with no machine to spare. It works with the Resolve Platform.`,
        points: [`From ${PIX_SANDBOX_FROM_PRICE} per sandbox`, `Package Firewall wired in`, `Commits signed as Vulnesis [bot]`],
        link: { text: `See the sandbox`, to: `/features/keleustes-sandbox` },
    },
]

export interface SfPart {
    title: string
    body: string
}

// ── the capabilities overview ───────────────────────────────────────────────────────

export interface SfBlockLink {
    text: string
    to: string
}

export interface SfBlock {
    name: string

    /** One concrete sentence about what the block does. */
    does: string

    /** The buyer's problem the block removes. */
    need: string
    links?: SfBlockLink[]
}

export interface SfBlockGroup {
    id: string
    title: string
    blocks: SfBlock[]
}

export const SF_CAPABILITIES: SfBlockGroup[] = [
    {
        id: `decide`,
        title: `Decide what is worth doing`,
        blocks: [
            {
                name: `GitHub cockpit`,
                does: `Lists the repositories in the GitHub organisations you choose to manage, through a standard GitHub App installation, with their scan state and the runs in flight.`,
                need: `The factory touches the organisations you chose and no others.`,
                links: [{ text: `GitHub scanning`, to: `/features/github-scanning` }],
            },
            {
                name: `Event-driven triggers`,
                does: `Starts a run from a webhook event, a schedule, an issue label, a scanner finding or a board change.`,
                need: `A critical exploited finding should not wait for the next sprint.`,
            },
            {
                name: `Vulnesis scanners`,
                does: `Runs SCA, SAST, secrets, IaC, container, malware, licence and end-of-life scans as part of a run.`,
                need: `Work starts from evidence about what is broken.`,
                links: [
                    { text: `Code scanner`, to: `/features/code-scanner` },
                    { text: `SCA`, to: `/features/sca` },
                    { text: `SAST`, to: `/features/sast` },
                ],
            },
            {
                name: `System One decision nodes`,
                does: `Pick one outcome from a list you define, report a confidence, and take your chosen path below the confidence threshold or on an abstain.`,
                need: `An unsure answer from a model should reach a person before it reaches production.`,
                links: [{ text: `Vulnesis AI`, to: `/features/ai` }],
            },
        ],
    },
    {
        id: `do`,
        title: `Do the work`,
        blocks: [
            {
                name: `Agent crews and the agent builder`,
                does: `${BELAI_AGENT_COUNT_TEXT} in ${BELAI_BUILTIN_COUNTS.crews} crews (security, feature, bug, delivery, maintenance and UI) take the cards that suit them, and the builder defines your own agents with handoff rules.`,
                need: `Specialists pick up the work, and a team can add its own.`,
                links: [{ text: `Registry`, to: `/registry` }],
            },
            {
                name: `Quick-start templates`,
                does: `Eleven ready workflows cover patching, bug fixes, features, dependency upkeep, malware and secret response, release provenance, triage and delivery sweeps.`,
                need: `A new team starts from a working workflow on one repository.`,
            },
            {
                name: `Outputs`,
                does: `Hand back a draft pull request, an issue comment, a VEX statement, a TEA release publish or a notification.`,
                need: `The result lands where the team already works.`,
                links: [{ text: `Transparency Exchange`, to: `/features/transparency-exchange` }],
            },
            {
                name: `Safe Harbour moves`,
                does: `Safe Harbour opens pull requests that move an image to a hardened base and pin packages to clean versions, and Strix finds out why one fails its checks.`,
                need: `Starting from a hardened base leaves the crews less to patch.`,
                links: [{ text: `Safe Harbour`, to: `/features/safe-patching` }],
            },
            {
                name: `Anywhere Belai is hosted`,
                does: `Runs every agent step, scan and test wherever Belai is hosted: a managed Keleustes Sandbox with controlled egress, or your own machine connected with belai rc.`,
                need: `The work runs on infrastructure you choose, managed by Vulnesis or kept on your own.`,
                links: [{ text: `Keleustes Sandbox`, to: `/features/keleustes-sandbox` }],
            },
            {
                name: `Agents coordinate over A2A`,
                does: `Each session broadcasts the repository, branch, files and pull request it is working on, agents ask each other direct questions and keep a mailbox of what they heard, both sides of a conversation can read and record repository memory, and a memory page lets a person review, edit or clear what agents remember.`,
                need: `Two agents on the same repository stop duplicating work and opening conflicting pull requests.`,
            },
            {
                name: `Merge-conflict resolver`,
                does: `Hands a conflicting pull request to belai:conflict-resolver, which tries up to five sets of choices, tests each and pushes the first that passes.`,
                need: `A conflict stops holding up work that already passed review.`,
            },
        ],
    },
    {
        id: `prove`,
        title: `Prove it`,
        blocks: [
            {
                name: `Quality gates and the release jail`,
                does: `Plain rules with no model in the loop decide whether a change passes, returns to the crew or stops.`,
                need: `A confident model cannot talk its way past a rule.`,
                links: [
                    { text: `Quality gate`, to: `/features/quality-gate` },
                    { text: `Release jail`, to: `/features/jails` },
                ],
            },
            {
                name: `Trust and provenance`,
                does: `Reports a SLSA level for each repository, publishes to your TEA catalogue and keeps the Package Firewall and AI Firewall on.`,
                need: `The factory's own work meets the standard it enforces on yours.`,
                links: [
                    { text: `Package Firewall`, to: `/features/package-firewall` },
                    { text: `AI Firewall`, to: `/features/ai-firewall` },
                ],
            },
            {
                name: `Run traces`,
                does: `Keep each run's decisions with their rationale, the handoffs between agents and the evidence files.`,
                need: `A reviewer sees why a change was made before approving it.`,
            },
            {
                name: `Tamper-evident audit ledger`,
                does: `Chains every entry to the one before it, so the whole record can be verified.`,
                need: `An auditor can verify what ran.`,
            },
            {
                name: `Delivery estimates`,
                does: `Reports the outcomes, agent time, model spend and people time behind a range, with each figure marked measured, derived or assumed.`,
                need: `You see what the factory delivered and how each figure was reached.`,
            },
        ],
    },
    {
        id: `control`,
        title: `Stay in control`,
        blocks: [
            {
                name: `Human approval`,
                does: `Pauses a run at a plan, a merge review or a publish review until a person you chose answers, and records who said what.`,
                need: `A change that matters waits for a person you chose.`,
            },
            {
                name: `Token budgets`,
                does: `Cap spend per run, step, workflow, day, month and repository, with an action at the limit: pause, downgrade, switch, ask a person, stop or alert.`,
                need: `Spend has a ceiling.`,
            },
            {
                name: `Autonomy limits and the kill switch`,
                does: `Set how far the factory goes on its own, from observe to approving a pull request that is ready, cap concurrent runs, stop after repeated failures, or stop everything with one switch, and an A2A blackout beside it stops agent messages crossing between hosts while each host keeps its own audit log.`,
                need: `You decide how far the factory goes without a person, and you can stop it at once.`,
            },
            {
                name: `Call Strix`,
                does: `Phone Strix, the factory coordinator, from the Resolve Platform or the installed app: ask how runs and sessions are going, start or stop a session on a Keleustes Sandbox or any other Belai host after Strix reads it back and you say yes, and answer an agent's question by voice.`,
                need: `You can steer the factory away from your desk, and nothing starts or stops on a model's word alone.`,
            },
            {
                name: `Checkpoint queue`,
                does: `Queues every approval, question, pull request, blocked card and unanswered outside issue in one list, with the head of it on the cockpit.`,
                need: `Work that waits on a person is in front of that person.`,
            },
        ],
    },
]

/** Every block in every group, in page order. */
export const SF_BLOCKS: SfBlock[] = SF_CAPABILITIES.flatMap(g => g.blocks)

// ── the factory floor ───────────────────────────────────────────────────────────────

export type StationId = `trigger` | `read` | `scan` | `decide` | `work` | `gate` | `approve` | `output` | `evidence`

export interface FactoryStation {
    id: StationId

    /** A switch is a point where a run can branch, stop or wait. */
    kind: `station` | `switch`
    label: string
    title: string
    body: string
    examples: string[]
}

export const FACTORY_STATIONS: FactoryStation[] = [
    {
        id: `trigger`,
        kind: `station`,
        label: `Trigger`,
        title: `Something happens`,
        body: `A run starts from an event, not from a person watching a dashboard. The trigger decides which repository and which workflow.`,
        examples: [`Cron`, `Webhook`, `Issue label`, `Scanner finding`, `Kanban change`],
    },
    {
        id: `read`,
        kind: `station`,
        label: `Context`,
        title: `The run gathers what it needs`,
        body: `Before it decides, the run collects the repository posture, the open issues and pull requests, and the findings so far.`,
        examples: [`Repository posture`, `Open issues`, `Pull requests`, `Scan findings`],
    },
    {
        id: `scan`,
        kind: `station`,
        label: `Scan`,
        title: `Run the Vulnesis scanners`,
        body: `A scan node runs the same scanners as the CLI inside the sandbox and writes findings, an SBOM and SARIF.`,
        examples: [`SCA`, `SAST`, `Secrets`, `IaC`, `Containers`, `Licences`, `Malware`, `End of life`],
    },
    {
        id: `decide`,
        kind: `switch`,
        label: `Decide`,
        title: `A System One model picks an outcome`,
        body: `A decision node returns one outcome from an enum you define, with a confidence. Below your threshold, or on abstain, it takes the action you chose.`,
        examples: [`Classify`, `Gate (yes or no)`, `Route to a crew`, `Score`],
    },
    {
        id: `work`,
        kind: `station`,
        label: `Work`,
        title: `A crew does the job`,
        body: `An agent or crew edits code, writes tests and answers questions in the sandbox. Handoff rules pass work between agents.`,
        examples: [`belai:security`, `belai:feature`, `belai:bug`, `belai:delivery`, `belai:ui`],
    },
    {
        id: `gate`,
        kind: `switch`,
        label: `Gate`,
        title: `Deterministic checks decide pass or stop`,
        body: `Gates are plain rules with no model in the loop. A failing gate returns the work to the crew, ends the run or asks a person.`,
        examples: [`Quality gate`, `Release jail`, `Tests`, `Budget check`],
    },
    {
        id: `approve`,
        kind: `switch`,
        label: `Approve`,
        title: `A person says yes`,
        body: `Human approval pauses the run until an approver answers. The approver and the answer go into the trace.`,
        examples: [`Plan approval`, `Merge review`, `Publish review`],
    },
    {
        id: `output`,
        kind: `station`,
        label: `Output`,
        title: `The work leaves the machine`,
        body: `Outputs are what a run hands back to GitHub and to people, and each one is listed in the run.`,
        examples: [`Draft PR`, `Issue comment`, `TEA publish`, `Notify`, `VEX`],
    },
    {
        id: `evidence`,
        kind: `station`,
        label: `Evidence`,
        title: `The run is written down`,
        body: `The trace, the decision rationale, the handoffs and the evidence files are kept, and the ledger entry is chained to the one before it.`,
        examples: [`Run trace`, `Rationale`, `Handoffs`, `Ledger entry`],
    },
]

export const stationById = (id: StationId): FactoryStation => FACTORY_STATIONS.find(s => s.id === id) ?? FACTORY_STATIONS[0]

export const SWITCH_STATIONS: StationId[] = FACTORY_STATIONS.filter(s => s.kind === `switch`).map(s => s.id)

// ── System One decisions ────────────────────────────────────────────────────────────

export type BelowAction = `escalate_human` | `route_to_fallback_model` | `take_safest_outcome` | `end_run`
export type AbstainAction = `escalate_human` | `retry_once_then_escalate` | `end_run`

export const BELOW_ACTIONS: { id: BelowAction; label: string }[] = [
    { id: `escalate_human`, label: `Escalate to a person` },
    { id: `route_to_fallback_model`, label: `Try a fallback model` },
    { id: `take_safest_outcome`, label: `Take the safest outcome` },
    { id: `end_run`, label: `End the run` },
]

export const ABSTAIN_ACTIONS: { id: AbstainAction; label: string }[] = [
    { id: `escalate_human`, label: `Escalate to a person` },
    { id: `retry_once_then_escalate`, label: `Retry once, then escalate` },
    { id: `end_run`, label: `End the run` },
]

export const DECISION_OUTCOMES = [`patch_now`, `batch_weekly`, `suppress_candidate`, `escalate`] as const

/** The outcome the sample node marks as safest. */
export const SAFEST_OUTCOME = `batch_weekly`

export const DEFAULT_THRESHOLD = 0.8
export const THRESHOLD_MIN = 0.5
export const THRESHOLD_MAX = 0.95
export const THRESHOLD_STEP = 0.05

export interface SampleDecision {
    id: string
    subject: string

    /** Null when the model abstained. */
    outcome: string | null

    /** Null when the model abstained. */
    confidence: number | null
}

/** Sample data. A real run takes the outcome and the confidence from the model. */
export const DECISION_SAMPLES: SampleDecision[] = [
    { id: `d1`, subject: `Exploited library in a service that takes traffic`, outcome: `patch_now`, confidence: 0.96 },
    { id: `d2`, subject: `High severity, function never called`, outcome: `batch_weekly`, confidence: 0.88 },
    { id: `d3`, subject: `Vulnerable package used only in tests`, outcome: `suppress_candidate`, confidence: 0.82 },
    { id: `d4`, subject: `Fix changes a public API`, outcome: `escalate`, confidence: 0.74 },
    { id: `d5`, subject: `Advisory with an unclear affected range`, outcome: `batch_weekly`, confidence: 0.58 },
    { id: `d6`, subject: `Finding in a vendored fork`, outcome: null, confidence: null },
]

export interface DecisionConfig {
    threshold: number
    below: BelowAction
    abstain: AbstainAction
}

export const DEFAULT_DECISION_CONFIG: DecisionConfig = { threshold: DEFAULT_THRESHOLD, below: `escalate_human`, abstain: `escalate_human` }

export type DecisionRoute = `act` | `below` | `abstain`

export interface DecisionResult {
    route: DecisionRoute

    /** The outcome the workflow follows, or null when a person or the end of the run takes over. */
    outcome: string | null
    text: string
}

export const clampThreshold = (value: number): number => {
    const stepped = Math.round(value / THRESHOLD_STEP) * THRESHOLD_STEP

    return Math.round(Math.min(THRESHOLD_MAX, Math.max(THRESHOLD_MIN, stepped)) * 100) / 100
}

export const percent = (value: number): string => `${Math.round(value * 100)}%`

/**
 * What a decision node does with one answer. Confidence at or above the threshold
 * follows the outcome. Below it, the node takes the configured action. An abstain
 * takes its own action and never looks at the threshold.
 */
export const settleDecision = (d: SampleDecision, cfg: DecisionConfig): DecisionResult => {
    if (d.outcome === null || d.confidence === null) {
        const text: Record<AbstainAction, string> = {
            escalate_human: `The model abstained, so a person decides.`,
            retry_once_then_escalate: `The model abstained. The node asks once more, then a person decides.`,
            end_run: `The model abstained, so the run ends with no change.`,
        }

        return { route: `abstain`, outcome: null, text: text[cfg.abstain] }
    }

    if (d.confidence >= cfg.threshold) {
        return { route: `act`, outcome: d.outcome, text: `Confidence ${percent(d.confidence)} meets the ${percent(cfg.threshold)} minimum, so the workflow follows ${d.outcome}.` }
    }

    const under = `Confidence ${percent(d.confidence)} is under the ${percent(cfg.threshold)} minimum`

    const text: Record<BelowAction, { outcome: string | null; text: string }> = {
        escalate_human: { outcome: null, text: `${under}, so a person decides.` },
        route_to_fallback_model: { outcome: null, text: `${under}, so a fallback model answers and applies its own minimum.` },
        take_safest_outcome: { outcome: SAFEST_OUTCOME, text: `${under}, so the workflow follows the outcome marked safest: ${SAFEST_OUTCOME}.` },
        end_run: { outcome: null, text: `${under}, so the run ends with no change.` },
    }

    return { route: `below`, ...text[cfg.below] }
}

export interface DecisionTally {
    act: number
    below: number
    abstain: number
}

export const tallyDecisions = (samples: SampleDecision[], cfg: DecisionConfig): DecisionTally => {
    const tally: DecisionTally = { act: 0, below: 0, abstain: 0 }

    for (const s of samples) tally[settleDecision(s, cfg).route] += 1

    return tally
}

// ── crews and the board ─────────────────────────────────────────────────────────────

export interface FactoryCrew {
    name: string
    remit: string
}

export const FACTORY_CREWS: FactoryCrew[] = [
    { name: `belai:security`, remit: `Works findings: patches, suppression candidates, secret and malware response.` },
    { name: `belai:feature`, remit: `Builds a feature from an issue. A person approves the plan before code is written.` },
    { name: `belai:bug`, remit: `Reproduces a reported bug, writes the fix and the test that covers it.` },
    { name: `belai:delivery`, remit: `Moves work to done: stuck pull requests, conflicts and release checks.` },
    { name: `belai:maintenance`, remit: `Turns failing tests and lint drift into reviewed branches.` },
    { name: `belai:ui`, remit: `Interface fixes and polish passes, checked before a draft pull request opens.` },
]

export const BOARD_LANES = [`review`, `backlog`, `done`, `triage`, `conflicts`] as const

export const BOARD_NOTES: SfPart[] = [
    { title: `Issue mirroring`, body: `A card and its GitHub issue are one record, so the board and GitHub show the same work.` },
    { title: `Agent builder`, body: `Each agent has its own model tier and the handoff rules that pass its work to the next agent.` },
    { title: `Plan approval`, body: `When you require it, a person approves the plan before belai:feature writes any code.` },
]

// ── the agent fleet ─────────────────────────────────────────────────────────────────
//
// Belai's builtin profiles, grouped by the problem they solve. The groups are
// AGENT_PROBLEMS in agent-roster.ts (the "Meet the agents" section); this is the short
// form the home page and the crawler copy list. A test holds every profile in
// BELAI_BUILTIN_PROFILES in exactly one group.

export interface FleetGroup {
    id: string
    title: string
    body: string
    agents: string[]
}

export const FLEET_GROUPS: FleetGroup[] = AGENT_PROBLEMS.map(p => ({ id: p.id, title: p.title, body: p.body, agents: p.agents.map(x => x.name) }))

// ── checkpoints ─────────────────────────────────────────────────────────────────────

export const CHECKPOINT_KIND_COUNT = CHECKPOINT_KINDS.length

/** What each kind of waiting item is and what happens when a person opens it. Keys are the kinds the Checkpoints page and the cockpit share. */
export const CHECKPOINT_EXPLAINED: Record<CheckpointKind, string> = {
    approval: `A run or session is paused until you approve or reject the plan, merge review or publish review.`,
    question: `An agent asked something only a person can answer.`,
    firewall_review: `The AI firewall is holding a tool, MCP server, skill or client nobody has reviewed, and a caller is waiting.`,
    deploy_gate: `A deployment is waiting for an environment's required reviewers to approve it on GitHub.`,
    card_confirm: `A card on the board waits for a person to confirm it.`,
    claim_lapsed: `An agent's claim on a card lapsed, so the card needs triage.`,
    host_offline: `A Keleustes Sandbox or a machine running belai rc stopped answering.`,
    pr_draft: `A draft pull request is open and waiting to be marked ready.`,
    pr_ready: `A pull request is ready and waiting for a review.`,
    card_blocked: `A card stopped for a reason it recorded, and a person can unblock it.`,
    card_held: `A card is held for a decision before it moves on.`,
    issue_external: `An issue from outside your organisation has had no reply from your team.`,
}

export interface CheckpointKindView {
    kind: CheckpointKind
    label: string
    action: string
    filter: string
    explained: string
}

/** The kinds in the order the cockpit lists them, with the words the product uses. */
export const checkpointKindViews = (): CheckpointKindView[] => CHECKPOINT_KINDS.map(kind => ({
    kind,
    label: CHECKPOINT_WORDS[kind].label,
    action: CHECKPOINT_WORDS[kind].action,
    filter: CHECKPOINT_WORDS[kind].filter,
    explained: CHECKPOINT_EXPLAINED[kind],
}))

export type CheckpointSourceId = `pulls` | `issues` | `cards` | `needs`

export interface CheckpointSource {
    id: CheckpointSourceId
    label: string
    sub: string
}

/** Where the queue's items come from, as the console reads them. */
export const CHECKPOINT_SOURCES: CheckpointSource[] = [
    { id: `pulls`, label: `Pull requests`, sub: `draft and ready` },
    { id: `issues`, label: `Issues`, sub: `outside authors marked` },
    { id: `cards`, label: `Board cards`, sub: `blocked and held` },
    { id: `needs`, label: `Factory needs`, sub: `approvals, questions, hosts` },
]

const SOURCE_OF: Record<CheckpointKind, CheckpointSourceId> = {
    approval: `needs`,
    question: `needs`,
    firewall_review: `needs`,
    deploy_gate: `needs`,
    card_confirm: `needs`,
    claim_lapsed: `needs`,
    host_offline: `needs`,
    pr_draft: `pulls`,
    pr_ready: `pulls`,
    card_blocked: `cards`,
    card_held: `cards`,
    issue_external: `issues`,
}

export const checkpointSource = (kind: CheckpointKind): CheckpointSourceId => SOURCE_OF[kind]

export const CHECKPOINT_PARTS: SfPart[] = [
    { title: `Act from the list`, body: `Mark a pull request ready or back to draft, update its branch, request reviewers, unblock a card, approve or reject one, or file a card for an issue. Each change asks for confirmation under the row you are on.` },
    { title: `Outside authors are marked`, body: `An issue or pull request from someone outside your organisation carries an External marker, so a reply to a stranger is a choice you make.` },
    { title: `Needs you on the cockpit`, body: `The cockpit opens on the same items, counted by kind with the oldest first, and adds pull requests with merge conflicts and signing keys that GitHub dropped.` },
]

// ── delivery ────────────────────────────────────────────────────────────────────────

export type DeliveryBasisId = `measured` | `derived` | `assumed`

export interface DeliveryBasisCopy {
    id: DeliveryBasisId
    word: string

    /** The mark the console prints beside a figure; a test holds these to the console's own marks. */
    glyph: string
    body: string
    example: string
}

export const SF_DELIVERY_BASES: DeliveryBasisCopy[] = [
    { id: `measured`, word: `Measured`, glyph: `●`, body: `Recorded as it happened.`, example: `The length of a Strix call, or the time from opening a checkpoint to deciding it.` },
    { id: `derived`, word: `Derived`, glyph: `◐`, body: `Computed from records by a rule the page states.`, example: `Review time from the lines changed and the comments written.` },
    { id: `assumed`, word: `Assumed`, glyph: `○`, body: `A value you set.`, example: `The hourly rate for people time.` },
]

export const DELIVERY_PARTS: SfPart[] = [
    { title: `Ranges and pages`, body: `Seven days, thirty days or a quarter, on the cockpit and on pages for decisions, people, contributors and each outcome.` },
    { title: `Not recorded is not zero`, body: `A figure the factory has not recorded yet reads "Not recorded yet". A real zero reads as zero.` },
    { title: `People are counted where a record names a human`, body: `Bots, the GitHub App and service accounts are listed as seen and left out of the count.` },
    { title: `The by-hand comparison is an estimate`, body: `It prices the same work at the roles and rates in your settings, and it is labelled assumed. It is a figure to adjust, and it is no industry benchmark.` },
]

// ── merge conflicts ─────────────────────────────────────────────────────────────────

export const CONFLICT_MAX_ATTEMPTS = 5

export type ConflictEnding = `pushed` | `comment` | `blocked`

export interface ConflictOutcome {
    ending: ConflictEnding
    text: string
}

/**
 * What happens to a conflict card. `passedOn` is the attempt (1 to 5) whose build, lint and
 * tests passed, or null when none did. A pull request from a fork gets the result as a
 * comment, and a person approves the card before a host runs fork code.
 */
export const conflictOutcome = (passedOn: number | null, fork: boolean): ConflictOutcome => {
    if (passedOn === null || passedOn < 1 || passedOn > CONFLICT_MAX_ATTEMPTS) {
        return { ending: `blocked`, text: `No attempt passed in ${CONFLICT_MAX_ATTEMPTS}. The card is blocked for a person, who can retry.` }
    }

    if (fork) {
        return { ending: `comment`, text: `Attempt ${passedOn} passed. The pull request comes from a fork, so the result is posted as a comment.` }
    }

    return { ending: `pushed`, text: `Attempt ${passedOn} passed. It is pushed to the head branch as a fast-forward.` }
}

export type AttemptState = `failed` | `passed` | `skipped`

/** The state of each of the five attempts when `passedOn` is the first one to pass. Attempts after a pass do not run. */
export const attemptStates = (passedOn: number | null): AttemptState[] => Array.from({ length: CONFLICT_MAX_ATTEMPTS }, (_, i): AttemptState => {
    if (passedOn === null || passedOn < 1 || passedOn > CONFLICT_MAX_ATTEMPTS) return `failed`
    if (i + 1 < passedOn) return `failed`

    return i + 1 === passedOn ? `passed` : `skipped`
})

export const CONFLICT_PARTS: SfPart[] = [
    { title: `One card per pull request`, body: `Asking again while a card is open returns that card. The Keleustes Sandbox pull requests tab and Checkpoints both offer Resolve conflicts, and a default workflow files the card when a pull request starts to conflict.` },
    { title: `An attempt ledger on the card`, body: `Each attempt records its files and which side each took (both, current, incoming or mixed), then its result. The card drawer and the Checkpoints inspector show the table.` },
    { title: `Forks wait for a person`, body: `A card for a pull request from a fork is held until a person approves it, so no host runs fork code unasked.` },
]

// ── A2A and memory ──────────────────────────────────────────────────────────────────

export const MEMORY_PARTS: SfPart[] = [
    { title: `Broadcasts`, body: `Each session announces its repository, branch, files and pull request. An agent that hears about its own repository can adjust, add a task, wait or ignore, and gives a reason.` },
    { title: `Direct questions`, body: `An agent asks another and the answer comes from the other agent in a side turn, so its own work is not interrupted. Both transcripts keep the exchange and link to each other.` },
    { title: `Repository memory`, body: `Every model can read and write notes about a repository, and agent profiles keep their own lessons. A sandbox that restarts gets its notes back, and every host in your organisation shares them.` },
    { title: `A memory page`, body: `Notes sit under their repository or agent, newest first, with the author, host and time. You can add, edit or delete a note, or clear a whole scope.` },
    { title: `An A2A blackout`, body: `An owner can stop agent messages crossing between hosts. Each host keeps talking to its own sessions and keeps its own audit log.` },
]

// ── Safe Harbour and Strix ────────────────────────────────────────────────────────────
//
// A short callout under the overview: where Strix investigates and supports Safe Harbour work. Each item is a
// Strix button the console ships (.repo/pix-ask.md); the detail is on /features/safe-patching#pix.

export const SF_SAFE_HARBOUR = {
    h3: `Avoid the work before a crew picks it up`,
    body: `Safe Harbour moves container images to hardened bases with a written migration plan, built from the SBOM, the Dockerfile CI builds and where the image runs, and pins packages to versions with no known vulnerability, exploit or malware report. Strix works on both sides of that change.`,
    items: [
        { title: `A container moved to a hardened base`, body: `From the migration plan, Strix applies the new Dockerfile in the repository that builds the image, builds it, and opens a draft pull request labelled safe-harbour.` },
        { title: `Failing checks on a Safe Harbour pull request`, body: `Strix reads the failing logs, says whether the version changes caused it, and writes a plan to fix it.` },
        { title: `One package, one repository`, body: `Strix upgrades a package to the Safe Harbour pick the server worked out, and says what broke if the tests fail.` },
        { title: `An end of life base image`, body: `Strix finds where the release comes from, a base image included, and moves it to the recommended release.` },
    ] as SfPart[],
    link: { text: `How Safe Harbour and Strix work together`, to: `/features/safe-patching#pix` },
}

// ── Call Strix ────────────────────────────────────────────────────────────────────────

export const CALL_PARTS: SfPart[] = [
    { title: `Ask about the factory`, body: `How runs and sessions are going, what is waiting on you, which agent needs an answer, which host is offline and how many sessions ran on a repository. Strix speaks only numbers its tools read from your factory's records, and it never adds figures up itself.` },
    { title: `Spend and savings on request`, body: `Ask what the factory spent and Strix reads the spend, the tokens and the pace against your budget. Ask what the work was worth and it reads the delivery figures: what was delivered, and what a team would have needed by hand, which it calls an estimate because the rates come from your settings.` },
    { title: `Name a repository the way you say it`, body: `Say a repository out loud and Strix matches it to one your hosts offer. If two sound alike it offers both, and if none match it asks you to spell it or type it in the box on screen. It chooses a Keleustes Sandbox first, then the least busy host.` },
    { title: `Start and stop with a read-back`, body: `Before it starts or stops a session, Strix reads back the repository, branch, host and task. It acts only when your next answer is a plain yes. An answer that changes the request counts as a no, so Strix reads it back again. It can read back up to five sessions at once, and one yes starts them all.` },
    { title: `Permission asks stay off unless you want them`, body: `You are on the phone, not at the host, so a session started on a call runs with permission asks off. Guardrails still apply. If your factory settings require asks, the read-back says so and asks your leave first, and you can ask for a session that stops for your approval instead.` },
    { title: `Steer a running agent`, body: `Send a message to a running session's agent, and answer what it is waiting on: allow once or deny a permission, or give a clarifying answer in words. Strix never allows an action for good, and plan reviews wait for the screen.` },
    { title: `Stay on the line`, body: `While a session runs, Strix plays hold music and speaks up when the agent asks a question or finishes, quoting what it last said. If you hang up first, the finish reaches you as a push notification and the next call opens with it.` },
    { title: `Look things up`, body: `Strix looks up vulnerabilities, exploits, packages, remediation and detection rules through the Vulnesis MCP server. Only its read-only tools are offered on a call.` },
    { title: `Remember what you ask it to`, body: `Tell Strix a lasting preference, such as always using plan mode on one repository, and it keeps the note for later calls. Ask what it has noted or to forget one, and delete notes from the call page.` },
    { title: `Everything stays on screen, and in your history`, body: `The actions Strix took, the tables it read and the conversation stay on the call screen in the order they happened. Past calls keep them: search, read the transcript, download it as Markdown, delete it, or press Call Strix to pick one up where it ended. Audio is not recorded.` },
]

// ── the hero line ───────────────────────────────────────────────────────────────────
//
// The picture at the top of the page: work arrives, passes four stations and leaves as a
// verified pull request with its evidence. The geometry is here, not in the component,
// so a test can pin it. Two layouts share one list: `wide` runs left to right and fills
// the right half of the hero, `tall` runs top to bottom for a narrow column. Every label
// is drawn at 16 units or more, and the component scales each layout so a unit stays at
// least 14 rendered pixels in the column that shows it.

export type HeroStationId = `decide` | `fix` | `check` | `approve`

export interface HeroStation {
    id: HeroStationId
    label: string

    /** The short line under a label in the wide layout. */
    sub: string

    /** The longer line beside a label in the tall layout. */
    blurb: string

    /** The approval station is a person's gate and is drawn with a person. */
    person: boolean
}

export const HERO_INPUTS = [`Failing build`, `Critical CVE`, `Open issue`, `Pull request`] as const

export const HERO_STATIONS: HeroStation[] = [
    { id: `decide`, label: `Decide`, sub: `System One`, blurb: `System One picks the path`, person: false },
    { id: `fix`, label: `Fix`, sub: `agent crew`, blurb: `an agent crew writes the fix`, person: false },
    { id: `check`, label: `Check`, sub: `quality gates`, blurb: `rules and tests, no model`, person: false },
    { id: `approve`, label: `Approve`, sub: `a person`, blurb: `a person says yes`, person: true },
]

export const HERO_OUTPUT = { title: [`Verified`, `pull request`], note: `with evidence` } as const

export const HERO_LINE_ARIA = `A software factory line. Failing builds, critical CVEs, open issues and pull requests arrive on the left, pass four stations named decide, fix, check and approve, where a person approves the change, and leave as a verified pull request with its evidence.`

export interface HeroPoint {
    x: number
    y: number
}

export interface HeroPlacedStation extends HeroStation, HeroPoint {}

export type HeroLayoutKind = `wide` | `tall`

export interface HeroLayout {
    kind: HeroLayoutKind
    width: number
    height: number
    stations: HeroPlacedStation[]

    /** The belt as a polyline: the way in, each station, the way out. */
    belt: HeroPoint[]

    /** The input card and the output card. */
    input: { x: number; y: number; w: number; h: number }
    output: { x: number; y: number; w: number; h: number }
}

const placeStations = (points: HeroPoint[]): HeroPlacedStation[] => HERO_STATIONS.map((s, i) => ({ ...s, ...points[i] }))

export const heroLayout = (kind: HeroLayoutKind): HeroLayout => {
    if (kind === `wide`) {
        const stations = placeStations([{ x: 209, y: 125 }, { x: 281, y: 275 }, { x: 353, y: 125 }, { x: 425, y: 275 }])
        const input = { x: 8, y: 84, w: 130, h: 232 }
        const output = { x: 478, y: 100, w: 114, h: 200 }

        return {
            kind,
            width: 600,
            height: 400,
            stations,
            belt: [{ x: input.x + input.w, y: 200 }, ...stations, { x: output.x, y: 200 }],
            input,
            output,
        }
    }

    const stations = placeStations([{ x: 44, y: 190 }, { x: 44, y: 268 }, { x: 44, y: 346 }, { x: 44, y: 424 }])
    const input = { x: 8, y: 8, w: 324, h: 120 }
    const output = { x: 8, y: 474, w: 324, h: 92 }

    return {
        kind,
        width: 340,
        height: 574,
        stations,
        belt: [{ x: 44, y: input.y + input.h }, ...stations, { x: 44, y: output.y + output.h / 2 }],
        input,
        output,
    }
}

export const beltPath = (belt: HeroPoint[]): string => belt.map((p, i) => `${i === 0 ? `M` : `L`} ${p.x} ${p.y}`).join(` `)

const segment = (a: HeroPoint, b: HeroPoint): number => Math.hypot(b.x - a.x, b.y - a.y)

/** How far along the belt (0 to 1) a point of the polyline sits, by length. */
export const beltFraction = (belt: HeroPoint[], index: number): number => {
    let total = 0
    let upTo = 0

    for (let i = 1; i < belt.length; i += 1) {
        const len = segment(belt[i - 1], belt[i])

        total += len
        if (i <= index) upTo += len
    }

    return total === 0 ? 0 : upTo / total
}

/** The packet waits at the approval station: where it stops and the keyTimes around the wait. */
export const heroPacketTiming = (layout: HeroLayout): { keyPoints: string; keyTimes: string } => {
    const at = beltFraction(layout.belt, layout.stations.findIndex(s => s.person) + 1)
    const arrive = Math.min(0.7, Math.max(0.3, at * 0.8))

    return { keyPoints: `0;${at.toFixed(4)};${at.toFixed(4)};1`, keyTimes: `0;${arrive.toFixed(3)};${(arrive + 0.2).toFixed(3)};1` }
}

// ── workflow templates ──────────────────────────────────────────────────────────────

export const TEMPLATE_COUNT_CLAIM = 11

export interface TemplateStage {
    station: StationId
    label: string
}

export interface FactoryTemplate {
    id: string
    name: string
    trigger: string
    crew: string | null
    summary: string
    stages: TemplateStage[]
}

export const OUTPUT_KINDS = [`Draft PR`, `Issue comment`, `TEA publish`, `Notify`, `VEX`] as const

export const FACTORY_TEMPLATES: FactoryTemplate[] = [
    {
        id: `patch-train`,
        name: `Security patch train`,
        trigger: `Scanner finding`,
        crew: `belai:security`,
        summary: `Works the findings that are worth patching today, tests the fix and opens a draft pull request for review.`,
        stages: [
            { station: `trigger`, label: `Scanner finding` },
            { station: `read`, label: `Repository posture` },
            { station: `decide`, label: `Patch now, batch or suppress` },
            { station: `work`, label: `Patch in the sandbox` },
            { station: `gate`, label: `Tests and quality gate` },
            { station: `output`, label: `Draft PR` },
        ],
    },
    {
        id: `nightly-blackbox`,
        name: `Nightly blackbox regression`,
        trigger: `Cron`,
        crew: null,
        summary: `Exercises the running application from outside on a schedule and reports what regressed.`,
        stages: [
            { station: `trigger`, label: `Cron` },
            { station: `work`, label: `Run the blackbox suite` },
            { station: `decide`, label: `Real regression or flake` },
            { station: `gate`, label: `Tests` },
            { station: `output`, label: `Issue comment` },
        ],
    },
    {
        id: `feature-from-issue`,
        name: `Feature from issue`,
        trigger: `Issue label`,
        crew: `belai:feature`,
        summary: `Turns a labelled issue into a plan, waits for approval, then builds and tests it.`,
        stages: [
            { station: `trigger`, label: `Issue label` },
            { station: `decide`, label: `Is the issue ready to build` },
            { station: `work`, label: `Plan the change` },
            { station: `approve`, label: `Plan approval` },
            { station: `work`, label: `Build and test` },
            { station: `output`, label: `Draft PR` },
        ],
    },
    {
        id: `bug-repro-to-fix`,
        name: `Bug repro to fix`,
        trigger: `Issue label`,
        crew: `belai:bug`,
        summary: `Reproduces a reported bug first, and only writes a fix when the failure is confirmed.`,
        stages: [
            { station: `trigger`, label: `Issue label` },
            { station: `work`, label: `Reproduce the bug` },
            { station: `decide`, label: `Reproduced or not` },
            { station: `work`, label: `Fix and add a test` },
            { station: `gate`, label: `Tests` },
            { station: `output`, label: `Draft PR` },
        ],
    },
    {
        id: `dependency-hygiene`,
        name: `Dependency hygiene`,
        trigger: `Cron`,
        crew: null,
        summary: `Keeps dependencies and licences current on a schedule, grouping safe upgrades into one pull request.`,
        stages: [
            { station: `trigger`, label: `Cron` },
            { station: `scan`, label: `SCA and licence scan` },
            { station: `decide`, label: `Upgrade now, group or skip` },
            { station: `work`, label: `Bump in the sandbox` },
            { station: `gate`, label: `Tests and quality gate` },
            { station: `output`, label: `Draft PR` },
        ],
    },
    {
        id: `malware-response`,
        name: `Malware response`,
        trigger: `Scanner finding`,
        crew: `belai:security`,
        summary: `Confirms a malware verdict, checks the release jail, asks a person and records a VEX statement.`,
        stages: [
            { station: `trigger`, label: `Malware finding` },
            { station: `decide`, label: `Malicious or benign` },
            { station: `gate`, label: `Release jail` },
            { station: `approve`, label: `Human approval` },
            { station: `output`, label: `Notify and VEX` },
        ],
    },
    {
        id: `secret-leak-response`,
        name: `Secret leak response`,
        trigger: `Scanner finding`,
        crew: `belai:security`,
        summary: `Separates live credentials from test values, removes the secret from code and notifies the owner.`,
        stages: [
            { station: `trigger`, label: `Secret finding` },
            { station: `decide`, label: `Live credential or test value` },
            { station: `work`, label: `Remove it from the code` },
            { station: `approve`, label: `Human approval` },
            { station: `output`, label: `Notify and draft PR` },
        ],
    },
    {
        id: `release-provenance`,
        name: `Release provenance`,
        trigger: `Release published`,
        crew: null,
        summary: `When a release publishes, scans it, checks the release jail and publishes the SBOM and VEX to your TEA catalogue.`,
        stages: [
            { station: `trigger`, label: `Release published` },
            { station: `scan`, label: `SBOM and scan` },
            { station: `gate`, label: `Release jail` },
            { station: `approve`, label: `Publish review` },
            { station: `output`, label: `TEA publish and VEX` },
        ],
    },
    {
        id: `kanban-triage-autopilot`,
        name: `Kanban triage autopilot`,
        trigger: `Kanban change`,
        crew: null,
        summary: `Reads a card that landed in triage, picks the crew that should take it and leaves the reason on the issue.`,
        stages: [
            { station: `trigger`, label: `Kanban change` },
            { station: `read`, label: `Board state` },
            { station: `decide`, label: `Which crew takes it` },
            { station: `output`, label: `Issue comment` },
        ],
    },
    {
        id: `ui-polish-pass`,
        name: `UI polish pass`,
        trigger: `Issue label`,
        crew: `belai:ui`,
        summary: `Applies interface fixes from a labelled issue and checks them before a draft pull request opens.`,
        stages: [
            { station: `trigger`, label: `Issue label` },
            { station: `work`, label: `Adjust the interface` },
            { station: `gate`, label: `Tests` },
            { station: `approve`, label: `Design review` },
            { station: `output`, label: `Draft PR` },
        ],
    },
    {
        id: `delivery-sweep`,
        name: `Delivery sweep`,
        trigger: `Cron`,
        crew: `belai:delivery`,
        summary: `Walks open pull requests on a schedule, finds the stuck and conflicted ones and unblocks or reports them.`,
        stages: [
            { station: `trigger`, label: `Cron` },
            { station: `read`, label: `Pull request state` },
            { station: `decide`, label: `Stuck, conflicted or ready` },
            { station: `work`, label: `Unblock the pull request` },
            { station: `output`, label: `Issue comment and notify` },
        ],
    },
]

export const templateById = (id: string): FactoryTemplate => FACTORY_TEMPLATES.find(t => t.id === id) ?? FACTORY_TEMPLATES[0]

/** The stations a template passes through, each once, in floor order. */
export const stationsUsed = (t: FactoryTemplate): StationId[] => {
    const used = new Set(t.stages.map(s => s.station))

    return FACTORY_STATIONS.map(s => s.id).filter(id => used.has(id))
}

/** How many of a template's stages are switches. */
export const switchCount = (t: FactoryTemplate): number => t.stages.filter(s => SWITCH_STATIONS.includes(s.station)).length

// ── security built in ───────────────────────────────────────────────────────────────

export interface TrustItem {
    title: string
    body: string
    to?: string
    href?: string
}

export const TRUST_ITEMS: TrustItem[] = [
    { title: `SLSA levels per repository`, body: `The trust page reports each repository's SLSA level from 0 to 3 and says why it sits there.`, href: `https://slsa.dev/spec/v1.0/levels` },
    { title: `TEA catalogue publish`, body: `A workflow output can publish to your Transparency Exchange catalogue.`, to: `/features/transparency-exchange` },
    { title: `Scanner matrix`, body: `One grid shows which Vulnesis scanners cover which repositories, with findings and clean results told apart.`, to: `/features/code-scanner` },
    { title: `Package Firewall`, body: `Workflow defaults keep the Package Firewall on, so a dependency your policy blocks does not install in the sandbox.`, to: `/features/package-firewall` },
    { title: `AI Firewall`, body: `Workflow defaults keep the AI Firewall on, so model traffic passes provider and model policy, guardrails and PII redaction.`, to: `/features/ai-firewall` },
    { title: `Sandbox egress control`, body: `The Keleustes Sandbox controls its own egress, so an agent reaches only the destinations the sandbox permits.`, to: `/features/keleustes-sandbox` },
    { title: `Release jail`, body: `A workflow can use the release jail as a gate, so a repository with stale or missing evidence does not ship.`, to: `/features/jails` },
    { title: `Signed commits`, body: `Commits made in a sandbox are signed by a key that never enters the container, so GitHub shows them as Verified.`, to: `/articles/announcing-keleustes-sandbox` },
]

// ── budgets ─────────────────────────────────────────────────────────────────────────

export type BudgetLevelId = `month` | `day` | `workflow` | `run` | `node` | `repo`

export interface BudgetLevel {
    id: BudgetLevelId
    label: string
    body: string
}

/** Outermost first. `repo` is not in the nest: it cuts across every level. */
export const BUDGET_LEVELS: BudgetLevel[] = [
    { id: `month`, label: `Month`, body: `The widest window. Everything the factory spends in a month counts toward it.` },
    { id: `day`, label: `Day`, body: `A daily window inside the month, so one bad day cannot use a month.` },
    { id: `workflow`, label: `Workflow`, body: `A limit on one workflow across its runs.` },
    { id: `run`, label: `Run`, body: `A limit on a single run from trigger to evidence.` },
    { id: `node`, label: `Step`, body: `A limit on one step inside a run, such as a crew step.` },
    { id: `repo`, label: `Repository`, body: `A limit on one repository, whichever workflow spends on it.` },
]

export const NESTED_LEVELS: BudgetLevelId[] = [`month`, `day`, `workflow`, `run`, `node`]

export type LimitActionId = `pause_run` | `downgrade_to_fast` | `switch_to_pix_allocation` | `escalate_human` | `hard_stop` | `alert_only`

export const LIMIT_ACTIONS: { id: LimitActionId; label: string; verb: string }[] = [
    { id: `pause_run`, label: `Pause the run`, verb: `pauses the run` },
    { id: `downgrade_to_fast`, label: `Downgrade to a fast model`, verb: `moves the remaining steps to a fast model` },
    { id: `switch_to_pix_allocation`, label: `Switch to the Strix allocation`, verb: `switches to the Strix allocation` },
    { id: `escalate_human`, label: `Escalate to a person`, verb: `asks a person what to do` },
    { id: `hard_stop`, label: `Hard stop`, verb: `stops hard` },
    { id: `alert_only`, label: `Alert only`, verb: `raises an alert and carries on` },
]

export const budgetLevel = (id: BudgetLevelId): BudgetLevel => BUDGET_LEVELS.find(l => l.id === id) ?? BUDGET_LEVELS[0]

/** The levels a limit at this level covers. A repository limit covers the workflows, runs and nodes that spend on that repository. */
export const levelsCovered = (id: BudgetLevelId): BudgetLevelId[] => {
    if (id === `repo`) return [`workflow`, `run`, `node`]

    const at = NESTED_LEVELS.indexOf(id)

    return NESTED_LEVELS.slice(at)
}

export const limitEffect = (id: BudgetLevelId, action: LimitActionId): string => {
    const level = budgetLevel(id)
    const verb = LIMIT_ACTIONS.find(a => a.id === action)?.verb ?? ``
    const covered = levelsCovered(id).map(l => budgetLevel(l).label.toLowerCase())

    return `When the ${level.label.toLowerCase()} budget is reached the factory ${verb}. It covers: ${covered.join(`, `)}.`
}

export const BUDGET_FUNDING: SfPart[] = [
    { title: `Strix allowance`, body: `The allowance that comes with your plan. It is the default source for System One decisions.` },
    { title: `Provider keys`, body: `Keys you store in the Secrets Vault, for models you bring yourself. A key's value is write-only: only its last four characters are ever shown.` },
]

// ── audit chain ─────────────────────────────────────────────────────────────────────

export interface LedgerSeed {
    kind: string
    subject: string
}

export interface LedgerEntry extends LedgerSeed {
    seq: number
    prev: string
    hash: string
}

export const LEDGER_SEED: LedgerSeed[] = [
    { kind: `run.started`, subject: `patch-train on acme/web` },
    { kind: `decision`, subject: `patch_now at 96%` },
    { kind: `handoff`, subject: `decider to belai:security` },
    { kind: `gate.passed`, subject: `tests and quality gate` },
    { kind: `approval`, subject: `approved by an owner` },
    { kind: `output`, subject: `draft PR opened` },
]

export const GENESIS = `00000000`

/** A small non-cryptographic digest (FNV-1a, 32 bit) so the sample chain can run in the browser. The real ledger uses its own digests. */
export const digest = (text: string): string => {
    let h = 0x811c9dc5

    for (let i = 0; i < text.length; i += 1) {
        h ^= text.charCodeAt(i)
        h = Math.imul(h, 0x01000193) >>> 0
    }

    return h.toString(16).padStart(8, `0`)
}

export const entryHash = (seq: number, kind: string, subject: string, prev: string): string => digest(`${prev}|${seq}|${kind}|${subject}`)

export const buildLedger = (seed: LedgerSeed[]): LedgerEntry[] => {
    const entries: LedgerEntry[] = []
    let prev = GENESIS

    seed.forEach((s, i) => {
        const hash = entryHash(i + 1, s.kind, s.subject, prev)

        entries.push({ seq: i + 1, kind: s.kind, subject: s.subject, prev, hash })
        prev = hash
    })

    return entries
}

/** Rewrites one entry's subject and leaves every stored hash alone, as someone editing a record after the fact would. */
export const tamperEntry = (ledger: LedgerEntry[], seq: number, subject: string): LedgerEntry[] =>
    ledger.map(e => (e.seq === seq ? { ...e, subject } : e))

/** An edit that also recomputes the edited entry's own hash, which is what hiding a change takes. The next entry still points at the old hash. */
export const forgeEntry = (ledger: LedgerEntry[], seq: number, subject: string): LedgerEntry[] =>
    ledger.map(e => (e.seq === seq ? { ...e, subject, hash: entryHash(e.seq, e.kind, subject, e.prev) } : e))

export interface LedgerVerdict {
    ok: boolean

    /** The first entry that fails to verify, or null. */
    brokenAt: number | null
    reason: string
}

export const verifyLedger = (ledger: LedgerEntry[]): LedgerVerdict => {
    let prev = GENESIS

    for (const e of ledger) {
        if (e.prev !== prev) return { ok: false, brokenAt: e.seq, reason: `Entry ${e.seq} does not point at the hash of entry ${e.seq - 1}.` }
        if (entryHash(e.seq, e.kind, e.subject, e.prev) !== e.hash) return { ok: false, brokenAt: e.seq, reason: `Entry ${e.seq} no longer matches its own hash.` }
        prev = e.hash
    }

    return { ok: true, brokenAt: null, reason: `All ${ledger.length} entries match their hashes and each points at the one before.` }
}

// ── autonomy and the kill switch ────────────────────────────────────────────────────

export type AutonomyId = `observe` | `suggest` | `draft_pr` | `auto_merge_low_risk`

export interface AutonomyLevel {
    id: AutonomyId
    label: string

    /** What the factory may do at this level, in addition to everything below it. */
    adds: string
}

export const AUTONOMY_LEVELS: AutonomyLevel[] = [
    { id: `observe`, label: `Observe`, adds: `Reads, decides and writes the trace. Changes nothing on GitHub.` },
    { id: `suggest`, label: `Suggest`, adds: `Proposes the change on the card or the issue.` },
    { id: `draft_pr`, label: `Draft PR`, adds: `Opens a draft pull request for a person to review.` },
    { id: `auto_merge_low_risk`, label: `Approve when ready`, adds: `Approves a pull request once it is ready: checks green, reviews settled, nothing sensitive touched. A person merges.` },
]

/** What the factory may do under a maximum, as the cumulative list of `adds` lines. */
export const autonomyAllows = (max: AutonomyId): AutonomyLevel[] => {
    const at = AUTONOMY_LEVELS.findIndex(l => l.id === max)

    return AUTONOMY_LEVELS.slice(0, at + 1)
}

/** With the kill switch thrown nothing is allowed, whatever the maximum says. */
export const effectiveAllows = (max: AutonomyId, killed: boolean): AutonomyLevel[] => (killed ? [] : autonomyAllows(max))

export const CONTROL_NOTES: SfPart[] = [
    { title: `Concurrency`, body: `A cap on how many runs go at once.` },
    { title: `Stop the line`, body: `A workflow stops after the number of failed attempts you choose.` },
    { title: `Kill switch`, body: `One switch stops the factory.` },
]

export const TRANSPARENCY_PARTS: SfPart[] = [
    { title: `Event stream`, body: `GitHub events, run steps and handoffs arrive on one live stream that filters by run, card, agent, crew, repository or workflow.` },
    { title: `Run trace`, body: `Each run keeps its decisions with the rationale, the handoffs between agents and the evidence files it wrote.` },
    { title: `Audit ledger`, body: `Each entry is chained to the one before it, so the whole record can be verified. Editing an entry changes its hash, and hiding that means rewriting every entry after it.` },
]

// ── screenshots ─────────────────────────────────────────────────────────────────────

export interface SfShotSpec {
    stem: string

    /** The console page the capture shows. */
    route: string
    section: string

    /** What must be on screen for the capture to be worth publishing. */
    mustShow: string
    alt: string

    /** Pixel size of the published file, so the page reserves the right box before it loads. */
    width: number
    height: number

    /** The themes that have a real capture. A theme is never faked by inverting the other one. */
    themes: Array<`light` | `dark`>

    /** `bare` for a capture cropped to one panel, which has no window of its own to draw. Defaults to `window`. */
    frame?: `window` | `bare`
}

/**
 * Cropped captures of the signed-in console, published as `<stem>-<theme>.webp` to the marketing bucket.
 * These were captured in the dark theme only, so each lists `dark` and the slot shows it on a light page too.
 * Add `light` to `themes` once a real light capture is published.
 */
export const SF_SHOTS: SfShotSpec[] = [
    { stem: `sf-repos`, route: `/resolve/factory-repos`, section: `overview`, mustShow: `The issue mirroring section with the sync toggle, the connection and the board project to repository table`, alt: `The Issue mirroring section of the Software Factory repositories page, with a toggle that mirrors board cards to GitHub issues, the GitHub connection and a table that maps each board project to a repository.`, width: 2400, height: 841, themes: [`dark`] },
    { stem: `sf-workflow-builder-v2`, route: `/resolve/factory-workflows`, section: `workflows`, mustShow: `A workflow open in the builder with a trigger selected and its settings open`, alt: `The Software Factory workflow builder with the left navigation, a node palette, the default pull request review workflow made of two webhook triggers, a human approval for forks, a review crew and an output step, and the settings of the selected trigger on the right.`, width: 2880, height: 1680, themes: [`dark`] },
    { stem: `sf-templates-v2`, route: `/resolve/factory-templates`, section: `workflows`, mustShow: `The template cards with their steps, trigger, token range and Use template button`, alt: `The Software Factory templates page with a grid of workflow template cards that each show a category, the steps, the trigger, a token range per run, the output and a Use template button.`, width: 2400, height: 1400, themes: [`dark`] },
    { stem: `sf-board`, route: `/resolve/factory-board`, section: `crews`, mustShow: `The repository rail and the board columns with cards, their repository, labels and a note or action`, alt: `The Software Factory board in the Resolve Platform, with a repository rail and work queues on the left, and Review, Backlog, In progress and Blocked columns of cards that each show a repository, labels and a note or action.`, width: 2400, height: 1400, themes: [`dark`] },
    { stem: `sf-trust`, route: `/resolve/factory-trust`, section: `security`, mustShow: `The scanner matrix with real cells, below the SLSA level cards, and the firewall panels`, alt: `The Software Factory trust page with a grid of scanner results by repository and its SLSA level, followed by panels for the package firewall, the AI firewall and the sandbox egress hosts.`, width: 2400, height: 1670, themes: [`dark`] },
    { stem: `sf-budgets-v2`, route: `/resolve/factory-budgets`, section: `budgets`, mustShow: `The budgets table with limits, used amounts and the action at the limit, with providers and routing rules`, alt: `The Software Factory budgets page with a table of budgets and their limits, what each has used, the alert levels and the action at the limit, with the model providers and the routing rules that pick one for each kind of call below.`, width: 2400, height: 1400, themes: [`dark`] },
    { stem: `sf-settings-v2`, route: `/resolve/factory-settings`, section: `budgets`, mustShow: `The kill switch and the autonomy section with the maximum autonomy setting`, alt: `The Software Factory settings page with a list of its sections, the factory kill switch with a Stop the factory button, the switch that stops agents relaying messages between hosts, the managed orgs, and the maximum autonomy setting.`, width: 2400, height: 1950, themes: [`dark`] },
    { stem: `sf-events-v2`, route: `/resolve/factory-events`, section: `transparency`, mustShow: `Live event rows with a time, a source and the event detail, with the filters, the chart and the inspector`, alt: `The Software Factory event stream with filter controls, counts by kind, source, workflow and repository, a bar chart of events over time, a list of GitHub and worker events with a time, source and details, and the selected event open on the right.`, width: 2400, height: 1600, themes: [`dark`] },
    { stem: `sf-needs-you`, route: `/resolve/factory`, section: `checkpoints`, mustShow: `The Needs you panel with a chip for each kind and rows that each carry an action, with no zero or over budget tile above it`, alt: `The Needs you panel of the Software Factory cockpit, with a chip for each kind of thing that waits on a person and rows for blocked cards and merge conflicts, each with an action such as Unblock, Ask Strix or Resolve.`, width: 2400, height: 720, themes: [`dark`], frame: `bare` },
    { stem: `sf-checkpoints`, route: `/resolve/factory-checkpoints`, section: `checkpoints`, mustShow: `The queue with approvals, held cards and blocked cards, and one card open in the inspector with its reason and its diff`, alt: `The Software Factory checkpoints page with the left navigation, tabs for each kind of checkpoint, a queue of approvals, held cards and blocked cards, and a blocked card open on the right with why it is blocked, its actions and a diff of the changed files.`, width: 2400, height: 1371, themes: [`dark`] },
    { stem: `sf-delivery`, route: `/resolve/factory`, section: `delivery`, mustShow: `The with and without comparison with its Derived and Assumed marks and the people hours bars, with no empty tile`, alt: `The delivery panel of the Software Factory cockpit, which compares the same outcomes with the factory, marked Derived, and with a typical team working by hand, marked Assumed. Each side shows people time, people involved, time to result and cost, and a bar chart compares people hours.`, width: 2400, height: 645, themes: [`dark`], frame: `bare` },
    { stem: `sf-conflicts`, route: `/resolve/factory-conflicts`, section: `conflicts`, mustShow: `A conflicting file open with the current and incoming changes marked, the accept links and the commit button`, alt: `The Software Factory conflict editor for a pull request, with the list of conflicting files, the current and incoming changes highlighted on either side of the conflict markers, links to accept either side or both, and buttons to mark the file as resolved and to commit the merge.`, width: 2400, height: 1313, themes: [`dark`] },
    { stem: `sf-memory`, route: `/resolve/factory-memory`, section: `memory`, mustShow: `The repositories and agents rail with note counts and the notes of one agent, each with its source and age`, alt: `The Software Factory agent memory page with a search box, a rail of repositories and agents that each show how many notes they hold, and the notes one agent has recorded, each with its source and age and buttons to edit or delete it.`, width: 2400, height: 1372, themes: [`dark`] },
    { stem: `sf-call-strix`, route: `/call`, section: `call`, mustShow: `A past call open with its Call Strix, Download Markdown and Delete buttons above the first messages of the call`, alt: `The Strix call screen at phone width with one past call open: its title, when it took place and how many turns it had, buttons to call Strix, download the conversation as Markdown or delete it, and the first messages of the call.`, width: 684, height: 1480, themes: [`dark`], frame: `bare` },
    { stem: `sf-call-ready`, route: `/call`, section: `call`, mustShow: `The call screen ready to dial: Strix, the call button, the microphone state and Past calls`, alt: `The Strix call screen at phone width before a call: Strix, the Software Factory coordinator, in its orb, the call button with a note to allow the microphone, the microphone shown as allowed, and Past calls below.`, width: 684, height: 1480, themes: [`dark`], frame: `bare` },
    { stem: `strix-call-readback`, route: `/call`, section: `call`, mustShow: `A caller's request and the new session card Strix read back, with the repository, branch, sandbox and asks`, alt: `A stored Strix call at phone width: the caller asks for a summary, and a new session card names the task, the repository, the branch, the Keleustes Sandbox it runs on and whether it asks before acting.`, width: 684, height: 1480, themes: [`dark`], frame: `bare` },
    { stem: `strix-phone-controls`, route: `/resolve/factory`, section: `call`, mustShow: `The cockpit header at phone width with the Pause all automations and A2A blackout buttons, with no tile below them`, alt: `The Software Factory cockpit at phone width, with a line saying it is live through the event stream, the scope and time range, and buttons to pause all automations, black out agent to agent messaging between hosts and start a new workflow.`, width: 912, height: 842, themes: [`dark`], frame: `bare` },
    { stem: `strix-phone-needs-you`, route: `/resolve/factory`, section: `call`, mustShow: `Needs you rows at phone width, each with its action button, under the counts of what waits on a person`, alt: `The Needs you panel of the cockpit at phone width: counts of draft and ready pull requests, blocked and held cards and external issues, a filter for decisions, questions and cards, and cards held for a person, each with how long it has waited and a Decide button.`, width: 912, height: 964, themes: [`dark`], frame: `bare` },
    { stem: `strix-phone-delivery`, route: `/resolve/factory`, section: `call`, mustShow: `The delivery range switch and the With the factory panel, marked Derived, with people time, people involved, time to result and all-in cost`, alt: `The Delivery section of the cockpit at phone width, with a range switch and a panel for the same outcomes with the factory, marked Derived, that shows people time, people involved, the median time from trigger to result and the all-in cost of model use and people time.`, width: 912, height: 1436, themes: [`dark`], frame: `bare` },
    { stem: `strix-phone-savings`, route: `/resolve/factory`, section: `call`, mustShow: `The by-hand panel marked Assumed, the people hours bars and the return on model spend figures`, alt: `The by-hand side of the delivery comparison at phone width, marked Assumed, with people time, people involved, typical time to result and cost, a bar chart of people hours for a team, the factory's people and its agents, and the return on model spend.`, width: 912, height: 1676, themes: [`dark`], frame: `bare` },
    { stem: `strix-phone-what-it-did`, route: `/resolve/factory`, section: `call`, mustShow: `The What it did tiles at phone width: outcomes reached with their split, sessions, agent time and tool calls`, alt: `The What it did section of the cockpit at phone width: outcomes reached split into pull requests, issues and cards with the abandoned ones linked, then sessions, agent time and tool calls, each counted from the factory's records.`, width: 912, height: 1506, themes: [`dark`], frame: `bare` },
    { stem: `strix-phone-work`, route: `/resolve/factory`, section: `call`, mustShow: `Commits signed off and files changed, with the test runs and gates verified by exit code`, alt: `Cockpit tiles at phone width for commits with how many a person signed off, files changed with the lines touched, test runs verified by the harness and gates verified by exit code, with builds and lint runs shown as none in this range.`, width: 912, height: 1270, themes: [`dark`], frame: `bare` },
    { stem: `strix-phone-fixed`, route: `/resolve/factory`, section: `call`, mustShow: `Reviews posted and vulnerabilities fixed, with no empty tile`, alt: `Cockpit tiles at phone width for reviews posted, with how many were approved, and vulnerabilities recorded as fixed by the agents.`, width: 912, height: 292, themes: [`dark`], frame: `bare` },
    { stem: `strix-phone-outcomes`, route: `/resolve/factory`, section: `call`, mustShow: `The outcomes list with its search, export and filter, and rows that each name a card`, alt: `The Outcomes list at phone width with a search box, an Export CSV button, a switch between outcomes and abandoned work, and rows that each name the work done and its card.`, width: 912, height: 1558, themes: [`dark`], frame: `bare` },
    { stem: `strix-phone-how-built`, route: `/resolve/factory`, section: `call`, mustShow: `How these numbers are built: measured, derived and assumed, and the records read`, alt: `How the delivery numbers are built, at phone width: what is measured from records, what is derived by a stated rule, what is assumed from your settings, and the records, decisions and human actions the figures were read from.`, width: 912, height: 1515, themes: [`dark`], frame: `bare` },
    { stem: `strix-phone-tokens`, route: `/resolve/factory`, section: `call`, mustShow: `The seven day token chart by Strix tier with the allowance used and the cache hit rate`, alt: `The token economy panel at phone width: a seven day bar chart of tokens by Strix tier and vault keys, with the share of the Strix allowance used and the cache hit rate.`, width: 912, height: 756, themes: [`dark`], frame: `bare` },
]

export const shotsFor = (section: string): SfShotSpec[] => SF_SHOTS.filter(s => s.section === section)

export const shotUrl = (stem: string, theme: `light` | `dark`): string => `https://vulnes.is/marketing/images/${stem}-${theme}.webp`

// ── links ───────────────────────────────────────────────────────────────────────────

export interface SfLink {
    text: string
    to?: string
    href?: string
}

export const SF_INTERNAL_LINKS: SfLink[] = [
    { text: `Keleustes Sandbox`, to: `/features/keleustes-sandbox` },
    { text: `Announcing Strix`, to: `/articles/announcing-strix` },
    { text: `Pricing`, to: `/pricing` },
    { text: `Registry`, to: `/registry` },
    { text: `Transparency Exchange (TEA)`, to: `/features/transparency-exchange` },
    { text: `Package Firewall`, to: `/features/package-firewall` },
    { text: `AI Firewall`, to: `/features/ai-firewall` },
    { text: `Release Jails`, to: `/features/jails` },
    { text: `Quality gate`, to: `/features/quality-gate` },
    { text: `Code scanner`, to: `/features/code-scanner` },
]

export const SF_EXTERNAL_LINKS: SfLink[] = [
    { text: 'Software Factory documentation', href: DOCS.softwareFactory },
    { text: `SLSA specification`, href: `https://slsa.dev/spec/v1.0/levels` },
    { text: `OWASP Top 10 for LLM applications`, href: `https://owasp.org/www-project-top-10-for-large-language-model-applications/` },
    { text: `CycloneDX`, href: `https://cyclonedx.org/` },
    { text: `OpenVEX`, href: `https://openvex.dev/` },
]

// ── FAQ ─────────────────────────────────────────────────────────────────────────────

export interface SfFaq {
    q: string
    a: string
}

export const SF_FAQ: SfFaq[] = [
    {
        q: `What is the difference between Software Factory and the Keleustes Sandbox?`,
        a: `The Keleustes Sandbox is the isolated machine that every agent step, scan and test can run on. Software Factory is the feature set you run on it: the cockpit, event stream, board, workforce, workflows, budgets, trust pages and audit ledger. A sandbox can also run a single agent session with no workflow.`,
    },
    {
        q: `What is Keleustes, and is it the same as the Keleustes Sandbox?`,
        a: `No. Keleustes is the open source desktop app that runs the factory and serves your own Belai hosts. A Keleustes Sandbox is a hosted machine that Vulnesis runs, which agents work on through the Resolve Platform.`,
    },
    {
        q: `Do I need a Vulnesis account to use Keleustes?`,
        a: `No. Keleustes has no sign-in. Its records and its vault stay on your machine, and work on GitHub, GitLab, Gitea or Forgejo goes through that forge's own CLI on your machine or a host's.`,
    },
    {
        q: `Where does the code run, and can we host it ourselves?`,
        a: `Crews run anywhere Belai is hosted. That can be a Keleustes Sandbox, the managed machine Vulnesis operates around the clock with controlled egress, or a machine you host Belai on yourself and connect to Keleustes or the Resolve Platform, when the work has to stay on your own infrastructure.`,
    },
    {
        q: `Which repositories can a workflow touch?`,
        a: `Only repositories in a GitHub organisation you chose to manage. Inside one, the cockpit lists every repository you have scanned or attached, and a workflow names the repositories it may use. The API refuses a repository outside your managed organisations.`,
    },
    {
        q: `Who approves a change?`,
        a: `People you choose. A workflow can pause for human approval at a plan, a merge review or a publish review, and the approver and the answer go into the run trace. A System One decision never replaces a gate, and the quality gate and release jail are plain rules.`,
    },
    {
        q: `Will it merge code without me?`,
        a: `No. The factory has no merge, auto-merge or write access to contents. Maximum autonomy is a setting with four levels: observe, suggest, draft PR and approve when ready. The top level lets it approve a pull request that is ready, and a person still merges. The workflows that change code end in a draft pull request.`,
    },
    {
        q: `What happens when a System One model is unsure?`,
        a: `You decide in advance. A decision node has a minimum confidence. Below it the node can escalate to a person, try a fallback model, take the outcome you marked safest or end the run. A separate setting covers an abstain or an error.`,
    },
    {
        q: `How is spend capped?`,
        a: `Token budgets apply per run, step, workflow, day, month and repository. Each budget names an action at its limit: pause the run, downgrade to a fast model, switch to the Strix allocation, ask a person, stop hard or alert only. A System One decision uses the default model from your Strix allocation, and crews can use the Strix tiers or models you bring through provider keys.`,
    },
    {
        q: `How do I stop it?`,
        a: `There are four ways. Lower the maximum autonomy, set a budget whose action at the limit is a hard stop, cap concurrent runs, or throw the kill switch.`,
    },
    {
        q: `Do agents talk to each other?`,
        a: `Yes, over A2A messaging. Each session broadcasts what it is working on, and an agent that hears about its own repository can change course, add a task, wait or send the other agent a direct question, which is answered without interrupting it. Every message is kept in both transcripts and linked between the sessions. Both agents in a conversation can read and record notes in the repository's memory, which you can review, edit or clear on the memory page. Sessions on one machine coordinate without signing in, and an A2A blackout stops relay between hosts.`,
    },
    {
        q: `Can I run the factory from my phone?`,
        a: `Yes. Tap the phone icon in the Resolve Platform header, or the Call Strix shortcut in the installed app, and talk to Strix. It answers questions about your runs, sessions and hosts, looks up vulnerabilities and exploits, and remembers preferences you give it. To start or stop a session it reads the plan back (repository, branch, host and task) and acts only when your next answer is a plain yes. While a session runs, Strix stays on the line, tells you when it finishes and passes on an agent's questions for you to answer. Everything it did and every table it read stays on the call screen.`,
    },
    {
        q: `How many agents come built in?`,
        a: `Belai ships ${BELAI_AGENT_COUNT_TEXT}, grouped into ${BELAI_BUILTIN_COUNTS.crews} crews: ${BELAI_BUILTIN_CREWS.join(`, `)}. Of these, ${BELAI_BUILTIN_COUNTS.dependencyProfiles} each triage the dependency findings of one group of package ecosystems. You can follow agents from the Registry and define your own in the agent builder, with a model tier and handoff rules for each.`,
    },
    {
        q: `What waits on a person, and where do I see it?`,
        a: `There are ${CHECKPOINT_KIND_COUNT} kinds of item that wait on a person: approvals, questions from agents, AI capabilities held for review, deployments waiting for reviewers, cards to confirm, lapsed claims, offline hosts, draft and ready pull requests, blocked and held cards, and outside issues with no reply. Checkpoints lists them in one queue, oldest first, and the Needs you panel at the top of the cockpit shows the head of it.`,
    },
    {
        q: `What happens when a pull request has a merge conflict?`,
        a: `You can hand it to belai:conflict-resolver from Checkpoints or from the Keleustes Sandbox pull requests tab, and a default workflow can do it for you. One card carries the job. The agent tries up to ${CONFLICT_MAX_ATTEMPTS} sets of choices, tests each one, and pushes the first that passes to the head branch. A fork gets the result as a comment, and a card that cannot be resolved waits for a person.`,
    },
    {
        q: `Are the Delivery figures benchmarks?`,
        a: `No. Delivery reports what your factory did in a range you choose, and marks every figure measured, derived or assumed. The comparison with a team doing the same work by hand is an estimate built from the roles and rates in your settings, and it is labelled assumed.`,
    },
    {
        q: `What does an auditor see?`,
        a: `Each run keeps its decisions with the rationale, the handoffs between agents, the approvals and the evidence files it wrote. Ledger entries are chained to each other, so the whole record can be verified, and a SLSA level is reported for each repository.`,
    },
    {
        q: `How do we start?`,
        a: `Choose a GitHub organisation to manage and start from one of the eleven quick-start templates on a single repository. Leave autonomy at draft PR and read the first run trace before you add more.`,
    },
]

// ── structured data ─────────────────────────────────────────────────────────────────

export const SF_ORIGIN = `https://www.vulnes.is`
export const SF_OG_IMAGE = `https://www.vulnes.is/images/og.png`
export const SF_PUBLISHED = `2026-10-22`
export const SF_MODIFIED = `2026-11-24`

export const SF_BREADCRUMB: { name: string; to: string }[] = [
    { name: `Home`, to: `/` },
    { name: `Features`, to: `/features/code-scanner` },
    { name: `Software Factory`, to: SF_PATH },
]

export const SF_FEATURE_LIST: string[] = [
    `GitHub cockpit for the organisations you choose to manage`,
    `Triggers from webhook events, schedules, issue labels, scanner findings and board changes`,
    `Vulnesis scanners: SCA, SAST, secrets, IaC, containers, malware, licences and end of life`,
    `System One decision nodes with confidence thresholds and abstain paths`,
    `${BELAI_AGENT_COUNT_TEXT} in ${BELAI_BUILTIN_COUNTS.crews} crews, and an agent builder with handoff rules`,
    `A2A messaging between agents: broadcasts, direct messages, a mailbox and shared repository memory`,
    `A merge-conflict resolver agent that tries up to ${CONFLICT_MAX_ATTEMPTS} sets of choices and tests each`,
    `Checkpoints: one queue of ${CHECKPOINT_KIND_COUNT} kinds of item that wait on a person, with a Needs you panel on the cockpit`,
    `Delivery estimates with every figure marked measured, derived or assumed`,
    `Call Strix: phone the factory coordinator, with a read-back before a session starts or stops`,
    `Kanban board worked by agents, with GitHub issue mirroring`,
    `${TEMPLATE_COUNT_CLAIM} quick-start workflow templates`,
    `Outputs: draft pull request, issue comment, VEX statement, TEA release publish and notification`,
    `Deterministic quality gates and release jail`,
    `Human approval at a plan, a merge review or a publish review`,
    `Run traces with decision rationale and handoffs`,
    `Token budgets per run, step, workflow, day, month and repository`,
    `SLSA level reporting and a scanner matrix`,
    `Tamper-evident audit ledger`,
    `Autonomy limits and a kill switch`,
    `Runs anywhere Belai is hosted: a Keleustes Sandbox or your own machine running belai rc`,
    `Keleustes: the open source desktop Software Factory, with no sign-in, serving your own Belai hosts`,
]

const ORG_LD = { '@type': `Organization`, name: `Vulnesis`, url: SF_ORIGIN }

/**
 * The schema.org blocks for the page, one object per type, each with its own `@context`.
 * The crawler copy emits them as separate JSON-LD scripts; the Vue page wraps the same
 * objects in one `@graph`.
 */
export const softwareFactoryLd = (): Record<string, unknown>[] => {
    const url = `${SF_ORIGIN}${SF_PATH}`
    const context = `https://schema.org`

    return [
        {
            '@context': context,
            '@type': `WebPage`,
            '@id': `${url}#webpage`,
            url,
            name: SF_TITLE,
            description: SF_DESCRIPTION,
            isPartOf: { '@type': `WebSite`, name: `Vulnesis`, url: SF_ORIGIN },
            about: { '@id': `${url}#service` },
            breadcrumb: { '@id': `${url}#breadcrumb` },
            primaryImageOfPage: { '@type': `ImageObject`, url: SF_OG_IMAGE },
        },
        {
            '@context': context,
            '@type': `Service`,
            '@id': `${url}#service`,
            name: `Vulnesis Software Factory`,
            description: SF_DESCRIPTION,
            url,
            serviceType: `Automated software delivery and security workflows`,
            provider: ORG_LD,
            areaServed: `Worldwide`,
            hasOfferCatalog: {
                '@type': `OfferCatalog`,
                name: `Software Factory features`,
                itemListElement: SF_FEATURE_LIST.map(name => ({ '@type': `Offer`, itemOffered: { '@type': `Service`, name } })),
            },
        },
        {
            '@context': context,
            '@type': `SoftwareApplication`,
            '@id': `${url}#software`,
            name: `Vulnesis Software Factory`,
            description: SF_DESCRIPTION,
            url,
            applicationCategory: `DeveloperApplication`,
            operatingSystem: `Web`,
            featureList: SF_FEATURE_LIST,
            publisher: ORG_LD,
        },
        {
            '@context': context,
            '@type': `Article`,
            '@id': `${url}#article`,
            headline: SF_HERO.h1,
            description: SF_DESCRIPTION,
            url,
            image: SF_OG_IMAGE,
            datePublished: SF_PUBLISHED,
            dateModified: SF_MODIFIED,
            keywords: SF_KEYWORDS,
            author: ORG_LD,
            publisher: ORG_LD,
            mainEntityOfPage: { '@type': `WebPage`, '@id': `${url}#webpage` },
        },
        {
            '@context': context,
            '@type': `BreadcrumbList`,
            '@id': `${url}#breadcrumb`,
            itemListElement: SF_BREADCRUMB.map((b, i) => ({ '@type': `ListItem`, position: i + 1, name: b.name, item: `${SF_ORIGIN}${b.to}` })),
        },
        {
            '@context': context,
            '@type': `FAQPage`,
            '@id': `${url}#faq`,
            mainEntity: SF_FAQ.map(f => ({ '@type': `Question`, name: f.q, acceptedAnswer: { '@type': `Answer`, text: f.a } })),
        },
    ]
}

/** The same blocks as one graph, for the page to inject after it mounts. */
export const softwareFactoryGraph = (): Record<string, unknown> => ({
    '@context': `https://schema.org`,
    '@graph': softwareFactoryLd().map(({ '@context': _context, ...rest }) => rest),
})

// ── why teams start here ────────────────────────────────────────────────────────────
//
// The opener under the hero: the two ways in (Strix and workflows), what changes as a team keeps
// using the factory, what the security team gets, and where the team behind it comes from. Two
// phone captures flank it on a wide screen, as on the home page band.

export interface SfDoor {
    title: string
    who: string
    body: string
    problem: string
    link: { text: string; to: string }
}

export const SF_WHY_DOORS: SfDoor[] = [
    {
        title: `Talk to Strix`,
        who: `For the people who answer for the outcome`,
        body: `Call Strix from the Resolve Platform or the installed app. It opens with what is running and what needs you, answers from your factory's own records, and reads every plan back before a plain yes starts it.`,
        problem: `Agents work around the clock and nobody can watch them all day. You need to know what they did, and to stop them, without opening a dashboard.`,
        link: { text: `What Strix does on a call`, to: `${SF_PATH}#call` },
    },
    {
        title: `Build with workflows`,
        who: `For the engineers who shape the work`,
        body: `Start from one of ${TEMPLATE_COUNT_CLAIM} templates or build your own line: a trigger, crews of agents, decision steps, quality gates and the approvals you require, on a Keleustes Sandbox or a machine you host.`,
        problem: `Findings, issues and failing builds arrive faster than people can work them, and scripts and one-off bots leave no record of who decided what.`,
        link: { text: `Workflows and templates`, to: `${SF_PATH}#workflows` },
    },
]

/** What changes as a team keeps using the factory, in the order it happens. */
export const SF_WHY_STAGES: { when: string; title: string; body: string }[] = [
    { when: `Day one`, title: `Ask and approve`, body: `Ask what needs you, start a sweep of your repositories and approve the pull request that comes back. There is nothing to learn first, and nothing changes without your yes.` },
    { when: `The first weeks`, title: `The depth comes forward`, body: `Shape your own workflows, read and edit what each agent remembers about a repository, set budgets per run and per repository, and raise the maximum autonomy one level at a time.` },
    { when: `Months in`, title: `Yours to run`, body: `Run crews on machines you host with Belai, the Apache-2.0 harness, bring your own model keys, and keep every evidence file in open formats such as CycloneDX and OpenVEX that your team can take anywhere.` },
]

export const SF_WHY = {
    close: `Nobody plans every use on the first day. Most of what the factory becomes for your team, you find by using it.`,
    security: {
        h3: `What the security team gets`,
        body: `The controls security teams have asked their tools for, for more than a decade, are part of the line: a hash-linked audit ledger, a quality gate and a release jail that are plain rules with no model in the loop, sandbox egress control, the Package and AI Firewalls on by default in every workflow, signed commits, SLSA levels per repository, and stops that reach from one session to the whole machine.`,
        link: { text: `Security and proof in full`, to: `${SF_PATH}#security` },
    },
    roots: `Software Factory comes from a team whose roots are in open source intelligence, financial technology and government cyber defence, with more than two decades of real-time data and machine learning work behind it. That experience sits under the plain words, in how the factory reads your data and weighs each decision.`,

    /** Left, then right: Strix on a live call, then what the factory did. Each caption shows once its capture loads. */
    phones: [
        { stem: `sf-call-ready`, lead: `Talk.`, caption: `One tap calls Strix, with your past calls below.` },
        { stem: `strix-phone-what-it-did`, lead: `See.`, caption: `What the factory did, counted from its own records: outcomes, sessions, agent time and tool calls.` },
    ] as { stem: string; lead: string; caption: string }[],
}
