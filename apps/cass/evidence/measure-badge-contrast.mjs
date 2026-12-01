// Measures the rendered contrast of every text element on all six staff badges (front and back).
// For each element: the text colour is read from the computed style (with the opacity of the element and its ancestors), and the background is read
// from the real pixels, taken with that element's text made transparent, so gradients and overlays are included. The worst pixel counts.
// Usage: node badge-contrast.mjs <distDir> <out.json> <port>
import { chromium } from '/home/user/grow-childcare-websites/node_modules/@playwright/test/index.mjs';
import { spawn } from 'node:child_process';
import fs from 'node:fs';

const [dist, outFile, port = '4410'] = process.argv.slice(2);
const srv = spawn('node', ['packages/testing/scripts/static-server.mjs', dist, port], { cwd: '/home/user/grow-childcare-websites', stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));
const base = `http://127.0.0.1:${port}`;
const b = await chromium.launch();

const FRONT = ['.lr-org', '.lr-sample', '.lr-name', '.lr-service', '.lr-hint'];
const BACK = ['.lr-bandtext--l', '.lr-bandtext--r', '.lr-idstrip', '.lr-back-name', '.lr-back-team', '.lr-bio', '.lr-link'];
const rows = [];

async function decoderFor(ctx) { const p = await ctx.newPage(); await p.goto('about:blank'); return p; }

async function measure(page, decoder, mode, version, i, face, root, sel) {
  const loc = page.locator(`${root} ${sel}`);
  const n = await loc.count();
  for (let k = 0; k < n; k++) {
    const el = loc.nth(k);
    const info = await el.evaluate((node) => {
      const cs = getComputedStyle(node);
      if (cs.display === 'none' || cs.visibility === 'hidden') return null;
      const r = node.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return null;
      let op = 1; for (let a = node; a && a !== document.body; a = a.parentElement) op *= parseFloat(getComputedStyle(a).opacity);
      if (!node.textContent.trim()) return null;
      const bw = Math.max(parseFloat(cs.borderTopWidth) || 0, parseFloat(cs.borderLeftWidth) || 0);
      const rad = Math.min(parseFloat(cs.borderTopLeftRadius) || 0, r.height / 2);
      return { color: cs.color, op, x: r.x, y: r.y, w: r.width, h: r.height, bw, rad, text: node.textContent.trim().replace(/\s+/g, ' ').slice(0, 30), inset: bw };
    });
    if (!info) continue;
    // hide this element's text (and its children's) so only the background is in the picture
    await el.evaluate((node) => {
      node.__saved = [];
      for (const t of [node, ...node.querySelectorAll('*')]) { node.__saved.push([t, t.getAttribute('style')]); t.style.setProperty('color', 'transparent', 'important'); t.style.setProperty('-webkit-text-fill-color', 'transparent', 'important'); t.style.setProperty('text-shadow', 'none', 'important'); }
    });
    const pad = info.inset + 3;
    // The badges tilt as they swing, so the element's box also holds a little of whatever is beside it. Sample only the middle of the box.
    const cw = Math.max(2, Math.round(info.w * 0.7 - 2 * pad)), ch = Math.max(2, Math.round(info.h * 0.55 - pad));
    const clip = { x: Math.round(info.x + (info.w - cw) / 2), y: Math.round(info.y + (info.h - ch) / 2), width: cw, height: ch };
    const vp = page.viewportSize();
    if (clip.x < 0 || clip.y < 0 || clip.x + clip.width > vp.width || clip.y + clip.height > vp.height || [clip.x, clip.y, clip.width, clip.height].some((v) => !Number.isFinite(v))) {
      await el.evaluate((node) => { for (const [t, s] of node.__saved) { if (s === null) t.removeAttribute('style'); else t.setAttribute('style', s); } });
      console.log('skipped (outside the viewport):', mode, version, 'badge', i + 1, face, sel, JSON.stringify(clip)); continue;
    }
    const png = await page.screenshot({ clip });
    await el.evaluate((node) => { for (const [t, s] of node.__saved) { if (s === null) t.removeAttribute('style'); else t.setAttribute('style', s); } });
    const res = await decoder.evaluate(async ({ b64, color, op }) => {
      const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode();
      const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const g = c.getContext('2d'); g.drawImage(img, 0, 0);
      const d = g.getImageData(0, 0, c.width, c.height).data;
      const m = color.match(/[\d.]+/g).map(Number); const ink = m.slice(0, 3); const alpha = (m[3] ?? 1) * op;
      const lin = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
      const L = (r, g2, b2) => 0.2126 * lin(r) + 0.7152 * lin(g2) + 0.0722 * lin(b2);
      const cs = []; let bgR = 0, bgG = 0, bgB = 0, n = 0;
      for (let p = 0; p < d.length; p += 4) {
        const bg = [d[p], d[p + 1], d[p + 2]]; bgR += bg[0]; bgG += bg[1]; bgB += bg[2]; n++;
        const eff = ink.map((v, k) => v * alpha + bg[k] * (1 - alpha));
        const l1 = L(...eff), l2 = L(...bg); const hi = Math.max(l1, l2), lo = Math.min(l1, l2);
        cs.push((hi + 0.05) / (lo + 0.05));
      }
      cs.sort((a, b) => a - b);
      return { min: cs[0], p05: cs[Math.floor(cs.length * 0.05)], median: cs[Math.floor(cs.length / 2)], bg: [Math.round(bgR / n), Math.round(bgG / n), Math.round(bgB / n)] };
    }, { b64: png.toString('base64'), color: info.color, op: info.op });
    rows.push({ mode, version, badge: i, face, el: sel, text: info.text, ink: info.color, opacity: +info.op.toFixed(2), bg: res.bg, min: +res.min.toFixed(2), p05: +res.p05.toFixed(2), median: +res.median.toFixed(2) });
  }
}

for (const [mode, w, version] of [['rail', 1440, 'designed'], ['rail', 1440, 'mix'], ['carousel', 390, 'mix'], ['carousel', 390, 'designed']]) {
  const touch = mode === 'carousel';
  const ctx = await b.newContext({ viewport: { width: w, height: 900 }, deviceScaleFactor: 2, hasTouch: touch, isMobile: touch });
  const page = await ctx.newPage(); const decoder = await decoderFor(ctx);
  await page.goto(`${base}/${version}`, { waitUntil: 'networkidle' }); await page.evaluate(() => document.fonts.ready);
  await page.locator('[data-lanyard-reserve]').scrollIntoViewIfNeeded();
  await page.evaluate(() => document.querySelector('[data-lanyard-reserve]')?.scrollIntoView({ block: 'center', behavior: 'instant' }));
  await page.waitForSelector('[data-badge]'); await page.waitForTimeout(1800);
  for (let i = 0; i < 6; i++) {
    const root = `[data-lanyard="${i}"]`;
    await page.evaluate(() => document.querySelector('[data-lanyard-reserve]')?.scrollIntoView({ block: 'center', behavior: 'instant' })); await page.waitForTimeout(500);
    if (mode === 'carousel') { const d = await page.locator('.lr-dot').nth(i).boundingBox(); await page.mouse.click(d.x + d.width / 2, d.y + d.height / 2); await page.waitForTimeout(1200); }
    for (const s of FRONT) await measure(page, decoder, mode, version, i, 'front', `${root} [data-face="front"]`, s);
    await page.evaluate(() => document.querySelector('[data-lanyard-reserve]')?.scrollIntoView({ block: 'center', behavior: 'instant' })); await page.waitForTimeout(300);
    const bb = await page.locator(`[data-badge="${i}"]`).boundingBox();
    await page.mouse.click(bb.x + bb.width / 2, bb.y + bb.height * 0.62); await page.waitForTimeout(1500);
    for (const s of BACK) await measure(page, decoder, mode, version, i, 'back', `${root} [data-face="back"]`, s);
    await page.locator(`${root} [data-turn-back]`).click(); await page.waitForTimeout(1300);
  }
  await ctx.close();
}
fs.writeFileSync(outFile, JSON.stringify(rows, null, 1));
// summary per badge: the worst element (by the worst pixel) in each mode
const per = {};
for (const r of rows) { const k = `${r.mode}/${r.version}/badge${r.badge + 1}`; if (!per[k] || r.min < per[k].min) per[k] = r; }
for (const [k, r] of Object.entries(per)) console.log(k.padEnd(26), 'worst', String(r.min).padEnd(5), `${r.face} ${r.el} "${r.text}" ink ${r.ink} on rgb(${r.bg})`);
const below = rows.filter((r) => r.min < 4.5);
console.log(`elements measured: ${rows.length}, below 4.5 at the worst pixel: ${below.length}`);
await b.close(); srv.kill();
