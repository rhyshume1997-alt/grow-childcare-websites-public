// Every page at every width in the brief (320, 360, 390, 430, 768, 1440 and 1920): no horizontal scroll, nothing sticking out of
// the screen, every expander open, the form and its native select inside the screen. The lanyard rail is full width on purpose
// and is left out of the "sticks out" check (its own tests cover it). These tests set their own viewports, so they run once.
import { test, expect, VERSIONS } from './fixtures.mjs';

const WIDTHS = [320, 360, 390, 430, 768, 1440, 1920];
const BASE_PAGES = ['/', '/our-services', '/holiday-club', '/prices', '/contact-us'];
// Every page of every version, plus the shared fallback and not-found pages.
const PAGES = [...VERSIONS.flatMap((v) => BASE_PAGES.map((p) => (p === '/' ? `/${v}` : `/${v}${p}`))), '/enquiry-simulated', '/this-page-does-not-exist'];
const only390 = (info) => test.skip(!info.project.name.endsWith('@390'), 'sets its own viewports');

for (const w of WIDTHS) {
  test.describe(`${w}px`, () => {
    test.use({ hasTouch: w < 800, isMobile: w < 800 });
    for (const path of PAGES) {
      test(`${path}: no sideways scroll, everything fits, every expander open`, async ({ page }, info) => {
        only390(info);
        await page.setViewportSize({ width: w, height: w < 800 ? 800 : 900 });
        await page.goto(path);
        await page.evaluate(() => document.fonts.ready);
        await page.evaluate(() => document.querySelectorAll('details').forEach((d) => { d.open = true; }));
        await page.waitForTimeout(400);
        const r = await page.evaluate(() => {
          const cw = document.documentElement.clientWidth;
          const stick = [...document.querySelectorAll('main *, header *, footer *')].filter((e) => { const b = e.getBoundingClientRect(); return b.width > 0 && (b.right > cw + 0.5 || b.left < -0.5) && !e.closest('[data-lanyard-reserve]') && !e.closest('.visually-hidden') && getComputedStyle(e).position !== 'absolute'; }).slice(0, 5).map((e) => `${e.tagName.toLowerCase()}.${e.className}`);
          const controls = [...document.querySelectorAll('input, select, textarea, button, summary')].filter((e) => { const b = e.getBoundingClientRect(); return b.width > 0 && !e.closest('[data-lanyard-reserve]') && (b.right > cw + 0.5 || b.left < -0.5); }).map((e) => `${e.tagName.toLowerCase()}#${e.id}`);
          return { over: document.documentElement.scrollWidth - cw, stick, controls, h1: document.querySelectorAll('h1').length };
        });
        expect(r.over, 'no horizontal scroll').toBeLessThanOrEqual(0);
        expect(r.stick, 'nothing sticks out of the screen').toEqual([]);
        expect(r.controls, 'every control is inside the screen').toEqual([]);
        expect(r.h1, 'one h1').toBe(1);
      });
    }
  });
}
