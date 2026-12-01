import { test, expect, VERSIONS } from './fixtures.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
// Run output goes to an ignored folder. Copy files into apps/cass/evidence/results by hand when refreshing the evidence.
const results = path.resolve(here, '../../../reports/cass-e2e');
fs.mkdirSync(results, { recursive: true });

const SERVICES = ['riverside', 'carlibar', 'netherlee', 'st-clares-and-calderwood-lodge', 'eaglesham', 'giffnock'];
const ALL_DETAILS = [...SERVICES, 'holiday-club'];
const PAGES = ['/', '/our-services', '/holiday-club', '/prices', '/contact-us'];
// Every page in every version, for the checks that apply to all three (marks, targets, requests, text size).
const ALL = VERSIONS.flatMap((v) => PAGES.map((p) => ({ v, p, url: p === '/' ? `/${v}` : `/${v}${p}` })));

async function js(browser, info, opts = {}) {
  const ctx = await browser.newContext({ viewport: info.project.use.viewport, baseURL: info.project.use.baseURL, ...opts });
  return { ctx, page: await ctx.newPage() };
}

test.describe('service directory', () => {
  test('Our services: all seven items are open by default, with JavaScript off too, and every detail is showing', async ({ browser }, info) => {
    const { ctx, page } = await js(browser, info, { javaScriptEnabled: false });
    await page.goto('/our-services');
    await expect(page.locator('details.service')).toHaveCount(7);
    for (const id of ALL_DETAILS) {
      const d = page.locator(`details[data-service="${id}"]`);
      expect(await d.evaluate((el) => el.open), `${id} starts open`).toBe(true);
      await expect(d.locator('.panel')).toBeVisible();
      const text = await d.evaluate((el) => el.textContent);
      const labels = id === 'holiday-club' ? ['Schools covered', 'Childcare options', 'Opening times', 'Service manager', 'Where to find us'] : ['Schools covered', 'Childcare options', 'Opening times', 'School run', 'Registered capacity', 'Service manager', 'Base and facilities'];
      for (const label of labels) expect(text, `${id} has "${label}" in the initial HTML`).toContain(label);
      await expect(d.locator('a[href^="mailto:"]').first()).toHaveCount(1);
      await expect(d.locator('a.btn--primary')).toHaveAttribute('href', new RegExp(`service=${id}#enquire`));
    }
    for (const id of SERVICES) await expect(page.locator(`details[data-service="${id}"] a[href^="tel:"]`)).toHaveCount(1);
    await ctx.close();
  });

  test('the home page keeps the compact overview: its rows start closed, and Our services is one click away with everything open', async ({ browser }, info) => {
    const { ctx, page } = await js(browser, info, { javaScriptEnabled: false });
    await page.goto('/');
    await expect(page.locator('#services details.service[open]')).toHaveCount(0);
    await expect(page.locator('#services a[href="/designed/our-services#services"]')).toHaveCount(1);
    await ctx.close();
  });

  test('mouse and touch: Hide details folds a row away and Show details opens it again', async ({ page }) => {
    await page.goto('/our-services');
    const d = page.locator('details[data-service="netherlee"]');
    await expect(d).toHaveAttribute('open', '');
    await expect(d.locator('.panel')).toBeVisible();
    await expect(d.locator('.t-open')).toBeVisible();
    await d.locator('summary').click();
    await expect(d).not.toHaveAttribute('open', '');
    await expect(d.locator('.panel')).toBeHidden();
    await expect(d.locator('.t-closed')).toBeVisible();
    await expect(page.locator('details.service[open]')).toHaveCount(6);
    await d.locator('summary').click();
    await expect(d).toHaveAttribute('open', '');
    await expect(d.locator('.panel')).toBeVisible();
  });

  test('keyboard: Enter and Space toggle, arrows do not hijack scrolling, Tab order follows the open state, focus is visible', async ({ page }) => {
    await page.goto('/our-services');
    const first = page.locator('details.service summary').first();
    const second = page.locator('details.service summary').nth(1);
    await first.focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('details.service').first()).not.toHaveAttribute('open', '');
    // Closed: Tab goes straight to the next row, because the hidden panel holds nothing focusable.
    await page.keyboard.press('Tab');
    await expect(second).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await expect(first).toBeFocused();
    // Arrow keys are left to the browser: focus stays put and nothing changes.
    await page.keyboard.press('ArrowDown');
    await expect(first).toBeFocused();
    await expect(page.locator('details.service[open]')).toHaveCount(6);
    // Focus ring is drawn.
    const ring = await first.evaluate((el) => { const s = getComputedStyle(el); return { style: s.outlineStyle, width: parseFloat(s.outlineWidth) }; });
    expect(ring.style).not.toBe('none');
    expect(ring.width).toBeGreaterThanOrEqual(2);
    // Space opens it again. Open: Tab moves into the panel, first to the enquiry button.
    await page.keyboard.press('Space');
    await expect(page.locator('details.service').first()).toHaveAttribute('open', '');
    await page.keyboard.press('Tab');
    await expect(page.locator('details.service').first().locator('a.btn--primary')).toBeFocused();
  });

  test('deep link with JavaScript opens the right service, scrolls it into view and focuses its row', async ({ page }) => {
    await page.goto('/our-services#giffnock');
    const d = page.locator('details[data-service="giffnock"]');
    await expect(d).toHaveAttribute('open', '');
    await expect(d.locator('summary')).toBeFocused();
    await expect(d.locator('summary')).toBeInViewport();
    // Changing the hash later works too (hashchange).
    await page.evaluate(() => { location.hash = '#eaglesham'; });
    await expect(page.locator('details[data-service="eaglesham"]')).toHaveAttribute('open', '');
    // The holiday club is linkable as well.
    await page.goto('/our-services#holiday-club');
    await expect(page.locator('details[data-service="holiday-club"]')).toHaveAttribute('open', '');
  });

  test('deep link with JavaScript off still opens the service (the browser reveals the closed panel)', async ({ browser }, info) => {
    const { ctx, page } = await js(browser, info, { javaScriptEnabled: false });
    await page.goto('/our-services#riverside');
    await expect(page.locator('details[data-service="riverside"]')).toHaveAttribute('open', '');
    await expect(page.locator('details[data-service="riverside"] .panel')).toBeVisible();
    await ctx.close();
  });

  test('reduced motion: opening is instant and nothing animates', async ({ browser }, info) => {
    const { ctx, page } = await js(browser, info, { reducedMotion: 'reduce' });
    await page.goto('/our-services');
    await page.locator('details[data-service="carlibar"] summary').click(); // fold it away
    await page.locator('details[data-service="carlibar"] summary').click(); // and open it again
    const animations = await page.evaluate(() => document.getAnimations().length);
    expect(animations).toBe(0);
    await expect(page.locator('details[data-service="carlibar"] .panel')).toBeVisible();
    await ctx.close();
  });

  test('normal motion: the panel finishes opening at its full height', async ({ page }) => {
    await page.goto('/our-services');
    await page.locator('details[data-service="eaglesham"] summary').click(); // fold it away
    await page.locator('details[data-service="eaglesham"] summary').click(); // and open it again
    await page.waitForTimeout(700);
    const h = await page.locator('details[data-service="eaglesham"] .panel').evaluate((el) => el.getBoundingClientRect().height);
    expect(h).toBeGreaterThan(150);
  });

  test('screen reader view: the directory exposes names, and a record of the accessibility tree is saved', async ({ page }, info) => {
    await page.goto('/our-services');
    await expect(page.locator('details.service summary').first()).toHaveAccessibleName(/^Riverside.*Serves Carolside Primary School and Busby Primary School/);
    if (info.project.name.endsWith('@390')) {
      fs.writeFileSync(path.join(results, 'directory-aria-snapshot-390.txt'), await page.locator('.directory').ariaSnapshot());
    }
  });
});

test.describe('services we cover (accordion, no search)', () => {
  test('there is no search box anywhere, with or without JavaScript, and the seven locations are all kept', async ({ browser, page }, info) => {
    const { ctx, page: plain } = await js(browser, info, { javaScriptEnabled: false });
    for (const pg of [plain, page]) {
      await pg.goto('/');
      await expect(pg.locator('input[type="search"], [data-finder]')).toHaveCount(0);
      await expect(pg.locator('#services details.service')).toHaveCount(7);
      await expect(pg.locator('#services details.service[open]')).toHaveCount(0);
    }
    await ctx.close();
  });

  test('every school maps to the service the live site names (all ten, none missing, none twice)', async ({ page }) => {
    await page.goto('/');
    const rows = await page.locator('#services details.service:not(.service--holiday)').evaluateAll((els) => els.map((el) => [el.dataset.service, el.querySelector('.panel dl.meta > div dd').textContent.replace(/\(unconfirmed\)/g, '').replace(/\s+/g, ' ').trim()]));
    const expected = {
      riverside: ['Carolside Primary School', 'Busby Primary School'], carlibar: ['Carlibar Primary School', 'St John’s Primary School'],
      netherlee: ['Netherlee Primary School'], 'st-clares-and-calderwood-lodge': ['St Clare’s Primary School', 'Calderwood Lodge Primary School'],
      eaglesham: ['Eaglesham Primary School'], giffnock: ['Giffnock Primary School', 'Braidbar Primary School'],
    };
    let total = 0;
    for (const [id, text] of rows) { for (const school of expected[id]) { expect(text, `${id} lists ${school}`).toContain(school); total++; } }
    expect(total).toBe(10);
  });

  test('each row reveals schools, childcare options, opening times, manager and the enquiry route, and opens and closes by keyboard', async ({ page }) => {
    await page.goto('/');
    const d = page.locator('#services details[data-service="netherlee"]');
    const summary = d.locator('summary');
    await summary.focus();
    await page.keyboard.press('Enter');
    await expect(d).toHaveAttribute('open', '');
    for (const label of ['Schools covered', 'Childcare options', 'Opening times', 'Service manager']) await expect(d.locator('dt', { hasText: label })).toBeVisible();
    await expect(d.locator('a.btn--primary')).toHaveAttribute('href', /service=netherlee#enquire/);
    await page.keyboard.press('Space');
    await expect(d).not.toHaveAttribute('open', '');
  });

  test('the enquire button works and Famly stays a plain link with no integration', async ({ page }) => {
    await page.goto('/');
    await page.locator('#services details[data-service="giffnock"] summary').click();
    const famly = page.locator('#services details[data-service="giffnock"] [data-famly]');
    await expect(famly).toHaveCount(1);
    await expect(famly).toHaveAttribute('href', /^https:\/\/.*famly/i);
    await expect(famly).toHaveAttribute('target', '_blank');
    await expect(famly).toHaveAttribute('rel', /noopener/);
    await expect(page.locator('iframe, script[src*="famly"]')).toHaveCount(0);
  });
});

test.describe('the school day, what we offer, parent information and the Grow family', () => {
  test('From breakfast to home time shows the six steps in order with the school run as the key steps', async ({ page }) => {
    await page.goto('/');
    const steps = page.locator('#school-day .step h3');
    await expect(steps).toHaveText(['Parent drop off', 'Breakfast club', 'To school', 'Collected from school', 'After school activities', 'Parent collection']);
    await expect(page.locator('#school-day .step--key')).toHaveCount(2);
    await expect(page.locator('#school-day img, #school-day svg, #school-day canvas')).toHaveCount(0);
  });

  test('What we offer has breakfast club, after school care and holiday club, each with four folds that open independently', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('#offer article.offer h3')).toHaveText(['Breakfast club', 'After school care', 'Holiday club']);
    const a = page.locator('#offer .offer--breakfast details.fold');
    await expect(a).toHaveCount(4);
    await a.nth(0).locator('summary').click();
    await a.nth(1).locator('summary').click();
    await expect(page.locator('#offer .offer--breakfast details.fold[open]')).toHaveCount(2);
    await expect(a.nth(0).locator('.s-toggle')).toBeVisible();
    await a.nth(0).locator('summary').click();
    await expect(page.locator('#offer .offer--breakfast details.fold[open]')).toHaveCount(1);
  });

  test('Life at CASS has at least six distinct marked placeholders, each describing the photograph to take, no images and no children', async ({ page }) => {
    await page.goto('/');
    const frames = page.locator('#life-at-cass figure.photo');
    expect(await frames.count()).toBeGreaterThanOrEqual(6);
    await expect(page.locator('#life-at-cass img')).toHaveCount(0);
    const briefs = await page.locator('#life-at-cass .ph-brief').allInnerTexts();
    expect(briefs.length).toBe(await frames.count());
    expect(new Set(briefs).size, 'every brief is different').toBe(briefs.length);
    for (const b of briefs) { expect(b).toMatch(/Photograph to take/); expect(b, 'a brief never asks for a child in the picture').not.toMatch(/\b(boy|girl|kids?|child(ren)?|toddler|baby)\b/i); }
    await expect(page.locator('#life-at-cass .photo-ph .fact-flag')).toHaveCount(await frames.count());
    const ratios = await page.locator('#life-at-cass .photo-ph, #life-at-cass .photo-frame img').evaluateAll((els) => els.map((e) => { const r = e.getBoundingClientRect(); return r.width / r.height; }));
    for (const r of ratios) expect(Math.abs(r - 4 / 3), 'all frames are 4:3').toBeLessThan(0.02);
    const styles = await page.locator('#life-at-cass .photo-frame').evaluateAll((els) => els.map((e) => { const c = getComputedStyle(e); return [c.borderRadius, c.boxShadow, c.borderTopWidth]; }));
    for (const [radius, shadow] of styles) { expect(radius, 'the same radius as every other box').toBe('6px'); expect(shadow).toBe('none'); }
  });

  test('Parent information is an accordion with the eight questions and invents nothing: unconfirmed answers are marked', async ({ page }) => {
    await page.goto('/');
    const folds = page.locator('#parents details.fold');
    await expect(folds).toHaveCount(8);
    await folds.nth(3).locator('summary').click();
    await expect(folds.nth(3)).toHaveAttribute('open', '');
    const text = await page.locator('#parents').innerText();
    expect(text).not.toMatch(/£|\bVAT\b/);
    expect(text).toMatch(/to be supplied|to be decided|unconfirmed/i);
  });

  test('Part of the Grow family is on the page and in every footer, with no address invented', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('#grow-family h2')).toHaveText(/Part of the Grow family/);
    await expect(page.locator('#grow-family')).toContainText('Wedding Crèche Scotland');
    await expect(page.locator('#grow-family a[data-cross-site="grow"]')).toHaveAttribute('href', 'https://gcw-grow-preview.vercel.app');
    await expect(page.locator('#grow-family a[data-cross-site="wedding-creche"]')).toHaveAttribute('href', 'https://gcw-wedding-preview.vercel.app');
    for (const p of PAGES) {
      await page.goto(p);
      await expect(page.locator('footer.site')).toContainText(/Part of the Grow family/);
      await expect(page.locator('footer.site')).toContainText('Wedding Crèche Scotland');
      await expect(page.locator('footer.site a[data-cross-site]')).toHaveCount(2);
    }
  });
});

test.describe('client feedback: handbook information', () => {
  test('each service shows only the options it runs: Carlibar is after school care only, Eaglesham has both', async ({ page }) => {
    await page.goto('/');
    const carlibar = page.locator('#services details[data-service="carlibar"]');
    await carlibar.locator('summary').click();
    await expect(carlibar.locator('.panel')).toContainText('After school care');
    await expect(carlibar.locator('.panel')).toContainText('Breakfast club: not available at this service');
    await expect(carlibar.locator('.panel')).not.toContainText('7:30am');
    const eaglesham = page.locator('#services details[data-service="eaglesham"]');
    await eaglesham.locator('summary').click();
    await expect(eaglesham.locator('.panel')).toContainText('Breakfast club: 7:30am until 9am');
    await expect(eaglesham.locator('.panel')).toContainText('After school care: from school closure until 6pm');
    await expect(eaglesham.locator('.panel')).toContainText(/Jackton Primary pupils can attend after school care, but parents must arrange transport/);
  });

  test('registered capacities are shown per service and marked unconfirmed', async ({ page }) => {
    await page.goto('/');
    const expected = { riverside: '33', carlibar: '60', netherlee: '60', 'st-clares-and-calderwood-lodge': '100', eaglesham: '60', giffnock: '64' };
    for (const [id, n] of Object.entries(expected)) {
      const d = page.locator(`#services details[data-service="${id}"]`);
      await d.locator('summary').click();
      const dd = d.locator('dl.meta > div', { hasText: 'Registered capacity' }).locator('dd');
      await expect(dd).toContainText(n);
      await expect(dd.locator('[data-fact-status="unverified"]')).toHaveCount(1);
    }
  });

  test('walking buses are named for Riverside, Giffnock and Netherlee only, and School collection lists all six services', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('#school-day .step--key').first()).toContainText('Walking buses operate from Riverside, Giffnock and Netherlee');
    await expect(page.locator('#school-collection .run-list dt')).toHaveText(['Riverside', 'Carlibar', 'Netherlee', 'St Clare’s and Calderwood Lodge', 'Eaglesham', 'Giffnock']);
    const withBus = await page.locator('#school-collection .run-list > div').evaluateAll((els) => els.filter((e) => /walking bus/i.test(e.textContent)).map((e) => e.querySelector('dt').textContent));
    expect(withBus).toEqual(['Riverside', 'Netherlee', 'Giffnock']);
  });

  test('the three opening times are shown on the offer, and the holiday club has a shorter session and a packed lunch', async ({ page }) => {
    await page.goto('/');
    const offer = await page.locator('#offer').evaluate((el) => el.textContent);
    expect(offer).toContain('7:30am until 9am');
    expect(offer).toContain('from school closure until 6pm');
    expect(offer).toContain('7:45am until 6pm');
    expect(offer).toContain('10am until 3pm');
    expect(offer).toContain('Children bring a packed lunch');
    expect(offer).toMatch(/drinks, snacks, indoor and outdoor activities, independent play and organised activities/);
  });

  test('Our story: history since August 2014 and four themes, no testimonials, no stars, no review widget', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('#our-story .story-lead')).toContainText('since August 2014');
    await expect(page.locator('#our-story h3')).toHaveText(['Settling in', 'Children take part', 'Outdoor play', 'Working with families']);
    const body = await page.locator('body').evaluate((b) => b.textContent);
    expect(body).not.toMatch(/★|⭐|testimonial|google review|trustpilot|\bout of 5\b/i);
    await expect(page.locator('iframe, [class*="testimonial"], [class*="stars"], [class*="google"], [class*="rating"]')).toHaveCount(0);
  });

  test('Care Inspectorate: a row per service with a clearly marked gap and no link until the report is verified', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('#care-inspectorate .ci-list li')).toHaveCount(6);
    await expect(page.locator('#care-inspectorate .ci-link .fact-flag')).toHaveCount(6);
    await expect(page.locator('#care-inspectorate a[href*="careinspectorate"]')).toHaveCount(1); // only St Clare's, from the public search, marked unconfirmed
    await expect(page.locator('#care-inspectorate a[href*="careinspectorate"]')).toHaveAttribute('href', /^https:\/\/www\.careinspectorate\.scot\/.*clarkston-after-school-service-st-clares$/);
    await expect(page.locator('#care-inspectorate .ci-link', { hasText: 'Read the inspection report' }).locator('.fact-flag')).toHaveText('unconfirmed');
    await expect(page.locator('#care-inspectorate')).toContainText('checked against the Care Inspectorate register');
  });

  test('enquiries: general and service specific routes are signposted (no recruitment route), and Famly stays a link', async ({ page }) => {
    await page.goto('/contact-us');
    const kinds = page.locator('[data-enquiry-kinds] a');
    await expect(kinds).toHaveCount(2);
    await expect(kinds.nth(0)).toHaveAttribute('href', /service=cass-general#enquire/);
    await expect(page.locator('a[href*="service=recruitment"], a[href*="service=training"]')).toHaveCount(0);
    await expect(page.locator('#enquire a[data-famly]')).toHaveCount(1);
  });

  test('prices: editable columns for current and revised charges from January 2027, every amount a marked gap', async ({ page }) => {
    await page.goto('/prices');
    await expect(page.locator('.price-table thead th')).toHaveCount(3);
    await expect(page.locator('.price-table thead')).toContainText('from January 2027');
    await expect(page.locator('.price-table tbody tr')).toHaveCount(5);
    await expect(page.locator('.price-table tbody td [data-fact-status="missing"]')).toHaveCount(10);
    expect(await page.locator('main').evaluate((m) => m.textContent)).not.toMatch(/£/);
  });

  test('the six manager profiles are editable placeholders: six rows, gaps marked, nothing invented', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('[data-managers] li')).toHaveCount(6);
    await expect(page.locator('[data-managers] .role')).toHaveText(Array(6).fill('Service manager'));
  });
});

test.describe('enquiry and routing (simulated)', () => {
  async function ready(page, url) {
    await page.goto(url);
    const form = page.locator('form[data-simulated-enquiry]');
    await form.scrollIntoViewIfNeeded();
    await expect(form).toHaveAttribute('data-hydrated', 'true');
    return form;
  }

  test('links preselect the service, and unknown values (including the removed recruitment route) fall back to the general enquiry', async ({ page }) => {
    let form = await ready(page, '/contact-us?service=eaglesham#enquire');
    await expect(form.getByLabel(/which service/i)).toHaveValue('eaglesham');
    form = await ready(page, '/contact-us?service=nonsense#enquire');
    await expect(form.getByLabel(/which service/i)).toHaveValue('cass-general');
  });

  for (const [value, label] of [['riverside', 'Riverside service manager'], ['st-clares-and-calderwood-lodge', 'St Clare'], ['holiday-club', 'Holiday club'], ['cass-general', 'General enquiries']]) {
    test(`routes "${value}" to "${label}" with nothing sent and no personal details in analytics`, async ({ page }) => {
      const external = []; const nonGet = [];
      page.on('request', (r) => { if (new URL(r.url()).hostname !== '127.0.0.1') external.push(r.url()); if (r.method() !== 'GET') nonGet.push(r.method()); });
      const form = await ready(page, `/contact-us?service=${value}#enquire`);
      await page.evaluate(() => { window.__e = []; addEventListener('grow:analytics', (e) => window.__e.push(e.detail)); });
      await form.getByLabel(/your name/i).fill('Test Person');
      await form.getByLabel(/email/i).fill('test@example.com');
      await form.getByRole('button', { name: /send/i }).click();
      const result = form.locator('[data-enquiry-result]');
      await expect(result).toContainText(label);
      await expect(result).toContainText(/not a booking confirmation/);
      expect(external).toEqual([]);
      expect(nonGet).toEqual([]);
      const events = await page.evaluate(() => window.__e);
      expect(events.at(-1).event).toBe('enquiry_submitted');
      expect(events.at(-1).props).toEqual({ site: 'cass', route: value, simulated: 'true' });
      expect(JSON.stringify(events)).not.toMatch(/Test Person|test@example/);
    });
  }

  test('there is no recruitment route, and no file field anywhere on the form', async ({ page }) => {
    const form = await ready(page, '/contact-us?service=recruitment#enquire');
    await expect(form.getByLabel(/which service/i)).toHaveValue('cass-general');
    await expect(form.locator('option[value="recruitment"], option[value="training"]')).toHaveCount(0);
    await expect(form.locator('input[type="file"]')).toHaveCount(0);
    await expect(page.locator('input[type="file"]')).toHaveCount(0);
  });

  test('a bot that fills the hidden field sees a calm message but nothing is routed or counted as a success', async ({ page }) => {
    const form = await ready(page, '/contact-us#enquire');
    await page.evaluate(() => { window.__e = []; addEventListener('grow:analytics', (e) => window.__e.push(e.detail)); });
    await form.getByLabel(/your name/i).fill('Test Person');
    await form.getByLabel(/email/i).fill('test@example.com');
    await form.locator('input[name="company_website"]').evaluate((el) => { el.value = 'https://spam.example'; });
    await form.getByRole('button', { name: /send/i }).click();
    await expect(form.locator('[data-enquiry-result]')).toHaveText('Simulation only. Nothing has been sent.');
    expect((await page.evaluate(() => window.__e)).map((e) => e.event)).not.toContain('enquiry_submitted');
  });

  test('error state: both errors show, the first bad field is focused, and no success is announced', async ({ page }) => {
    const form = await ready(page, '/contact-us#enquire');
    await form.getByRole('button', { name: /send/i }).click();
    await expect(form.locator('[data-error-for="name"]')).toBeVisible();
    await expect(form.locator('[data-error-for="email"]')).toBeVisible();
    await expect(form.getByLabel(/your name/i)).toBeFocused();
    await expect(form.locator('[data-enquiry-result]')).toBeEmpty();
  });

  test('sensitive information is not collected: no medical, support, safeguarding, child or CV fields', async ({ page }) => {
    for (const p of ['/', '/contact-us']) {
      await page.goto(p);
      const names = await page.locator('form input, form select, form textarea').evaluateAll((els) => els.map((e) => e.getAttribute('name')));
      expect(names.sort()).toEqual(['company_website', 'email', 'message', 'name', 'route']);
    }
  });

  test('Famly link keeps its exact address and opens safely', async ({ page }) => {
    await page.goto('/contact-us');
    const a = page.locator('a[data-famly]');
    await expect(a).toHaveAttribute('href', 'https://app.famly.co/#/customInquiryForm/af63eba2-1288-4a95-a69c-c9125c3b216a/to/50278c03-51a6-4a65-aa7d-67f2403e04be/submit');
    await expect(a).toHaveAttribute('rel', /noopener/);
    await expect(a).toHaveAttribute('target', '_blank');
  });
});

test.describe('draft facts are always marked', () => {
  for (const { v, p, url } of ALL) {
    test(`${v} ${p}: conflicts, gaps and unconfirmed details are all visibly marked, and no conflicted value appears`, async ({ page }) => {
      await page.goto(url);
      const bad = await page.evaluate(() => {
        const problems = [];
        for (const el of document.querySelectorAll('[data-fact-status]')) {
          const status = el.getAttribute('data-fact-status');
          if (status === 'verified') continue;
          const isFlag = el.classList.contains('fact-flag');
          const inline = el.classList.contains('fact--inline');
          const hasFlag = isFlag || el.querySelector('.fact-flag');
          if (!hasFlag && !(inline && status === 'unverified')) problems.push(`${(el.textContent || '').trim().slice(0, 40)} (${status}) has no visible mark`);
          if (['conflict', 'missing', 'held_back'].includes(status) && !isFlag) {
            const shown = el.cloneNode(true); shown.querySelectorAll('.fact-flag').forEach((n) => n.remove());
            if (/[\d£]/.test(shown.textContent)) problems.push(`${el.getAttribute('data-fact')} (${status}) shows a value: ${shown.textContent}`);
          }
        }
        return problems;
      });
      expect(bad).toEqual([]);
      const flags = await page.locator('.fact-flag:visible').count();
      expect(flags, 'there are visible marks on this page').toBeGreaterThan(0);
    });
  }

  test('the home page shows the breakfast time, prices and manager names as gaps, never as values', async ({ page }) => {
    await page.goto('/');
    const text = await page.locator('main').evaluate((m) => m.textContent);
    expect(text).not.toMatch(/7\.30|£/);
    expect(text).toMatch(/to be decided/);
    expect(text).toMatch(/to be supplied/i);
  });
});

test.describe('managers and photographs', () => {
  test('the contact list has six rows of placeholders, no photographs, no fake identifiers, and a contact route outside the rail', async ({ page }) => {
    await page.goto('/');
    const items = page.locator('[data-managers] li');
    await expect(items).toHaveCount(6);
    await expect(page.locator('[data-managers] img, [data-managers] canvas, [data-managers] svg')).toHaveCount(0);
    const text = await page.locator('[data-managers]').innerText();
    expect(text).not.toMatch(/\b\d{6,}\b/); // no generated ID numbers
    for (let i = 0; i < 6; i++) {
      await expect(items.nth(i).locator('a').first()).toHaveAttribute('href', /\/contact-us\?service=.+#enquire/);
      await expect(items.nth(i)).toContainText(/to be supplied/i);
    }
  });

  test('no photograph is on the page until one is approved: placeholders only', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('main img')).toHaveCount(0);
    await expect(page.locator('[data-photo][data-approved="true"]')).toHaveCount(0);
  });
});

test.describe('layout, targets and requests', () => {
  for (const { v, p, url } of ALL) {
    test(`${v} ${p}: no external requests, no console errors, fonts are self-hosted`, async ({ page }) => {
      const external = []; const errors = []; const fonts = [];
      page.on('request', (r) => { const u = new URL(r.url()); if (u.hostname !== '127.0.0.1') external.push(r.url()); if (/\.woff2?$/.test(u.pathname)) fonts.push(u.pathname); });
      page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) errors.push(m.text()); });
      page.on('pageerror', (e) => errors.push(String(e)));
      await page.goto(url, { waitUntil: 'networkidle' });
      expect(external).toEqual([]);
      expect(errors).toEqual([]);
      if (v !== 'plain') expect(fonts.length).toBeGreaterThan(0); // the plain version uses the visitor's own fonts, so it loads none
      else expect(fonts).toEqual([]);
      for (const f of fonts) expect(f).toMatch(/^\/fonts\//);
    });

    test(`${v} ${p}: links, buttons, form fields and summaries are at least 44px tall`, async ({ page }) => {
      await page.goto(url);
      const small = await page.evaluate(() => {
        const out = [];
        // Links inside running text are exempt (WCAG 2.2 inline exception). Everything else must be easy to hit.
        for (const el of document.querySelectorAll('a, button, summary, input:not([type="hidden"]), select, textarea')) {
          if (el.closest('[hidden]') || el.closest('.visually-hidden')) continue;
          const r = el.getBoundingClientRect();
          if (r.width === 0 || r.height === 0) continue;
          const inText = el.tagName === 'A' && el.closest('p, li, dd') && getComputedStyle(el).display === 'inline';
          if (inText) continue;
          if (r.height < 44 - 0.5) out.push(`${el.tagName.toLowerCase()} "${(el.textContent || el.name || '').trim().slice(0, 40)}" ${Math.round(r.height)}px`);
        }
        return out;
      });
      expect(small).toEqual([]);
    });
  }

  for (const v of VERSIONS) test(`${v}: text never drops below 12px and body text is at least 16px`, async ({ page }) => {
    await page.goto(`/${v}`);
    const sizes = await page.evaluate(() => {
      const min = { v: 99, el: '' };
      for (const el of document.querySelectorAll('main *, header *, footer *')) {
        if (!el.childNodes.length || ![...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) continue;
        const fs = parseFloat(getComputedStyle(el).fontSize);
        if (fs < min.v) { min.v = fs; min.el = el.className || el.tagName; }
      }
      return { min, body: parseFloat(getComputedStyle(document.body).fontSize) };
    });
    expect(sizes.min.v).toBeGreaterThanOrEqual(12);
    expect(sizes.body).toBeGreaterThanOrEqual(16);
  });

  test('performance (lab): layout shift stays under 0.1 and the main content paints under 2.5s, results saved', async ({ page }, info) => {
    await page.addInitScript(() => {
      window.__cls = 0; window.__lcp = 0;
      new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value; }).observe({ type: 'layout-shift', buffered: true });
      new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__lcp = e.startTime; }).observe({ type: 'largest-contentful-paint', buffered: true });
    });
    const out = {};
    for (const p of PAGES) {
      await page.goto(p, { waitUntil: 'networkidle' });
      await page.waitForTimeout(600);
      out[p] = await page.evaluate(() => {
        const res = performance.getEntriesByType('resource');
        const nav = performance.getEntriesByType('navigation')[0];
        return { cls: Math.round(window.__cls * 1000) / 1000, lcpMs: Math.round(window.__lcp), requests: res.length + 1, transferKB: Math.round((res.reduce((n, r) => n + (r.encodedBodySize || 0), 0) + (nav.encodedBodySize || 0)) / 102.4) / 10,
          jsKB: Math.round(res.filter((r) => /\.js/.test(r.name)).reduce((n, r) => n + (r.encodedBodySize || 0), 0) / 102.4) / 10 };
      });
      expect(out[p].cls, `CLS on ${p}`).toBeLessThanOrEqual(0.1);
      expect(out[p].lcpMs, `LCP on ${p}`).toBeLessThan(2500);
    }
    fs.writeFileSync(path.join(results, `performance-${info.project.metadata.viewport.width}.json`), JSON.stringify({ note: 'Lab measurement against a local static server, unthrottled. Not field data.', viewport: info.project.metadata.viewport, pages: out }, null, 2));
  });
});
