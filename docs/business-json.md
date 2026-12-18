# business.json reference

Where the content fields live and what they do. Loaded from the shared conventions (`.engine/CLAUDE.shared.md`) when you edit `business.json`.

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


## Conditional sections

Several partials self-guard — they render nothing if the relevant data is empty or disabled:

- `team.njk` — hidden when `business.team` is empty
- `faq.njk` — hidden when `business.faq` is empty
- `gallery.njk` — hidden when `business.gallery` is empty
- `announcement.njk` — hidden when `business.announcement.enabled` is false
- `utility-bar.njk` — hidden when `business.utility_bar.enabled` is false (desktop-only strip above the header: address, email, phone toggled by `show_address` / `show_email` / `show_phone`; social chips from `business.social` — icons: facebook, instagram, x, tiktok, youtube, linkedin)
- `booking-embed.njk` — hidden when `business.booking.enabled` is false

You can safely include all of these in `index.njk` unconditionally; just leave the relevant data field empty or false in `business.json` to hide them.


### `business.json → legal`
Fill in for every client:
- `company_number` — required by Companies Act 2006 for Ltd companies
- `vat_number` — required if VAT registered
- `ico_number` — required if the site collects personal data (contact forms, analytics)
- `place_of_registration` — "Scotland", "England and Wales", or "Northern Ireland" (Companies Trading Disclosures Regulations 2008)
- `registered_address_same` — set `false` and fill in `registered_address` if different from trading address
