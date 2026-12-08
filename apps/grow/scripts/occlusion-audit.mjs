// Finds text that something else is painted over, in the finished state (hero plant grown, page-length stem fully grown).
// The drawings ignore the pointer, which also hides them from elementFromPoint, so this makes every drawn element hit-testable
// first, then samples a grid inside each piece of text and reports where the topmost element is not the text's own.
import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ALL_ROUTES = (process.env.GROW_VERSIONS ? process.env.GROW_VERSIONS.split(',') : ['plain', 'designed', 'mix']).flatMap((v) => ['', '/about', '/careers', '/training', '/team', '/partnerships', '/staff', '/our-services', '/contact', '/privacy'].map((p) => '/' + v + p).map((r) => r)).map((r) => r.replace(/\/$/, ''));
const here = path.dirname(fileURLToPath(import.meta.url)), repo = path.resolve(here, '../../..');
export async function occlusion(page) {
  // only the painted shapes become hit-testable (not the svg boxes), and stem lines are drawn 3px wide so a near miss counts
  // A constructable stylesheet (not addStyleTag) so the audit also runs under a strict style-src CSP.
  await page.evaluate((css) => { const sheet = new CSSStyleSheet(); sheet.replaceSync(css); document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet]; },
    '.spine path, .spine circle, .spine ellipse, .hp-svg path, .hp-svg circle, .hp-svg text { pointer-events: visiblePainted !important; } .spine path.stem, .hp-svg path.hp-stem { stroke-width: 3px !important; }');
  return page.evaluate(() => {
    const out = [];
    const desc = (e) => { const c = e.getAttribute('class'); const g = e.closest('.hp-g, .stem-g'); const gc = g ? (g.getAttribute('class') || '').replace(/\s+/g, '.') + (g.dataset.svc ? `[${g.dataset.svc}]` : '') : ''; const wd = e.closest('.hp-word'); return (e.tagName.toLowerCase() + (c ? '.' + c.trim().split(/\s+/).join('.') : '') + (wd ? ` (word leaf: ${wd.textContent.trim()})` : gc ? ` in ${gc}` : '')).slice(0, 110); };
    // a card's stretched link (the whole card is the link) is over the card's own text on purpose
    const own = (top, owner) => owner.contains(top) || top.contains(owner) || (top.tagName === 'A' && !!top.closest('.plate') && top.closest('.plate').contains(owner));
    const check = (owner, rects, label) => {
      let bad = 0, total = 0, by = {};
      for (const r of rects) { if (r.width < 2 || r.height < 2) continue; for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) { const x = r.left + ((i + 0.5) / 6) * r.width, y = r.top + ((j + 0.5) / 3) * r.height; if (x < 0 || y < 0 || x > innerWidth || y > innerHeight) continue; total++; const t = document.elementFromPoint(x, y); if (!t) continue; if (own(t, owner)) continue; if (owner.closest('.hp-word') && t.closest('.hp-word') === owner.closest('.hp-word')) continue; bad++; const k = desc(t); by[k] = (by[k] || 0) + 1; } }
      if (bad) out.push({ text: label, hits: `${bad}/${total}`, coveredBy: Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k, n]) => `${k} x${n}`) });
    };
    // visible text nodes (HTML)
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n = w.nextNode(); n; n = w.nextNode()) {
      const t = n.textContent.trim(); const el = n.parentElement; if (!t || !el || el.closest('svg, script, style, .sr-only, noscript')) continue;
      const cs = getComputedStyle(el); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity === 0) continue;
      const range = document.createRange(); range.selectNodeContents(n);
      const rects = [...range.getClientRects()].map((r) => ({ left: r.left, top: r.top, width: r.width, height: r.height })); // viewport coordinates
      if (!rects.length) continue;
      // scroll into view in steps so the points are on screen
      el.scrollIntoView({ block: 'center' });
      const rr = [...range.getClientRects()]; check(el, rr, t.slice(0, 40));
    }
    // SVG words: sample along the letters themselves (each letter's own box, carried through the leaf's rotation)
    for (const tx of document.querySelectorAll('.hp-svg text')) {
      if (tx.getBoundingClientRect().width === 0) continue; tx.scrollIntoView({ block: 'center' });
      const m = tx.getScreenCTM(); let bad = 0, total = 0; const by = {};
      for (let i = 0; i < tx.getNumberOfChars(); i++) {
        if (tx.textContent[i] === ' ') continue;
        const e = tx.getExtentOfChar(i);
        for (const [fx, fy] of [[0.5, 0.35], [0.5, 0.65], [0.25, 0.5], [0.75, 0.5]]) {
          const p = new DOMPoint(e.x + e.width * fx, e.y + e.height * fy).matrixTransform(m); if (p.x < 0 || p.y < 0 || p.x > innerWidth || p.y > innerHeight) continue; total++;
          const t = document.elementFromPoint(p.x, p.y); if (!t || t === tx || (t.closest('.hp-word') === tx.closest('.hp-word'))) continue; bad++; const k = desc(t); by[k] = (by[k] || 0) + 1;
        }
      }
      if (bad) out.push({ text: 'leaf word: ' + tx.textContent, hits: `${bad}/${total}`, coveredBy: Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k, n]) => `${k} x${n}`) });
    }
    // and the cruder test an overlay may use: do any two words' bounding boxes, or a word's box and a business name, intersect?
    const boxes = [...document.querySelectorAll('.hp-svg text')].filter((t) => t.getBoundingClientRect().width > 0).map((t) => ({ t: t.textContent, r: t.getBoundingClientRect() }));
    const names = [...document.querySelectorAll('.hero-label')].filter((e) => e.getBoundingClientRect().width > 0).map((e) => ({ t: 'name: ' + e.textContent.trim().slice(0, 30), r: e.getBoundingClientRect() }));
    const all = [...boxes, ...names];
    for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) { const a = all[i].r, b = all[j].r; if (a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top && (names.includes(all[i]) || names.includes(all[j]) || true)) out.push({ text: `box overlap: ${all[i].t} / ${all[j].t}`, hits: '-', coveredBy: [] }); }
    return out;
  });
}
if (import.meta.url === `file://${process.argv[1]}`) {
  const server = spawn('node', [path.join(repo, 'packages/testing/scripts/static-server.mjs'), path.join(repo, 'apps/grow/dist'), '4306'], { stdio: 'ignore' });
  await new Promise((r) => setTimeout(r, 700));
  const browser = await chromium.launch(); let all = 0;
  for (const [w, h] of [[1440, 900], [390, 844]]) for (const route of (process.argv[2] ? process.argv[2].split(',') : ALL_ROUTES)) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h } }); const page = await ctx.newPage();
    await page.goto('http://127.0.0.1:4306' + route); await page.waitForSelector('html.spine-on', { timeout: 1500 }).catch(() => {});
    await page.waitForFunction(() => document.getAnimations().every((a) => a.playState === 'finished'), null, { timeout: 15000 });
    await page.evaluate(() => window.__growSpine && window.__growSpine.apply(Infinity)); await page.waitForTimeout(400);
    const r = await occlusion(page); all += r.length;
    console.log(`\n${route} @${w}: ${r.length} text item(s) with something over them`); for (const x of r) console.log(`  "${x.text}" ${x.hits} covered by ${x.coveredBy.join(', ')}`);
    await ctx.close();
  }
  await browser.close(); server.kill(); console.log(`\ntotal ${all}`);
}
