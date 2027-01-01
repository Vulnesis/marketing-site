// The /pricing questions and answers. pricing.vue renders them as an accordion and the
// crawler copy in src/ssr/pages.ts renders the same list, so a visitor and a crawler read
// the same answers. Every figure about the Keleustes Sandbox comes from pix-sandbox-sizes.ts, the
// add-on prices from addons.ts and the Pro key price from the catalogue (the config API's
// per_key_price_cents on the page, through pricingFaqFor).

import { addonPriceWords } from './addons'
import { GUARDIAN_PACKS, GUARDIAN_SEARCH_DAYS, packPriceWords } from './guardian-packs'
import { PIX_SANDBOX_SIZES } from './pix-sandbox-sizes'
import { VDB_SOURCES } from './marketing-counts'
import { ENTERPRISE_ADDONS_RULE, PRO_EXTRA_KEY_CENTS, SELF_HOSTED_DOCS_URL, perKeyPriceWords } from './pricing-catalogue'

export interface PricingFaq {
    question: string
    answer: string

    /** A page with the full story, linked after the answer. */
    link?: { to: string, label: string }
}

const money = (cents: number): string => `$${Math.round(cents / 100)}`

/** "Small $85 a month with up to 7 agents, Medium $180 a month with up to 14 agents and Large $350 a month with up to 28 agents". */
export const sandboxCapacitySentence = (): string => {
    const parts = PIX_SANDBOX_SIZES.map(s => `${s.label} ${money(s.priceCents)} a month with up to ${s.agents} agents`)

    return `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}`
}

/** "Guardian 5 is $599 a month for 5 GB a day, Guardian 25 is $2,490 for 25 GB and Guardian 100 is $8,900 for 100 GB". */
export const guardianPackSentence = (): string => {
    const parts = GUARDIAN_PACKS.map((p, i) => (i === 0
        ? `${p.label} is ${packPriceWords(p.priceCents)} a month for ${p.ingestGbPerDay} GB a day`
        : `${p.label} is ${packPriceWords(p.priceCents)} for ${p.ingestGbPerDay} GB`))

    return `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}`
}

const KEYS_QUESTION = 'Can my team share one API key?'

/** The keys answer at a Pro key price. */
export const keysFaqAnswer = (perKeyCents: number): string =>
    `Vulnesis Pro is one key, one operator. Pro includes one key and lets you add more at ${perKeyPriceWords(perKeyCents)} a key a month. Business includes ten keys, is capped at ten, and has no per-key charge, and each key has its own per-day quota and usage analytics.`

export const PRICING_FAQ: PricingFaq[] = [
    {
        question: 'What does the free Community plan include?',
        answer: `Community costs nothing. It includes 50 VDB queries a day on one API key, all ${VDB_SOURCES} re-served vulnerability sources with fix advisories and patch links, the CLI code scanner, local malware scanning and AI-BOM, the MCP server for AI coding agents, the AI Firewall gateway with your own provider keys, and the Package Firewall for the pkg.go.dev API and AUR.`,
        link: { to: '/features/community', label: 'See everything that is free on Community' },
    },
    {
        question: 'What does the repository monitor scan, and how is the repository count measured?',
        answer: 'Nothing is monitored until you add a repository. Each one you add is scanned at once, then on a schedule, with the scanners you choose. Pro monitors 5 repositories, Business 30 and Enterprise 100, counted over a rolling 28 days, so a repository you remove keeps its place until 28 days after its last monitor result. Community includes uploads only: an SBOM, SARIF or VEX file is checked when you upload it, and is not checked again later.',
    },
    {
        question: 'How is a "query" counted?',
        answer: 'A query is one authenticated request to the VDB API, such as one CVE lookup or one package lookup. Every answer to an authenticated request counts: a 200, a 404 for an unknown CVE, a 400 for a bad parameter and a plan-locked answer. A request rejected for a missing or invalid credential does not count, and neither does a 429. Each API key is counted on its own over the previous 24 hours, and the CLI answers repeat lookups from its local cache without calling the API.',
    },
    {
        question: 'What is a Keleustes Sandbox, and what does "System One included" mean?',
        answer: 'A Keleustes Sandbox is the cloud machine the Software Factory runs on: a Belai container on Cloudflare that Vulnesis runs for you 24 hours a day, for one monthly price per machine. You choose the GitHub repositories it clones (each becomes one of its trusted directories and nothing else does), the language packs it installs from a pinned, reproducible Nix image, and which hosts it may reach. The Software Factory is what you run on it: agents, crews, workflows and the board, from the Software Factory pages in the Resolve Platform. System One is the family of decision models Belai uses as its security classifier on every tool call and prompt. On a Keleustes Sandbox those decisions are included at no charge: the machine holds only a placeholder, and the real key is swapped in at the network edge for calls to the decision model\'s API alone, so it never enters the container.',
    },
    {
        question: 'What are the add-ons, and how do I get one?',
        answer: `An add-on is a feature you switch on for your organisation on top of a Vulnesis plan. Package Firewall is ${addonPriceWords('package_firewall')} a month and covers every registry beyond the pkg.go.dev API and AUR, which stay free on every plan. Guardian Intel+ is ${addonPriceWords('soc_intelligence')} a month, works on any plan, and covers detection rule feeds in Countermeasures and Virtual Patching, sensor provisioning and attack surface. Deeper malware analysis is ${addonPriceWords('malscan_detonation')} a month, works on any plan, and runs up to 500 files a month that you submit to Malscan, away from your systems, to see what they do. Access Broker is ${addonPriceWords('access_broker')} a month for each active identity on Pro and Business, and puts a sign-in, a check and a log in front of your own apps and APIs. Guardian, the SIEM, is sold in daily ingest packs on the Business plan and includes sensor provisioning too. You buy each one yourself from Billing in the Resolve Platform with Stripe Checkout, it starts straight away, and you can cancel it at any time from the Stripe portal; it then stops at the end of the period you paid for. ${ENTERPRISE_ADDONS_RULE}`,
        link: { to: '/resolve/billing#addons', label: 'Add-ons in Billing' },
    },
    {
        question: 'What is an active identity, and how is Access Broker billed?',
        answer: `An active identity is a person or machine that signed in through Access Broker and had at least one request allowed in the calendar month, in UTC. Each counts once, for any number of apps and requests. An agent that acts for a person counts as that person, and an agent or service on its own is one identity. Callers that are clearly no person and cannot be identified count once for each origin that they state, if you let them in. Refused requests, people on an app without a sign-in, visits to Connection check and an owner's preview do not count. The price is ${addonPriceWords('access_broker')} a month for each, billed after the month, with tax added on top. In the month you buy it, only use after the purchase counts: somebody who was active only before it is free that month, and somebody who comes back after it is billed. You need Pro or Business to add it. Enterprise and the Self-hosted licence include it.`,
        link: { to: '/features/access-broker', label: 'How Access Broker works' },
    },
    {
        question: 'Does Guardian Intel+ need a paid Vulnesis plan?',
        answer: 'It works on any plan, Community included. Guardian Intel+ is an add-on to your Vulnesis organisation and opens three features whatever the plan: publishing detection rule feeds from Countermeasures and Virtual Patching, sensor provisioning, and the attack surface. On Community and Pro the add-on gives one feed of each format and the same attack surface as Business. Business needs the add-on too, and Enterprise includes it. An organisation with Guardian, the SIEM, has sensor provisioning without this add-on.',
    },
    {
        question: 'Monthly billing: can I switch to annual?',
        answer: 'Online checkout is monthly today. If you would like annual billing or a multi-year agreement, contact sales@vulnes.is and we will issue an invoice with the equivalent discount applied.',
    },
    {
        question: 'What is your refund policy?',
        answer: 'You can cancel at any time from the billing portal and your subscription stops renewing at the end of the current period. Refunds are on request, at our discretion: write to support@vulnes.is.',
    },
    {
        question: 'How many agents can a Keleustes Sandbox run, and what does Software Factory cost?',
        answer: `A Keleustes Sandbox is priced by size, and the size sets how many agents can work at once: ${sandboxCapacitySentence()}. System One decisions are included at no charge on every size. Software Factory runs on a Keleustes Sandbox, or on a machine you host Belai on and connect with belai rc.`,
        link: { to: '/features/keleustes-sandbox', label: 'How a Keleustes Sandbox works' },
    },
    {
        question: KEYS_QUESTION,
        answer: keysFaqAnswer(PRO_EXTRA_KEY_CENTS),
    },
    {
        question: 'What does Guardian cost, and what happens on a day over the pack?',
        answer: `Guardian is an add-on to the Business plan, priced by the logs it takes in each day: ${guardianPackSentence()}. Every pack searches ${GUARDIAN_SEARCH_DAYS} days. On a day over the pack Guardian keeps storing logs up to one and a half times the pack, then refuses new deliveries until 00:00 UTC: Firehose keeps them in your error bucket, Logpush retries, and Guardian Sources offers the next pack.`,
    },
    {
        question: 'Do you license data for embedding in our own product?',
        answer: `Yes. Our OEM licences cover redistribution of the ${VDB_SOURCES} source vulnerability database, threat intelligence, and the cloud+SaaS matched vulnerability data (IETF CRIT spec) inside your tooling. Talk to sales for redistribution terms.`,
    },
    {
        question: 'What is threat modelling, and how does it relate to risk prioritization?',
        answer: 'The threat model is a diagram you own: your architecture laid out across trust zones, with the flows between them and the threats placed where they cross a boundary. It is seeded from your latest analysis and then yours. A later scan adds what is new and dates what it no longer sees, but never moves or renames anything you placed. Threats can be described as STRIDE, DREAD, LINDDUN, attack stages or OCTAVE assets, and switching between them re-labels the cards without rearranging the diagram. Attack paths are the link to risk prioritization: the same ordered stages you define once rank your queue there and light up the architecture here, so you can see which stages actually have evidence. Included from Pro, with PNG, OSCAL and evidence-pack export.',
    },
    {
        question: 'How does the MCP server fit into a plan?',
        answer: 'The Vulnesis MCP server at mcp.vulnes.is gives any MCP-capable AI coding agent (Claude Code, Copilot, Cursor, Windsurf, Zed) 31 tools over the vulnerability database plus the 18 Strix workflows as prompts, with no CLI install. It is reachable on every plan, because it never supplies a credential of its own: you connect it with your own API key, so the same daily quota and the same per-plan field gating apply as they would to any other client. What changes with the plan is depth. Community sees exploit and IOC counts but not the individual records; Pro and above see the records, and unlock the AI analysis layer: triage rationale you can hand to someone else, concrete upgrade plans, language-specific secure-coding examples, and advice on which detection rules to deploy first. Every tool returns its database result either way; the AI layer is additive and never load-bearing.',
    },
    {
        question: 'What is the difference between a virtual patch and a countermeasure?',
        answer: 'Where the attack gets caught. A virtual patch stops the exploit before it reaches the vulnerable code, so it is a Snort or Suricata signature, a ModSecurity rule, an nginx snippet, an AWS WAF statement, a Cloudflare expression or the layer 7 pattern underneath them. A countermeasure observes and reports instead, so it is a Sigma rule for your SIEM, a YARA rule for your endpoints, a STIX bundle for your threat platform or an OpenIOC document for a host sweep. Which one a vulnerability gets is not a preference: it is decided by what the published exploits for it actually leave behind. An exploit carried in an HTTP request admits a WAF rule; a local privilege escalation does not, and admits a Sigma rule instead. Some admit both, and some admit neither, which we record rather than papering over. Both families are included from Pro. The count of what exists for any vulnerability is visible on every plan, because knowing a defence is available for something you are running is a safety message rather than a paid feature.',
    },
    {
        question: 'How are defence feeds counted against my plan?',
        answer: 'Per format, not in total. A feed publishes one output format, because the tool that subscribes to it reads one format: Suricata fetches a rules file, a SIEM fetches Sigma, OpenCTI fetches a STIX bundle, and none of them can parse a file containing the other two. Publishing feeds needs the Guardian Intel+ add-on, on any plan. With it, Community and Pro include one feed of each format and Business includes fifty of each, which means running both a sensor and a SIEM does not cost you the second tool. Each feed holds up to 500 rules, publishes to a URL your tooling fetches unauthenticated with a checksum beside every file, and republishes deterministically so an unchanged rule set produces a byte-identical file.',
    },
    {
        question: 'Can I run the vulnerability database myself, on-premises or air-gapped?',
        answer: 'Yes, with the Self-hosted licence. You run the database and its storage, the VDB API and any selection of the data processors on your own Kubernetes, from Vulnesis images, and nothing calls Vulnesis at runtime. The licence is included in Enterprise. Otherwise it has no list price: each one is negotiated for your deployment, so ask for a quote and we will discuss support, data freshness and air-gapped delivery with you.',
        link: { to: SELF_HOSTED_DOCS_URL, label: 'Read the self-hosted docs' },
    },
]

/** The questions with the Pro key price the config API reports (usePricing `perKeyCents`). */
export const pricingFaqFor = (perKeyCents: number): PricingFaq[] =>
    PRICING_FAQ.map(f => (f.question === KEYS_QUESTION ? { ...f, answer: keysFaqAnswer(perKeyCents) } : f))

// ── agent capacity ──────────────────────────────────────────────────────────────────
//
// The block under the data products that frames a Keleustes Sandbox as capacity for the agents
// Software Factory runs. Every figure is a field of PIX_SANDBOX_SIZES, so the page cannot
// say a number the sandbox sizes do not.

export interface SandboxCapacityCard {
    size: string
    label: string
    price: string
    agents: string
    sessions: string
}

export const PRICING_CAPACITY = {
    h3: `Capacity for the agents Software Factory runs`,
    lede: `Software Factory runs on a Keleustes Sandbox, which Vulnesis runs for you around the clock, or on a machine you host Belai on. A sandbox is priced by size, and the size sets how many agents can work at once. System One decisions are included at no charge.`,
}

export const sandboxCapacityCards = (): SandboxCapacityCard[] => PIX_SANDBOX_SIZES.map(s => ({
    size: s.size,
    label: s.label,
    price: `${money(s.priceCents)} a month`,
    agents: `Up to ${s.agents} agents`,
    sessions: `${s.sessions} web ${s.sessions === 1 ? 'session' : 'sessions'}, ${s.vcpu} vCPU, ${s.memoryGib} GiB`,
}))

// ── page copy ───────────────────────────────────────────────────────────────────────
//
// The hero and the persona block, shared with the crawler copy. The plans lead (founder
// decision Q1): the hero, then the plan table, then the persona selector.

export const PRICING_HERO = {
    label: `Pricing`,
    h1: `Vulnesis plans, and the products you add to them`,
    lede: `Compare the Vulnesis plans first; each one includes the Resolve Platform. Community is free and needs no card, and runs the Software Factory on one machine of your own. Then add the data products you need, and size a Keleustes Sandbox to the number of agents you want working at once.`,
}

export const PRICING_PERSONAS = {
    label: `Find your fit`,
    h2: `Products for how you work`,
}
