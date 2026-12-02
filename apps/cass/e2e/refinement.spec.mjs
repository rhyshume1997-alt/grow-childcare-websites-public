// Scope refinement checks: the choose-a-version page has no dead links, the small controls are at least 44px wide and tall in all three
// versions (the Call and Enquire buttons for each service) without overlapping their neighbours.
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
    test('Call and Enquire for each service: 44px boxes that do not overlap and each take their own click', async ({ page }) => {
      await page.goto(`/${v}/our-services`);
      await page.evaluate(() => { document.querySelectorAll('details.svc').forEach((d) => { d.open = true; }); });
      await page.evaluate(() => { window.__hits = []; document.addEventListener('click', (e) => { const a = e.target.closest('[data-service] a.btn'); if (a) { window.__hits.push(a.getAttribute('data-contact') || 'enquire'); e.preventDefault(); } }, true); });
      const rows = page.locator('[data-service]:not([data-service="holiday-club"])');
      expect(await rows.count()).toBeGreaterThanOrEqual(6);
      for (let r = 0; r < 6; r++) {
        const links = rows.nth(r).locator('a.btn');
        await links.first().scrollIntoViewIfNeeded();
        const n = await links.count();
        expect(n).toBe(2);
        let prev = null;
        for (let i = 0; i < n; i++) {
          const bb = await links.nth(i).boundingBox();
          const kind = (await links.nth(i).getAttribute('data-contact')) ?? 'enquire';
          expect(bb.width, `${kind} width`).toBeGreaterThanOrEqual(43.9);
          expect(bb.height, `${kind} height`).toBeGreaterThanOrEqual(43.9);
          if (prev && Math.abs(prev.y - bb.y) < 4) expect(prev.x + prev.width, `${kind} must not overlap the button before it`).toBeLessThanOrEqual(bb.x + 0.01);
          prev = bb;
          if (r > 0) continue;
          for (const fx of [0.05, 0.95]) {
            await page.evaluate(() => { window.__hits = []; });
            await page.mouse.click(bb.x + bb.width * fx, bb.y + bb.height / 2);
            expect(await page.evaluate(() => window.__hits), `a click near the ${fx < 0.5 ? 'left' : 'right'} edge of ${kind}`).toEqual([kind]);
          }
        }
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 'no sideways scroll').toBeLessThanOrEqual(0);
    });
  });
}
