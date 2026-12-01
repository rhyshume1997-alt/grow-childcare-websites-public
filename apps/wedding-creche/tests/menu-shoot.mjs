// Menu correction evidence: the service menu, the collections (before only), "What we bring", the costs section and
// the team credentials on Plain, Designed and Mix at 390 and 1440.
// Run with the static server on 4301: node apps/wedding-creche/tests/menu-shoot.mjs <out-dir> <label>
import { chromium } from '@playwright/test';
import fs from 'node:fs';
const [OUT, LABEL = 'shot'] = process.argv.slice(2); fs.mkdirSync(OUT, { recursive: true });
const BASE = process.env.BASE || 'http://127.0.0.1:4301';
const b = await chromium.launch();
for (const w of [390, 1440]) {
  const p = await b.newPage({ viewport: { width: w, height: 900 }, deviceScaleFactor: w === 390 ? 2 : 1 });
  for (const v of ['plain', 'designed', 'mix']) {
    await p.goto(`${BASE}/${v}/our-childcare`); await p.evaluate(() => document.fonts.ready);
    for (const [name, sel] of [['menu', '#little-guest-experience'], ['collections', '#collections'], ['provide', '#provide, section:has(#provide-title)'], ['costs', '#costs']]) {
      const el = p.locator(sel).first();
      if (!(await el.count())) { console.log(LABEL, v, w, name, 'absent'); continue; }
      await el.scrollIntoViewIfNeeded(); await el.screenshot({ path: `${OUT}/${LABEL}-${v}-${name}-${w}.png` });
    }
    await p.goto(`${BASE}/${v}`); await p.evaluate(() => document.fonts.ready);
    const team = p.locator('section:has(#team-title)').first(); await team.scrollIntoViewIfNeeded();
    await team.screenshot({ path: `${OUT}/${LABEL}-${v}-team-${w}.png` });
  }
  await p.close();
}
await b.close();
console.log('written', OUT);
