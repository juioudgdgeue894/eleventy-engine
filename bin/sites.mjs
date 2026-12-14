/**
 * Where the fleet's site folders live, for release / sync-all / launch-platform / email:check.
 *
 * Layouts searched, newest first:
 *   0. ~/Sites (from 14 Dec 2026): code lives only in GitHub, cloned flat on the Mac outside
 *      Drive. When the engine's own folder sits in a folder named "Sites"
 *      (e.g. ~/Sites/eleventy-engine), every sibling folder is a candidate.
 *   1. Google Drive (from 12 Dec 2026). The engine sits somewhere under "My Drive"
 *      (e.g. 07 Systems/Code templates/eleventy-engine) and sites sit at
 *      01 Clients/<client>/Site/<repo> and 04 Company/<brand>/Site/<repo>.
 *   2. Jottacloud (Oct to Dec 2026): engine at 40_Business/Templates/eleventy-engine,
 *      sites at 40_Business/{Clients,Own Brands}/<name>/Site/<domain>.
 * ENGINE_SITES_ROOT=<folder> overrides both: every <folder>/<x>/Site/<repo>,
 * <folder>/<x>/<y>/Site/<repo> and <folder>/<repo> is a candidate.
 *
 * Drive's stray "name (1)" copies, node_modules and dot-folders are skipped.
 * Returns [{ name, dir }] where name is the site folder name (its domain). Callers
 * still check package.json for the engine dependency before touching a folder.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const engineRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const STRAY = /\s\(\d+\)$/; // Google Drive duplicate: "folder (1)"

function subdirs(dir) {
  if (!fs.existsSync(dir)) return [];
  let entries;
  try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch { return []; }
  return entries
    .filter((e) => e.isDirectory() && !e.name.startsWith(".") && e.name !== "node_modules" && !STRAY.test(e.name))
    .map((e) => path.join(dir, e.name));
}

/** Every <base>/<x>/Site/<repo> and <base>/<x>/<y>/Site/<repo>. */
function siteFoldersUnder(base) {
  const out = [];
  for (const a of subdirs(base)) {
    out.push(...subdirs(path.join(a, "Site")));
    for (const b of subdirs(a)) out.push(...subdirs(path.join(b, "Site")));
  }
  return out;
}

/** The nearest folder above the engine that holds "01 Clients" (My Drive), if any. */
function findDriveRoot(from) {
  let d = path.dirname(from);
  while (d !== path.dirname(d)) {
    if (fs.existsSync(path.join(d, "01 Clients"))) return d;
    d = path.dirname(d);
  }
  return null;
}

export function siteDirs({ root = engineRoot, env = process.env } = {}) {
  const found = [];
  const override = env.ENGINE_SITES_ROOT;
  const flat = !override && path.basename(path.dirname(root)) === "Sites";
  const drive = override || flat ? null : findDriveRoot(root);

  if (override) {
    found.push(...siteFoldersUnder(override), ...subdirs(override));
  } else if (flat) {
    // ~/Sites layout: the engine's siblings are the sites.
    found.push(...subdirs(path.dirname(root)));
  } else if (drive) {
    for (const top of ["01 Clients", "04 Company", "05 Music and brands"]) {
      found.push(...siteFoldersUnder(path.join(drive, top)));
    }
    // Engine siblings (Code templates/*) so the starter still counts.
    found.push(...subdirs(path.dirname(root)));
  } else {
    // Jottacloud layout: <business>/Templates/eleventy-engine.
    const business = path.resolve(root, "..", "..");
    found.push(...subdirs(path.resolve(root, "..")));
    for (const group of ["Clients", "Own Brands"]) {
      for (const c of subdirs(path.join(business, group))) found.push(...subdirs(path.join(c, "Site")));
    }
  }

  const seen = new Set();
  const out = [];
  for (const dir of found) {
    const real = path.resolve(dir);
    if (real === root || seen.has(real)) continue;
    seen.add(real);
    out.push({ name: path.basename(real), dir: real });
  }
  return out;
}
