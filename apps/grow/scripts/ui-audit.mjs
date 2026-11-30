// UI consistency audit: measures every button, marker (pill), box and link row on every page of every version at 390 and 1440.
// Run: node apps/grow/scripts/ui-audit.mjs [--json]   (serves apps/grow/dist on port 4308)
import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url)), repo = path.resolve(here, '../../..');
const SLUGS = ['', '/about', '/careers', '/training', '/team', '/partnerships', '/staff', '/our-services', '/contact', '/privacy'];
export async function audit(base, versions = ['plain', 'designed', 'mix']) {
  const browser = await chromium.launch(); const out = [];
  try {
    for (const v of versions) for (const [w, h] of [[1440, 900], [390, 844]]) {
      const ctx = await browser.newContext({ viewport: { width: w, height: h }, reducedMotion: 'reduce' }); const page = await ctx.newPage();
      for (const s of SLUGS) {
        await page.goto(`${base}/${v}${s}`); await page.waitForTimeout(150);
        const r = await page.evaluate(() => {
          const cs = (e) => getComputedStyle(e), px = (x) => parseFloat(x), vis = (e) => { const b = e.getBoundingClientRect(); return b.width > 0 && b.height > 0 && cs(e).visibility !== 'hidden'; };
          const res = { buttons: [], markers: [], boxes: [], rows: [], small: [], decos: [], pairs: [] };
          for (const e of document.querySelectorAll('a.button, a.btn, form.enquiry button, button.btn')) { if (!vis(e)) continue; const c = cs(e), b = e.getBoundingClientRect(); const bg = c.backgroundColor, solid = !/rgba\(0, 0, 0, 0\)|transparent/.test(bg) && bg !== cs(document.body).backgroundColor; const ps = getComputedStyle(e, '::before'), pa = getComputedStyle(e, '::after');
            res.buttons.push({ t: e.textContent.trim().slice(0, 28), h: Math.round(b.height * 10) / 10, w: Math.round(b.width), r: c.borderRadius, pad: `${c.paddingTop} ${c.paddingRight}`, fw: c.fontWeight, bw: c.borderTopWidth, solid, inner: ps.content !== 'none' && ps.content !== 'normal', arrow: pa.content !== 'none' && pa.content !== 'normal' || !!e.querySelector('.arrow'), cls: e.className }); }
          for (const e of document.querySelectorAll('.draft, .fact-flag')) { if (!vis(e)) continue; const c = cs(e), b = e.getBoundingClientRect(); res.markers.push({ t: e.textContent.trim().slice(0, 30), h: Math.round(b.height * 10) / 10, fs: c.fontSize, r: c.borderRadius, bs: c.borderTopStyle, bg: c.backgroundColor, ff: c.fontFamily.slice(0, 14) }); }
          for (const e of document.querySelectorAll('.quick, .business, .vacancy, .empty-state, .to-supply, .pending, .nudge, .service .svc-body, .frame, .profile, [data-enquiry-result]:not(:empty), .box, .card')) { if (!vis(e)) continue; const c = cs(e), ps = getComputedStyle(e, '::before'); res.boxes.push({ cls: e.className.toString().slice(0, 30), bw: c.borderTopWidth, bs: c.borderTopStyle, r: c.borderRadius, pad: c.paddingTop + ' ' + c.paddingLeft, sh: c.boxShadow === 'none' ? 'none' : 'shadow', outline: c.outlineStyle !== 'none' && c.outlineWidth !== '0px', inner: ps.content !== 'none' && ps.content !== 'normal' && ps.borderTopStyle !== 'none' }); }
          for (const e of document.querySelectorAll('a, button, input, select, textarea, summary')) { if (!vis(e) || e.closest('[data-version-bar]') || e.classList.contains('skip')) continue; const b = e.getBoundingClientRect(); const inlineInText = cs(e).display === 'inline' && e.closest('p, li, dd'); if (!inlineInText && b.height < 43.5) res.small.push({ t: (e.textContent || e.name || '').trim().slice(0, 26), h: Math.round(b.height * 10) / 10 }); }
          for (const e of document.querySelectorAll('*')) { const c = cs(e); if (!e.childNodes.length) continue; if (/dotted|dashed/.test(c.textDecorationStyle) && c.textDecorationLine !== 'none') res.decos.push(e.tagName + '.' + e.className); if (/dashed|dotted/.test(c.borderTopStyle + c.borderBottomStyle + c.borderLeftStyle) && vis(e)) res.decos.push('border:' + e.tagName + '.' + e.className); }
          for (const g of document.querySelectorAll('.work-routes, .quick-work, .quick-businesses')) { const hs = [...g.querySelectorAll('a')].filter(vis).map((a) => Math.round(a.getBoundingClientRect().height * 10) / 10); if (hs.length > 1 && new Set(hs).size > 1) res.pairs.push(hs.join('/')); }
          return res;
        });
        out.push({ v, w, s: s || '/', ...r });
      }
      await ctx.close();
    }
  } finally { await browser.close(); }
  return out;
}
if (import.meta.url === `file://${process.argv[1]}`) {
  const server = spawn('node', [path.join(repo, 'packages/testing/scripts/static-server.mjs'), path.join(repo, 'apps/grow/dist'), '4308'], { stdio: 'ignore' }); await new Promise((r) => setTimeout(r, 700));
  try {
    const rows = await audit('http://127.0.0.1:4308');
    const uniq = (f) => { const m = new Map(); for (const r of rows) for (const k of f(r)) m.set(k, (m.get(k) ?? 0) + 1); return [...m.entries()].map(([k, n]) => `${n}\t${k}`).sort().join('\n'); };
    const J = (a) => a.join(' | ');
    if (process.argv.includes('--json')) console.log(JSON.stringify(rows)); else {
      console.log('BUTTON variants (version, type, height, radius, padding, weight, border, inner pseudo border, arrow):');
      console.log(uniq((r) => r.buttons.map((b) => J([r.v, b.solid ? 'primary' : 'secondary', b.h >= 47.5 ? '>=48' : b.h, b.r, b.pad, b.fw, b.bw, b.inner ? 'DOUBLE' : '-', b.arrow ? 'arrow' : 'no-arrow']))));
      console.log('\nMARKER variants (version, size, radius, border style, background, font):');
      console.log(uniq((r) => r.markers.map((m) => J([r.v, m.fs, m.r, m.bs, m.bg, m.ff]))));
      console.log('\nBOX variants (version, border, radius, shadow, outline, double):');
      console.log(uniq((r) => r.boxes.map((b) => J([r.v, b.cls, b.bw + ' ' + b.bs, b.r, b.sh, b.outline ? 'OUTLINE' : '-', b.inner ? 'DOUBLE' : '-']))));
      console.log('\nSMALL TAP TARGETS under 44px (version, width, page, text, height):');
      console.log(uniq((r) => r.small.map((b) => J([r.v, r.w, r.s, b.t, b.h]))));
      console.log('\nDOTTED/DASHED:');
      console.log(uniq((r) => r.decos.map((d) => J([r.v, d]))));
      console.log('\nUNEQUAL BUTTON PAIRS:');
      console.log(uniq((r) => r.pairs.map((p) => J([r.v, r.w, r.s, p]))));
    }
  } finally { server.kill(); }
}
