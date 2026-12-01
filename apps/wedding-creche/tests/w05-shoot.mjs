// W-05 evidence: the standalone links "How our wedding childcare works" and "More questions about our childcare" on
// the Plain and Mix home pages, and the "On this page" rows on Our childcare, at 390 and 1440. Each link's clickable
// area is outlined in red for the evidence only. Run with the static server on 4301:
//   node apps/wedding-creche/tests/w05-shoot.mjs <out-dir> <label>
import { chromium } from '@playwright/test';
import fs from 'node:fs';
const [OUT, LABEL = 'shot'] = process.argv.slice(2); fs.mkdirSync(OUT, { recursive: true });
const BASE = process.env.BASE || 'http://127.0.0.1:4301';
const b = await chromium.launch();
for (const w of [390, 1440]) {
  const p = await b.newPage({ viewport: { width: w, height: 900 }, deviceScaleFactor: 2 });
  for (const v of ['plain', 'mix']) {
    const mark = 'a { outline: 2px dashed #d10 !important; outline-offset: 0 !important; }';
    await p.goto(`${BASE}/${v}`); await p.evaluate(() => document.fonts.ready); await p.addStyleTag({ content: mark });
    for (const [name, text] of [['how', 'How our wedding childcare works'], ['more', 'More questions about our childcare']]) {
      const a = p.getByRole('link', { name: text }); await a.scrollIntoViewIfNeeded();
      const bx = await a.boundingBox(); const para = a.locator('xpath=..');
      console.log(LABEL, v, w, name, Math.round(bx.width) + 'x' + Math.round(bx.height));
      await para.screenshot({ path: `${OUT}/W05-${LABEL}-${v}-${name}-${w}.png` });
    }
    await p.goto(`${BASE}/${v}/our-childcare`); await p.evaluate(() => document.fonts.ready); await p.addStyleTag({ content: mark });
    const nav = p.locator('.s-contents'); await nav.scrollIntoViewIfNeeded();
    const rows = await nav.locator('a').evaluateAll((as) => as.map((a) => Math.round(a.getBoundingClientRect().height)));
    const nb = await nav.boundingBox();
    console.log(LABEL, v, w, 'contents rows', rows.join(','), 'box', Math.round(nb.width) + 'x' + Math.round(nb.height));
    await nav.screenshot({ path: `${OUT}/W05-${LABEL}-${v}-contents-${w}.png` });
  }
  await p.close();
}
await b.close();
