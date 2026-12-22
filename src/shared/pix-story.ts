// The Strix Personal Assistant article as a story: a day of running the Software Factory by phone.
// Each chapter pairs what you say on a call (an example, and labelled one), what Strix does (the
// Strix Call tools behind it, pinned by pix-story.test.ts against src/worker/call/tools.ts), what
// the factory does behind the call (the Software Factory use case), and what you get. A figure in
// a chapter is read from a capture on the page: Vulnesis's own factory over the last 30 days,
// the range the delivery capture shows. The page (src/pages/articles/strix-personal-assistant.vue)
// and the crawler copy in src/ssr/pages.ts both render from here. The times are a sample day.
// Docs: .repo/pix-personal-assistant-marketing.md.

import { PIX_PHONES, type PixPhone } from './pix-pocket'
import { CHECKPOINT_KIND_COUNT, CONFLICT_MAX_ATTEMPTS, LIMIT_ACTIONS, SF_PATH } from './software-factory'

/** A desktop console capture under a chapter, from SF_SHOTS. */
export interface PixDesk {
    stem: string
    caption: string
}

export interface PixChapter {
    id: string
    n: string

    /** The time on the sample day. */
    when: string
    h2: string

    /** What you might say. Drawn as an example, never as a transcript. */
    say: string

    /** What Strix does on the call. */
    pix: string

    /** What the Software Factory does behind the call: the use case. */
    factory: string

    /** What you get. */
    value: string

    /** A figure read from a capture on this page, when the chapter has one. */
    proof?: string

    /** The Strix Call tools behind `pix`. Empty for a chapter whose action is a console press. */
    tools: string[]
    phones: PixPhone[]
    desk?: PixDesk
    links?: { text: string; to: string }[]

    /** Draws the five stops diagram in the chapter. */
    stops?: boolean
}

export const PIX_STORY_INTRO = {
    eyebrow: `A day with Strix`,
    h2: `Every part of the factory, one phone call away`,
    lede: `This is what a day of running the Software Factory by phone looks like. Each step is something you say, what Strix does with it, and what the factory produces behind the call. The results are our own factory's, from the captures on this page.`,
}

/** The four figures at the top of the story. Each is on a capture further down. */
export const PIX_STORY_STATS = {
    caption: `Vulnesis's own Software Factory, last 30 days. Every figure is on a capture below.`,
    items: [
        { figure: `421`, label: `outcomes reached` },
        { figure: `216`, label: `vulnerabilities fixed by the agents` },
        { figure: `139,074`, label: `decisions settled without a person` },
        { figure: `9 h`, label: `of people time behind all of it` },
    ],
}

const P = {
    live: { stem: `sf-call-ready`, lead: `Call.`, caption: `One tap calls Strix, and past calls sit below.` },
    whatItDid: { stem: `strix-phone-what-it-did`, lead: `What it did.`, caption: `Outcomes, sessions, agent time and tool calls, counted from the factory's records.` },
    outcomes: { stem: `strix-phone-outcomes`, lead: `Outcomes.`, caption: `Each outcome with its card, searchable and exportable.` },
    fixed: { stem: `strix-phone-fixed`, lead: `Fixed.`, caption: `Reviews posted and vulnerabilities fixed.` },
    work: { stem: `strix-phone-work`, lead: `The work.`, caption: `Commits, files changed, test runs and gates verified.` },
    tokens: { stem: `strix-phone-tokens`, lead: `Tokens.`, caption: `Seven days of tokens by Strix tier, against the allowance.` },
    howBuilt: { stem: `strix-phone-how-built`, lead: `The working.`, caption: `Measured, derived and assumed, and the records each figure was read from.` },
    history: { stem: `sf-call-strix`, lead: `Afterwards.`, caption: `Past calls keep the words, the actions and the tables.` },
} satisfies Record<string, PixPhone>

const limits = LIMIT_ACTIONS.map(a => a.label.toLowerCase()).join(`, `)

export const PIX_CHAPTERS: PixChapter[] = [
    {
        id: `overnight`,
        n: `01`,
        when: `07:40, on the way in`,
        h2: `Find out what happened overnight`,
        say: `What happened overnight, and what needs me?`,
        pix: `Strix opens with what is running and what needs you, then answers from the factory's records: which agents are working, what finished, which host went offline, where sessions hit tool errors or denied permissions.`,
        factory: `The factory works while you sleep. Schedules start the template workflows (test sweeps, lint sweeps, dependency upkeep, delivery sweeps), and every event, decision and handoff lands on the event stream.`,
        value: `You walk into standup already knowing what moved and what is stuck.`,
        tools: [`factory_stats`, `needs_attention`, `host_workload`, `friction`],
        phones: [P.live],
        desk: { stem: `sf-events-v2`, caption: `The event stream Strix reads from: every event with its time, source and repository.` },
    },
    {
        id: `outcomes`,
        n: `02`,
        when: `07:55`,
        h2: `Hear what it delivered`,
        say: `How did the week go compared with last week?`,
        pix: `Strix compares what the factory delivered and abandoned in a window with the same window before, and reads any run's steps, status and pull request. A long list goes to the screen as a table while Strix says the headline.`,
        factory: `Every outcome is recorded against the trigger that started it: a pull request merged, an issue closed, a card done. Abandoned work is counted too, so the figure is honest.`,
        value: `Outcomes, not activity. You hear what shipped, and what did not.`,
        proof: `421 outcomes in 30 days: 20 pull requests merged, 5 issues closed and 315 cards done, from 3,339 sessions and 123 hours of agent time.`,
        tools: [`outcomes_trend`, `list_runs`, `run_facts`],
        phones: [P.whatItDid, P.outcomes],
    },
    {
        id: `sweep`,
        n: `03`,
        when: `08:30`,
        h2: `Launch work in one sentence`,
        say: `Sweep all repos and report on every open issue created outside the team.`,
        pix: `Strix matches the repository you named, picks a Keleustes Sandbox first and then the least busy host, and reads back the repository, branch, host and task. It starts only when your next answer is a plain yes. One read-back can hold up to five sessions.`,
        factory: `The session runs on a Keleustes Sandbox, an isolated machine Vulnesis operates around the clock, or on a host you run Belai on. It records that a Strix call started it, with the task you gave.`,
        value: `Work that would wait for your laptop starts from the platform.`,
        tools: [`find_repo`, `propose_session`, `start_session`],
        phones: [PIX_PHONES.readback],
    },
    {
        id: `cve`,
        n: `04`,
        when: `09:15`,
        h2: `A critical CVE lands. Patch it before lunch`,
        say: `Is anyone exploiting the new fast-uri CVE, and which fix do we take?`,
        pix: `Strix looks the vulnerability up through the read-only tools of the Vulnesis MCP server: exploits, fixed versions, packages and detection rules. Ask it to start a session on the affected repository, and it reads the plan back first.`,
        factory: `The security crew takes it: a scout scans and confirms the finding, patchers write the fix, a verifier re-checks the verdict. Every install goes through the Package Firewall and every model call through the AI Firewall. The quality gate and the release jail are plain rules, and the work ends in a draft pull request with its evidence.`,
        value: `A finding becomes a reviewed fix while you are still away from the desk.`,
        proof: `216 vulnerabilities recorded as fixed by the agents in 30 days.`,
        tools: [`propose_session`, `start_session`, `repo_activity`],
        phones: [P.fixed],
        desk: { stem: `sf-trust`, caption: `The trust page: scanners on every managed repository, SLSA levels, and the firewalls every sandbox install and model call goes through.` },
        links: [{ text: `Package Firewall`, to: `/features/package-firewall` }, { text: `AI Firewall`, to: `/features/ai-firewall` }],
    },
    {
        id: `steer`,
        n: `05`,
        when: `11:00, between meetings`,
        h2: `An agent needs an answer`,
        say: `Tell the patcher to keep the lockfile and skip the major bump.`,
        pix: `When an agent is waiting on you, Strix says what it asked. Allow a permission once or deny it, or answer in words. Pass a running agent a message and Strix reads it back before sending. Strix never allows an action for good, and plan reviews wait for the screen.`,
        factory: `System One scores the routine decisions so they never reach you. What does reach a person lands in Checkpoints, one queue of ${CHECKPOINT_KIND_COUNT} kinds, oldest first, and the cockpit's Needs you shows its head.`,
        value: `You answer the few questions that matter, and nothing else interrupts you.`,
        proof: `139,074 decisions in 30 days, all settled without a person. The 17 questions that needed one were answered in Checkpoints.`,
        tools: [`answer_agent_question`, `send_followup`, `oldest_checkpoints`],
        phones: [PIX_PHONES.needs],
        desk: { stem: `sf-checkpoints`, caption: `Checkpoints on a desktop: the queue, and a blocked card open with its reason and its diff.` },
        links: [{ text: `Checkpoints and Needs you`, to: `${SF_PATH}#checkpoints` }],
    },
    {
        id: `land`,
        n: `06`,
        when: `14:00`,
        h2: `Changes that land, and conflicts that do not stop them`,
        say: `Did the patch pass review, and what is its pull request?`,
        pix: `Strix reads a run's steps and its pull request, and tells you what a session last said.`,
        factory: `Reviews are posted on every pull request the factory opens. A pull request that conflicts with its base goes to the conflict resolver, which tries up to ${CONFLICT_MAX_ATTEMPTS} sets of choices, tests each and pushes the first that passes. People sign off what is committed in their name, with a key that never leaves AWS KMS.`,
        value: `Pull requests arrive reviewed and mergeable. A person still merges.`,
        proof: `62 commits in 30 days, 59 signed off by a person, 205 files changed, and 81 reviews posted.`,
        tools: [`run_facts`, `session_facts`],
        phones: [P.work],
        desk: { stem: `sf-conflicts`, caption: `The conflict editor, for the conflicts a person resolves by hand.` },
    },
    {
        id: `spend`,
        n: `07`,
        when: `15:30`,
        h2: `Ask what it is costing`,
        say: `What have we spent this month, and are we on pace?`,
        pix: `Strix reads spend and tokens for today, the week or the month, the pace against your budget, and cost by model on screen.`,
        factory: `Budgets nest: a month holds days, a day holds workflows, a workflow holds runs. Each budget names what happens at its limit: ${limits}.`,
        value: `Spend you can hear in one sentence, capped where you decided.`,
        proof: `863.5M tokens in 30 days, $195 at list price.`,
        tools: [`factory_spend`],
        phones: [P.tokens],
        desk: { stem: `sf-budgets-v2`, caption: `Budgets and usage: each budget's limit, what it has used and the action at the limit.` },
        links: [{ text: `Budgets in the feature tour`, to: `${SF_PATH}#budgets` }],
    },
    {
        id: `worth`,
        n: `08`,
        when: `17:00, end of the week`,
        h2: `Ask what it was worth`,
        say: `What would this month have cost a team doing it by hand?`,
        pix: `Strix reads the same delivery figures the cockpit shows: the outcomes, the people and agent hours behind them, and what a team doing the same work by hand would have needed. It calls the by-hand side an estimate, because the rates come from your settings.`,
        factory: `Delivery marks every figure measured, derived or assumed. Change a rate in Settings and every figure moves.`,
        value: `A return on the factory you can defend, with the working shown.`,
        proof: `The same 421 outcomes took 9 hours of people time and $1,224 all-in with the factory. Our settings estimate a team by hand at 1,001 hours and $111,941, within a range of $54,416 to $115,925. That side is an estimate.`,
        tools: [`delivery_value`, `delivery_people`, `delivery_decisions`],
        phones: [PIX_PHONES.delivery, PIX_PHONES.savings, P.howBuilt],
        links: [{ text: `Delivery in the feature tour`, to: `${SF_PATH}#delivery` }],
    },
    {
        id: `contain`,
        n: `09`,
        when: `Any time`,
        h2: `When something looks wrong, stop it`,
        say: `Stop the patcher session on the payments repository.`,
        pix: `Strix stops a session by voice: it reads back which one and stops it on a plain yes. The other four stops are one press each in the Resolve Platform on the same phone, for an owner or admin, behind a confirm.`,
        factory: `Suspect an agent read something poisoned, a prompt injection in an issue for example? Throw the A2A blackout and Vulnesis stops relaying agent messages between hosts while you look, then review what the agents noted on the memory page. The kill switch stops every automation, and Stop machine destroys the sandbox container.`,
        value: `Every stop the factory has, from one session to the machine, in your pocket.`,
        tools: [`propose_stop`, `stop_session`],
        phones: [PIX_PHONES.controls],
        desk: { stem: `sf-memory`, caption: `Agent memory: what each agent noted, by repository, with its source and age. Edit or delete any note.` },
        stops: true,
        links: [{ text: `Autonomy limits and the kill switch`, to: `${SF_PATH}#budgets` }],
    },
    {
        id: `record`,
        n: `10`,
        when: `Afterwards`,
        h2: `Every call stays on the record`,
        say: `What did we agree on yesterday's call?`,
        pix: `Strix keeps notes you ask it to keep, and every call is kept: the words, the actions Strix took and the tables it read. Search past calls, download one as Markdown, or press Call Strix to pick it up where it ended.`,
        factory: `The factory keeps its own record: the event stream, the run traces and an audit ledger whose entries are chained so the record can be verified.`,
        value: `Nothing done by phone is lost or unaccounted for. Audio is not recorded.`,
        tools: [`recall`, `remember`],
        phones: [P.history],
    },
]

/** Every phone and desktop stem the story draws, so a test can check each is published. */
export const pixStoryStems = (): string[] => [...new Set(PIX_CHAPTERS.flatMap(c => [...c.phones.map(p => p.stem), ...(c.desk ? [c.desk.stem] : [])]))]

/** The crawler sentence that stands in for a chapter's example line. */
export const sayLine = (c: PixChapter): string => `For example, you say: "${c.say}"`
