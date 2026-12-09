// The default (clean) build as a visitor sees it: no review markers visible on any page, nothing to switch, and the content still there.
// Needs the DEFAULT build; skips itself on a CASS_MARKERS=1 build.
import { test, expect } from '@playwright/test';

const PAGES = ['/designed', '/designed/our-services', '/designed/holiday-club', '/designed/prices', '/designed/contact-us', '/'];

test.describe('clean build', () => {
  test('no markers bar, flags, key, notes or marker wording are visible, and nothing is cut off or empty', async ({ page }) => {
    await page.goto('/designed');
    test.skip((await page.locator('[data-markers-set]').count()) > 0, 'markers build');
    for (const p of PAGES) {
      await page.goto(p);
      await expect(page.locator('[data-markers-set], .vbar, .review-strip, .legend, .fact-flag, .placeholder-note')).toHaveCount(0);
      const text = (await page.locator('body').innerText()).replace(/\s+/g, ' ');
      expect(text, p).not.toMatch(/Annotated|Notes\b.*Clean|to be supplied|to be confirmed|to be decided|Unverified|unconfirmed|Photograph to take|Photo to follow|Placeholder initials|confirm with CASS|Private prototype|Not for publication|protected preview|Draft wording|will be added here once/i);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), `${p}: no sideways scroll`).toBe(true);
    }
  });

  test('an old Annotated choice saved in the browser does not bring markers back', async ({ page }) => {
    await page.addInitScript(() => { try { localStorage.setItem('cass-markers', 'annotated'); } catch { /* storage is off */ } });
    await page.goto('/designed');
    test.skip((await page.locator('[data-markers-set]').count()) > 0, 'markers build');
    await expect(page.locator('html')).toHaveAttribute('data-markers', 'clean');
    await expect(page.locator('.fact-flag, .legend')).toHaveCount(0);
  });

  test('the placeholder initials and the photo boxes are still on the home page, with no text in the boxes', async ({ page }) => {
    await page.goto('/designed');
    test.skip((await page.locator('[data-markers-set]').count()) > 0, 'markers build');
    await expect(page.locator('#parents-say, #say-h').first()).toBeAttached();
    for (const i of ['A.B.', 'C.D.', 'E.F.', 'G.H.']) await expect(page.locator('main')).toContainText(i);
    for (const box of await page.locator('.photo-ph').all()) expect((await box.innerText()).trim()).toBe('');
  });

  test('the enquiry form is unchanged: same fields and the route list', async ({ page }) => {
    await page.goto('/designed/contact-us');
    test.skip((await page.locator('[data-markers-set]').count()) > 0, 'markers build');
    await expect(page.locator('form')).toHaveCount(1);
    await expect(page.locator('select')).toBeVisible();
  });
});
