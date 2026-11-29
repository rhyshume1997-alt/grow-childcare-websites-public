// Screenshots of every page at the five agreed viewports, plus interaction states.
// Run from the repo root after building and while the static server is on 4301:
//   node apps/wedding-creche/tests/shoot.mjs
import { chromium } from '@playwright/test';
import { VIEWPORTS } from '@grow/config';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const OUT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../docs/screenshots');
const BASE = process.env.BASE || 'http://127.0.0.1:4301';
const PAGES = { home: '/', 'our-childcare': '/our-childcare', enquire: '/enquire', privacy: '/privacy', 'enquiry-simulated': '/enquiry-simulated', notfound: '/404' };
fs.mkdirSync(OUT, { recursive: true });
const b = await chromium.launch();
for (const v of VIEWPORTS) {
  const ctx = await b.newContext({ viewport: { width: v.width, height: v.height }, deviceScaleFactor: 1, locale: 'en-GB' });
  const p = await ctx.newPage();
  for (const [k, u] of Object.entries(PAGES)) {
    await p.goto(BASE + u, { waitUntil: 'networkidle' }); await p.evaluate(() => document.fonts.ready);
    await p.screenshot({ path: path.join(OUT, `${k}-${v.width}.jpg`), type: 'jpeg', quality: 80 });
    if (['home', 'our-childcare', 'enquire'].includes(k) && [390, 1440].includes(v.width)) {
      await p.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 600) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 30)); } scrollTo(0, 0); });
      await p.waitForTimeout(900);
      await p.screenshot({ path: path.join(OUT, `${k}-${v.width}-full.jpg`), type: 'jpeg', quality: 75, fullPage: true });
    }
  }
  await ctx.close();
}
// interaction states at phone and desktop
for (const [w, h] of [[390, 844], [1440, 900]]) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, locale: 'en-GB' });
  const p = await ctx.newPage();
  const shot = (n) => p.screenshot({ path: path.join(OUT, `state-${n}-${w}.jpg`), type: 'jpeg', quality: 80 });
  await p.goto(BASE + '/enquire', { waitUntil: 'networkidle' });
  await p.locator('form[data-hydrated="true"]').waitFor();
  await p.getByRole('button', { name: /send your enquiry/i }).click(); await p.waitForTimeout(1500); await shot('enquire-errors');
  await p.goto(BASE + '/enquire?simulate=failure', { waitUntil: 'networkidle' });
  await p.locator('form[data-hydrated="true"]').waitFor();
  await p.getByLabel('Your name').fill('Jamie Example'); await p.getByLabel('Email address').fill('jamie@example.com');
  await p.getByRole('button', { name: /send your enquiry/i }).click(); await p.locator('.send-error:not([hidden])').waitFor(); await p.waitForTimeout(1500); await shot('enquire-send-failed');
  await p.goto(BASE + '/enquire', { waitUntil: 'networkidle' });
  await p.locator('form[data-hydrated="true"]').waitFor();
  await p.getByLabel('Your name').fill('Jamie Example'); await p.getByLabel('Email address').fill('jamie@example.com');
  await p.getByRole('button', { name: /send your enquiry/i }).click(); await p.locator('[data-enquiry-result] h2').waitFor(); await p.waitForTimeout(400); await shot('enquire-thank-you');
  await p.goto(BASE + '/', { waitUntil: 'networkidle' });
  await p.locator('#the-day').scrollIntoViewIfNeeded();
  await p.click('#seat-table'); await p.waitForTimeout(500);
  await p.evaluate(() => { const r = document.querySelector('.board').getBoundingClientRect(); scrollBy(0, r.top - 80); });
  await p.waitForTimeout(300); await shot('seating-selected');
  await p.goto(BASE + '/?view=notes', { waitUntil: 'networkidle' }); await p.waitForTimeout(200); await shot('review-notes');
  await ctx.close();
}
// extra widths for the enquiry form (320 and 430), and the clean review view
for (const [w, h] of [[320, 640], [430, 932]]) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, locale: 'en-GB' });
  const p = await ctx.newPage();
  for (const [k, u] of [['home', '/'], ['enquire', '/enquire']]) {
    await p.goto(BASE + u, { waitUntil: 'networkidle' }); await p.evaluate(() => document.fonts.ready);
    await p.screenshot({ path: path.join(OUT, `${k}-${w}.jpg`), type: 'jpeg', quality: 80 });
  }
  await p.goto(BASE + '/enquire', { waitUntil: 'networkidle' });
  await p.locator('form[data-hydrated="true"]').waitFor();
  await p.getByLabel("We haven't fixed a date yet").check();
  await p.locator('.form-body').screenshot({ path: path.join(OUT, `enquire-form-fields-${w}.jpg`), type: 'jpeg', quality: 80 });
  await ctx.close();
}
for (const [w, h] of [[390, 844], [1440, 900]]) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, locale: 'en-GB' });
  const p = await ctx.newPage();
  for (const [k, u] of [['home', '/?view=clean'], ['our-childcare', '/our-childcare?view=clean'], ['enquire', '/enquire?view=clean']]) {
    await p.goto(BASE + u, { waitUntil: 'networkidle' }); await p.evaluate(() => document.fonts.ready);
    await p.screenshot({ path: path.join(OUT, `clean-${k}-${w}.jpg`), type: 'jpeg', quality: 80 });
    if (k === 'home') {
      await p.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 600) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 30)); } scrollTo(0, 0); });
      await p.waitForTimeout(900);
      await p.screenshot({ path: path.join(OUT, `clean-home-${w}-full.jpg`), type: 'jpeg', quality: 75, fullPage: true });
    }
  }
  await ctx.close();
}
await b.close();
console.log('screenshots in', OUT);
