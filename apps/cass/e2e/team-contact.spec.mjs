// Lesley's reply, checked in Plain, Designed and Mix at every width: Meet the people behind CASS (one group photo spot),
// a Call button for each service, one general enquiries link, a small link to Grow Childcare in place of recruitment, parent comments that are
// word for word with a to-confirm mark, no policies section, Lesley's section order. Nothing here sends anything.
import { test, expect, VERSIONS } from './fixtures.mjs';

const SERVICES = ['riverside', 'carlibar', 'netherlee', 'st-clares-and-calderwood-lodge', 'eaglesham', 'giffnock'];
const at = (v, p = '') => `/${v}${p}`;

for (const v of VERSIONS) {
  test.describe(`${v}: team, contact, Grow link, parent comments and policies`, () => {
    test('Meet the people behind CASS: one section, the approved paragraph beside one group photo spot, no cards, names or lanyards', async ({ page }) => {
      await page.goto(at(v));
      const team = page.locator('#team');
      await expect(team).toHaveCount(1);
      await expect(team.locator('h2')).toHaveText('Meet the people behind CASS');
      await expect(team.locator('[data-photo="team-photo"]')).toHaveCount(1);
      await expect(team.locator('li, img, canvas, svg')).toHaveCount(0);
      await expect(team).toContainText('enhanced PVG Disclosure Scotland checks');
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
      await form.scrollIntoViewIfNeeded();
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

    test('What parents say: all eight comments word for word; by default no initials and no mark, and no policies section', async ({ page }) => {
      await page.goto(at(v));
      const sec = page.locator('#parents-say');
      await expect(sec.locator('h2')).toHaveText('What parents say');
      const quotes = sec.locator('figure.quote');
      await expect(quotes).toHaveCount(8);
      await expect(quotes.nth(0).locator('blockquote')).toHaveText("My daughter loves time in cass, the staff are friendly and kind. I'm very happy and I would recommend to everyone");
      await expect(page.locator('html')).toHaveAttribute('data-quotes', 'none');
      for (const c of await quotes.locator('figcaption').all()) await expect(c, 'nothing under a comment by default').toBeHidden();
      await expect(sec.locator('.fact-flag:visible')).toHaveCount(0);
      expect(await sec.locator('.quote-list').innerText()).not.toMatch(/A parent|better than|previous provider|initials/i);
      await expect(page.locator('#policies')).toHaveCount(0);
    });

    test('What parents say, with initials (?quotes=initials): the same eight comments, each with its initials or the "initials to be confirmed" mark; the switch moves between the two', async ({ page }) => {
      await page.goto(at(v));
      const words = await page.locator('#parents-say figure.quote blockquote').allInnerTexts();
      expect(words.length).toBe(8);
      const sw = page.locator('[data-quote-switch]');
      await expect(sw.locator('a[data-quotes-option="none"]')).toHaveAttribute('aria-current', 'true');
      await sw.locator('a[data-quotes-option="initials"]').click();
      await expect(page).toHaveURL(/\?quotes=initials/);
      await expect(page.locator('html')).toHaveAttribute('data-quotes', 'initials');
      await expect(sw.locator('a[data-quotes-option="initials"]')).toHaveAttribute('aria-current', 'true');
      const caps = page.locator('#parents-say figure.quote figcaption');
      await expect(caps).toHaveCount(8);
      for (const c of await caps.all()) {
        await expect(c).toBeVisible();
        await expect(c).toHaveText('initials to be confirmed'); // no real initials are known yet, and none are made up
        await expect(c.locator('.fact-flag')).toBeVisible();
      }
      expect(await page.locator('#parents-say figure.quote blockquote').allInnerTexts(), 'the words are the same in both options').toEqual(words);
      await page.locator('[data-quote-switch] a[data-quotes-option="none"]').click();
      await expect(page.locator('html')).toHaveAttribute('data-quotes', 'none');
      await expect(page.locator('#parents-say .fact-flag:visible')).toHaveCount(0);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 'no sideways scroll').toBeLessThanOrEqual(0);
    });

    test('the home sections are in Lesley\'s order, the menu uses her headings, and What we do has three short pieces with nothing to open', async ({ page }) => {
      await page.goto(at(v));
      const order = await page.locator('main > section[id], main > nav.jump').evaluateAll((els) => els.map((e) => e.id || 'menu'));
      expect(order).toEqual(['about', 'menu', 'what-we-do', 'team', 'services', 'parents-say', 'life-at-cass', 'faq', 'grow-family', 'enquire']);
      await expect(page.locator('nav.jump a')).toHaveText(['Home', 'What we do', 'Our services', 'What parents say', 'Life at CASS', 'FAQs', 'Contact us']);
      await expect(page.locator('#what-we-do .do')).toHaveCount(3);
      await expect(page.locator('#what-we-do details')).toHaveCount(0);
      await expect(page.locator('h1')).toHaveText('Out of school care for families across East Renfrewshire');
      await expect(page.locator('#about .hero-line')).toContainText('Hello and welcome to Clarkston After School Service!');
      await expect(page.locator('#about')).toContainText("We've been looking after primary school children across East Renfrewshire for over a decade");
      await expect(page.locator('#what-we-do h3')).toHaveText(['From the first school bell to the last', 'So, what do we get up to at CASS?', "There's a place for everyone at CASS"]);
      await expect(page.locator('#services-h')).toHaveText('Find your local CASS service');
      await expect(page.locator('#services .school-list li')).toHaveCount(10);
      await expect(page.locator('#enquire-h')).toHaveText("We'd love to hear from you!");
      await expect(page.locator('#faq-h')).toHaveText('FAQs');
      await expect(page.locator('#grow-family h2')).toHaveText('Part of the Grow Childcare family');
      await expect(page.locator('#life-at-cass')).not.toContainText(/look at our settings/i);
    });

    test('Our services: every service is a click-down panel, collapsed by default, more than one can be open, and each holds its content', async ({ page }) => {
      await page.goto(at(v));
      const panels = page.locator('#services details.svc');
      await expect(panels).toHaveCount(7);
      expect(await panels.evaluateAll((els) => els.filter((e) => e.open).length), 'all collapsed at first').toBe(0);
      await expect(page.locator('#riverside')).toBeHidden();
      const riverside = page.locator('#services details.svc[data-service="riverside"]');
      await expect(riverside.locator('summary .s-name')).toHaveText('Riverside service');
      await riverside.locator('summary').click();
      await expect(riverside).toHaveJSProperty('open', true);
      await page.locator('#services details.svc[data-service="giffnock"] summary').click();
      await expect(riverside, 'a second one opening leaves the first open').toHaveJSProperty('open', true);
      const r = page.locator('#riverside');
      await expect(r).toBeVisible();
      await expect(r).toContainText('Carolside Primary School and Busby Primary School');
      await expect(r).toContainText('CS2014324238');
      await expect(r.locator('a[href^="tel:"]').first()).toHaveAttribute('href', 'tel:07710618891');
      await expect(r.locator('a[href^="mailto:"]')).toHaveAttribute('href', 'mailto:riverside@clarkstonafterschool.com');
      await expect(r.locator('a.btn--primary')).toBeVisible();
      await riverside.locator('summary').click();
      await expect(riverside).toHaveJSProperty('open', false);
    });

    test('Our services by keyboard: Tab to a service name, Enter or Space opens and closes it, and the focus ring shows', async ({ page }) => {
      await page.goto(at(v));
      const sum = page.locator('#services details.svc summary').first();
      await sum.focus();
      await expect(sum).toBeFocused();
      expect(await sum.evaluate((e) => getComputedStyle(e).outlineStyle)).not.toBe('none');
      await page.keyboard.press('Enter');
      await expect(page.locator('#services details.svc').first()).toHaveJSProperty('open', true);
      await page.keyboard.press('Space');
      await expect(page.locator('#services details.svc').first()).toHaveJSProperty('open', false);
      expect((await sum.boundingBox()).height, 'a tap target of at least 44px').toBeGreaterThanOrEqual(43.9);
    });

    test('a link to a service opens it: the Go to your service row and a #address, and it scrolls into view', async ({ page }) => {
      await page.goto(at(v));
      await page.locator('.service-links a', { hasText: 'Giffnock' }).click();
      await expect(page.locator('#services details.svc[data-service="giffnock"]')).toHaveJSProperty('open', true);
      await expect(page.locator('#giffnock')).toBeInViewport();
      await page.goto(at(v, '/our-services#carlibar'));
      await expect(page.locator('details.svc[data-service="carlibar"]')).toHaveJSProperty('open', true);
      await expect(page.locator('#carlibar')).toBeInViewport();
    });

    test('Our services still works with scripting off: the panels open and close, and a link to a service reveals it', async ({ browser }, info) => {
      const ctx = await browser.newContext({ javaScriptEnabled: false, viewport: info.project.use.viewport, baseURL: info.project.use.baseURL });
      const page = await ctx.newPage();
      await page.goto(at(v, '/our-services'));
      await page.locator('details.svc[data-service="netherlee"] summary').click();
      await expect(page.locator('#netherlee')).toBeVisible();
      await page.goto(at(v, '/our-services#eaglesham'));
      await expect(page.locator('#eaglesham')).toBeVisible();
      await ctx.close();
    });

    test('the new sections do not make the page wider than the screen and use no animation of their own', async ({ page }) => {
      await page.goto(at(v));
      for (const id of ['team', 'parents-say', 'what-we-do', 'services']) {
        const box = await page.locator(`#${id}`).boundingBox();
        expect(box.x + box.width).toBeLessThanOrEqual(page.viewportSize().width + 0.5);
        expect(await page.locator(`#${id} *`).evaluateAll((els) => els.filter((e) => getComputedStyle(e).animationName !== 'none').length)).toBe(0);
      }
    });
  });
}
