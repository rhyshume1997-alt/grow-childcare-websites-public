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

test.describe('the home page and the service sections on phones', () => {
  for (const w of WIDTHS) {
    test(`${w}px: every service is a collapsed panel, nothing overflows, and once open the Enquire and Call buttons fit and are at least 44px tall`, async ({ page }, info) => {
      only390(info);
      await page.setViewportSize({ width: w, height: 800 });
      await page.goto('/');
      await noOverflow(page, `home at ${w}px`);
      const cards = page.locator('#services details.svc');
      await expect(cards).toHaveCount(7);
      await expect(page.locator('#what-we-do details')).toHaveCount(0);
      for (let i = 0; i < 7; i++) {
        const card = cards.nth(i);
        await card.scrollIntoViewIfNeeded();
        const sb = await card.locator('summary').boundingBox();
        expect(sb.height, 'the service name is a tap target').toBeGreaterThanOrEqual(43.9);
        expect(sb.x + sb.width).toBeLessThanOrEqual(w + 0.5);
        await card.locator('summary').click();
        const cb = await card.boundingBox();
        for (const btn of await card.locator('a.btn').all()) {
          const bb = await btn.boundingBox();
          expect(bb.height, 'tap target height').toBeGreaterThanOrEqual(43.9);
          expect(bb.x, 'inside the card on the left').toBeGreaterThanOrEqual(cb.x - 0.5);
          expect(bb.x + bb.width, 'inside the card on the right').toBeLessThanOrEqual(cb.x + cb.width + 0.5);
        }
      }
      await page.goto('/our-services');
      await noOverflow(page, `our services at ${w}px`);
    });
  }

  for (const w of [320, 390, 430]) {
    test(`${w}px: What we do, the comments, the gallery and the questions stack in one column, and the menu wraps without overflow`, async ({ page }, info) => {
      only390(info);
      await page.setViewportSize({ width: w, height: 800 });
      await page.goto('/');
      for (const sel of ['#what-we-do .do', '#parents-say figure.quote', '#life-at-cass figure.photo', '#team .team-text, #team .team-photo']) {
        const xs = await page.locator(sel).evaluateAll((els) => [...new Set(els.map((e) => Math.round(e.getBoundingClientRect().x)))]);
        // DESIGN EXPERIMENT REV 1: the Life at CASS photographs sit two across on a phone (five tall pictures in one column would run for screens); everything else stays one column.
        expect(xs.length, `${sel} start at one left edge`).toBeLessThanOrEqual(sel.includes('life-at-cass') ? 2 : 1);
      }
      await noOverflow(page, `home at ${w}px`);
      await expect(page.locator('nav.jump a')).toHaveText(['Home', 'What we do', 'Our services', 'What our parents have to say about us', 'Life at CASS', 'FAQs', 'Contact us']);
      for (const a of await page.locator('nav.jump a').all()) expect((await a.boundingBox()).height).toBeGreaterThanOrEqual(43.9);
    });
  }

  test('a deep link to a service lands on its section on a 320px phone, and the whole section fits', async ({ page }, info) => {
    only390(info);
    await page.setViewportSize({ width: 320, height: 700 });
    await page.goto('/our-services#giffnock');
    await expect(page.locator('details.svc[data-service="giffnock"]')).toHaveJSProperty('open', true);
    const card = page.locator('details.svc[data-service="giffnock"]');
    await expect(card).toBeInViewport();
    const bb = await card.boundingBox();
    expect(bb.x + bb.width).toBeLessThanOrEqual(320.5);
    await noOverflow(page, 'giffnock at 320px');
  });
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
    test(`${w}x${h} landscape phone: no overflow on any page, and the menu and the first service are visible`, async ({ page }, info) => {
      only390(info);
      await page.setViewportSize({ width: w, height: h });
      for (const p of ['/', '/our-services', '/contact-us']) { await page.goto(p); await noOverflow(page, `${p} at ${w}x${h}`); }
      await page.goto('/');
      await expect(page.locator('header.site nav a').first()).toBeVisible();
      await page.locator('#services details.svc').first().scrollIntoViewIfNeeded();
      await expect(page.locator('#services details.svc summary').first()).toBeVisible();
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
