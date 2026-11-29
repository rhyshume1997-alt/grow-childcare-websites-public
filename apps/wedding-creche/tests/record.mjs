// Records the invitation opening and folding away, at desktop and phone sizes, as webm video.
// Run from the repo root after building and while the static server is on 4301:
//   node apps/wedding-creche/tests/record.mjs
import { chromium, devices } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const OUT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../docs/evidence/invitation-recording');
const BASE = process.env.BASE || 'http://127.0.0.1:4301';
fs.mkdirSync(OUT, { recursive: true });
const b = await chromium.launch();
for (const [name, opts] of [
  ['desktop-1440', { viewport: { width: 1440, height: 900 } }],
  ['phone-390', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }],
]) {
  const dir = path.join(OUT, 'tmp-' + name);
  const ctx = await b.newContext({ ...opts, locale: 'en-GB', recordVideo: { dir, size: opts.viewport } });
  const p = await ctx.newPage();
  await p.goto(BASE + '/?view=clean', { waitUntil: 'networkidle' }); await p.evaluate(() => document.fonts.ready);
  await p.locator('form[data-hydrated="true"]').waitFor({ state: 'attached' });
  if (name.startsWith('phone')) { await p.evaluate(() => { const r = document.querySelector('[data-invitation]').getBoundingClientRect(); scrollTo(0, scrollY + r.top - 40); }); }
  await p.waitForTimeout(1400);
  const opener = p.locator('[data-invitation-open]');
  if (name.startsWith('phone')) await opener.tap(); else { await opener.hover(); await p.waitForTimeout(700); await opener.click(); }
  await p.waitForFunction(() => document.querySelector('[data-invitation]').dataset.state === 'open');
  await p.waitForTimeout(1800);
  await p.getByLabel('Your name').fill('Jamie Example');
  await p.waitForTimeout(500);
  await p.keyboard.press('Escape');
  await p.waitForTimeout(1500);
  await ctx.close();
  const [file] = fs.readdirSync(dir);
  fs.renameSync(path.join(dir, file), path.join(OUT, `invitation-${name}.webm`));
  fs.rmSync(dir, { recursive: true });
}
await b.close();
console.log('recordings in', OUT);
