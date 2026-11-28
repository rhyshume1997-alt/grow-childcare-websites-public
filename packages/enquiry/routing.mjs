// Build-time only (uses fs). Loads facts/routing.yaml and returns one site's table for the browser.
import fs from 'node:fs';
import path from 'node:path';
import YAML from 'yaml';
// Find the repository root by walking up to pnpm-workspace.yaml. Works from source and from bundled build chunks.
function repoRoot(start = process.cwd()) {
  let dir = path.resolve(start);
  for (;;) {
    if (fs.existsSync(path.join(dir, 'pnpm-workspace.yaml')) && fs.existsSync(path.join(dir, 'facts'))) return dir;
    const up = path.dirname(dir);
    if (up === dir) throw new Error('Could not find the repository root (pnpm-workspace.yaml) from ' + start);
    dir = up;
  }
}
export const ROUTING_FILE = path.join(repoRoot(), 'facts/routing.yaml');
export function loadRouting(siteKey, file = ROUTING_FILE) {
  const all = YAML.parse(fs.readFileSync(file, 'utf8'));
  if (all.mode !== 'simulated') throw new Error(`routing.yaml mode is "${all.mode}". Only "simulated" is allowed at prototype stage.`);
  const site = all.sites?.[siteKey];
  if (!site) throw new Error(`No routing for site "${siteKey}"`);
  return { mode: all.mode, site: siteKey, default: site.default, routes: site.routes };
}
