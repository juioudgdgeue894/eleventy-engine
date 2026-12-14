const path = require("path");
const fs = require("fs");
// eleventy-img v7 is ESM-only; require() returns its namespace, so take the
// default export (the queueing Image function with generateHTML attached).
const Image = require("@11ty/eleventy-img").default;

// Pages CMS (and some editors) store image fields as "/name.jpg",
// "src/photos/name.jpg", or a full URL path. The shortcode always wants a
// bare filename under src/photos or src/images.
function normalizeImageSrc(src) {
  if (src == null || src === "") return src;
  let s = String(src).trim();
  // Drop query/hash if a URL-ish value sneaks in.
  s = s.split("?")[0].split("#")[0];
  // Absolute site paths and repo-relative folders → basename.
  s = s.replace(/^\/+/, "");
  s = s.replace(/^(?:src\/)?(?:photos|images)\//i, "");
  // Any remaining path segments → final filename only.
  s = s.split("/").filter(Boolean).pop() || s;
  return s;
}

function resolveImageInput(src) {
  const name = normalizeImageSrc(src);
  // Resolve from src/photos first — that folder is NOT passthrough-copied, so the
  // full-res originals never ship (only the optimised output below does). Falls
  // back to src/images for backward compatibility with existing sites.
  return (
    [`./src/photos/${name}`, `./src/images/${name}`].find((p) => fs.existsSync(p)) ||
    `./src/images/${name}`
  );
}

// {% image "filename.jpg", "Alt text" %}
// {% image "filename.jpg", "Alt text", "(min-width:640px) 50vw, 100vw" %}
// {% image "filename.jpg", "Alt text", "100vw", "cd-rounded-img object-cover" %}
// Source files live in src/photos/ (preferred) or src/images/.
// Outputs WebP + JPEG across phone → retina desktop widths. Cap is 2400 so a
// full-bleed hero on a 2x 1200 CSS-px display stays sharp; eleventy-img will not
// upscale past the source pixel width.
// Alt text is required; pass "" for purely decorative images.
// Accepts bare filenames or Pages CMS paths ("/file.jpg", "src/photos/file.jpg").
const IMAGE_WIDTHS = [480, 800, 1200, 1600, 1920, 2400];

async function imageShortcode(src, alt, sizes = "100vw", cls = "", loading = "lazy") {
  if (alt === undefined) {
    throw new Error(`{% image %} is missing alt text for: ${src}`);
  }
  const input = resolveImageInput(src);
  const meta = await Image(input, {
    widths: IMAGE_WIDTHS,
    formats: ["webp", "jpeg"],
    outputDir: "./_site/images/",
    urlPath: "/images/",
    // Slightly higher than the old q72/q78 pair — heroes at full-bleed were
    // showing compression mush once we also stopped capping at 1200w.
    sharpWebpOptions: { quality: 80 },
    sharpJpegOptions: { quality: 84, mozjpeg: true },
  });
  const html = Image.generateHTML(meta, {
    alt,
    sizes,
    loading,
    decoding: "async",
    // Above-the-fold images (loading="eager") are almost always the LCP
    // element - tell the browser to fetch them at high priority.
    ...(loading === "eager" ? { fetchpriority: "high" } : {}),
    ...(cls ? { class: cls } : {}),
  });
  // eleventy-img v7 writes a single-width srcset as a bare URL, but we always
  // pass `sizes`, which the HTML spec only allows alongside `w` descriptors.
  // Put the descriptor back (same markup as v6).
  return Object.values(meta).reduce((out, entries) => {
    if (entries.length !== 1) return out;
    const { url, width } = entries[0];
    return out.replace(`srcset="${url}"`, `srcset="${url} ${width}w"`);
  }, html);
}

// {% preload_image "hero.jpg", "100vw" %} — emits a <link rel="preload"> for the
// page's LCP hero image (same pipeline/widths as {% image %}, WebP entries), so
// the fetch starts before the render-blocking stylesheet finishes. Pages opt in
// via frontmatter (see base.njk); sizes must match the {% image %} call.
async function preloadImageShortcode(src, sizes = "100vw") {
  const input = resolveImageInput(src);
  const meta = await Image(input, {
    widths: IMAGE_WIDTHS,
    formats: ["webp", "jpeg"],
    outputDir: "./_site/images/",
    urlPath: "/images/",
    sharpWebpOptions: { quality: 80 },
    sharpJpegOptions: { quality: 84, mozjpeg: true },
  });
  const webp = meta.webp || [];
  if (!webp.length) return "";
  const srcset = webp.map((w) => `${w.url} ${w.width}w`).join(", ");
  return `<link rel="preload" as="image" imagesrcset="${srcset}" imagesizes="${sizes}" fetchpriority="high" />`;
}

/**
 * Shared Eleventy engine. A consuming site's .eleventy.js is just:
 *   module.exports = require("@jacklamond/eleventy-engine/eleventy");
 * Layouts, partials, framework pages and the components catalog are synced into
 * the site's src/ tree by `eleventy-engine-sync` (run on postinstall / prebuild).
 */
module.exports = function (eleventyConfig) {
  // Synced engine files (framework pages, _includes) are gitignored in the site repo so
  // they're never committed. Eleventy honours .gitignore for input by default, which would
  // wrongly skip them — disable that so the synced pages are always built.
  eleventyConfig.setUseGitIgnore(false);

  // Jottacloud sync leaves "<name>(Jack's conflicted copy <date>).<ext>" files
  // beside the originals, and Google Drive leaves "<name> (1).<ext>" copies.
  // Never build them, and clear any that landed in the output folder (where a
  // deploy would publish them as duplicate pages).
  eleventyConfig.ignores.add("**/*conflicted copy*");
  for (let n = 1; n <= 9; n++) eleventyConfig.ignores.add(`**/* \\(${n}\\).*`);
  const strayCopy = (name) => name.includes("conflicted copy") || / \(\d+\)(\.[^.]+)?$/.test(name);
  eleventyConfig.on("eleventy.before", ({ directories, dir }) => {
    const fs = require("node:fs");
    const path = require("node:path");
    const walk = (d) => {
      if (!fs.existsSync(d)) return;
      for (const e of fs.readdirSync(d, { withFileTypes: true })) {
        const p = path.join(d, e.name);
        if (strayCopy(e.name)) fs.rmSync(p, { recursive: true, force: true });
        else if (e.isDirectory()) walk(p);
      }
    };
    walk((directories && directories.output) || (dir && dir.output) || "_site");
  });

  // After the build, add two engine blocks to the output (the site's own
  // src/_redirects and src/_headers lines stay first and win):
  //  1. _redirects: a permanent 301 from every page's no-slash URL and its
  //     /index.html to the canonical trailing-slash URL. Without these the
  //     Workers asset layer answers with a temporary 307 (SEO audit 10 Nov 2026, E4).
  //  2. _headers: X-Robots-Tag noindex on *.jacklamond.workers.dev only, so the
  //     open preview Workers stay out of Google. The rule matches by host, so it
  //     can never apply on a live domain.
  eleventyConfig.on("eleventy.after", ({ directories, dir }) => {
    const fs = require("node:fs");
    const path = require("node:path");
    const out = (directories && directories.output) || (dir && dir.output) || "_site";
    if (!fs.existsSync(path.join(out, "index.html"))) return;
    const START = "# --- engine: start (generated, do not edit) ---";
    const END = "# --- engine: end ---";
    const writeBlock = (file, lines) => {
      const p = path.join(out, file);
      let own = fs.existsSync(p) ? fs.readFileSync(p, "utf8") : "";
      const s = own.indexOf(START);
      if (s !== -1) {
        const e = own.indexOf(END, s);
        own = own.slice(0, s) + (e === -1 ? "" : own.slice(e + END.length + 1));
      }
      own = own.replace(/\s*$/, "");
      fs.writeFileSync(p, (own ? own + "\n\n" : "") + [START, ...lines, END].join("\n") + "\n");
      return own;
    };

    // Pages: every folder in the output with an index.html (not the image cache).
    const pages = [];
    const walk = (d, rel) => {
      for (const e of fs.readdirSync(d, { withFileTypes: true })) {
        if (!e.isDirectory() || (rel === "" && e.name === "images")) continue;
        const r = rel + "/" + e.name;
        if (fs.existsSync(path.join(d, e.name, "index.html"))) pages.push(r);
        walk(path.join(d, e.name), r);
      }
    };
    walk(out, "");
    const ownRedirects = fs.existsSync(path.join(out, "_redirects"))
      ? fs.readFileSync(path.join(out, "_redirects"), "utf8").split(START)[0] : "";
    const taken = new Set(
      ownRedirects.split("\n").map((l) => l.trim().split(/\s+/)[0]).filter((s) => s && !s.startsWith("#")),
    );
    const rules = [];
    const add = (from, to) => { if (!taken.has(from)) { taken.add(from); rules.push(`${from} ${to} 301`); } };
    add("/index.html", "/");
    for (const p of pages.sort()) {
      const enc = p.split("/").map(encodeURIComponent).join("/");
      add(enc, enc + "/");
      add(enc + "/index.html", enc + "/");
    }
    // Cloudflare allows 2,000 static redirects per site.
    if (taken.size > 2000) console.warn(`[engine] _redirects has ${taken.size} rules (Cloudflare limit 2,000)`);
    writeBlock("_redirects", rules);
    writeBlock("_headers", ["https://:worker.jacklamond.workers.dev/*", "  X-Robots-Tag: noindex"]);
  });

  // The synced /components/ page is a dev-time reference sheet (placeholder
  // imagery, external avatar URLs, no canonical): keep it available under
  // `--serve` for development, but out of built/deployed output.
  if (process.env.ELEVENTY_RUN_MODE !== "serve") {
    eleventyConfig.ignores.add("./src/components.njk");
  }

  eleventyConfig.addAsyncShortcode("image", imageShortcode);
  eleventyConfig.addAsyncShortcode("preload_image", preloadImageShortcode);
  // Bare filename helper for templates that need the path Pages CMS stored.
  eleventyConfig.addFilter("imageName", normalizeImageSrc);
  // Tailwind CSS is output directly to _site/css/style.css by the css / css:watch scripts.

  eleventyConfig.addPassthroughCopy({ "src/fonts": "fonts" });

  // Any plain JS / images you drop in src/js or src/images ship as-is.
  eleventyConfig.addPassthroughCopy({ "src/js": "js" });
  eleventyConfig.addPassthroughCopy({ "src/images": "images" });

  // Emit a root /favicon.ico when the site provides one. Browsers auto-discover
  // it at the root, and Safari needs a raster icon here (it won't render the SVG
  // favicon when that SVG just wraps a raster image).
  if (fs.existsSync("src/images/favicon.ico")) {
    eleventyConfig.addPassthroughCopy({ "src/images/favicon.ico": "favicon.ico" });
  }

  // Flowbite's bundled JS — resolved from wherever npm installed it (hoisted or
  // nested), so the site has zero runtime CDN dependency.
  const flowbiteJs = require.resolve("flowbite/dist/flowbite.min.js");
  eleventyConfig.addPassthroughCopy({
    [path.relative(process.cwd(), flowbiteJs)]: "js/flowbite.min.js",
  });

  // Handy in footers: {{ "now" | currentYear }} -> 2026
  // Real engine version for the <meta name="generator"> tag in base.njk.
  eleventyConfig.addGlobalData(
    "engineVersion",
    () => require("./package.json").version,
  );

  // <lastmod> for the generated town pages in sitemap.xml: the date towns.json
  // last changed in git (a real edit date, not the build date). Empty outside a
  // git checkout or before the file's first commit, and the sitemap then omits it.
  eleventyConfig.addGlobalData("townsLastmod", () => {
    try {
      return require("node:child_process")
        .execFileSync("git", ["log", "-1", "--format=%cs", "--", "src/_data/towns.json"], {
          cwd: process.cwd(), encoding: "utf8", stdio: ["ignore", "pipe", "ignore"],
        }).trim();
    } catch { return ""; }
  });

  eleventyConfig.addFilter("currentYear", () => new Date().getFullYear());

  // {{ post.date | readableDate }} -> 15 January 2026
  eleventyConfig.addFilter("readableDate", (date) =>
    new Date(date).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })
  );

  // {{ post.date | isoDate }} -> 2026-01-15 (used in sitemap.xml <lastmod>)
  eleventyConfig.addFilter("isoDate", (date) => new Date(date).toISOString().split("T")[0]);

  // {{ business.social | pluck("url") }} -> ["https://...", "https://..."]
  eleventyConfig.addFilter("pluck", (arr, key) => (arr || []).map((item) => item[key]));

  // {{ content | readingTime }} -> 4  (whole minutes, ~200 wpm, min 1)
  eleventyConfig.addFilter("readingTime", (html) => {
    const text = String(html || "").replace(/<[^>]+>/g, " ");
    const words = text.split(/\s+/).filter(Boolean).length;
    return Math.max(1, Math.round(words / 200));
  });

  // Re-build the site whenever business.json changes, even with --serve running.
  eleventyConfig.addWatchTarget("src/_data/business.json");

  // Blog scaffold: drop markdown files in src/posts/ to add posts.
  eleventyConfig.addCollection("posts", (collectionApi) =>
    collectionApi.getFilteredByGlob("src/posts/*.md")
  );

  // Normalise typography: replace em-dashes (—) and en-dashes (–) with plain
  // hyphens (-) across all rendered HTML. Applies site-wide to every project.
  eleventyConfig.addTransform("dashesToHyphens", function (content) {
    if ((this.page.outputPath || "").endsWith(".html")) {
      return content.replace(/[—–]/g, "-");
    }
    return content;
  });

  return {
    dir: {
      input: "src",
      includes: "_includes",
      data: "_data",
      output: "_site",
    },
    htmlTemplateEngine: "njk",
    markdownTemplateEngine: "njk",
  };
};
