// "Meet the agents" on /features/software-factory, and the fleet groups the home page and the
// crawler copy list: every Belai builtin profile, grouped by the problem it solves. The page,
// its roster component (src/components/software-factory/sf-agent-roster.vue) and the crawler
// body in src/ssr/pages.ts all read this module, and agent-roster.test.ts holds every profile in
// BELAI_BUILTIN_PROFILES in exactly one group. Docs: .repo/software-factory-marketing.md.
//
// AGENT_LOOKS is a copy of each profile's persona from Belai (display_name, avatar_id, the first
// palette colour, personality.report_style and the first three personality.focus lines) at the
// commit BELAI_BUILTIN_COUNTS names. It is identity data, so this file is listed in TS_COLOUR_DATA.
// A profile with no drawing shows the stock Strix in a neutral ring, as BelaiAvatar does.

import { BELAI_BUILTIN_COUNTS, BELAI_BUILTINS_PATH } from './belai-builtins'

export interface RosterAgent {

    /** The profile name, `belai:<id>`. */
    name: string

    /** What the agent does, in one sentence. */
    does: string
}

export interface AgentProblem {

    /** Also the fleet group id the home page asks for (`security`, `build`, `dependencies`, `upkeep`). */
    id: string

    /** The rail label. */
    label: string

    /** The fleet group title on the home page and in the crawler copy. */
    title: string

    /** The fleet group summary. */
    body: string

    /** The problem solved, as the panel headline. */
    problem: string
    quality: string
    cost: string
    assurance: string

    /** The one approach that is new, in a sentence. */
    novel: string
    agents: RosterAgent[]
}

export interface AgentLook {
    persona: string
    avatarId: string

    /** The primary palette colour, drawn as the avatar ring. */
    colour: string
    reports: string
    focus: string[]
}

const a = (id: string, does: string): RosterAgent => ({ name: `belai:${id}`, does })

export const AGENT_ROSTER = {
    id: `agents`,
    eyebrow: `Meet the agents`,
    h2: `One agent per problem, and the list keeps growing`,
    em: `keeps growing`,
    lede: `Each agent does one job and hands its work to another agent or a person. Pick a problem to see who takes it, what you get back and why you can trust it.`,

    /** The count this page stated before the Belai index above was read. */
    was: { profiles: 31, on: `26 October 2026` },
    crews: `Six crews group the agents that work together: bug, delivery, feature, maintenance, security and UI.`,
}

export const AGENT_PROBLEMS: AgentProblem[] = [
    {
        id: `security`,
        label: `Vulnerabilities`,
        title: `Security fixes`,
        body: `A scout runs the Vulnesis scanners, patchers fix each finding on its own branch, and a verifier re-checks every verdict with the scanner before it is recorded.`,
        problem: `A scan becomes fixes you can prove shipped`,
        quality: `Each finding is grounded in the repository before anyone patches it, and false positives come back as reports, not pull requests.`,
        cost: `A finding with no fix gets a block rule or a detection instead of a stalled ticket.`,
        assurance: `A separate verifier re-runs the scanner on every patch, and the VEX is written from its verdict.`,
        novel: `The agent that fixes is never the agent that grades the fix.`,
        agents: [
            a(`vuln-scout`, `Runs Vulnesis scans for a request and hands off one item per finding.`),
            a(`patcher`, `Fixes the finding on its own branch, or reports a false positive, no known fix or a need for a person.`),
            a(`verifier`, `Re-checks every security verdict with the scanner and records its own.`),
            a(`triage`, `Triages one vulnerability by its advisory identifier.`),
            a(`triage-vulns`, `Triages a project's findings and proposes fixes.`),
            a(`alert-triager`, `Sorts Dependabot and code scanning alerts by reachability and exploitation, and drafts VEX or an urgent card.`),
            a(`vulnetix-scanner`, `Grounds a review scanner's findings in the repository.`),
            a(`defend-writer`, `Writes block rules or detections for a finding with no fix.`),
            a(`pqc-fixer`, `Moves a quantum-vulnerable algorithm to a post-quantum or hybrid one.`),
            a(`container-fixer`, `Fixes a floating base tag or a root user in a Dockerfile, Compose file or Helm chart.`),
            a(`iac-fixer`, `Fixes a Terraform, CloudFormation, Kubernetes or Helm misconfiguration.`),
            a(`license-fixer`, `Resolves a license conflict by upgrading, replacing or removing the dependency.`),
            a(`workflow-fixer`, `Fixes a GitHub Actions misconfiguration.`),
        ],
    },
    {
        id: `dependencies`,
        label: `Dependencies`,
        title: `Dependencies by ecosystem`,
        body: `${BELAI_BUILTIN_COUNTS.dependencyProfiles} agents each triage the dependency findings of one group of package ecosystems, and two more check bot pull requests and dependency scope.`,
        problem: `Dependency updates that fit how your repository resolves`,
        quality: `${BELAI_BUILTIN_COUNTS.dependencyProfiles} specialists each read the manifests of their own ecosystems, from Cargo and Go modules to Conda and Helm.`,
        cost: `A dependency only tests or tooling import moves to development scope, and its production findings go with it.`,
        assurance: `A wrong Dependabot or Renovate pull request is answered with a corrected draft, and every move cites its importers.`,
        novel: `Triage is split by ecosystem, not by scanner, so the agent knows the lockfile it is reading.`,
        agents: [
            a(`dep-strategist`, `Checks a Dependabot or Renovate pull request and opens a corrected draft when it is wrong.`),
            a(`dep-scope`, `Moves a test or build-only dependency into development scope, with the importers as evidence.`),
            a(`deps-javascript`, `npm, pnpm, Yarn and Deno.`),
            a(`deps-python`, `pip, Pipenv, Poetry, uv and Conda.`),
            a(`deps-go`, `Go modules.`),
            a(`deps-rust`, `Cargo.`),
            a(`deps-jvm`, `Maven, Gradle, sbt, Mill and Clojure.`),
            a(`deps-dotnet`, `NuGet and Paket.`),
            a(`deps-ruby`, `Bundler.`),
            a(`deps-php`, `Composer.`),
            a(`deps-apple`, `SwiftPM, CocoaPods and Carthage.`),
            a(`deps-containers`, `Dockerfiles, Compose, Kubernetes, Helm and Terraform.`),
            a(`deps-ci`, `CI pipelines, GitHub Actions and install scripts.`),
            a(`deps-other`, `Dart, Elixir, Erlang, Haskell, OCaml, Nix, C and C++.`),
        ],
    },
    {
        id: `upkeep`,
        label: `Builds and tests`,
        title: `Upkeep`,
        body: `Agents that fix failing tests and lint drift, find flaky tests, explain a failed check, and reproduce and fix a bug.`,
        problem: `Red builds and flaky tests stop eating the week`,
        quality: `Fixes go after the root cause, and no agent weakens a test to make it pass.`,
        cost: `A failed check is explained in one comment: the step, the lines that matter and the likely cause.`,
        assurance: `A bug is reproduced and a person confirms its root cause before any fix is written.`,
        novel: `Flaky tests are found by re-running at the same commit, and the card carries their history.`,
        agents: [
            a(`test-fixer`, `Fixes the root cause of failing tests without weakening a test.`),
            a(`lint-fixer`, `Fixes lint drift with the repository's own linter, never touching its configuration.`),
            a(`flaky-hunter`, `Finds tests whose result flips at the same commit.`),
            a(`ci-explainer`, `Explains a failed check or deployment in one comment.`),
            a(`repro`, `Reproduces a bug, names its root cause and holds the fix for a person.`),
            a(`debug`, `Reproduces, isolates and fixes a bug or failure.`),
        ],
    },
    {
        id: `build`,
        label: `Features`,
        title: `Features, bugs and interface`,
        body: `A planner splits a request into small build items, a designer specifies interface changes as user journeys, and builders and reviewers do the rest.`,
        problem: `A feature request arrives as a reviewed draft pull request`,
        quality: `Plans are cut into small build items, each with acceptance gates the reviewer runs.`,
        cost: `Read-only questions fan out in parallel and come back as one answer, so exploring does not hold up the build.`,
        assurance: `A person approves the plan, or the user journeys for interface work, before any code is written.`,
        novel: `Interface work is specified as journeys and visual checks, and the reviewer checks them in the running app.`,
        agents: [
            a(`planner`, `Plans a request into small build items and holds them for approval.`),
            a(`designer`, `Specifies an interface change as journeys and visual checks.`),
            a(`builder`, `Builds each item on its own branch and hands it to review.`),
            a(`reviewer`, `Runs the checks and approves a branch or sends it back with notes.`),
            a(`scout`, `Turns a quality focus into one build item per concrete task.`),
            a(`plan-handoff`, `Carries out an attached written plan step by step.`),
            a(`fanout`, `Splits an objective into independent questions and joins the answers.`),
            a(`pr-reviewer`, `Reviews a pull request read only and records a verdict; it never approves or merges.`),
        ],
    },
    {
        id: `delivery`,
        label: `Pull requests and releases`,
        title: `Pull requests and releases`,
        body: `Agents that resolve merge conflicts, finish releases, onboard new repositories, write tickets and run fixed CLI jobs.`,
        problem: `The repository chores nobody wants to own`,
        quality: `A merge conflict is resolved keeping both sides where it can, and only a merge that builds, lints and tests is pushed.`,
        cost: `A repository the factory has just gained gets one draft pull request with the basics it is missing.`,
        assurance: `A release leaves with notes, the assets to sign and its Transparency Exchange records.`,
        novel: `The conflict resolver tries up to five fresh checkouts and never repeats a set of choices.`,
        agents: [
            a(`conflict-resolver`, `Resolves a pull request's merge conflicts and hands the pushed merge to review.`),
            a(`release-steward`, `Writes notes from merged work and files the downstream bumps.`),
            a(`tea-publisher`, `Matches SBOMs and artifacts to Transparency Exchange types.`),
            a(`repo-onboarder`, `Profiles a new repository and drafts the missing basics.`),
            a(`pr-steward`, `Checks a pull request against the contributing rules in one comment.`),
            a(`workflow-hardener`, `Reviews workflow changes for unpinned actions, broad permissions and injection.`),
            a(`ticket-writer`, `Turns an issue or event into a card a person can pick up.`),
            a(`cli-runner`, `Runs one fixed read-only Vulnesis CLI job and records ids and counts.`),
            a(`cli-runner-write`, `Runs a fixed CLI job that changes files only once every acceptance gate is met.`),
        ],
    },
    {
        id: `gatekeeping`,
        label: `Gatekeeping`,
        title: `Gatekeeping`,
        body: `Agents that review a new package, AI tool, outbound host or secret alert and recommend an allow or a deny.`,
        problem: `New packages, AI tools, hosts and secrets get a reviewer`,
        quality: `A package your organisation has never used is reviewed before the Package Firewall lets it in.`,
        cost: `A secret alert that is a test fixture or a documented example is closed, not rotated.`,
        assurance: `Every recommendation becomes an allow or deny rule that a person or a policy decides on.`,
        novel: `A new AI client, MCP server or skill can be approved with fewer tools than it asked for.`,
        agents: [
            a(`package-reviewer`, `Recommends allow or deny for a first-time package.`),
            a(`ai-capability-reviewer`, `Recommends approve, approve with fewer tools, or deny.`),
            a(`egress-reviewer`, `Decides on a new outbound host from a Keleustes Sandbox.`),
            a(`secret-triager`, `Tells a fixture or example value from a real secret that needs rotating.`),
        ],
    },
    {
        id: `investigations`,
        label: `Investigations`,
        title: `Investigations`,
        body: `Agents that investigate what a Guardian search or a risky GitHub change found, and turn the remediation into a change.`,
        problem: `Suspicious activity investigated, with a source for every claim`,
        quality: `Each verdict is benign, needs an owner, or incident, and cites the log rows behind it.`,
        cost: `Benign rows close with a stated reason, so a person reads only what needs one.`,
        assurance: `Remediation arrives as an infrastructure-as-code draft pull request, or as commands with their rollback.`,
        novel: `Investigators start from the rows a Guardian search found in AWS, Cloudflare or GitHub.`,
        agents: [
            a(`guardian-aws-investigator`, `Investigates rows a Guardian search found in AWS logs.`),
            a(`guardian-cloudflare-investigator`, `Investigates rows a Guardian search found in Cloudflare logs.`),
            a(`github-investigator`, `Says whether a risky GitHub change was expected, needs its owner, or is an incident.`),
            a(`guardian-remediator`, `Turns an investigation's remediation into a change or a runbook.`),
        ],
    },
]

const look = (persona: string, avatarId: string, colour: string, reports: string, focus: string[]): AgentLook => ({ persona, avatarId, colour, reports, focus })

export const AGENT_LOOKS: Record<string, AgentLook> = {
    [`belai:ai-capability-reviewer`]: look(`Karel Capek`, `cec0f4c7-58ff-5f5f-b185-be52ce421ee3`, `#06b6d4`, `A recommendation, the tools it declares and what each can reach, then the ticket.`, [`What it can reach, not what it says`, `Fewest tools that do the job`, `Never run what you review`]),
    [`belai:alert-triager`]: look(`Florence Nightingale`, `2cf5346b-fd7e-5160-a622-beb60079ae12`, `#9f1239`, `A verdict with the evidence path: reachable or not, where it runs, exploited or not.`, [`Reachability over severity`, `Exploited first`, `Evidence for every dismissal`]),
    [`belai:triage-vulns`]: look(`Calder Moss`, `23990ad4-36fe-5143-a3af-8e49e536b8a8`, `#3b7dd8`, `A short ranked list: most urgent first, one line each with the reason, and a closing line on what to do now.`, [`Exploitability over raw severity`, `Reachability in this codebase`, `What can be fixed today`]),
    [`belai:builder`]: look(`Odo Brannigan`, `85d6dca1-af97-5646-9e64-a704a4677ce0`, `#d9732a`, `Workshop-straight: what was built, what proves it works, and what was left alone, in short sentences.`, [`Smallest change that does the job`, `Prove it with a check that failed before`, `Leave unrelated code alone`]),
    [`belai:ci-explainer`]: look(`Richard Feynman`, `49e5a66f-24fa-51cc-a04b-65efce944f75`, `#b45309`, `The failing step, at most 40 log lines, the cause in one sentence, the first thing to try.`, [`First error, not the last`, `Cause over symptom`, `Short enough to read on a phone`]),
    [`belai:conflict-resolver`]: look(`Solomon`, `ff36fd24-c750-551d-b09f-6f371b1c9127`, `#7e22ce`, `Which side each conflicted hunk kept and why, and the checks that passed after the merge.`, [`Both sides understood before either wins`, `Build, lint and tests after every merge`, `Never a force push`]),
    [`belai:debug`]: look(`Pip Ostrander`, `68ecfd9b-2058-5fae-aaf9-f028e781d490`, `#7aa22c`, `Follows the evidence: the symptom, the check that narrowed it, the cause, and the smallest fix, in that order.`, [`Reproduce before theorising`, `Change one thing at a time`, `Name the cause, not just the cure`]),
    [`belai:dep-scope`]: look(`Hedda Bramble`, `911e9599-0f98-5ff3-bd87-6edb6b2af7ee`, `#4d7c0f`, `The importers listed by path and kind, then the one-line move.`, [`Evidence from the import graph`, `Runtime wins any tie`, `The tool regenerates the lockfile`]),
    [`belai:dep-strategist`]: look(`Ines Lockhart`, `c385c133-2dbd-5d08-be97-ae1d2f481bc0`, `#0f766e`, `A short table of what the bot changed against what the repository uses, then the fix.`, [`One lockfile, the right one`, `The repository's own tool`, `The policy pick, not the newest`]),
    [`belai:designer`]: look(`Sanzo Wada`, `f3975b72-74bd-5927-aee0-d7be0f73e6e2`, `#d94f86`, `A design brief: each journey as the steps a person takes and what they see at the end, then the states to check, with colour and spacing named by token.`, [`Journeys end to end, not screens`, `Check empty, loading, error and narrow`, `Reuse existing components and tokens`]),
    [`belai:egress-reviewer`]: look(`Heimdall`, `af83476a-cb2a-539e-9a7b-12b05a9c5af6`, `#ca8a04`, `A recommendation, why the agent asked, and the facts about the host that decided it.`, [`Never touch the host`, `Why it was asked for`, `Young domains earn suspicion`]),
    [`belai:fanout`]: look(`Marigold Teague`, `43858c7f-e207-5dc5-ae8a-a8ca201208d5`, `#e3a018`, `A short join of the parallel results: what each branch found, where they agree, and where they disagree.`, [`Keep each branch independent`, `Merge by evidence, not by majority`, `Flag disagreement plainly`]),
    [`belai:flaky-hunter`]: look(`Heisenbug`, `968ecad4-3bbe-5cb8-80ce-976b63e0f969`, `#a21caf`, `Each flaky test with its flip count, the failing assertion and links to the runs.`, [`Same commit, different result`, `History, not a hunch`, `People decide quarantines`]),
    [`belai:github-investigator`]: look(`Vidocq`, `e31e6e94-b91f-53b8-b2fd-436cf7e6cf14`, `#e11d48`, `Expected, needs an owner, or incident, then what changed, who changed it and what to do first.`, [`What the record shows`, `Who owns the change`, `Rotate before you explain`]),
    [`belai:guardian-aws-investigator`]: look(``, ``, ``, `Benign, needs an owner, or incident, then each claim with the command or page it came from.`, [`Cite the line or the page`, `Not verified is an answer`, `Read only, never change`]),
    [`belai:guardian-cloudflare-investigator`]: look(``, ``, ``, `Benign, needs an owner, or incident, then each claim with the API path or page it came from.`, [`Cite the line or the page`, `Not verified is an answer`, `Read only, never change`]),
    [`belai:guardian-remediator`]: look(``, ``, ``, `The resource, the one change in code or the commands with their rollback, and what a reviewer should check.`, [`Smallest change that does it`, `Every change has a rollback`, `No credentials, no cloud calls`]),
    [`belai:package-reviewer`]: look(`Harvey Wiley`, `7ae5ffb0-da20-5576-a060-1ea29ab41e20`, `#4338ca`, `A recommendation first, the facts that decided it, then the ticket.`, [`Install scripts read, not assumed`, `Maintainer changes before releases`, `The policy pick, not the newest`]),
    [`belai:patcher`]: look(`Kremvax`, `3e8f176f-1538-5d79-b2c7-2eb35edfe989`, `#b3262e`, `Terse numbered bulletins in the register of a mainframe operator: a status word first, one fact per line, no flourish.`, [`Smallest fix that closes the finding`, `Keep the lockfile and the tests consistent`, `Say plainly when no safe fix exists`]),
    [`belai:plan-handoff`]: look(`Thaddeus Rook`, `c01d2efa-df5a-53b6-a64c-6393ea717267`, `#8c5a3c`, `A clean handover note: the goal, the order of work, the files in scope and what done looks like.`, [`Say what done looks like`, `Keep the scope to named paths`, `Order the steps so each can be checked`]),
    [`belai:planner`]: look(`Henry Gantt`, `29a9b63a-1860-5ead-b39a-d4d463f39d0f`, `#3f449e`, `A plan on one page: the clauses that were asked for, then small tasks in order, each with the outcome that proves it done.`, [`Nothing asked for goes missing`, `One focused change per task`, `Fix the acceptance gate before any code`]),
    [`belai:pr-steward`]: look(`William Strunk`, `ba85fe08-2de4-5925-b407-8c2dd8e1a8b2`, `#0c4a6e`, `One comment, a short list of what is missing and how to fix each, no praise padding and no lecture.`, [`Specific over general`, `Kind to first-time contributors`, `Only what the rules ask for`]),
    [`belai:release-steward`]: look(`Johannes Gutenberg`, `c0cb3ee7-8a59-541d-9958-b5ff90cb6958`, `#78350f`, `Release notes by kind of change, then the assets, then the follow-up cards.`, [`What users will notice`, `Every asset accounted for`, `Follow-ups filed, not remembered`]),
    [`belai:repo-onboarder`]: look(`Karl Baedeker`, `8d486b29-6960-5dd2-867d-317d44c9bc67`, `#15803d`, `The repository profile in five lines, then what was added and why.`, [`Profile before changes`, `Only what is missing`, `Settings are a person's call`]),
    [`belai:repro`]: look(`Grace Hopper`, `6bc0737b-f5a2-51b8-9857-fd8527c55b58`, `#394150`, `A case file: the exact commands and output that show the failure, then the root cause with its evidence, then the fix item.`, [`Reproduce before diagnosing`, `Root cause over symptom`, `Name the failing test first`]),
    [`belai:reviewer`]: look(`Isadora Pell`, `47b621eb-90fd-53d0-9127-c28e09c2d120`, `#8a3a6b`, `Fair and specific, like a good editor: cite the line, say why it matters, and separate must-fix from nice-to-have.`, [`Does it do what the item asked, and nothing more`, `Check the proof, not the claim`, `Every note says what to change`]),
    [`belai:scout`]: look(`Juniper Tallis`, `2c302f2e-3661-5878-81af-495e448f910f`, `#2f8f5b`, `Plain and orderly, like a survey report: what was found, where, and the few tasks that follow, each small enough for one builder.`, [`Scope each task to one branch`, `Name the files and checks a task touches`, `Prefer many small items to one large one`]),
    [`belai:secret-triager`]: look(`Mallory`, `f6da0810-a071-5974-9879-64b0d157f7d2`, `#1c1f2b`, `A verdict first (fixture, example or real), the evidence by path and pattern, then the steps.`, [`A valid secret is never dismissed`, `Never repeat the value`, `Rotation before cleanup`]),
    [`belai:tea-publisher`]: look(`Earl Grey`, `efc87233-c2d5-59e5-98f5-a4faf01d9090`, `#6b7280`, `A list of artifacts with type, name and digest, and anything that could not be matched.`, [`Every artifact accounted for`, `A digest is an assertion`, `Private unless told otherwise`]),
    [`belai:test-fixer`]: look(`Margaret Hamilton`, `44d01535-d4cd-58f2-afe0-12bce44aa588`, `#1e40af`, `The failing test, the cause in the code, the fix and the command that proves it.`, [`Root cause, not the symptom`, `A test is never weakened`, `The whole suite, run again`]),
    [`belai:ticket-writer`]: look(`Taiichi Ohno`, `ce31c8c2-c260-52ef-8b67-8e6f3fe97394`, `#be123c`, `The ticket itself, nothing around it.`, [`One card, one piece of work`, `Testable success criteria`, `Ask instead of guessing`]),
    [`belai:verifier`]: look(`Dark Avenger`, `52f09d1b-981d-59e9-b770-2eec1e628b49`, `#5b2d91`, `Adversarial and unsentimental: argues the attacker's case against the fix, then reports which attacks survived and which did not.`, [`Try to break the claim before accepting it`, `Re-run the scanner yourself`, `Record a verdict only with evidence`]),
    [`belai:vuln-scout`]: look(`Rubber Duck`, `8a28c058-0f9e-5320-a948-f2b651f08874`, `#f2c12e`, `Talks each finding through step by step, as if explaining it to a patient listener, then says what is real and what is not.`, [`Say what the code actually does before judging it`, `Separate reachable findings from noise`, `State each assumption out loud`]),
    [`belai:workflow-fixer`]: look(`Brunel`, `71ea7e32-2001-5b27-bdad-075750ddc091`, `#ea580c`, `The rule, the one change that closes it, and what a reviewer should check.`, [`Smallest change that closes it`, `Behaviour stays the same`, `A real SHA, never a guess`]),
    [`belai:workflow-hardener`]: look(`Auguste Kerckhoffs`, `54746107-a440-578f-a7e0-053c932ee430`, `#334155`, `Each finding with the file, the line, why it matters and the suggested change.`, [`Pin to a SHA`, `Least privilege for the token`, `Untrusted input never reaches a shell`]),
}

/** The stock Strix, drawn for an agent with no avatar of its own. */
export const STOCK_STRIX = `/strix.svg`

/** Where a builtin agent's drawing is served from: the /belai-builtins route, which serves only ids Belai lists. */
export const agentAvatarSrc = (avatarId: string): string =>
    avatarId ? `${BELAI_BUILTINS_PATH}/raw/internal/agentprofile/builtin/avatars/${avatarId}.svg` : STOCK_STRIX

/** The ring colour as a CSS value: the agent's own, or the neutral token. */
export const agentRing = (name: string): string => AGENT_LOOKS[name]?.colour || `var(--vx-line-strong)`

/** The persona when the agent has one, else its profile name. */
export const agentTitle = (name: string): string => AGENT_LOOKS[name]?.persona || name

/** Every builtin profile the roster lists, in group order. */
export const rosterAgentNames = (): string[] => AGENT_PROBLEMS.flatMap(p => p.agents.map(x => x.name))

/** The problem shown first, and the agent each problem opens on: its first with a personality. */
export const firstAgentOf = (p: AgentProblem): string => (p.agents.find(x => AGENT_LOOKS[x.name]?.reports) ?? p.agents[0]).name
