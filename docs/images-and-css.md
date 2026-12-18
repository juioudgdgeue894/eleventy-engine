# Images and CSS

The `{% image %}` shortcode, CSS rules and the shared mobile menu. Read when adding images or styling.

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


### Blog prose typography

Post bodies render inside `class="prose"` in `post.njk`. Prose styles are hand-rolled in `user.css` (`.prose { ... }`) using design tokens, so they pick up the client's colours and radii automatically. No `@tailwindcss/typography` dependency required.
