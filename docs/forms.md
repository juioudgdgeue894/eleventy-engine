# Contact and newsletter forms

How `/api/contact` works, the spam layers, Turnstile, the HQ synthetic check and form deploy config. Read before touching a form, its Worker vars or Turnstile.

### Contact and newsletter forms

`contact-form.njk` is driven by **`business.forms.provider`** (default `"cloudflare"`):

- **`"cloudflare"`** (default) — the form POSTs to `/api/contact`, which the site's Worker
  (`worker/index.js`, synced from the engine; the fleet default) hands to the shared handler.
  Legacy Pages projects use the synced `functions/api/contact.js` instead. It sends the
  enquiry via **Cloudflare Email Sending** (`env.EMAIL.send`) and needs, per Worker:
  - a **`send_email` binding named `EMAIL`**,
  - env vars **`CONTACT_TO`** (recipient) and **`CONTACT_FROM`** (verified sender on an
    onboarded domain, e.g. `"Site Name <noreply@yourdomain.com>"`),
  - the account on the **Workers Paid plan** and the sender domain **onboarded to
    Cloudflare Email Service**. See https://developers.cloudflare.com/email-service/.

  The Function honours the honeypot (`bot-field`) and 303-redirects to `/thanks/` on
  success, so it works without JavaScript.

  **Spam protection** (layered, all in the shared handler):
  - **Honeypot** — hidden `bot-field`; if filled, the submission is silently dropped.
  - **Link filter** (on by default) — a URL or link-shortener path anywhere in the name
    or message is silently dropped (pretend-success, logged to the Worker/Pages
    real-time logs as `contact: dropped link-spam…`). Legit enquiries to a local
    business almost never contain links; if a site's customers genuinely do paste
    URLs, set the **`CONTACT_ALLOW_LINKS`** env var to any value to disable it.
  - **Bare-domain filter** (on by default, v1.25.0) — a web address written without
    http/www (e.g. "add it here: touristroam.com", on a common TLD, outside an email
    address) marks the enquiry suspect. It is **held back from the client** and sent
    only to `CONTACT_ARCHIVE` (form@jacklamond.co.uk) with `[Filtered]` in the subject,
    so a real enquiry is never lost: forward it on if it's genuine. Added Dec 2026
    for "Tourist" catalogue spam that was passing Turnstile and the honeypot.
    `CONTACT_ALLOW_LINKS` turns this off too. The monitor's probes skip it.
  - **Cloudflare Turnstile** (per site; enabled on the whole fleet since July 2026)
    — the strongest layer, free, and usually invisible to humans. **Preferred setup:
    `npm run launch:platform -- <domain>`** from the engine repo automates all of it
    (creates the managed widget, writes the site key into `business.json`, and —
    once the live site renders the widget — sets the worker secret). Manual steps,
    for reference or when the script's credentials are missing:
    1. Cloudflare dashboard → Turnstile → create a widget for the site's hostname
       (mode: Managed). Copy the **site key** and **secret key**.
    2. Put the site key in `business.json`: `"forms": { "turnstile_site_key": "0x…" }`
       (optional `"turnstile_theme": "light"`, default `dark`) — this renders the
       widget in `contact-form.njk`.
    3. Set **`TURNSTILE_SECRET_KEY`** on the Pages/Worker project (as a **secret**,
       not a plain-text var) — this makes `/api/contact` verify the token.
    Both halves are required together: the widget without the secret blocks nothing,
    and the secret without the widget rejects every human — always deploy the
    widget-rendering HTML **before** setting the secret. If the site sends a
    `Content-Security-Policy`, allow `https://challenges.cloudflare.com` in
    `script-src` and `frame-src`. Bespoke forms that POST to `/api/contact` without
    including `partials/contact-fields.njk` must add the widget block from that
    partial by hand, or enforcement breaks them. Verification fails open on
    siteverify network errors so a Cloudflare blip never costs a lead.
    **Testing rule: ANY Turnstile test that can deliver an email must only ever
    land at form@jacklamond.co.uk — never the client's inbox.** A test POST that
    arrives before the secret has propagated (~30–60 s) is delivered to
    `CONTACT_TO` for real, so temporarily point `CONTACT_TO` at
    form@jacklamond.co.uk while testing enforcement, then restore it.

  **Synthetic daily form check (Jack HQ monitor).** With the
  **`CONTACT_TEST_SECRET`** env var set on the Pages/Worker project (same shared
  secret as the dashboard's `check-forms` function), a request whose
  `X-Contact-Test` header matches runs `/api/contact` in test mode:
  - **GET** answers `{"test":true,"turnstile":…}` — the monitor's capability
    check. Sites without the secret (or on an older engine) answer the normal
    302, which tells the monitor **not** to probe (its POST would otherwise be
    delivered to the client as a real enquiry).
  - **POST** (delivery probe) runs the real pipeline — validation, spam layers,
    `EMAIL.send` — but skips Turnstile (the monitor is a bot; the secret is its
    authentication) and delivers to `CONTACT_TEST_TO` (default
    form@jacklamond.co.uk, **never** the client) with a
    `[TEST hostname] Synthetic form check` subject. Answers JSON, no redirect.
  - **POST with `X-Contact-Test-Mode: turnstile`** verifies the deliberately
    invalid token for real and reports `enforced` / `not-configured` /
    `not-enforced` / `unreachable` — never sends an email in any branch, so
    even the fail-open path can't leak a test to the client.
  Results light up the dashboard's Systems page (green/amber/red per site) and
  failures land in Open Loops + the alert email.

- **`"netlify"`** (legacy, for sites still on Netlify) — renders the old Netlify Forms
  markup (`data-netlify`, `data-netlify-honeypot`, hidden `form-name`). Set this in
  `business.json` until the site is migrated to Cloudflare, otherwise the form will
  POST to `/api/contact`, which Netlify won't handle.

**Custom (site-owned) contact forms — the functional contract.** The engine is the single
source of truth for form *function*; sites own only the *design*. A bespoke form must:

- POST to `/api/contact` (this is also what the base.njk enhancement script keys off);
- include the shared fields via `{% include "partials/contact-fields.njk" %}` wherever
  possible — it renders the honeypot, visibly-labelled inputs with autocomplete, the
  error notice, the Turnstile hook and the guarded submit button, all token-styled so it
  adapts to the site's theme;
- if the markup truly must be hand-rolled, it must still contain: the `bot-field`
  honeypot, **visible** labels (never placeholder-only), `autocomplete` attributes, a
  `data-cd-form-error` notice element, and a `data-cd-submit` submit button. The
  base.njk script (shipped on every page) provides the error reveal and double-submit
  guard either way, and injects a plain fallback notice into any `/api/contact` form
  that lacks one. Define `--color-error` in `user.css` to colour error text.

The contact form is same-origin (`form-action 'self'` already allows `/api/contact`), so no
CSP change is needed. For any third-party processor instead, add its domain to
`Content-Security-Policy` (connect-src) in your host's headers and list it in the Privacy
Policy data table.

Newsletter forms (footer and `newsletter-form.njk`) include a **required consent checkbox** for UK PECR compliance. Heading, intro text, and checkbox label all come from `business.newsletter.*`.

**Deploying with Cloudflare Email Sending.** The `/api/contact` handler ships two ways from
the engine so it works on either Cloudflare host shape:
- **Worker with static assets** (the fleet default: `wrangler.jsonc` is the preview Worker,
  `wrangler.production.jsonc` production, deployed as Jack's deploy rules say) — the engine
  syncs `worker/index.js`, which serves the built `_site` via the `ASSETS` binding and routes
  `POST /api/contact` to the shared handler. The site adds a **`wrangler.jsonc`** (site-owned)
  with `main: "worker/index.js"`, `assets.directory: "./_site"`, `send_email: [{ name: "EMAIL" }]`,
  `vars: { CONTACT_TO, CONTACT_FROM }`, and — **required** — `assets.run_worker_first: ["/api/*"]`.
  Without `run_worker_first`, the asset layer intercepts browser form submissions (requests
  carrying `Sec-Fetch-Mode: navigate`) and answers `POST /api/contact` with an empty 405 before
  the Worker runs; browsers save that as a 0-byte download named "contact". curl and `fetch()`
  don't send that header, so API-level tests pass while every real-browser submission fails —
  always test forms with a real browser or with `-H "Sec-Fetch-Mode: navigate"`.
- **Cloudflare Pages** (legacy sites only) — the synced `functions/api/contact.js` runs automatically; set the
  `EMAIL` binding and `CONTACT_TO`/`CONTACT_FROM` vars on the Pages project.

Both require the account on the **Workers Paid plan** and the sender domain **onboarded to
Cloudflare Email Service** (`CONTACT_FROM` must be on that domain).
