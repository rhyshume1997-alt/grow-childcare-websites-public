// The six staff badges are six close shades of the one green family (not identical, no terracotta), and the text printed on each stays at 4.5:1 or better.
// The contrast is measured on the real rendered pixels (the background with that text hidden), so the header gradient and gloss are included.
// The full measurement of every text element, front and back, is evidence/measure-badge-contrast.mjs; this keeps the weakest elements guarded.
import { test, expect } from './fixtures.mjs';

const onlyTwoWidths = (info) => test.skip(!/@(1440|390)$/.test(info.project.name), 'checked at 1440 (the rail) and 390 (the carousel)');
const FRONT = ['.lr-org', '.lr-name', '.lr-service', '.lr-hint'];

async function mount(page) {
  await page.goto('/designed', { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(() => document.querySelector('[data-lanyard-reserve]')?.scrollIntoView({ block: 'center', behavior: 'instant' }));
  await page.waitForSelector('[data-badge]');
  await page.waitForTimeout(2200); // the badges drop in and settle first
}

test.describe('staff badges: six green shades', () => {
  test('the six strap and header colours are all different, all green, none terracotta', async ({ page }, info) => {
    onlyTwoWidths(info);
    await mount(page);
    const cols = await page.evaluate(() => [...document.querySelectorAll('[data-lanyard]')].slice(0, 6).map((root) => {
      const slot = root.closest('.lr-slot, .lr-cslot') ?? root;
      const cls = [...slot.classList].find((c) => /^lr-tone-\d$/.test(c));
      const tone = getComputedStyle(slot).color;
      const deep = getComputedStyle(slot).getPropertyValue('--lr-deep').trim();
      return { cls, tone, deep };
    }));
    expect(cols.length).toBe(6);
    expect(new Set(cols.map((c) => c.cls)).size, 'six different tone classes').toBe(6);
    expect(new Set(cols.map((c) => c.tone)).size, 'six different strap colours').toBe(6);
    expect(new Set(cols.map((c) => c.deep)).size, 'six different header colours').toBe(6);
    for (const c of cols) {
      const [r, g, b] = c.tone.match(/\d+/g).map(Number).map((v) => v / 255);
      const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
      const hue = d === 0 ? 0 : (mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60;
      const h = (hue + 360) % 360;
      expect(h, `${c.cls} ${c.tone} is in the green family`).toBeGreaterThan(80);
      expect(h, `${c.cls} ${c.tone} is in the green family`).toBeLessThan(185);
    }
  });

  test('the text on the front of every badge reaches 4.5:1 on the real rendered background (the header line is the weakest)', async ({ page, context }, info) => {
    onlyTwoWidths(info);
    await mount(page);
    const decoder = await context.newPage(); await decoder.goto('about:blank');
    const touch = /@390$/.test(info.project.name);
    const worst = [];
    for (let i = 0; i < 6; i++) {
      await page.evaluate(() => document.querySelector('[data-lanyard-reserve]')?.scrollIntoView({ block: 'center', behavior: 'instant' }));
      if (touch) { const d = await page.locator('.lr-dot').nth(i).boundingBox(); await page.mouse.click(d.x + d.width / 2, d.y + d.height / 2); await page.waitForTimeout(1200); }
      await page.evaluate(() => document.querySelector('[data-lanyard-reserve]')?.scrollIntoView({ block: 'center', behavior: 'instant' }));
      await page.waitForTimeout(300);
      for (const sel of FRONT) {
        const el = page.locator(`[data-lanyard="${i}"] [data-face="front"] ${sel}`).first();
        const info2 = await el.evaluate((node) => {
          const cs = getComputedStyle(node); const r = node.getBoundingClientRect();
          const color = cs.color; // read before the text is hidden
          let op = 1; for (let a = node; a && a !== document.body; a = a.parentElement) op *= parseFloat(getComputedStyle(a).opacity);
          node.__saved = [];
          for (const t of [node, ...node.querySelectorAll('*')]) { node.__saved.push([t, t.getAttribute('style')]); t.style.setProperty('color', 'transparent', 'important'); t.style.setProperty('-webkit-text-fill-color', 'transparent', 'important'); t.style.setProperty('text-shadow', 'none', 'important'); }
          return { color, op, x: r.x, y: r.y, w: r.width, h: r.height };
        });
        const cw = Math.max(2, Math.round(info2.w * 0.7 - 8)), ch = Math.max(2, Math.round(info2.h * 0.55 - 4));
        const png = await page.screenshot({ clip: { x: Math.round(info2.x + (info2.w - cw) / 2), y: Math.round(info2.y + (info2.h - ch) / 2), width: cw, height: ch } });
        await el.evaluate((node) => { for (const [t, s] of node.__saved) { if (s === null) t.removeAttribute('style'); else t.setAttribute('style', s); } });
        const min = await decoder.evaluate(async ({ b64, color, op }) => {
          const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode();
          const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const g = c.getContext('2d'); g.drawImage(img, 0, 0);
          const d = g.getImageData(0, 0, c.width, c.height).data; const m = color.match(/[\d.]+/g).map(Number); const alpha = (m[3] ?? 1) * op;
          const lin = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
          const L = (r, g2, b2) => 0.2126 * lin(r) + 0.7152 * lin(g2) + 0.0722 * lin(b2);
          let min = 99;
          for (let p = 0; p < d.length; p += 4) { const eff = [0, 1, 2].map((k) => m[k] * alpha + d[p + k] * (1 - alpha)); const a = L(...eff), b2 = L(d[p], d[p + 1], d[p + 2]); const cr = (Math.max(a, b2) + 0.05) / (Math.min(a, b2) + 0.05); if (cr < min) min = cr; }
          return min;
        }, { b64: png.toString('base64'), color: info2.color, op: info2.op });
        worst.push({ badge: i + 1, sel, min: +min.toFixed(2) });
      }
    }
    for (const w of worst) expect(w.min, `badge ${w.badge} ${w.sel}`).toBeGreaterThanOrEqual(4.5);
    expect(worst.length).toBe(24);
  });
});
