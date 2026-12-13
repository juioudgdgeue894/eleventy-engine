# Eleventy client site: shared conventions

Every client site runs on `@jacklamond/eleventy-engine`: the engine is the functional chassis
(SEO head, chrome, contact form, legal and framework pages, image pipeline, deploy gates) and each
site owns only its content and its bespoke visual layer. This file lives in the engine repo and is
synced to each site's `.engine/` on install; edit it there once and every site gets it on its next
engine bump.

Run `npm run dev` and use `http://localhost:8080`. Opening `_site/*.html` over `file://` breaks every
absolute path (`/css/style.css`), so it always looks broken.

## Site-owned files

Everything not on this list is synced from the engine on every `npm install` / build and is
gitignored, so edits to it are silently lost. To change shared markup, SEO, JS or the form handler,
change the engine and release a new version. This list is the one copy; site `CLAUDE.md` files and
the `new-site` skill point here.

- `src/_data/business.json`: all content (no client names, phones, addresses or copy in templates)
- `src/_data/towns.json`: service-area data for the `/[town]/` pages
- `src/css/user.css`: design tokens and any chrome re-light overrides (templates use
  `var(--token)` only, never hex or pixel radii)
- `src/index.njk`, custom pages under `src/`, site `*.11tydata.js` switches, `src/_headers`,
  `src/_redirects`
- `src/_includes/partials/<prefix>-*.njk` and `src/_includes/layouts/<prefix>-*.njk`: bespoke
  partials, carved out of `.gitignore` (recipe in `building-pages.md`)
- `src/images/` (raw-referenced), `src/photos/` (sources for `{% image %}`), `src/fonts/`
  (self-hosted; update `business.seo.preload_fonts`), `src/posts/`
- `wrangler.jsonc` (preview Worker, no custom domains) and `wrangler.production.jsonc` (routes and
  the `cf-build-gate && eleventy-engine-predeploy` build command). The build command makes every
  `wrangler deploy` build from clean and block a deploy with missing CSS or assets, so keep it.

## Gotchas

- **Async shortcodes vanish in chrome.** `{% image %}` or `{% preload_image %}` inside a
  layout-level include (a bespoke header/footer) renders the whole include as an empty string, with
  no build error. Use a pre-sized file in `src/images/` and a plain `<img>`.
- **`color-mix()` inside Tailwind brackets silently fails.** Define the shade as a token in
  `user.css` and reference that.
- **`.rounded-*` all resolve to `var(--radius-button)`.** Use `cd-rounded-img` for an element that
  needs `--radius-image` (e.g. a circle).
- **Forms that pass curl can fail in every browser.** Without `assets.run_worker_first: ["/api/*"]`
  in `wrangler.jsonc`, the asset layer answers browser posts (`Sec-Fetch-Mode: navigate`) with an
  empty 405 and the browser saves a 0-byte file called "contact". The sync blocks the build if it is
  missing. Test forms in a real browser or with `-H "Sec-Fetch-Mode: navigate"`.
- **Test emails go to form@jacklamond.co.uk, never the client.** Point `CONTACT_TO` there while
  testing; a Turnstile test sent before the secret propagates (30 to 60 s) is delivered for real.
- **Turnstile halves go together, widget first.** Deploy the widget HTML before setting
  `TURNSTILE_SECRET_KEY`: the secret without the widget rejects every human. A hand-rolled form that
  skips `contact-fields.njk` needs the widget block copied in, or enforcement breaks it.
- **Legal defaults can be wrong for the business.** The default terms are for appointment
  businesses; a cleaning site shipped through two sweeps with salon terms (Oct 2026). Read the
  rendered legal pages as text before launch.
- **Missing `alt` is a build error on purpose.** Pass `""` for decorative images.
- **`eleventyComputed` outranks synced front matter.** That is how a site switches off an engine
  page (`permalink: () => false` in `src/<page>.11tydata.js`) and owns its URLs.
- **Light themes need the chrome re-lit.** The synced chrome assumes dark; the standard override
  set is in `building-pages.md`. Those overrides are the one allowed use of `!important`.
- Jottacloud conflict copies (`*conflicted copy*`) are never built and are cleared from `_site`.
- The engine's old content partials (hero to cta, newsletter-form, booking-embed) are deprecated,
  unmaintained and go in v2.0.0. Build sections as site-owned partials instead.

## Non-negotiables

Sentence-case UI copy; measured WCAG AA contrast on every token pair (paired `--color-on-*` tokens
and `--color-error`); 44×44px tap targets (24px only for inline text links); one primary action per
screen; one `h1` per page; alt text on every image; visible focus states. Keep the built-in
compliance (cookie banner, skip link, focus ring, legal links, `data-cd-cookie-settings`, the
engine-version stamp): clients are UK businesses with PECR, GDPR and Equality Act duties.

## More detail, when you need it

In `.engine/docs/` (the engine repo's `docs/`):

- `business-json.md`: key blocks (`sections`, `newsletter`, `legal`, `contact.page`), the
  self-hiding sections
- `building-pages.md`: bespoke partials, chrome overrides and their contract, re-lighting, location
  pages, the lettered-variation workflow, file map, new pages, Eleventy notes
- `images-and-css.md`: the `{% image %}` shortcode, CSS rules, the shared mobile menu and its tokens
- `forms.md`: `/api/contact`, spam layers, Turnstile setup, the HQ synthetic form check, form deploy
  config
- `compliance.md`: cookies and consent, third-party scripts and CSP, legal pages, accessibility
  baseline, security headers, 404 and feed
- `launch-checklist.md`: pre-launch checks. For the full review use the `/sweep-site` skill
- `new-site-kickoff.md`: the prompt for starting a new bespoke site
