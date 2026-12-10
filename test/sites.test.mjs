// Tests for bin/sites.mjs (fleet site discovery used by release, sync:all,
// email:check --all-sites and launch:platform).
//
// Each test builds a throwaway folder tree, copies the engine's bin/ into it
// and runs the copy, so the real Drive and the real sites are never touched.
// Run: npm test   (node --test test/)
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";

const realEngine = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function site(dir, withEngine = true) {
  fs.mkdirSync(dir, { recursive: true });
  const deps = withEngine
    ? { "@jacklamond/eleventy-engine": "https://github.com/juioudgdgeue894/eleventy-engine/archive/refs/tags/v1.24.0.tar.gz" }
    : {};
  fs.writeFileSync(path.join(dir, "package.json"), JSON.stringify({ name: path.basename(dir), dependencies: deps }));
}

// Copies the engine's bin/ and package.json into <root>/<engineRel> and returns that path.
function engineAt(root, engineRel) {
  const eng = path.join(root, engineRel);
  fs.mkdirSync(eng, { recursive: true });
  fs.cpSync(path.join(realEngine, "bin"), path.join(eng, "bin"), { recursive: true });
  fs.copyFileSync(path.join(realEngine, "package.json"), path.join(eng, "package.json"));
  return eng;
}

async function names(eng) {
  // Cache-bust so each tree gets its own module instance.
  const mod = await import(pathToFileURL(path.join(eng, "bin", "sites.mjs")).href + "?t=" + Math.random());
  return mod.siteDirs().map((s) => s.name).sort();
}

// The Google Drive layout in use since 20-21 Nov 2026.
function driveTree() {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "engine-sites-"));
  const drive = path.join(root, "My Drive");
  site(path.join(drive, "01 Clients", "Alpha Ltd", "Site", "alpha.co.uk"));
  site(path.join(drive, "01 Clients", "Beta", "Site", "beta.co.uk"));
  site(path.join(drive, "01 Clients", "Beta", "Site", "admin.beta.co.uk"), false);
  fs.mkdirSync(path.join(drive, "01 Clients", "Beta", "Admin"), { recursive: true });
  fs.mkdirSync(path.join(drive, "01 Clients", "Gamma", "Admin"), { recursive: true }); // no Site folder
  site(path.join(drive, "04 Company", "Jack Lamond (brand)", "Site", "jacklamond.co.uk"));
  site(path.join(drive, "05 Music and brands", "Brands", "Praxe", "Site", "praxe.co.uk"));
  site(path.join(drive, "07 Systems", "Code templates", "eleventy-client-starter"));
  site(path.join(drive, "99 Archive", "Old Client", "Site", "old.co.uk")); // archived: never touched
  site(path.join(drive, "06 Personal", "Thing", "Site", "personal.example")); // off-limits
  const eng = engineAt(drive, path.join("07 Systems", "Code templates", "eleventy-engine"));
  return { root, drive, eng };
}

test("finds every site in the Google Drive layout (01 Clients, 04 Company, 05 Music and brands/Brands, Code templates)", async () => {
  const { root, eng } = driveTree();
  try {
    assert.deepEqual(await names(eng), [
      "admin.beta.co.uk",
      "alpha.co.uk",
      "beta.co.uk",
      "eleventy-client-starter",
      "jacklamond.co.uk",
      "praxe.co.uk",
    ]);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("never lists the engine itself, 99 Archive or 06 Personal", async () => {
  const { root, eng } = driveTree();
  try {
    const found = await names(eng);
    for (const n of ["eleventy-engine", "old.co.uk", "personal.example"]) assert.ok(!found.includes(n), n);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("release --dry-run plans the client sites in the Drive layout, not just the starter", async () => {
  const { root, eng } = driveTree();
  try {
    execFileSync("git", ["init", "-q"], { cwd: eng });
    const out = execFileSync(process.execPath, [path.join(eng, "bin", "release.mjs"), "patch", "--dry-run"], {
      cwd: eng, encoding: "utf8",
    });
    const line = out.split("\n").find((l) => l.trim().startsWith("sites:")) || "";
    for (const n of ["alpha.co.uk", "beta.co.uk", "jacklamond.co.uk", "praxe.co.uk", "eleventy-client-starter"])
      assert.ok(line.includes(n), `${n} missing from: ${line.trim()}`);
    assert.ok(!line.includes("admin.beta.co.uk"), "a folder without the engine dependency was planned");
    assert.ok(!line.includes("old.co.uk"), "an archived site was planned");
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("still finds sites in the old 40_Business layout", async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "engine-sites-old-"));
  try {
    const biz = path.join(root, "40_Business");
    site(path.join(biz, "Clients", "Alpha", "Site", "alpha.co.uk"));
    site(path.join(biz, "Own Brands", "Praxe", "Site", "praxe.co.uk"));
    site(path.join(biz, "Templates", "eleventy-client-starter"));
    const eng = engineAt(biz, path.join("Templates", "eleventy-engine"));
    assert.deepEqual(await names(eng), ["alpha.co.uk", "eleventy-client-starter", "praxe.co.uk"]);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});
