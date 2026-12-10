/**
 * Where the fleet's site folders live, for release / sync-all / email-check /
 * launch-platform.
 *
 * Google Drive layout (from 20-21 Nov 2026), engine at
 * My Drive/07 Systems/Code templates/eleventy-engine and sites at:
 *   01 Clients/<client>/Site/<domain>
 *   04 Company/<brand>/Site/<domain>
 *   05 Music and brands/Brands/<brand>/Site/<domain>
 * The old layout (engine at 40_Business/Templates/eleventy-engine, sites at
 * 40_Business/{Clients,Own Brands}/<name>/Site/<domain>) still works.
 * 99 Archive and 06 Personal are never scanned.
 * Engine siblings (Code templates/* or Templates/*) are included so the starter
 * still counts.
 * Returns [{ name, dir }] where name is the site folder name (its domain).
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const engineRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

// Folders whose children each hold a Site/ folder of site repos, relative to
// the root found below (My Drive, or the old 40_Business).
const GROUPS = ["01 Clients", "04 Company", path.join("05 Music and brands", "Brands"), "Clients", "Own Brands"];

// The nearest folder above the engine that holds the client folders.
function businessRoot() {
  let d = path.resolve(engineRoot, "..");
  for (let i = 0; i < 4; i++) {
    if (["01 Clients", "Clients"].some((g) => fs.existsSync(path.join(d, g)))) return d;
    const up = path.dirname(d);
    if (up === d) break;
    d = up;
  }
  return null;
}

const subdirs = (d) =>
  fs.existsSync(d) ? fs.readdirSync(d, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name) : [];

export function siteDirs() {
  const parents = [path.resolve(engineRoot, "..")];
  const root = businessRoot();
  if (root) {
    for (const group of GROUPS)
      for (const c of subdirs(path.join(root, group))) parents.push(path.join(root, group, c, "Site"));
  }
  const out = [];
  for (const parent of parents) {
    for (const name of subdirs(parent)) {
      const dir = path.join(parent, name);
      if (dir !== engineRoot) out.push({ name, dir });
    }
  }
  return out;
}
