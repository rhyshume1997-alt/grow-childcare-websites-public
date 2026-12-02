// The real photographs: eight in Life at CASS, three on the holiday club page and a scenic background at the top of the home page, on every version. Each is shown whole (uncropped) in a Polaroid-style
// frame (white border, thicker at the bottom where the caption sits, soft shadow), with its alt text, lazy-loaded, tilted a very little on desktop only.
import { test, expect, VERSIONS } from './fixtures.mjs';

const at = (v, p = '') => `/${v}${p}`;

for (const v of VERSIONS) {
  test.describe(`${v}: photographs`, () => {
    test('Life at CASS shows the eight photographs whole, each with alt text, a caption in the frame, and lazy loading', async ({ page }) => {
      await page.goto(at(v));
      const figs = page.locator('#life-at-cass figure.photo[data-approved="true"]');
      await expect(figs).toHaveCount(8);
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

    test('the top of the home page is a scenic photograph that fades into the version colour, with the words still easy to read', async ({ page }) => {
      await page.goto(at(v));
      const hero = page.locator('#about.home-intro--photo');
      await expect(hero).toHaveCount(1);
      const img = hero.locator('img.hero-img');
      await expect(img).toHaveAttribute('alt', /fountain/);
      const wash = await hero.evaluate((e) => getComputedStyle(e, '::before').backgroundImage);
      expect(wash, 'a wash of the version colour sits over the photograph').toMatch(/gradient/);
      await expect(page.locator('#about h1')).toBeVisible();
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow).toBeLessThanOrEqual(0);
    });
  });
}
