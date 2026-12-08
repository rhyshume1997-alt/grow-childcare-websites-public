// Accessibility-tree snapshots (Playwright ariaSnapshot) of the parts that matter most.
// This is EVIDENCE of what the browser exposes to assistive technology. It is NOT a screen reader test.
import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(here, '../../..');
const out = path.resolve(here, '../evidence/a11y-tree'); fs.mkdirSync(out, { recursive: true });
const server = spawn('node', [path.join(repo, 'packages/testing/scripts/static-server.mjs'), path.join(repo, 'apps/grow/dist'), '4303'], { stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 700));
const browser = await chromium.launch();
const save = (name, text) => fs.writeFileSync(path.join(out, name + '.yml'), text + '\n');
try {
  const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
  await page.goto('http://127.0.0.1:4303/', { waitUntil: 'networkidle' });
  save('01-header-and-nav', await page.locator('header.site').ariaSnapshot());
  save('02-hero-and-service-routes', await page.locator('section.hero').ariaSnapshot());
  save('03-service-sections', '# Each service is a list item with its own heading and link. The decorative drawings (aria-hidden) are absent from the tree.\n' + await page.locator('.service-list').ariaSnapshot());
  const hidden = await page.evaluate(() => [...document.querySelectorAll('[data-plant]')].map((s) => s.getAttribute('aria-hidden')));
  save('03b-drawings-aria-hidden', `aria-hidden on every botanical drawing (the hero plant and one small plant per service): ${hidden.join(', ')}`);
  const form = page.locator('form[data-simulated-enquiry]');
  await form.scrollIntoViewIfNeeded();
  await page.waitForFunction(() => document.querySelector('form[data-simulated-enquiry]')?.dataset.hydrated === 'true');
  save('04-form-initial', await form.ariaSnapshot());
  await form.getByRole('button', { name: /send/i }).click();
  save('05-form-validation-errors', await form.ariaSnapshot());
  await form.getByLabel(/which service/i).selectOption('wedding');
  save('06-form-wedding-route-nudge', await form.ariaSnapshot());
  await form.getByLabel(/your name/i).fill('Test Person');
  await form.getByLabel(/email address/i).fill('test@example.com');
  await form.getByRole('button', { name: /send/i }).click();
  save('07-form-simulated-success', await form.ariaSnapshot());
  const focused = await page.evaluate(() => document.activeElement?.tagName + ' ' + (document.activeElement?.getAttribute('name') ?? ''));
  save('08-focus-after-actions', `Active element after the successful simulated submit: ${focused}\n(After failed validation, focus moves to the first invalid field: see e2e "validation errors are announced".)`);
  await page.goto('http://127.0.0.1:4303/our-services', { waitUntil: 'networkidle' });
  save('09-our-services-main', await page.locator('main').ariaSnapshot());
  const m = await (await browser.newContext({ viewport: { width: 390, height: 844 } })).newPage();
  await m.goto('http://127.0.0.1:4303/', { waitUntil: 'networkidle' });
  save('10-mobile-header-and-nav', await m.locator('header.site').ariaSnapshot());
} finally { await browser.close(); server.kill(); }
console.log('done');
