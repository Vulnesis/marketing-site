// The Software Factory announcement article (/articles/announcing-software-factory): a launch
// showcase, not a second feature page. It leads with what our own factory delivered, shows the
// console in pictures, and lists what ships in a sentence each with a link into the feature tour,
// where the detail lives. The page (src/pages/articles/announcing-software-factory.vue) and the
// crawler copy in src/ssr/pages.ts both render from this module. Counts come from constants with
// their own tests (belai-builtins.ts, software-factory.ts, pix-sandbox-sizes.ts); the results are
// read from the delivery captures of Vulnesis's own factory over 30 days, and the by-hand side is
// called an estimate. The article makes no comparison with any other product.

import { BELAI_AGENT_COUNT_TEXT, BELAI_BUILTIN_COUNTS, BELAI_BUILTIN_CREWS } from './belai-builtins'
import { PIX_PA_PATH } from './pix-pocket'
import { sandboxCapacitySentence } from './pricing-faq'
import {
    AUTONOMY_LEVELS,
    CHECKPOINT_KIND_COUNT,
    CONFLICT_MAX_ATTEMPTS,
    SF_CTA,
    SF_PATH,
    TEMPLATE_COUNT_CLAIM,
} from './software-factory'

export const SF_ARTICLE_SLUG = `announcing-software-factory`
export const SF_ARTICLE_PATH = `/articles/${SF_ARTICLE_SLUG}`
export const SF_ARTICLE_DATE = `2026-10-26`
export const SF_ARTICLE_DATE_LABEL = `26 October 2026`

export const SF_ARTICLE_TITLE = `Software Factory: findings in, verified pull requests out`

export const SF_ARTICLE_DESC = `Announcing Software Factory: findings, issues and failing builds go through decisions, ${BELAI_AGENT_COUNT_TEXT} and quality gates, a person approves, and verified pull requests come out.`

export const SF_ARTICLE_KEYWORDS = `Software Factory, AI agents for pull requests, built-in agents, agent crews, Keleustes Sandbox, Strix Call, checkpoints, merge conflict resolver, agent memory, A2A, delivery estimates, human approval, Vulnesis, Belai`

export const SF_ARTICLE_TAGS = [`Software Factory`, `AI Agents`, `Keleustes Sandbox`, `Announcement`]

export const SF_ARTICLE_HERO = {
    eyebrow: `Launch · ${SF_ARTICLE_DATE_LABEL}`,
    h1: SF_ARTICLE_TITLE,
    lede: `We built a factory that turns findings, issues and failing builds into pull requests, and we ran it on ourselves first. In 30 days it reached 421 outcomes and fixed 216 vulnerabilities on 9 hours of people time. Today it is yours.`,
}

/** The results band: Vulnesis's own factory, the range the delivery capture shows. */
export const SF_ARTICLE_PROOF = {
    eyebrow: `We ran it on ourselves first`,
    h2: `The same 421 outcomes, with and without the factory`,
    lede: `These are our own figures for the last 30 days, read from the delivery panel below. The factory side is derived from our records. The by-hand side is an estimate from the rates in our settings, and yours will differ.`,
    sides: [
        { id: `factory`, label: `With the factory`, basis: `Derived`, rows: [{ k: `People time`, v: `9 h` }, { k: `Median trigger to result`, v: `46 m` }, { k: `All-in cost`, v: `$1,224` }] },
        { id: `hand`, label: `A team by hand`, basis: `Assumed`, rows: [{ k: `People time`, v: `1,001 h` }, { k: `Typical trigger to result`, v: `5 days` }, { k: `Cost`, v: `$111,941` }] },
    ],
    more: [
        { figure: `216`, label: `vulnerabilities fixed` },
        { figure: `139,074`, label: `decisions settled without a person` },
        { figure: `59 of 62`, label: `commits signed off by a person` },
        { figure: `81`, label: `reviews posted` },
    ],
    // The phone captures, not the desktop sf-delivery capture: they are the snapshot these figures were read from.
    stems: [`strix-phone-delivery`, `strix-phone-savings`],
    caption: `The delivery panel of our cockpit on a phone: the factory side marked Derived, the by-hand side marked Assumed.`,
}

/** The console in pictures: one desktop capture per part of the factory, with one line each. */
export const SF_ARTICLE_GALLERY = {
    eyebrow: `The Resolve Platform`,
    h2: `What it looks like when it runs`,
    shots: [
        { stem: `sf-board`, title: `The board`, line: `Crews take cards from the board and hand them on.`, to: `${SF_PATH}#crews` },
        { stem: `sf-events-v2`, title: `The event stream`, line: `Every event, decision and handoff, live.`, to: `${SF_PATH}#transparency` },
        { stem: `sf-workflow-builder-v2`, title: `The workflow builder`, line: `Triggers, crews, decisions and gates, drawn as a line.`, to: `${SF_PATH}#workflows` },
        { stem: `sf-checkpoints`, title: `Checkpoints`, line: `Everything that waits on a person, in one queue.`, to: `${SF_PATH}#checkpoints` },
        { stem: `sf-conflicts`, title: `The conflict editor`, line: `The conflicts a person resolves by hand.`, to: `${SF_PATH}#conflicts` },
        { stem: `sf-trust`, title: `Trust and provenance`, line: `Scanners, SLSA levels and both firewalls on every repository.`, to: `${SF_PATH}#security` },
        { stem: `sf-budgets-v2`, title: `Budgets`, line: `Limits that nest, each with its action at the limit.`, to: `${SF_PATH}#budgets` },
        { stem: `sf-settings-v2`, title: `Settings and the kill switch`, line: `How far it may go on its own, and the switch that stops it.`, to: `${SF_PATH}#budgets` },
    ],
}

export interface SfArticleItem {
    title: string
    body: string
    to?: string
}

export interface SfArticleSection {
    id: string
    h2: string
    paragraphs: string[]
    items?: SfArticleItem[]
    links?: { text: string; to: string }[]

    /** A highlighted line after the paragraphs, for news added to the section after the launch. */
    note?: string
}

const crewList = BELAI_BUILTIN_CREWS.join(`, `)
const autonomy = AUTONOMY_LEVELS.map(l => l.label.toLowerCase()).join(`, `)

export const SF_ARTICLE_SECTIONS: SfArticleSection[] = [
    {
        id: `what`,
        h2: `One line, from finding to pull request`,
        paragraphs: [
            `A scanner finding, an issue label, a webhook, a schedule or a board change starts a run. Agents work it on a Keleustes Sandbox or a machine you host, plain-rule gates check it, a person approves what matters, and a draft pull request comes out with its run trace and evidence. The factory never merges. A person does.`,
        ],
        links: [{ text: `The full feature tour`, to: SF_PATH }],
    },
    {
        id: `ships`,
        h2: `What ships today`,
        paragraphs: [`Each of these has its own section in the feature tour. Here they are in a sentence each.`],
        items: [
            { title: `${BELAI_AGENT_COUNT_TEXT} in ${BELAI_BUILTIN_COUNTS.crews} crews`, body: `Built-in agents with one job each, grouped into ${crewList}, and an agent builder for your own.`, to: `${SF_PATH}#crews` },
            { title: `${TEMPLATE_COUNT_CLAIM} workflow templates`, body: `Patching, fixes, features, dependency upkeep, malware and secret response, provenance, triage and delivery sweeps.`, to: `${SF_PATH}#workflows` },
            { title: `System One decisions`, body: `Routine calls scored with a confidence threshold you set, and never in place of a gate.`, to: `${SF_PATH}#decisions` },
            { title: `Checkpoints`, body: `There are ${CHECKPOINT_KIND_COUNT} kinds of item that wait on a person, and all of them are in one queue, oldest first.`, to: `${SF_PATH}#checkpoints` },
            { title: `The merge conflict resolver`, body: `One card, a fresh checkout, and it tries up to ${CONFLICT_MAX_ATTEMPTS} sets of choices before a person is asked.`, to: `${SF_PATH}#conflicts` },
            { title: `Limits you set`, body: `Maximum autonomy in four levels (${autonomy}), nested token budgets and one kill switch.`, to: `${SF_PATH}#budgets` },
            { title: `Delivery`, body: `Every figure marked measured, derived or assumed, and "Not recorded yet" where nothing is recorded.`, to: `${SF_PATH}#delivery` },
            { title: `Agents that talk, and remember`, body: `A2A messages between sessions, repository memory you can edit, and a blackout for when you want them quiet.`, to: `${SF_PATH}#memory` },
        ],
    },
    {
        id: `pix`,
        h2: `Run it by phone`,
        paragraphs: [
            `The Strix chat drawer is retired. Rubber Duck, Kremvax and Dark Avenger live on as three built-in agents: belai:vuln-scout, belai:patcher and belai:verifier. Strix is now the voice of the factory. Phone it from the Resolve Platform or the installed app, ask what happened, and start or stop a session on a plain yes.`,
        ],
        note: `New: Strix Personal Assistant. A day of running the factory by phone, from the overnight report to the stops, with what each call produced.`,
        links: [
            { text: `Strix Personal Assistant: the factory from your phone`, to: PIX_PA_PATH },
            { text: `Call Strix in the tour`, to: `${SF_PATH}#call` },
            { text: `Announcing Strix, the July 2026 post`, to: `/articles/announcing-strix` },
        ],
    },
    {
        id: `capacity`,
        h2: `Where it runs and what it costs`,
        paragraphs: [
            `A Keleustes Sandbox is priced by size, and the size sets how many agents can work at once: ${sandboxCapacitySentence()}. System One decisions are included at no charge on every size. A team that needs the work to stay on its own infrastructure hosts Belai itself and connects it with belai rc.`,
        ],
        links: [
            { text: `Keleustes Sandbox`, to: `/features/keleustes-sandbox` },
            { text: `Pricing`, to: `/pricing` },
        ],
    },
]

export const SF_ARTICLE_CTA = {
    h2: SF_CTA.h2,
    body: SF_CTA.body,
}

export const SF_ARTICLE_SHOTS = [`strix-call-readback`]
