// Re-runnable screenshot capture for the CASS prototype. Serves apps/cass/dist, so build first (pnpm build:cass).
// Usage: node apps/cass/evidence/capture.mjs [outDir] [--states]
// Writes full page JPEGs (quality 86, to keep the repo small) for every existing URL at 360, 390, 768, 1440 and 1920 wide, and with --states the directory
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
const pages = [['home', '/'], ['our-services', '/our-services'], ['holiday-club', '/holiday-club'], ['prices', '/prices'], ['contact-us', '/contact-us']];

const browser = await chromium.launch();
try {
  for (const v of VIEWPORTS) {
    const ctx = await browser.newContext({ viewport: { width: v.width, height: v.height }, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    for (const [name, p] of pages) {
      await page.goto(base + p, { waitUntil: 'networkidle' });
      await page.evaluate(() => document.fonts.ready);
      await page.screenshot({ path: path.join(out, `${name}-${v.width}.jpg`), fullPage: true, type: 'jpeg', quality: 86 });
    }
    if (states && [390, 1440].includes(v.width)) {
      // Directory: one service open, via its deep link (tests the hash handling too).
      await page.goto(base + '/our-services#riverside', { waitUntil: 'networkidle' });
      await page.waitForTimeout(500);
      await page.screenshot({ path: path.join(out, `state-directory-riverside-open-${v.width}.png`) });
      // Keyboard focus on a summary.
      await page.goto(base + '/our-services', { waitUntil: 'networkidle' });
      await page.locator('summary').nth(1).focus();
      await page.locator('.directory').scrollIntoViewIfNeeded();
      await page.screenshot({ path: path.join(out, `state-directory-keyboard-focus-${v.width}.png`) });
      // Enquiry: validation error and simulated success.
      await page.goto(base + '/contact-us?service=eaglesham#enquire', { waitUntil: 'networkidle' });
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
      // JavaScript off: the same page, everything still in the HTML, rows closed, search box hidden.
      const noJs = await browser.newContext({ viewport: { width: v.width, height: v.height }, javaScriptEnabled: false });
      const p2 = await noJs.newPage();
      await p2.goto(base + '/our-services', { waitUntil: 'load' });
      await p2.locator('.directory').scrollIntoViewIfNeeded();
      await p2.screenshot({ path: path.join(out, `state-no-javascript-directory-${v.width}.png`) });
      await noJs.close();
    }
    await ctx.close();
  }
} finally {
  await browser.close();
  server.kill();
}
console.log('screenshots written to', out);
