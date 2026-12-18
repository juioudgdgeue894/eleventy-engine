# UK compliance, legal pages and headers

What every site has built in (PECR, GDPR, WCAG 2.2 AA, security headers). Read when adding scripts, analytics, cookies or editing legal pages.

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


### 404 page

`src/404.njk` generates `_site/404.html`. The Worker serves it for unmatched routes through `"not_found_handling": "404-page"` in `wrangler.jsonc` / `wrangler.production.jsonc`.

### RSS / Atom feed

`src/feed.njk` generates `/feed.xml` — an Atom feed of all blog posts. The feed link is auto-included in `<head>` via `base.njk`, except when `business.blog.enabled` is `false`. Browsers and feed readers discover it automatically.


### Security headers
`src/_headers` (copied to `_site/_headers`, read by Cloudflare's static assets) sets security headers for every response. Any `netlify.toml` / `vercel.json` left in an older site is not used on Cloudflare:
- `Strict-Transport-Security: max-age=63072000; includeSubDomains; preload` — enforces HTTPS; note that HSTS only works over HTTPS, so it's a no-op until the domain is live with SSL
- `X-Frame-Options: SAMEORIGIN` — prevents clickjacking
- `X-Content-Type-Options: nosniff` — prevents MIME-sniffing
- `Referrer-Policy: strict-origin-when-cross-origin`
- `Permissions-Policy` — camera, mic, geolocation, payment all off by default
- `Content-Security-Policy` — restricts script/style/image sources; update if you add third-party scripts (analytics, chat widgets, etc.)
