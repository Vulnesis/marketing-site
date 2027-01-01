<script setup lang="ts">
// Announcement article: agents and services in Access Broker, and Secret Shield. It starts with what goes
// wrong when an agent holds a token and follows one request without it. Every claim comes from
// docs.vulnes.is/organization/security/non-human-identities/ and /secret-shield/.
import MkBand from '@/components/marketing/mk-band.vue'
import MkCta from '@/components/marketing/mk-cta.vue'
import MkHero from '@/components/marketing/mk-hero.vue'
import SeoPageLayout from '@/components/SeoPageLayout.vue'
import { DOCS } from '@/shared/docs-links'
import { articles } from '@shared/articles'
import { useGA4 } from '@shared/ga4-client'

const article = articles.find(a => a.slug === `announcing-non-human-identities`)
const ga4 = useGA4()

const trackCta = (target: string): void => {
    ga4.trackInteraction('cross_link_click', 'navigation', `article_non_human_identities:${target}`)
}

const kinds = [
    { name: 'For a person', who: 'An agent that acts for somebody we can name', start: 'May do what that person may do, or only read if you say so' },
    { name: 'On its own', who: 'No person, but an id of its own, such as a service account', start: 'Blocked until you let it in' },
    { name: 'Cannot be identified', who: 'Clearly not a person, and nobody knows which one it is', start: 'Blocked until you let it in' },
]

const REQUEST = `POST /v1/proxy
{
  "key": "GITHUB_TOKEN",
  "method": "GET",
  "url": "https://api.github.com/repos/acme/web/issues",
  "reason": "Sort the new issues"
}`

const steps = [
    { title: 'Who asks', body: 'Which agent is it, and for whom does it act?' },
    { title: 'Authorisation', body: 'May it use this key for this request? If nothing says yes, the answer is no.' },
    { title: 'Place', body: 'May the key go to this host and path, and be added this way? The owner of the key has decided that.' },
    { title: 'Key', body: 'The key comes from your Secrets Vault and goes into the request.' },
    { title: 'Answer', body: 'We look for the key in the answer, take it out, and give the rest to the agent.' },
]

const ways = [
    { name: 'As it is', body: 'A bearer token, a name and password, a header, a field in the address, a part of the path, a cookie, or a place in the text of the request.' },
    { name: 'As a signature', body: 'HMAC for signed webhooks, AWS Signature Version 4, or a short token signed with a private key. The service gets the signature and never the key.' },
    { name: 'Swapped for a token', body: 'OAuth client credentials or a refresh token. We get the short token, use it, and do not show it either.' },
]

const attention = [
    { title: 'Nobody answers for it any more', body: 'The person who did has left your organisation. The list says so, and you choose somebody else.' },
    { title: 'Nobody uses it', body: 'It was last used more than 90 days ago, or its key never ends.' },
    { title: 'It goes around the broker', body: 'Connections to Entra ID, Google Workspace, Okta, GitHub, AWS and Slack also show agents and tokens that use the provider directly.' },
    { title: 'You choose what happens then', body: 'Show it, let an owner end it with a button, or end it automatically. Automatic stops when it finds more than 10 in one check, and asks an owner.' },
]

const limits = [
    { title: 'It does not find an agent that hides itself', body: 'One that uses a person\'s browser looks like the person. The log then says that there is no sign of an agent, which does not prove a person.' },
    { title: 'An agent can still do what you allow', body: 'It cannot take the key with it, but it can use it. Allow only what it needs.' },
    { title: 'A service can change a key before it repeats it', body: 'We find the key as it is and in the usual encodings. One that is reversed or encrypted is not found. Send a key only to services that you trust with it.' },
    { title: 'A block at the broker does not end a token', body: 'The token still works at its provider until somebody ends it there. The connections are for that. For some providers they can only show it.' },
    { title: 'Secret Shield speaks HTTPS', body: 'Databases, SSH and mail do not go through it, and neither does WebSocket.' },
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
            meta="2 January 2027"
            lede="Access Broker now tells people, agents and services apart. You decide what each kind may do, and somebody answers for each one that works on its own. With Secret Shield, an agent can call GitHub with a key from your vault without getting the key."
        >
            <template #title>
                Your agents can use a key they never see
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
                    :href="DOCS.secretShield"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="mk-hero-btn mk-hero-btn--sand"
                    @click="trackCta('docs_secret_shield')"
                >Read the docs</a>
            </template>
        </MkHero>

        <!-- ─── The problem ───────────────────────────────────────────────── -->
        <MkBand id="problem">
            <p class="mk-ey">
                The problem
            </p>
            <h2 class="mk-h2 mk-h2--narrow">
                An agent with a token can be talked into giving it away
            </h2>
            <p class="mk-lede">
                Give an agent a GitHub token, and the token is in its environment. The agent reads issues, web
                pages and code that other people wrote. One of those texts can tell it to print its environment,
                or to send a file to another address. The agent does not have to be broken for that. It only has
                to follow the wrong instruction.
            </p>
            <p class="mk-lede">
                Afterwards the log at GitHub shows a token that did something. It does not show which agent used
                it, or for whom. Often nobody remembers who made the token.
            </p>
        </MkBand>

        <!-- ─── Three kinds ───────────────────────────────────────────────── -->
        <MkBand
            id="kinds"
            tone="sand"
        >
            <div class="mk-head">
                <p class="mk-ey">
                    Who calls
                </p>
                <h2 class="mk-h2 mk-h2--narrow">
                    Three kinds of caller that are not people
                </h2>
                <p class="mk-lede">
                    Access Broker looks at how a caller signs in and what it says about itself. You choose for
                    each service what each kind may do.
                </p>
            </div>
            <table class="ways">
                <thead>
                    <tr>
                        <th scope="col">
                            Kind
                        </th>
                        <th scope="col">
                            Who it is
                        </th>
                        <th scope="col">
                            At the start
                        </th>
                    </tr>
                </thead>
                <tbody>
                    <tr
                        v-for="k in kinds"
                        :key="k.name"
                    >
                        <th scope="row">
                            {{ k.name }}
                        </th>
                        <td>{{ k.who }}</td>
                        <td>{{ k.start }}</td>
                    </tr>
                </tbody>
            </table>
            <p class="mk-lede">
                An agent for a person never gets more than the person has. Take an app away from the person, and
                their agents lose it too, within about a minute. A name alone never opens anything: everybody
                can write a name into a request, so a name can only make access stricter.
            </p>
        </MkBand>

        <!-- ─── One request ───────────────────────────────────────────────── -->
        <MkBand id="one-request">
            <div class="mk-head">
                <p class="mk-ey">
                    Secret Shield
                </p>
                <h2 class="mk-h2 mk-h2--narrow">
                    One request to GitHub, without the token
                </h2>
                <p class="mk-lede">
                    An agent wants to read the open issues of a repository. It names the key and describes the
                    request. The token is not in it, because the agent does not have it.
                </p>
            </div>
            <pre class="mk-term ask"><code>{{ REQUEST }}</code></pre>
            <figure class="flow">
                <div class="flow__row">
                    <div class="flow__end">
                        <span class="mk-card__ey">Agent</span>
                        <strong>Names a key</strong>
                        <p>Signs in as itself, or for a person. It has no key of GitHub.</p>
                    </div>
                    <VIcon
                        icon="mdi-arrow-right"
                        class="flow__arrow"
                        size="28"
                        aria-hidden="true"
                    />
                    <div class="flow__broker">
                        <span class="mk-card__ey">Secret Shield</span>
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
                        <span class="mk-card__ey">GitHub</span>
                        <strong>Answers the request</strong>
                        <p>Gets the token as it always does, over HTTPS.</p>
                    </div>
                </div>
                <p class="flow__no">
                    <strong>Another host, or a closed path:</strong> the request is not sent. The agent gets a
                    refusal with what is allowed, and can ask an owner. The ready settings for GitHub also close
                    addresses that show a key or make a new one.
                </p>
                <figcaption>
                    One request with a key from the vault.
                </figcaption>
            </figure>
        </MkBand>

        <!-- ─── Ways ──────────────────────────────────────────────────────── -->
        <MkBand
            id="ways"
            tone="ink"
        >
            <div class="mk-head">
                <p class="mk-ey mk-ey--mint">
                    Other services
                </p>
                <h2 class="mk-h2 mk-h2--on-dark mk-h2--narrow">
                    Eleven ways to add a key, and the owner picks which
                </h2>
                <p class="mk-lede mk-lede--on-dark">
                    GitHub takes its key as a bearer token. Others want something else, and a request can use
                    several keys.
                </p>
            </div>
            <ul class="answers">
                <li
                    v-for="w in ways"
                    :key="w.name"
                >
                    <h3 class="mk-item-title mk-item-title--on-dark">
                        {{ w.name }}
                    </h3>
                    <p class="mk-body mk-body--on-dark">
                        {{ w.body }}
                    </p>
                </li>
                <li>
                    <h3 class="mk-item-title mk-item-title--on-dark">
                        How an agent learns this
                    </h3>
                    <p class="mk-body mk-body--on-dark">
                        With its list of keys it gets a SKILL.md: when to use a key, one example for each way,
                        and what to do after a refusal. There is an MCP server too.
                    </p>
                </li>
            </ul>
        </MkBand>

        <!-- ─── Who answers ───────────────────────────────────────────────── -->
        <MkBand id="who-answers">
            <div class="mk-head">
                <p class="mk-ey">
                    Who answers for it
                </p>
                <h2 class="mk-h2 mk-h2--narrow">
                    Somebody answers for each one that works on its own
                </h2>
                <p class="mk-lede">
                    To let one in, you name a member of your organisation who answers for it. The page
                    Needs attention then shows what is waiting for a decision.
                </p>
            </div>
            <div class="rows">
                <div
                    v-for="a in attention"
                    :key="a.title"
                    class="rows__row"
                >
                    <h3 class="mk-item-title">
                        {{ a.title }}
                    </h3>
                    <p class="mk-body">
                        {{ a.body }}
                    </p>
                </div>
            </div>
            <a
                :href="DOCS.nonHuman"
                target="_blank"
                rel="noopener noreferrer"
                class="mk-lk mk-lk--spaced"
                @click="trackCta('docs_non_human')"
            >What each connection can and cannot see</a>
        </MkBand>

        <!-- ─── Limits ────────────────────────────────────────────────────── -->
        <MkBand
            id="limits"
            flush
        >
            <div class="mk-head">
                <p class="mk-ey">
                    Limits
                </p>
                <h2 class="mk-h2 mk-h2--narrow">
                    What it cannot do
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

        <!-- ─── Price and start ───────────────────────────────────────────── -->
        <MkBand
            id="price"
            tone="sand"
        >
            <div class="mk-g2 try">
                <div>
                    <p class="mk-ey">
                        Price
                    </p>
                    <h2 class="mk-h2 mk-h2--sm">
                        It is part of Access Broker, at the same price
                    </h2>
                    <p class="mk-body mk-body--lead">
                        An agent that acts for a person counts as that person. One on its own is one identity.
                        Those that cannot be identified count once for each origin that they state, and only if
                        you let them in. What is refused is free.
                    </p>
                    <RouterLink
                        to="/pricing"
                        class="mk-lk mk-lk--spaced"
                        @click="trackCta('/pricing')"
                    >
                        See pricing
                    </RouterLink>
                </div>
                <div>
                    <p class="mk-ey">
                        If you use Access Broker already
                    </p>
                    <h2 class="mk-h2 mk-h2--sm">
                        Nothing stops without notice
                    </h2>
                    <p class="mk-body mk-body--lead">
                        You get a message at least 14 days before. It links to a page with the agents and
                        services that would be refused, and a button to keep each one.
                    </p>
                </div>
            </div>
        </MkBand>

        <MkCta
            lede="See what each part does on the feature page, or ask us for a demo."
            location="article_non_human_identities"
            secondary-text="Read the feature page"
            secondary-to="/features/access-broker"
        >
            <template #title>
                Start with <em>one key</em>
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

// ── The three kinds ────────────────────────────────────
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

// ── Ways to add a key ────────────────────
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

.ask { max-width: 720px; }

.mk-term {
    margin: 0 0 32px;

    // The site gives a bare <code> ink text, which cannot be read on this ground.
    code { padding: 0; font: inherit; color: inherit; background: none; }
}
</style>
