import { test, expect } from '@playwright/test';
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

async function js(browser, info, opts = {}) {
  const ctx = await browser.newContext({ viewport: info.project.use.viewport, baseURL: info.project.use.baseURL, ...opts });
  return { ctx, page: await ctx.newPage() };
}

test.describe('service directory', () => {
  test('without JavaScript: all seven items are closed by default and every detail is already in the HTML', async ({ browser }, info) => {
    const { ctx, page } = await js(browser, info, { javaScriptEnabled: false });
    await page.goto('/our-services');
    await expect(page.locator('details.service')).toHaveCount(7);
    for (const id of ALL_DETAILS) {
      const d = page.locator(`details[data-service="${id}"]`);
      expect(await d.evaluate((el) => el.open), `${id} starts closed`).toBe(false);
      const text = await d.evaluate((el) => el.textContent);
      for (const label of ['Venue and address', 'Opening times', 'Childcare available', 'Service manager']) expect(text, `${id} has "${label}" in the initial HTML`).toContain(label);
      await expect(d.locator('a[href^="mailto:"]').first()).toHaveCount(1);
      await expect(d.locator('a.btn')).toHaveAttribute('href', new RegExp(`service=${id}#enquire`));
    }
    for (const id of SERVICES) await expect(page.locator(`details[data-service="${id}"] a[href^="tel:"]`)).toHaveCount(1);
    await ctx.close();
  });

  test('mouse and touch: tapping a row opens it, tapping again closes it', async ({ page }) => {
    await page.goto('/our-services');
    const d = page.locator('details[data-service="netherlee"]');
    await d.locator('summary').click();
    await expect(d).toHaveAttribute('open', '');
    await expect(d.locator('.panel')).toBeVisible();
    await d.locator('summary').click();
    await expect(d).not.toHaveAttribute('open', '');
  });

  test('keyboard: Enter and Space toggle, arrows do not hijack scrolling, Tab order follows the open state, focus is visible', async ({ page }) => {
    await page.goto('/our-services');
    const first = page.locator('details.service summary').first();
    const second = page.locator('details.service summary').nth(1);
    await first.focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('details.service').first()).toHaveAttribute('open', '');
    await page.keyboard.press('Space');
    await expect(page.locator('details.service').first()).not.toHaveAttribute('open', '');
    // Closed: Tab goes straight to the next row, because the hidden panel holds nothing focusable.
    await page.keyboard.press('Tab');
    await expect(second).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await expect(first).toBeFocused();
    // Arrow keys are left to the browser: focus stays put and nothing opens.
    await page.keyboard.press('ArrowDown');
    await expect(first).toBeFocused();
    await expect(page.locator('details.service[open]')).toHaveCount(0);
    // Focus ring is drawn.
    const ring = await first.evaluate((el) => { const s = getComputedStyle(el); return { style: s.outlineStyle, width: parseFloat(s.outlineWidth) }; });
    expect(ring.style).not.toBe('none');
    expect(ring.width).toBeGreaterThanOrEqual(2);
    // Open: Tab moves into the panel, first to the enquiry button.
    await page.keyboard.press('Enter');
    await page.keyboard.press('Tab');
    await expect(page.locator('details.service').first().locator('a.btn')).toBeFocused();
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
    await page.locator('details[data-service="carlibar"] summary').click();
    const animations = await page.evaluate(() => document.getAnimations().length);
    expect(animations).toBe(0);
    await expect(page.locator('details[data-service="carlibar"] .panel')).toBeVisible();
    await ctx.close();
  });

  test('normal motion: the panel finishes opening at its full height', async ({ page }) => {
    await page.goto('/our-services');
    await page.locator('details[data-service="eaglesham"] summary').click();
    await page.waitForTimeout(700);
    const h = await page.locator('details[data-service="eaglesham"] .panel').evaluate((el) => el.getBoundingClientRect().height);
    expect(h).toBeGreaterThan(150);
  });

  test('screen reader view: the directory exposes names, and a record of the accessibility tree is saved', async ({ page }, info) => {
    await page.goto('/our-services');
    await expect(page.locator('details.service summary').first()).toHaveAccessibleName(/^Riverside.*Serves Carolside Primary School and Busby Primary School/);
    if (info.project.name.endsWith('@390')) {
      await page.locator('details[data-service="riverside"] summary').click();
      fs.writeFileSync(path.join(results, 'directory-aria-snapshot-390.txt'), await page.locator('.directory').ariaSnapshot());
    }
  });
});

test.describe('school finder', () => {
  test('without JavaScript: the search box is hidden and all ten schools are plain links', async ({ browser }, info) => {
    const { ctx, page } = await js(browser, info, { javaScriptEnabled: false });
    await page.goto('/');
    await expect(page.locator('[data-finder] input[type="search"]')).toBeHidden();
    await expect(page.locator('[data-finder] .school-list a')).toHaveCount(10);
    await ctx.close();
  });

  test('with JavaScript: filters as you type, reports the count, handles no match, and a link opens that service', async ({ page }) => {
    await page.goto('/');
    const box = page.locator('[data-finder] input[type="search"]');
    await expect(box).toBeVisible();
    await box.fill('giff');
    await expect(page.locator('[data-finder] .school-list li:not([hidden])')).toHaveCount(1);
    await expect(page.locator('[data-finder] [data-finder-count]')).toHaveText('1 of 10 schools shown');
    await page.locator('[data-finder] .school-list li:not([hidden]) a').click();
    await expect(page).toHaveURL(/#giffnock$/);
    await expect(page.locator('details[data-service="giffnock"]')).toHaveAttribute('open', '');
    // The script moves focus to the opened row one frame after the click. Wait for that, so typing starts after it.
    await expect(page.locator('details[data-service="giffnock"] summary')).toBeFocused();
    await box.fill('zzz');
    await expect(page.locator('[data-finder-empty]')).toBeVisible();
    await box.fill('');
    await expect(page.locator('[data-finder] .school-list li:not([hidden])')).toHaveCount(10);
  });

  test('every school maps to the service the live site names (all ten, none missing)', async ({ page }) => {
    await page.goto('/');
    const map = await page.locator('[data-finder] .school-list a').evaluateAll((as) => as.map((a) => [a.querySelector('.school').textContent, a.getAttribute('href')]));
    const expected = {
      'Braidbar Primary School': '#giffnock', 'Busby Primary School': '#riverside', 'Calderwood Lodge Primary School': '#st-clares-and-calderwood-lodge',
      'Carlibar Primary School': '#carlibar', 'Carolside Primary School': '#riverside', 'Eaglesham Primary School': '#eaglesham',
      'Giffnock Primary School': '#giffnock', 'Netherlee Primary School': '#netherlee', 'St Clare’s Primary School': '#st-clares-and-calderwood-lodge', 'St John’s Primary School': '#carlibar',
    };
    expect(Object.fromEntries(map)).toEqual(expected);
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

  test('links preselect the service, and unknown values fall back to "Not sure yet"', async ({ page }) => {
    let form = await ready(page, '/contact-us?service=eaglesham#enquire');
    await expect(form.getByLabel(/which service/i)).toHaveValue('eaglesham');
    form = await ready(page, '/contact-us?service=nonsense#enquire');
    await expect(form.getByLabel(/which service/i)).toHaveValue('cass-general');
  });

  for (const [value, label] of [['riverside', 'Riverside service manager'], ['st-clares-and-calderwood-lodge', 'St Clare'], ['holiday-club', 'Holiday club'], ['recruitment', 'Recruitment'], ['cass-general', 'CASS general enquiries']]) {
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

  test('working with us: says no CV is needed, and offers no file field', async ({ page }) => {
    const form = await ready(page, '/contact-us?service=recruitment#enquire');
    await expect(form.getByText(/don't send a CV/i)).toBeVisible();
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
  for (const p of PAGES) {
    test(`${p}: conflicts, gaps and unconfirmed details are all visibly marked, and no conflicted value appears`, async ({ page }) => {
      await page.goto(p);
      const bad = await page.evaluate(() => {
        const problems = [];
        for (const el of document.querySelectorAll('[data-fact-status]')) {
          const status = el.getAttribute('data-fact-status');
          if (status === 'verified') continue;
          const isFlag = el.classList.contains('fact-flag');
          const inline = el.classList.contains('fact--inline');
          const hasFlag = isFlag || el.querySelector('.fact-flag');
          if (!hasFlag && !(inline && status === 'unverified')) problems.push(`${el.getAttribute('data-fact')} (${status}) has no visible mark`);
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
    const text = await page.locator('main').innerText();
    expect(text).not.toMatch(/7\.30|£/);
    expect(text).toMatch(/to be decided/);
    expect(text).toMatch(/to be supplied/i);
  });
});

test.describe('managers and noticeboard', () => {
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

  test('the noticeboard renders nothing while no photograph is approved', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('#life-at-cass')).toHaveCount(0);
    await expect(page.locator('main img')).toHaveCount(0);
  });
});

test.describe('layout, targets and requests', () => {
  for (const p of PAGES) {
    test(`${p}: no external requests, no console errors, fonts are self-hosted`, async ({ page }) => {
      const external = []; const errors = []; const fonts = [];
      page.on('request', (r) => { const u = new URL(r.url()); if (u.hostname !== '127.0.0.1') external.push(r.url()); if (/\.woff2?$/.test(u.pathname)) fonts.push(u.pathname); });
      page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) errors.push(m.text()); });
      page.on('pageerror', (e) => errors.push(String(e)));
      await page.goto(p, { waitUntil: 'networkidle' });
      expect(external).toEqual([]);
      expect(errors).toEqual([]);
      expect(fonts.length).toBeGreaterThan(0);
      for (const f of fonts) expect(f).toMatch(/^\/fonts\//);
    });

    test(`${p}: links, buttons, form fields and summaries are at least 44px tall`, async ({ page }) => {
      await page.goto(p);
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

  test('text never drops below 12px and body text is at least 16px', async ({ page }) => {
    await page.goto('/');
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
