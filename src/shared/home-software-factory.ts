// The Software Factory copy on the home page. HomePage.vue and the home entry in
// src/ssr/pages.ts both read this module, so a visitor and a crawler get the same words,
// and a count is the length of a list (or a constant pinned to Belai's index) rather than a
// number typed twice. Every sentence maps to a list in software-factory.ts: the triggers,
// the gates, the approvals, the sandbox, Strix Call and the fleet. Docs:
// .repo/software-factory-marketing.md.

import { BELAI_AGENT_COUNT_TEXT, BELAI_BUILTIN_COUNTS } from './belai-builtins'
import { PIX_PA_PATH } from './pix-pocket'
import { FLEET_GROUPS, SF_START } from './software-factory'

export const HOME_SF_PATH = `/features/software-factory`
export const HOME_SF_ARTICLE = `/articles/announcing-software-factory`

export interface HomeSfLink {
    text: string
    to: string
}

export interface HomeSfStep {
    n: string
    title: string
    body: string
}

/** A phone capture beside the Software Factory line on a wide screen: a stem from SF_SHOTS and its caption. */
export interface HomeSfPhone {
    stem: string
    lead: string
    caption: string
}

export const HOME_HERO = {
    eyebrow: `Resolve Platform · AppSec operations`,
    lines: [
        `The Resolve Platform reads what your scanners and the Vulnesis CLI already produce, ranks each finding against your business context, and routes the fix to the person who can make it.`,
        `Software Factory is how the fix ships: its agents hand back verified pull requests for a person to approve.`,
    ],
    link: { text: `See Software Factory`, to: HOME_SF_PATH } as HomeSfLink,
}

/** The hero h1, split so the page can accent its lead. The count is DOCUMENTED_TOOL_COUNT, passed in so this module stays light. */
export const homeHeroH1 = (toolCount: number): { accent: string; rest: string } => ({
    accent: `One ranked queue`,
    rest: `for findings from ${toolCount} security tools`,
})

export const HOME_SF = {
    id: `software-factory`,
    eyebrow: `Vulnesis Software Factory`,
    h2: `Findings go in. Verified pull requests come out.`,
    lede: `Software Factory takes findings, issues and failing builds through a decision step, a crew of agents and quality gates that are plain rules. People approve the changes that matter. What comes out is a pull request with the run trace and the evidence behind it.`,
    figureNote: `Work arrives on the left, passes four stations and leaves as a verified pull request. A person holds the gate at the approval station.`,

    /** Left, then right: a live call, then the same call in the history. */
    phones: [
        { stem: `sf-call-ready`, lead: `Call.`, caption: `One tap calls Strix, and past calls sit below.` },
        { stem: `sf-call-strix`, lead: `After the call.`, caption: `Past calls keep the transcript, and Call Strix picks one up again.` },
    ] as HomeSfPhone[],
    /** Free on your own machine, then a Keleustes Sandbox, then a demo (SF_START). */
    start: SF_START,
    links: [
        { text: `How Software Factory works`, to: HOME_SF_PATH },
        { text: `Read the announcement`, to: HOME_SF_ARTICLE },
    ] as HomeSfLink[],
}

export const HOME_SF_STEPS: HomeSfStep[] = [
    { n: `01`, title: `Findings in`, body: `A scanner finding, an issue label, a webhook event, a schedule or a board change starts a run.` },
    { n: `02`, title: `Agents work`, body: `${BELAI_AGENT_COUNT_TEXT} in ${BELAI_BUILTIN_COUNTS.crews} crews patch, test and review on a Keleustes Sandbox, or on a machine you host.` },
    { n: `03`, title: `Gates decide`, body: `The quality gate and the release jail are plain rules with no model in the loop.` },
    { n: `04`, title: `People approve`, body: `Plans, merge reviews and publish reviews wait for a person. Checkpoints queue everything that needs you, and the cockpit shows the head of the queue.` },
    { n: `05`, title: `Pull request out`, body: `A draft pull request arrives with the run trace, the decision rationale and the evidence files.` },
    { n: `06`, title: `Call Strix`, body: `Phone Strix to ask how runs are going. Strix reads a plan back before it starts or stops a session, and acts on a plain yes.` },
]

/** The agent band under #ai: the fleet, then the phone. */
export const HOME_AI = {
    eyebrow: `Resolve Platform · Agents and Strix`,
    h2: `${BELAI_BUILTIN_COUNTS.profiles} built-in agents for the work behind a finding`,
    lede: `Each agent has one job: scan a repository, patch a finding, re-check a verdict, plan a feature, reproduce a bug, fix a failing test, review a pull request or resolve a merge conflict. Belai, the open source coding harness, runs them, and Strix coordinates them by phone.`,
    belai: { text: `Belai, the Apache-2.0 harness behind the agents`, href: `https://belai.vulnes.is/` },
    fleetIds: [`security`, `build`, `dependencies`, `upkeep`] as const,
    link: { text: `Strix, the AI Firewall and the agent guides in full`, to: `/features/ai#triage` } as HomeSfLink,
    stems: [`sf-board`] as string[],
}

/**
 * Strix Call under the agent band: the phone capture and five of the things a call does. Each title is a card on the
 * Software Factory page's Call section (`CALL_PARTS`), with a shorter body here; a test keeps the titles in step.
 */
export const HOME_CALL = {
    eyebrow: `Strix Call`,
    h3: `Run the factory from your phone`,
    lede: `Tap the phone icon in the Resolve Platform, or the Call Strix shortcut in the installed app, and talk to Strix. It answers from your factory's own records, and it does nothing to a session until you say yes. The same phone carries every stop the factory has, down to the sandbox container.`,
    items: [
        { title: `Ask about the factory`, body: `What is waiting on you, how runs and sessions are going, which host is offline.` },
        { title: `Start and stop with a read-back`, body: `Strix reads back the repository, branch, host and task, and acts on a plain yes. One yes can start up to five sessions.` },
        { title: `Steer a running agent`, body: `Send it a message, or answer its permission request or question by voice.` },
        { title: `Spend and savings on request`, body: `Spend against your budget, and the same work priced by hand from the rates in your settings, called an estimate.` },
        { title: `Stay on the line`, body: `Hold music while it works, and a push notification if a session finishes after you hang up.` },
    ],
    link: { text: `What Strix can do on a call`, to: `${HOME_SF_PATH}#call` } as HomeSfLink,
    article: { text: `Strix Personal Assistant: the factory from your phone`, to: PIX_PA_PATH } as HomeSfLink,
    stems: [`strix-call-readback`] as string[],
}

/** The four fleet items shown beside the board capture, each read from the fleet list. */
export const homeFleetItems = (): { title: string; description: string }[] =>
    HOME_AI.fleetIds.map(id => {
        const g = FLEET_GROUPS.find(f => f.id === id)

        return { title: g?.title ?? id, description: g?.body ?? `` }
    })

export const HOME_MONITORING_STEP3 = {
    description: `Deduplication, triage and evidence capture run without a human, and Software Factory agents turn findings into pull requests. Checkpoints queue the few things only a person can decide.`,
    link: { text: `See what Software Factory does`, to: HOME_SF_PATH } as HomeSfLink,
}

export const HOME_SURFACE_AGENTS = {
    count: `${BELAI_BUILTIN_COUNTS.profiles}`,
    label: `Built-in agents in Software Factory`,
    description: `Run them from the Resolve Platform, on a Keleustes Sandbox or by phone.`,
    to: HOME_SF_PATH,
}

export const HOME_TOGETHER = [
    `The firewall refuses the malicious package. The CLI proves whether the vulnerable one is reachable. The VDB says whether anyone is exploiting it today. Software Factory agents write and test the fix on a Keleustes Sandbox and open the pull request. People approve it, and the monitor tells you when the answer changes.`,
    `Every step writes a standard file that outlives us: CycloneDX, SPDX, SARIF, OpenVEX, STIX. Take them to a competitor tomorrow if we stop earning the renewal.`,
]

export const HOME_CTA = {
    h2: `Ready to make AppSec work the way it should?`,
    lede: `The Vulnerability Database, Resolve, SCA and Software Factory cover the whole path from raw advisory to a verified pull request. Each team adopts the piece built for it, on its own timeline.`,
    link: { text: `Explore Software Factory`, to: HOME_SF_PATH } as HomeSfLink,
}

export const HOME_META = {
    title: `Resolve Platform: one ranked queue for AppSec findings`,
    description: `Vulnesis finds, prioritises and fixes vulnerabilities. Software Factory agents on a Keleustes Sandbox open verified pull requests, and people approve each one.`,
}

export const HOME_FAQ_PRODUCT = `The Resolve Platform suits enterprise AppSec teams and CISOs who need unified visibility and prioritisation across many tools. Vulnesis SCA is built for engineering teams tracking dependency and package vulnerabilities. The Vulnerability Database (VDB) and free Community tier serve security researchers and tooling teams who need programmatic access to enriched vulnerability intelligence. The AI Firewall is for teams who need to control which models, tools and data their apps and coding agents use. Software Factory is for teams who want agents to turn findings into verified pull requests that a person approves.`

/** The "how is Vulnesis different" answer; the count is DOCUMENTED_TOOL_COUNT. The page and the crawler copy add a link to /integrations after it. */
export const homeFaqDifferent = (toolCount: number): string => `Most platforms unify findings from their own scanners only. The Resolve Platform ingests the tools you already run, and ${toolCount} of them are documented one by one, each with a page showing the exact format it emits and how Vulnesis reads it. The open source Vulnesis CLI adds its own SCA, SAST, secrets, IaC, container and malware scanning alongside them.`

export const HOME_FAQ_SETUP = `Most teams are up and running within 15 minutes: connect your GitHub org, set a starting policy, and unified vulnerability data begins to flow. There is no collector or sensor to install and nothing for developers to change. A full organisation rollout usually takes a few days.`

export const HOME_FAQ_SF = {
    question: `What is Software Factory?`,
    answer: `Software Factory is the Vulnesis automation layer. Findings, issues and failing builds go through a decision step, a crew of agents and plain-rule quality gates, and come out as pull requests with their run trace and evidence. People approve the changes that matter. It runs on a Keleustes Sandbox that Vulnesis operates or on machines you host Belai on, and it does not merge code: a person merges.`,
}
