// Tests for bin/sites.mjs: the engine finds the fleet in the ~/Sites, Drive and Jottacloud layouts.
// Run: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { siteDirs } from "../bin/sites.mjs";

function tree(paths) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "sites-test-"));
  for (const p of paths) fs.mkdirSync(path.join(root, p), { recursive: true });
  return root;
}
const names = (list) => list.map((s) => s.name).sort();

test("Drive layout: client and own-brand sites, skipping Drive copies and node_modules", () => {
  const r = tree([
    "My Drive/01 Clients/Ardross Aesthetics/Site/ardrossaesthetics.com",
    "My Drive/01 Clients/Ardross Aesthetics/Site/ardrossaesthetics.com (1)",
    "My Drive/01 Clients/Past clients/Old Co/Site/oldco.co.uk",
    "My Drive/01 Clients/JoJo/Site/node_modules",
    "My Drive/04 Company/Jack Lamond (brand)/Site/jacklamond.co.uk",
    "My Drive/07 Systems/Code templates/eleventy-engine",
    "My Drive/07 Systems/Code templates/eleventy-client-starter",
  ]);
  const engine = path.join(r, "My Drive/07 Systems/Code templates/eleventy-engine");
  assert.deepEqual(names(siteDirs({ root: engine, env: {} })), [
    "ardrossaesthetics.com",
    "eleventy-client-starter",
    "jacklamond.co.uk",
    "oldco.co.uk",
  ]);
});

test("Jottacloud layout still works", () => {
  const r = tree([
    "40_Business/Clients/Ivy/Site/ivylounge.uk",
    "40_Business/Own Brands/Praxe/Site/praxe.co.uk",
    "40_Business/Templates/eleventy-engine",
  ]);
  const engine = path.join(r, "40_Business/Templates/eleventy-engine");
  assert.deepEqual(names(siteDirs({ root: engine, env: {} })), ["ivylounge.uk", "praxe.co.uk"]);
});

test("ENGINE_SITES_ROOT overrides the search", () => {
  const r = tree(["code/morachd.co.uk", "code/jojoballoons.co.uk", "elsewhere/eleventy-engine"]);
  const engine = path.join(r, "elsewhere/eleventy-engine");
  assert.deepEqual(names(siteDirs({ root: engine, env: { ENGINE_SITES_ROOT: path.join(r, "code") } })), [
    "jojoballoons.co.uk",
    "morachd.co.uk",
  ]);
});

test("~/Sites layout: the engine's siblings, skipping Drive copies, dot-folders and node_modules", () => {
  const r = tree([
    "Sites/eleventy-engine",
    "Sites/ardrossaesthetics.com",
    "Sites/morachd.co.uk",
    "Sites/morachd.co.uk (1)",
    "Sites/.cache",
    "Sites/node_modules",
  ]);
  const engine = path.join(r, "Sites/eleventy-engine");
  assert.deepEqual(names(siteDirs({ root: engine, env: {} })), ["ardrossaesthetics.com", "morachd.co.uk"]);
});
