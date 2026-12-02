// Lesley's reply, checked in Plain, Designed and Mix at every width: one Meet your team section (a single photograph placeholder and a warm line),
// a Call button for each service, one general enquiries link, a small link to Grow Childcare in place of recruitment, parent comments that are
// anonymous (or a marked gap), and the policies in brief. Nothing here sends anything.
import { test, expect, VERSIONS } from './fixtures.mjs';

const SERVICES = ['riverside', 'carlibar', 'netherlee', 'st-clares-and-calderwood-lodge', 'eaglesham', 'giffnock'];
const at = (v, p = '') => `/${v}${p}`;

for (const v of VERSIONS) {
  test.describe(`${v}: team, contact, Grow link, parent comments and policies`, () => {
    test('Meet your team: one section, one photograph placeholder, a short warm line, no cards, names or lanyards', async ({ page }) => {
      await page.goto(at(v));
      const team = page.locator('#team');
      await expect(team).toHaveCount(1);
      await expect(team.locator('h2')).toHaveText('Meet your team');
      await expect(team.locator('[data-photo="team-photo"]')).toHaveCount(1);
      await expect(team.locator('li, img, canvas, svg')).toHaveCount(0);
      const line = await team.locator('.section-intro').innerText();
      expect(line.length).toBeGreaterThan(20);
      expect(line.length).toBeLessThan(220);
      await expect(page.locator('[data-badge], [data-lanyard-reserve], [data-managers], .manager-list, .lr-name')).toHaveCount(0);
      await team.scrollIntoViewIfNeeded();
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow, 'no sideways scroll').toBeLessThanOrEqual(0);
    });

    test('Contact: a Call button for each service, one general enquiries link, nothing about Famly, Lesley\'s number or a general mailbox', async ({ page }) => {
      await page.goto(at(v, '/contact-us'));
      for (const id of SERVICES) {
        const call = page.locator(`a.btn--secondary[href^="tel:"][data-route="${id}"]`);
        await expect(call).toHaveCount(1);
        await expect(call).toContainText(/^Call /);
        const bb = await call.boundingBox();
        expect(bb.height).toBeGreaterThanOrEqual(43.9);
      }
      await expect(page.locator('a[href*="service=cass-general"]')).toHaveCount(1);
      const html = await page.content();
      expect(html).not.toMatch(/famly|hello@|07496/i);
      const tels = await page.locator('a[href^="tel:"]').evaluateAll((as) => [...new Set(as.map((a) => a.getAttribute('href')))]);
      expect(tels.length, 'six service numbers and no other').toBe(6);
    });

    test('the general enquiries link opens the form with the general route chosen', async ({ page }) => {
      await page.goto(at(v, '/contact-us'));
      await page.locator('a[href*="service=cass-general"]').click();
      const form = page.locator('form[data-simulated-enquiry]');
      await expect(form).toHaveAttribute('data-hydrated', 'true');
      await expect(form.getByLabel(/which service/i)).toHaveValue('cass-general');
    });

    test('every page has one small "Looking for work?" link to Grow Childcare, and no recruitment section', async ({ page }) => {
      for (const p of ['', '/our-services', '/holiday-club', '/prices', '/contact-us']) {
        await page.goto(at(v, p));
        await expect(page.locator('footer.site [data-grow-job-link] a[data-cross-site="grow"]'), `${v}${p}`).toHaveCount(1);
        await expect(page.locator('#recruitment, a[href*="service=recruitment"]')).toHaveCount(0);
      }
    });

    test('parent comments are anonymous or a marked gap, and the policies are a short list of headline points', async ({ page }) => {
      await page.goto(at(v));
      const sec = page.locator('#parents-say');
      await expect(sec.locator('h2')).toHaveText('What parents say');
      const quotes = sec.locator('figure.quote');
      if (await quotes.count()) {
        for (const c of await quotes.locator('figcaption').allInnerTexts()) expect(c.trim()).toBe('A parent');
      } else {
        await expect(sec.locator('[data-testimonials-empty] [data-fact-status="missing"]')).toHaveCount(1);
      }
      const pol = page.locator('#policies');
      await expect(pol.locator('h2')).toHaveText('Our policies in brief');
      const n = await pol.locator('li').count();
      expect(n).toBeGreaterThanOrEqual(6);
      expect(n).toBeLessThanOrEqual(12);
      for (const t of await pol.locator('li').allInnerTexts()) expect(t.split(/\s+/).length).toBeLessThanOrEqual(6);
      expect((await pol.innerText()).length).toBeLessThan(700);
    });

    test('the new sections do not make the page wider than the screen and use no animation of their own', async ({ page }) => {
      await page.goto(at(v));
      for (const id of ['team', 'parents-say', 'policies']) {
        const box = await page.locator(`#${id}`).boundingBox();
        expect(box.x + box.width).toBeLessThanOrEqual(page.viewportSize().width + 0.5);
        expect(await page.locator(`#${id} *`).evaluateAll((els) => els.filter((e) => getComputedStyle(e).animationName !== 'none').length)).toBe(0);
      }
    });
  });
}
