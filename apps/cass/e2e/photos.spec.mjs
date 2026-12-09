// The real photographs: eight in Life at CASS, three on the holiday club page and a scenic photograph under the opening words on the home page, on Mix and Designed (Plain keeps its marked placeholders). Each is shown whole (uncropped) in a Polaroid-style
// frame (white border, thicker at the bottom where the caption sits, soft shadow), with its alt text, lazy-loaded, tilted a very little on desktop only.
import { test, expect, VERSIONS } from './fixtures.mjs';

const at = (v, p = '') => `/${v}${p}`;

for (const v of VERSIONS.filter((x) => x !== 'plain')) {
  test.describe(`${v}: photographs`, () => {
    test('Life at CASS shows the eight photographs whole, each with alt text, a caption in the frame, and lazy loading', async ({ page }) => {
      await page.goto(at(v));
      const figs = page.locator('#life-at-cass figure.photo[data-approved="true"]');
      // DESIGN EXPERIMENT REV 1 (designed): three of the eight sit beside "What we do", so Life at CASS shows the other five and no photograph appears twice on the page.
      await expect(figs).toHaveCount(v === 'designed' ? 5 : 8);
      if (v === 'designed') await expect(page.locator('#what-we-do figure.photo[data-approved="true"]')).toHaveCount(3);
      await page.locator('#life-at-cass').scrollIntoViewIfNeeded();
      for (const fig of await figs.all()) {
        const img = fig.locator('img');
        expect((await img.getAttribute('alt'))?.length, 'alt text').toBeGreaterThan(10);
        await expect(img).toHaveAttribute('loading', 'lazy');
        await fig.scrollIntoViewIfNeeded();
        await expect.poll(() => img.evaluate((i) => i.complete && i.naturalWidth > 0)).toBe(true);
        const m = await img.evaluate((i) => ({ shown: i.getBoundingClientRect().width / i.getBoundingClientRect().height, natural: i.naturalWidth / i.naturalHeight, fit: getComputedStyle(i).objectFit }));
        expect(Math.abs(m.shown - m.natural) / m.natural, 'shown at its own proportions, not cropped').toBeLessThan(0.03);
        const cap = await fig.locator('figcaption').boundingBox();
        const ib = await img.boundingBox();
        expect(cap.y, 'the caption sits under the picture, inside the frame').toBeGreaterThanOrEqual(ib.y + ib.height - 8); // a tilt of 1 degree moves a box edge by up to about 6px
        const fb = await fig.boundingBox();
        expect(cap.y + cap.height).toBeLessThanOrEqual(fb.y + fb.height + 8);
      }
    });

    test('the frame is white (the version\'s card colour) with a soft shadow, and tilts only on desktop', async ({ page }, info) => {
      await page.goto(at(v));
      if (v === 'designed') {
        // DESIGN EXPERIMENT REV 1: a paper mat and one thin line; no shadow, no tilt, at any width.
        const first = page.locator('#life-at-cass figure.photo').first();
        await first.scrollIntoViewIfNeeded();
        const st = await first.evaluate((e) => { const c = getComputedStyle(e); return { shadow: c.boxShadow, transform: c.transform, bg: c.backgroundColor, bw: c.borderTopWidth }; });
        expect(st.shadow).toBe('none');
        expect(st.transform).toBe('none');
        expect(st.bw).toBe('1px');
        expect(st.bg).not.toBe('rgba(0, 0, 0, 0)');
        expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
        return;
      }
      const first = page.locator('#life-at-cass figure.photo').first();
      await first.scrollIntoViewIfNeeded();
      const st = await first.evaluate((e) => { const c = getComputedStyle(e); return { shadow: c.boxShadow, transform: c.transform, bg: c.backgroundColor, bottom: parseFloat(c.paddingBottom), top: parseFloat(c.paddingTop) }; });
      expect(st.shadow).not.toBe('none');
      expect(st.bg).not.toBe('rgba(0, 0, 0, 0)');
      const width = page.viewportSize().width;
      if (width >= 1024) expect(st.transform, 'a very small tilt on desktop').not.toBe('none');
      else expect(st.transform, 'no tilt on phones and tablets').toBe('none');
      const capPad = await first.locator('figcaption').evaluate((e) => parseFloat(getComputedStyle(e).paddingBottom) + parseFloat(getComputedStyle(e).paddingTop));
      expect(capPad + st.bottom, 'the bottom border is thicker than the top').toBeGreaterThan(st.top * 2);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow).toBeLessThanOrEqual(0);
    });

    test('the holiday club page shows three photographs the same way', async ({ page }) => {
      await page.goto(at(v, '/holiday-club'));
      await expect(page.locator('figure.photo[data-approved="true"]')).toHaveCount(3);
      for (const img of await page.locator('figure.photo img').all()) await expect(img).toHaveAttribute('loading', 'lazy');
    });

    test('under the opening words there is a scenic photograph of the children at the fountain, in a soft frame across the page whose edges fade into it, lazy-loaded, with its alt text', async ({ page }) => {
      await page.goto(at(v));
      if (v === 'designed') {
        // DESIGN EXPERIMENT REV 1: the fountain photo is in the hero, in a soft paper mat, with its alt text. It is the first big picture on the page, so it loads at once (not lazy).
        const img = page.locator('[data-scenic] img');
        await expect(img).toHaveCount(1);
        await expect(img).toHaveAttribute('alt', /Children .* fountain/);
        await expect(img).not.toHaveAttribute('loading', 'lazy');
        await expect.poll(() => img.evaluate((i) => i.complete && i.naturalWidth > 0)).toBe(true);
        expect(await img.evaluate((i) => i.closest('.xp-mat') !== null)).toBe(true);
        expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
        return;
      }
      const img = page.locator('[data-scenic] img');
      await expect(img).toHaveCount(1);
      await expect(img).toHaveAttribute('alt', /Children .* fountain/);
      await expect(img).toHaveAttribute('loading', 'lazy');
      await img.scrollIntoViewIfNeeded();
      await expect.poll(() => img.evaluate((i) => i.complete && i.naturalWidth > 0)).toBe(true);
      const box = await img.boundingBox();
      const vw = page.viewportSize().width;
      expect(box.width, 'wide across the page, inside its frame').toBeGreaterThanOrEqual(Math.min(vw - 2 * 20 - 24, 1100));
      const mask = await img.evaluate((i) => { const f = i.closest('.scenic-frame'); return getComputedStyle(f).maskImage || getComputedStyle(f).webkitMaskImage; });
      expect(mask, 'the frame fades into the page on every side').toMatch(/gradient/);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow).toBeLessThanOrEqual(0);
    });
  });
}

test('plain keeps its marked placeholders: no photograph, no scenic band, on the home page or the holiday club page', async ({ page }) => {
  await page.goto('/plain');
  await expect(page.locator('main img')).toHaveCount(0);
  await expect(page.locator('[data-scenic]')).toHaveCount(0);
  await expect(page.locator('#life-at-cass figure.photo[data-approved="true"]')).toHaveCount(0);
  expect(await page.locator('#life-at-cass figure.photo').count()).toBeGreaterThanOrEqual(6);
  await page.goto('/plain/holiday-club');
  await expect(page.locator('main img')).toHaveCount(0);
});
