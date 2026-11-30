// Measures what a design check looks at, on the built pages: text contrast against the real background, line height,
// line length (characters per line) and padding inside boxes. Prints findings. Local only: serves apps/grow/dist on 4303.
import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const ALL_ROUTES = (process.env.GROW_VERSIONS ? process.env.GROW_VERSIONS.split(',') : ['plain', 'designed', 'mix']).flatMap((v) => ['', '/about', '/careers', '/training', '/team', '/partnerships', '/staff', '/our-services', '/contact', '/privacy'].map((p) => '/' + v + p).map((r) => r)).map((r) => r.replace(/\/$/, ''));
const here = path.dirname(fileURLToPath(import.meta.url)), repo = path.resolve(here, '../../..');
const server = spawn('node', [path.join(repo, 'packages/testing/scripts/static-server.mjs'), path.join(repo, 'apps/grow/dist'), '4304'], { stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 700));
const browser = await chromium.launch();
const out = [];
for (const [w, h] of [[1440, 900], [390, 844]]) for (const route of ALL_ROUTES) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, reducedMotion: 'reduce' }); const page = await ctx.newPage();
  await page.goto('http://127.0.0.1:4304' + route); await page.waitForTimeout(500);
  const r = await page.evaluate(() => {
    const parse = (c) => { const m = c.match(/rgba?\(([^)]+)\)/); if (!m) return null; const p = m[1].split(',').map(Number); return { r: p[0], g: p[1], b: p[2], a: p[3] ?? 1 }; };
    const lum = ({ r, g, b }) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
    const bgOf = (el) => { let e = el; const layers = []; while (e) { const c = parse(getComputedStyle(e).backgroundColor); if (c && c.a > 0) { layers.push(c); if (c.a >= 1) break; } e = e.parentElement; } let base = { r: 250, g: 247, b: 240 }; if (!layers.length || layers[layers.length - 1].a < 1) base = { r: 250, g: 247, b: 240 }; else base = layers.pop(); for (const l of layers.reverse()) base = { r: l.r * l.a + base.r * (1 - l.a), g: l.g * l.a + base.g * (1 - l.a), b: l.b * l.a + base.b * (1 - l.a) }; return base; };
    const label = (e) => (e.tagName.toLowerCase() + (e.className && typeof e.className === 'string' ? '.' + e.className.trim().split(/\s+/).join('.') : '')).slice(0, 60) + ' "' + (e.textContent || '').trim().slice(0, 36) + '"';
    const res = { contrast: [], leading: [], measure: [], padding: [] };
    const seen = new Set();
    for (const e of document.querySelectorAll('body *')) {
      if (e.closest('svg')) continue;
      const own = [...e.childNodes].filter((n) => n.nodeType === 3 && n.textContent.trim()).map((n) => n.textContent).join(' ').trim(); if (!own) continue;
      const cs = getComputedStyle(e); if (cs.visibility === 'hidden' || cs.display === 'none' || e.getBoundingClientRect().width === 0) continue;
      const fg = parse(cs.color), bg = bgOf(e); if (!fg) continue;
      const fgc = { r: fg.r * fg.a + bg.r * (1 - fg.a), g: fg.g * fg.a + bg.g * (1 - fg.a), b: fg.b * fg.a + bg.b * (1 - fg.a) };
      const L1 = lum(fgc), L2 = lum(bg), ratio = (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05);
      const size = parseFloat(cs.fontSize), large = size >= 24 || (size >= 18.66 && parseInt(cs.fontWeight) >= 700);
      const key = label(e); if (seen.has(key)) continue; seen.add(key);
      if (ratio < (large ? 3 : 4.5)) res.contrast.push(`${ratio.toFixed(2)}:1 ${size}px ${label(e)}`);
      else if (ratio < 7 && size < 14) res.contrast.push(`(AA only) ${ratio.toFixed(2)}:1 ${size}px ${label(e)}`);
      const lh = parseFloat(cs.lineHeight) / size, lines = Math.round(e.getBoundingClientRect().height / (parseFloat(cs.lineHeight) || size * 1.2));
      if (isFinite(lh) && lines >= 2 && lh < (/^h[1-3]$/i.test(e.closest('h1,h2,h3')?.tagName ?? '') ? (size >= 28 ? 1.12 : 1.3) : 1.4)) res.leading.push(`${lh.toFixed(2)} (${lines} lines, ${size}px) ${label(e)}`);
      if (lines >= 2 && /^(p|li|div|span|a)$/i.test(e.tagName)) { const cpl = own.length / lines; if (cpl > 66) res.measure.push(`${Math.round(cpl)} chars/line ${label(e)}`); }
      const hasBox = (parse(cs.backgroundColor)?.a > 0 || parseFloat(cs.borderTopWidth) > 0) && cs.display !== 'inline';
      if (hasBox) { const pv = Math.min(parseFloat(cs.paddingTop), parseFloat(cs.paddingBottom)), ph = Math.min(parseFloat(cs.paddingLeft), parseFloat(cs.paddingRight)); if (pv < size * 0.3 || ph < size * 0.5) res.padding.push(`pad ${pv.toFixed(1)}/${ph.toFixed(1)}px at ${size}px ${label(e)}`); }
    }
    return res;
  });
  out.push({ page: `${route} @${w}`, ...r }); await ctx.close();
}
await browser.close(); server.kill();
const agg = { contrast: new Set(), leading: new Set(), measure: new Set(), padding: new Set() };
for (const o of out) for (const k of Object.keys(agg)) for (const f of o[k]) agg[k].add(f);
for (const k of Object.keys(agg)) { console.log(`\n## ${k} (${agg[k].size})`); for (const f of agg[k]) console.log('  ' + f); }
