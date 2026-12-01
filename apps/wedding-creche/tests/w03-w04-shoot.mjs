// Close-up evidence for W-03 (form control hit areas) and W-04 (apostrophes) on all three versions, at the six
// agreed widths. Run with the static server on 4301: node apps/wedding-creche/tests/w03-w04-shoot.mjs <out-dir>
import { chromium } from '@playwright/test';
import fs from 'node:fs';
const OUT = process.argv[2]; fs.mkdirSync(OUT, { recursive: true });
const BASE = process.env.BASE || 'http://127.0.0.1:4301';
const WIDTHS = (process.env.WIDTHS ?? '360,390,768,1024,1440,1920').split(',').map(Number);
const b = await chromium.launch();
for (const w of WIDTHS) {
  const p = await b.newPage({ viewport: { width: w, height: 900 }, deviceScaleFactor: w <= 390 ? 2 : 1 });
  for (const v of ['plain', 'designed', 'mix']) {
    await p.goto(`${BASE}/${v}/enquire`); await p.locator('form[data-hydrated="true"]').waitFor(); await p.evaluate(() => document.fonts.ready);
    // Show each label's clickable area as an outline, for the evidence only.
    await p.addStyleTag({ content: 'label:has(input[type=checkbox]), label:has(input[type=radio]) { outline: 2px dashed #d10 !important; outline-offset: 0 !important; }' });
    const who = p.locator('fieldset.who'); await who.scrollIntoViewIfNeeded();
    await who.screenshot({ path: `${OUT}/W03-${v}-who-${w}.png` });
    const proto = p.locator('.proto-control'); await proto.scrollIntoViewIfNeeded();
    await proto.screenshot({ path: `${OUT}/W03-${v}-prototype-control-${w}.png` });
    const bar = p.locator('.proto-bar'); await bar.screenshot({ path: `${OUT}/W03-${v}-review-bar-${w}.png` });
    await p.goto(`${BASE}/${v}/our-childcare`); await p.evaluate(() => document.fonts.ready);
    const compare = p.locator('#nanny-or-creche'); await compare.scrollIntoViewIfNeeded();
    await compare.screenshot({ path: `${OUT}/W04-${v}-compare-${w}.png` });
  }
  await p.close();
}
await b.close();
console.log('written', OUT);
