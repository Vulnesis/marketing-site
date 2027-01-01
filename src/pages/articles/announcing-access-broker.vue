<script setup lang="ts">
// Announcement article: Access Broker (1 January 2027). It follows one request from the caller to
// the app, then a refusal from the question to the answer. The feature tour is /features/access-broker.
// Every claim comes from the product docs (docs.vulnes.is/organization/security/access-broker/).
import MarketingShot from '@/components/marketing/marketing-shot.vue'
import MkBand from '@/components/marketing/mk-band.vue'
import MkCta from '@/components/marketing/mk-cta.vue'
import MkHero from '@/components/marketing/mk-hero.vue'
import SeoPageLayout from '@/components/SeoPageLayout.vue'
import { DOCS } from '@/shared/docs-links'
import { articles } from '@shared/articles'
import { useGA4 } from '@shared/ga4-client'

const article = articles.find(a => a.slug === `announcing-access-broker`)
const ga4 = useGA4()

const trackCta = (target: string): void => {
    ga4.trackInteraction('cross_link_click', 'navigation', `article_access_broker:${target}`)
}

const steps = [
    { title: 'Lists', body: 'Is the caller\'s address or domain on a deny list, or missing from your allow lists?' },
    { title: 'Sign-in', body: 'Who is calling, and how did they prove it?' },
    { title: 'Authorisation', body: 'May this caller send this method to this path? If nothing says yes, the answer is no.' },
    { title: 'Secret', body: 'Which secret does the app need? The broker takes it from your Secrets Vault and adds it.' },
    { title: 'Log', body: 'The decision is recorded, with the authorisation and the checks behind it.' },
]

const signIns = [
    { name: 'Vulnesis account', person: 'Signs in as on any Vulnesis page', program: '' },
    { name: 'OpenID Connect', person: 'Signs in at your provider', program: 'Sends a bearer token from the provider' },
    { name: 'SAML', person: 'Signs in at your provider', program: '' },
    { name: 'Tailscale, through tsidp', person: 'Signs in through the tailnet', program: 'Sends a bearer token from tsidp' },
    { name: 'SSH key', person: 'Signs a line of text and pastes the result', program: 'Signs each request' },
    { name: 'Bluesky', person: 'Signs in at Bluesky or another AT Protocol server', program: '' },
    { name: 'Nostr key', person: 'Signs with a browser extension', program: 'Sends a signed event' },
    { name: 'DID', person: 'Pastes a signed token', program: 'Sends a signed token' },
    { name: 'SQRL', person: 'Scans or opens a code', program: '' },
    { name: 'Key or HMAC signature', person: '', program: 'Sends its own key, or signs each request' },
    { name: 'Source network', person: '', program: 'Calls from an address you name' },
]

const answers = [
    { title: 'The person asks', body: 'The refusal page has a form for a message. It also works for somebody whose key or account is not linked to anybody yet.' },
    { title: 'An owner investigates', body: 'The request shows the message, who asks, how they proved it and every check that ran.' },
    { title: 'The owner looks at the app as that person', body: 'The hosted broker opens the app as the person would see it after a yes. The owner can only read, and it ends after 15 minutes or when somebody answers. The person gets a message about it, and the log names both of them.' },
    { title: 'Somebody answers', body: 'An owner or admin can allow the refused path, its folder or the whole app, for good or until a date, or reject the request. An owner can also give access for up to 24 hours.' },
]

const limits = [
    { title: 'It speaks HTTP', body: 'HTTP, WebSocket, server-sent events and gRPC over HTTP go through it. A database connection or another TCP protocol does not.' },
    { title: 'It calls public addresses only', body: 'The hosted broker does not call private addresses, so your app must be reachable from the internet. If people can also reach the app directly, the app has to check the signed header itself.' },
    { title: 'A change takes about a minute', body: 'A person who loses access can keep an open session for about that long. An open WebSocket can go on until its session ends, for an hour at most.' },
    { title: 'A preview sends real requests', body: 'It sends only GET and HEAD. An app that changes something on a GET, such as a sign-out link, does so in a preview too, in the name of that person. An app with its own sign-in shows its sign-in page.' },
    { title: 'An app can give its secret away', body: 'An app that repeats its request headers in an answer shows the secret to the caller. Check yours before you put it behind the broker.' },
]
</script>

<template>
    <SeoPageLayout
        :title="article?.title ?? ``"
        :description="article?.description ?? ``"
        :keywords="article?.keywords"
    >
        <MkHero
            eyebrow="Product announcement"
            meta="1 January 2027"
            lede="Vulnesis Access Broker stands in front of your internal apps and APIs. It finds out who is calling, checks what they may do, adds the secret the app needs and records the decision. The app does not change, and callers change only the host name they call."
        >
            <template #title>
                Access Broker checks every request to your internal apps
            </template>
            <template #actions>
                <RouterLink
                    to="/features/access-broker"
                    class="mk-hero-btn mk-hero-btn--mint"
                    @click="trackCta('/features/access-broker')"
                >
                    Read the feature page
                </RouterLink>
                <a
                    :href="DOCS.accessBroker"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="mk-hero-btn mk-hero-btn--sand"
                    @click="trackCta('docs')"
                >Read the docs</a>
            </template>
        </MkHero>

        <!-- ─── The problem ───────────────────────────────────────────────── -->
        <MkBand id="problem">
            <p class="mk-ey">
                The problem
            </p>
            <h2 class="mk-h2 mk-h2--narrow">
                With one shared key, nobody can say who used the app
            </h2>
            <p class="mk-lede">
                Take an internal API with one key. The key is in a few scripts, a build job and the notes of
                everybody who once had to test something. The app's log says that the key was used. It does not
                say by whom.
            </p>
            <p class="mk-lede">
                When somebody leaves, you change the key everywhere it was copied, or you leave it as it is.
                When a contractor needs one page, they get the key that opens all of them. Putting this right in
                the app means adding a sign-in, permissions and a log to each one, and some of them are not
                yours to change.
            </p>
        </MkBand>

        <!-- ─── One request ───────────────────────────────────────────────── -->
        <MkBand
            id="one-request"
            tone="sand"
        >
            <div class="mk-head">
                <p class="mk-ey">
                    How it works
                </p>
                <h2 class="mk-h2 mk-h2--narrow">
                    How one request goes through
                </h2>
                <p class="mk-lede">
                    The app gets a new address, and people and programs call that one. The broker asks the same
                    questions on every request, also when the caller signed in an hour ago.
                </p>
            </div>
            <figure class="flow">
                <div class="flow__row">
                    <div class="flow__end">
                        <span class="mk-card__ey">Caller</span>
                        <strong>A person or a program</strong>
                        <p>Proves who they are. They do not have the app's secret.</p>
                    </div>
                    <VIcon
                        icon="mdi-arrow-right"
                        class="flow__arrow"
                        size="28"
                        aria-hidden="true"
                    />
                    <div class="flow__broker">
                        <span class="mk-card__ey">Access Broker</span>
                        <ol>
                            <li
                                v-for="(s, i) in steps"
                                :key="s.title"
                            >
                                <span
                                    class="flow__num"
                                    aria-hidden="true"
                                >{{ i + 1 }}</span>
                                <div>
                                    <strong>{{ s.title }}</strong>
                                    <p>{{ s.body }}</p>
                                </div>
                            </li>
                        </ol>
                    </div>
                    <VIcon
                        icon="mdi-arrow-right"
                        class="flow__arrow"
                        size="28"
                        aria-hidden="true"
                    />
                    <div class="flow__end">
                        <span class="mk-card__ey">Your app or API</span>
                        <strong>Answers the request</strong>
                        <p>Gets its own secret, and a signed header that says who is calling.</p>
                    </div>
                </div>
                <p class="flow__no">
                    <strong>Refused in steps 1 to 4:</strong> the app never sees the request. The refusal is in
                    the log too, and a person who signed in and was refused can ask for access from the refusal page.
                </p>
                <figcaption>
                    One request, from the caller to the app.
                </figcaption>
            </figure>
        </MkBand>

        <!-- ─── Sign-in ───────────────────────────────────────────────────── -->
        <MkBand id="sign-in">
            <div class="mk-head">
                <p class="mk-ey">
                    Sign-in
                </p>
                <h2 class="mk-h2 mk-h2--narrow">
                    People and programs sign in with what they have
                </h2>
                <p class="mk-lede">
                    You choose which of these each app accepts. Members can use their Vulnesis account at once.
                    An account at another provider, or a signing key, counts only after you link it to a member
                    or a service account. Agents and services have
                    <RouterLink
                        to="/articles/announcing-non-human-identities"
                        class="mk-lk"
                        @click="trackCta('/articles/announcing-non-human-identities')"
                    >an announcement of their own</RouterLink>.
                </p>
            </div>
            <table class="ways">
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
                        :key="s.name"
                    >
                        <th scope="row">
                            {{ s.name }}
                        </th>
                        <td>{{ s.person || 'No' }}</td>
                        <td>{{ s.program || 'No' }}</td>
                    </tr>
                </tbody>
            </table>
        </MkBand>

        <!-- ─── The secret ────────────────────────────────────────────────── -->
        <MkBand
            id="secret"
            flush
        >
            <div class="mk-split">
                <div class="mk-split__text">
                    <p class="mk-ey">
                        The secret
                    </p>
                    <h2 class="mk-h2">
                        The caller never holds the app's secret
                    </h2>
                    <p class="mk-body mk-body--lead">
                        The secret stays in your Secrets Vault, and the broker adds it after the checks. When you
                        replace it, you do so in one place, and nobody has to be told the new one. To take away
                        one person's access, you change their authorisation and leave the secret alone.
                    </p>
                    <p class="mk-body mk-body--lead">
                        Templates for 54 services know where the API is and how it takes its key. For
                        anything else, you give the address of your own app. When it is not clear which secret a
                        request needs, the broker refuses the request and sends none.
                    </p>
                </div>
                <div class="mk-split__media mk-split__media--wide">
                    <MarketingShot
                        name="access-broker-add-app-spot"
                        alt="Add an app: a choice to add your own app, a search with filters for country and kind, and a grid of templates such as Jira, Notion, Slack, GitHub, Okta and HubSpot."
                        caption="Pick a template, or add an app you run yourself. Sample data."
                        :width="2400"
                        :height="1620"
                        switchable
                    />
                </div>
            </div>
        </MkBand>

        <!-- ─── A refusal ─────────────────────────────────────────────────── -->
        <MkBand
            id="refused"
            tone="ink"
        >
            <div class="mk-head">
                <p class="mk-ey mk-ey--mint">
                    When somebody is refused
                </p>
                <h2 class="mk-h2 mk-h2--on-dark mk-h2--narrow">
                    An owner can look at the app as that person before answering
                </h2>
                <p class="mk-lede mk-lede--on-dark">
                    A request for access is hard to judge from a path and a name. The owner can open the app and
                    see what a yes would show.
                </p>
            </div>
            <div class="mk-split mk-split--top">
                <ol class="mk-split__text answers">
                    <li
                        v-for="a in answers"
                        :key="a.title"
                    >
                        <h3 class="mk-item-title mk-item-title--on-dark">
                            {{ a.title }}
                        </h3>
                        <p class="mk-body mk-body--on-dark">
                            {{ a.body }}
                        </p>
                    </li>
                </ol>
                <div class="mk-split__media mk-split__media--wide">
                    <MarketingShot
                        name="access-broker-request-spot"
                        alt="An access request for Grafana, opened: the person's message, who asks and where from, the deny lists and the authorisation that were tested, a See it as them button, what the person did before, and the buttons Allow for a time, Allow for good and Reject."
                        caption="Before you answer a request, see who asks, what was tested, and the app as they would see it. Sample data."
                        :width="2400"
                        :height="2664"
                        switchable
                    />
                </div>
            </div>
        </MkBand>

        <!-- ─── The log ───────────────────────────────────────────────────── -->
        <MkBand id="log">
            <div class="mk-split">
                <div class="mk-split__text">
                    <p class="mk-ey">
                        The log
                    </p>
                    <h2 class="mk-h2">
                        The log shows who called and why they were let in or refused
                    </h2>
                    <p class="mk-body mk-body--lead">
                        Open a record to see the caller, the request, the authorisation that decided it and the
                        checks that ran. The log keeps the names of query fields without their values, and never
                        a token or a secret.
                    </p>
                    <p class="mk-body mk-body--lead">
                        For each person or service account there is also a page with 90 days of use: which apps,
                        when, from which countries and networks, and how they signed in. What is new in the last
                        seven days is at the top. Members see their own page.
                    </p>
                </div>
                <div class="mk-split__media mk-split__media--wide">
                    <MarketingShot
                        name="access-broker-logs-spot"
                        alt="Access logs with allowed and refused requests, and a Check the log button. One is opened: a service added an invoice through the Billing API, with the authorisation that decided, the vault entry that was attached, the address it came from, the answer, the record number and the hash."
                        caption="Each request is logged with what decided it. The log names the vault entry, never the secret. Sample data."
                        :width="2400"
                        :height="2252"
                        switchable
                    />
                </div>
            </div>
        </MkBand>

        <!-- ─── Lists ─────────────────────────────────────────────────────── -->
        <MkBand
            id="lists"
            flush
        >
            <div class="mk-split">
                <div class="mk-split__text">
                    <p class="mk-ey">
                        Lists
                    </p>
                    <h2 class="mk-h2">
                        Ready-made lists refuse known bad addresses before the sign-in
                    </h2>
                    <p class="mk-body mk-body--lead">
                        The Vulnesis lists of bad addresses and malware domains are on from the start, and so is
                        the list of Tor exit nodes. Others, such as VPN services and hosting networks, are off. An
                        off list of addresses shows how many of your requests it would have refused in the last
                        seven days, so you can see the effect before you turn it on.
                    </p>
                    <p class="mk-body mk-body--lead">
                        An allow list works the other way: once one is on, only callers from an address on an
                        allow list can sign in, and they still need an authorisation. You can add lists of your
                        own, by hand or from a feed.
                    </p>
                </div>
                <div class="mk-split__media mk-split__media--wide">
                    <MarketingShot
                        name="access-broker-deny-lists-spot"
                        alt="Deny lists: a check of one address that answers Refused, it is on Tor exit nodes. Below are three lists from Vulnesis that are on, six public lists with Tor on and the others off, and one list of the organisation's own. Each shows how many callers it refused or would refuse."
                        caption="See how many of your callers a list would refuse before you turn it on. Sample data."
                        :width="2400"
                        :height="2588"
                        switchable
                    />
                </div>
            </div>
        </MkBand>

        <!-- ─── As code ───────────────────────────────────────────────────── -->
        <MkBand
            id="as-code"
            tone="sand"
        >
            <div class="mk-split">
                <div class="mk-split__text">
                    <p class="mk-ey">
                        Settings as code
                    </p>
                    <h2 class="mk-h2">
                        Apps and authorisations can live in your repository
                    </h2>
                    <p class="mk-body mk-body--lead">
                        Write them as YAML for the Vulnesis CLI, or as Terraform. If you started in the console,
                        download what you have and go on from there. The console shows where the settings in use
                        differ from your code.
                    </p>
                    <p class="mk-body mk-body--lead">
                        With Drift protection on, approving a request for good writes no authorisation. You get
                        the lines to add to your code, and the request closes when that code is applied.
                    </p>
                    <a
                        :href="DOCS.platformIac"
                        target="_blank"
                        rel="noopener noreferrer"
                        class="mk-lk mk-lk--spaced"
                        @click="trackCta('docs_platform_iac')"
                    >Platform IaC docs</a>
                </div>
                <div class="mk-split__media">
                    <pre class="mk-term"><code># Contractors may look at everything and change nothing.
apiVersion: vulnetix.com/v1
kind: AccessRule
metadata:
  name: contractors-read-only
spec:
  effect: deny
  who:
    groups: [contractors]
  request:
    methods: [POST, PUT, PATCH, DELETE]</code></pre>
                </div>
            </div>
        </MkBand>

        <!-- ─── Limits ────────────────────────────────────────────────────── -->
        <MkBand id="limits">
            <div class="mk-head">
                <p class="mk-ey">
                    Limits
                </p>
                <h2 class="mk-h2 mk-h2--narrow">
                    What Access Broker does not do
                </h2>
            </div>
            <div class="rows">
                <div
                    v-for="l in limits"
                    :key="l.title"
                    class="rows__row"
                >
                    <h3 class="mk-item-title">
                        {{ l.title }}
                    </h3>
                    <p class="mk-body">
                        {{ l.body }}
                    </p>
                </div>
            </div>
        </MkBand>

        <!-- ─── Try it ────────────────────────────────────────────────────── -->
        <MkBand
            id="try"
            tone="sand"
        >
            <div class="mk-g2 try">
                <div>
                    <p class="mk-ey">
                        Try it
                    </p>
                    <h2 class="mk-h2 mk-h2--sm">
                        Connection check works before you add an app
                    </h2>
                    <p class="mk-body mk-body--lead">
                        Every organisation with Access Broker has Connection check from the first day. Open it
                        from My apps. It runs the checks that your own apps would get and shows what each one
                        found, from the lists to the log record. It sends nothing on to an app.
                    </p>
                </div>
                <div>
                    <p class="mk-ey">
                        Plans
                    </p>
                    <h2 class="mk-h2 mk-h2--sm">
                        Pro and Business add it, Enterprise includes it
                    </h2>
                    <p class="mk-body mk-body--lead">
                        On Pro and Business it is billed by active identity: a person or program that signed in
                        and was let through to an app at least once in the month. Refused requests and Connection
                        check do not count. Enterprise and self-hosted include it, and the self-hosted broker
                        comes with the next on-premises release.
                    </p>
                    <RouterLink
                        to="/pricing"
                        class="mk-lk mk-lk--spaced"
                        @click="trackCta('/pricing')"
                    >
                        See pricing
                    </RouterLink>
                </div>
            </div>
        </MkBand>

        <MkCta
            lede="See what each part does on the feature page, or ask us for a demo."
            location="article_access_broker_launch"
            secondary-text="Read the feature page"
            secondary-to="/features/access-broker"
        >
            <template #title>
                Put Access Broker in front of <em>one app</em>
            </template>
        </MkCta>
    </SeoPageLayout>
</template>

<style lang="scss" scoped>
@use "@styles/marketing" as mk;

@include mk.all;

// ── One request ────────────────────────────────────────
.flow {
    margin: 0;

    p { margin: 4px 0 0; font-size: 15px; line-height: 1.6; color: var(--vx-fg-muted); }
    strong { font-weight: 600; color: var(--vx-ink); }
    figcaption { margin: 12px 0 0; font-size: 14px; color: var(--vx-fg-muted); }
}

.flow__row {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto minmax(0, 2fr) auto minmax(0, 1fr);
    gap: 16px;
    align-items: center;

    @media (max-width: mk.$bp-md) { grid-template-columns: minmax(0, 1fr); }
}

.flow__end,
.flow__broker {
    padding: 22px;
    border-radius: 14px;
    background: var(--vx-white);
    border: 1px solid mk.$hair-soft;
}

.flow__end strong { display: block; margin-top: 8px; }

.flow__broker {
    border-top: 3px solid var(--vx-mint-strong);

    ol { display: grid; gap: 14px; margin: 14px 0 0; padding: 0; list-style: none; }
    li { display: grid; grid-template-columns: 32px minmax(0, 1fr); }
    p { margin-top: 0; }
}

.flow__num {
    font-family: mk.$display;
    font-size: 28px;
    line-height: 1;
    color: mk.$mint-on-light;
}

.flow__arrow {
    justify-self: center;
    color: mk.$mint-on-light;

    @media (max-width: mk.$bp-md) { transform: rotate(90deg); }
}

.flow .flow__no {
    margin-top: 16px;
    padding: 16px 22px;
    border-radius: 14px;
    border: 1px dashed mk.$hair;
}

// ── Ways to sign in ────────────────────────────────────
.ways {
    width: 100%;
    max-width: 960px;
    border-collapse: collapse;
    table-layout: fixed;
    font-size: 15px;
    line-height: 1.5;
    text-align: left;

    th, td { padding: 12px 16px 12px 0; vertical-align: top; border-bottom: 1px solid mk.$hair-soft; overflow-wrap: break-word; }
    th { font-weight: 600; color: var(--vx-ink); }
    td { color: var(--vx-fg-muted); }

    @media (max-width: mk.$bp-sm) {
        font-size: 14px;

        th, td { padding-right: 10px; }
    }
}

// ── From the question to the answer ────────────────────
.answers {
    display: grid;
    gap: 22px;
    margin: 0;
    padding: 0;
    list-style: none;

    li { padding-top: 16px; border-top: 1px solid var(--vx-hairline-on-dark); }
    .mk-body { margin-top: 6px; }
}

// ── Limits ─────────────────────────────────────────────
.rows {
    max-width: 960px;
    border-top: 1px solid mk.$hair-soft;
}

.rows__row {
    display: grid;
    grid-template-columns: minmax(0, 260px) minmax(0, 1fr);
    gap: 8px 32px;
    padding: 18px 0;
    border-bottom: 1px solid mk.$hair-soft;

    @media (max-width: mk.$bp-sm) { grid-template-columns: minmax(0, 1fr); }
}

.try { gap: 56px; }

.mk-term {
    margin: 0;

    // The site gives a bare <code> ink text, which cannot be read on this ground.
    code { padding: 0; font: inherit; color: inherit; background: none; }
}
</style>
