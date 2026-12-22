// Guardian's ingest packs and the lines that say what Guardian is, shared by
// the pricing card (pricing-catalogue.ts and its crawler body in
// src/ssr/pages.ts) and the console offer (guardian-offer.ts). It imports
// nothing, so the pricing catalogue can read it without an import cycle.
//
// The prices are the launch list (siem docs/billing.md). Signed in, the
// console prefers the packs the Guardian Worker sends in `me.packs`.

export type GuardianPaidPack = 'guardian_5' | 'guardian_25' | 'guardian_100'

export interface GuardianPack {
    id: GuardianPaidPack
    label: string
    ingestGbPerDay: number
    priceCents: number
    queryGibPerDay: number
    rules: number
    triggers: number
    sends: number
}

const GUARDIAN_5: GuardianPack = { id: 'guardian_5', label: 'Guardian 5', ingestGbPerDay: 5, priceCents: 59900, queryGibPerDay: 50, rules: 50, triggers: 25, sends: 25 }
const GUARDIAN_25: GuardianPack = { id: 'guardian_25', label: 'Guardian 25', ingestGbPerDay: 25, priceCents: 249000, queryGibPerDay: 250, rules: 200, triggers: 100, sends: 100 }
const GUARDIAN_100: GuardianPack = { id: 'guardian_100', label: 'Guardian 100', ingestGbPerDay: 100, priceCents: 890000, queryGibPerDay: 1024, rules: 500, triggers: 250, sends: 250 }

/** The three packs sold through Stripe, smallest first. Enterprise is a grant on a quote. */
export const GUARDIAN_PACKS: GuardianPack[] = [GUARDIAN_5, GUARDIAN_25, GUARDIAN_100]

export const GUARDIAN_SMALLEST_PACK: GuardianPack = GUARDIAN_5

/** Every pack keeps the same search window (siem docs/decisions.md). */
export const GUARDIAN_SEARCH_DAYS = 31

export const GUARDIAN_LEAD = 'Guardian is the Vulnesis SIEM, an add-on to the Business plan.'

export const GUARDIAN_FACTS: string[] = [
    'AWS VPC flow logs, Route 53 DNS queries and CloudTrail, plus Cloudflare Logpush, ready to search about 2 minutes after they arrive',
    'Sigma and search rules that alert to Slack, Microsoft Teams and Google Chat',
    'Triggers that start Software Factory investigation workflows',
    `${GUARDIAN_SEARCH_DAYS} days of search on every pack`,
]

/** "$599", "$2,490": whole dollars, as the packs are priced. */
export const packPriceWords = (cents: number): string => `$${Math.round(cents / 100).toLocaleString('en-US')}`

/** Dollars per GB ingested over a 30-day month, to the nearest dollar. */
export const perGbDollars = (p: GuardianPack): number => Math.round(p.priceCents / 100 / (p.ingestGbPerDay * 30))

export const GUARDIAN_COMPARISON = `Sumo Logic Cloud SIEM lists about $6 per GB ingested and Datadog Cloud SIEM $5 per GB analyzed (vendor list prices, October 2026); ${GUARDIAN_SMALLEST_PACK.label} works out to about $${perGbDollars(GUARDIAN_SMALLEST_PACK)} per GB.`

/** One pack in a sentence: "Guardian 5: 5 GB of logs a day, $599 a month". */
export const packLine = (p: GuardianPack): string => `${p.label}: ${p.ingestGbPerDay} GB of logs a day, ${packPriceWords(p.priceCents)} a month`
