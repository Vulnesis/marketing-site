// /features/keleustes: Keleustes, the open source desktop Software Factory. The page
// (src/pages/features/keleustes.vue), its fleet figure (src/components/keleustes/) and the
// crawler copy in src/ssr/pages.ts all read this module. Every claim is read from the
// Keleustes README and docs/ (github.com/Vulnesis/keleustes): the agents and how far each is
// supported, routing, A2A, memory, local models, forges, hooks, the library, Tune, install
// methods and the join protocol. Docs: .repo/keleustes-marketing.md.
//
// Names: "Keleustes" alone is the desktop app; the hosted machine is always "Keleustes
// Sandbox". The page says the difference once, in its own band.

import { KELEUSTES_PATH, SF_START, type SfShotSpec } from './software-factory'
import { PIX_SANDBOX_FROM_PRICE } from './pix-sandbox-sizes'

export { KELEUSTES_PATH }

export const KELEUSTES_REPO = `https://github.com/Vulnesis/keleustes`
export const KELEUSTES_RELEASES = `${KELEUSTES_REPO}/releases/latest`
export const KELEUSTES_INSTALL_SH = `curl -fsSL https://raw.githubusercontent.com/Vulnesis/keleustes/main/install.sh | sh`

/** The install command split for a narrow box, with shell continuations. It pastes as one command. */
export const KELEUSTES_INSTALL_LINES = [
    `curl -fsSL \\`,
    `    https://raw.githubusercontent.com/Vulnesis/keleustes/main/install.sh \\`,
    `    | sh`,
]

/**
 * The coding agent CLIs a host looks for, by what Keleustes does with them. From Belai's registry
 * (`tools/gen-harnesses/launch.json`, terminal profiles): `verified` is confidence H, `checked` is
 * M, `detected` is L, which Belai lists and never starts. Counts in the copy come from these lists.
 */
export const KL_AGENT_GROUPS = {
    verified: [`Antigravity CLI`, `Claude Code`, `Codex`, `GitHub Copilot CLI`, `Goose`, `opencode`, `Pi`],
    checked: [`Aider`, `Augment`, `Cline`, `CodeBuddy`, `Continue`, `Crush`, `Cursor`, `Factory Droid`, `Gemini CLI`, `Hermes Agent`, `Kilo Code`, `Kimi Code CLI`, `Kiro`, `Letta Code`, `OpenHands`, `Qoder`, `Qwen Code`, `Rovo Dev`],
    detected: [`AdaL`, `Amazon Q Developer`, `Amp`, `Autohand Code`, `Codebuff`, `Command Code`, `Deep Agents`, `Dexto`, `ForgeCode`, `g3`, `gptme`, `IBM Bob`, `iFlow CLI`, `Junie`, `Kode`, `Mistral Vibe`, `Nanocoder`, `Neovate`, `Octofriend`, `OpenClaw`, `Snowflake Cortex Code`, `Tabnine CLI`, `VT Code`],
}

export const KL_AGENTS_START = KL_AGENT_GROUPS.verified.length + KL_AGENT_GROUPS.checked.length
export const KL_AGENTS_KNOWN = KL_AGENTS_START + KL_AGENT_GROUPS.detected.length

export interface KlAgentTier {
    title: string
    body: string
    agents: string[]
}

export const KL_AGENT_TIERS: KlAgentTier[] = [
    { title: `Start, verified`, body: `Launch profiles checked against a real install.`, agents: KL_AGENT_GROUPS.verified },
    { title: `Start, checked on your host`, body: `The host confirms that your installed version has the flags the profile needs, then offers it.`, agents: KL_AGENT_GROUPS.checked },
    { title: `Detected`, body: `Listed on the host that has them. They start once their launch profile is verified.`, agents: KL_AGENT_GROUPS.detected },
]

/** The window title. SeoPageLayout appends " | Vulnesis". */
export const KL_TITLE = `Keleustes: run your coding agents from one desktop app`

export const KL_DESCRIPTION = `Start ${KL_AGENTS_START} coding agents, from Claude Code to Codex, on every machine you own. Route work, share memory and serve your own models. Free and open source.`

export const KL_KEYWORDS = `Keleustes, manage coding agents, Claude Code, Codex, Gemini CLI, GitHub Copilot CLI, opencode, Goose, multi-agent, A2A, agent memory, self-hosted LLM, llama.cpp, vLLM, Ollama, agent router, git hooks, GitLab, Gitea, Forgejo, desktop software factory, Belai, Apache-2.0, Vulnesis`

export const KL_HERO = {
    eyebrow: `Keleustes, open source under Apache-2.0`,
    lead: `Your coding agents and hosts, on `,
    em: `one desktop`,
    lede: `Keleustes looks for ${KL_AGENTS_KNOWN} coding agent CLIs on your machines and starts ${KL_AGENTS_START} of them today. Run them side by side, let them message each other, point Belai's agents at models on your own GPUs, and turn issues into pull requests. There is no account, and the data stays on your disk.`,
    name: `A keleustes called the stroke for every rower on a trireme. This one calls it for your agents.`,
}

export interface KlSection {
    id: string
    eyebrow: string
    h2: string
    lede: string
}

export const KL_SECTIONS: Record<string, KlSection> = {
    agents: {
        id: `agents`,
        eyebrow: `Agents`,
        h2: `Keep the agents you already use`,
        lede: `Keleustes drives each agent's own terminal interface. It types your prompts, mirrors the transcript and passes you its questions. The agent keeps its own login, settings and rules.`,
    },
    between: {
        id: `between`,
        eyebrow: `Between agents`,
        h2: `Different agents, working as one fleet`,
        lede: `A Codex session on the build server and a Claude Code session on your laptop can share a queue and a conversation.`,
    },
    models: {
        id: `models`,
        eyebrow: `Self-hosted models`,
        h2: `Serve models from your own GPUs`,
        lede: `A small broker runs the model server on the machine with the GPU. Keleustes starts it, watches it and offers the model to every Belai host, even one that cannot reach the GPU machine directly.`,
    },
    forges: {
        id: `forges`,
        eyebrow: `Forges`,
        h2: `Works where your code lives`,
        lede: `Repositories, issues, pull requests, CI and conflicts from every forge in one place. Keleustes uses the forge's own CLI, so it never holds a token, and only a person merges.`,
    },
    hooks: {
        id: `hooks`,
        eyebrow: `Hooks`,
        h2: `Catch it before the push`,
        lede: `Keleustes reads what each repository is built with and recommends the git hooks it lacks.`,
    },
    library: {
        id: `library`,
        eyebrow: `Library`,
        h2: `Everything your agents use, as files in git`,
        lede: `Edit in any editor or in the app. Each change is checked first, and the last working version stays in use until the new one passes.`,
    },
    tune: {
        id: `tune`,
        eyebrow: `Tune`,
        h2: `Ask Keleustes to improve itself`,
        lede: `Say what should work differently. Tune reads the current setup, writes the change and shows it to you. Nothing happens until you press Apply.`,
    },
    join: {
        id: `join`,
        eyebrow: `Hosts`,
        h2: `Add a machine with one token`,
        lede: `The first time you open Keleustes it installs Belai if it is missing and joins your own machine. For any other, create a single-use token, connect, and choose the folders it may work in.`,
    },
    window: {
        id: `window`,
        eyebrow: `In the window`,
        h2: `One window for the whole factory`,
        lede: `A native app, not a browser tab, in light and dark.`,
    },
    connect: {
        id: `connect`,
        eyebrow: `How a host connects`,
        h2: `A host proves who it is once, then every frame is mutual TLS`,
        lede: `Keleustes runs its own certificate authority. Nothing goes through a Vulnesis server.`,
    },
    install: {
        id: `install`,
        eyebrow: `Install`,
        h2: `Linux, macOS and Windows, or headless on a server`,
        lede: `The installer checks each download's SHA-256 and, with cosign on your path, its signed SLSA provenance.`,
    },
    data: {
        id: `data`,
        eyebrow: `Your data`,
        h2: `Everything stays in one directory you own`,
        lede: ``,
    },
    names: {
        id: `names`,
        eyebrow: `Two products, one name`,
        h2: `Keleustes and the Keleustes Sandbox are different things`,
        lede: ``,
    },
    faq: {
        id: `faq`,
        eyebrow: `Questions`,
        h2: `Questions before you install`,
        lede: ``,
    },
}

/** The terminal in "Join a host": comment lines start with `#`. */
export const KL_JOIN_TERMINAL: string[] = [
    `# on your desktop`,
    `$ keleustes token new --label build-box`,
    `# on the host`,
    `$ belai connect kls1.…`,
    `$ belai rc --dir ~/src/project`,
    `# back on your desktop`,
    `$ keleustes sessions dispatch --node build-box \\`,
    `    --harness codex --cwd ~/src/project \\`,
    `    --prompt "fix the flaky test"`,
]

export interface KlPart {
    title: string
    body: string
}

/** What managing a session means, under the agent lists. */
export const KL_AGENT_MANAGE: KlPart[] = [
    { title: `Answer from one queue`, body: `Questions and permission requests wait together in Checkpoints. Reply there, or from Slack, Discord, Teams or Google Chat.` },
    { title: `Pick up what you started`, body: `Sessions you began in a terminal are listed too. Continue one, or follow it live, read-only.` },
    { title: `Keep keys where they are`, body: `An agent uses its own login unless you hand it a key from the vault.` },
]

export const KL_AGENT_NOTE = `Third-party agents run on Linux and macOS hosts. Belai's own agents run beside them.`

export const KL_BETWEEN: KlPart[] = [
    { title: `Routing`, body: `One queue picks the agent, model and host by plan limits, credit, budgets, free slots and hardware. Work that nothing can take waits, and says why.` },
    { title: `A2A messages`, body: `Agents message each other across hosts and vendors. Announce to every live session and see who acknowledged. A blackout switch cuts it all off.` },
    { title: `Shared memory`, body: `Belai's agents keep notes per repository or profile, synced between hosts. Read, edit or clear them, and see where each came from.` },
    { title: `Switch agent or host`, body: `Continue a stopped Claude Code, Codex, Pi, Goose or opencode session in another agent, with its history or a summary. Or teleport it to another host.` },
]

export const KL_MODEL_STEPS: { step: string; body: string }[] = [
    { step: `Find`, body: `Search Hugging Face by task and see whether each model fits the machine's GPU and memory.` },
    { step: `Launch`, body: `Pick a variant and a server. If a new launch profile does not start, the last one that worked is started again.` },
    { step: `Offer`, body: `Turn on dispatch, and Belai hosts can use the model directly or relayed through Keleustes.` },
    { step: `Route`, body: `Choose the models for each kind of work. Yours can run on this machine, across your network or on a server you host.` },
]

export const KL_MODEL_RUNTIMES = [`llama.cpp`, `vLLM`, `Ollama`, `LM Studio`, `LiteLLM`, `Any OpenAI-compatible server`]

export const KL_FORGES = [`GitHub`, `GitHub Enterprise`, `GitLab`, `Gitea`, `Forgejo`, `Codeberg`]

export const KL_FORGE_POINTS: string[] = [
    `A labelled issue can become one fix, or several candidate pull requests to choose from.`,
    `A comment on the pull request starts the follow-up.`,
    `Polling works with no open port. Signed webhooks make it quicker.`,
]

export const KL_HOOK_POINTS: string[] = [
    `Checks for dependencies, secrets, infrastructure code, static analysis, tests and signed commits.`,
    `Install a hook in your clone, or propose it to the team in a pull request. Read the script first.`,
    `A hook run is an event, so a failed pre-push check can start a workflow.`,
    `Agent hooks and MCP servers install on your hosts from the library.`,
]

export const KL_LIBRARY: KlPart[] = [
    { title: `Your own`, body: `Agents, crews, skills, prompts, commands, hooks, MCP servers, workflows and model tiers, in one folder with its history.` },
    { title: `From everyone else`, body: `Search public catalogues of skills, agents and MCP servers. Each item is converted and scanned for risk before you import it.` },
    { title: `Into other agents`, body: `Install a skill into any agent with a skills folder, and an agent into Claude Code or opencode.` },
]

/** One exchange with Tune: what a person asks, what it proposes, what happens on Apply. */
export const KL_TUNE_EXAMPLE: { who: string; text: string }[] = [
    { who: `You`, text: `Stop the nightly workflow from spending more than $5 a day.` },
    { who: `Tune`, text: `Adds a budget for that workflow: $5 a day, alert at 80%, pause the run at the limit.` },
    { who: `You`, text: `Apply` },
    { who: `Ledger`, text: `Budget saved, with the old and new values.` },
]

export const KL_TUNE: KlPart[] = [
    { title: `Change how it works`, body: `Settings, budgets, workflows, agents, crews, skills, hooks, MCP servers and model launch profiles, with no restart of the app.` },
    { title: `Upgrade your hosts`, body: `Install or upgrade the Vulnesis CLI, adjust Belai, and set up the Package Firewall and AI Firewall. The host previews each change first.` },
    { title: `Go back`, body: `Put back the previous version of a file, a hook, an MCP server or a Belai setting by asking.` },
    { title: `Improve it for everyone`, body: `Offer a rule, agent or workflow you made to the Keleustes project. You see every file before it goes public.` },
]

export const KL_TUNE_LIMITS = `Tune picks from a fixed list of actions. It cannot read your keys, lift the kill switch, write scripts or change the app's code. It runs on a local model or one whose key is in your vault, and tests that model before it starts.`

export interface KlScreenGroup {
    title: string
    body: string
    screens: string[]
}

/** The screens, grouped by what a person does with them. Names are the window's own. */
export const KL_SCREEN_GROUPS: KlScreenGroup[] = [
    { title: `Run the work`, body: `Watch every session and transcript, answer an agent, send a prompt or stop it.`, screens: [`Cockpit`, `Events`, `Sessions`, `Board`, `Checkpoints`, `Routing`] },
    { title: `Build the line`, body: `Workflows with a dry run, templates, schedules and approvals, and the agents and crews that run them.`, screens: [`Workflows`, `Templates`, `Runs`, `Workforce`, `Library`] },
    { title: `Ship it`, body: `Repositories, pull requests, issues and merge conflicts. Delivery reports what came out.`, screens: [`Repositories`, `Conflicts`, `Delivery`] },
    { title: `Keep control`, body: `Hosts, models, spending, keys and what each machine still needs, with a hash-chained audit ledger and a kill switch.`, screens: [`Fleet`, `Local models`, `Readiness`, `Budgets`, `Vault`, `Trust`, `Audit`, `Memory`, `Tune`, `Settings`] },
]

/** How a host joins, in order. */
export const KL_JOIN_FLOW: { step: string; body: string }[] = [
    { step: `Token`, body: `A kls1. token holds the addresses to dial, the server key pin and a single-use 256-bit secret.` },
    { step: `Pinned join`, body: `The host dials over TLS pinned to that key, so a look-alike server cannot take the join.` },
    { step: `Certificate`, body: `The host sends a certificate signing request and the local CA issues its client certificate.` },
    { step: `Link`, body: `One mutual TLS 1.3 control stream per host carries presence, dispatches, jobs and factory control.` },
    { step: `Replay`, body: `Frames are sequenced and acknowledged, and replay from an outbox after a reconnect. Vault key values are never written to it.` },
]

export const KL_INSTALL: { method: string; command: string }[] = [
    { method: `Shell installer`, command: KELEUSTES_INSTALL_SH },
    { method: `Homebrew`, command: `brew install vulnesis/tap/keleustes` },
    { method: `Scoop`, command: `scoop install keleustes` },
    { method: `Nix`, command: `nix profile install github:Vulnesis/keleustes` },
    { method: `NixOS`, command: `services.keleustes.enable = true;` },
]

export const KL_PLATFORMS = `Builds for linux amd64 and arm64, darwin amd64 and arm64, and windows amd64 are on GitHub Releases.`

export const KL_DATA: string[] = [
    `keleustes.db in SQLite, or Postgres with --database-url.`,
    `The vault master key sits in the OS keyring.`,
    `Teleport bundles and evidence under artifacts/.`,
    `Close the window and it keeps serving from the tray, or run keleustes --headless.`,
]

export const KL_NOT_YET = `Not built yet: auto-update of the app itself. Upgrade it the way you installed it.`

export const KL_NAMES: { title: string; body: string; link?: { text: string; to: string } }[] = [
    { title: `Keleustes`, body: `The free desktop app. It is the factory, and it drives the agents on hosts you run.` },
    { title: `Keleustes Sandbox`, body: `A Belai host Vulnesis runs for you around the clock, with egress control, from ${PIX_SANDBOX_FROM_PRICE}. It works with the Resolve Platform.`, link: { text: `See the sandbox`, to: `/features/keleustes-sandbox` } },
]

export const KL_FAQ: { q: string; a: string }[] = [
    { q: `Is Keleustes free?`, a: `Yes. Keleustes is open source under Apache-2.0. Its agents run on machines you own, with your own logins, model keys or local models.` },
    { q: `Which coding agents can it run?`, a: `${KL_AGENTS_START} agent CLIs today, including Claude Code, Codex, GitHub Copilot CLI, Gemini CLI, Cursor, opencode, Goose and Aider, as well as Belai's own agents. It detects ${KL_AGENT_GROUPS.detected.length} more, which start once their launch profiles are verified. Desktop apps such as Windsurf and Zed are detected, not driven.` },
    { q: `Can I keep it all on infrastructure I own?`, a: `Yes. Keleustes, its hosts and its data are on your machines. Point Belai's agents at models you host, whether on one desktop, across your network or behind a public address you control, and choose which take each kind of work. Other agents use the model you set up in them.` },
    { q: `Does it update itself?`, a: `Tune changes how Keleustes works while it runs, and can upgrade the Vulnesis CLI on your hosts. New versions of the app come from Homebrew, Scoop, Nix or the installer.` },
    { q: `Do I need a Vulnesis account?`, a: `No. Keleustes has no sign-in and no web console. It keeps its data on your machine and serves your hosts directly.` },
    { q: `Which hosts can join?`, a: `Any machine that runs Belai: a build server, a workstation or a CI runner. A host belongs to one Keleustes server at a time.` },
    { q: `Can it run without a window?`, a: `Yes. keleustes --headless serves nodes with no window, and on NixOS services.keleustes.enable runs it as a service.` },
    { q: `How does it relate to the Resolve Platform?`, a: `Both run the Software Factory on your hosts. The Resolve Platform adds a signed-in team, the scanners, Guardian and Strix Call; Keleustes keeps the factory on your desktop.` },
]

export const KL_CTA = {
    h2: `Install it and start the agent you already have`,
    em: `the agent you already have`,
    body: `Keleustes joins your own machine first. Pick an agent it finds there, give it a folder and a prompt, then add the next host.`,
    install: { text: `Install Keleustes`, to: `${KELEUSTES_PATH}#install` },
}

/** The order to start in, as everywhere Software Factory is sold. */
export const KL_START = SF_START

/** Real captures of Keleustes with three Belai hosts and real sessions (`.repo/keleustes-marketing.md`). */
export const KELEUSTES_SHOTS: SfShotSpec[] = [
    { stem: `keleustes-ask`, route: `keleustes://sessions`, section: `sandbox`, mustShow: `A session waiting on a permission ask, with Allow once, Allow always and Deny`, alt: `The Keleustes Sessions screen. Three sessions run on the hosts build-box, ci-runner-3 and workstation. The open one, on build-box, is fixing a failing test in /srv/ratelimit and waits for a person: permission to edit bucket.go, with Allow once, Allow always and Deny.`, width: 2400, height: 1560, themes: [`light`, `dark`] },
    { stem: `keleustes-sessions`, route: `keleustes://sessions`, section: `hero`, mustShow: `A finished session with the fix, the passing test run and the agent's summary`, alt: `The Keleustes Sessions screen with three sessions on three hosts. The open session on build-box ran in /srv/ratelimit; its transcript shows the edit to bucket.go, go test passing, and the agent's summary of the fix.`, width: 2400, height: 1560, themes: [`light`, `dark`] },
    { stem: `keleustes-checkpoints`, route: `keleustes://checkpoints`, section: `window`, mustShow: `Several questions from sessions in one queue with one open`, alt: `The Keleustes Checkpoints screen: three questions from sessions wait in one list, with the plan the ci-runner-3 session wrote open below and an Answer button.`, width: 2400, height: 1560, themes: [`light`, `dark`] },
    { stem: `keleustes-templates`, route: `keleustes://templates`, section: `window`, mustShow: `Template cards by category with one open in the preview`, alt: `The Keleustes Templates screen: workflow templates by category, with Feature from a card open in a preview that lists its four steps.`, width: 2400, height: 1560, themes: [`light`, `dark`] },
    { stem: `keleustes-fleet`, route: `keleustes://fleet`, section: `window`, mustShow: `Three joined hosts, all online`, alt: `The Keleustes Fleet screen: three hosts, build-box, workstation and ci-runner-3, all online, with the time each was last seen.`, width: 2400, height: 1560, themes: [`light`, `dark`] },
]

export interface FleetHost {
    name: string
    line: string
    online: boolean
}

/** The fleet figure: Keleustes on a desktop and the hosts joined to it. Sample names. */
export const KELEUSTES_FLEET = {
    desk: { eyebrow: `Your desktop`, name: `Keleustes`, line: `Serves nodes on :7443 and issues each host a certificate from its own CA.` },
    link: `mTLS 1.3`,
    replay: `replaying`,
    hosts: [
        { name: `build-box`, line: `belai rc --dir ~/src/api`, online: true },
        { name: `workstation`, line: `belai rc --dir ~/src/web`, online: true },
        { name: `ci-runner-3`, line: `Offline for a moment. Its frames wait in the outbox and replay on reconnect.`, online: false },
    ] as FleetHost[],
    label: `Keleustes on a desktop holds a mutual TLS link to three Belai hosts. Two are online and running belai rc; the third is reconnecting, and its frames replay from the outbox when it returns.`,
}

export const KL_ORIGIN = `https://www.vulnes.is`
export const KL_PUBLISHED = `2026-11-24`
export const KL_MODIFIED = `2026-12-07`

export const KL_BREADCRUMB: { name: string; to: string }[] = [
    { name: `Home`, to: `/` },
    { name: `Software Factory`, to: `/features/software-factory` },
    { name: `Keleustes`, to: KELEUSTES_PATH },
]

/** The schema.org blocks: SoftwareApplication, WebPage, BreadcrumbList and FAQPage. */
export const keleustesLd = (): Record<string, unknown>[] => {
    const url = `${KL_ORIGIN}${KELEUSTES_PATH}`
    const context = `https://schema.org`
    const org = { '@type': `Organization`, name: `Vulnesis`, url: KL_ORIGIN }

    return [
        {
            '@context': context,
            '@type': `WebPage`,
            '@id': `${url}#webpage`,
            url,
            name: KL_TITLE,
            description: KL_DESCRIPTION,
            isPartOf: { '@type': `WebSite`, name: `Vulnesis`, url: KL_ORIGIN },
            about: { '@id': `${url}#software` },
            breadcrumb: { '@id': `${url}#breadcrumb` },
            datePublished: KL_PUBLISHED,
            dateModified: KL_MODIFIED,
        },
        {
            '@context': context,
            '@type': `SoftwareApplication`,
            '@id': `${url}#software`,
            name: `Keleustes`,
            description: KL_DESCRIPTION,
            url,
            applicationCategory: `DeveloperApplication`,
            operatingSystem: `Linux, macOS, Windows`,
            license: `https://www.apache.org/licenses/LICENSE-2.0`,
            codeRepository: KELEUSTES_REPO,
            downloadUrl: KELEUSTES_RELEASES,
            offers: { '@type': `Offer`, price: `0`, priceCurrency: `USD` },
            featureList: [
                `Starts ${KL_AGENTS_START} coding agent CLIs: ${[...KL_AGENT_GROUPS.verified, ...KL_AGENT_GROUPS.checked].join(`, `)}`,
                ...[...KL_BETWEEN, ...KL_LIBRARY, ...KL_TUNE].map(p => `${p.title}: ${p.body}`),
                `Self-hosted models: ${KL_MODEL_RUNTIMES.join(`, `)}`,
                `Forges: ${KL_FORGES.join(`, `)}`,
            ],
            publisher: org,
        },
        {
            '@context': context,
            '@type': `BreadcrumbList`,
            '@id': `${url}#breadcrumb`,
            itemListElement: KL_BREADCRUMB.map((b, i) => ({ '@type': `ListItem`, position: i + 1, name: b.name, item: `${KL_ORIGIN}${b.to}` })),
        },
        {
            '@context': context,
            '@type': `FAQPage`,
            '@id': `${url}#faq`,
            mainEntity: KL_FAQ.map(f => ({ '@type': `Question`, name: f.q, acceptedAnswer: { '@type': `Answer`, text: f.a } })),
        },
    ]
}
