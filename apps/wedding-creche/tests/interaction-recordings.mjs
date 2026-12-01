// Short recordings for review: the Designed envelope (mouse, keyboard and an emulated phone tap) and button press
// feedback on all three versions. Chromium only, emulated: this is not a real-device test.
// Run with the static server on 4301: node apps/wedding-creche/tests/interaction-recordings.mjs <out-dir>
import { chromium, devices } from '@playwright/test';
import fs from 'node:fs';
const OUT = process.argv[2]; fs.mkdirSync(OUT, { recursive: true });
const BASE = process.env.BASE || 'http://127.0.0.1:4301';
const b = await chromium.launch();
const rec = async (name, opts, run) => {
  const ctx = await b.newContext({ ...opts, recordVideo: { dir: OUT, size: opts.viewport } });
  const p = await ctx.newPage(); await run(p); const v = p.video(); await ctx.close();
  fs.renameSync(await v.path(), `${OUT}/${name}.webm`); console.log('recorded', name);
};
// 1. Envelope, desktop: open with the mouse, put it back, then open with the keyboard and fold away with Escape.
await rec('envelope-desktop-mouse-and-keyboard', { viewport: { width: 1280, height: 800 } }, async (p) => {
  await p.goto(`${BASE}/designed`); await p.evaluate(() => document.fonts.ready);
  const env = p.locator('[data-invitation-open]'); await env.scrollIntoViewIfNeeded(); await p.waitForTimeout(600);
  await env.hover(); await p.waitForTimeout(500); await env.click(); await p.waitForTimeout(2200);
  await p.locator('[data-invitation-close]').scrollIntoViewIfNeeded(); await p.waitForTimeout(500);
  await p.locator('[data-invitation-close]').click(); await p.waitForTimeout(2000);
  await env.focus(); await p.waitForTimeout(600); await p.keyboard.press('Enter'); await p.waitForTimeout(2200);
  await p.keyboard.press('Escape'); await p.waitForTimeout(1800);
});
// 2. Envelope, phone emulation (iPhone 13 size and touch, in Chromium): tap to open.
await rec('envelope-phone-tap-emulated', { ...devices['iPhone 13'], defaultBrowserType: undefined, viewport: { width: 390, height: 844 } }, async (p) => {
  await p.goto(`${BASE}/designed`); await p.evaluate(() => document.fonts.ready);
  const env = p.locator('[data-invitation-open]'); await env.scrollIntoViewIfNeeded(); await p.waitForTimeout(700);
  await env.tap(); await p.waitForTimeout(2400);
  await p.locator('form[data-simulated-enquiry]').scrollIntoViewIfNeeded(); await p.waitForTimeout(900);
});
// 3. Button press feedback: slow presses (held 400ms) on a primary and a secondary button in each version.
await rec('button-press-feedback', { viewport: { width: 1280, height: 720 } }, async (p) => {
  for (const v of ['plain', 'designed', 'mix']) {
    await p.goto(`${BASE}/${v}/our-childcare`); await p.evaluate(() => document.fonts.ready);
    for (const sel of ['main :is(.btn, .s-btn):not(.btn-quiet):not(.s-btn-quiet)', 'main :is(.btn-quiet, .s-btn-quiet)']) {
      const btn = p.locator(sel).first(); if (!(await btn.count())) continue;
      await btn.scrollIntoViewIfNeeded(); await btn.evaluate((e) => e.addEventListener('click', (ev) => ev.preventDefault()));
      const bx = await btn.boundingBox(); await p.mouse.move(bx.x + bx.width / 2, bx.y + bx.height / 2); await p.waitForTimeout(500);
      await p.mouse.down(); await p.waitForTimeout(400); await p.mouse.up(); await p.waitForTimeout(500);
      await p.keyboard.press('Tab'); await p.waitForTimeout(400);
    }
  }
});
await b.close();
