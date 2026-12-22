# Notes for agents

Read README.md first. Rules that are easy to break:

- This repository is public. Nothing internal goes in it: no credentials, no
  customer names, no internal hostnames.
- `src/` keeps the layout and import aliases of the single-page app it came
  from (`@/`, `@shared/`, `@core/`, `@layouts/`, `@images/`, `@styles/`). Astro's
  own files are in `site/`.
- Every page is prerendered with a stand-in document
  (`site/app/prerender-dom.ts`). A page must render without a request finishing.
- Never write a console address by hand. Use the old path with `<RouterLink>`
  or `urlFor()`; `src/url-map/table.ts` is the one place addresses are kept. It
  is a copy of the table in the private `console-kit` repository: change both.
- The mobile menu is a `<Teleport to="body">` that is closed at prerender.
  `site/layouts/Base.astro` writes its empty markers at the start of `<body>`.
  A second teleport to `body` that is open at prerender needs the same care.
- Prism's language files extend a global that `src/lib/prism-core.ts` sets. They
  stay in one browser chunk with it (`scripts/chunks.mjs`).
- `yarn build` must pass: it is the link and content check as well as the build.
- Copy rules: no em-dashes, plain claims only, and every claim a page makes has
  to be true of the product today.
