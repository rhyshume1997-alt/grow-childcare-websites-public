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

test.describe('hero composition', () => {
  test('mobile: both service links and the whole drawing sit in the first screen, with no scrolling', async ({ browser }) => {
    for (const [w, h] of [[360, 800], [390, 844]]) {
      const ctx = await browser.newContext({ viewport: { width: w, height: h } });
      const page = await ctx.newPage();
      await page.goto('http://127.0.0.1:4303/');
      for (const a of await page.locator('ul.routes a').all()) { const box = await a.boundingBox(); expect(box.y + box.height, `route link inside ${w}x${h}`).toBeLessThanOrEqual(h); }
      const plant = await page.locator('.hero-plant').boundingBox();
      expect(plant.y + plant.height, `drawing inside ${w}x${h}`).toBeLessThanOrEqual(h);
      expect(plant.height).toBeGreaterThan(180);
      await ctx.close();
    }
  });
  test('desktop: the drawing sits in the right half beside the copy, and the links stay left', async ({ browser }) => {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    await page.goto('http://127.0.0.1:4303/');
    const copy = await page.locator('.hero-copy').boundingBox(); const art = await page.locator('.hero-plant').boundingBox();
    expect(art.x).toBeGreaterThan(copy.x + copy.width - 40);
    expect(art.x + art.width).toBeLessThanOrEqual(1440);
    await ctx.close();
  });
});

test.describe('growth illustration', () => {
  test('one branch per service, so adding a service adds a branch, and it is hidden from assistive technology', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('.hero-plant .branch')).toHaveCount(SERVICES.length);
    await expect(page.locator('.hero-plant')).toHaveAttribute('aria-hidden', 'true');
    await expect(page.locator('.sprig')).toHaveCount(SERVICES.length);
  });

  test('draws once: animates through the stem, finishes, and does not replay', async ({ page }) => {
    await page.addInitScript(() => {
      window.__samples = [];
      document.addEventListener('DOMContentLoaded', () => {
        const el = document.querySelector('.hero-plant .branch .draw');
        const t0 = performance.now();
        const id = setInterval(() => { window.__samples.push(parseFloat(getComputedStyle(el).strokeDashoffset)); if (performance.now() - t0 > 3500) clearInterval(id); }, 50);
      });
    });
    await page.goto('/');
    await expect(page.locator('.hero-plant')).toHaveClass(/is-drawn/);
    await page.waitForTimeout(3800);
    const s = await page.evaluate(() => window.__samples);
    expect(Math.max(...s), 'starts undrawn').toBeGreaterThan(0.9);
    expect(s.some((v) => v > 0.05 && v < 0.95), 'passes through partial states').toBe(true);
    expect(s.at(-1), 'ends complete').toBe(0);
    expect(await page.evaluate(() => document.querySelectorAll('.hero-plant .item').length)).toBeGreaterThan(20);
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight)); await page.evaluate(() => window.scrollTo(0, 0));
    expect(await page.locator('.hero-plant .branch .draw').first().evaluate((p) => parseFloat(getComputedStyle(p).strokeDashoffset)), 'does not replay').toBe(0);
  });

  test('reduced motion: shows the finished drawing immediately and nothing runs', async ({ browser }, info) => {
    const ctx = await browser.newContext({ reducedMotion: 'reduce', viewport: info.project.use.viewport, baseURL: info.project.use.baseURL });
    const page = await ctx.newPage();
    await page.goto('/');
    expect(await page.locator('.hero-plant .draw').first().evaluate((p) => getComputedStyle(p).strokeDashoffset)).toBe('0px');
    expect(await page.locator('.hero-plant .item').first().evaluate((p) => getComputedStyle(p).opacity)).toBe('1');
    expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
    await ctx.close();
  });

  test('JavaScript off: the drawing shows complete', async ({ browser }, info) => {
    const ctx = await browser.newContext({ javaScriptEnabled: false, viewport: info.project.use.viewport, baseURL: info.project.use.baseURL });
    const page = await ctx.newPage();
    await page.goto('/');
    expect(await page.locator('.hero-plant .draw').first().evaluate((p) => getComputedStyle(p).strokeDashoffset)).toBe('0px');
    expect(await page.locator('.hero-plant .item').first().evaluate((p) => getComputedStyle(p).opacity)).toBe('1');
    await ctx.close();
  });
});

test.describe('form controls', () => {
  test('every control has the same width and left edge at 360, 390, 768 and 1440', async ({ browser }) => {
    for (const [w, h] of [[360, 800], [390, 844], [768, 1024], [1440, 900]]) {
      const ctx = await browser.newContext({ viewport: { width: w, height: h } });
      const page = await ctx.newPage();
      await page.goto('http://127.0.0.1:4303/contact');
      const form = page.locator('form[data-simulated-enquiry]');
      await expect(form).toHaveAttribute('data-hydrated', 'true');
      const boxes = [];
      for (const sel of ['input[name="name"]', 'input[name="email"]', 'select[name="route"]', 'textarea[name="message"]']) boxes.push([sel, await form.locator(sel).boundingBox()]);
      const ref = boxes[0][1];
      for (const [sel, b] of boxes) { expect(Math.abs(b.width - ref.width), `${sel} width at ${w}`).toBeLessThanOrEqual(1); expect(Math.abs(b.x - ref.x), `${sel} left edge at ${w}`).toBeLessThanOrEqual(1); }
      const btn = await form.getByRole('button', { name: /send/i }).boundingBox();
      expect(Math.abs(btn.x - ref.x), `button left edge at ${w}`).toBeLessThanOrEqual(1);
      if (w <= 640) expect(Math.abs(btn.width - ref.width), `button full width at ${w}`).toBeLessThanOrEqual(1);
      expect(ref.x + ref.width, `no overflow at ${w}`).toBeLessThanOrEqual(w);
      for (const [sel, b] of boxes.slice(0, 3)) expect(b.height, `${sel} tap height`).toBeGreaterThanOrEqual(44);
      const fs = await form.locator('input[name="name"]').evaluate((e) => parseFloat(getComputedStyle(e).fontSize));
      expect(fs, 'at least 16px so iOS does not zoom').toBeGreaterThanOrEqual(16);
      await ctx.close();
    }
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
  await page.locator('.service').last().scrollIntoViewIfNeeded();
  await page.waitForTimeout(3500);
  expect(bytes.reduce((a, b) => a + b, 0)).toBeLessThan(500 * 1024);
  expect(await page.evaluate(() => window.__cls)).toBeLessThan(0.1);
});
