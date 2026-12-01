// W-06: text contrast measured against the RENDERED background, paper texture included. For every visible text
// element on every page of every version, at 390 and 1440: take the element's text colour, then render the same page
// with all text (and underlines, markers and shadows) made invisible, and find the lightest and darkest background
// pixels inside the element's content box. The worst of the two gives the element's contrast.
// Run with the static server on 4301: node apps/wedding-creche/tests/w06-contrast.mjs <out-dir>
import { chromium } from '@playwright/test';
import fs from 'node:fs';
const OUT = process.argv[2]; fs.mkdirSync(OUT, { recursive: true });
const BASE = process.env.BASE || 'http://127.0.0.1:4301';
const PAGES = ['/', ...['plain', 'designed', 'mix'].flatMap((v) => [`/${v}`, `/${v}/our-childcare`, `/${v}/enquire`, `/${v}/privacy`])];
const b = await chromium.launch();
const all = [];
for (const w of [390, 1440]) {
  const p = await b.newPage({ viewport: { width: w, height: 900 }, deviceScaleFactor: 1, reducedMotion: 'reduce' });
  for (const url of PAGES) {
    await p.goto(BASE + url); await p.evaluate(() => document.fonts.ready);
    // Answers are read with their question open, so measure them open.
    await p.evaluate(() => document.querySelectorAll('details').forEach((d) => { d.open = true; }));
    await p.waitForTimeout(100);
    const items = await p.evaluate(() => {
      const out = [];
      for (const e of document.querySelectorAll('body *')) {
        if (!['#text'].some(() => [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()))) continue;
        const s = getComputedStyle(e); const r = e.getBoundingClientRect();
        if (r.width < 4 || r.height < 4 || s.visibility === 'hidden' || +s.opacity === 0 || e.closest('[hidden], .visually-hidden, [aria-hidden="true"]')) continue;
        const size = parseFloat(s.fontSize), weight = parseInt(s.fontWeight, 10);
        const tag = e.tagName.toLowerCase();
        const cat = /^h[1-4]$/.test(tag) || e.matches('.section-title, .s-h2, .s-script, .menu-title, .otd-title, .tp-little-title') ? 'heading'
          : e.closest('a') ? 'link' : (size < 16 || e.matches('.fact-flag, .kicker, .s-placecard-for, .placecard-for, .collection-tier, .s-tier, dt, .hint, .s-muted, .cal-note')) ? 'small label' : 'body';
        // Only the rectangles this element's own text occupies: not its children's backgrounds (pills, controls).
        const rects = [];
        for (const n of e.childNodes) {
          if (n.nodeType !== 3 || !n.textContent.trim()) continue;
          const range = document.createRange(); range.selectNodeContents(n);
          for (const q of range.getClientRects()) if (q.width > 2 && q.height > 2) rects.push([Math.round(q.left + scrollX), Math.round(q.top + scrollY), Math.round(q.width), Math.round(q.height)]);
        }
        if (!rects.length) continue;
        out.push({ text: e.textContent.trim().replace(/\s+/g, ' ').slice(0, 40), cat, color: s.color, size, weight,
          large: size >= 24 || (size >= 18.66 && weight >= 700), rects,
          textured: (() => { for (let n = e; n; n = n.parentElement) { const bi = getComputedStyle(n).backgroundImage; if (bi && bi !== 'none') return true; if (getComputedStyle(n).backgroundColor !== 'rgba(0, 0, 0, 0)') return false; } return false; })() });
      }
      return out;
    });
    await p.addStyleTag({ content: '*, *::before, *::after, *::marker { color: transparent !important; -webkit-text-fill-color: transparent !important; text-decoration-color: transparent !important; text-shadow: none !important; caret-color: transparent !important; outline: none !important; }' });
    const file = `${OUT}/${url.replace(/\//g, '_') || '_root'}-${w}.png`;
    await p.screenshot({ path: file, fullPage: true });
    all.push({ url, w, file, items });
  }
  await p.close();
}
await b.close();
fs.writeFileSync(`${OUT}/items.json`, JSON.stringify(all));
console.log('measured', all.reduce((n, x) => n + x.items.length, 0), 'text elements on', all.length, 'page renders');
