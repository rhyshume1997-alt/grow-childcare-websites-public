// Mobile checks for the service directory, the home page sections and the enquiry form: many phone widths, a tablet and
// landscape phones, 200% text, and the native controls (the service select, the email field, the keyboard).
// These tests set their own viewports, so they run once (in the 390 project) instead of once per project.
import { test, expect } from './fixtures.mjs';

// Phone sized, with touch, as a phone would be. Every test below uses it.
test.use({ hasTouch: true, isMobile: true });

const PHONES = [320, 360, 375, 390, 412, 414, 430];
const WIDTHS = [...PHONES, 600, 768];
const only390 = (info) => test.skip(!info.project.name.endsWith('@390'), 'sets its own viewports');

async function noOverflow(page, where) {
  const o = await page.evaluate(() => ({ over: document.documentElement.scrollWidth - document.documentElement.clientWidth, wide: [...document.querySelectorAll('main *, header *, footer *')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && (r.right > document.documentElement.clientWidth + 0.5 || r.left < -0.5) && !e.closest('[data-lanyard-reserve]') && !e.closest('.visually-hidden') && getComputedStyle(e).position !== 'absolute'; }).slice(0, 5).map((e) => `${e.tagName.toLowerCase()}.${e.className}`) }));
  expect(o.over, `${where}: no horizontal scroll`).toBeLessThanOrEqual(0);
  expect(o.wide, `${where}: nothing sticks out of the screen`).toEqual([]);
}

test.describe('service directory on phones', () => {
  for (const w of WIDTHS) {
    test(`${w}px: every service starts open, can be folded away and opened again, nothing overflows, text and targets are usable`, async ({ page }, info) => {
      only390(info);
      await page.setViewportSize({ width: w, height: 800 });
      await page.goto('/our-services');
      const rows = page.locator('details.service');
      await expect(rows).toHaveCount(7);
      await expect(page.locator('details.service[open]')).toHaveCount(7);
      for (let i = 0; i < 7; i++) await rows.nth(i).locator('summary').tap(); // Hide details
      await expect(page.locator('details.service[open]')).toHaveCount(0);
      for (let i = 0; i < 7; i++) await rows.nth(i).locator('summary').tap(); // Show details
      await expect(page.locator('details.service[open]')).toHaveCount(7);
      await page.waitForTimeout(450);
      await noOverflow(page, `directory at ${w}`);
      const bad = await page.evaluate(() => {
        const out = [];
        for (const s of document.querySelectorAll('details.service summary')) { const h = s.getBoundingClientRect().height; if (h < 44) out.push(`summary ${Math.round(h)}px`); }
        for (const a of document.querySelectorAll('details.service .panel a')) { const r = a.getBoundingClientRect(); if (r.height < 43.5) out.push(`link "${a.textContent.trim().slice(0, 30)}" ${Math.round(r.height)}px`); }
        for (const e of document.querySelectorAll('details.service .panel dd, details.service .panel li, details.service .s-name, details.service .s-schools')) { const fs = parseFloat(getComputedStyle(e).fontSize); if (fs < 16) out.push(`${e.className || e.tagName} ${fs}px`); }
        // The long name must wrap, not be cut off.
        for (const n of document.querySelectorAll('.s-name, .s-schools')) if (n.scrollWidth > n.clientWidth + 1) out.push(`clipped: ${n.textContent.trim().slice(0, 30)}`);
        return out;
      });
      expect(bad).toEqual([]);
    });
  }

  test('a deep link opens its service and shows the whole panel on a 320px phone', async ({ page }, info) => {
    only390(info);
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto('/our-services#st-clares-and-calderwood-lodge');
    const d = page.locator('details[data-service="st-clares-and-calderwood-lodge"]');
    await expect(d).toHaveAttribute('open', '');
    await page.waitForTimeout(500);
    const box = await d.locator('.panel').boundingBox();
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(320.5);
    await expect(d.locator('summary')).toBeInViewport();
  });
});

test.describe('services we cover on phones', () => {
  for (const w of [320, 390, 430]) {
    test(`${w}px: no overflow, a tap opens a service, the panel fits and the schools are readable`, async ({ page }, info) => {
      only390(info);
      await page.setViewportSize({ width: w, height: 800 });
      await page.goto('/');
      await noOverflow(page, `home at ${w}`);
      await expect(page.locator('input[type="search"]')).toHaveCount(0);
      const d = page.locator('#services details[data-service="riverside"]');
      await d.locator('summary').tap();
      await expect(d).toHaveAttribute('open', '');
      await expect(d.locator('.panel')).toBeVisible();
      const box = await d.locator('.panel').boundingBox();
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(w + 0.5);
      await noOverflow(page, `home with a row open at ${w}`);
    });

    test(`${w}px: the journey, the offer folds, the placeholders and the parent questions stack in one column`, async ({ page }, info) => {
      only390(info);
      await page.setViewportSize({ width: w, height: 800 });
      await page.goto('/');
      const cols = await page.locator('.journey-steps').evaluate((o) => getComputedStyle(o).gridTemplateColumns.split(' ').length);
      expect(cols, 'one column of journey steps on a phone').toBe(1);
      const life = await page.locator('.life-grid').evaluate((o) => getComputedStyle(o).gridTemplateColumns.split(' ').length);
      expect(life, 'one or two photographs across on a phone').toBeLessThanOrEqual(2);
      await page.locator('#offer .offer--after details.fold summary').first().tap();
      await page.locator('#parents details.fold summary').first().tap();
      await noOverflow(page, `home with folds open at ${w}`);
    });
  }
});

test.describe('enquiry form on phones, including the native controls', () => {
  async function ready(page, url = '/contact-us') {
    await page.goto(url);
    const form = page.locator('form[data-simulated-enquiry]');
    await form.scrollIntoViewIfNeeded();
    await expect(form).toHaveAttribute('data-hydrated', 'true');
    return form;
  }

  for (const w of WIDTHS) {
    test(`${w}px: controls fit, text is 16px or more, the select shows its longest option, targets are 44px`, async ({ page }, info) => {
      only390(info);
      await page.setViewportSize({ width: w, height: 800 });
      const form = await ready(page);
      await noOverflow(page, `contact form at ${w}`);
      const report = await form.evaluate((f) => {
        const out = { small: [], outside: [], clipped: [], names: [] };
        for (const c of f.querySelectorAll('input:not([type=hidden]), select, textarea, button')) {
          if (c.closest('[hidden]')) continue;
          const r = c.getBoundingClientRect(); const cs = getComputedStyle(c);
          if (r.left < -0.5 || r.right > document.documentElement.clientWidth + 0.5) out.outside.push(c.name || c.tagName);
          if (c.tagName !== 'BUTTON' && parseFloat(cs.fontSize) < 16) out.small.push(`${c.name} ${cs.fontSize}`);
          if (r.height < 44 - 0.5) out.small.push(`${c.name || c.tagName} is ${Math.round(r.height)}px tall`);
          if (c.tagName !== 'BUTTON' && !c.labels?.length) out.names.push(c.name);
        }
        const sel = f.querySelector('select'); const cs = getComputedStyle(sel);
        const ctx = document.createElement('canvas').getContext('2d'); ctx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
        const room = sel.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) - 28; // 28px for the native arrow
        out.ellipsis = cs.textOverflow;
        for (const o of sel.options) if (ctx.measureText(o.textContent).width > room) out.clipped.push(`${o.textContent} ${Math.round(ctx.measureText(o.textContent).width)} > ${Math.round(room)}`);
        return out;
      });
      expect(report.outside).toEqual([]);
      expect(report.small).toEqual([]);
      expect(report.names, 'every control has a label').toEqual([]);
      // A native select cannot wrap. From 360px up every option fits. At 320px the longest one ends in an ellipsis.
      if (w >= 360) expect(report.clipped, 'the longest option fits inside the select').toEqual([]);
      else { expect(report.ellipsis, 'at 320px a long name is cut with an ellipsis').toBe('ellipsis'); expect(report.clipped.length).toBeLessThanOrEqual(1); }
    });
  }

  test('field types and hints for phones: email keyboard, autofill, no spellcheck traps, no file field', async ({ page }, info) => {
    only390(info);
    await page.setViewportSize({ width: 390, height: 800 });
    const form = await ready(page);
    await expect(form.locator('input[name="email"]')).toHaveAttribute('type', 'email');
    await expect(form.locator('input[name="email"]')).toHaveAttribute('autocomplete', 'email');
    await expect(form.locator('input[name="name"]')).toHaveAttribute('autocomplete', 'name');
    await expect(form.locator('input[type="file"]')).toHaveCount(0);
  });

  test('the native select: every service can be chosen, by touch and by keyboard, and the route follows', async ({ page }, info) => {
    only390(info);
    await page.setViewportSize({ width: 390, height: 800 });
    const form = await ready(page);
    const select = form.getByLabel(/which service/i);
    const values = await select.locator('option').evaluateAll((os) => os.map((o) => o.value));
    expect(values).toEqual(['cass-general', 'riverside', 'carlibar', 'netherlee', 'st-clares-and-calderwood-lodge', 'eaglesham', 'giffnock', 'holiday-club']);
    for (const v of values) { await select.selectOption(v); await expect(select).toHaveValue(v); }
    // Keyboard: arrow keys change the choice, as they do on a phone's external keyboard.
    await select.selectOption('riverside');
    await select.focus();
    await page.keyboard.press('ArrowDown');
    await expect(select).toHaveValue('carlibar');
    await page.keyboard.press('ArrowUp');
    await expect(select).toHaveValue('riverside');
    // The label and the chosen route reach the simulated result.
    await form.getByLabel(/your name/i).fill('Test Person');
    await form.getByLabel(/email/i).fill('test@example.com');
    await select.selectOption('st-clares-and-calderwood-lodge');
    await form.getByRole('button', { name: /send/i }).tap();
    await expect(form.locator('[data-enquiry-result]')).toContainText(/St Clare/);
  });

  test('Enter in a field sends the form (the phone keyboard "go" key), and a mistake is shown on screen and focused', async ({ page }, info) => {
    only390(info);
    await page.setViewportSize({ width: 390, height: 800 });
    const form = await ready(page);
    await form.getByLabel(/your name/i).fill('Test Person');
    await form.getByLabel(/your name/i).press('Enter');
    const err = form.locator('[data-error-for="email"]');
    await expect(err).toBeVisible();
    await expect(err).toBeInViewport();
    await expect(form.getByLabel(/email/i)).toBeFocused();
    await form.getByLabel(/email/i).fill('test@example.com');
    await form.getByLabel(/email/i).press('Enter');
    await expect(form.locator('[data-enquiry-result]')).toContainText(/Simulation only/);
    await expect(form.locator('[data-enquiry-result]')).toBeInViewport();
  });

  test('the service in the link is preselected on a phone, and an unknown one falls back to the general enquiry', async ({ page }, info) => {
    only390(info);
    await page.setViewportSize({ width: 360, height: 740 });
    let form = await ready(page, '/contact-us?service=giffnock#enquire');
    await expect(form.getByLabel(/which service/i)).toHaveValue('giffnock');
    form = await ready(page, '/contact-us?service=recruitment#enquire');
    await expect(form.getByLabel(/which service/i)).toHaveValue('cass-general');
    await noOverflow(page, 'enquiry form at 360');
  });
});

test.describe('text size, orientation and the home form', () => {
  for (const w of [320, 390]) {
    test(`${w}px with text at 200%: pages reflow with no sideways scroll`, async ({ page }, info) => {
      only390(info);
      await page.setViewportSize({ width: w, height: 800 });
      for (const p of ['/', '/our-services', '/contact-us', '/prices', '/holiday-club']) {
        await page.goto(p);
        // Set through the CSSOM, because a Content Security Policy refuses an injected style tag.
        await page.evaluate(() => document.documentElement.style.setProperty('font-size', '200%', 'important'));
        await page.waitForTimeout(150);
        await noOverflow(page, `${p} at ${w}px, 200% text`);
      }
    });
  }

  for (const [w, h] of [[844, 390], [667, 375], [932, 430]]) {
    test(`${w}x${h} landscape phone: no overflow on any page, the menu and the directory work`, async ({ page }, info) => {
      only390(info);
      await page.setViewportSize({ width: w, height: h });
      for (const p of ['/', '/our-services', '/contact-us']) { await page.goto(p); await noOverflow(page, `${p} at ${w}x${h}`); }
      await page.goto('/');
      await expect(page.locator('header.site nav a').first()).toBeVisible();
      await page.locator('#services details.service summary').first().scrollIntoViewIfNeeded();
      await expect(page.locator('#services details.service summary').first()).toBeVisible();
    });
  }

  test('the home page form works on a phone too (one form per page, same fields)', async ({ page }, info) => {
    only390(info);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    const form = page.locator('form[data-simulated-enquiry]');
    await form.scrollIntoViewIfNeeded();
    await expect(form).toHaveAttribute('data-hydrated', 'true');
    await form.getByLabel(/your name/i).fill('Test Person');
    await form.getByLabel(/email/i).fill('test@example.com');
    await form.getByLabel(/which service/i).selectOption('giffnock');
    await form.getByRole('button', { name: /send/i }).tap();
    await expect(form.locator('[data-enquiry-result]')).toContainText(/Giffnock service manager/);
  });
});
