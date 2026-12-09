// Client-review readiness evidence. Full-page desktop (1440) and mobile (390) screenshots of every page, and
// a check that every bespoke interaction still works with reduced motion on.
// Run from the repo root with the static server on 4301: node apps/wedding-creche/tests/readiness.mjs
import { chromium } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const OUT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../evidence');
const BASE = process.env.BASE || 'http://127.0.0.1:4301';
const PAGES = { home: '/', 'our-childcare': '/our-childcare', enquire: '/enquire', privacy: '/privacy', 'enquiry-simulated': '/enquiry-simulated', 'not-found': '/404' };
fs.mkdirSync(OUT, { recursive: true });
const b = await chromium.launch();
const written = [];
for (const [label, w, h] of [['desktop-1440', 1440, 900], ['mobile-390', 390, 844]]) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, locale: 'en-GB' });
  const p = await ctx.newPage();
  for (const [name, url] of Object.entries(PAGES)) {
    await p.goto(BASE + url, { waitUntil: 'networkidle' }); await p.evaluate(() => document.fonts.ready);
    // let scroll-triggered details (the Polaroids) settle, then return to the top
    await p.evaluate(async () => { document.documentElement.style.scrollBehavior = 'auto'; for (let y = 0; y < document.body.scrollHeight; y += 500) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 40)); } scrollTo(0, 0); });
    await p.waitForTimeout(900);
    const file = path.join(OUT, `${name}-${label}.jpg`);
    await p.screenshot({ path: file, type: 'jpeg', quality: 72, fullPage: true });
    written.push(path.relative(path.resolve(OUT, '../../..'), file));
  }
  await ctx.close();
}

// Bespoke interactions with reduced motion on
const results = [];
const check = async (name, fn) => { try { await fn(); results.push(`pass  ${name}`); } catch (e) { results.push(`FAIL  ${name}: ${e.message.split('\n')[0]}`); } };
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce', acceptDownloads: true });
const p = await ctx.newPage();
const ok = (cond, msg) => { if (!cond) throw new Error(msg); };
await p.goto(BASE + '/', { waitUntil: 'networkidle' });
await check('no animations running on load', async () => ok((await p.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running').length)) === 0, 'animations running'));
await check('table plan: choosing a moment shows its note', async () => { await p.click('#moment-speeches'); ok(await p.locator('#moment-panel-speeches').isVisible(), 'note hidden'); });
await check('Order of the Day: ticks carry into the opened envelope', async () => {
  const otd = p.locator('[data-order-of-day]');
  await otd.getByText('The ceremony').click(); await otd.getByText('The evening').click();
  await otd.getByRole('button', { name: 'Add to my enquiry' }).click();
  await p.waitForFunction(() => document.querySelector('[data-invitation]').dataset.state === 'open', null, { timeout: 3000 });
  await p.locator('[data-invitation] form[data-hydrated="true"]').waitFor();
  const ticked = await p.locator('[data-invitation] input[name="moments"]:checked').evaluateAll((els) => els.map((e) => e.value));
  ok(JSON.stringify(ticked) === '["ceremony","evening"]', `ticked ${ticked}`);
});
await check('envelope: opens instantly with reduced motion, Escape folds it away', async () => {
  ok((await p.locator('[data-invitation]').getAttribute('data-state')) === 'open', 'not open');
  await p.locator('#inv-card-title').focus(); await p.keyboard.press('Escape');
  await p.waitForFunction(() => document.querySelector('[data-invitation]').dataset.state === 'closed', null, { timeout: 2000 });
});
await check('keepsake card: "A date to remember" with the event date, and a local download', async () => {
  await p.click('[data-invitation-open]');
  const f = p.locator('[data-invitation] form');
  await f.getByLabel("We're getting married", { exact: true }).check();
  await f.getByLabel('Date of your wedding', { exact: true }).fill('2027-06-12');
  await f.getByLabel('Your name').fill('Sam Example'); await f.getByLabel('Email address').fill('sam@example.com');
  await f.getByRole('button', { name: /send your enquiry/i }).click();
  const card = p.locator('[data-invitation] .date-card');
  await card.waitFor();
  ok((await card.innerText()).includes('Saturday 12 June 2027') && (await card.innerText()).includes('yet to be confirmed'), 'card text');
  const [d] = await Promise.all([p.waitForEvent('download'), p.getByRole('button', { name: 'Download this card' }).first().click()]);
  ok(d.suggestedFilename() === 'wedding-creche-enquiry-card.png', 'download');
});
await p.goto(BASE + '/our-childcare', { waitUntil: 'networkidle' });
await check('booklet and menu render with their content', async () => {
  ok((await p.locator('.booklet .order-printed li').count()) === 5, 'booklet steps');
  ok((await p.locator('.menu-options li').count()) === 6, 'menu options');
});
await check('Grow family links go to the preview addresses', async () => {
  ok((await p.locator('.footer-family a[data-cross-site="grow"]').getAttribute('href')) === 'https://gcw-grow-options.vercel.app/', 'grow');
  ok((await p.locator('.footer-family a[data-cross-site="cass"]').getAttribute('href')) === 'https://gcw-cass-options.vercel.app/', 'cass');
});
await p.goto(BASE + '/enquire', { waitUntil: 'networkidle' }); await p.locator('form[data-hydrated="true"]').waitFor();
await check('calendar: demonstration data labelled, choosing a date fills the form', async () => {
  await p.getByRole('button', { name: 'Check availability on the calendar' }).click();
  ok((await p.locator('.cal').innerText()).includes('Demonstration dates only'), 'label');
  for (let i = 0; i < 7; i++) await p.getByRole('button', { name: 'Next month' }).click();
  await p.locator('[data-day="2027-06-12"]').click();
  ok((await p.locator('input[name="date"]').inputValue()) === '2027-06-12', 'date');
});
await check('enquiries are simulated: nothing leaves the page', async () => {
  const reqs = []; p.on('request', (r) => { if (!r.url().startsWith(BASE) && !r.url().startsWith('blob:') && !r.url().startsWith('data:')) reqs.push(r.url()); });
  await p.getByLabel('Your name').fill('Sam Example'); await p.getByLabel('Email address').fill('sam@example.com');
  await p.getByRole('button', { name: /send your enquiry/i }).click();
  await p.locator('[data-enquiry-result] .ack').waitFor();
  ok((await p.locator('[data-enquiry-result] .ack').innerText()).includes('Nothing has been sent'), 'ack');
  ok(reqs.length === 0, `external requests: ${reqs}`);
});
await b.close();
fs.writeFileSync(path.join(OUT, 'readiness-checks.txt'), results.join('\n') + '\n');
console.log(written.join('\n'));
console.log(results.join('\n'));
