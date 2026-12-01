// Inspects every checkbox and radio on every page of every version, at the six agreed widths: the drawn control's
// size, and the clickable area that actually activates it (the control plus its label). Also counts apostrophes in
// the visible copy of each version (straight ' against typographic ’). Run with the static server on 4301:
//   node apps/wedding-creche/tests/controls-audit.mjs [out.json]
import { chromium } from '@playwright/test';
import fs from 'node:fs';
const BASE = process.env.BASE || 'http://127.0.0.1:4301';
const WIDTHS = [360, 390, 768, 1024, 1440, 1920];
const PAGES = ['/', ...['plain', 'designed', 'mix'].flatMap((v) => [`/${v}`, `/${v}/our-childcare`, `/${v}/enquire`, `/${v}/privacy`])];
const browser = await chromium.launch();
const controls = []; const quotes = {};
for (const w of WIDTHS) {
  const page = await browser.newPage({ viewport: { width: w, height: 900 } });
  for (const url of PAGES) {
    await page.goto(BASE + url);
    if (url.includes('/enquire')) {
      await page.locator('form[data-hydrated="true"]').waitFor();
      // open the conditional parts so their controls are measured too (nothing is sent)
      const f = page.locator('form[data-simulated-enquiry]');
      await f.getByLabel("We're getting married", { exact: true }).or(f.getByLabel('We’re getting married', { exact: true })).check();
    }
    const found = await page.evaluate(() => {
      const vis = (e) => { const b = e.getBoundingClientRect(); return b.width > 0 && b.height > 0 && getComputedStyle(e).visibility !== 'hidden' && !e.closest('[hidden]'); };
      return [...document.querySelectorAll('input[type="checkbox"], input[type="radio"]')].filter(vis).map((i) => {
        const label = i.closest('label') ?? (i.id ? document.querySelector(`label[for="${i.id}"]`) : null);
        const ib = i.getBoundingClientRect(); const lb = label?.getBoundingClientRect();
        const where = i.closest('.proto-bar') ? 'review-view bar' : i.closest('[data-moments-form], [data-order-of-day]') ? 'parts of the day' : i.closest('form[data-simulated-enquiry]') ? 'enquiry form' : i.closest('.proto-control') ? 'prototype control' : 'other';
        return { name: i.name, value: i.value, where, control: [Math.round(ib.width), Math.round(ib.height)], label: lb ? [Math.round(lb.width), Math.round(lb.height)] : null, wraps: !!i.closest('label') };
      });
    });
    for (const c of found) controls.push({ w, url, ...c });
    if (w === 1440) {
      const v = url === '/' ? 'choose' : url.split('/')[1];
      const text = await page.evaluate(() => document.querySelector('main').innerText + '\n' + document.querySelector('footer').innerText);
      quotes[v] ??= { straight: 0, curly: 0, samples: new Set() };
      for (const m of text.matchAll(/[A-Za-z]'[A-Za-z]|s' [a-z]/g)) { quotes[v].straight++; quotes[v].samples.add(text.slice(Math.max(0, m.index - 12), m.index + 8).replace(/\s+/g, ' ')); }
      quotes[v].curly += (text.match(/[A-Za-z]’[A-Za-z]|s’ [a-z]/g) ?? []).length;
    }
  }
  await page.close();
}
await browser.close();
const out = process.argv[2];
if (out) fs.writeFileSync(out, JSON.stringify({ controls, quotes: Object.fromEntries(Object.entries(quotes).map(([k, v]) => [k, { ...v, samples: [...v.samples].slice(0, 12) }])) }, null, 1));
const key = (c) => `${c.where}: ${c.name}`;
const groups = {};
for (const c of controls) { const k = key(c); groups[k] ??= { control: new Set(), labelMin: [9999, 9999], wraps: c.wraps, n: 0 }; const g = groups[k]; g.n++; g.control.add(c.control.join('x')); if (c.label) { g.labelMin[0] = Math.min(g.labelMin[0], c.label[0]); g.labelMin[1] = Math.min(g.labelMin[1], c.label[1]); } else g.labelMin = [0, 0]; }
console.log('Checkboxes and radios (all pages, 360 to 1920): drawn control size; smallest clickable label area');
for (const [k, g] of Object.entries(groups)) console.log(` ${g.labelMin[1] >= 44 && g.labelMin[0] >= 44 ? 'ok  ' : 'SMALL'} ${k} — control ${[...g.control].join(',')}; label ${g.labelMin.join('x')} (${g.wraps ? 'label wraps the control' : 'label[for]'}), ${g.n} instances`);
console.log('\nApostrophes in visible copy (1440):');
for (const [v, q] of Object.entries(quotes)) console.log(` ${v}: ${q.straight} straight, ${q.curly} typographic`);
