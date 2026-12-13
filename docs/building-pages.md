# Building pages on the engine chassis

Recipes for bespoke sections, chrome, location pages and variations. Read when building or restyling a page.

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
  (see the functional contract in `forms.md`)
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
                            newsletter-form, booking-embed - are deprecated, see the top of this file)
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


## Eleventy notes

- Collections: `posts` is auto-built from `src/posts/*.md`.
- All pages in `collections.all` are included in `sitemap.xml` unless they have `eleventyExcludeFromCollections: true` in frontmatter.
- Internal tool pages (component library, variation previews) should use `layout: layouts/bare.njk`, `eleventyExcludeFromCollections: true`, and `noindex: true`.
- Custom filters available in templates: `currentYear`, `readableDate`, `isoDate`, `pluck`.
- Flowbite JS is copied from `node_modules` at build time — no CDN dependency at runtime.
- Node version is pinned to ≥22 in `package.json → engines` and `.nvmrc`. Run `nvm use` before installing dependencies on a new machine.
- RSS/Atom feed is at `/feed.xml` — the `<link rel="alternate">` in `base.njk` allows browsers and readers to auto-discover it.
