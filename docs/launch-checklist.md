# Pre-launch checklist

Work through this before a site goes live. For the full audit use the `/sweep-site` skill (and `final-pass` for depth).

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
- [ ] Legal pages read end to end as text and true for THIS business (see Legal pages in `compliance.md`)
- [ ] CSP in `src/_headers` updated if third-party scripts were added
- [ ] Confirm `Strict-Transport-Security` is in `src/_headers` (verify on the live site after deployment)

Quality:
- [ ] Lighthouse (mobile): 95+ Performance, 100 Accessibility, Best Practices and SEO
- [ ] Check Core Web Vitals: LCP < 2.5 s, CLS < 0.1, INP < 200 ms
- [ ] Test keyboard-only navigation end to end
- [ ] Test with a screen reader (VoiceOver on Mac: Cmd+F5)
- [ ] Verify 404 page works at `/404` or by visiting a non-existent URL
- [ ] Check RSS feed renders at `/feed.xml`
