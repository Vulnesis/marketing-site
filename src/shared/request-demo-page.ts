// The /request-a-demo page copy. RequestDemo.vue and its crawler entry in
// src/ssr/pages.ts both read this module, so a visitor and a crawler get the
// same words. There is no trial (Community is free), so the page offers a
// scoping call and points to Community for anyone who wants to try it alone.

import { DEMO_NEXT_STEPS } from './demo-request'

export const REQUEST_DEMO_PATH = `/request-a-demo`

export const REQUEST_DEMO_META = {
    title: `Request a demo`,
    description: `Book a 15 minute scoping call, then a demo of the Resolve Platform and Software Factory on your own repositories and scanner output, with pricing for your estate.`,
}

export const REQUEST_DEMO_HERO = {
    h1: `Get a personalised Vulnesis demo`,
    lede: `A short scoping call first, then a demo of the Resolve Platform on your own data.`,
}

export const REQUEST_DEMO_FORM = {
    title: `Tell us where to start`,
    subtitle: `Your stack, your team size and the frameworks you report against are enough for the first call.`,
}

/** The three steps after a request, the same as the form's success list. */
export const REQUEST_DEMO_STEPS = DEMO_NEXT_STEPS

export interface RequestDemoCard {
    icon: string
    title: string
    body: string
}

export const REQUEST_DEMO_CARDS: RequestDemoCard[] = [
    { icon: `mdi-database-search`, title: `A demo on your data`, body: `We walk through the Resolve Platform with your own repositories and scanner output, not a canned dataset.` },
    { icon: `mdi-tune`, title: `Your policies`, body: `See findings ranked against your business context and the GRC frameworks your auditors ask about.` },
    { icon: `mdi-account-group`, title: `Guided setup`, body: `We help you connect your first repositories and set a starting policy.` },
]

export const REQUEST_DEMO_TRY_FREE = {
    lead: `Want to try it on your own first? Community is free, with no card.`,
    link: { text: `Start free`, to: `/features/community` },
}

export const FIRST_CALLS = {
    h2: `What we hear on first calls`,
    lines: [
        { text: `We can't keep pace with vulnerabilities across multiple tools and environments.`, context: `Unified visibility` },
        { text: `Every tool has its own priority scores, but none account for our business context.`, context: `Contextual prioritisation` },
        { text: `We spend more time wrangling data than actually fixing issues.`, context: `Manual effort` },
        { text: `Leadership needs clear metrics, but our data is scattered across systems.`, context: `Reporting` },
    ],
}
