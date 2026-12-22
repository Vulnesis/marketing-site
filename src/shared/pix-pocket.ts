// Strix Personal Assistant: the Software Factory from a phone. The article
// (/articles/strix-personal-assistant), the Strix block on /features/software-factory#call, the
// Strix band on /features/ai, the home page's Strix Call block and the crawler copy in
// src/ssr/pages.ts all read this module, so a visitor and a crawler get the same words.
//
// Every claim maps to something that ships. A voice action names the Strix Call tool behind it
// (src/worker/call/tools.ts), and pix-pocket.test.ts fails if a named tool disappears or if a
// tool appears that throws a stop this copy says is press-only. The stops that are not voice
// are the console's own buttons: the cockpit pause, the A2A blackout, the factory kill switch
// (Settings) and Stop machine (Keleustes Sandboxes). Their words follow the confirms on those pages.
// Docs: .repo/pix-personal-assistant-marketing.md.

import { SF_PATH } from './software-factory'

export const PIX_PA_SLUG = `strix-personal-assistant`
export const PIX_PA_PATH = `/articles/${PIX_PA_SLUG}`
export const PIX_PA_DATE = `2026-10-27`
export const PIX_PA_DATE_LABEL = `27 October 2026`

export const PIX_PA_TITLE = `Strix Personal Assistant: run the Software Factory from your phone`

export const PIX_PA_DESC = `Call Strix to hear what your agents did, start and steer sessions, weigh spend against what the work costs by hand, and stop anything from a session to the machine.`

export const PIX_PA_KEYWORDS = `Strix Personal Assistant, Strix Call, Software Factory, voice assistant for AI agents, agent kill switch, A2A blackout, agent cost reporting, AI agent oversight, human in the loop, Keleustes Sandbox, Belai, Vulnesis`

export const PIX_PA_TAGS = [`Software Factory`, `Strix Call`, `AI Agents`, `Announcement`]

export const PIX_PA_HERO = {
    eyebrow: `Product Announcement · ${PIX_PA_DATE_LABEL}`,
    h1: PIX_PA_TITLE,
    lede: `Your agents keep working when you leave the desk. Strix keeps you in charge of them. Call from the Resolve Platform or the installed app and Strix tells you what ran, what it cost and what needs you. Ask it to start a session, steer one or stop one, and it reads the plan back first. When something looks wrong, the same phone carries every stop the factory has, down to destroying the sandbox container.`,
}

/** The social card for the article: public/images, rendered from the approved design at 1200 by 630. */
export const PIX_PA_OG_IMAGE = `/images/og-strix-personal-assistant.png`

/** The chips under the hero lede: the six things a call does. The last is the stops, drawn in the stop colour. */
export const PIX_HERO_VERBS: { label: string; stop?: boolean }[] = [
    { label: `Ask what happened` },
    { label: `Launch on a plain yes` },
    { label: `Steer and answer` },
    { label: `Hear the outcome` },
    { label: `Spend and savings` },
    { label: `Five stops`, stop: true },
]

/** The two callouts beside the hero phone, in the order the capture shows them. */
export const PIX_HERO_CALLOUTS = [`Strix reads it back`, `A plain yes starts it`]

/** A phone capture with its caption. The stem is in SF_SHOTS; the caption shows only once the capture loads. */
export interface PixPhone {
    stem: string
    lead: string
    caption: string
}

export const PIX_PHONES: Record<`readback` | `controls` | `needs` | `delivery` | `savings`, PixPhone> = {
    readback: { stem: `strix-call-readback`, lead: `Launch.`, caption: `Strix reads the session back before it starts it.` },
    controls: { stem: `strix-phone-controls`, lead: `Stop.`, caption: `Pause all automations and the A2A blackout sit at the top of the cockpit.` },
    needs: { stem: `strix-phone-needs-you`, lead: `Decide.`, caption: `Needs you lists what waits on a person, each row with its action.` },
    delivery: { stem: `strix-phone-delivery`, lead: `Outcomes.`, caption: `The same outcomes with the factory, each figure marked derived or measured.` },
    savings: { stem: `strix-phone-savings`, lead: `Savings.`, caption: `The by-hand estimate is marked assumed, and its rates live in your settings.` },
}

/** The four phones the Software Factory page and /features/ai show, in story order. */
export const PIX_PHONE_STRIP: PixPhone[] = [PIX_PHONES.readback, PIX_PHONES.controls, PIX_PHONES.delivery, PIX_PHONES.savings]

// ── the stops ────────────────────────────────────────────────────────────────────
//
// Five ways to stop, from one session to the whole machine. `ring` is the stop's reach on the
// diagram: 1 is a single session and 4 is the sandbox machine. The A2A blackout is not a ring:
// it cuts the relay between hosts, so it is drawn as the link between two machines.

export type PixStopId = `session` | `pause` | `a2a` | `kill` | `machine`
export type PixStopWhere = `voice` | `cockpit` | `settings` | `sandboxes`

export interface PixStop {
    id: PixStopId
    label: string
    where: PixStopWhere

    /** Where the control is, in words. */
    place: string
    stops: string
    keeps: string
    ring: 1 | 2 | 3 | 4 | null

    /** The Strix Call tools behind a voice stop. Empty for a press in the console. */
    tools: string[]
}

export const PIX_STOP_WHERE_LABEL: Record<PixStopWhere, string> = {
    voice: `By voice on a call`,
    cockpit: `One press in the cockpit`,
    settings: `One press in Settings`,
    sandboxes: `One press on Keleustes Sandboxes`,
}

export const PIX_STOPS: PixStop[] = [
    {
        id: `session`,
        label: `Stop a session`,
        where: `voice`,
        place: `Ask Strix. It reads back which session it will stop and acts on a plain yes.`,
        stops: `One agent session, wherever it runs.`,
        keeps: `Every other session, workflow and host.`,
        ring: 1,
        tools: [`propose_stop`, `stop_session`],
    },
    {
        id: `pause`,
        label: `Pause all automations`,
        where: `cockpit`,
        place: `The red button at the top of the cockpit, with a reason for the ledger.`,
        stops: `Every trigger is held and no new step starts.`,
        keeps: `Steps already running finish. Interactive Belai sessions are not touched.`,
        ring: 2,
        tools: [],
    },
    {
        id: `kill`,
        label: `Stop the factory`,
        where: `settings`,
        place: `The factory kill switch at the top of Settings, with a reason for the ledger.`,
        stops: `Running steps are cancelled, board leases released, forge tokens revoked and pending wakes cancelled.`,
        keeps: `Interactive Belai sessions keep working. Resume the factory is one press.`,
        ring: 3,
        tools: [],
    },
    {
        id: `machine`,
        label: `Stop machine`,
        where: `sandboxes`,
        place: `Stop machine on the Keleustes Sandboxes page.`,
        stops: `Belai stops and the sandbox container is destroyed, so nothing is left running. Running sessions end and uncommitted work in the clones is lost.`,
        keeps: `Your repositories and everything already pushed. Start machine brings up a fresh one and clones the repositories again.`,
        ring: 4,
        tools: [],
    },
    {
        id: `a2a`,
        label: `A2A blackout`,
        where: `cockpit`,
        place: `Beside the pause in the cockpit, and in Settings, with a reason for the ledger.`,
        stops: `Vulnesis stops relaying agent broadcasts, direct messages and replies between hosts.`,
        keeps: `Each host keeps coordinating its own sessions and logs every message. Memory notes are not part of the blackout: review or clear them on the memory page.`,
        ring: null,
        tools: [],
    },
]

// ── the stops diagram ────────────────────────────────────────────────────────────
//
// One sandbox machine drawn as four rings of reach around it, and a second host to its right
// joined by the A2A relay. The geometry lives here so a test can pin that every ring and label
// fits the view box and that labels are drawn at 16 units or more.

export interface PixRing {
    ring: 1 | 2 | 3 | 4
    r: number
    label: string
}

export const PIX_DIAGRAM = {
    width: 720,
    height: 400,
    cx: 210,
    cy: 200,
    hostX: 624,
    hostR: 52,
    labelSize: 16,
}

export const PIX_RINGS: PixRing[] = [
    { ring: 1, r: 52, label: `Session` },
    { ring: 2, r: 98, label: `Triggers` },
    { ring: 3, r: 144, label: `Running steps` },
    { ring: 4, r: 190, label: `Sandbox container` },
]

/** A ring's label baseline: the centre for the first ring, the middle of its band for the others. */
export const ringLabelY = (ring: PixRing): number => {
    const inner = PIX_RINGS.find(r => r.ring === ring.ring - 1)

    return inner ? Math.round(PIX_DIAGRAM.cy - (ring.r + inner.r) / 2 + PIX_DIAGRAM.labelSize / 3) : PIX_DIAGRAM.cy + Math.round(PIX_DIAGRAM.labelSize / 3)
}

/** Half the chord of a circle at a vertical distance from its centre, the room a label has on that line. */
export const halfChord = (r: number, dy: number): number => (Math.abs(dy) >= r ? 0 : Math.sqrt(r * r - dy * dy))

/** The rings a stop halts. Stop the factory also holds triggers; Stop machine ends everything on the machine. */
export const haltedRings = (id: PixStopId): number[] => {
    if (id === `session`) return [1]
    if (id === `pause`) return [2]
    if (id === `kill`) return [2, 3]
    if (id === `machine`) return [1, 2, 3, 4]

    return []
}

/** Whether the A2A relay to other hosts still runs after a stop. Only the blackout and Stop machine cut it. */
export const relayRuns = (id: PixStopId): boolean => id !== `a2a` && id !== `machine`

/** The stops from narrowest to widest reach, as the Software Factory page lists them by where each one lives. */
export const PIX_STOP_REACH_ORDER: PixStopId[] = [`session`, `pause`, `a2a`, `kill`, `machine`]

export const PIX_STOP_PLACE_TAG: Record<PixStopWhere, string> = {
    voice: `Voice`,
    cockpit: `Cockpit`,
    settings: `Settings`,
    sandboxes: `Keleustes Sandboxes`,
}

/** The Strix Call tools behind each thing the article says a call does. The test reads tools.ts for every one. */
export const PIX_VOICE_TOOLS: Record<`intel` | `launch` | `steer` | `outcomes` | `cost`, string[]> = {
    intel: [`factory_stats`, `needs_attention`, `oldest_checkpoints`, `host_workload`, `friction`, `repo_activity`],
    launch: [`find_repo`, `propose_session`, `start_session`],
    steer: [`send_followup`, `answer_agent_question`, `propose_stop`, `stop_session`, `turn_asks_on`],
    outcomes: [`session_facts`, `list_runs`, `run_facts`, `outcomes_trend`],
    cost: [`factory_spend`, `delivery_value`],
}

// ── the article ──────────────────────────────────────────────────────────────────

export interface PixPaItem {
    title: string
    body: string
}

export interface PixPaSection {
    id: string
    h2: string
    paragraphs: string[]
    items?: PixPaItem[]
    links?: { text: string; to: string }[]

    /** Phone captures drawn under the section, image only. */
    phones?: PixPhone[]

    /** Draws the five stops diagram under the section. */
    stops?: boolean
}

export const PIX_PA_SECTIONS: PixPaSection[] = [
    {
        id: `limits`,
        h2: `What Strix will not do`,
        paragraphs: [`Strix runs on the same rules as the rest of the factory, and a few of them are written in code rather than left to the model.`],
        items: [
            { title: `No action without a plain yes`, body: `Starting or stopping a session passes only when your very next answer is a plain yes. A tap on the read-back card is judged the same way.` },
            { title: `No standing permissions`, body: `Strix can allow one action once. It cannot allow an action for good, and plan reviews wait for the screen.` },
            { title: `No figures of its own`, body: `Every number it says comes from a tool reading your records. A total comes from the records, never from the model adding things up, and a figure not recorded yet is said as "not recorded yet", never as zero.` },
            { title: `No audio kept`, body: `Past calls keep the words, the actions and the tables, so you can search them, download them as Markdown or pick one up again. Audio is not recorded.` },
        ],
    },
]

export const PIX_PA_CTA = {
    h2: `Put the factory in your pocket`,
    body: `A demo runs one Software Factory template on a single repository. You call Strix, hear what it did and what it cost, and try the stops yourself before anything widens.`,
}

// ── blocks on other pages ────────────────────────────────────────────────────────

/** The Strix block under the call cards on /features/software-factory#call. */
export const PIX_SF_BLOCK = {
    h3: `In your pocket: outcomes, savings and the stops`,
    lede: `A call is half of it. The cockpit runs at phone width, so the delivery figures Strix reads to you are on screen, and so is every stop the factory has.`,
    stopsH3: `Five ways to stop`,
    stopsLede: `From one session by voice to the sandbox container, each stop says what it halts and what keeps working.`,
    placesLabel: `Where each stop lives`,
    link: { text: `Read the Strix Personal Assistant story`, to: PIX_PA_PATH },
}

/** The Strix band on /features/ai. */
export const PIX_AI_BAND = {
    eyebrow: `Strix Personal Assistant`,
    h2: `The Software Factory, on a phone call`,
    lede: `Call Strix from the Resolve Platform or the installed app. It tells you what your agents did and what it cost, starts and steers sessions after a read-back, and the same phone carries every stop down to the sandbox container.`,
    points: [
        { title: `Intel on the go`, body: `What is running, what finished, what waits on you and which host is offline, read from your records.` },
        { title: `Launch and steer`, body: `Start up to five sessions on one yes, pass a running agent a message, or answer its question by voice.` },
        { title: `Cost and savings`, body: `Spend against budget, and the same work priced by hand from the rates in your settings.` },
        { title: `Stops you can reach`, body: `Stop a session by voice. Pause automations, cut A2A relay, throw the kill switch or destroy the sandbox container in one press.` },
    ],
    link: { text: `Read the Strix Personal Assistant story`, to: PIX_PA_PATH },
}
