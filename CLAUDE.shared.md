# 11ty Client Site — Shared Conventions

Shared operating rules for every Eleventy client site built from the master template. This file
is the single source of truth for these conventions — it lives in the engine repo
(`~/Jottacloud/40_Business/Templates/eleventy-engine/`), is synced to each site's `.engine/` folder on
install, and each project pulls it in with an `@import` line in its own `CLAUDE.md`. Edit it here once and every linked project gets the update.

---

## Dev server

Always run `npm run dev` and open `http://localhost:8080`. Never open `_site/*.html` directly via Finder or file:// — absolute paths like `/css/style.css` break under the file protocol.

```
npm run dev       # starts Tailwind watcher + Eleventy with live reload
npm run build     # one-shot production build
```

---

## Single sources of truth — edit these, nothing else

| What | File |
|---|---|
| All business/client data | `src/_data/business.json` |
| All design tokens (colours, fonts, spacing, radii) | `src/css/user.css` |

**Never hardcode client names, phone numbers, addresses, or any business content in templates.** Every piece of content must come from `{{ business.* }}` variables.

**Never hardcode hex colours or pixel values for radii/spacing in templates.** Always reference a CSS custom property: `var(--color-primary)`, `var(--radius-button)`, etc. In Tailwind utility classes use the arbitrary value syntax: `bg-[var(--color-primary)]`, `hover:bg-[var(--color-primary-dark)]`.

### Key `business.json` blocks

**`sections` object** — controls headings, eyebrows, intro text, and CTA labels for every major section. Update these instead of editing `.njk` files:
```json
"sections": {
  "hero": { "cta_primary_label": "...", "cta_primary_href": "...", "cta_secondary_label": "...", "cta_secondary_href": "..." },
  "services": { "eyebrow": "...", "heading": "...", "intro": "..." },
  "work": { "eyebrow": "...", "heading": "...", "intro": "..." },
  "about": { "eyebrow": "..." },
  "pricing": { "eyebrow": "...", "heading": "...", "intro": "..." },
  "contact": { "heading": "...", "intro": "..." }
}
```

**`newsletter` object** — controls the footer newsletter form and the standalone `newsletter-form.njk` partial. The `consent_text` may contain HTML (e.g. a link to the Privacy Policy):
```json
"newsletter": {
  "heading": "Stay in the loop",
  "intro": "One email a month. No spam, unsubscribe any time.",
  "consent_text": "By subscribing you agree to our <a href=\"/privacy-policy/\">Privacy Policy</a> ..."
}
```

**`legal` object** — full list of fields:
- `company_number`, `vat_number`, `ico_number`, `place_of_registration` — Companies Act / GDPR mandatory disclosures
- `registered_name` — the registered company name for the footer disclosure (e.g. "Mòrachd Ltd"); falls back to `business_name`
- `registered_address_same` / `registered_address` — set `false` + fill address if different from trading address
- `accessibility_reviewed` — ISO date, used in Accessibility Statement (update annually)
- `privacy_updated` — ISO date, shown in Privacy Policy "Last updated" line
- `terms_updated` — ISO date, shown in Terms "Last updated" line

**`contact.page`** — path of the contact page (default `/contact/`), used as `contactPoint.url` in the LocalBusiness JSON-LD. Set it when the site's contact page lives elsewhere (e.g. `/contact-us/`, `/#contact`).

Optional schema fields (`address.line1`, `address.postcode`, `contact.email`, `seo.price_range`, `description`) can be left out: the JSON-LD falls back to empty strings instead of breaking.

Build output: Jottacloud conflict copies (`*conflicted copy*`) are never built and are cleared from `_site` before every build.

---

## Site-owned files (the only files a site edits)

Everything else in a site is synced from the engine on `npm install` and gitignored. This list
is the one copy: site `CLAUDE.md` files and the `new-site` skill point here.

- `src/_data/business.json` - all content (SEO block, geo, legal, forms, `contact.page` if the
  contact page isn't `/contact/`, `legal.registered_name` for a Ltd company)
- `src/_data/towns.json` - service-area data driving the `/[town]/` pages
- `src/css/user.css` - design tokens + any chrome re-light overrides
- `src/index.njk` - homepage composition
- `src/_includes/partials/<prefix>-*.njk` (and `src/_includes/layouts/<prefix>-*.njk`) - bespoke
  partials, carved out of `.gitignore` (see *Site-owned section partials* below); the sync never
  touches them
- custom pages under `src/`, site `*.11tydata.js` switches, `src/_headers`, `src/_redirects`
- `src/images/` (raw-referenced assets), `src/photos/` (sources for `{% image %}`), `src/fonts/`
  (self-hosted; update `business.seo.preload_fonts`), `src/posts/`
- `wrangler.jsonc` (the preview Worker, no custom domains) and `wrangler.production.jsonc`
  (production: routes + the `cf-build-gate && eleventy-engine-predeploy` build command) - Worker
  names, `EMAIL` binding, contact vars. From engine v1.23.0 every `wrangler deploy` builds `_site`
  from clean and blocks the upload if CSS or any linked local asset is missing; never remove the
  build command. `npm run deploy:production` also checks the live site afterwards (README, Deploys).

**Never edit synced files** (the engine's files in `src/_includes/`, `src/components.njk`,
framework pages, `worker/`, `functions/`, `.engine/`). They are overwritten on every sync. To
change shared markup, SEO or JS, change the engine and release a new version.

---

## Building pages — bespoke design on the engine chassis

The engine is the **functional chassis**; each site's visual layer is bespoke. The primary
workflow is: design the site (e.g. a claude.ai/design handoff), then implement it as
**site-owned section partials** on top of the engine shell. The engine's old content
partials (hero, services, work, about, pricing, testimonials, faq, gallery, team, stats,
statement, cta, newsletter-form, booking-embed, tools-strip) are **deprecated** — they are
kept only so pinned sites keep building, are no longer maintained, render on no production
page, and will be removed in v2.0.0. Do not build new pages with them.

**What every site must still inherit from the chassis (never rebuild these):**

- `layouts/base.njk` — SEO head, JSON-LD, cookie banner, form enhancement script, skip link
- `header.njk`, `footer.njk` and the other chrome partials (restyle via user.css, don't fork —
  see *Bespoke chrome* below for when CSS genuinely isn't enough)
- Contact forms: your own layout, but the fields come from
  `{% include "partials/contact-fields.njk" %}` inside a `POST /api/contact` form
  (see *Custom contact forms — the functional contract* below)
- Framework pages: blog, legal, 404, thanks, sitemap, robots, feed, locations
- The `{% image %}` shortcode, filters, and the tokens-only styling rule

### Site-owned section partials

Build each bespoke section as `src/_includes/partials/<prefix>-*.njk` (pick a short site
prefix, e.g. `jl-`). The sync only overwrites engine-named files, so these survive every
engine bump. Carve them out of `.gitignore` (order matters):

```
src/_includes/**
!src/_includes/partials/
!src/_includes/partials/<prefix>-*.njk
```

Compose them in `index.njk`. All copy from `business.json`; all colours/spacing from
`user.css` tokens — never hardcode content or hex values in templates.

### Bespoke chrome (header/footer overrides)

When a design needs different header or footer *markup* — a mega menu, a two-tier
masthead — CSS restyling isn't enough. Point `business.json → chrome` at site-owned
partials and `base.njk` includes them instead of the engine chrome:

```json
"chrome": { "header": "partials/mo-header.njk", "footer": "partials/mo-footer.njk" }
```

(Either key alone is fine.) The override is a `<prefix>-*.njk` partial like any other,
so it survives every sync. **The functional contract still applies** — a bespoke header
must keep: the sticky/landmark semantics (`<header>` + `<nav aria-label>`), a mobile
menu driven by Flowbite's `data-collapse-toggle`/`aria-controls`/`aria-expanded` on a
`#mobile-menu` panel (the shared mobile-menu component in `input.css` styles it), the
`aria-label`led hamburger, 44×44px tap targets, visible focus states, and all copy from
`business.json`. Any dropdown/mega panel must open on `:focus-within` as well as hover,
so it's keyboard-reachable. A bespoke footer must keep the legal links, the
`data-cd-cookie-settings` trigger, the disclosure block, and the engine-version stamp.

**Gotcha — no async shortcodes in chrome partials.** Chrome overrides render as
layout-level includes, and an async shortcode (`{% image %}`, `{% preload_image %}`)
inside a layout-level `{% include %}` makes the whole include render as an empty
string — silently, with no build error. If the header/footer needs an image (e.g. a
mega-menu feature card), pre-size the asset into `src/images/` (raw passthrough) and
use a plain `<img src="/images/…" width height loading="lazy">` instead.

### Re-lighting the synced chrome (light themes)

The synced chrome assumes a dark theme (hardcoded `text-white`, `border-white/10`,
`text-gray-400`). A light-themed site re-lights it from `user.css` with overrides —
the standard set:

```css
header.sticky { background: ... !important; border-bottom-color: var(--color-border) !important; }
header.sticky .text-white { color: var(--color-heading-text) !important; }
main .text-white, footer .text-white { color: var(--color-heading-text) !important; }
main .hover\:text-white:hover { color: var(--color-heading-text) !important; }
main .group:hover [class*="group-hover:text-white"] { color: var(--color-heading-text) !important; }
main [class*="border-white"], footer [class*="border-white"] { border-color: var(--color-border) !important; }
main .text-gray-400, footer .text-gray-400 { color: var(--color-muted, #6f6f6f) !important; }
```

plus the `--color-menu-*` tokens for the mobile menu and a light `.cd-btn-outline`.
These re-light overrides are the one allowed use of `!important` (`/sweep` knows this).
Reference implementation: `~/Jottacloud/40_Business/Clients/At Home Hearing/Site/athomehearing.co.uk/src/css/user.css`
(RELIGHT block).

### Bespoke location pages

The synced `locations.njk` renders a neutral, token-styled default (below). To give
location pages the site's bespoke design instead, disable it with a site-owned
`src/locations.11tydata.js`:

```js
module.exports = { eleventyComputed: { permalink: () => false } };
```

(eleventyComputed outranks the synced front matter), then own the same URLs from a
site page that paginates `towns` and reuses your `<prefix>-*.njk` partials. Keep
`eleventyExcludeFromCollections: true` — sitemap.njk already lists every town URL.

### Non-negotiables even when fully bespoke

Sentence-case UI copy; measured WCAG AA contrast on every token pair (define paired
`--color-on-*` tokens and `--color-error`); 44×44px tap targets (24px is the WCAG floor, for
inline text links only); one primary action per
screen; exactly one `h1` per page; alt text on every image; visible focus states.

---

## Variation workflow

When the user asks to "see options" or "show me variations" for a section (Jack picks by letter and may mix):

1. Create lettered variant files next to your site-owned partials: `src/_includes/partials/<prefix>-hero-a.njk`, `-b.njk`, `-c.njk`, etc.
2. Create a flat preview page (e.g. `src/hero-variations.njk`) that includes all variants, labelled A, B, C, with `permalink: hero-variations.html` and `eleventyExcludeFromCollections: true` in frontmatter.
3. Present the options at `http://localhost:8080/hero-variations.html` (or a `client-preview` link for a client).
4. Once the user picks one (or a mix), put it into the site-owned partial (`<prefix>-hero.njk`), then delete the variant files and preview page.

---

## File map

```
src/
  _data/
    business.json         ← ALL client data lives here
  _includes/
    layouts/
      base.njk            ← full site shell (head, SEO, schema, header, footer)
      bare.njk            ← minimal shell for internal tool pages (no nav/footer)
      post.njk            ← blog post layout, chains to base.njk
    partials/             ← synced from the engine package (the content partials - hero to cta,
                            newsletter-form, booking-embed - are deprecated, see *Building pages*)
      header.njk          ← sticky nav + utility bar (desktop + Flowbite mobile menu; styled by the shared mobile-menu component in input.css)
      hero.njk            ← page hero section (CTAs from business.sections.hero)
      services.njk        ← services grid (heading/intro from business.sections.services)
      work.njk            ← portfolio / case studies (heading/intro from business.sections.work)
      stats.njk           ← stat band
      pricing.njk         ← pricing cards (heading/intro from business.sections.pricing)
      about.njk           ← about section (eyebrow from business.sections.about)
      team.njk            ← team grid (self-guards: hidden if business.team is empty)
      testimonials.njk    ← carousel with ARIA labels on controls and star ratings
      faq.njk             ← accordion (self-guards: hidden if business.faq is empty)
      gallery.njk         ← image grid (self-guards: hidden if business.gallery is empty)
      booking-embed.njk   ← third-party booking widget (self-guards on business.booking.enabled)
      cta.njk             ← call-to-action banner
      contact-form.njk    ← contact form (Cloudflare Email Sending via /api/contact, or Netlify legacy; honeypot, visible labels, GDPR notice)
      newsletter-form.njk ← standalone newsletter block (data from business.newsletter.*)
      footer.njk          ← site footer (newsletter, columns, contact, legal disclosure)
      announcement.njk    ← top bar (self-guards on business.announcement.enabled)
      utility-bar.njk     ← desktop-only top strip: address/email/phone + social icon chips (self-guards on business.utility_bar.enabled; themable via --color-utility-bar / --color-utility-bar-on)
      mobile-cta.njk      ← fixed bottom bar, mobile only
      cookie-banner.njk   ← PECR cookie consent with focus trap (auto-included in base.njk)
      schema.njk          ← JSON-LD structured data (included in base.njk head)
      credit.njk          ← "Built by" credit line in footer
  css/
    user.css              ← design tokens + .prose blog styles
    input.css             ← @import user.css, @tailwind directives, then the shared mobile-menu component
  images/
    favicon.svg           ← replace with client's SVG favicon
    og-default.jpg        ← 1200×630 social share image (replace with real branded image)
    apple-touch-icon.png  ← 180×180 PNG for iOS home screen (replace with real logo)
  posts/                  ← markdown blog posts
  index.njk               ← homepage
  blog.njk                ← blog listing
  404.njk                 ← branded 404 page (served by the Worker's `not_found_handling: "404-page"`)
  feed.njk                ← Atom RSS feed at /feed.xml
  components.njk          ← component library (synced from the engine; internal, noindex)
  sitemap.njk             ← sitemap.xml
  robots.njk              ← robots.txt
```

---

## Adding a new page

1. Create `src/page-name.njk` with `layout: layouts/base.njk` in frontmatter.
2. Set `title` and `description` in frontmatter (used for `<title>` and meta description).
3. Build the page body using includes from `_includes/partials/` or inline component markup.
4. Add the page to `business.json → nav` if it should appear in the navigation.

---

## Conditional sections

Several partials self-guard — they render nothing if the relevant data is empty or disabled:

- `team.njk` — hidden when `business.team` is empty
- `faq.njk` — hidden when `business.faq` is empty
- `gallery.njk` — hidden when `business.gallery` is empty
- `announcement.njk` — hidden when `business.announcement.enabled` is false
- `utility-bar.njk` — hidden when `business.utility_bar.enabled` is false (desktop-only strip above the header: address, email, phone toggled by `show_address` / `show_email` / `show_phone`; social chips from `business.social` — icons: facebook, instagram, x, tiktok, youtube, linkedin)
- `booking-embed.njk` — hidden when `business.booking.enabled` is false

You can safely include all of these in `index.njk` unconditionally; just leave the relevant data field empty or false in `business.json` to hide them.

---

## Image shortcode

All images in templates and blog posts should use the `{% image %}` shortcode instead of raw `<img>` tags. It automatically generates WebP and JPEG versions at three widths (480, 800, 1200 px), writes a correct `srcset`, and sets `loading="lazy"` and `decoding="async"`.

**Where to put source files:**
- **Photos used via `{% image %}` → `src/photos/`** (preferred). This folder is *not* passthrough-copied, so the full-res originals never ship to the build — only the optimised WebP/JPEG output does. This keeps deploys lean.
- **Raw-referenced assets → `src/images/`** (favicon, `og-default.jpg`, apple-touch-icon, any file you link by a literal `/images/...` URL or CSS `url()`). Everything in `src/images/` ships as-is.
- The shortcode resolves `src/photos/` first, then falls back to `src/images/` — so existing sites keep working, but new photos should go in `src/photos/`.

**Drop the source file into `src/photos/` (or `src/images/`), then:**

```njk
{# Basic usage — sizes defaults to "100vw" #}
{% image "photo.jpg", "Alt text describing the image" %}

{# With a sizes hint for responsive layouts #}
{% image "team-photo.jpg", "Jane Smith", "(min-width: 768px) 25vw, 50vw" %}

{# With a sizes hint and a CSS class on the <img> #}
{% image "hero.jpg", "City skyline", "100vw", "cd-rounded-img object-cover" %}

{# Above-the-fold images (hero, etc.) — pass "eager" to avoid LCP penalty #}
{% image "hero.jpg", "City skyline", "50vw", "h-full w-full object-cover", "eager" %}
```

**In Markdown blog posts**, the shortcode works inline but must be wrapped in `{% raw %}...{% endraw %}` inside *code examples only* (to prevent Nunjucks executing the example literally):

```
{% raw %}{% image "my-photo.jpg", "Description" %}{% endraw %}
```

**Passing an empty alt** (`""`) is valid for purely decorative images (screen readers skip them). Omitting alt entirely throws a build error — intentional.

**Generated output** is a `<picture>` element with `<source type="image/webp">` and an `<img>` fallback. The `<picture>` element is `display: block` (set in `user.css`) so Tailwind sizing utilities on the parent work as expected.

**team.njk** uses the shortcode automatically when `business.team[n].photo` is a non-empty filename. Leave it blank to show the gradient placeholder.

---

## CSS rules

- `user.css` is imported first in `input.css`, before `@tailwind` directives, so custom properties are always available to Tailwind.
- Corner radii are globally overridden in `user.css` — `.rounded-*` classes all resolve to `var(--radius-button)`. To exempt an element (e.g. a circular image), add the class `cd-rounded-img` instead, which uses `var(--radius-image)`.
- Never use `color-mix()` inside Tailwind arbitrary value brackets — it silently fails. Always define pre-computed shade variables in `user.css` (e.g. `--color-primary-light`) and reference those.
- Production CSS: the starter's `tailwind.config.js` skips the deprecated content partials and (outside `npm run dev`) `components.njk`, which roughly cuts a quarter of the CSS. Older sites can copy that `content` list, after checking that none of their pages include those partials.
- The mobile CTA bar is an `<aside aria-label="Quick contact">`, so it sits in a landmark. A site replacing it should do the same.
- Common layout helpers defined in `user.css`: `.cd-container`, `.cd-section`, `.cd-btn`, `.cd-btn-primary`, `.cd-btn-outline`, `.cd-btn-light`.

### Mobile menu (shared component, in `input.css`)

The Flowbite mobile menu is styled by a shared component at the bottom of `input.css` (synced — do not edit per-site). It gives every site:
- a **borderless hamburger that morphs into an ×** (drawn with pseudo-elements; the engine's `<svg>` glyph is hidden),
- a **full-width drop panel that animates** open/closed with **no flash** (driven by the panel's own `hidden` class + `max-height`/`opacity`, so it needs no `:has()` and never flips `display`),
- generous tap targets, hairline dividers, and a full-width CTA pill.

It is **fully themed from tokens** — override any of these in the site's `user.css` to restyle it:

| Token | Controls | Default |
|---|---|---|
| `--color-menu-surface` | panel background | `--color-bg` |
| `--color-menu-on` | link text colour | `--color-body-text` |
| `--color-menu-divider` | hairline between links | `--color-border` |

Link hover uses `--color-primary`; the hamburger bars use `currentColor` (the button's themed text colour). On the dark default theme it adapts automatically. A **light-themed** site that wants a dark menu just sets `--color-menu-surface`/`--color-menu-on`/`--color-menu-divider` to dark values (and, if its header is transparent over a hero, darkens the header bar itself when `[data-collapse-toggle][aria-expanded="true"]`).

---

## Pre-launch checklist

Assets:
- [ ] Replace `src/images/favicon.svg` with client's real favicon
- [ ] Add `src/images/favicon.ico` (raster, e.g. 32–64px) — Safari uses this; it won't render an SVG favicon that wraps a raster image. Emitted at root `/favicon.ico`.
- [ ] Replace `src/images/og-default.jpg` with a real branded 1200×630 social share image
- [ ] Replace `src/images/apple-touch-icon.png` with a real 180×180 PNG logo
- [ ] Swap all placeholder portfolio images in `business.json → portfolio`
- [ ] If blog posts have featured images, add them to `src/images/`

Business data:
- [ ] All `business.json → legal` fields filled (company number, place of registration, VAT if applicable, ICO if applicable)
- [ ] `legal.privacy_updated` set to today's date (shown in Privacy Policy)
- [ ] `legal.terms_updated` set to today's date (shown in Terms & Conditions)
- [ ] `legal.accessibility_reviewed` updated to today's date
- [ ] Update `business.newsletter.*` with client's actual newsletter heading and consent text
- [ ] Set `business.announcement.enabled: false` if no announcement is needed
- [ ] Set `business.booking.enabled: false` if no booking widget

Forms:
- [ ] `EMAIL` binding and `CONTACT_TO` / `CONTACT_FROM` set in both Wrangler files; `CONTACT_FROM` on the onboarded domain
- [ ] Test form submission end to end in a real browser, with `CONTACT_TO` pointed at form@jacklamond.co.uk while testing
- [ ] If using a third-party form processor, add their domain to the CSP in `src/_headers` and list them in the Privacy Policy data table

Compliance:
- [ ] Privacy Policy cookie table updated if analytics were added (set `business.cookies.analytics` so the consent banner appears)
- [ ] Legal pages read end to end as text and true for THIS business (see Legal pages)
- [ ] CSP in `src/_headers` updated if third-party scripts were added
- [ ] Confirm `Strict-Transport-Security` is in `src/_headers` (verify on the live site after deployment)

Quality:
- [ ] Lighthouse (mobile): 95+ Performance, 100 Accessibility, Best Practices and SEO
- [ ] Check Core Web Vitals: LCP < 2.5 s, CLS < 0.1, INP < 200 ms
- [ ] Test keyboard-only navigation end to end
- [ ] Test with a screen reader (VoiceOver on Mac: Cmd+F5)
- [ ] Verify 404 page works at `/404` or by visiting a non-existent URL
- [ ] Check RSS feed renders at `/feed.xml`

---

## UK compliance — what's built in

Every site built from this template includes the following by default. Do not remove them.

### Cookie consent (PECR)
`src/_includes/partials/cookie-banner.njk` is included in `base.njk` automatically. It only renders when the site declares cookies that need consent: `business.cookies.analytics` and/or `business.cookies.marketing` (cookie names, listed in the privacy policy's table). Essential cookies and Cloudflare Web Analytics (cookieless) need no consent under PECR, so a site with neither has **no banner**, and its `data-cd-cookie-settings` links go to `/privacy-policy/#cookies` instead. When it does render, it:
- Shows on first visit; stores choice in `localStorage` under key `cd-cookie-consent` (`'all'` or `'essential'`).
- Has equal-weight Accept / Essential-only buttons (ICO requirement — rejecting must be as easy as accepting).
- The "Cookie Settings" link in the footer re-opens the banner via `data-cd-cookie-settings` attribute — do not replace this with a plain href.
- Non-essential scripts (analytics, pixels) must check `localStorage.getItem('cd-cookie-consent') === 'all'` before loading. Do not load them unconditionally.

### Third-party scripts & Content Security Policy
A comment block in `base.njk` (just above the Flowbite script tag) shows the required pattern for conditional script loading. When adding analytics or marketing tools for a client:

1. Wrap the snippet: `if (localStorage.getItem('cd-cookie-consent') === 'all') { /* snippet */ }`
2. Update the cookie table in `src/privacy-policy.njk` to list the new cookies.
3. Add any new external domains to the `Content-Security-Policy` in `src/_headers`. Examples:
   - Google Analytics 4: add `https://www.googletagmanager.com https://www.google-analytics.com` to `script-src` and `connect-src`
   - Hotjar: add `https://static.hotjar.com https://script.hotjar.com` to `script-src`, and `https://*.hotjar.com` to `connect-src` and `frame-src`
   - Crisp chat: add `https://client.crisp.chat` to `script-src` and `connect-src`

### Legal pages
| Page | URL | Notes |
|---|---|---|
| Privacy Policy | `/privacy-policy/` | UK GDPR. The default adapts to consent cookies, Cloudflare Web Analytics (`seo.cf_beacon_token`) and a newsletter (`newsletter.enabled: true`, only when a signup form really renders). Replace it entirely with `legal.privacy_sections` |
| Terms & Conditions | `/terms/` | The default is written for **appointment businesses** (bookings, patch tests, age limits). Any other kind of business needs `legal.terms_sections`. The client should have a solicitor review |
| Accessibility Statement | `/accessibility/` | WCAG 2.2 AA. Known limitations only list what applies (booking widget, blog posts); the escalation route is EASS. Replace it entirely with `legal.accessibility_sections` |

`legal.privacy_sections`, `legal.terms_sections` and `legal.accessibility_sections` are arrays of `{h, id?, p: [], ul: [], p2: []}` (`p` before the list, `p2` after). Privacy and accessibility strings may contain links (rendered unescaped). Terms strings are escaped.

**Read the rendered legal pages as text before launch.** They must name the legal entity, describe what this site really collects and who receives it (form copies, email provider, host), and claim no cookies, sign-ups or features it doesn't have. On 26 Oct 2026 a commercial cleaning site went through two sweeps with salon terms.

These pages are linked from the "Legal" column in the footer. Do not remove those links.

### `business.json → legal`
Fill in for every client:
- `company_number` — required by Companies Act 2006 for Ltd companies
- `vat_number` — required if VAT registered
- `ico_number` — required if the site collects personal data (contact forms, analytics)
- `place_of_registration` — "Scotland", "England and Wales", or "Northern Ireland" (Companies Trading Disclosures Regulations 2008)
- `registered_address_same` — set `false` and fill in `registered_address` if different from trading address

### Accessibility baseline (WCAG 2.2 AA)
The template targets WCAG 2.2 Level AA (Equality Act 2010 duty to make reasonable adjustments). Built-in:
- Skip-to-content link (`.cd-skip-link`) — do not remove
- `:focus-visible` keyboard ring in `user.css` — do not remove
- `<main id="main-content">` as the skip link target — do not remove
- `scroll-padding-top` on `html` prevents sticky header from obscuring focused elements (WCAG 2.4.11)
- `prefers-reduced-motion` media query suppresses all transitions/animations for users who need it
- `--color-on-*` token system ensures text-on-background contrast is always explicit; update both tokens together when changing a palette colour
- Cookie banner has `role="dialog"`, `aria-modal="true"`, focus trap, and returns focus to the trigger on close
- Carousel prev/next buttons have `aria-label`; star ratings use `role="img"` with an `aria-label`
- Mobile nav has `aria-label="Mobile navigation"`; hamburger button has `aria-label="Open navigation menu"`
- External links (`target="_blank"`) include `<span class="sr-only"> (opens in new tab)</span>`
- Contact form uses visible labels (not just `sr-only`) and `autocomplete` attributes
- When adding new interactive components, ensure they are keyboard-reachable, have visible focus styles, and meet the 44×44px tap target (24×24px, WCAG 2.5.8, is the floor for inline text links only)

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

### 404 page

`src/404.njk` generates `_site/404.html`. The Worker serves it for unmatched routes through `"not_found_handling": "404-page"` in `wrangler.jsonc` / `wrangler.production.jsonc`.

### RSS / Atom feed

`src/feed.njk` generates `/feed.xml` — an Atom feed of all blog posts. The feed link is auto-included in `<head>` via `base.njk`, except when `business.blog.enabled` is `false`. Browsers and feed readers discover it automatically.

### Blog prose typography

Post bodies render inside `class="prose"` in `post.njk`. Prose styles are hand-rolled in `user.css` (`.prose { ... }`) using design tokens, so they pick up the client's colours and radii automatically. No `@tailwindcss/typography` dependency required.

### Security headers
`src/_headers` (copied to `_site/_headers`, read by Cloudflare's static assets) sets security headers for every response. Any `netlify.toml` / `vercel.json` left in an older site is not used on Cloudflare:
- `Strict-Transport-Security: max-age=63072000; includeSubDomains; preload` — enforces HTTPS; note that HSTS only works over HTTPS, so it's a no-op until the domain is live with SSL
- `X-Frame-Options: SAMEORIGIN` — prevents clickjacking
- `X-Content-Type-Options: nosniff` — prevents MIME-sniffing
- `Referrer-Policy: strict-origin-when-cross-origin`
- `Permissions-Policy` — camera, mic, geolocation, payment all off by default
- `Content-Security-Policy` — restricts script/style/image sources; update if you add third-party scripts (analytics, chat widgets, etc.)

---

## Eleventy notes

- Collections: `posts` is auto-built from `src/posts/*.md`.
- All pages in `collections.all` are included in `sitemap.xml` unless they have `eleventyExcludeFromCollections: true` in frontmatter.
- Internal tool pages (component library, variation previews) should use `layout: layouts/bare.njk`, `eleventyExcludeFromCollections: true`, and `noindex: true`.
- Custom filters available in templates: `currentYear`, `readableDate`, `isoDate`, `pluck`.
- Flowbite JS is copied from `node_modules` at build time — no CDN dependency at runtime.
- Node version is pinned to ≥22 in `package.json → engines` and `.nvmrc`. Run `nvm use` before installing dependencies on a new machine.
- RSS/Atom feed is at `/feed.xml` — the `<link rel="alternate">` in `base.njk` allows browsers and readers to auto-discover it.
