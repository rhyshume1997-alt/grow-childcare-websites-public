// Re-runnable screenshot capture for the CASS prototype. Serves apps/cass/dist, so build first (pnpm build:cass).
// Usage: node apps/cass/evidence/capture.mjs [outDir] [--states]
// Writes full page JPEGs (quality 86, to keep the repo small) for every page of every version (plain, designed, mix) at 360, 390, 768, 1440 and 1920 wide
// into screenshots/<version>/, a first-screen picture of each version home at 1440 and 390, the choose-a-version page, and with --states the designed version's directory
// open, keyboard focus, deep link and reduced motion views. Screenshots are real renders, never mock-ups.
import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { VIEWPORTS } from '@grow/config';

const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(here, '../../..');
const out = path.resolve(process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : path.join(here, 'screenshots'));
const states = process.argv.includes('--states');
fs.mkdirSync(out, { recursive: true });

const PORT = 4302;
const server = spawn('node', ['packages/testing/scripts/static-server.mjs', 'apps/cass/dist', String(PORT)], { cwd: repo, stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 800));
const base = `http://127.0.0.1:${PORT}`;
const pages = [['home', ''], ['our-services', '/our-services'], ['holiday-club', '/holiday-club'], ['prices', '/prices'], ['contact-us', '/contact-us']];
const VERSIONS = ['plain', 'designed', 'mix'];
const D = '/designed'; // the state pictures below are of the designed version

// The lanyard rail starts when it scrolls into view. Mount it, let it settle, then go back to the top.
async function mountRail(page) {
  await page.evaluate(() => document.querySelector('[data-lanyard-reserve]')?.scrollIntoView({ block: 'center' }));
  await page.waitForSelector('[data-slot="team-lanyard-rail"]:not([data-mode="pending"])');
  await page.waitForTimeout(1600);
}

const browser = await chromium.launch();
try {
  for (const v of VIEWPORTS) {
    const ctx = await browser.newContext({ viewport: { width: v.width, height: v.height }, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    for (const ver of VERSIONS) {
      fs.mkdirSync(path.join(out, ver), { recursive: true });
      for (const [name, p] of pages) {
        await page.goto(`${base}/${ver}${p}`, { waitUntil: 'networkidle' });
        await page.evaluate(() => document.fonts.ready);
        if (name === 'home' && (await page.locator('[data-lanyard-reserve]').count())) { await mountRail(page); await page.evaluate(() => window.scrollTo(0, 0)); }
        await page.screenshot({ path: path.join(out, ver, `${name}-${v.width}.jpg`), fullPage: true, type: 'jpeg', quality: 86 });
        if (name === 'home' && [390, 1440].includes(v.width)) await page.screenshot({ path: path.join(out, ver, `first-screen-${v.width}.png`) });
      }
    }
    if ([390, 1440].includes(v.width)) {
      await page.goto(`${base}/`, { waitUntil: 'networkidle' });
      await page.evaluate(() => document.fonts.ready);
      await page.screenshot({ path: path.join(out, `choose-a-version-${v.width}.png`), fullPage: true });
    }
    if (states && [390, 1440].includes(v.width)) {
      // Directory: one service open, via its deep link (tests the hash handling too).
      await page.goto(base + D + '/our-services#riverside', { waitUntil: 'networkidle' });
      await page.waitForTimeout(500);
      await page.screenshot({ path: path.join(out, `state-directory-riverside-open-${v.width}.png`) });
      // Keyboard focus on a summary.
      await page.goto(base + D + '/our-services', { waitUntil: 'networkidle' });
      await page.locator('summary').nth(1).focus();
      await page.locator('.directory').scrollIntoViewIfNeeded();
      await page.screenshot({ path: path.join(out, `state-directory-keyboard-focus-${v.width}.png`) });
      // Enquiry: validation error and simulated success.
      await page.goto(base + D + '/contact-us?service=eaglesham#enquire', { waitUntil: 'networkidle' });
      const form = page.locator('form[data-simulated-enquiry]');
      await form.scrollIntoViewIfNeeded();
      await page.waitForFunction(() => document.querySelector('form[data-simulated-enquiry]')?.getAttribute('data-hydrated') === 'true');
      await form.getByRole('button', { name: /send/i }).click();
      await form.scrollIntoViewIfNeeded();
      await page.screenshot({ path: path.join(out, `state-enquiry-error-${v.width}.png`) });
      await form.getByLabel(/your name/i).fill('Test Person');
      await form.getByLabel(/email/i).fill('test@example.com');
      await form.getByRole('button', { name: /send/i }).click();
      await form.scrollIntoViewIfNeeded();
      await page.screenshot({ path: path.join(out, `state-enquiry-simulated-success-${v.width}.png`) });
    }
    if (states && [390, 1440].includes(v.width)) {
      // Home page sections, one picture each: Services we cover (two rows open), the school day, What we offer (folds open),
      // Life at CASS (placeholders), Parent information (one answer open), Part of the Grow family and the footer.
      await page.goto(base + D, { waitUntil: 'networkidle' });
      await page.evaluate(() => document.fonts.ready);
      await page.evaluate(() => { for (const sel of ['#services details[data-service="riverside"]', '#services details[data-service="giffnock"]', '#offer .offer--breakfast details.fold', '#offer .offer--after details.fold', '#parents details.fold']) { const d = document.querySelector(sel); if (d) d.open = true; } });
      await page.waitForTimeout(500);
      for (const [id, file] of [['services', 'services-we-cover'], ['school-day', 'school-day-journey'], ['school-collection', 'school-collection'], ['our-story', 'our-story'], ['care-inspectorate', 'care-inspectorate'], ['offer', 'what-we-offer'], ['life-at-cass', 'life-at-cass'], ['parents', 'parent-information'], ['grow-family', 'grow-family']]) {
        const el = page.locator('#' + id);
        await el.scrollIntoViewIfNeeded();
        await page.waitForTimeout(200);
        await el.screenshot({ path: path.join(out, `section-${file}-${v.width}.png`) });
      }
      const foot = page.locator('footer.site');
      await foot.scrollIntoViewIfNeeded();
      await foot.screenshot({ path: path.join(out, `section-footer-${v.width}.png`) });
    }
    if (states && [390, 768, 1440].includes(v.width)) {
      // Staff lanyard: the rail (or carousel) as it starts, then a badge turned over by keyboard.
      await page.goto(base + D, { waitUntil: 'networkidle' });
      await mountRail(page);
      const reserve = page.locator('[data-lanyard-reserve]');
      await reserve.screenshot({ path: path.join(out, `lanyard-${v.width}.png`) });
      await page.locator('[data-badge]').nth(Number((await page.locator('[data-slot="team-lanyard-rail"]').getAttribute('data-active')) || 0)).focus();
      await page.keyboard.press('Enter');
      await page.waitForTimeout(1700);
      await reserve.screenshot({ path: path.join(out, `lanyard-flipped-${v.width}.png`) });
    }
    if (states && v.width === 1440) {
      // Reduced motion: the same flip, instantly, with no spring.
      const rm = await browser.newContext({ viewport: { width: v.width, height: v.height }, reducedMotion: 'reduce' });
      const p3 = await rm.newPage();
      await p3.goto(base + D, { waitUntil: 'networkidle' });
      await mountRail(p3);
      await p3.locator('[data-badge]').nth(1).focus();
      await p3.keyboard.press('Enter');
      await p3.waitForTimeout(300);
      await p3.locator('[data-lanyard-reserve]').screenshot({ path: path.join(out, `lanyard-reduced-motion-flipped-${v.width}.png`) });
      await rm.close();
    }
    if (states && [390, 1440].includes(v.width)) {
      // JavaScript off: the same page, everything still in the HTML and every row closed.
      const noJs = await browser.newContext({ viewport: { width: v.width, height: v.height }, javaScriptEnabled: false });
      const p2 = await noJs.newPage();
      await p2.goto(base + D + '/our-services', { waitUntil: 'load' });
      await p2.locator('.directory').scrollIntoViewIfNeeded();
      await p2.screenshot({ path: path.join(out, `state-no-javascript-directory-${v.width}.png`) });
      await p2.goto(base + D, { waitUntil: 'load' });
      await p2.locator('#managers').scrollIntoViewIfNeeded();
      await p2.locator('#managers').screenshot({ path: path.join(out, `state-no-javascript-managers-${v.width}.png`) });
      await noJs.close();
    }
    await ctx.close();
  }
} finally {
  await browser.close();
  server.kill();
}
console.log('screenshots written to', out);
