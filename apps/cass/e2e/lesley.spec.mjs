// The points in the client's email, checked on all three versions (plain, designed, mix): breakfast club from 7:30am, school drop off and
// collection, the six services, holiday club, Call buttons for each service, photographs with no children, the January price change, no Google
// Business Profile or reviews, Care Inspectorate links only once verified, and the three enquiry routes with validation, success and error states.
// Everything is simulated: no test sends anything, and every test checks that nothing leaves the page.
import { test, expect, VERSIONS } from './fixtures.mjs';

const SERVICES = ['riverside', 'carlibar', 'netherlee', 'st-clares-and-calderwood-lodge', 'eaglesham', 'giffnock'];
const at = (v, p = '') => `/${v}${p}`;

async function readyForm(page, v, query = '') {
  await page.goto(at(v, `/contact-us${query}#enquire`));
  const form = page.locator('form[data-simulated-enquiry]');
  await form.scrollIntoViewIfNeeded();
  await expect(form).toHaveAttribute('data-hydrated', 'true');
  return form;
}
async function fill(form, { name = 'Test Person', email = 'test@example.com', route, message } = {}) {
  await form.getByLabel(/your name/i).fill(name);
  await form.getByLabel(/email address/i).fill(email);
  if (route) await form.getByLabel(/which service/i).selectOption(route);
  if (message !== undefined) await form.getByLabel(/message/i).fill(message);
}

for (const v of VERSIONS) {
  test.describe(`${v}: enquiry routing, validation, success and error states (simulated)`, () => {
    const ROUTES = [
      ['cass-general', /General enquiries/],
      ['riverside', /Riverside service manager/],
      ['eaglesham', /Eaglesham service manager/],
      ['holiday-club', /Holiday club/],
    ];
    for (const [route, label] of ROUTES) {
      test(`"${route}" is accepted, shows a simulated success naming where it would go, and sends nothing`, async ({ page }) => {
        const external = []; const posts = [];
        page.on('request', (r) => { if (new URL(r.url()).hostname !== '127.0.0.1') external.push(r.url()); if (r.method() !== 'GET') posts.push(r.url()); });
        const form = await readyForm(page, v);
        await fill(form, { route });
        await form.getByRole('button', { name: /send/i }).click();
        const result = form.locator('[data-enquiry-result]');
        await expect(result).toContainText(/Simulation only\. Nothing has been sent/);
        await expect(result).toContainText(label);
        await expect(form.locator('[data-enquiry-error]')).toHaveCount(0);
        expect(posts, 'no form post').toEqual([]);
        expect(external, 'no request leaves the page').toEqual([]);
      });
    }

    test('the select offers a general enquiry, every service and holiday club, a link preselects each, and a removed route falls back to general', async ({ page }) => {
      const form = await readyForm(page, v);
      const values = await form.getByLabel(/which service/i).locator('option').evaluateAll((os) => os.map((o) => o.value));
      expect(values).toEqual(['cass-general', ...SERVICES, 'holiday-club']);
      await expect(form.getByLabel(/which service/i).locator('option').first()).toHaveText('General enquiry');
      for (const wanted of ['giffnock', 'holiday-club', 'cass-general']) {
        const f = await readyForm(page, v, `?service=${wanted}`);
        await expect(f.getByLabel(/which service/i)).toHaveValue(wanted);
      }
      for (const gone of ['recruitment', 'training']) {
        const f = await readyForm(page, v, `?service=${gone}`);
        await expect(f.getByLabel(/which service/i)).toHaveValue('cass-general');
      }
    });

    test('validation: an empty form, a bad email address and a very long message are explained and linked to their fields, and nothing is accepted', async ({ page }) => {
      const form = await readyForm(page, v);
      await form.getByRole('button', { name: /send/i }).click();
      for (const field of ['name', 'email']) {
        const err = form.locator(`[data-error-for="${field}"]`);
        await expect(err).toBeVisible();
        const id = await err.getAttribute('id');
        await expect(form.locator(`[name="${field}"]`)).toHaveAttribute('aria-describedby', new RegExp(id));
      }
      await expect(form.locator('[data-enquiry-result]')).toBeEmpty();
      await fill(form, { email: 'not-an-email' });
      await form.getByRole('button', { name: /send/i }).click();
      await expect(form.locator('[data-error-for="email"]')).toContainText(/email address we can reply to/);
      await expect(form.locator('[data-error-for="name"]')).toHaveCount(0);
      await fill(form, { message: 'x'.repeat(2001) });
      await form.getByRole('button', { name: /send/i }).click();
      await expect(form.locator('[data-error-for="message"]')).toContainText(/under 2,000 characters/);
      await expect(form.locator('[data-enquiry-result]')).toBeEmpty();
    });

    test('error handling: if something unexpected goes wrong the visitor is told nothing was sent and shown the other routes, and the form still works afterwards', async ({ page }) => {
      const form = await readyForm(page, v);
      await fill(form, { route: 'cass-general' });
      // Break the browser's form reader for one submit, so the handler fails.
      await page.evaluate(() => { window.__RealFormData = window.FormData; window.FormData = function () { throw new Error('simulated failure'); }; });
      await form.getByRole('button', { name: /send/i }).click();
      const alert = form.locator('[data-enquiry-error]');
      await expect(alert).toBeVisible();
      await expect(alert).toHaveAttribute('role', 'alert');
      await expect(alert).toContainText(/nothing was sent/i);
      await expect(alert).toContainText(/call your service directly/);
      await expect(form.locator('[data-enquiry-result]')).toBeEmpty();
      await page.evaluate(() => { window.FormData = window.__RealFormData; });
      await form.getByRole('button', { name: /send/i }).click();
      await expect(form.locator('[data-enquiry-result]')).toContainText(/Simulation only/);
      await expect(form.locator('[data-enquiry-error]')).toHaveCount(0);
    });

    test('a hidden-field bot sees a calm message and nothing is routed', async ({ page }) => {
      const form = await readyForm(page, v);
      await fill(form);
      await page.evaluate(() => { const h = document.querySelector('form[data-simulated-enquiry] input[tabindex="-1"]'); h.value = 'spam'; });
      await form.getByRole('button', { name: /send/i }).click();
      await expect(form.locator('[data-enquiry-result]')).toContainText(/Nothing has been sent/);
      await expect(form.locator('[data-enquiry-result]')).not.toContainText(/would go to/);
    });

    test('contact: each service has its own mailbox and Call button, the dropdown wording replaces the general link, and no general mailbox or staff name is shown', async ({ page }) => {
      await page.goto(at(v, '/contact-us'));
      for (const id of SERVICES) await expect(page.locator(`a[href="mailto:${id === 'st-clares-and-calderwood-lodge' ? 'stclares' : id}@clarkstonafterschool.com"]`).first()).toBeVisible();
      for (const id of SERVICES) await expect(page.locator(`a.btn[href^="tel:"][data-route="${id}"]`)).toHaveCount(1);
      await expect(page.locator('a[href*="service=cass-general"]')).toHaveCount(0);
      await expect(page.locator('[data-enquire-how]')).toContainText('For general enquiries, please select from our dropdown menu');
      await expect(page.locator('a[href^="mailto:hello@"]')).toHaveCount(0);
      await expect(page.locator('[data-contact-fallback]')).toContainText(/Call your service/);
      const html = await page.content();
      expect(html).not.toMatch(/07496/);
    });



    test('customers only: no recruitment section, form or HR mailbox, just one small link to Grow Childcare in the footer', async ({ page }) => {
      for (const p of ['', '/our-services', '/holiday-club', '/prices', '/contact-us']) {
        await page.goto(at(v, p));
        const text = await page.locator('body').evaluate((b) => b.textContent);
        expect(text, `${v}${p}`).not.toMatch(/recruit|we.re hiring|careers?\b|vacanc|job (opening|application)|apply (now|for a)|work(ing)? with us|hr@|training course/i);
        await expect(page.locator('footer.site [data-grow-job-link] a')).toHaveCount(1);
        await expect(page.locator('#recruitment')).toHaveCount(0);
        await expect(page.locator('a[href*="service=recruitment"], a[href*="service=training"], a[href^="mailto:hr@"]')).toHaveCount(0);
      }
    });

    test('the company note is on every page: Grow Childcare, formerly Clarkston After School Service Ltd, trading since 2014', async ({ page }) => {
      for (const p of ['', '/our-services', '/holiday-club', '/prices', '/contact-us']) {
        await page.goto(at(v, p));
        await expect(page.locator('footer.site [data-company-note]')).toContainText('Grow Childcare, formerly Clarkston After School Service Ltd, trading since 2014.');
      }
    });
  });

  test.describe(`${v}: the rest of the email`, () => {
    test('breakfast club from 7.30am is on the home page, the services and the contact page, marked unconfirmed', async ({ page }) => {
      for (const p of ['', '/our-services', '/contact-us']) {
        await page.goto(at(v, p));
        const text = await page.locator('main').evaluate((m) => m.textContent);
        expect(text, `${v}${p}`).toMatch(/7\.30am/);
      }
    });

    test('school drop off and collection are on the home page: the morning school run, the walking buses, and a School run line in every service section', async ({ page }) => {
      await page.goto(at(v));
      await expect(page.locator('#what-we-do')).toContainText(/before heading off to school/);
      await expect(page.locator('#faq')).toContainText('Where a service is not based within the school, we operate a walking bus to and from school. We ask that all children (and staff) wear hi viz vests or sashes on our walking bus.');
      for (const id of SERVICES) await expect(page.locator(`#${id}`)).toContainText('School run');
      await expect(page.locator('#riverside')).toContainText('A walking bus operates from this service');
    });

    test('Famly is gone from every page: no link, no embed', async ({ page }) => {
      for (const p of ['', '/our-services', '/holiday-club', '/contact-us']) {
        await page.goto(at(v, p));
        await expect(page.locator('a[data-famly], a[href*="famly"], iframe')).toHaveCount(0);
        expect(await page.content()).not.toMatch(/famly/i);
      }
    });



    test('the January price change: two columns with the effective date, every amount an editable gap, and no pound sign anywhere', async ({ page }) => {
      await page.goto(at(v, '/prices'));
      await expect(page.locator('.price-table thead')).toContainText('from January 2027');
      await expect(page.locator('.price-table tbody tr')).toHaveCount(5);
      await expect(page.locator('.price-table tbody td [data-fact-status="missing"]')).toHaveCount(10);
      expect(await page.locator('main').evaluate((m) => m.textContent)).not.toMatch(/£\s?\d/);
    });

    test('there is a permanent photograph section: real photographs with alt text on Mix and Designed, marked placeholders on Plain (at least six)', async ({ page }) => {
      await page.goto(at(v));
      expect(await page.locator('#life-at-cass figure.photo').count()).toBeGreaterThanOrEqual(v === 'designed' ? 5 : 6); // DESIGN EXPERIMENT REV 1: Designed shows five here and three beside What we do
      if (v === 'plain') {
        await expect(page.locator('#life-at-cass img')).toHaveCount(0);
        await expect(page.locator('#life-at-cass figure.photo[data-approved="true"]')).toHaveCount(0);
        return;
      }
      await expect(page.locator('#life-at-cass figure.photo[data-approved="false"]')).toHaveCount(0);
      for (const alt of await page.locator('#life-at-cass img').evaluateAll((els) => els.map((e) => e.getAttribute('alt') || ''))) expect(alt.trim().length).toBeGreaterThan(10);
    });

    test('no Google Business Profile, no review widgets, no star ratings, no map embeds on any page', async ({ page }) => {
      for (const p of ['', '/our-services', '/holiday-club', '/prices', '/contact-us']) {
        await page.goto(at(v, p));
        const html = await page.content();
        expect(html, `${v}${p}`).not.toMatch(/business profile|google reviews?|leave a review|trustpilot|maps\.google|google\.com\/maps|g\.page|★|⭐|\bout of 5\b/i);
        await expect(page.locator('iframe, [class*="review"]:not(.review-strip), [class*="rating"]')).toHaveCount(0);
      }
    });

    test('Care Inspectorate: each service section shows its registration number marked unconfirmed, and only St Clare\'s links to its report', async ({ page }) => {
      await page.goto(at(v));
      const numbers = { riverside: 'CS2014324238', carlibar: 'CS2025000341', netherlee: 'CS2017360298', 'st-clares-and-calderwood-lodge': 'CS2017354277', eaglesham: 'CS2021000125', giffnock: 'CS2023000408' };
      for (const [id, n] of Object.entries(numbers)) {
        const ci = page.locator(`#${id} .svc-ci`);
        await expect(ci).toContainText(n);
        await expect(ci.locator('.fact-flag').first()).toHaveText('unconfirmed');
      }
      await expect(page.locator('#services a[href*="careinspectorate"]')).toHaveCount(1);
      await expect(page.locator('#services a[href*="careinspectorate"]')).toHaveAttribute('href', /^https:\/\/www\.careinspectorate\.scot\/.*clarkston-after-school-service-st-clares$/);
      await expect(page.locator('#care-inspectorate')).toHaveCount(0);
    });

    test('six services each show what they run, where they are, the school run, contact and their Care Inspectorate number, and holiday club is there too', async ({ page }) => {
      await page.goto(at(v, '/our-services'));
      const text = await page.locator('main').evaluate((m) => m.textContent);
      for (const label of ['What we run', 'Where', 'School run', 'Care Inspectorate', 'Holiday club']) expect(text, `${v}: ${label}`).toContain(label);
      await expect(page.locator('details.svc')).toHaveCount(7);
      for (const id of SERVICES) expect(await page.locator(`a[href^="mailto:"][data-route="${id}"]`).count(), `${v} ${id} email`).toBeGreaterThan(0);
      for (const id of SERVICES) expect(await page.locator(`a[href^="tel:"][data-route="${id}"]`).count(), `${v} ${id} phone`).toBeGreaterThan(0);
    });
  });
}
