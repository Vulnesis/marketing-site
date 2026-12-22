// The words of every workflow problem the builder finds itself, one table for the
// validator (factory-workflow-validate.ts), the tests and the docs
// (.repo/software-factory-validation.md, generated from this file).
//
// A message names the step by its title ({node}), says what is wrong in plain words and
// says what to do next, in one or two short sentences. It never uses an internal term:
// the builder speaks of steps, connections, outcomes and models, not nodes, edges or enums.
// The machine code stays what the API returns, so a script keeps matching on it; a key
// here is `code` or `code:variant` when one code has several messages.
//
// The API gives the same codes with the same words (vdb-site docs/factory-validation.md),
// and when it reports a problem the local one at the same place is dropped, so a person
// reads one message, not two.

export const MESSAGES = {

    // the shape of the workflow
    too_many_nodes: `A workflow holds at most {max} steps. Remove some steps or split the work into two workflows.`,
    too_many_edges: `A workflow holds at most {max} connections between steps. Remove some connections or split the work into two workflows.`,
    'unknown_node:from': `A connection starts at a step that is not in the workflow ("{id}"). Remove the connection.`,
    'unknown_node:to': `A connection ends at a step that is not in the workflow ("{id}"). Remove the connection.`,
    no_trigger: `Add a trigger. A workflow needs something to start it.`,
    unreachable_node: `No trigger leads to {node}. Connect it to a step that a trigger reaches, or remove it.`,
    cycle: `The steps loop back on themselves around {at}, so a run would never finish. Only a gate or a decision may send work back to a crew. Remove the connection that closes the loop.`,
    fork_pr_needs_human: `In {node}, the trigger takes pull requests from forks, and a crew could start without a person approving first. Add an approval step before the crew, or set where the change comes from to the same repository only.`,

    // any step
    'required:title': `Give the step {node} a title.`,
    'required:choice': `In {node}, choose a value for {field}.`,
    'required:choices': `In {node}, choose at least one value for {field}.`,
    invalid_enum: `In {node}, the choice for {field} is not accepted. Choose one of: {options}.`,
    out_of_range: `In {node}, {field} must be a whole number from {min} to {max}.`,

    // a trigger
    cron_invalid: `In {node}, the schedule is not valid. {detail}`,
    cron_unsupported: `In {node}, the schedule sets both a day of the month and a day of the week. Set only one of them and leave the other as *.`,
    cron_granularity: `In {node}, a schedule runs at most once a minute, so it has no seconds field. Use five fields: minute, hour, day of month, month and day of week.`,
    tz_invalid: `In {node}, that is not a timezone name. Use a name such as UTC or Australia/Melbourne.`,
    'runs_on_invalid:cron': `In {node}, a schedule runs on AWS or on Cloudflare. Choose one of them.`,
    'runs_on_invalid:cloudflare': `In {node}, a schedule on Cloudflare needs a scan, a crew or a Clef decision step in the workflow. Add one, or run the schedule on AWS.`,
    'runs_on_invalid:event': `In {node}, only a schedule has a timer. Set where it runs to the engine.`,
    'required:label': `In {node}, name the label that starts the workflow.`,
    'invalid_type:list': `In {node}, {field} must be a list.`,
    'invalid_type:object': `In {node}, {field} is not set up correctly. Clear it and set it again.`,
    'unknown_condition:condition': `In {node}, "{name}" is not a condition this trigger knows. Use only: {options}.`,
    'unknown_condition:field': `In {node}, "{name}" is not a setting of {field}. Use only: {options}.`,
    action_conflict: `In {node}, the event already names the action "{action}", so there is nothing to narrow. Set the event to "{event}" to list several actions.`,
    too_many: `In {node}, {field} has too many entries. Use at most {max}.`,
    'invalid_glob:empty': `In {node}, {field} has a blank entry. Fill it in or remove it.`,
    'invalid_glob:long': `In {node}, an entry of {field} is longer than {max} characters. Shorten it.`,
    paths_need_push: `In {node}, changed paths can only be checked on a push, because GitHub sends the file list with pushes only. Use the push event or remove the path condition.`,
    conclusion_unsupported_event: `In {node}, the conclusion condition only applies to check runs, check suites, workflow runs and deployment statuses. Remove it or choose one of those events.`,
    severity_unsupported_event: `In {node}, the severity condition only applies to Dependabot alerts, code scanning alerts and posture findings. Remove it or choose one of those events.`,
    environment_unsupported_event: `In {node}, the environment condition only applies to deployment statuses. Remove it or choose the deployment status event.`,
    package_type_unsupported_event: `In {node}, the package type condition only applies to published packages. Remove it or choose the registry package event.`,
    properties_invalid: `In {node}, properties must name each custom property with the values it may hold, like {"team": ["payments"]}.`,
    'invalid_type:conditions': `In {node}, the conditions are not set up correctly. Clear them and set them again.`,
    'unknown_condition:profile': `In {node}, "{name}" is not a profile setting. Use only: {options}.`,
    'unknown_condition:profile_only': `In {node}, this trigger takes only the profile condition. "{name}" needs a webhook trigger.`,
    profile_invalid: `In {node}, the profile condition must name languages, package managers, signals or CI systems, like {"signals": ["dockerfile"]}.`,
    'profile_invalid:scouted': `In {node}, scouted in the profile condition can only be true.`,
    'profile_invalid:list': `In {node}, {field} in the profile condition must be a list of at most {max} plain names.`,
    'profile_invalid:signals': `In {node}, signals in the profile condition must be a list of at most {max} of: {options}.`,
    'invalid_type:from_factory': `In {node}, whether the trigger takes labels the factory adds must be on or off.`,
    new_to_package_only: `In {node}, "new to the repository" applies to packages only. Set it to the organisation or remove it.`,
    new_to_needs_repo_credential: `In {node}, a package counts as new to a repository only when the proxy credential names the repository, or once a scan of the repository lists it.`,
    firewall_condition_unsupported_source: `In {node}, {field} only applies to the {source} source. Remove it or change the source.`,
    review_state_unsupported_event: `In {node}, the review state condition only applies to pull request reviews. Remove it or choose the pull request review event.`,

    // an output
    invalid_base: `In {node}, the base branch must be default, pr_head or the name of a branch.`,

    // a Vulnesis CLI step
    job_needs_cli: `In {node}, a job can only be set when the scan reads from the Vulnesis CLI. Choose that source or remove the job.`,
    'required:job': `In {node}, choose the Vulnesis CLI job this step runs.`,
    job_label_too_long: `In {node}, the job "{name}" has a card label longer than {max} characters, which the board would cut. Choose another job.`,
    cli_job_runner: `In {node}, the job "{name}" runs on {runner}. Choose that agent, or another job.`,
    'invalid_enum:issue_label': `In {node}, the label must be one of the sf: labels the factory keeps, such as sf:fix-deps.`,
    'invalid_text:issue_title': `In {node}, the title must be plain words, letters, digits, spaces and : . _ / -, at most 80 characters.`,
    'invalid_text:check_name': `In {node}, the check run's name must be plain words, letters, digits, spaces and . _ -, at most 60 characters.`,
    'required:check_name': `In {node}, name the check run.`,
    'invalid_type:kinds': `In {node}, {field} must be a list of at most 8 finding kinds, such as vuln or secret.`,

    // a decision
    'required:adapter': `In {node}, choose the model that answers the question.`,
    adapter_unavailable: `System One decisions are not switched on for this workspace yet. Choose another decision model or ask your administrator.`,
    'required:question': `Write the question that {node} asks.`,
    'required:outcomes': `Add at least one outcome to {node}. An outcome is one of the answers the decision can give.`,
    duplicate_outcome: `In {node}, two outcomes are called "{outcome}". Rename one of them.`,
    outcome_without_route: `In {node}, the outcome "{outcome}" has no next step. Choose a step for it to continue to, or choose "End the run here".`,
    'out_of_range:threshold': `In {node}, the minimum confidence is a number from 0 to 1.`,
    threshold_adapter_missing: `In {node}, say which model the minimum confidence was set for. Confidence from one model is not comparable with another.`,
    'required:fallback': `In {node}, choose the fallback model. Low-confidence answers are set to go to a second model.`,
    'required:threshold': `Set the minimum confidence for {node}. A classifier model reports how sure it is, and this is the lowest answer you accept.`,

    // a crew
    'invalid_type:crew_and_agent': `{node} names both a crew and an agent. Choose one of them.`,
    crew_not_found: `Choose the crew or agent that {node} hands the work to.`,
    'crew_not_found:library': `In {node}, "{name}" was not found in your library or the built-ins; the server will check it when you publish.`,
    'crew_not_found:unchecked': `In {node}, "{name}" could not be checked against your library; the server will check it when you publish.`,
    'invalid_type:brief': `In {node}, the brief must be text. Clear it and write it again.`,
    'too_long:brief': `The brief of {node} is too long. Use at most {max} characters.`,
    agent_not_dispatchable: `In {node}, "{name}" runs as a background agent, not a worker, so a workflow cannot dispatch it. Choose a worker such as belai:builder or belai:reviewer.`,
    invalid_model: `In {node}, "{value}" is not a model. Write provider/model, such as builtin/pix-smart, or choose one from the list.`,
    'invalid_model:type': `In {node}, the model is not set up correctly. Choose a model from the list or clear it.`,
    'invalid_model:member': `In {node}, the model of "{name}" is not a model. Write provider/model, such as builtin/pix-smart, or choose one from the list.`,
    unknown_member: `In {node}, "{name}" is not a member of {crew}. Choose one of: {options}.`,
    'unknown_member:name': `In {node}, "{name}" is not an agent name. Choose a member of the crew.`,
    'invalid_type:member_models': `In {node}, the member models are not set up correctly. Clear them and set them again.`,
    'invalid_type:member_models_agent': `In {node}, member models apply to a crew. Choose the model of the agent instead.`,
    runs_on_invalid: `In {node}, where the step runs is not valid. Choose any host, any Keleustes Sandbox, any of your machines (belai rc), one host or a host label.`,

    // a person
    approver_missing: `Name who can approve in {node}. Add a team, a member, a role or the repository admins.`,
    'approver_missing:name': `In {node}, a team, member or role approver needs a name. Fill it in or remove it.`,

    // email, on an approval or a notify step
    'invalid_type:emails': `In {node}, list at most {max} email addresses.`,
    invalid_email: `In {node}, email address {index} is not a valid address.`,

    // limits and scope
    budget_exceeds_parent: `The token budget of {node} is larger than the whole run budget. Lower it or raise the run budget.`,
    'budget_exceeds_parent:month': `The run budget is larger than the month budget. Lower the run budget or raise the month budget.`,
    github_calls_exceed_run_cap: `The steps can make {sum} GitHub calls in one run, more than the cap of {limit}. Lower the call limit of a step or raise the cap.`,
    'out_of_range:run_budget': `The run budget is a positive number of tokens.`,
    'out_of_range:concurrency': `Concurrency is the number of runs at once, from 1 to 50.`,
    invalid_repo: `"{repo}" is not a repository name. Write owner/name, owner/* for every repository of an owner, or * for all of them.`,

    // a note, not a problem
    below_threshold_default_approvers: `Below {threshold} confidence the run waits for {approvers}. Add an approval step on this path to name someone else.`,
} as const

export type MessageKey = keyof typeof MESSAGES

/** The words the API's codes carry, from the key. */
export const codeOf = (key: string): string => key.split(`:`)[0]

/** Who an approval goes to when a decision below its threshold names nobody. Owners and admins may decide any approval (vdb-site docs/factory.md 10.2). */
export const DEFAULT_APPROVERS = `your organisation's owners and admins`

/** A config key as the builder labels it, so a message says "what happens below the confidence threshold" and not belowThreshold. */
export const FIELD_LABELS: Record<string, string> = {
    kind: `kind`, source: `where it reads from`, scanners: `scanners`, failOn: `what fails the scan`, sbomFormat: `SBOM format`,
    profile: `profile`, releaseJail: `release jail`, onFail: `what happens when the gate fails`, checkSource: `where check results come from`,
    onQuotaLow: `what happens when GitHub quota is low`, liveIfOlderThanMs: `how old a mirror read may be`, maxGithubCalls: `the GitHub call limit`,
    runsOn: `where it runs`, overlap: `what happens when a run is already going`, event: `event`, ref: `ref`, label: `label`, severity: `severity`,
    belowThreshold: `what happens below the confidence threshold`, onAbstain: `what happens on abstain or error`, rationaleRetention: `how long the rationale is kept`,
    mode: `mode`, testsPostEnd: `when tests run after the goal`, testsOnFail: `what happens when tests fail`, showInternalWork: `how much internal work is shown`,
    agentCostUsd: `the agent cost limit per card (USD)`, agentFinalizeAt: `when the agent wraps up (share of a limit)`,
    agentMaxAttempts: `the agent's failed attempts per card`, agentMaxContinuations: `how often a card may resume after its budget ran out`,
    agentMaxPasses: `the agent's passes per card`, agentMaxWallMinutes: `the agent's minutes per card`, agentMaxIterations: `the agent's tool rounds per pass`,
    model: `the model`, memberModels: `member models`, maxAttempts: `the number of attempts`, replicas: `the number of replicas`, runOnFallback: `what happens when the chosen host is offline`,
    emails: `email addresses`, notifyVia: `notification channels`, message: `the message`, connections: `the channels it posts to`, push: `browser push`, onTimeout: `what happens when nobody answers in time`, slaHours: `the time to answer`,
    prState: `pull request state`, reviewers: `reviewers`, attach: `attachments`, when: `when to publish`, visibility: `visibility`,
    debounceSeconds: `the debounce window`, maxRunsPerHour: `the hourly run limit`, actions: `actions`, authorType: `author type`, draft: `draft pull requests`,
    origin: `where the change comes from`, subject: `what it is about`, base: `base branch`, ifNoBranch: `what happens when the crew pushed no branch`, conclusion: `conclusion`, baseBranch: `base branch`, headBranch: `head branch`, paths: `changed paths`, pathsIgnore: `ignored paths`,
    environment: `environment`, packageType: `package type`, priority: `priority`, events: `events`, newTo: `what it is new to`,
    fromFactory: `labels the factory adds`, cliJob: `the CLI job`, job: `the CLI job`, notEvaluable: `what happens when the CLI cannot evaluate`,
    minSeverity: `the lowest severity to report`, group: `how findings are grouped`, maxIssues: `the issue limit`, skipKinds: `the kinds to leave out`, from: `where the findings come from`, name: `name`, title: `title`,
    decision: `the firewall's decision`, ecosystems: `ecosystems`, kinds: `capability kinds`, sandboxes: `sandboxes`, categories: `log categories`, providers: `providers`, tables: `tables`, triggers: `Guardian triggers`, ticketRepo: `the repository for review tickets`,
}

export const fieldLabel = (key: string): string => FIELD_LABELS[key] ?? key

export type MessageParams = Record<string, string | number>

/** A message with its {names} filled in. A name with no value is left as written, so a gap shows in a test. */
export const say = (key: MessageKey, params: MessageParams = {}): string =>
    MESSAGES[key].replace(/\{(\w+)\}/g, (whole, name: string) => (name in params ? String(params[name]) : whole))

/** A step as a message names it: its title in quotes, or its id when the title is empty. */
export const stepName = (n: { id: string; title: string }): string => `"${n.title.trim() || n.id}"`
