// Scope refinement checks: the choose-a-version page has no dead links, the small controls are at least 44px wide and tall in all three
// versions (Call, Email and Enquire in the managers list, the lanyard position dots) without overlapping their neighbours, and the Mix
// lanyard uses the approved heading font, as the Designed version does.
import { test as base, expect } from '@playwright/test';
import { test, VERSIONS } from './fixtures.mjs';

base.describe('the choose-a-version page', () => {
  base('every internal link opens a real page, and the header and footer links open the Designed pages', async ({ page, request }) => {
    await page.goto('/');
    const hrefs = [...new Set(await page.$$eval('a[href]', (as) => as.map((a) => a.getAttribute('href'))))].filter((h) => h.startsWith('/'));
    expect(hrefs.length).toBeGreaterThan(5);
    for (const h of hrefs) {
      const res = await request.get(h.split('#')[0] || '/');
      expect(res.status(), `${h} must not be a dead link`).toBeLessThan(400);
    }
    const nav = await page.$$eval('header.site nav a, footer.site nav a', (as) => as.map((a) => a.getAttribute('href')));
    expect(nav.length).toBe(8);
    for (const h of nav) expect(h, 'site pages live inside a version').toMatch(/^\/designed\/(our-services|holiday-club|prices|contact-us)/);
    // a genuine navigation, not only a request
    await page.locator('header.site nav a', { hasText: 'Prices' }).click();
    await expect(page).toHaveURL(/\/designed\/prices$/);
    await expect(page.locator('h1')).toBeVisible();
  });
});

for (const v of VERSIONS) {
  test.describe(`${v}: small controls are at least 44px wide and tall`, () => {
    test('Enquire, Email and Call in the managers list: 44px boxes that do not overlap and each take their own click', async ({ page }) => {
      await page.goto(`/${v}`);
      await page.evaluate(() => { window.__hits = []; document.addEventListener('click', (e) => { const a = e.target.closest('.manager-list .acts a'); if (a) { window.__hits.push(a.getAttribute('data-contact') || 'enquire'); e.preventDefault(); } }, true); });
      const groups = page.locator('.manager-list .acts');
      expect(await groups.count()).toBeGreaterThanOrEqual(6);
      const links = groups.first().locator('a');
      await links.first().scrollIntoViewIfNeeded();
      const n = await links.count();
      expect(n).toBeGreaterThanOrEqual(3);
      let prev = null;
      for (let i = 0; i < n; i++) {
        const bb = await links.nth(i).boundingBox();
        const kind = (await links.nth(i).getAttribute('data-contact')) ?? 'enquire';
        expect(bb.width, `${kind} width`).toBeGreaterThanOrEqual(43.9);
        expect(bb.height, `${kind} height`).toBeGreaterThanOrEqual(43.9);
        if (prev) expect(prev.x + prev.width, `${kind} must not overlap the link before it`).toBeLessThanOrEqual(bb.x + 0.01);
        prev = bb;
        for (const fx of [0.05, 0.95]) {
          await page.evaluate(() => { window.__hits = []; });
          await page.mouse.click(bb.x + bb.width * fx, bb.y + bb.height / 2);
          expect(await page.evaluate(() => window.__hits), `a click near the ${fx < 0.5 ? 'left' : 'right'} edge of ${kind}`).toEqual([kind]);
        }
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 'no sideways scroll').toBeLessThanOrEqual(0);
    });
  });
}

for (const v of ['mix', 'designed']) {
  test.describe(`${v}: lanyard`, () => {
    async function mount(page) {
      await page.goto(`/${v}`);
      const reserve = page.locator('[data-lanyard-reserve]');
      await reserve.scrollIntoViewIfNeeded();
      await expect(page.locator('.lr-name').first()).toBeVisible();
      await page.waitForTimeout(800);
    }
    test('the position dots (carousel widths) are 44px boxes that do not overlap, and each moves the carousel from its own edge', async ({ page }) => {
      await mount(page);
      const dots = page.locator('.lr-dot');
      const n = await dots.count();
      test.skip(n === 0, 'the rail layout has no dots');
      expect(n).toBe(6);
      let prev = null;
      for (let i = 0; i < n; i++) {
        const bb = await dots.nth(i).boundingBox();
        expect(bb.width, `dot ${i} width`).toBeGreaterThanOrEqual(43.9);
        expect(bb.height, `dot ${i} height`).toBeGreaterThanOrEqual(43.9);
        if (prev) expect(prev.x + prev.width, `dot ${i} must not overlap dot ${i - 1}`).toBeLessThanOrEqual(bb.x + 0.01);
        expect(bb.x + bb.width, 'inside the screen').toBeLessThanOrEqual(page.viewportSize().width + 0.5);
        prev = bb;
      }
      const active = () => page.evaluate(() => [...document.querySelectorAll('.lr-dot')].findIndex((d) => d.getAttribute('aria-current') === 'true'));
      for (const [target, fx] of [[4, 0.94], [1, 0.06], [3, 0.94]]) {
        const bb = await dots.nth(target).boundingBox();
        await page.mouse.click(bb.x + bb.width * fx, bb.y + bb.height / 2);
        await expect.poll(active, { timeout: 4000 }).toBe(target);
      }
      await dots.nth(0).focus(); await page.keyboard.press('Enter');
      await expect.poll(active, { timeout: 4000 }).toBe(0);
      await dots.nth(2).focus(); await page.keyboard.press('Space');
      await expect.poll(active, { timeout: 4000 }).toBe(2);
    });

    test('badge names use the approved heading font (Fraunces), not the system serif', async ({ page }) => {
      await mount(page);
      for (const sel of ['.lr-name', '.lr-org']) {
        const fam = await page.locator(sel).first().evaluate((el) => getComputedStyle(el).fontFamily);
        expect(fam, `${v} ${sel}`).toMatch(/^"?Fraunces"?,/);
      }
    });
  });
}
