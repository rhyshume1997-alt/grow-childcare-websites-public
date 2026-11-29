import { test, expect } from '@playwright/test';
import { SERVICES } from '../src/data/services.mjs';

test.describe('service routes are always reachable', () => {
  test('JavaScript off: both routes are links in the first screen of HTML, and every service has a card', async ({ browser }, info) => {
    const ctx = await browser.newContext({ javaScriptEnabled: false, viewport: info.project.use.viewport, baseURL: info.project.use.baseURL });
    const page = await ctx.newPage();
    await page.goto('/');
    const routes = page.locator('ul.routes a');
    await expect(routes).toHaveCount(SERVICES.length);
    for (const a of await routes.all()) { await expect(a).toBeVisible(); await expect(a).toHaveAttribute('href', /.+/); }
    await expect(page.locator('.service')).toHaveCount(SERVICES.length);
    await ctx.close();
  });

  test('hero links point where the registry says, and never to a dead end', async ({ page }) => {
    await page.goto('/');
    const hrefs = await page.locator('ul.routes a').evaluateAll((els) => els.map((e) => e.getAttribute('href')));
    expect(hrefs).toEqual(SERVICES.map((s) => s.routeHref));
    for (const h of hrefs) expect(h, 'no placeholder or .invalid origin in a link').not.toMatch(/\.invalid|example\./);
  });

  test('links work before the growth drawing runs (no animation gate)', async ({ page }) => {
    await page.goto('/');
    const first = page.locator('ul.routes a').first();
    await expect(first).toBeVisible();
    await expect(first).toBeEnabled();
    expect(await first.evaluate((e) => getComputedStyle(e).opacity)).toBe('1');
  });
});

test.describe('growth illustration', () => {
  test('one branch per service, so adding a service adds a branch', async ({ page }) => {
    await page.goto('/our-services');
    if ((await page.viewportSize()).width >= 768) await expect(page.locator('.growth-wide path.branch')).toHaveCount(SERVICES.length);
    await expect(page.locator('.growth-wide')).toHaveAttribute('aria-hidden', 'true');
  });

  test('draws once: hidden before first view, complete after, and does not replay', async ({ page }) => {
    test.skip((await page.viewportSize()).width < 768, 'SVG branches are the desktop form');
    await page.goto('/');
    const hidden = () => page.locator('.growth-wide').evaluate((el) => { const m = getComputedStyle(el).clipPath.match(/inset\(([^)]*)\)/); return m ? parseFloat(m[1].split(/\s+/)[2]) > 0 : false; });
    expect(await hidden()).toBe(true); // not yet in view
    await page.locator('.growth').scrollIntoViewIfNeeded();
    await expect(page.locator('.growth')).toHaveClass(/is-drawn/);
    await expect.poll(hidden, { timeout: 4000 }).toBe(false);
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.locator('.growth').scrollIntoViewIfNeeded();
    expect(await hidden()).toBe(false); // stays drawn
  });

  test('reduced motion: shows the finished drawing immediately, nothing runs', async ({ browser }, info) => {
    const ctx = await browser.newContext({ reducedMotion: 'reduce', viewport: info.project.use.viewport, baseURL: info.project.use.baseURL });
    const page = await ctx.newPage();
    await page.goto('/');
    expect(await page.locator('.growth-wide').evaluate((el) => getComputedStyle(el).clipPath)).toBe('none');
    expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
    await ctx.close();
  });

  test('JavaScript off: the drawing shows complete', async ({ browser }, info) => {
    test.skip(info.project.use.viewport.width < 768);
    const ctx = await browser.newContext({ javaScriptEnabled: false, viewport: info.project.use.viewport, baseURL: info.project.use.baseURL });
    const page = await ctx.newPage();
    await page.goto('/');
    expect(await page.locator('.growth-wide').evaluate((el) => getComputedStyle(el).clipPath)).toBe('none');
    await ctx.close();
  });
});

test.describe('enquiry route chooser', () => {
  test('choosing a service shows where it goes and fires service_selected without personal data', async ({ page }) => {
    await page.goto('/contact');
    await page.evaluate(() => { window.__e = []; window.addEventListener('grow:analytics', (e) => window.__e.push(e.detail)); });
    const form = page.locator('form[data-simulated-enquiry]');
    await form.scrollIntoViewIfNeeded();
    await expect(form).toHaveAttribute('data-hydrated', 'true');
    await form.getByLabel(/which service/i).selectOption('wedding');
    await expect(form.locator('[data-route-nudge="wedding"]')).toContainText(/Wedding Crèche Scotland/);
    await form.getByLabel(/your name/i).fill('Test Person');
    await form.getByLabel(/email address/i).fill('test@example.com');
    await form.getByRole('button', { name: /send/i }).click();
    await expect(form.locator('[data-enquiry-result]')).toContainText(/Wedding Crèche Scotland/);
    const ev = await page.evaluate(() => window.__e);
    expect(ev.map((e) => e.event)).toContain('service_selected');
    expect(JSON.stringify(ev)).not.toMatch(/Test Person|test@example/);
  });

  test('?topic=cass opens the form on that route and links to the CASS site', async ({ page }) => {
    await page.goto('/contact?topic=cass');
    const form = page.locator('form[data-simulated-enquiry]');
    await form.scrollIntoViewIfNeeded();
    await expect(form.getByLabel(/which service/i)).toHaveValue('cass');
    await expect(form.locator('[data-route-nudge="cass"] a')).toHaveAttribute('href', 'https://clarkstonafterschool.com/');
  });

  test('the form never asks for medical, support or CV details', async ({ page }) => {
    await page.goto('/contact');
    const labels = (await page.locator('form label').allInnerTexts()).join(' ').toLowerCase();
    for (const w of ['medical', 'allerg', 'support need', 'safeguarding', 'cv', 'upload', 'child']) expect(labels).not.toContain(w);
    await expect(page.locator('form input[type="file"]')).toHaveCount(0);
  });
});

test.describe('facts and honesty', () => {
  test('held-back credential claims never render a value', async ({ page }) => {
    await page.goto('/about');
    const body = (await page.locator('body').innerText()).toLowerCase();
    for (const claim of ['fully insured', 'sssc', 'scottish social services', 'enhanced disclosure']) expect(body).not.toContain(claim);
    await expect(page.locator('[data-fact="grow.credential_claims"]')).toHaveAttribute('data-fact-status', 'held_back');
  });

  test('every unverified or proposed fact on the home page carries a visible flag', async ({ page }) => {
    await page.goto('/');
    const facts = page.locator('[data-fact]:not([data-fact-status="verified"])');
    const n = await facts.count();
    expect(n).toBeGreaterThan(0);
    for (let i = 0; i < n; i++) await expect(facts.nth(i).locator('.fact-flag, a + .fact-flag').first()).toBeVisible();
  });

  test('no wedding prices, price lists or detailed wedding service copy on Grow', async ({ page }) => {
    for (const p of ['/', '/about', '/our-services', '/contact']) {
      await page.goto(p);
      const t = await page.locator('body').innerText();
      expect(t, p).not.toMatch(/£\s?\d/);
      expect(t.toLowerCase(), p).not.toMatch(/teepee|party bag|pet care|pet sitting/);
    }
  });
});

test.describe('structured data and crawl', () => {
  test('JSON-LD parses and claims nothing unverified (no sub-organisations, ratings, reviews or credentials)', async ({ page }) => {
    for (const p of ['/', '/about', '/our-services', '/contact']) {
      await page.goto(p);
      const blocks = await page.locator('script[type="application/ld+json"]').allTextContents();
      expect(blocks.length, p).toBeGreaterThan(0);
      for (const b of blocks) {
        const j = JSON.parse(b);
        expect(JSON.stringify(j), p).not.toMatch(/subOrganization|parentOrganization|aggregateRating|review|foundingDate|hasCredential/i);
      }
    }
  });
  test('preview robots.txt disallows everything and the sitemap lists the five indexable pages', async ({ request }) => {
    expect(await (await request.get('/robots.txt')).text()).toMatch(/Disallow: \//);
    const sm = await (await request.get('/sitemap.xml')).text();
    expect([...sm.matchAll(/<loc>/g)]).toHaveLength(5);
  });
});

test('page weight and layout stability are sane', async ({ page }) => {
  const bytes = []; page.on('response', async (r) => { try { bytes.push((await r.body()).length); } catch {} });
  await page.addInitScript(() => { window.__cls = 0; new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value; }).observe({ type: 'layout-shift', buffered: true }); });
  await page.goto('/', { waitUntil: 'networkidle' });
  await page.locator('.growth').scrollIntoViewIfNeeded();
  await page.waitForTimeout(2500);
  expect(bytes.reduce((a, b) => a + b, 0)).toBeLessThan(500 * 1024);
  expect(await page.evaluate(() => window.__cls)).toBeLessThan(0.1);
});
