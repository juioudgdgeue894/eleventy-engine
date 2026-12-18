# Kickoff prompt: a new bespoke site

Paste (and fill in) this when asking Claude to build a new client site. Moved here from the jojoballoons.co.uk starter CLAUDE.md (Dec 2026).

> Create a new Eleventy client site for **<BUSINESS>** (<description, location, audience>)
> in `~/Jottacloud/40_Business/Clients/<Client>/Site/<domain>/`, scaffolded from `eleventy-client-starter` (copy only
> site-owned files; engine files arrive via sync on `npm install`; pin the latest engine
> tag). Read `.engine/CLAUDE.shared.md` after install — it governs everything.
>
> Keep the full engine chassis untouched (base layout, header/footer chrome,
> `contact-fields.njk` forms, framework pages, build config). The design is bespoke:
> **<describe or attach the design — mood, colours, type, spacing, corners>**. Express it
> as tokens in `user.css` first (paired `--color-on-*` for measured AA contrast, plus
> `--color-error`), then build the sections as site-owned `<prefix>-*.njk` partials
> composed in `index.njk` — all copy from `business.json`, tokens-only styling. If the
> theme is light, re-light the synced chrome per the shared conventions.
>
> Fill `business.json` completely (SEO block, geo, legal dates set today,
> `forms.provider: "cloudflare"`), write `towns.json` with genuinely local copy if the
> client serves an area, self-host fonts, generate branded favicon.svg/.ico,
> apple-touch-icon and a real 1200×630 og-default.jpg. Configure `wrangler.jsonc`
> (unique Worker name, `EMAIL` binding, contact vars, `run_worker_first: ["/api/*"]`).
>
> Quality gates before showing me: sentence-case UI copy, measured AA contrast, one h1
> per page, alt text everywhere; verify desktop + mobile + mobile menu + form error
> state (`/?error=1`) + a location page in a real browser; sweep built HTML for broken
> links; Lighthouse 95+/100/100/100. Do not deploy — show me the result first.
