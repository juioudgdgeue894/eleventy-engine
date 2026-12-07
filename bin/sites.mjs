/**
 * Where the fleet's site folders live, for release / sync-all / launch-platform.
 *
 * Drive layout (from 2026-11-21): the engine sits at
 * My Drive/07 Systems/Code templates/eleventy-engine and sites at
 * My Drive/01 Clients/<client>/Site/<domain>, My Drive/04 Company/<brand>/Site/<domain>
 * and My Drive/05 Music and brands/Brands/<brand>/Site/<domain>.
 * Engine siblings (Code templates/*) are included so the starter still counts.
 * Returns [{ name, dir }] where name is the site folder name (its domain).
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const engineRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

export function siteDirs() {
  const drive = path.resolve(engineRoot, "..", "..", "..");
  const parents = [path.resolve(engineRoot, "..")];
  for (const group of ["01 Clients", "04 Company", path.join("05 Music and brands", "Brands")]) {
    const g = path.join(drive, group);
    if (!fs.existsSync(g)) continue;
    for (const c of fs.readdirSync(g, { withFileTypes: true }))
      if (c.isDirectory()) parents.push(path.join(g, c.name, "Site"));
  }
  const out = [];
  for (const parent of parents) {
    if (!fs.existsSync(parent)) continue;
    for (const entry of fs.readdirSync(parent, { withFileTypes: true })) {
      const dir = path.join(parent, entry.name);
      if (entry.isDirectory() && dir !== engineRoot) out.push({ name: entry.name, dir });
    }
  }
  return out;
}
