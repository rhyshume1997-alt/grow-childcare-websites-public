// W-01 evidence: the Mix "Reserved for little guests" card at rest, on hover, pressed and with keyboard focus, at 390
// and 1440. Run with the static server on 4301: node apps/wedding-creche/tests/w01-shoot.mjs <out-dir> <label>
import { chromium } from '@playwright/test';
import fs from 'node:fs';
const [OUT, LABEL = 'shot'] = process.argv.slice(2); fs.mkdirSync(OUT, { recursive: true });
const BASE = process.env.BASE || 'http://127.0.0.1:4301';
const b = await chromium.launch();
for (const w of [390, 1440]) {
  const p = await b.newPage({ viewport: { width: w, height: 900 }, deviceScaleFactor: 2 });
  await p.goto(`${BASE}/mix`); await p.evaluate(() => document.fonts.ready);
  const card = p.locator('.s-placecard'); await card.scrollIntoViewIfNeeded();
  const box = await card.boundingBox();
  console.log(LABEL, w, 'card', Math.round(box.width), 'x', Math.round(box.height));
  await p.mouse.move(0, 0); await card.screenshot({ path: `${OUT}/W01-${LABEL}-${w}-1-resting.png` });
  await card.hover(); await p.waitForTimeout(160); await card.screenshot({ path: `${OUT}/W01-${LABEL}-${w}-2-hover.png` });
  await card.evaluate((e) => e.addEventListener('click', (ev) => ev.preventDefault())); // press without leaving the page
  await p.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await p.mouse.down(); await p.waitForTimeout(160);
  await card.screenshot({ path: `${OUT}/W01-${LABEL}-${w}-3-pressed.png` }); await p.mouse.up();
  await p.mouse.move(0, 0); await card.focus(); await p.keyboard.press('Shift+Tab'); await p.keyboard.press('Tab'); await p.waitForTimeout(120);
  await card.screenshot({ path: `${OUT}/W01-${LABEL}-${w}-4-keyboard-focus.png` });
  await p.close();
}
await b.close();
