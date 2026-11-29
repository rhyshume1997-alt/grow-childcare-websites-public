// Measures every enquiry form control and its container at the mobile and tablet widths, and fails if
// any control (input, select, date, textarea, grouped field) is wider or offset compared with the rest,
// or if anything overflows. Run with the static server on 4301: node apps/wedding-creche/tests/form-widths.mjs [chromium|webkit]
import { chromium, webkit } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const engine = (process.argv[2] || 'chromium') === 'webkit' ? webkit : chromium;
const WIDTHS = [320, 360, 390, 430, 768];
const out = []; let failed = 0;
const b = await engine.launch();
for (const w of WIDTHS) {
  const c = await b.newContext({ viewport: { width: w, height: 900 }, locale: 'en-GB' });
  const p = await c.newPage();
  for (const page of ['/enquire', '/']) {
    await p.goto('http://127.0.0.1:4301' + page);
    if (page === '/') { await p.click('[data-invitation-open]'); await p.waitForSelector('[data-invitation][data-state="open"]'); }
    const form = p.locator('form[data-simulated-enquiry]');
    await form.scrollIntoViewIfNeeded();
    await p.waitForSelector('form[data-hydrated="true"]');
    // reveal the conditional field too
    if (page === '/enquire') await p.getByLabel("We haven't fixed a date yet").check();
    const r = await p.evaluate(() => {
      const form = document.querySelector('form[data-simulated-enquiry]');
      const body = form.querySelector('.form-body').getBoundingClientRect();
      const rows = [...form.querySelectorAll('.input')].filter((e) => e.offsetParent).map((e) => {
        const b = e.getBoundingClientRect();
        return { el: e.tagName.toLowerCase() + (e.type ? `[${e.type}]` : '') + '#' + (e.name || ''), left: Math.round(b.left), right: Math.round(b.right), width: Math.round(b.width) };
      });
      const groups = [...form.querySelectorAll('fieldset, .field, .check-grid')].filter((e) => e.offsetParent).map((e) => {
        const b = e.getBoundingClientRect(); return { right: Math.round(b.right), width: Math.round(b.width), sw: e.scrollWidth, cw: e.clientWidth };
      });
      return { bodyLeft: Math.round(body.left), bodyRight: Math.round(body.right), rows, groups,
        pageOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth };
    });
    const lefts = new Set(r.rows.map((x) => x.left)), rights = new Set(r.rows.map((x) => x.right));
    const bad = [];
    if (lefts.size > 1 || rights.size > 1) bad.push('controls not aligned: ' + r.rows.map((x) => `${x.el} ${x.left}-${x.right}`).join(', '));
    if (r.rows.some((x) => x.right > r.bodyRight + 1 || x.left < r.bodyLeft - 1)) bad.push('a control is wider than the form');
    if (r.groups.some((g) => g.sw > g.cw + 1)) bad.push('a group overflows its box');
    if (r.pageOverflow > 0) bad.push(`page overflows by ${r.pageOverflow}px`);
    if (bad.length) failed++;
    out.push({ width: w, page, controls: r.rows.length, width_px: [...new Set(r.rows.map((x) => x.width))], ok: !bad.length, problems: bad });
    console.log(`${bad.length ? 'FAIL' : 'ok  '} ${w}px ${page}: ${r.rows.length} controls, widths ${[...new Set(r.rows.map((x) => x.width))].join('/')}px${bad.length ? ' · ' + bad.join(' · ') : ''}`);
  }
  await c.close();
}
await b.close();
const dir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../reports/wedding-form-widths');
fs.mkdirSync(dir, { recursive: true });
fs.writeFileSync(path.join(dir, `${process.argv[2] || 'chromium'}.json`), JSON.stringify(out, null, 1));
process.exit(failed ? 1 : 0);
