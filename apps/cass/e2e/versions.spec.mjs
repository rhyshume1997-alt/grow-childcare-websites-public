// One design in the preview (designed) with the plain and mix versions still built but unlinked, and the plain and mix versions
// (same facts as the designed version, different markup). The designed version is covered by cass.spec.mjs.
import { test, expect, VERSIONS, PAGE_PATHS } from './fixtures.mjs';

const SERVICES = ['riverside', 'carlibar', 'netherlee', 'st-clares-and-calderwood-lodge', 'eaglesham', 'giffnock'];
const SIMPLE = ['plain', 'mix'];
const at = (v, p = '') => `/${v}${p}`;

for (const v of VERSIONS) {
  test(`${v}: the Our services link lands on the list of services, with every service as a panel that opens, on desktop and phone`, async ({ page }) => {
    await page.goto(at(v, '/prices'));
    await page.locator('header.site nav a', { hasText: 'Our services' }).click();
    await expect(page).toHaveURL(new RegExp(`/${v}/our-services#services$`));
    await expect(page.locator('#services details.svc')).toHaveCount(7);
    for (const summary of await page.locator('#services details.svc summary').all()) await summary.click();
    for (const id of ['riverside', 'carlibar', 'netherlee', 'st-clares-and-calderwood-lodge', 'eaglesham', 'giffnock']) {
      const s = page.locator(`#services [data-service="${id}"]`);
      for (const label of ['What we run', 'Where', 'School run', 'Phone', 'Email', 'Care Inspectorate']) await expect(s.locator('dt', { hasText: label })).toBeVisible();
      await expect(s.locator('a.btn--primary')).toBeVisible();
    }
    await expect(page.locator('#services [data-service="holiday-club"] a.btn--primary')).toBeVisible();
  });
}

test.describe('one design in the preview', () => {
  test('the site address opens straight onto the designed home page, with the Markers switch and no link to the other versions', async ({ page }, info) => {
    await page.goto(`${info.project.use.baseURL}/`);
    await expect(page.locator('h1')).toHaveText('Out of school care for families across East Renfrewshire');
    await expect(page.locator('body')).toHaveClass(/s-designed/);
    await expect(page.locator('[data-version-bar], a[data-version], a[data-version-choice], .vbar-choose')).toHaveCount(0);
    await expect(page.locator('a[href="/plain"], a[href="/mix"], a[href^="/plain/"], a[href^="/mix/"]')).toHaveCount(0);
    await expect(page.locator('.vbar-markers button')).toHaveText(['Annotated', 'Clean', 'Notes']);
    await expect(page.getByText(/choose a version|Plain|Mix\b/i, { exact: false }).filter({ visible: true })).toHaveCount(0);
  });

  for (const v of ['designed']) {
    test(`${v}: no page shows a Plain, Designed or Mix switcher, and every header link stays in the one design`, async ({ page }) => {
      for (const p of ['', '/our-services', '/holiday-club', '/prices', '/contact-us']) {
        await page.goto(at(v, p));
        await expect(page.locator('[data-version-bar], a[data-version], .vbar-choose')).toHaveCount(0);
        await expect(page.locator('.vbar-markers')).toBeVisible();
        const hrefs = await page.locator('a[href^="/"]').evaluateAll((as) => as.map((a) => a.getAttribute('href')));
        for (const h of hrefs) expect(/^\/(plain|mix)(\/|$|#|\?)/.test(h), `${p}: ${h}`).toBe(false);
      }
    });
  }

  test('the markers bar is the first thing after the skip link and reachable by keyboard, with targets of 44px', async ({ page }) => {
    await page.goto(at('designed'));
    await page.keyboard.press('Tab');
    await expect(page.locator(':focus')).toHaveAttribute('href', '#main');
    await page.keyboard.press('Tab');
    await expect(page.locator(':focus')).toHaveAttribute('data-markers-set', 'annotated');
    const heights = await page.locator('.vbar-markers button').evaluateAll((els) => els.map((e) => e.getBoundingClientRect().height));
    for (const h of heights) expect(h).toBeGreaterThanOrEqual(43.5);
  });
});

for (const v of SIMPLE) {
  test.describe(`${v} version`, () => {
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
      await expect(page.locator('#services details.svc')).toHaveCount(7);
      await expect(page.locator('[data-contact-fallback]').first()).toBeVisible();
      await ctx.close();
    });

  });
}

test.describe('plain version only', () => {
});

test.describe('mix version only', () => {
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
