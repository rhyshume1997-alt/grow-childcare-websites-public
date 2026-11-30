// Measures the interface system on every page of every version, at 390 and 1440: buttons, boxes, markers, link
// rows, tap targets and the script font. Prints a summary and writes JSON. Run with the static server on 4301:
//   node apps/wedding-creche/tests/ui-audit.mjs [out.json]
import { chromium } from '@playwright/test';
import fs from 'node:fs';
const BASE = process.env.BASE || 'http://127.0.0.1:4301';
const PAGES = ['/', ...['plain', 'designed', 'mix'].flatMap((v) => [`/${v}`, `/${v}/our-childcare`, `/${v}/enquire`, `/${v}/privacy`])];
const out = process.argv[2];
const browser = await chromium.launch();
const report = [];
for (const [w, h] of [[390, 844], [1440, 900]]) {
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  for (const url of PAGES) {
    await page.goto(BASE + url); await page.evaluate(() => document.fonts.ready);
    const r = await page.evaluate(() => {
      const vis = (e) => { const b = e.getBoundingClientRect(); const s = getComputedStyle(e); return b.width > 0 && b.height > 0 && s.visibility !== 'hidden' && !e.closest('[hidden]'); };
      const sig = (e) => { const s = getComputedStyle(e); const b = e.getBoundingClientRect(); return { h: Math.round(b.height), radius: s.borderTopLeftRadius, border: `${s.borderTopWidth} ${s.borderTopStyle}`, weight: s.fontWeight, size: s.fontSize, pad: `${s.paddingTop} ${s.paddingLeft}`, bg: s.backgroundColor, inset: /inset/.test(s.boxShadow), before: getComputedStyle(e, '::before').content !== 'none' && getComputedStyle(e, '::before').borderTopStyle !== 'none' }; };
      const buttons = [...document.querySelectorAll('main a.btn, main a.s-btn, main button, main .btn, main .s-btn, header .btn, header .s-btn')].filter(vis).filter((e) => !e.closest('.cal-grid') && !e.matches('.cal-nav, .cal-toggle, [role="tab"], [data-invitation-open], [data-invitation-close]'))
        .map((e) => ({ text: e.textContent.trim().slice(0, 30), cls: e.className, ...sig(e) }));
      const flags = [...document.querySelectorAll('.fact-flag')].filter(vis).map((e) => { const s = getComputedStyle(e); return `${s.borderTopStyle}|${s.borderTopLeftRadius}|${s.fontSize}|${s.fontWeight}|${s.backgroundColor}|${s.color}`; });
      const dotted = [...document.querySelectorAll('main *')].filter(vis).filter((e) => /dotted|dashed/.test(getComputedStyle(e).textDecorationStyle) && getComputedStyle(e).textDecorationLine !== 'none').length;
      const boxes = [...document.querySelectorAll('main *')].filter(vis).filter((e) => { const s = getComputedStyle(e); return s.borderTopStyle !== 'none' && parseFloat(s.borderTopWidth) > 0 && s.borderLeftStyle !== 'none' && parseFloat(s.borderLeftWidth) > 0 && e.getBoundingClientRect().height > 60 && !e.matches('input, select, textarea, button, a, .cal-day, fieldset, .fact-flag'); })
        .map((e) => { const s = getComputedStyle(e); return { cls: (e.className.baseVal ?? e.className).toString().split(' ')[0], border: `${s.borderTopWidth} ${s.borderTopStyle}`, radius: s.borderTopLeftRadius, shadow: s.boxShadow !== 'none', inset: /inset/.test(s.boxShadow), double: s.borderTopStyle === 'double' }; });
      const small = [...document.querySelectorAll('a, button, input, select, summary, label.check, label.s-check, [role="radio"]')].filter(vis)
        .filter((e) => !(e.matches('a') && e.closest('p, li, dd, td') && getComputedStyle(e).display === 'inline'))
        .filter((e) => !e.closest('.honey, .skip-link') && !e.matches('.skip-link, input[type="checkbox"], input[type="radio"]'))
        .map((e) => { const b = e.getBoundingClientRect(); return { t: (e.textContent || e.getAttribute('aria-label') || e.tagName).trim().slice(0, 28), w: Math.round(b.width), h: Math.round(b.height) }; })
        .filter((x) => x.h < 44 || x.w < 44);
      const script = [...document.querySelectorAll('body *')].filter(vis).filter((e) => [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && /Petit Formal Script/.test(getComputedStyle(e).fontFamily))
        .map((e) => e.textContent.replace(/\(.*?\)/g, '').trim()).filter((t) => t.split(/\s+/).length > 4 || t.length > 28);
      return { buttons, flags: [...new Set(flags)], dotted, boxes, small, script };
    });
    report.push({ url, w, ...r });
  }
  await page.close();
}
await browser.close();
if (out) fs.writeFileSync(out, JSON.stringify(report, null, 1));
const uniq = (a) => [...new Set(a)];
for (const v of ['/ (choose)', 'plain', 'designed', 'mix']) {
  const rows = report.filter((r) => (v.startsWith('/') ? r.url === '/' : r.url.startsWith('/' + v)));
  const b = rows.flatMap((r) => r.buttons);
  console.log(`\n== ${v}`);
  console.log(` buttons: ${b.length}; heights ${uniq(b.map((x) => x.h)).sort((a, z) => a - z).join(',')}; radii ${uniq(b.map((x) => x.radius)).join(',')}; weights ${uniq(b.map((x) => x.weight)).join(',')}; borders ${uniq(b.map((x) => x.border)).join(',')}; inner frames ${b.filter((x) => x.before || x.inset).length}`);
  console.log(` markers: ${uniq(rows.flatMap((r) => r.flags)).length} styles: ${uniq(rows.flatMap((r) => r.flags)).join(' || ')}`);
  console.log(` dotted/dashed text decorations: ${rows.reduce((n, r) => n + r.dotted, 0)}`);
  const bx = rows.flatMap((r) => r.boxes);
  console.log(` boxes: ${bx.length}; borders ${uniq(bx.map((x) => x.border)).join(',')}; radii ${uniq(bx.map((x) => x.radius)).join(',')}; with shadow ${bx.filter((x) => x.shadow).length}; nested/inset or double ${bx.filter((x) => x.inset || x.double).length} (${uniq(bx.filter((x) => x.inset || x.double).map((x) => x.cls)).join(',')})`);
  const sm = rows.flatMap((r) => r.small.map((s) => `${r.w}:${s.t}(${s.w}x${s.h})`));
  console.log(` tap targets under 44px: ${sm.length}${sm.length ? ': ' + uniq(sm).slice(0, 12).join(' | ') : ''}`);
  const sc = uniq(rows.flatMap((r) => r.script));
  console.log(` long script text: ${sc.length}${sc.length ? ': ' + sc.slice(0, 6).join(' | ') : ''}`);
}
