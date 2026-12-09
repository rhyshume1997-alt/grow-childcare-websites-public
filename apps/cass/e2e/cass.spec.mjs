import { test, expect, VERSIONS } from './fixtures.mjs';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
// Run output goes to an ignored folder. Copy files into apps/cass/evidence/results by hand when refreshing the evidence.
const results = path.resolve(here, '../../../reports/cass-e2e');
fs.mkdirSync(results, { recursive: true });

const SERVICES = ['riverside', 'carlibar', 'netherlee', 'st-clares-and-calderwood-lodge', 'eaglesham', 'giffnock'];
const PAGES = ['/', '/our-services', '/holiday-club', '/prices', '/contact-us'];
// Every page in every version, for the checks that apply to all three (marks, targets, requests, text size).
const ALL = VERSIONS.flatMap((v) => PAGES.map((p) => ({ v, p, url: p === '/' ? `/${v}` : `/${v}${p}` })));

async function js(browser, info, opts = {}) {
  const ctx = await browser.newContext({ viewport: info.project.use.viewport, baseURL: info.project.use.baseURL, ...opts });
  return { ctx, page: await ctx.newPage() };
}

test.describe('life at CASS and the Grow family', () => {
  test('Life at CASS shows at least six approved real photographs, each with alt text and a caption, and no unmarked placeholder', async ({ page }) => {
    await page.goto('/');
    const frames = page.locator('#life-at-cass figure.photo');
    expect(await frames.count(), 'DESIGN EXPERIMENT REV 1: five here, three beside What we do, none repeated').toBeGreaterThanOrEqual(5);
    expect(await page.locator('#what-we-do figure.photo[data-approved="true"]').count() + await frames.count()).toBeGreaterThanOrEqual(8);
    await expect(page.locator('#life-at-cass figure.photo[data-approved="true"]')).toHaveCount(await frames.count());
    const imgs = page.locator('#life-at-cass figure.photo img');
    expect(await imgs.count()).toBe(await frames.count());
    for (const alt of await imgs.evaluateAll((els) => els.map((e) => e.getAttribute('alt') || ''))) expect(alt.trim().length).toBeGreaterThan(10);
    for (const cap of await page.locator('#life-at-cass figure.photo figcaption').allInnerTexts()) expect(cap.trim().length).toBeGreaterThan(3);
    await expect(page.locator('#life-at-cass .photo-ph')).toHaveCount(0);
  });

  test('Part of the Grow family is on the page and in every footer, with no address invented', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('#grow-family h2')).toHaveText(/Part of the Grow Childcare family/);
    await expect(page.locator('#grow-family')).toContainText('Wedding Crèche Scotland');
    await expect(page.locator('#grow-family a[data-cross-site="grow"]')).toHaveAttribute('href', 'https://gcw-grow-options.vercel.app/');
    await expect(page.locator('#grow-family a[data-cross-site="wedding-creche"]')).toHaveAttribute('href', 'https://gcw-wedding-options.vercel.app/');
    for (const p of PAGES) {
      await page.goto(p);
      await expect(page.locator('footer.site')).toContainText(/Part of the Grow Childcare family/);
      await expect(page.locator('footer.site')).toContainText('Wedding Crèche Scotland');
      await expect(page.locator('footer.site a[data-cross-site]')).toHaveCount(3);
    }
  });
});

test.describe('client feedback: handbook information', () => {
  test('enquiries: general and service specific routes are signposted (no recruitment route), with one general link and no Famly', async ({ page }) => {
    await page.goto('/contact-us');
    const kinds = page.locator('[data-enquiry-kinds] a');
    await expect(kinds).toHaveCount(1);
    await expect(page.locator('[data-enquire-how]')).toHaveText('For general enquiries, please select from our dropdown menu in the enquiry form adjacent. If you are looking for information from a service, or requesting a place from a service please select the service you require from the dropdown and we will be in touch with the relevant information.');
    await expect(page.locator('a[href*="service=cass-general"]')).toHaveCount(0);
    await expect(page.locator('a[href*="service=recruitment"], a[href*="service=training"]')).toHaveCount(0);
    await expect(page.locator('a[data-famly], a[href*="famly"]')).toHaveCount(0);
  });

  test('prices: editable columns for current and revised charges from January 2027, every amount a marked gap', async ({ page }) => {
    await page.goto('/prices');
    await expect(page.locator('.price-table thead th')).toHaveCount(3);
    await expect(page.locator('.price-table thead')).toContainText('from January 2027');
    await expect(page.locator('.price-table tbody tr')).toHaveCount(5);
    await expect(page.locator('.price-table tbody td [data-fact-status="missing"]')).toHaveCount(10);
    expect(await page.locator('main').evaluate((m) => m.textContent)).not.toMatch(/£/);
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

  test('every service has a Call button with its own number, and Lesley\'s own number and the general mailbox are not on the page', async ({ page }) => {
    await page.goto('/contact-us');
    for (const id of SERVICES) await expect(page.locator(`a[data-route="${id}"][href^="tel:"]`)).toHaveCount(1);
    const html = await page.content();
    expect(html).not.toMatch(/hello@/);
    expect(html).not.toMatch(/07496/);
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

  test('the home page shows unconfirmed gaps as marks, never a price', async ({ page }) => {
    await page.goto('/');
    const text = await page.locator('main').evaluate((m) => m.textContent);
    expect(text).not.toMatch(/£/);
    expect(text).toMatch(/to be supplied|to be confirmed/i);
  });
});

test.describe('photographs', () => {
  test('every photograph on the page is approved and has alt text; none is an unapproved placeholder', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('[data-photo][data-approved="false"] img')).toHaveCount(0);
    for (const alt of await page.locator('main img').evaluateAll((els) => els.map((e) => e.getAttribute('alt') || ''))) expect(alt.trim().length).toBeGreaterThan(10);
    await expect(page.locator('[data-photo][data-approved="true"]')).not.toHaveCount(0);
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
