// Evidence for the three versions: a full-page screenshot of every page of every version at 1440 and 390, the first screen of each
// home page, and a link check (the two business links, and the switcher on every version). Local only: serves apps/grow/dist on 4303.
import { chromium } from '@playwright/test';
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url)), repo = path.resolve(here, '../../..');
const out = path.resolve(here, '../evidence/screenshots'); fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true });
const tmp = path.join(out, '_tmp'); fs.mkdirSync(tmp);
const server = spawn('node', [path.join(repo, 'packages/testing/scripts/static-server.mjs'), path.join(repo, 'apps/grow/dist'), '4307'], { stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 700));
const browser = await chromium.launch();
const PAGES = [['home', ''], ['about', '/about'], ['careers', '/careers'], ['training', '/training'], ['team', '/team'], ['partnerships', '/partnerships'], ['staff', '/staff'], ['our-services', '/our-services'], ['contact', '/contact'], ['privacy', '/privacy']];
const jpeg = (src, dst) => spawnSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', src, '-q:v', '13', dst]);
const links = [];
try {
  for (const v of ['plain', 'designed', 'mix']) {
    fs.mkdirSync(path.join(out, v), { recursive: true });
    for (const [name, slug] of PAGES) for (const [label, w, h] of [['desktop-1440', 1440, 900], ['mobile-390', 390, 844]]) {
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, reducedMotion: 'reduce' }); const page = await ctx.newPage();
      await page.goto(`http://127.0.0.1:4307/${v}${slug}`); await page.waitForSelector('html.spine-on', { timeout: 1500 }).catch(() => {}); await page.waitForTimeout(250);
      const png = path.join(tmp, `${v}-${name}-${label}.png`); await page.screenshot({ path: png, fullPage: true }); jpeg(png, path.join(out, v, `${name}-${label}.jpg`));
      if (name === 'home') { const f = path.join(tmp, `${v}-first-${label}.png`); await page.screenshot({ path: f }); jpeg(f, path.join(out, v, `first-screen-${label}.jpg`)); }
      await ctx.close();
    }
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } }); const page = await ctx.newPage();
    await page.route(/^https?:\/\/(?!127\.0\.0\.1)/, (r) => r.fulfill({ status: 200, contentType: 'text/html', body: '<title>external site (stubbed offline)</title>' }));
    await page.goto(`http://127.0.0.1:4307/${v}`);
    links.push({ version: v, businessLinks: await page.locator('a[data-cross-site]').evaluateAll((els) => [...new Set(els.map((e) => e.getAttribute('href')))]), switcher: await page.locator('nav[data-version-bar] a').evaluateAll((els) => els.map((e) => [e.textContent.trim(), e.getAttribute('href'), e.getAttribute('aria-current')])) });
    await ctx.close();
  }
  fs.writeFileSync(path.resolve(here, '../evidence/links-check.json'), JSON.stringify(links, null, 1));
  const c = await browser.newContext({ viewport: { width: 1440, height: 900 } }); const p = await c.newPage(); await p.goto('http://127.0.0.1:4307/'); await p.screenshot({ path: path.join(tmp, 'choose.png'), fullPage: true }); jpeg(path.join(tmp, 'choose.png'), path.join(out, 'choose-a-version-desktop-1440.jpg'));
  await c.close(); const c2 = await browser.newContext({ viewport: { width: 390, height: 844 } }); const p2 = await c2.newPage(); await p2.goto('http://127.0.0.1:4307/'); await p2.screenshot({ path: path.join(tmp, 'choose-m.png'), fullPage: true }); jpeg(path.join(tmp, 'choose-m.png'), path.join(out, 'choose-a-version-mobile-390.jpg')); await c2.close();
} finally { await browser.close(); server.kill(); fs.rmSync(tmp, { recursive: true, force: true }); }
console.log('done', fs.readdirSync(out).length);
