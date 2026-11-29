// Renders the SAME plant generator and renderer the site uses, for 3 and 4 services, on the site's own CSS.
// Evidence that a new service adds a branch and a printed label without a redesign. Not part of the site build.
import { chromium } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { growth } from '../lib/botanical.mjs';
import { plantHtml } from '../lib/plant-svg.mjs';
const here = path.dirname(fileURLToPath(import.meta.url));
const dist = path.resolve(here, '../dist/_astro');
const css = fs.readdirSync(dist).filter((f) => f.endsWith('.css')).map((f) => fs.readFileSync(path.join(dist, f), 'utf8').replace(/url\(\.?\/?([^)]*\.woff2)\)/g, (m, f2) => `url(file://${dist}/${path.basename(f2)})`)).join('\n');
const out = path.resolve(here, '../evidence/screenshots'); 
const NAMES = [['cass', 'Clarkston After School Service', 'leaf'], ['wedding', 'Wedding Crèche Scotland', 'blossom'], ['third', 'A third service, for example', 'leaf'], ['fourth', 'A fourth, to show the rows', 'blossom']];
const browser = await chromium.launch();
for (const n of [3, 4]) {
  const svc = NAMES.slice(0, n).map(([key, name, motif]) => ({ key, name, motif, routeHref: '/x', siteKey: key }));
  const html = `<!doctype html><meta charset=utf-8><style>${css}</style><body class="tone-dark" style="background:#233d32"><div class="wrap" style="padding:40px"><div class="hero-art" style="justify-content:center">${plantHtml(growth(svc), { cls: 'hero-plant' })}</div></div>`;
  const page = await (await browser.newContext({ viewport: { width: 900, height: 900 }, reducedMotion: 'reduce' })).newPage();
  await page.setContent(html); await page.waitForTimeout(300);
  await page.locator('.hero-plant').screenshot({ path: path.join(out, `future-services-${n}.jpg`), type: 'jpeg', quality: 86 });
  await page.close();
}
await browser.close(); console.log('done');
