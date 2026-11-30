// Desktop (1440) and mobile (390) screenshots of each review version, for the client and the evidence folder.
// Run from the repo root after building and while the static server is on 4301:
//   node apps/wedding-creche/tests/versions-shoot.mjs [out-dir] [--top]
// --top captures the first screen only (what's visible straight away); otherwise full pages.
import { chromium } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const args = process.argv.slice(2);
const top = args.includes('--top');
const OUT = path.resolve(args.find((a) => !a.startsWith('--')) ?? path.join(path.dirname(fileURLToPath(import.meta.url)), '../docs/evidence/versions'));
const BASE = process.env.BASE || 'http://127.0.0.1:4301';
const ONLY = process.env.PAGES ? process.env.PAGES.split(',') : null;
const PAGES = [['choose', '/'], ...['plain', 'designed', 'mix'].flatMap((v) => [[`${v}-home`, `/${v}`], [`${v}-our-childcare`, `/${v}/our-childcare`], [`${v}-enquire`, `/${v}/enquire`]])]
  .filter(([n]) => !ONLY || ONLY.includes(n));
fs.mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch();
for (const [w, h, tag, scale] of [[1440, 900, 'desktop-1440', 1], [390, 844, 'mobile-390', 2]]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: top ? 1 : scale, reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  for (const [name, url] of PAGES) {
    await page.goto(BASE + url);
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(250);
    const file = path.join(OUT, `${name}-${tag}${top ? '-top' : ''}.jpg`);
    await page.screenshot({ path: file, fullPage: !top, type: 'jpeg', quality: 78 });
    console.log(file);
  }
  await ctx.close();
}
await browser.close();
