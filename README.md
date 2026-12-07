# @jacklamond/eleventy-engine

The shared **engine** behind every client website — the brains that stay the same across sites.
Improve SEO/CSS/JS/components here once, publish a new version, and bump each site to it when ready.

## What's in here

| | |
|---|---|
| `eleventy.js` | Eleventy config as a plugin — shortcodes (`image`), filters, collections, passthrough, dir layout. A site's `.eleventy.js` is just `module.exports = require("@jacklamond/eleventy-engine/eleventy")`. |
| `tailwind-preset.js` | Shared Tailwind theme + Flowbite plugin. |
| `_includes/` | Layouts (`base`, `bare`, `post`) + all partials (the component library). |
| `pages/` | Framework pages every site gets: 404, blog, feed, sitemap, robots, components catalog, legal pages, locations, thanks. |
| `css/input.css` | Imports the site's `user.css`, then the Tailwind layers. |
| `bin/sync.mjs` | `eleventy-engine-sync` — materialises the above into a consuming site. |
| `bin/predeploy.mjs`, `bin/check-live.mjs`, `bin/deploy-production.mjs` | Deploy safety (see Deploys). |

## How a site consumes it

A client site depends on this package and runs `eleventy-engine-sync` on `postinstall` / `prebuild`
(see the `eleventy-client-starter`). The sync copies layouts, partials, framework pages, the CSS
mechanism file, Functions and Worker into the site. Those copies are
**gitignored** in the site repo — so the site only ever commits its own content, and always rebuilds
against the engine version pinned in its `package.json`. The same sync runs on every build.

## Private install (from 7 Dec 2026)

This repo is private. Sites install it from the GitHub API tarball of a tag, with a fine-grained
token that can only read this repo's contents:

- Mac: the token sits in the user `~/.npmrc` as `//api.github.com/:_authToken=...` (set it with
  `npm config set "//api.github.com/:_authToken" "$(pbpaste)"` after copying it; never commit it).
- GitHub Actions: each site repo has an `ENGINE_TOKEN` secret, and its workflows run
  `npm config set "//api.github.com/:_authToken" "$ENGINE_TOKEN"` before `npm ci`.

Without the token the install fails with a 404. The site conventions file is no longer part of
this package; it lives only in Jack's Drive.

## Deploys (from v1.23.0)

Every Worker deploy builds first and checks its output, whatever path it takes:

- `wrangler.production.jsonc` (and the preview `wrangler.jsonc`) set
  `build.command` to `node scripts/cf-build-gate.mjs && npx eleventy-engine-predeploy`
  (preview: just `npx eleventy-engine-predeploy`). Wrangler runs it before any upload, so
  `npm run deploy:production`, a manual `npx wrangler deploy --config wrangler.production.jsonc`
  and the GitHub Actions workflow all get a clean build.
- `eleventy-engine-predeploy`: empties `_site` (keeps the `_site/images` cache), runs
  `npm run build`, then blocks the deploy if `index.html` or a non-empty `css/style.css` is
  missing, or any built page links a local stylesheet, script, preload, icon, manifest, share
  image or `<img>` that is not in `_site`.
- `eleventy-engine-deploy-production` (a site's `npm run deploy:production`): main-only gate,
  notes the live version id, deploys, then runs the live check.
- `eleventy-engine-check-live [url]`: homepage plus 4 sitemap pages; every asset must be 200
  with the right content-type. Retries for 3 minutes, then exits 1 with the rollback command.
  Turnstile's `api.js` (302 to a versioned file) and the Cloudflare beacon are allow-listed.
  Also the last step of each site's Deploy production workflow.

**Site-owned (the only things that change per client):** `business.json`, `towns.json`, `user.css`,
`index.njk` + custom pages, `images/`, `fonts/`, `posts/`.
**Engine-owned (synced, never edited in the site):** everything else.

## Releasing a new version

Make the change here, then run **one command**:

```sh
npm run release -- patch -m "fix collapsed menu bar"
# or: npm run release -- minor -m "new pricing component"
# or: npm run release -- 1.8.0 -m "..."
```

`release` (see `bin/release.mjs`) bumps `version`, commits the working tree, creates `vX.Y.Z` and
**pushes the tag** to origin (sites install from the tag tarball at
`https://api.github.com/repos/juioudgdgeue894/eleventy-engine/tarball/vX.Y.Z` — plain HTTPS, no SSH;
avoid the `github:owner/repo#tag` shorthand, which resolves to git+ssh). The repo is **private**, so
npm needs a read-only token for `api.github.com` (see *Private install*). It then bumps **every consuming site's** `package.json` to
the new tag and runs `npm install` (re-syncing them).

It does **not** commit/push the sites — review each, then commit + push (and confirm each site's
`origin` is its own repo, not the shared starter). Options:

- `--sites a,b` — only roll out to these sites (default: all)
- `--engine-only` — publish the tag, touch no sites
- `--dry-run` — print the plan, change nothing

Releases via **tags**, not the `main` branch (the branch can lag origin; only the tag matters).
For local iteration without releasing, use `npm run sync:all` instead (see *Local development*).

## Local development (fast loop)

To iterate on the engine and see it across **every** site immediately — no version
bump, no tag, no `npm install`:

```sh
# from the engine repo, after editing any shared file:
npm run sync:all
```

This pushes the **local** engine's shared files (`_includes/`, `pages/`, `css/input.css`)
straight into the `src/` of every sibling directory that depends on the
engine (auto-discovered). Synced files are gitignored in the sites, so this never dirties their
git trees — it's purely local preview. Limit to specific sites with
`npm run sync:all -- example.co.uk another-site.co.uk`.

If a site's dev server (`npm run dev`) is already running, its watcher rebuilds on the spot.

**Caveat:** a site's own `predev`/`prebuild`/`postinstall` hooks run the sync from its
*installed* (pinned tarball) version. So if you **restart** a site's dev server, it re-syncs the
released version and overwrites the local preview — just re-run `npm run sync:all`, or keep the
dev server running while you iterate. `sync:all` is for preview; production still uses the
pinned tag (see *Releasing a new version*).

## Platform setup for a live site (launch:platform)

After a site is deployed (ship-site), one command wires up the platform layer:

```sh
npm run launch:platform -- newdomain.com     # or --all-sites
```

Idempotent per domain: Cloudflare Always Use HTTPS + www→apex redirect rule +
Web Analytics, a Turnstile widget for the contact form (site key written into
the site's `business.json`, `TURNSTILE_SECRET_KEY` set on the worker), Google
Search Console (DNS-TXT verification, co-owner delegation, property +
sitemap), Bing Webmaster (add, CNAME verify, sitemap) and an IndexNow ping.
Credentials live in the gitignored `.env` — `.env.example` documents each one
and where to get it. Steps with missing credentials skip cleanly; re-run any
time. Provider quirks: Web Analytics site creation has no API-token
permission and Turnstile widget management isn't in the scoped token either
(both use the Global API Key vars); Web Analytics is a manual install only:
the script turns edge auto-injection off and writes the RUM `site_token`
(never the `site_tag`) to `business.seo.cf_beacon_token`, which base.njk
emits (a token is accepted only by the endpoint matching its mode, so edge +
markup beacons together fail with a CORS error); Bing's CNAME verification can lag DNS by
30+ minutes — just re-run.

Turnstile lands in two runs by design: the first writes the site key into
`business.json` (commit, rebuild, deploy), and the re-run sets the worker
secret once the live site renders the widget — enforcing the secret against
HTML without the widget would reject every human. The CSP in the site's
`src/_headers` must allow `https://challenges.cloudflare.com` in `script-src`
and `frame-src` (the script flags this). Bespoke forms that POST to
`/api/contact` without including `partials/contact-fields.njk` need the
widget block from that partial added by hand.

Every build appends an engine block to `_site/_redirects` and `_site/_headers`
(after the site's own `src/_redirects` / `src/_headers` lines, which win):
301s from each page's no-slash URL and `/index.html` to the trailing-slash URL
(the Workers asset layer would otherwise answer 307), and `X-Robots-Tag: noindex`
on `*.jacklamond.workers.dev` only, so preview Workers stay out of Google.

After content deploys (new pages, edited copy) ping IndexNow so Bing and the
IndexNow-connected AI engines recrawl in minutes:

```sh
node bin/indexnow-ping.mjs <domain>          # all sitemap URLs
node bin/indexnow-ping.mjs <domain> <url>…   # just the changed pages
```

Sites serve the required `/<key>.txt` when `business.seo.indexnow_key` is set
(same value as `INDEXNOW_KEY` in `.env`). Google ignores IndexNow — it
follows the submitted sitemap on its own cadence.

## Notes / gotchas

- **`content` lives in the site's `tailwind.config.js`, not this preset.** Tailwind resolves content
  globs relative to the active config and does not reliably inherit them from a preset, so each site
  declares `content: ["./src/**/*.{njk,html,md,js}", "./node_modules/flowbite/**/*.js"]`.
- **`setUseGitIgnore(false)`** is set in `eleventy.js` because the synced framework pages are
  gitignored in the site repo; without it Eleventy would skip them.
- Engine deps (`@11ty/eleventy`, `eleventy-img`, `flowbite`, `tailwindcss`, `concurrently`) are
  regular `dependencies`, so a site gets them transitively — its own `package.json` only needs this
  one package. `postcss` is listed only as a security floor: it lifts the copy Tailwind uses past
  patched advisories, because a site's existing lockfile would otherwise keep the old one.
