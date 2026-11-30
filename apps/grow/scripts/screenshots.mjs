// Renders real screenshots of the built prototype. Run: GROW_APP=grow node apps/grow/scripts/screenshots.mjs (after pnpm build:grow).
// Serves apps/grow/dist locally on 4303 and writes PNGs to apps/grow/evidence/screenshots. Nothing leaves the machine.
import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(here, '../../..');
const out = path.resolve(here, '../evidence/screenshots'); fs.mkdirSync(out, { recursive: true });
const VP = { 360: 800, 390: 844, 768: 1024, 1440: 900, 1920: 1080 };
const server = spawn('node', [path.join(repo, 'packages/testing/scripts/static-server.mjs'), path.join(repo, 'apps/grow/dist'), '4303'], { stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 700));
const browser = await chromium.launch();
try {
  const jobs = [['home', '/', Object.keys(VP)], ['about', '/about', ['390', '1440']], ['our-services', '/our-services', ['390', '1440']], ['contact', '/contact', ['390', '1440']], ['privacy', '/privacy', ['390']]];
  for (const [name, url, widths] of jobs) for (const w of widths) {
    const ctx = await browser.newContext({ viewport: { width: Number(w), height: VP[w] }, deviceScaleFactor: 1, reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    await page.goto('http://127.0.0.1:4303' + url, { waitUntil: 'networkidle' });
    await page.screenshot({ path: path.join(out, `${name}-${w}.jpg`), fullPage: true, type: 'jpeg', quality: 86 });
    await ctx.close();
  }
} finally { await browser.close(); server.kill(); }
console.log('done');
