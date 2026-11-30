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
  await p.click('#moment-evening'); await p.waitForTimeout(500);
  await p.evaluate(() => { document.documentElement.style.scrollBehavior = 'auto'; const r = document.querySelector('.tp-little').getBoundingClientRect(); scrollBy(0, r.top - 90); });
  await p.waitForTimeout(300); await shot('table-plan-moment');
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
  await p.getByLabel("The date isn't fixed yet").check();
  await p.locator('.form-body').screenshot({ path: path.join(OUT, `enquire-form-fields-${w}.jpg`), type: 'jpeg', quality: 80 });
  await ctx.close();
}
for (const [w, h] of [[390, 844], [1440, 900]]) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, locale: 'en-GB' });
  const p = await ctx.newPage();
  for (const [k, u] of [['home', '/?view=clean'], ['our-childcare', '/our-childcare?view=clean'], ['enquire', '/enquire?view=clean']]) {
    await p.goto(BASE + u, { waitUntil: 'networkidle' }); await p.evaluate(() => document.fonts.ready);
    await p.screenshot({ path: path.join(OUT, `clean-${k}-${w}.jpg`), type: 'jpeg', quality: 80 });
    {
      await p.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 600) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 30)); } scrollTo(0, 0); });
      await p.waitForTimeout(900);
      await p.screenshot({ path: path.join(OUT, `clean-${k}-${w}-full.jpg`), type: 'jpeg', quality: 75, fullPage: true });
    }
  }
  await ctx.close();
}
// the invitation: sealed, mid-opening, open with the form, and the open form's fields at phone widths
for (const [w, h] of [[320, 640], [390, 844], [430, 932], [768, 1024], [1440, 900]]) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, locale: 'en-GB' });
  const p = await ctx.newPage();
  const shot = (n, opts = {}) => p.screenshot({ path: path.join(OUT, `invitation-${n}-${w}.jpg`), type: 'jpeg', quality: 82, ...opts });
  await p.goto(BASE + '/?view=clean', { waitUntil: 'networkidle' }); await p.evaluate(() => document.fonts.ready);
  const inv = p.locator('[data-invitation]');
  await inv.scrollIntoViewIfNeeded();
  await p.locator('form[data-hydrated="true"]').waitFor({ state: 'attached' });
  if ([390, 1440].includes(w)) await inv.screenshot({ path: path.join(OUT, `invitation-closed-${w}.jpg`), type: 'jpeg', quality: 82 });
  await p.click('[data-invitation-open]');
  if ([390, 1440].includes(w)) { await p.waitForTimeout(800); await inv.screenshot({ path: path.join(OUT, `invitation-opening-${w}.jpg`), type: 'jpeg', quality: 82 }); }
  await p.waitForFunction(() => document.querySelector('[data-invitation]').dataset.state === 'open');
  await p.waitForTimeout(900);
  await p.evaluate(() => { const r = document.querySelector('.inv-card').getBoundingClientRect(); scrollBy(0, r.top - 70); });
  await p.waitForTimeout(300);
  await shot('open');
  await p.locator('.inv-card').screenshot({ path: path.join(OUT, `invitation-card-${w}.jpg`), type: 'jpeg', quality: 82 });
  await ctx.close();
}
// the table plan as a whole, and the enquiry pathways for a guest and a venue
for (const [w, h] of [[390, 844], [768, 1024], [1440, 900], [1920, 1080]]) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, locale: 'en-GB' });
  const p = await ctx.newPage();
  await p.goto(BASE + '/?view=clean', { waitUntil: 'networkidle' }); await p.evaluate(() => document.fonts.ready);
  await p.evaluate(() => { document.documentElement.style.scrollBehavior = 'auto'; document.querySelector('.site-header').style.position = 'static'; });
  await p.locator('[data-table-plan]').screenshot({ path: path.join(OUT, `table-plan-${w}.jpg`), type: 'jpeg', quality: 82 });
  if ([390, 1440].includes(w)) {
    for (const [k, label] of [['couple', "We're getting married"], ['guest', "I'm attending as a guest"], ['family', "I'm a parent or relative helping organise the wedding"], ['planner', "I'm a wedding planner or event organiser"], ['venue', "I'm enquiring on behalf of a venue"], ['other', 'Other']]) {
      await p.goto(BASE + '/enquire?view=clean', { waitUntil: 'networkidle' });
      await p.locator('form[data-hydrated="true"]').waitFor();
      await p.getByLabel(label, { exact: true }).check();
      await p.evaluate(() => document.querySelector('.site-header').style.position = 'static');
      await p.locator('.form-card').screenshot({ path: path.join(OUT, `enquire-${k}-${w}.jpg`), type: 'jpeg', quality: 80 });
    }
  }
  await ctx.close();
}
// stationery details: the menu, the booklet, the guestbook, the Order of the Day and the success card
for (const [w, h] of [[390, 844], [1440, 900]]) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, locale: 'en-GB' });
  const p = await ctx.newPage();
  const el = async (url, sel, name) => {
    await p.goto(BASE + url, { waitUntil: 'networkidle' }); await p.evaluate(() => document.fonts.ready);
    await p.evaluate(() => { document.documentElement.style.scrollBehavior = 'auto'; document.querySelector('.site-header').style.position = 'static'; });
    await p.locator(sel).first().screenshot({ path: path.join(OUT, `stationery-${name}-${w}.jpg`), type: 'jpeg', quality: 82 });
  };
  await el('/our-childcare?view=clean', '.menu-card', 'menu');
  await el('/our-childcare?view=clean', '.booklet', 'order-of-service');
  await el('/?view=clean', '.guestbook', 'guestbook');
  await el('/?view=clean', '[data-order-of-day]', 'order-of-the-day');
  await p.goto(BASE + '/enquire?view=clean&moments=ceremony,evening', { waitUntil: 'networkidle' });
  await p.locator('form[data-hydrated="true"]').waitFor();
  await p.getByLabel("We're getting married", { exact: true }).check();
  await p.getByLabel('Date of your wedding', { exact: true }).fill('2027-06-12');
  await p.getByLabel('Your name').fill('Jamie Example'); await p.getByLabel('Email address').fill('jamie@example.com');
  await p.getByRole('button', { name: /send your enquiry/i }).click();
  await p.locator('.date-card').waitFor(); await p.waitForTimeout(700);
  await p.evaluate(() => document.querySelector('.site-header').style.position = 'static');
  await p.locator('[data-enquiry-result]').screenshot({ path: path.join(OUT, `stationery-a-date-to-remember-${w}.jpg`), type: 'jpeg', quality: 82 });
  await ctx.close();
}
// client feedback revision: the calendar, the services comparison, the menu and collections
for (const [w, h] of [[390, 844], [1440, 900]]) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, locale: 'en-GB' });
  const p = await ctx.newPage();
  const shot = async (sel, name) => {
    await p.evaluate(() => { document.documentElement.style.scrollBehavior = 'auto'; document.querySelector('.site-header').style.position = 'static'; });
    await p.locator(sel).first().screenshot({ path: path.join(OUT, `revision-${name}-${w}.jpg`), type: 'jpeg', quality: 82 });
  };
  await p.goto(BASE + '/enquire?view=clean', { waitUntil: 'networkidle' }); await p.locator('form[data-hydrated="true"]').waitFor();
  await p.getByLabel("We're getting married", { exact: true }).check();
  await p.getByRole('button', { name: 'Check availability on the calendar' }).click();
  for (let i = 0; i < 7; i++) await p.getByRole('button', { name: 'Next month' }).click();
  await p.locator('[data-day="2027-06-12"]').click();
  await shot('.rsvp-form fieldset:nth-of-type(2)', 'calendar-chosen');
  await p.goto(BASE + '/our-childcare', { waitUntil: 'networkidle' }); await p.evaluate(() => document.fonts.ready);
  await shot('#nanny-or-creche', 'creche-or-babysitting');
  await shot('.menu-card', 'service-menu');
  await shot('#collections', 'collections');
  await ctx.close();
}
await b.close();
console.log('screenshots in', OUT);
