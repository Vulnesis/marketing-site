<script setup lang="ts">
// /features/access-broker: the product page of Access Broker. Every claim is one of
// docs.vulnes.is/organization/security/access-broker/; the price is read from addons.ts.
// Left out of the page on purpose: a customer's own domain for an app.
import BrokerDecisionPath from '@/components/access-broker/broker-decision-path.vue'
import BrokerRequestPath from '@/components/access-broker/broker-request-path.vue'
import MarketingShot from '@/components/marketing/marketing-shot.vue'
import MarketingShowcase, { type ShowcaseShot } from '@/components/marketing/marketing-showcase.vue'
import MkBand from '@/components/marketing/mk-band.vue'
import MkCta from '@/components/marketing/mk-cta.vue'
import MkHero from '@/components/marketing/mk-hero.vue'
import SeoPageLayout from '@/components/SeoPageLayout.vue'
import { useRevealOnScroll } from '@/composables/useRevealOnScroll'
import { ADDONS_ANCHOR, addonPriceWords } from '@/shared/addons'
import { DOCS } from '@/shared/docs-links'
import { useGA4 } from '@shared/ga4-client'
import { onMounted } from 'vue'

const CONSOLE = `/resolve/access-broker`
const PRICE = addonPriceWords(`access_broker`)

const ga4 = useGA4()

useRevealOnScroll()
onMounted(() => ga4.trackPageView(`/features/access-broker`))

const trackCrossLink = (target: string): void => {
    ga4.trackInteraction(`cross_link_click`, `navigation`, target)
}

const appShots: ShowcaseShot[] = [
    { name: `access-broker-my-apps-spot`, width: 2400, height: 1692, alt: `My apps in Access Broker: tiles for Staff wiki, Design library, Grafana, Release board and Data warehouse, each with its address and marked Answering, a Connection check tile, and below them the apps the person can ask for: Support desk, Billing API and Payroll.`, caption: `Each person sees the apps they may open, and the ones they can ask for. Sample data.` },
    { name: `access-broker-add-app-spot`, width: 2400, height: 1620, alt: `Add an app: a choice to add your own app, a search with filters for country and kind, and a grid of templates such as Jira, Notion, Slack, GitHub, Okta and HubSpot.`, caption: `Pick a template, or add an app you run yourself. Sample data.` },
]

const requestShot: ShowcaseShot = { name: `access-broker-request-spot`, width: 2400, height: 2664, alt: `An access request for Grafana, opened: the person's message, who asks and where from, the deny lists and the authorisation that were tested, a See it as them button, what the person did before, and the buttons Allow for a time, Allow for good and Reject.`, caption: `Before you answer a request, see who asks, what was tested, and the app as they would see it. Sample data.` }

const ruleShots: ShowcaseShot[] = [
    { name: `access-broker-authorisations-spot`, width: 2400, height: 2216, alt: `A table of authorisations that says who may do what in which app. Below it, Who can do what tests a DELETE on an invoice by leo@example.com and answers: Refused, no-invoice-deletes refuses it.`, caption: `Try a request before somebody makes it, and see which authorisation decides. Sample data.` },
    { name: `access-broker-deny-lists-spot`, width: 2400, height: 2588, alt: `Deny lists: a check of one address that answers Refused, it is on Tor exit nodes. Below are three lists from Vulnesis that are on, six public lists with Tor on and the others off, and one list of the organisation's own. Each shows how many callers it refused or would refuse.`, caption: `See how many of your callers a list would refuse before you turn it on. Sample data.` },
]

const logShots: ShowcaseShot[] = [
    { name: `access-broker-logs-spot`, width: 2400, height: 2252, alt: `Access logs with allowed and refused requests, and a Check the log button. One is opened: a service added an invoice through the Billing API, with the authorisation that decided, the vault entry that was attached, the address it came from, the answer, the record number and the hash.`, caption: `Each request is logged with what decided it. The log names the vault entry, never the secret. Sample data.` },
    { name: `access-broker-behaviour-spot`, width: 2400, height: 2290, alt: `What one person does, from the log of the last 90 days. A notice lists what is new in the last 7 days: a new country, a new network and a new app. Below are requests for each app, countries, networks, addresses, ways to sign in and refusals.`, caption: `See what is new for a person in the last 7 days, next to what is usual. Sample data.` },
]

interface SignIn {
    method: string
    person?: string
    program?: string
}

const signIns: SignIn[] = [
    { method: `Vulnesis account`, person: `Signs in as on any Vulnesis page` },
    { method: `OpenID Connect`, person: `Signs in at your provider`, program: `Bearer token from the provider` },
    { method: `SAML`, person: `Signs in at your provider` },
    { method: `Tailscale, through tsidp`, person: `Signs in through the tailnet`, program: `Bearer token from tsidp` },
    { method: `SSH key`, person: `Signs a line of text`, program: `Signature over the request` },
    { method: `Nostr key`, person: `Signs with a browser extension`, program: `Signed event` },
    { method: `Decentralised identifier (DID)`, person: `Pastes a signed token`, program: `Signed token` },
    { method: `Bluesky`, person: `Signs in at Bluesky` },
    { method: `SQRL`, person: `Scans or opens a code` },
    { method: `Source network`, program: `The address it calls from` },
    { method: `Web Bot Auth`, program: `Signature with a key from a directory you accept` },
    { method: `Key in a header, or HMAC`, program: `The key, or a signed request` },
]

const asking = [
    { title: `The person asks`, text: `The page that refused them has a form for a message. It also works for a key or account that nobody is linked to yet.` },
    { title: `The owner looks`, text: `The request shows every check that ran. An owner can open the app as that person would see it, read only, for 15 minutes. The person is told.` },
    { title: `The answer sets the access`, text: `Allow the one path, its folder or the whole app, for good or until a date. When code manages your authorisations, you get the lines to add to it.` },
]

const kinds = [
    { title: `For a person`, text: `An agent that acts for somebody we can name. It may do what that person may do and never more, or only read if you say so.` },
    { title: `On its own`, text: `A service account, or an agent with an id of its own. Blocked until you let it in and say who answers for it.` },
    { title: `Cannot be identified`, text: `Clearly not a person, and nobody knows which one it is. Blocked until you let it in. It never gets a key from the vault.` },
]

const agentsShot: ShowcaseShot = { name: `access-broker-agents-spot`, width: 2542, height: 1723, alt: `Agents and services: eight rows with how each works, who answers for it, what it may do and when it was last used. Issue sorter, Coding agent and Meeting notes work for a person. Release bot and invoice-sync work on their own and are allowed. Support assistant has nobody who answers for it and is blocked, Nightly export goes around the broker and its owner has left, and a caller that says python-requests cannot be identified and is blocked.`, caption: `Three kinds in one list, with who answers for each. Sample data.` }

const choicesShot: ShowcaseShot = { name: `access-broker-agent-choices-spot`, width: 1404, height: 1722, phone: [744, 2489], alt: `The settings of the provider Support desk. Under What agents and services may do: For a person, the same as the person. On its own, only read. Cannot be identified, block. A note says that On its own would add 2 identities and $14 a month, by the last 30 days.`, caption: `The cost of a choice is there before you save it. Sample data.` }

const keyShot: ShowcaseShot = { name: `access-broker-key-spot`, width: 2542, height: 1830, phone: [772, 2386], alt: `The key GITHUB_TOKEN in Secret Shield. It goes only to api.github.com and the paths of one organisation, two paths are closed, and it is added as a bearer token. In 30 days 680 requests were sent and 2 refused, by 3 agents and services. A notice says that a service sent the key back once and that it was taken out. Below, the group engineering and release-bot may use it.`, caption: `One key: where it may go, how it is added, and who may use it. Sample data.` }

const agentDecisions = [
    { title: `Choose what each kind may do`, text: `For each service, an agent for a person does the same as that person, or only reads. The other two are blocked until you let them read, or read and change. You see first what a choice would cost.` },
    { title: `Name who answers for it`, text: `One that works on its own needs a member of your organisation who answers for it. When that person leaves, it is on the list Needs attention. Hand it over there.` },
    { title: `Stop it with one button`, text: `Block for good refuses it at your apps and for your keys, until you lift it. An agent for a person also stops when that person loses access.` },
]

const shieldFacts = [
    { title: `Eleven ways to add a key`, text: `A bearer token, a header, a name and password, a signature for AWS or a webhook, an OAuth token and more. One request can use several keys.` },
    { title: `Agents learn it from a skill`, text: `Each agent gets a SKILL.md with the keys that it may use and an example for each. There is an MCP server with the same.` },
    { title: `Try a key before an agent does`, text: `Send a test from the console and see what the service answers. It can only read, and your own authorisations decide.` },
]

const SHIELD_REQUEST = `POST /v1/proxy
{
  "key": "GITHUB_TOKEN",
  "method": "GET",
  "url": "https://api.github.com/repos/acme/web/issues",
  "reason": "Sort the new issues"
}`

const ARTICLE = `/articles/announcing-non-human-identities`

const RULE_YAML = `apiVersion: vulnetix.com/v1
kind: AccessRule
metadata:
  name: wiki-readers
spec:
  effect: allow
  apps: [wiki]
  who:
    groups: [engineering]
  request:
    methods: [GET]
    paths: [/pages/**]`

const limits = [
    `The hosted broker does not call private addresses, so your app must be reachable from the internet. Have the app refuse callers that do not come through the broker: the attached secret, or the signed header that names the caller, tells it who did.`,
    `It passes on HTTP, WebSocket, server-sent events and gRPC over HTTP. Other TCP protocols do not go through it.`,
    `A change normally works within about a minute. A person who loses access can keep an open session for about that long, and an open WebSocket for up to an hour.`,
    `An app that repeats its request headers in an answer shows the caller the secret. Secret Shield takes its keys out of answers.`,
    `An agent that hides itself is not found. One that uses a person's browser looks like that person.`,
]
</script>

<template>
    <SeoPageLayout
        title="Access Broker: a sign-in and a check in front of your apps and APIs"
        description="Access Broker proves who is calling, checks each request against your authorisations and attaches the secret your app needs. Callers never hold the secret, and each decision is in the log."
        keywords="access broker, identity-aware proxy, zero trust access, secret injection, non-human identity, AI agent access, Secret Shield, OpenID Connect proxy, SAML proxy, SSH key sign-in, access request, access log, Terraform access rules, Vulnesis"
    >
        <div class="acb-page">
            <MkHero eyebrow="Access Broker">
                <template #title>
                    Put a sign-in and a check<br>
                    <span class="text-accent">in front of your apps and APIs</span>
                </template>
                <template #lede>
                    <p class="mk-hero__lede hero-sub">
                        Access Broker finds out who is calling and checks each request. It then attaches the
                        secret your app needs, so <strong>the caller never holds it</strong>. Clients change only
                        the host name they call, and you install nothing on them.
                    </p>
                </template>
                <template #actions>
                    <RouterLink
                        :to="CONSOLE"
                        class="mk-hero-btn mk-hero-btn--sand"
                        @click="trackCrossLink(CONSOLE)"
                    >
                        Open Access Broker
                    </RouterLink>
                    <a
                        :href="DOCS.accessBroker"
                        target="_blank"
                        rel="noopener noreferrer"
                        class="mk-hero-btn mk-hero-btn--mint"
                        @click="trackCrossLink('docs_access_broker')"
                    >
                        Read the docs
                    </a>
                </template>
                <template #visual>
                    <BrokerRequestPath />
                </template>
            </MkHero>

            <MkBand id="how">
                <div class="sf-head">
                    <p class="eyebrow reveal-on-scroll">
                        On every request
                    </p>
                    <h2 class="section-headline reveal-on-scroll">
                        Runs four checks before a request reaches the app
                    </h2>
                    <p class="section-sub reveal-on-scroll">
                        Somebody who is signed in goes through them again on their next request, so a change to an
                        authorisation also works for them.
                    </p>
                </div>
                <BrokerDecisionPath />
            </MkBand>

            <MarketingShowcase
                id="my-apps"
                :shots="appShots"
                eyebrow="For your people"
                headline="Gives each person a page with their apps"
                lede="Each app gets an address of its own. Add a service from a template, or give the address where your own app runs. Connection check is there from the first day: open it to see what every check found about you."
                tone="sand"
            />

            <MkBand id="sign-in">
                <div class="sf-head">
                    <p class="eyebrow reveal-on-scroll">
                        Sign-in methods
                    </p>
                    <h2 class="section-headline reveal-on-scroll">
                        Accepts the accounts and keys you already have
                    </h2>
                    <p class="section-sub reveal-on-scroll">
                        An app accepts one or more of these. Link several to one person, and they stay one person in
                        your authorisations and in the log.
                    </p>
                </div>
                <table class="acb-methods">
                    <thead>
                        <tr>
                            <th scope="col">
                                Method
                            </th>
                            <th scope="col">
                                A person in a browser
                            </th>
                            <th scope="col">
                                A program, on each request
                            </th>
                        </tr>
                    </thead>
                    <tbody>
                        <tr
                            v-for="s in signIns"
                            :key="s.method"
                        >
                            <th scope="row">
                                {{ s.method }}
                            </th>
                            <td :class="{ 'acb-methods__no': !s.person }">
                                {{ s.person ?? 'No' }}
                            </td>
                            <td :class="{ 'acb-methods__no': !s.program }">
                                {{ s.program ?? 'No' }}
                            </td>
                        </tr>
                    </tbody>
                </table>
            </MkBand>

            <MkBand
                id="requests"
                tone="ink"
            >
                <div class="sf-head">
                    <p class="eyebrow eyebrow--light reveal-on-scroll">
                        When somebody is refused
                    </p>
                    <h2 class="section-headline section-headline--light reveal-on-scroll">
                        Lets them ask, and shows an owner what a yes would open
                    </h2>
                </div>
                <div class="acb-asking">
                    <ol class="acb-asking__steps">
                        <li
                            v-for="(a, i) in asking"
                            :key="a.title"
                        >
                            <span
                                class="acb-asking__n"
                                aria-hidden="true"
                            >{{ i + 1 }}</span>
                            <div>
                                <h3>{{ a.title }}</h3>
                                <p>{{ a.text }}</p>
                            </div>
                        </li>
                    </ol>
                    <MarketingShot
                        v-bind="requestShot"
                        switchable
                    />
                </div>
            </MkBand>

            <MkBand id="agents">
                <div class="sf-head">
                    <p class="eyebrow reveal-on-scroll">
                        People, agents and services
                    </p>
                    <h2 class="section-headline reveal-on-scroll">
                        Tells agents and services apart from people
                    </h2>
                    <p class="section-sub reveal-on-scroll">
                        A caller that says or proves that it is an agent or service is one of three kinds. You
                        choose for each service what each kind may do. Connections to Entra ID, Google Workspace,
                        Okta, GitHub, AWS and Slack also show the ones that go around the broker.
                    </p>
                    <p class="section-sub reveal-on-scroll">
                        These choices start to block on 17 January 2027. Until then agents and services still pass, and you see
                        which ones would be blocked.
                    </p>
                </div>
                <ul class="acb-price">
                    <li
                        v-for="k in kinds"
                        :key="k.title"
                    >
                        <h3>{{ k.title }}</h3>
                        <p>{{ k.text }}</p>
                    </li>
                </ul>
                <MarketingShot
                    v-bind="agentsShot"
                    frame="bare"
                    switchable
                    class="acb-wide"
                />
                <div class="acb-asking acb-asking--light">
                    <ol class="acb-asking__steps">
                        <li
                            v-for="(a, i) in agentDecisions"
                            :key="a.title"
                        >
                            <span
                                class="acb-asking__n"
                                aria-hidden="true"
                            >{{ i + 1 }}</span>
                            <div>
                                <h3>{{ a.title }}</h3>
                                <p>{{ a.text }}</p>
                            </div>
                        </li>
                    </ol>
                    <MarketingShot
                        v-bind="choicesShot"
                        frame="bare"
                        switchable
                    />
                </div>
                <p class="acb-price__more">
                    <RouterLink
                        :to="ARTICLE"
                        class="sf-inline-link"
                        @click="trackCrossLink(ARTICLE)"
                    >
                        Read how one agent uses a GitHub token that it never gets
                    </RouterLink>
                </p>
            </MkBand>

            <MkBand
                id="secret-shield"
                tone="sand"
            >
                <div class="acb-code">
                    <div>
                        <p class="eyebrow reveal-on-scroll">
                            Secret Shield
                        </p>
                        <h2 class="section-headline reveal-on-scroll">
                            Lets an agent use a key without getting it
                        </h2>
                        <p class="section-sub reveal-on-scroll">
                            The agent names a key and describes the request. Secret Shield checks both, adds the
                            key from your vault, sends the request, and takes the key out of the answer. The
                            owner decides which hosts and paths a key may go to and how it is added.
                        </p>
                        <p class="acb-code__link">
                            <a
                                :href="DOCS.secretShield"
                                target="_blank"
                                rel="noopener noreferrer"
                                class="sf-inline-link"
                                @click="trackCrossLink('docs_secret_shield')"
                            >Every way to add a key, and the limits</a>
                        </p>
                    </div>
                    <figure class="acb-code__sample">
                        <figcaption>An agent reads issues at GitHub. It does not have the token:</figcaption>
                        <pre><code>{{ SHIELD_REQUEST }}</code></pre>
                    </figure>
                </div>
                <MarketingShot
                    v-bind="keyShot"
                    frame="bare"
                    switchable
                    class="acb-wide"
                />
                <ul class="acb-price">
                    <li
                        v-for="x in shieldFacts"
                        :key="x.title"
                    >
                        <h3>{{ x.title }}</h3>
                        <p>{{ x.text }}</p>
                    </li>
                </ul>
            </MkBand>

            <MarketingShowcase
                id="authorisations"
                :shots="ruleShots"
                eyebrow="Authorisations and lists"
                headline="Refuses whatever you have not allowed"
                lede="An authorisation names people, groups, methods, paths and networks. A matching deny wins over an allow. Ready-made deny lists such as Tor exit nodes are refreshed every hour, and a list that is off shows how many of your requests it would have refused in the last seven days."
            />

            <MarketingShowcase
                id="log"
                :shots="logShots"
                eyebrow="The log"
                headline="Records each decision with the checks behind it"
                lede="A record says who called, what they asked for and which authorisation decided. Each one holds a hash over the record before it, and Check the log reads all stored records to say whether one was changed or taken out. It cannot see whether the newest ones were removed. The log never holds a secret, a token or the values in a query. For each person and service account you also see which apps they use and from where, over 90 days."
                tone="sand"
            />

            <MkBand id="as-code">
                <div class="acb-code">
                    <div>
                        <p class="eyebrow reveal-on-scroll">
                            Settings as code
                        </p>
                        <h2 class="section-headline reveal-on-scroll">
                            Takes its settings from Terraform, YAML or the CLI
                        </h2>
                        <p class="section-sub reveal-on-scroll">
                            Apps, providers, sign-in methods, identities, authorisations and lists each have a
                            documented schema. Download what you have in the console, or upload a file and see every
                            change before it is stored. Platform drift shows a setting that no longer matches your
                            code.
                        </p>
                        <p class="acb-code__link">
                            <a
                                :href="DOCS.accessRuleKind"
                                target="_blank"
                                rel="noopener noreferrer"
                                class="sf-inline-link"
                                @click="trackCrossLink('docs_access_rule')"
                            >Every field of an authorisation</a>
                        </p>
                    </div>
                    <figure class="acb-code__sample">
                        <figcaption>This lets the engineering group read the wiki's pages:</figcaption>
                        <pre><code>{{ RULE_YAML }}</code></pre>
                    </figure>
                </div>
                <div class="sf-limits acb-limits reveal-on-scroll">
                    <h3 class="sf-limits__title">
                        Before you set it up
                    </h3>
                    <ul class="sf-limits__list">
                        <li
                            v-for="l in limits"
                            :key="l"
                        >
                            {{ l }}
                        </li>
                    </ul>
                </div>
            </MkBand>

            <MkBand
                id="price"
                tone="sand"
            >
                <div class="sf-head">
                    <p class="eyebrow reveal-on-scroll">
                        Price
                    </p>
                    <h2 class="section-headline reveal-on-scroll">
                        {{ PRICE }} a month for each active identity
                    </h2>
                    <p class="section-sub reveal-on-scroll">
                        An active identity is a person or machine that signed in and had at least one request allowed
                        in the calendar month (UTC). Each counts once, for any number of apps and requests. An agent
                        that acts for a person counts as that person.
                    </p>
                </div>
                <ul class="acb-price">
                    <li>
                        <h3>Pro and Business</h3>
                        <p>
                            An add-on, in US dollars. You are billed after use, and tax is added on top.
                            <RouterLink
                                :to="ADDONS_ANCHOR"
                                class="sf-inline-link"
                                @click="trackCrossLink(ADDONS_ANCHOR)"
                            >
                                Add it in Billing
                            </RouterLink>
                        </p>
                    </li>
                    <li>
                        <h3>Enterprise and self-hosted</h3>
                        <p>Included. The self-hosted broker comes with the next on-prem release.</p>
                    </li>
                    <li>
                        <h3>What does not count</h3>
                        <p>Refused requests, people on an app without a sign-in, visits to Connection check, and an owner's look at an app for a request. Agents that cannot be identified count once for each origin they state, if you let them in.</p>
                    </li>
                </ul>
                <p class="acb-price__more">
                    <RouterLink
                        to="/pricing"
                        class="sf-inline-link"
                        @click="trackCrossLink('/pricing')"
                    >
                        Compare the plans and the other add-ons
                    </RouterLink>
                </p>
            </MkBand>

            <MkCta
                eyebrow="Access Broker"
                lede="Connection check runs every check on you and shows what each one found. It sends nothing on, and changes nothing."
                location="access_broker_bottom"
                :docs-href="DOCS.accessBroker"
                docs-label="Read the Access Broker docs"
                docs-track="docs_access_broker_footer"
            >
                <template #title>
                    Try Connection check, then <em>add an app</em>
                </template>
                <template #actions>
                    <RouterLink
                        :to="CONSOLE"
                        class="mk-cta__btn mk-cta__btn--sand"
                        @click="trackCrossLink(CONSOLE)"
                    >
                        Open Access Broker
                    </RouterLink>
                    <RouterLink
                        to="/request-a-demo"
                        class="mk-cta__btn mk-cta__btn--ghost"
                        @click="trackCrossLink('/request-a-demo')"
                    >
                        Request a demo
                    </RouterLink>
                </template>
            </MkCta>
        </div>
    </SeoPageLayout>
</template>

<style lang="scss" scoped>
@use "@styles/scanner-feature" as sf;
@use "@styles/marketing" as mk;

.acb-page {
    @include sf.scanner-feature-page;

    .acb-limits { margin-top: 64px; }
}

.acb-methods {
    width: 100%;
    border-collapse: collapse;
    font-size: 16px;
    line-height: 1.5;

    th,
    td {
        padding: 12px 24px 12px 0;
        border-bottom: 1px solid mk.$hair-soft;
        text-align: left;
        vertical-align: top;
        color: var(--vx-fg-muted);
    }

    th { font-weight: 600; color: var(--vx-ink); }
    thead th { border-bottom-color: mk.$hair; }

    .acb-methods__no { color: mk.ink(62%); }

    @media (max-width: mk.$bp-sm) {
        font-size: 14px;

        th,
        td { padding-right: 10px; }
    }
}

.acb-asking {
    display: grid;
    grid-template-columns: minmax(0, 4fr) minmax(0, 7fr);
    gap: 56px;
    align-items: start;

    @media (max-width: mk.$bp-md) { grid-template-columns: minmax(0, 1fr); gap: 40px; }
}

.acb-asking__steps {
    display: grid;
    gap: 28px;
    margin: 0;
    padding: 0;
    list-style: none;

    li { display: grid; grid-template-columns: 30px minmax(0, 1fr); gap: 16px; }
    h3 { margin: 0 0 6px; font-size: 18px; font-weight: 600; line-height: 1.6; color: var(--vx-cream); }
    p { margin: 0; font-size: 16px; line-height: 1.65; color: mk.$on-dark-body; }
}

// On a light band, in place of the ink one.
.acb-asking--light {
    align-items: center;

    h3 { color: var(--vx-ink); }
    p { color: var(--vx-fg-muted); }
    .acb-asking__n { border-color: mk.$mint-on-light; color: mk.$mint-on-light; }

    @media (min-width: mk.$bp-md) { grid-template-columns: minmax(0, 6fr) minmax(0, 5fr); }
}

.acb-wide { margin: 56px 0; }

.acb-asking__n {
    display: inline-grid;
    place-items: center;
    width: 30px;
    height: 30px;
    border: 1px solid var(--vx-mint);
    border-radius: 50%;
    font-size: 15px;
    font-weight: 600;
    color: var(--vx-mint);
}

.acb-code {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    gap: 56px;
    align-items: center;

    @media (max-width: mk.$bp-md) { grid-template-columns: minmax(0, 1fr); gap: 36px; }
}

.acb-code__link { margin: 20px 0 0; font-size: 16px; }

.acb-code__sample {
    margin: 0;

    figcaption { margin-bottom: 12px; font-size: 16px; color: var(--vx-fg-muted); }

    pre {
        margin: 0;
        padding: 20px 22px;
        white-space: pre-wrap;
        overflow-wrap: anywhere;
        background: var(--vx-ink-3);
        border-radius: 12px;
        font-family: mk.$mono;
        font-size: 14px;
        line-height: 1.65;
    }

    code { padding: 0; background: transparent; font: inherit; color: var(--vx-bone); }
}

.acb-price {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 32px;
    margin: 0;
    padding: 0;
    list-style: none;

    @media (max-width: mk.$bp-md) { grid-template-columns: minmax(0, 1fr); gap: 24px; }

    li { padding-top: 16px; border-top: 1px solid mk.$hair; }
    h3 { margin: 0 0 8px; font-size: 18px; font-weight: 600; line-height: 1.4; color: var(--vx-ink); }
    p { margin: 0; font-size: 16px; line-height: 1.65; color: var(--vx-fg-muted); }
}

.acb-price__more { margin: 32px 0 0; font-size: 16px; }
</style>
