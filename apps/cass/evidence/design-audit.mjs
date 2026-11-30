// Design audit for the four findings the owner's Impeccable overlay reported on the preview, run on the hydrated pages in
// these states: as loaded, with every accordion open, with a staff badge turned over (designed and mix homes), and with the enquiry form sent.
// It runs on every page of all three versions (plain, designed, mix).
//   text occluded by an overlapping element: the middle of the on-screen part of each text box is hit-tested (document.elementFromPoint)
//   cramped padding: boxed inline elements (chips, links, buttons) with very small padding
//   side-tab accent border: a single 2px or wider border on the left or right only
//   hairline border with a wide shadow
// It checks real pages in Chromium. It is not the Impeccable extension, which cannot be run here.
// Usage: pnpm build:cass && node apps/cass/evidence/design-audit.mjs [outFile]
import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(here, '../../..');
const outFile = path.resolve(process.argv[2] || path.join(here, 'results/design-audit.json'));
const VERSIONS = ['plain', 'designed', 'mix'];
const PAGES = ['', '/our-services', '/holiday-club', '/prices', '/contact-us'];
const WIDTHS = [1440, 390];
const PORT = 4311;
const srv = spawn('node', ['packages/testing/scripts/static-server.mjs', 'apps/cass/dist', String(PORT)], { cwd: repo, stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));
const browser = await chromium.launch();

const OCCLUSION = () => {
      const sel = (e) => e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + (e.className && typeof e.className === 'string' ? '.' + e.className.trim().split(/\s+/).slice(0, 2).join('.') : '');
      const out = []; const vh = innerHeight;
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      let n; const seen = new Set();
      while ((n = walker.nextNode())) {
        const t = n.textContent.trim(); if (!t) continue; const el = n.parentElement; if (!el || el.closest('script,style,noscript,[hidden]')) continue;
        const cs = getComputedStyle(el); if (cs.visibility === 'hidden' || cs.display === 'none' || cs.opacity === '0') continue;
        const range = document.createRange(); range.selectNodeContents(n);
        for (const r of range.getClientRects()) {
          if (r.width < 2 || r.height < 2) continue;
          // only the part of the text that is on screen can be covered: test the middle of that part, and skip text that is entirely off screen
          const vl = Math.max(0, r.left), vr = Math.min(innerWidth, r.right), vt = Math.max(0, r.top), vb = Math.min(vh, r.bottom);
          if (vr - vl < 2 || vb - vt < 2) continue;
          const x = (vl + vr) / 2; const yy = (vt + vb) / 2;
          const top = document.elementFromPoint(x, yy); if (!top) continue;
          if (el.contains(top) || top.contains(el)) continue;
          if (el.closest('.visually-hidden,.lr-sr,.skip')) continue;
          const key = sel(el) + '|' + t.slice(0, 24); if (seen.has(key)) continue; seen.add(key);
          out.push({ text: t.slice(0, 40), el: sel(el), over: sel(top) });
        }
      }
      return out;
    };

const BOXES = () => {
    const sel = (e) => e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + (e.className && typeof e.className === 'string' ? '.' + e.className.trim().split(/\s+/).slice(0, 2).join('.') : '');
    const cramped = [], side = [], hair = [];
    for (const el of document.querySelectorAll('body *')) {
      const cs = getComputedStyle(el); if (cs.display === 'none' || el.closest('.visually-hidden,.lr-sr')) continue;
      const fs = parseFloat(cs.fontSize);
      const bw = ['Top', 'Right', 'Bottom', 'Left'].map((s) => parseFloat(cs['border' + s + 'Width']) || 0);
      const bs = ['Top', 'Right', 'Bottom', 'Left'].map((s) => cs['border' + s + 'Style'] !== 'none' && cs['border' + s + 'Style'] !== 'hidden');
      const hasBg = cs.backgroundColor !== 'rgba(0, 0, 0, 0)' && cs.backgroundColor !== 'transparent';
      const visibleBorder = bw.some((x, i) => x > 0 && bs[i]);
      const hasText = [...el.childNodes].some((c) => c.nodeType === 3 && c.textContent.trim());
      // a box: has a background or a border, and holds its own text
      if (hasText && (hasBg || visibleBorder) && el.offsetWidth > 0) {
        const pl = parseFloat(cs.paddingLeft), pr = parseFloat(cs.paddingRight), pt = parseFloat(cs.paddingTop), pb = parseFloat(cs.paddingBottom);
        const tight = Math.min(pl, pr) < 0.45 * fs || Math.min(pt, pb) < 0.2 * fs;
        const pillLike = cs.display.includes('inline') || el.tagName === 'BUTTON' || el.tagName === 'A' || el.tagName === 'SPAN';
        if (tight && pillLike && !(cs.display === 'inline' && !hasBg && !visibleBorder)) cramped.push(`${sel(el)} pad ${pt}/${pr}/${pb}/${pl} fs ${fs.toFixed(1)} "${el.textContent.trim().slice(0, 24)}"`);
      }
      const sides = bw.filter((x, i) => x >= 2 && bs[i]).length;
      if (sides === 1 && bw.filter((x) => x > 0).length === 1 && (bw[1] >= 2 || bw[3] >= 2) && el.offsetWidth > 40) side.push(`${sel(el)} border ${bw.join('/')}`);
      if (cs.boxShadow !== 'none') { const blur = (cs.boxShadow.match(/(-?\d+(?:\.\d+)?)px/g) || []).map(parseFloat); const maxBlur = Math.max(0, ...blur); if (visibleBorder && bw.every((x) => x <= 1.01) && maxBlur >= 14 && el.offsetWidth > 100) hair.push(`${sel(el)} shadow ${cs.boxShadow.slice(0, 60)}`); }
    }
    return { cramped, side, hair };
  };

async function measure(page) {
  const total = await page.evaluate(() => document.documentElement.scrollHeight);
  const occluded = [];
  for (let y = 0; y < total; y += 700) {
    await page.evaluate((yy) => window.scrollTo({ top: yy, behavior: 'instant' }), y);
    await page.waitForTimeout(250);
    occluded.push(...(await page.evaluate(OCCLUSION)));
  }
  await page.evaluate(() => window.scrollTo(0, 0));
  const rest = await page.evaluate(BOXES);
  return { occluded, cramped: rest.cramped, sideTab: rest.side, hairlineShadow: rest.hair };
}

const results = [];
for (const w of WIDTHS) for (const v of VERSIONS) for (const p of PAGES) {
  const ctx = await browser.newContext({ viewport: { width: w, height: 900 }, hasTouch: w < 800, isMobile: w < 800 });
  const page = await ctx.newPage();
  const url = `${v}${p}`;
  await page.goto(`http://127.0.0.1:${PORT}/${url}`, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  const hasLanyard = (await page.locator('[data-lanyard-reserve]').count()) > 0;
  if (hasLanyard) { await page.locator('[data-lanyard-reserve]').scrollIntoViewIfNeeded(); await page.waitForSelector('[data-slot="team-lanyard-rail"]:not([data-mode="pending"])'); await page.waitForTimeout(1500); await page.evaluate(() => window.scrollTo(0, 0)); }
  results.push({ page: `/${url}`, width: w, state: 'hydrated', ...(await measure(page)) });
  await page.evaluate(() => document.querySelectorAll('details').forEach((d) => { d.open = true; }));
  await page.waitForTimeout(500);
  results.push({ page: `/${url}`, width: w, state: 'accordions open', ...(await measure(page)) });
  if (hasLanyard) {
    // Turn a badge over by keyboard, then wait for the flip to finish, so the hidden face and the drawn controls are tested in their settled state.
    await page.locator('[data-lanyard-reserve]').scrollIntoViewIfNeeded();
    await page.locator('[data-badge]').nth(Number((await page.locator('[data-slot="team-lanyard-rail"]').getAttribute('data-active')) || 0)).focus();
    await page.keyboard.press('Enter');
    await page.waitForTimeout(1800);
    results.push({ page: `/${url}`, width: w, state: 'badge turned over', ...(await measure(page)) });
  }
  const form = page.locator('form[data-simulated-enquiry]');
  if (await form.count()) {
    // The enquiry form after it has been sent (simulated): the result box appears, and must pass the same checks.
    await form.scrollIntoViewIfNeeded();
    await form.waitFor();
    await page.waitForFunction(() => document.querySelector('form[data-simulated-enquiry]')?.getAttribute('data-hydrated') === 'true');
    await form.getByLabel(/your name/i).fill('Test Person');
    await form.getByLabel(/email/i).fill('test@example.com');
    await form.getByRole('button', { name: /send/i }).click();
    await page.waitForTimeout(400);
    results.push({ page: `/${url}`, width: w, state: 'enquiry sent', ...(await measure(page)) });
  }
  await ctx.close();
}
await browser.close();
srv.kill();

const keys = ['occluded', 'cramped', 'sideTab', 'hairlineShadow'];
const totals = Object.fromEntries(keys.map((k) => [k, results.reduce((a, r) => a + r[k].length, 0)]));
fs.mkdirSync(path.dirname(outFile), { recursive: true });
fs.writeFileSync(outFile, JSON.stringify({ tool: 'apps/cass/evidence/design-audit.mjs', states: ['hydrated', 'accordions open', 'badge turned over (designed and mix homes)', 'enquiry sent'], widths: WIDTHS, pages: PAGES, totals, results }, null, 1));
console.log('totals', JSON.stringify(totals), 'checks', results.length);
for (const r of results) for (const k of keys) for (const x of r[k]) console.log(r.page, r.width, r.state, k, JSON.stringify(x));
