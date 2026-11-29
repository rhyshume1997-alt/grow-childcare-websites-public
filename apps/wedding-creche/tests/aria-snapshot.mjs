// Accessibility-tree snapshots of the two signature interactions, in their key states.
// This is what assistive technology is given. It is NOT a screen reader test: a person still needs to try
// VoiceOver (iOS and macOS) and NVDA (Windows) before client review.
// Run from the repo root with the static server on 4301: node apps/wedding-creche/tests/aria-snapshot.mjs
import { chromium } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const OUT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../docs/evidence/aria');
fs.mkdirSync(OUT, { recursive: true });
const b = await chromium.launch(); const c = await b.newContext({ viewport: { width: 1440, height: 900 } }); const p = await c.newPage();
const save = async (name, locator) => fs.writeFileSync(path.join(OUT, name + '.yml'), await locator.ariaSnapshot());
await p.goto('http://127.0.0.1:4301/');
await save('table-plan-initial', p.locator('[data-table-plan]'));
await p.focus('#moment-ceremony'); await p.keyboard.press('End');
await save('table-plan-after-End', p.locator('[data-table-plan]'));
await p.goto('http://127.0.0.1:4301/enquire');
await p.locator('form[data-hydrated="true"]').waitFor();
await save('rsvp-initial', p.locator('form[data-simulated-enquiry]'));
await p.getByLabel("I'm attending as a guest", { exact: true }).check();
await save('rsvp-guest', p.locator('form[data-simulated-enquiry]'));
await p.getByRole('button', { name: /send your enquiry/i }).click(); await p.waitForTimeout(400);
await save('rsvp-errors', p.locator('form[data-simulated-enquiry]'));
await p.getByLabel('Your name').fill('Jamie Example'); await p.getByLabel('Email address').fill('jamie@example.com');
await p.getByRole('button', { name: /send your enquiry/i }).click(); await p.locator('[data-enquiry-result] h2').waitFor();
await save('rsvp-thank-you', p.locator('form[data-simulated-enquiry]'));
await b.close();
console.log('written to', OUT);
