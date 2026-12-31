# marketing-site

The public website at https://www.vulnes.is: the home page, pricing, product and
feature pages, articles, comparisons, integration guides and the tool pages. It
is a static site built with Astro and served by GitHub Pages.

The signed-in product consoles are separate sites, each with its own repository
and host:

| Product | Host |
| --- | --- |
| Resolve | resolve.vulnes.is |
| Software Factory | factory.vulnes.is |
| Guardian | siem.vulnes.is |
| Package Firewall | package-firewall.vulnes.is |
| AI Firewall | ai-firewall.vulnes.is |
| Access Broker | access-broker.vulnes.is |

Account pages (sign-in, billing, members), the free Community pages (Lookup,
Exploit Database, Registry) and the vulnerability record pages (`/vdb/<id>`)
stay on www.vulnes.is and are answered by a Cloudflare Worker, not by this site.

## Layout

| Path | What it holds |
| --- | --- |
| `site/pages/[...path].astro` | One prerendered page per route. |
| `site/pages/404.astro` | The not-found page. It also draws the dated archive pages, which need live data. |
| `site/app/routes.ts` | Every page: its path and the Vue component that draws it. |
| `site/app/router.ts` | The router. A link to another host is written as its full address. |
| `site/app/SiteApp.vue` | The shell around every page. |
| `site/app/entry.ts` | What each page is given: icons, Vuetify, Pinia. |
| `site/app/prerender-dom.ts` | The document the pages read while they are prerendered. |
| `site/layouts/head.ts`, `shell.html` | The `<head>` of a page, from the standard head and `site/data/head.json`. |
| `site/data/head.json` | Title, description, share card and structured data per page. |
| `site/data/redirects.json` | Pages that moved. |
| `site/data/lastmod.json` | The sitemap date of each page. |
| `src/` | The pages and components themselves (Vue). |
| `src/url-map/` | Where every page of the old single site lives now. Links to consoles are built from it. |
| `public/` | Files served as they are. `CNAME` binds www.vulnes.is. |

## Adding or changing a page

1. Write or edit the Vue page under `src/pages/`.
2. For a new page, add its path to `site/app/routes.ts` and its title and
   description to `site/data/head.json`. Add its date to `site/data/lastmod.json`.
3. Link to a page of this site with its path (`/pricing`). Link to a console or
   an account page with the path it had on the old single site
   (`/resolve/findings`) through `<RouterLink>` or `urlFor()` from `@/url-map`;
   the build writes the full address (`https://resolve.vulnes.is/findings`).
4. `yarn test && yarn build`.

A page is prerendered: the HTML a crawler receives is the page. Code that needs
a real browser (a request, a timer, a measurement) belongs in `onMounted`. While
a page is prerendered no request is sent, so a page that loads data ships its
loading state and fills in once it is in the browser.

## Commands

| Command | What it does |
| --- | --- |
| `yarn dev` | Local server with reload. |
| `yarn test` | Unit tests. |
| `yarn build` | Prerenders every page into `dist/`, writes the sitemaps and checks content and links. |
| `yarn preview` | Serves `dist/`. |

## What the build checks

`scripts/check-links.mjs` fails the build when a page has no content of its own
or no `<h1>`, when a link points at a page that does not exist, or when a link
to a console is not written with its host.

## Deploying

A push to `main` runs `.github/workflows/pages.yml`: test, build, deploy to
GitHub Pages.

www.vulnes.is is proxied by Cloudflare with GitHub Pages as its origin. These
are not part of this repository and are answered before a request reaches Pages:

- The Worker's paths on www.vulnes.is: `/api/*`, `/tea/*`, `/insights/*`,
  `/share/*`, `/keys/*`, `/vdb/*`, `/vuln/*`, `/registry*`, `/rules-registry*`,
  `/call`, `/cli-login-code`, `/resolve/*` (account and Community pages),
  `/belai-builtins/*`, `/sitemap-data.xml` and the dated archive pages
  (`/articles/patch-tuesday/<date>`, `/articles/<vendor>-archive/<month>`).
- Permanent redirects from the old `/resolve/<page>` addresses to the consoles.
- Permanent redirects for renamed images (`/pix.svg` to `/strix.svg` and the
  other owl drawings), which a static host cannot answer.

GitHub Pages cannot answer a 301. A page that moved (`site/data/redirects.json`)
is a small page that sends the browser on and names the new address as canonical.

## Sitemaps

`/sitemap.xml` is an index of `/sitemap-pages.xml` (this build) and
`/sitemap-data.xml` (the Worker: vulnerability records, registry items, dated
archive pages).

## Licence

Copyright Vulnesis. All rights reserved. No licence is granted to copy, change
or republish the copy, designs, images or code in this repository. Report a
security problem to security@vulnes.is, not in a pull request.
