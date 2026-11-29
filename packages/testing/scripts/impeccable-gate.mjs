// Impeccable design gate. Per page and viewport: at most 7 findings in total and 0 at error severity.
// Also records a raw run with --no-config so any gap between raw and configured counts is visible.
// Run through tools/impeccable-guard/run.sh (pnpm gate:impeccable), which forces telemetry off and live-mode Apply to the chat route.
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { SITES, VIEWPORTS, IMPECCABLE_LIMITS } from '@grow/config';
import { REPO } from './lib.mjs';

if (process.env.IMPECCABLE_LIVE_COPY_AGENT !== 'chat' || process.env.IMPECCABLE_NO_TELEMETRY !== '1') {
  console.error('Refusing to run: start this through tools/impeccable-guard/run.sh'); process.exit(2);
}
const BIN = path.join(REPO, 'node_modules/.bin/impeccable');
const only = process.env.GROW_APP ? [process.env.GROW_APP] : Object.keys(SITES);
const outDir = path.join(REPO, 'reports/impeccable'); fs.mkdirSync(outDir, { recursive: true });

function detect(url, vp, extra = []) {
  const r = spawnSync(BIN, ['detect', '--json', '--viewport', `${vp.width}x${vp.height}`, ...extra, url], { encoding: 'utf8', cwd: REPO, timeout: 180000 });
  if (r.status === 1 || (r.status !== 0 && r.status !== 2)) return { error: (r.stderr || r.stdout || `exit ${r.status}`).slice(0, 500) };
  let json; try { json = JSON.parse(r.stdout); } catch { return { error: 'unparseable output: ' + r.stdout.slice(0, 300) }; }
  const findings = Array.isArray(json) ? json : (json.findings ?? json.results ?? []);
  const flat = findings.flatMap((f) => (Array.isArray(f.findings) ? f.findings : [f]));
  return { findings: flat, total: flat.length, errors: flat.filter((f) => f.severity === 'error').length };
}

const rows = []; let failed = 0;
for (const key of only) {
  const site = SITES[key];
  const dist = path.join(REPO, site.appDir, 'dist');
  const server = spawn('node', [path.join(REPO, 'packages/testing/scripts/static-server.mjs'), dist, String(site.previewPort)], { stdio: 'ignore' });
  await new Promise((r) => setTimeout(r, 600));
  try {
    const locs = [...fs.readFileSync(path.join(dist, 'sitemap.xml'), 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
    // /404 serves the 404 page file with HTTP 200: Impeccable refuses to scan error responses. The real 404 status is tested in e2e.
    const pages = [...new Set([...locs, '/enquiry-simulated', '/404'])];
    for (const p of pages) for (const vp of VIEWPORTS) {
      const url = `http://127.0.0.1:${site.previewPort}${p}`;
      const conf = detect(url, vp, ['--report-unused-ignores']);
      const raw = detect(url, vp, ['--no-config']);
      const pass = !conf.error && conf.total <= IMPECCABLE_LIMITS.maxFindingsPerPageViewport && conf.errors <= IMPECCABLE_LIMITS.maxErrorFindings;
      if (!pass) failed++;
      rows.push({ site: key, page: p, viewport: vp.width, total: conf.total ?? null, errors: conf.errors ?? null, raw: raw.total ?? null, pass, error: conf.error ?? null,
        rules: (conf.findings || []).map((f) => `${f.severity}:${f.antipattern ?? f.ruleId ?? f.id}`) });
      console.log(`${pass ? 'pass' : 'FAIL'}  ${key} ${p} @${vp.width}: ${conf.error ? 'ERROR ' + conf.error : `${conf.total} findings, ${conf.errors} errors (raw ${raw.total})`}`);
    }
  } finally { server.kill(); }
}
fs.writeFileSync(path.join(outDir, 'gate.json'), JSON.stringify(rows, null, 1));
console.log(`impeccable gate: ${rows.length - failed}/${rows.length} page-viewport checks pass`);
process.exit(failed ? 1 : 0);
