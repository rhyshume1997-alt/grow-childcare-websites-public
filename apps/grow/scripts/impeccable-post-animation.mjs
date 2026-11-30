// Runs the Impeccable DETECTOR (never its live mode, critique or audit skills) against the page as the owner's overlay sees it:
// hydrated, after the hero plant has finished growing and with the page-length stem fully grown, at 1440 and 390.
// The normal gate loads each URL fresh and sees the first paint; this one keeps the page as shown and attaches over CDP.
// Run through tools/impeccable-guard/run.sh so telemetry stays off:  GROW_POST=1 sh tools/impeccable-guard/run.sh node apps/grow/scripts/impeccable-post-animation.mjs
import { chromium } from '@playwright/test';
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ALL_ROUTES = (process.env.GROW_VERSIONS ? process.env.GROW_VERSIONS.split(',') : ['plain', 'designed', 'mix']).flatMap((v) => ['', '/about', '/careers', '/training', '/team', '/partnerships', '/staff', '/our-services', '/contact', '/privacy'].map((p) => '/' + v + p).map((r) => r)).map((r) => r.replace(/\/$/, ''));
const here = path.dirname(fileURLToPath(import.meta.url)), repo = path.resolve(here, '../../..');
if (process.env.IMPECCABLE_LIVE_COPY_AGENT !== 'chat' || process.env.IMPECCABLE_NO_TELEMETRY !== '1') { console.error('Run through tools/impeccable-guard/run.sh'); process.exit(2); }
const server = spawn('node', [path.join(repo, 'packages/testing/scripts/static-server.mjs'), path.join(repo, 'apps/grow/dist'), '4305'], { stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 700));
const BIN = path.join(repo, 'node_modules/.bin/impeccable'), PORT = 9333;
const detect = (extra) => { const r = spawnSync(BIN, ['detect', '--json', '--cdp', String(PORT), ...extra], { encoding: 'utf8', cwd: repo, timeout: 180000 }); let j = []; try { j = JSON.parse(r.stdout); } catch { return { error: (r.stderr || r.stdout).slice(0, 400) }; } const f = (Array.isArray(j) ? j : (j.findings ?? j.results ?? [])).flatMap((x) => (Array.isArray(x.findings) ? x.findings : [x])); return { findings: f }; };
const rows = [];
const pages = (process.argv[2] ? process.argv[2].split(',') : ALL_ROUTES);
for (const [w, h] of [[1440, 900], [390, 844]]) for (const route of pages) {
  const browser = await chromium.launch({ args: [`--remote-debugging-port=${PORT}`] });
  const ctx = await browser.newContext({ viewport: { width: w, height: h } }); const page = await ctx.newPage();
  await page.goto('http://127.0.0.1:4305' + route); await page.waitForSelector('html.spine-on', { timeout: 1500 }).catch(() => {});
  await page.waitForFunction(() => document.getAnimations().every((a) => a.playState === 'finished'), null, { timeout: 15000 });
  await page.evaluate(() => window.__growSpine && window.__growSpine.apply(Infinity)); await page.waitForTimeout(500);
  const conf = detect(['--report-unused-ignores']), raw = detect(['--no-config']);
  rows.push({ page: route, viewport: w, configured: conf.findings ?? conf.error, raw: raw.findings ?? raw.error });
  await browser.close();
}
server.kill();
const flat = (x) => (Array.isArray(x) ? x : []);
for (const r of rows) { console.log(`\n${r.page} @${r.viewport}: configured ${flat(r.configured).length}, raw ${flat(r.raw).length}`); for (const f of flat(r.raw)) console.log('  ' + (f.severity ?? '') + ' ' + (f.antipattern ?? f.ruleId ?? f.id) + ' | ' + String(f.message ?? f.description ?? f.snippet ?? '').slice(0, 170) + (f.selector ? ' | ' + f.selector : '')); if (!Array.isArray(r.raw)) console.log('  ERROR ' + r.raw); }
fs.writeFileSync(path.join(here, '../evidence/impeccable-post-animation.json'), JSON.stringify(rows, null, 1));
