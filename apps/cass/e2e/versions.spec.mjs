// The three versions on one site: the choose-a-version page, the preview-only switcher, and the plain and mix versions
// (same facts as the designed version, different markup). The designed version is covered by cass.spec.mjs and the lanyard specs.
import { test, expect, VERSIONS, PAGE_PATHS } from './fixtures.mjs';

const SERVICES = ['riverside', 'carlibar', 'netherlee', 'st-clares-and-calderwood-lodge', 'eaglesham', 'giffnock'];
const SIMPLE = ['plain', 'mix'];
const at = (v, p = '') => `/${v}${p}`;

for (const v of VERSIONS) {
  test(`${v}: the Our services link lands on the list of services, with every service's details showing, on desktop and phone`, async ({ page }) => {
    await page.goto(at(v, '/prices'));
    await page.locator('header.site nav a', { hasText: 'Our services' }).click();
    await expect(page).toHaveURL(new RegExp(`/${v}/our-services#services$`));
    await expect(page.locator('#services-h')).toBeInViewport();
    const rows = v === 'designed' ? page.locator('#services details.service') : page.locator('#services article.svc');
    await expect(rows).toHaveCount(7);
    if (v === 'designed') await expect(page.locator('#services details.service[open]')).toHaveCount(7);
    for (const id of ['riverside', 'carlibar', 'netherlee', 'st-clares-and-calderwood-lodge', 'eaglesham', 'giffnock']) {
      const s = page.locator(`#services [data-service="${id}"]`);
      await expect(s.locator('dt', { hasText: 'Schools covered' }).or(s.locator('.svc-schools'))).toBeVisible();
      for (const label of ['Childcare options', 'Opening times', 'School run', 'Base and facilities', 'Registered capacity', 'Service manager']) await expect(s.locator('dt', { hasText: label })).toBeVisible();
      await expect(s.locator('a.btn--primary')).toBeVisible();
    }
    await expect(page.locator('#services [data-service="holiday-club"] a.btn--primary')).toBeVisible();
    // the first service is on the screen the visitor lands on
    await expect(page.locator('#services [data-service="riverside"]')).toBeInViewport();
  });
}

test.describe('choose-a-version page and the switcher', () => {
  test('the site address is a simple choose-a-version page with the three versions and no version bar', async ({ page }, info) => {
    await page.goto(`${info.project.use.baseURL}/`); // a full address, so it is the site root and not the designed version
    await expect(page.locator('h1')).toHaveText('Choose a version of the site');
    await expect(page.locator('[data-version-bar]')).toHaveCount(0);
    for (const v of VERSIONS) await expect(page.locator(`a[data-version-choice="${v}"]`).first()).toHaveAttribute('href', `/${v}`);
    await page.locator('a[data-version-choice="mix"]').last().click();
    await expect(page).toHaveURL(/\/mix$/);
  });

  for (const v of VERSIONS) {
    test(`${v}: the version bar shows the three versions, marks the current one, and keeps you on the same page when you switch`, async ({ page }) => {
      await page.goto(at(v, '/prices'));
      const bar = page.locator('[data-version-bar]');
      await expect(bar).toBeVisible();
      await expect(bar.locator('a[data-version]')).toHaveText(['Plain', 'Designed', 'Mix']);
      await expect(bar.locator(`a[data-version="${v}"]`)).toHaveAttribute('aria-current', 'page');
      for (const other of VERSIONS.filter((x) => x !== v)) await expect(bar.locator(`a[data-version="${other}"]`)).toHaveAttribute('href', `/${other}/prices`);
      const target = VERSIONS.find((x) => x !== v);
      await bar.locator(`a[data-version="${target}"]`).click();
      await expect(page).toHaveURL(new RegExp(`/${target}/prices$`));
      await expect(page.locator('[data-version-bar] a[aria-current="page"]')).toHaveAttribute('data-version', target);
    });
  }

  test('the bar is the first thing after the skip link, reachable by keyboard, with targets of 44px', async ({ page }) => {
    await page.goto(at('plain'));
    await page.keyboard.press('Tab');
    await expect(page.locator(':focus')).toHaveAttribute('href', '#main');
    await page.keyboard.press('Tab');
    await expect(page.locator(':focus')).toHaveAttribute('data-version', 'plain');
    const heights = await page.locator('[data-version-bar] a').evaluateAll((els) => els.map((e) => e.getBoundingClientRect().height));
    for (const h of heights) expect(h).toBeGreaterThanOrEqual(43.5);
  });
});

for (const v of SIMPLE) {
  test.describe(`${v} version`, () => {
    test('the main things are straight under the heading: opening times, how to enquire, and a phone and email table for all six services', async ({ page }) => {
      await page.goto(at(v));
      await expect(page.locator('h1')).toHaveText('Clarkston After School Service');
      const table = page.locator('#phone-email .contact-table');
      await expect(table.locator('tbody tr')).toHaveCount(6);
      await expect(table.locator('a[href^="tel:"]')).toHaveCount(6);
      await expect(table.locator('a[href^="mailto:"]')).toHaveCount(6);
      await expect(page.locator('#hours')).toContainText('7:30am until 9am');
      await expect(page.locator('#hours')).toContainText('from school closure until 6pm');
      await expect(page.locator('#hours')).toContainText('7:45am until 6pm');
      await expect(page.locator('#hours')).toContainText('10am until 3pm');
      await expect(page.locator('#enquire-how a[data-famly]')).toHaveCount(1);
      // the first screen on a laptop shows the heading, the enquiry button and the start of the contact table
      const box = await page.locator('#phone-email h2').boundingBox();
      if (page.viewportSize().width >= 1000) expect(box.y, 'the phone and email heading is near the top of the page').toBeLessThan(900);
    });

    test('every jump link goes to a section that exists', async ({ page }) => {
      await page.goto(at(v));
      const hrefs = await page.locator('.jump a').evaluateAll((as) => as.map((a) => a.getAttribute('href')));
      expect(hrefs.length).toBeGreaterThanOrEqual(8);
      for (const h of hrefs) await expect(page.locator(h), h).toHaveCount(1);
    });

    test('all six services and holiday club are laid out in full: no accordion, no search, each with phone, email, enquiry button and the Famly link', async ({ page }) => {
      await page.goto(at(v));
      await expect(page.locator('input[type="search"], [data-finder]')).toHaveCount(0);
      await expect(page.locator('#services details')).toHaveCount(0);
      await expect(page.locator('#services article.svc')).toHaveCount(7);
      for (const id of SERVICES) {
        const s = page.locator(`#services article[data-service="${id}"]`);
        await expect(s.locator('a[href^="tel:"]')).toHaveCount(1);
        await expect(s.locator('a[href^="mailto:"]')).toHaveCount(1);
        await expect(s.locator('a.btn--primary')).toHaveAttribute('href', new RegExp(`^/${v}/contact-us\\?service=${id}#enquire$`));
        const famly = s.locator('a[data-famly]');
        await expect(famly).toHaveAttribute('href', /^https:\/\/app\.famly\.co\//);
        await expect(famly).toHaveAttribute('rel', /noopener/);
        await expect(famly).toHaveAttribute('target', '_blank');
        for (const label of ['Childcare options', 'Opening times', 'School run', 'Base and facilities', 'Registered capacity', 'Service manager']) await expect(s.locator('dt', { hasText: label })).toBeVisible();
      }
      await expect(page.locator('#services article[data-service="holiday-club"] a.btn--primary')).toHaveAttribute('href', `/${v}/contact-us?service=holiday-club#enquire`);
    });

    test('each school sits with the service the live site names (ten schools, none missing), and each service shows only the options it runs', async ({ page }) => {
      await page.goto(at(v));
      const rows = await page.locator('#services article.svc:not(.svc--holiday)').evaluateAll((els) => els.map((el) => [el.dataset.service, el.querySelector('.svc-schools').textContent.replace(/\(unconfirmed\)/g, '').replace(/\s+/g, ' ').trim()]));
      const expected = {
        riverside: ['Carolside Primary School', 'Busby Primary School'], carlibar: ['Carlibar Primary School', 'St John’s Primary School'], netherlee: ['Netherlee Primary School'],
        'st-clares-and-calderwood-lodge': ['St Clare’s Primary School', 'Calderwood Lodge Primary School'], eaglesham: ['Eaglesham Primary School'], giffnock: ['Giffnock Primary School', 'Braidbar Primary School'],
      };
      let total = 0;
      for (const [id, text] of rows) for (const school of expected[id]) { expect(text, `${id} lists ${school}`).toContain(school); total++; }
      expect(total).toBe(10);
      const carlibar = page.locator('#carlibar');
      await expect(carlibar).toContainText('Breakfast club: not available at this service');
      await expect(carlibar).not.toContainText('7:30am');
      await expect(page.locator('#eaglesham')).toContainText('Breakfast club: 7:30am until 9am');
      await expect(page.locator('#eaglesham')).toContainText(/Jackton Primary pupils can attend after school care, but parents must arrange transport/);
      const caps = { riverside: '33', carlibar: '60', netherlee: '60', 'st-clares-and-calderwood-lodge': '100', eaglesham: '60', giffnock: '64' };
      for (const [id, n] of Object.entries(caps)) await expect(page.locator(`#${id} dl.meta > div`, { hasText: 'Registered capacity' }).locator('dd')).toContainText(n);
    });

    test('the school day, school collection, offers, story, photographs, parent questions, Care Inspectorate and Grow family are all on the page', async ({ page }) => {
      await page.goto(at(v));
      await expect(page.locator('#school-day .steps > li h3')).toHaveText(['Parent drop off', 'Breakfast club', 'To school', 'Collected from school', 'After school activities', 'Parent collection']);
      await expect(page.locator('#school-collection')).toBeVisible();
      await expect(page.locator('#school-day')).toContainText('Walking buses operate from Riverside, Giffnock and Netherlee');
      await expect(page.locator('#offer h3')).toHaveText(['Breakfast club', 'After school care', 'Holiday club']);
      await expect(page.locator('#our-story h3')).toHaveText(['Settling in', 'Children take part', 'Outdoor play', 'Working with families']);
      expect(await page.locator('#life-at-cass figure.photo').count()).toBeGreaterThanOrEqual(6);
      await expect(page.locator('#life-at-cass img')).toHaveCount(0);
      await expect(page.locator('#parents h3')).toHaveCount(8);
      await expect(page.locator('#care-inspectorate .ci-list li')).toHaveCount(6);
      await expect(page.locator('#care-inspectorate a[href*="careinspectorate"]')).toHaveCount(1); // only St Clare's, from the public search, marked unconfirmed
      await expect(page.locator('#care-inspectorate a[href*="careinspectorate"]')).toHaveAttribute('href', /^https:\/\/www\.careinspectorate\.scot\/.*clarkston-after-school-service-st-clares$/);
      await expect(page.locator('#care-inspectorate .ci-link', { hasText: 'Read the inspection report' }).locator('.fact-flag')).toHaveText('unconfirmed');
      await expect(page.locator('#grow-family a[data-cross-site="grow"]')).toHaveAttribute('href', 'https://gcw-grow-preview.vercel.app');
      await expect(page.locator('footer.site a[data-cross-site]')).toHaveCount(2);
      await expect(page.locator('#recruitment')).toHaveCount(0); // this site is for customers: no recruitment section
    });

    test('nothing moves except the press feedback of buttons: no animations, no other transitions, no smooth scrolling', async ({ page }) => {
      await page.goto(at(v));
      await page.waitForTimeout(600);
      const r = await page.evaluate(() => {
        const main = document.querySelector('main');
        const moving = [...document.querySelectorAll('body *')].filter((e) => !e.closest('[data-lanyard-reserve], .btn, .s-toggle, .vbar')).filter((e) => { const c = getComputedStyle(e); return c.transitionDuration.split(',').some((d) => parseFloat(d) > 0) || c.animationName !== 'none'; }).slice(0, 5).map((e) => e.tagName + '.' + e.className);
        return { moving, running: document.getAnimations().filter((a) => !a.effect?.target?.closest?.('[data-lanyard-reserve]')).length, smooth: getComputedStyle(document.documentElement).scrollBehavior, main: !!main };
      });
      expect(r.moving, 'no element but a button has a transition or animation').toEqual([]);
      expect(r.running).toBe(0);
      expect(r.smooth).toBe('auto');
    });

    test('the enquiry form works in this version (simulated), preselects the service from a link, and sends nothing', async ({ page }) => {
      const external = []; const posts = [];
      page.on('request', (r) => { if (new URL(r.url()).hostname !== '127.0.0.1') external.push(r.url()); if (r.method() !== 'GET') posts.push(r.url()); });
      await page.goto(at(v, '/contact-us?service=eaglesham#enquire'));
      const form = page.locator('form[data-simulated-enquiry]');
      await form.scrollIntoViewIfNeeded();
      await expect(form).toHaveAttribute('data-hydrated', 'true');
      await expect(form.getByLabel(/which service/i)).toHaveValue('eaglesham');
      await form.getByLabel(/your name/i).fill('Test Person');
      await form.getByLabel(/email/i).fill('test@example.com');
      await form.getByRole('button', { name: /send/i }).click();
      await expect(form.locator('[data-enquiry-result]')).toContainText(/Simulation only\. Nothing has been sent/);
      await expect(form.locator('[data-enquiry-result]')).toContainText(/Eaglesham service manager/);
      expect(posts).toEqual([]);
      expect(external).toEqual([]);
    });

    test('without JavaScript the whole page is there, and the form falls back to the simulated page', async ({ browser }, info) => {
      const ctx = await browser.newContext({ javaScriptEnabled: false, viewport: info.project.use.viewport, baseURL: info.project.use.baseURL });
      const page = await ctx.newPage();
      await page.goto(at(v));
      await expect(page.locator('#services article.svc')).toHaveCount(7);
      await expect(page.locator('[data-contact-fallback]').first()).toBeVisible();
      await ctx.close();
    });

    test('deep links to a service and a section work', async ({ page }) => {
      await page.goto(at(v, '/our-services#giffnock'));
      await expect(page.locator('#giffnock')).toBeInViewport();
      await page.goto(at(v, '#school-collection'));
      await expect(page.locator('#school-collection')).toBeInViewport();
    });
  });
}

test.describe('plain version only', () => {
  test('no staff lanyards: a plain list of managers, and the classic look (white page, serif type, no web fonts)', async ({ page }) => {
    await page.goto(at('plain'));
    await expect(page.locator('[data-slot="team-lanyard-rail"], [data-lanyard-reserve]')).toHaveCount(0);
    await expect(page.locator('[data-managers] li')).toHaveCount(6);
    const look = await page.evaluate(() => ({ bg: getComputedStyle(document.body).backgroundColor, font: getComputedStyle(document.body).fontFamily, size: parseFloat(getComputedStyle(document.body).fontSize) }));
    expect(look.bg).toBe('rgb(255, 255, 255)');
    expect(look.font).toMatch(/Georgia/);
    expect(look.size).toBeGreaterThanOrEqual(19);
  });
});

test.describe('mix version only', () => {
  test('keeps the staff lanyards: six badges that flip, with the contact list under them, in the designed palette and type', async ({ page }) => {
    await page.goto(at('mix'));
    await page.locator('[data-lanyard-reserve]').scrollIntoViewIfNeeded();
    await page.waitForSelector('[data-slot="team-lanyard-rail"]:not([data-mode="pending"])');
    await expect(page.locator('[data-badge]')).toHaveCount(6);
    const active = Number((await page.locator('[data-slot="team-lanyard-rail"]').getAttribute('data-active')) || 0);
    const badge = page.locator(`[data-badge="${active}"]`);
    await page.waitForTimeout(1200);
    await badge.focus();
    await page.keyboard.press('Enter');
    await expect(badge).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('[data-links] a[data-service-link]')).toHaveAttribute('href', new RegExp(`^/mix/contact-us\\?service=.+#enquire$`));
    await page.keyboard.press('Escape');
    await expect(badge).toHaveAttribute('aria-pressed', 'false');
    await expect(page.locator('[data-managers] li')).toHaveCount(6);
    const look = await page.evaluate(() => ({ bg: getComputedStyle(document.body).backgroundColor, font: getComputedStyle(document.body).fontFamily }));
    expect(look.bg).toBe('rgb(245, 241, 231)');
    expect(look.font).toMatch(/Source Serif 4/);
  });

  test('reduced motion: the lanyard turns over at once and nothing runs', async ({ browser }, info) => {
    const ctx = await browser.newContext({ reducedMotion: 'reduce', viewport: info.project.use.viewport, baseURL: info.project.use.baseURL });
    const page = await ctx.newPage();
    await page.goto(at('mix'));
    await page.locator('[data-lanyard-reserve]').scrollIntoViewIfNeeded();
    await page.waitForSelector('[data-slot="team-lanyard-rail"]:not([data-mode="pending"])');
    await page.waitForTimeout(500);
    expect(await page.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running').length)).toBe(0);
    await ctx.close();
  });
});

test.describe('the same facts in every version', () => {
  test('each service has the same phone number, email address and hours in all three versions', async ({ page }) => {
    const seen = {};
    for (const v of VERSIONS) {
      await page.goto(at(v, '/contact-us'));
      seen[v] = await page.locator('.service-contacts li').evaluateAll((els) => els.map((e) => e.textContent.replace(/\s+/g, ' ').replace(/unconfirmed|to be supplied/g, '').trim()));
    }
    expect(seen.plain.length).toBe(6);
    expect(seen.plain).toEqual(seen.designed);
    expect(seen.mix).toEqual(seen.designed);
  });

  test('all pages of the plain and mix versions have one h1, a skip link and a main landmark', async ({ page }) => {
    for (const v of SIMPLE) for (const p of PAGE_PATHS) {
      await page.goto(at(v, p));
      await expect(page.locator('h1'), `${v}${p}`).toHaveCount(1);
      await expect(page.locator('a.skip')).toHaveAttribute('href', '#main');
      await expect(page.locator('main#main')).toHaveCount(1);
      await expect(page.locator('html')).toHaveAttribute('lang', 'en-GB');
    }
  });
});
